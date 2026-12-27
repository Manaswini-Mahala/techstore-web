import createEventBus from '../../domain/events/event-bus.js'
import { applicationEventValidators } from '../../domain/events/application-events.js'
import createAuthState from '../../domain/state/auth-state.js'
import createAccountState from '../../domain/state/account-state.js'
import { createAppState } from '../../domain/state/app-state.js'
import { createAuthController } from '../../domain/controllers/auth-controller.js'
import { createAccountController, connectAccountLifecycle } from '../../domain/controllers/account-controller.js'
import { createOrderController } from '../../domain/controllers/order-controller.js'
import { createReturnController } from '../../domain/controllers/return-controller.js'
import createOrderService from '../../domain/services/order-service.js'
import createReturnService from '../../domain/services/return-service.js'
import createReturnRecoveryService from '../../domain/services/return-recovery-service.js'
import type { OrderService } from '../../domain/models/order-history'
import type { ReturnService } from '../../domain/models/returns'
import createCommerceController from '../../domain/controllers/commerce-controller.js'
import createCommerceLifecycle from '../../domain/controllers/commerce-lifecycle.js'
import { createProtectedNavigationController } from '../../domain/controllers/protected-navigation.js'
import createAuthService from '../../domain/services/auth-service.js'
import createAccountService from '../../domain/services/account-service.js'
import createCommerceService from '../../domain/services/commerce-service.js'
import createCurrencyService from '../../domain/services/currency-service.js'
import createProductPricingService from '../../domain/services/product-pricing-service.js'
import createProductCurrencyLoader from '../../domain/config/product-currency.js'
import createCurrencyPreferenceService from '../../domain/services/currency-preference-service.js'
import createPaymentEntry from '../../domain/checkout/payment-entry.js'
import { captureCustomerAccess } from '../../domain/state/auth-state.js'
import { createCheckoutBoundary } from './checkout-boundary'
import { createStableStore } from './stable-store'
import type { RuntimeConfiguration } from './configuration'
import type { AuthService } from '../../domain/models/auth'
import type { AccountService } from '../../domain/models/account'
import type { CustomerCommerceService, CommerceCoordinationService, CommerceRecoveryService } from '../../domain/models/commerce'
import type { CurrencyServiceContract, NormalizedProductServiceContract } from '../../domain/models/services'
import type { ApplicationEvents } from '../../domain/events/application-events.types'
import { takeResetToken } from '../../domain/reset-token-bootstrap.js'
import { createCartPresentation } from './cart-presentation'
import { createCheckoutController } from '../../domain/controllers/checkout-controller'
import createPaymentService from '../../domain/services/payment-service.js'
import paymentConfiguration from '../../domain/config/payment.js'
import type { CartItem } from '../../domain/models/commerce'
import type { PaymentService } from '../../domain/models/payment'

interface RuntimeOptions {
  configuration: RuntimeConfiguration
  document: Document
  services?: {
    catalogue?: NormalizedProductServiceContract
    authentication?: AuthService
    account?: AccountService
    commerce?: CustomerCommerceService
    currency?: CurrencyServiceContract
    coordination?: CommerceCoordinationService
    recovery?: CommerceRecoveryService
    payment?: PaymentService
    orders?: OrderService
    returns?: ReturnService
  }
  now?: () => number
  onError?: (error: unknown) => void
}

