import type { AccountProfile, SavedAddress } from '../../domain/models/account'
import type { HistoricalOrder, OrderView } from '../../domain/models/order-history'
import type { RefundBreakdown, ReturnEligibility, ReturnDetails, ReturnSnapshot } from '../../domain/models/returns'
import createReturnState from '../../domain/state/return-state.js'
import { confirmedOrder } from '../checkout/fixtures'
import { validateOrderQuery } from '../../domain/config/orders.js'

export const profileFixture: AccountProfile = { customerId: '22222222-2222-4222-8222-222222222222', fullName: 'Synthetic Shopper',
  email: 'synthetic@example.test', createdAt: 1000, mobile: '+919000000001', dateOfBirth: null }
export const addressFixture: SavedAddress = { addressId: '33333333-3333-4333-8333-333333333333', label: 'Synthetic Home',
  deliveryAddress: { line1: '1 Synthetic Street', line2: '', city: 'Bengaluru', region: 'Karnataka', postalCode: '560001', countryCode: 'IN' },
  isDefault: true, createdAt: 1000, updatedAt: 1000 }
export const historicalFixture: HistoricalOrder = { order: confirmedOrder, delivery: { status: 'delivered',
  events: [{ status: 'confirmed', recordedAt: Date.parse(confirmedOrder.completedAt) }, { status: 'delivered', recordedAt: Date.parse(confirmedOrder.completedAt) + 60000 }] } }
export const orderViewFixture: OrderView = {
  owner: { customerId: profileFixture.customerId, epoch: 1 }, query: validateOrderQuery(), status: 'ready', error: null,
  selectedId: null, detail: null, detailStatus: 'idle', detailError: null, buying: false,
  list: { orders: [{ orderId: confirmedOrder.orderId, orderReference: confirmedOrder.orderReference, source: 'dummyjson',
    completedAt: confirmedOrder.completedAt, itemCount: 2, lineCount: 1, thumbnails: [{ name: 'Synthetic laptop', image: '/icons/laptop.svg' }],
    total: confirmedOrder.displayedTotals.total, paymentStatus: 'simulated_paid', deliveryStatus: 'delivered' }], total: 1, page: 1, pageSize: 10 },
}
export const refundFixture: RefundBreakdown = { currency: 'INR', fractionDigits: 2, subtotalMinor: 9000, discountMinor: 0, taxMinor: 1620,
  shippingMinor: 0, merchandiseTotalMinor: 10620, totalMinor: 10620, paymentCollection: 'simulated_paid', simulated: true }
const deliveredAt = Date.parse(confirmedOrder.completedAt) + 60000
export const eligibilityFixture: ReturnEligibility = {
  orderId: confirmedOrder.orderId, orderReference: confirmedOrder.orderReference, eligible: true, reason: null,
  deliveredAt, eligibleUntil: deliveredAt + 30 * 86400000, paymentCollection: 'simulated_paid', currency: 'INR', reasons: ['damaged', 'wrong_item'],
  products: [{ lineId: `${confirmedOrder.orderId}:0`, productId: 'SYNTH-1', variantId: null, name: 'Synthetic laptop', image: '/icons/laptop.svg',
    purchasedQuantity: 2, reservedQuantity: 0, remainingQuantity: 2 }],
}
export const returnFixture: ReturnDetails = {
  orderId: confirmedOrder.orderId, orderReference: confirmedOrder.orderReference, returnId: '44444444-4444-4444-8444-444444444444',
  returnReference: 'RET-SYNTHETIC', policyRevision: 1, requestedAt: deliveredAt + 1000, status: 'requested',
  deliveredAt, eligibleUntil: eligibilityFixture.eligibleUntil!, attachments: [], approvedRefund: null, simulatedCompletedRefund: null,
  items: [{ lineId: eligibilityFixture.products[0].lineId, productId: 'SYNTH-1', variantId: null, quantity: 1, reason: 'damaged', comment: null,
    ranges: [{ start: 0, end: 1 }], refund: refundFixture }],
  estimatedRefund: refundFixture, events: [{ status: 'requested', recordedAt: deliveredAt + 1000 }],
}
const ready = <T,>(data: T) => ({ status: 'ready' as const, data, error: null })
export const returnSnapshotFixture: ReturnSnapshot = {
  ...createReturnState().getSnapshot(), owner: { customerId: profileFixture.customerId, epoch: 1 },
  eligibleOrders: ready({ orders: [{ orderId: confirmedOrder.orderId, orderReference: confirmedOrder.orderReference, deliveredAt,
    eligibleUntil: returnFixture.eligibleUntil, currency: 'INR', paymentCollection: 'simulated_paid', remainingQuantity: 2 }],
  total: 1, page: 1, pageSize: 10 }),
  selectedOrder: ready(eligibilityFixture),
  history: ready({ returns: [{ returnId: returnFixture.returnId, returnReference: returnFixture.returnReference, status: 'requested',
    requestedAt: returnFixture.requestedAt, orderId: returnFixture.orderId, quantity: 1, estimatedRefund: refundFixture,
    approvedRefund: null, simulatedCompletedRefund: null }], total: 1, page: 1, pageSize: 10 }),
  draft: { orderId: confirmedOrder.orderId, items: [{ lineId: eligibilityFixture.products[0].lineId, quantity: 1, reason: '', comment: null }],
    attachments: [], step: 'return_details', confirmed: false },
}
