import { selectOrder } from '../selectors/order-selectors.js'
import { selectCommerceReadiness } from '../selectors/commerce-selectors.js'
import createFulfillment from '../checkout/fulfillment.js'
import createPaymentWorkflow from '../checkout/payment-workflow.js'
import createPaymentRecovery from '../services/payment-recovery-service.js'
import { PaymentServiceError } from '../services/payment-service.js'
import { captureCustomerAccess } from '../state/auth-state.js'
import { buildCommerceUrl, buildPurchaseUrl, readCommerceRoute } from '../utils/product-navigation.js'
import type { createAppState } from '../state/app-state.js'
import type { createCheckoutBoundary } from '../../app/runtime/checkout-boundary'
import type createPaymentEntry from '../checkout/payment-entry.js'
import type { AuthState } from '../models/auth'
import type { ProductSource } from '../models/product'
import type { CurrencyServiceContract } from '../models/services'
import type { ProductPricingServiceContract } from '../models/product-discovery'
import type { CommerceController } from '../models/commerce'
import type { PaymentService, PaymentWorkflowOutcome, PaymentSubmissionInput } from '../models/payment'
import type { createProtectedNavigationController } from './protected-navigation.js'
import type { CustomerOrderSnapshot } from '../models/customer-payment'
import type { CheckoutRole } from '../models/checkout'

type Route = ReturnType<typeof readCommerceRoute>
const checkoutErrors: Readonly<Record<string, string>> = {
  CHECKOUT_INVALID: 'Complete and save the required checkout details, then review the order before continuing.',
  ORDER_CHANGED: 'The order changed. Review the updated prices and details before continuing.',
  AUTHENTICATION_REQUIRED: 'Sign in again to verify your checkout.',
  CURRENCY_UNAVAILABLE: 'Current prices could not be verified. Refresh checkout and try again.',
  REQUEST_TIMEOUT: 'Checkout verification timed out. Your details remain here; please retry.',
}
type Dependencies = {
  state: ReturnType<typeof createAppState>
  pricing: ProductPricingServiceContract
  currency: CurrencyServiceContract
  boundary: ReturnType<typeof createCheckoutBoundary>
  entry: ReturnType<typeof createPaymentEntry>
  access: Pick<ReturnType<typeof createProtectedNavigationController>, 'canAccess' | 'navigate' | 'getEpoch'>
  identity: AuthState
  commerce: CommerceController
  service: PaymentService
  source: ProductSource
  enabled: boolean
  getStorage: () => Storage
  now?: () => number
}

