import validateCheckout, { validateCheckoutDetails } from '../../domain/checkout/validation.js'
import { paymentDraftReady } from '../../domain/checkout/payment-entry.js'
import { selectOrder } from '../../domain/selectors/order-selectors.js'
import type { createAppState } from '../../domain/state/app-state.js'
import type { ProductPricingServiceContract } from '../../domain/models/product-discovery'
import type { CheckoutRole, CheckoutSectionStatus, OwnedCheckoutConfiguration } from '../../domain/models/checkout'
import type { CurrencyServiceContract } from '../../domain/models/services'

type Role = CheckoutRole | 'billing'
type Status = Extract<CheckoutSectionStatus, 'loading' | 'ready' | 'error'>

export function createCheckoutBoundary({
  state, pricing, configuration, currency, canAccess, entryStatus, submissionEnabled = false,
}: {
  state: ReturnType<typeof createAppState>
  pricing: ProductPricingServiceContract
  configuration: OwnedCheckoutConfiguration
  currency: CurrencyServiceContract
  canAccess: () => boolean
  entryStatus: () => string
  submissionEnabled?: boolean
}) {
  const registrations = new Map<Role, { token: symbol; status: Status }>()
  let disposed = false
  function status(role: Role): CheckoutSectionStatus {
    return registrations.get(role)?.status ?? 'missing'
  }
  return Object.freeze({
    configuration,
    register(role: Role) {
      if (disposed || !['contact', 'address', 'shipping', 'summary', 'billing'].includes(role)) {
        throw new TypeError('Invalid checkout lifecycle registration.')
      }
      if (registrations.has(role)) throw new Error(`Duplicate checkout registration: ${role}.`)
      const registration = { token: Symbol(role), status: 'loading' as Status }
      registrations.set(role, registration)
      return Object.freeze({
        setStatus(next: Status) {
          if (disposed || registrations.get(role) !== registration) throw new Error('Checkout registration is retired.')
          if (!['loading', 'ready', 'error'].includes(next)) throw new TypeError('Invalid checkout section status.')
          registration.status = next
        },
        dispose() {
          if (registrations.get(role) === registration) registrations.delete(role)
        },
      })
    },
    getReadiness(orderOverride?: ReturnType<typeof selectOrder>) {
      const app = state.getState()
      const order = orderOverride ?? selectOrder(app, pricing.getSnapshot(), app.checkout, currency, true)
      const input = {
        contactSchema: configuration.contact,
        addressSchema: configuration.address,
        billingSchema: configuration.billing,
        contactValues: app.checkoutDetails.contact,
        addressValues: app.checkoutDetails.deliveryAddress,
        billingValues: app.checkoutDetails.billingSameAsDelivery
          ? app.checkoutDetails.deliveryAddress : app.checkoutDetails.billingAddress,
        billingRequired: !app.checkoutDetails.billingSameAsDelivery,
        shippingMethodId: app.checkout.shippingMethodId,
        order,
        couponStatus: app.checkout.coupon.status,
      }
      const checkout = validateCheckout({
        ...input,
        sections: { contact: status('contact'), address: status('address'), shipping: status('shipping'), summary: status('summary') },
      })
      const details = validateCheckoutDetails(input)
      const registered = (['contact', 'address', 'shipping', 'summary'] as const)
        .every((role) => status(role) === 'ready')
        && (app.checkoutDetails.billingSameAsDelivery || status('billing') === 'ready')
      const paymentReady = !disposed && registered && canAccess() && order.canProceed
        && entryStatus() === 'ready' && details.valid && paymentDraftReady(state, Date.now(), true)
      return Object.freeze({
        order,
        checkout,
        details,
        paymentReady,
        canSubmit: submissionEnabled && paymentReady,
        deferred: submissionEnabled ? null : 'Payment submission is disabled in this runtime.',
      })
    },
    dispose() { disposed = true; registrations.clear() },
  })
}
