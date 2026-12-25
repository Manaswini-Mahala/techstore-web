import type { CustomerOrderSnapshot } from '../../domain/models/customer-payment'
import type { Money } from '../../domain/models/currency'

const money = (minorUnits: number, currency: Money['currency'] = 'INR'): Money => ({ minorUnits, currency, fractionDigits: 2 })
const rate = { base: 'USD' as const, target: 'INR' as const, rate: 90, asOf: '2026-12-26',
  provider: 'Synthetic fixture', fetchedAt: 1000, expiresAt: 2000 }
export const confirmedLines = [{ productId: 'SYNTH-1', name: 'Synthetic laptop', image: '/icons/laptop.svg', quantity: 2,
  unitPrice: money(9000), lineTotal: money(18000), canonicalUnitPrice: money(100, 'USD'), canonicalLineTotal: money(200, 'USD') }]

export const confirmedOrder: CustomerOrderSnapshot = {
  version: 1, orderId: '11111111-1111-4111-8111-111111111111', orderReference: 'ORD-SYNTHETIC',
  source: 'dummyjson', completedAt: '2026-12-26T00:30:00.000Z',
  lines: confirmedLines,
  canonicalTotals: { subtotal: money(200, 'USD'), shipping: money(0, 'USD'), discount: money(0, 'USD'), tax: money(36, 'USD'), total: money(236, 'USD') },
  displayedTotals: { subtotal: money(18000), shipping: money(0), discount: money(0), tax: money(3240), total: money(21240) },
  shippingMethodId: 'standard', couponCode: null, paymentMethod: 'card', paymentStatus: 'simulated_paid', outcome: 'simulated',
  fulfillment: { recipientName: 'Synthetic Shopper', email: 'synthetic@example.test', mobile: '+91 9876543210',
    deliveryAddress: { line1: 'Synthetic street', line2: '', city: 'Bengaluru', region: 'Karnataka', postalCode: '560001', countryCode: 'IN' } },
  pricingEvidence: { ruleRevision: 1, coupon: null, fx: { base: rate.base, target: rate.target, rate: rate.rate, asOf: rate.asOf }, rate },
}