export function createCheckoutController({
  state, pricing, currency, boundary, entry, access, identity, commerce, service,
  source, enabled, getStorage, now = Date.now,
}: Dependencies) {
  const listeners = new Set<() => void>()
  let route: Route = readCommerceRoute(buildCommerceUrl('cart', source), { count: 1, value: source })
  let status: 'idle' | 'loading' | 'ready' | 'error' = 'idle'
  let error = ''
  let busy = false
  let generation = 0
  let workflow: ReturnType<typeof createPaymentWorkflow> | undefined
  let workflowOwner = ''
  let flight: Promise<PaymentWorkflowOutcome> | undefined
  let flightChoice = ''
  let navigation: Promise<boolean> | undefined
  let preparation: Promise<void> | undefined
  let confirmation: Promise<void> | undefined
  let completed: CustomerOrderSnapshot | null = null
  let outcome: PaymentWorkflowOutcome | null = null
  let unsubscribe = () => {}
  let offPrices = () => {}
  let offIdentity = () => {}
  let disposed = false

  function order() {
    const app = state.getState()
    if (route.status === 'selected' && route.purchase) {
      const selection = selectOrder({
        ...app,
        cart: [{ ...route.purchase, referenceUnitPriceMinor: null }],
      }, pricing.getSnapshot(), app.checkout, currency, true, true)
      const capable = selectCommerceReadiness(app).canMutate && app.commerce.mode === 'account'
      return Object.freeze({ ...selection, canProceed: selection.canProceed && capable,
        merchandiseEligible: selection.merchandiseEligible && capable })
    }
    return selectOrder(app, pricing.getSnapshot(), app.checkout, currency, true)
  }
  function project() {
    const selected = order()
    const readiness = boundary.getReadiness(selected)
    return Object.freeze({
      app: state.getState(), route, order: selected, readiness, status, error, busy, outcome, completed,
      canSubmit: enabled && status === 'ready' && readiness.paymentReady && !busy
        && !['processing', 'unknown'].includes(state.getState().payment.status),
    })
  }
  let snapshot = project()
  function publish() {
    if (disposed) return
    snapshot = project()
    listeners.forEach((listener) => listener())
  }
  function report(failure: unknown) {
    console.error('CHECKOUT_OPERATION_FAILED', failure)
    error = failure instanceof PaymentServiceError ? checkoutErrors[failure.code]
      ?? `Checkout could not be verified (${failure.code}). Your details remain here; please retry.`
      : 'Checkout could not be verified. Your details remain here; please retry.'
    publish()
  }
  function guard() {
    const principal = captureCustomerAccess(identity, now)
    const current = generation
    const accessEpoch = access.getEpoch()
    const owner = state.getState().commerce.owner
    const isCurrent = () => !disposed && current === generation && !!principal?.isCurrent()
      && access.canAccess() && access.getEpoch() === accessEpoch && state.getState().commerce.owner === owner
      && state.resolveProductSourceSelection().source === source
    if (!principal || !isCurrent()) throw new PaymentServiceError('AUTHENTICATION_REQUIRED')
    return { isCurrent, customerId: principal.customerId }
  }
  function fingerprint() {
    const value = order()
    const app = state.getState()
    return JSON.stringify([route, route.status === 'selected' && route.purchase ? route.purchase : app.cart,
      value.display, app.checkout.shippingMethodId, app.checkout.appliedCoupon?.definition,
      app.checkoutDetails, app.checkoutDraft.expiresAt])
  }
  function load() {
    if (preparation) return preparation
    const current = generation
    status = 'loading'; error = ''; publish()
    const request = entry.load().then(() => {
      if (current !== generation || disposed) return
      status = 'ready'; publish()
    }, (failure: unknown) => {
      if (current !== generation || disposed) return
      status = 'error'; report(failure)
    }).finally(() => { if (preparation === request) preparation = undefined })
    preparation = request
    return request
  }
  async function refresh() {
    const owner = guard()
    await state.refreshProducts()
    if (!owner.isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED')
    pricing.refresh()
    await new Promise<void>((resolve, reject) => {
      let off = () => {}
      const finish = () => {
        if (!owner.isCurrent()) { off(); clearTimeout(timer); reject(new PaymentServiceError('PAYMENT_SUPERSEDED')); return }
        const value = pricing.getSnapshot()
        if (!['loading', 'idle'].includes(value.status)) {
          off(); clearTimeout(timer)
          if (value.status === 'ready') resolve()
          else reject(new PaymentServiceError('CURRENCY_UNAVAILABLE'))
        }
      }
      const timer = setTimeout(() => { off(); reject(new PaymentServiceError('REQUEST_TIMEOUT')) }, 15000)
      off = pricing.subscribe(finish)
      finish()
    })
    await state.revalidateCoupon()
    if (!owner.isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED')
    publish()
  }
  async function preparePayment() {
    const owner = guard()
    const before = fingerprint()
    await refresh()
    if (!owner.isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED')
    if (before !== fingerprint()) throw new PaymentServiceError('ORDER_CHANGED')
    const value = project()
    if (!enabled || status !== 'ready' || !value.readiness.paymentReady) {
      throw new PaymentServiceError('CHECKOUT_INVALID')
    }
    const app = state.getState()
    const fulfillment = createFulfillment(app.checkoutDetails.contact, app.checkoutDetails.deliveryAddress)
    const common = {
      source, shippingMethodId: app.checkout.shippingMethodId,
      couponCode: app.checkout.appliedCoupon?.definition.code ?? null,
      expectedMoney: value.order.display!.total, fulfillment,
    }
    if (route.status === 'selected' && route.purchase) {
      return { ...common, items: [route.purchase] }
    }
    if (app.commerce.mode !== 'account' || app.commerce.backendRevision === null) {
      throw new PaymentServiceError('ACCOUNT_CART_REQUIRED')
    }
    return { ...common, version: 2 as const, cart: {
      revision: app.commerce.backendRevision,
      entries: app.cart.map((line) => {
        if (!('entryId' in line)) throw new PaymentServiceError('INVALID_DATA')
        return { entryId: line.entryId, productId: line.productId,
          variantId: line.variantId ?? null, quantity: line.quantity }
      }),
    } }
  }
  function getWorkflow() {
    const principal = guard()
    const current = route.status === 'selected' && route.buyNow
    const owner = `${principal.customerId}:${identity.getIdentityEpoch()}:${generation}:${current}`
    if (workflow && workflowOwner === owner) return workflow
    workflow?.retire()
    workflowOwner = owner
    const recovery = createPaymentRecovery({
      source, customerId: principal.customerId, isCurrent: principal.isCurrent, getStorage,
      namespace: current ? 'buy-now' : 'cart',
    })
    workflow = createPaymentWorkflow({
      source, mode: current ? 'legacy' : 'account-cart', recovery,
      createSubmissionId: () => crypto.randomUUID(),
      async submitPayment(payment, id, options) {
        const request = await preparePayment()
        const reviewed = fingerprint()
        const allowed = () => principal.isCurrent() && options.canSubmit() && reviewed === fingerprint()
        const lines = 'cart' in request ? request.cart.entries.map(({ productId, variantId, quantity }) =>
          ({ productId, quantity, ...(variantId === null ? {} : { variantId }) })) : request.items
        options.onPrepared(lines, 'cart' in request ? request.cart.revision : undefined)
        const result = await state.submitPayment({ ...request, payment }, id, {
          service, purchase: current, canSubmit: allowed, canDispatch: allowed, onDispatch: options.onDispatch,
        })
        if (!principal.isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED', true)
        if (result.status === 'successful') state.associateOrderDraft(result.orderId)
        return result
      },
      checkPaymentSubmission: (id) => state.checkPaymentSubmission(id, {
        service, mode: current ? 'buy-now' : 'account-cart', canDispatch: principal.isCurrent,
      }),
      discoverPaymentSubmission: () => state.discoverPaymentSubmission({
        service, mode: current ? 'buy-now' : 'account-cart', canDispatch: principal.isCurrent,
      }),
      clearPurchasedCartOnce: current ? () => true : state.clearPurchasedCartOnce,
      async refreshAccountCart(isCurrent) {
        if (!isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED')
        await commerce.refresh()
        if (!isCurrent()) throw new PaymentServiceError('PAYMENT_SUPERSEDED')
      },
      onRecoveryChange: publish,
    })
    return workflow
  }
  function paymentCommand(payment?: PaymentSubmissionInput['payment']) {
    const choice = JSON.stringify([payment?.method, payment?.outcome, payment && 'option' in payment ? payment.option : null])
    if (flight) return flightChoice === choice ? flight : Promise.resolve<PaymentWorkflowOutcome>({ kind: 'blocked', code: 'PAYMENT_BUSY' })
    const owner = guard()
    const canAuthorize = enabled && status === 'ready' && boundary.getReadiness(order()).paymentReady
    busy = true; error = ''; outcome = null; publish()
    const request = (payment
      ? getWorkflow().recoverOrSubmitPayment(payment, {
        isCurrent: owner.isCurrent, authorizeSubmission: () => canAuthorize && owner.isCurrent(),
      }) : getWorkflow().checkPendingPayment(owner)).then((result) => {
      if (owner.isCurrent()) { outcome = result; publish() }
      return result
    }, (failure: unknown) => {
      if (owner.isCurrent()) report(failure)
      throw failure
    }).finally(() => {
      if (flight === request) { flight = undefined; busy = false; publish() }
    })
    flight = request
    flightChoice = choice
    return request
  }
  return Object.freeze({
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
    getSnapshot: () => snapshot,
    getPurchase: () => route.status === 'selected' ? route.purchase : null,
    connect() {
      let epoch = identity.getIdentityEpoch()
      unsubscribe = state.subscribe(() => { publish(); return true })
      offPrices = pricing.subscribe(publish)
      offIdentity = identity.subscribe(() => {
        if (epoch === identity.getIdentityEpoch()) return
        epoch = identity.getIdentityEpoch()
        workflow?.retire(); workflow = undefined; generation += 1
        flight = undefined; navigation = undefined; confirmation = undefined
        completed = null; outcome = null; publish()
      })
      publish()
    },
    setRoute(href: string) {
      const next = readCommerceRoute(href, { count: 1, value: source })
      if (JSON.stringify(next) === JSON.stringify(route)) return
      generation += 1; workflow?.retire(); workflow = undefined
      flight = undefined; navigation = undefined; preparation = undefined; confirmation = undefined
      route = next; error = ''; outcome = null; completed = null; busy = false; status = 'idle'
      publish()
    },
    register(role: CheckoutRole | 'billing') {
      const registration = boundary.register(role)
      return {
        setStatus(next: 'loading' | 'ready' | 'error') { registration.setStatus(next); publish() },
        dispose() { registration.dispose(); publish() },
      }
    },
    load, refresh,
    proceedToCheckout() {
      return access.navigate(buildCommerceUrl('checkout', source))
    },
    proceedToPayment() {
      if (navigation) return navigation
      busy = true; error = ''; publish()
      const request = preparePayment().then(() => {
        const destination = route.status === 'selected' && route.purchase
          ? buildPurchaseUrl('payment', source, route.purchase) : buildCommerceUrl('payment', source)
        return access.navigate(destination)
      }, (failure: unknown) => { report(failure); return false }).finally(() => {
        if (navigation === request) { navigation = undefined; busy = false; publish() }
      })
      navigation = request
      return request
    },
    submit: (payment: PaymentSubmissionInput['payment']) => paymentCommand(payment),
    checkPending: () => paymentCommand(),
    async loadCompletedOrder(orderId: string) {
      const owner = guard()
      if (route.status !== 'selected' || route.step !== 'order-confirmation' || route.orderId !== orderId) {
        throw new PaymentServiceError('CHECKOUT_INVALID')
      }
      if (confirmation) return confirmation
      status = 'loading'; error = ''; publish()
      const request = (async () => {
        try {
          const result = await state.loadCompletedOrder(orderId, { service, canDispatch: owner.isCurrent })
          const paymentWorkflow = getWorkflow()
          const saved = paymentWorkflow.refreshRecovery()
          const reconciliation = route.buyNow && !saved.ticket
            ? { cart: 'reconciled' as const }
            : await paymentWorkflow.reconcileCompletedOrder(result, owner.isCurrent)
          if (owner.isCurrent()) {
            completed = result; status = 'ready'
            error = reconciliation.cart === 'pending' && 'cleanupCode' in reconciliation
              && ['ACCOUNT_CART_REFRESH_REQUIRED', 'CART_RECONCILIATION_FAILED'].includes(reconciliation.cleanupCode ?? '')
              ? 'Order confirmed. Your cart could not be refreshed; reload to check again.' : ''
            publish()
          }
        } catch (failure) {
          if (owner.isCurrent()) { status = 'error'; report(failure) }
        }
      })().finally(() => { if (confirmation === request) confirmation = undefined })
      confirmation = request
      return request
    },
    async sendCod(resend = false) {
      const owner = guard()
      const input = await preparePayment()
      const intent = fingerprint()
      const buyNow = route.status === 'selected' && route.buyNow
      if (buyNow) {
        return service.codVerification(resend ? 'resend' : 'send', { mode: 'buy-now',
          input: { ...input, payment: { method: 'cod', outcome: 'success' } } }, {
          customerId: owner.customerId, canDispatch: owner.isCurrent, buyNow: true,
        })
      }
      return state.requestCodVerification(resend ? 'resend' : 'send', {
        mode: 'account-cart', input: { ...input, payment: { method: 'cod', outcome: 'success' } },
      }, { service, canDispatch: owner.isCurrent, intent })
    },
    async verifyCod(challengeId: string, code: string) {
      const owner = guard()
      return service.codVerification('verify', { challengeId, code }, {
        customerId: owner.customerId, canDispatch: owner.isCurrent,
        buyNow: route.status === 'selected' && route.buyNow,
      })
    },
    loadQr() {
      const owner = guard()
      return state.loadUpiQr({ service, canDispatch: owner.isCurrent })
    },
    dispose() {
      disposed = true; generation += 1; workflow?.retire()
      unsubscribe(); offPrices(); offIdentity(); service.dispose(); listeners.clear()
    },
  })
}