export function createRuntime({
  configuration, document: doc, services = {}, now = Date.now,
  onError = (error) => console.error('TechStore runtime initialization failed.', error),
}: RuntimeOptions) {
  let resetToken = doc.defaultView ? takeResetToken(doc.defaultView) : null
  const clearResetToken = () => { resetToken = null }
  doc.defaultView?.addEventListener('pagehide', clearResetToken)
  const events = createEventBus<ApplicationEvents>({ validators: applicationEventValidators })
  const identity = createAuthState({ events })
  const accountState = createAccountState()
  const source = configuration.catalogue.source
  const metadata = Object.freeze({ count: 1, value: source })
  const catalogueService = services.catalogue
  let checkoutItems: () => readonly CartItem[] | null = () => null
  const state = createAppState({
    readSource: () => metadata,
    ...(catalogueService ? { productServices: { [source]: () => catalogueService } } : {}),
    identity,
    events,
    checkoutItems: () => checkoutItems(),
    currencyPreference: createCurrencyPreferenceService({
      readDefault: () => ({ count: 1, value: configuration.currency }),
      getStorage: () => null,
    }),
  })
  state.blockCommerce('authentication-unresolved')
  // An empty allowlist keeps the original transports fail-closed while API access is disabled.
  const disabledHttp = { backendOrigin: configuration.customerApi.origin, allowedOrigins: [], timeoutMs: 15000, maximumBytes: 16384 }
  const origin = () => doc.location.origin
  const authService = services.authentication ?? createAuthService({
    origin,
    ...(configuration.customerApi.enabled ? {} : { configuration: { ...disabledHttp, prefix: '/v1/customer/auth/', restorationIntervalMs: 30000 } }),
  })
  const accountService = services.account ?? createAccountService({
    origin,
    ...(configuration.customerApi.enabled ? {} : { configuration: disabledHttp }),
  })
  const commerceService = services.commerce ?? createCommerceService({
    origin,
    ...(configuration.customerApi.enabled ? {} : { configuration: disabledHttp }),
  })
  const authentication = createAuthController({ state: identity, service: authService, events, now })
  const account = createAccountController({ state: accountState, identity, authentication, service: accountService, now })
  const accountView = createStableStore(account)
  const commerce = createCommerceController({
    state, identity, service: commerceService, guestCommands: state, now,
    ...(services.coordination ? { coordination: services.coordination } : {}),
    ...(services.recovery ? { recovery: services.recovery } : {}),
  })
  const lifecycle = createCommerceLifecycle({
    enabled: true, state, identity, controller: commerce, authentication, doc, now,
  })
  const currency = services.currency ?? createCurrencyService({ now })
  const pricing = createProductPricingService({
    store: state, lifecycle: doc, currencyService: currency,
    loadCurrency: createProductCurrencyLoader({ currency: configuration.currency, now }), now,
  })
  const pricingState = createStableStore(pricing)
  const cartPresentation = createCartPresentation({ state, pricing, currency, document: doc, now })
  const commerceState = Object.freeze({
    subscribe: state.subscribe,
    getSnapshot: () => state.getState().commerce,
  })
  let routerNavigate: ((destination: string, replace: boolean) => void) | undefined
  const access = createProtectedNavigationController(doc, {
    state: identity, controller: authentication, metadata, now,
    checkout: {
      prepare(customerId) {
        const next = state.initializeCheckoutDraft(customerId)
        return !['invalid-data', 'storage-error', 'storage-unavailable'].includes(next.checkoutDraft.readStatus)
          && !['storage-error', 'storage-unavailable'].includes(next.checkoutDraft.writeStatus)
      },
      suspend: state.suspendCheckoutDraft,
      clear() {
        const next = state.clearCustomerCheckoutData()
        state.resetPayment()
        return next.checkoutDraft.writeStatus === 'success'
      },
    },
    navigate(destination, replace) {
      if (!routerNavigate) throw new Error('React Router navigation is not connected.')
      routerNavigate(destination, replace)
    },
  })
  const accessState = createStableStore(access)
  const accountAccess = {
    canAccess: () => access.canAccess() && access.policy.kind === 'protected',
    subscribe: (listener: () => void) => access.subscribe(listener),
  }
  const orders = createOrderController({
    identity, navigation: accountAccess, commerce, state, pricing, authentication, events,
    service: services.orders ?? createOrderService({
      origin, ...(configuration.customerApi.enabled ? {} : { configuration: disabledHttp }),
    }),
  })
  const returns = createReturnController({
    identity, navigation: accountAccess, authentication, events, now, document: doc,
    service: services.returns ?? createReturnService({
      origin, ...(configuration.customerApi.enabled ? {} : { configuration: disabledHttp }),
    }),
    recovery: (customerId, current) => createReturnRecoveryService({
      customerId, current, getStorage: () => {
        if (!doc.defaultView) throw new Error('Return storage is unavailable.')
        return doc.defaultView.localStorage
      },
      locks: doc.defaultView?.navigator.locks,
    }),
  })
  const returnState = createStableStore(returns)
  const paymentEntry = createPaymentEntry({
    state, source, configuration: configuration.checkout,
    captureAccess: () => access.canAccess('checkout') ? captureCustomerAccess(identity, now) : null,
  })
  const checkout = createCheckoutBoundary({
    state, pricing, configuration: configuration.checkout, currency,
    canAccess: () => access.canAccess('payment'),
    entryStatus: paymentEntry.getStatus,
    submissionEnabled: configuration.features.paymentUi,
  })
  const orderContext = createCheckoutController({
    state, pricing, currency, boundary: checkout, entry: paymentEntry, access, identity, commerce,
    source, enabled: configuration.features.paymentUi,
    getStorage: () => {
      if (!doc.defaultView) throw new Error('Checkout storage is unavailable.')
      return doc.defaultView.localStorage
    },
    service: services.payment ?? createPaymentService({
      origin, ...(configuration.customerApi.enabled ? {} : {
        configuration: { ...paymentConfiguration, allowedOrigins: [] },
      }),
    }),
    now,
  })
  checkoutItems = () => {
    const purchase = orderContext.getPurchase()
    return purchase ? [purchase] : null
  }
  let started: Promise<void> | undefined
  let disposed = false
  let offAuthPrivacy = () => {}
  let offAccountLifecycle = () => {}

  function start() {
    if (disposed) return Promise.reject(new Error('TechStore runtime is disposed.'))
    if (started) return started
    pricingState.connect()
    accountView.connect()
    returnState.connect()
    offAccountLifecycle = connectAccountLifecycle(account, doc)
    cartPresentation.connect()
    orderContext.connect()
    accessState.connect()
    offAuthPrivacy = identity.subscribe((snapshot) => {
      if (snapshot.status !== 'authenticated') state.suspendCheckoutDraft()
      if (snapshot.status === 'anonymous') {
        const next = state.clearCustomerCheckoutData()
        state.resetPayment()
        if (next.checkoutDraft.writeStatus !== 'success') onError(new Error('Checkout privacy clearing failed.'))
      }
    })
    const catalogue = state.initialize()
    const commerceReady = lifecycle.start()
    const authReady = authentication.initialize()
    // Independent domains publish their own unavailable/error snapshots; never infer anonymous.
    started = Promise.allSettled([catalogue, authReady, commerceReady]).then(async (results) => {
      if (disposed) return
      for (const result of results) {
        if (result.status === 'rejected') {
          const disabled = !configuration.customerApi.enabled && !services.authentication
            && result.reason instanceof Error && 'code' in result.reason
            && result.reason.code === 'AUTHENTICATION_DISABLED'
          if (!disabled) onError(result.reason)
        }
      }
      await lifecycle.reconcile()
    })
    return started
  }

  return Object.freeze({
    getResetToken: () => resetToken,
    clearResetToken,
    configuration, state, identity, accountState, authentication, account, commerce,
    accountView, orders, returns, returnState,
    events, pricing, pricingState, formatMoney: currency.formatMoney,
    commerceState, access, accessState, checkout, paymentEntry, cartPresentation, orderContext,
    start,
    retryCommerce: () => lifecycle.reconcile(),
    connectNavigation(navigate: (destination: string, replace: boolean) => void) {
      if (routerNavigate) throw new Error('React Router already owns runtime navigation.')
      routerNavigate = navigate
      return () => { if (routerNavigate === navigate) routerNavigate = undefined }
    },
    dispose() {
      if (disposed) return
      disposed = true
      clearResetToken()
      doc.defaultView?.removeEventListener('pagehide', clearResetToken)
      offAuthPrivacy()
      offAccountLifecycle()
      accountView.dispose()
      returnState.dispose()
      orders.dispose()
      returns.dispose()
      accessState.dispose()
      access.dispose()
      checkout.dispose()
      orderContext.dispose()
      paymentEntry.dispose()
      pricingState.dispose()
      cartPresentation.dispose()
      account.dispose()
      lifecycle.dispose()
      authentication.dispose()
      state.disposeCheckoutDetails()
      routerNavigate = undefined
    },
  })
}

export type AppRuntime = ReturnType<typeof createRuntime>
