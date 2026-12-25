import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { runtimeFixture } from './runtime-fixture'
import { createCheckoutController } from '../../src/domain/controllers/checkout-controller'
import createPaymentEntry from '../../src/domain/checkout/payment-entry.js'
import createPaymentService from '../../src/domain/services/payment-service.js'
import { captureCustomerAccess } from '../../src/domain/state/auth-state.js'
import { buildPurchaseUrl, buildOrderConfirmationUrl, readCommerceRoute } from '../../src/domain/utils/product-navigation.js'
import { confirmedOrder } from '../../src/features/checkout/fixtures'
import { validateAuthDestination, buildAuthModeUrl } from '../../src/domain/utils/auth-navigation.js'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'
import { createCheckoutBoundary } from '../../src/app/runtime/checkout-boundary'

vi.mock('../../src/domain/services/location-service.js', () => ({
  locationOptionLimit: 5000,
  default: {
    peekCountries: () => [{ iso2: 'IN', name: 'India', dialCode: '+91' }],
    peekStates: () => [{ name: 'Karnataka' }],
    peekCities: () => ['Bengaluru'],
    getCountries: async () => [], getStates: async () => [], getCities: async () => [],
  },
}))
const runtimes: AppRuntime[] = []
beforeEach(() => { history.replaceState(null, '', '/local/checkout'); sessionStorage.clear(); localStorage.clear() })
afterEach(() => { runtimes.splice(0).forEach((runtime) => runtime.dispose()) })

async function fixture() {
  const f = runtimeFixture({ authenticated: true })
  runtimes.push(f.runtime)
  vi.mocked(f.commerce.readSnapshot).mockResolvedValue({
    source: 'local', revision: 1, wishlist: [], savedForLater: [],
    cart: [{ entryId: '22222222-2222-4222-8222-222222222222', productId: 'SYNTH-2', variantId: null, quantity: 2, reservedQuantity: 0 }],
  })
  await f.runtime.start()
  await f.runtime.access.setRoute(window.location.href)
  const service = createPaymentService({ fetchImpl: async () => { throw new Error('Unexpected request') } })
  const readOrder = vi.fn<typeof service.getOrder>(async () => ({ ...confirmedOrder, source: 'local' }))
  const submit = vi.fn<typeof service.submitBuyNowOrder>(async (_input, id, options) => {
    if (!options?.canDispatch?.() || !options.onDispatch?.()) throw new Error('Synthetic dispatch was not authorized.')
    return { submissionId: id, status: 'unknown', orderId: null, updatedAt: Date.now() }
  })
  const discover = vi.fn<typeof service.getBuyNowUnresolved>(async () => null)
  const check = vi.fn<typeof service.getBuyNowSubmission>(async (id) => ({ submissionId: id, status: 'unknown', orderId: null, updatedAt: Date.now() }))
  const entry = createPaymentEntry({ state: f.runtime.state, source: 'local', configuration: f.configuration.checkout,
    captureAccess: () => captureCustomerAccess(f.runtime.identity), loadLocations: async () => {} })
  const controller = createCheckoutController({
    state: f.runtime.state, pricing: f.runtime.pricing, currency: f.currency,
    boundary: createCheckoutBoundary({ state: f.runtime.state, pricing: f.runtime.pricing,
      currency: f.currency, configuration: f.configuration.checkout, canAccess: () => true, entryStatus: entry.getStatus }),
    entry, access: { canAccess: () => true, navigate: vi.fn(async () => true), getEpoch: () => 1 },
    identity: f.runtime.identity, commerce: f.runtime.commerce,
    source: 'local', enabled: true, getStorage: () => localStorage,
    service: { ...service, getOrder: readOrder, submitBuyNowOrder: submit, getBuyNowUnresolved: discover, getBuyNowSubmission: check },
  })
  controller.connect()
  controller.setRoute(buildPurchaseUrl('payment', 'local', { productId: 'SYNTH-1', quantity: 1 }))
  await controller.load()
  const registrations = (['contact', 'address', 'shipping', 'summary'] as const).map((role) => {
    const registration = controller.register(role); registration.setStatus('ready'); return registration
  })
  f.runtime.state.setContactDetails({ firstName: 'Synthetic', lastName: 'Shopper', email: 'synthetic@example.test', dialCountry: 'IN', mobile: '9876543210' })
  f.runtime.state.setDeliveryAddressDetails({ addressLine1: 'Synthetic test street', country: 'IN', postalCode: '560001' })
  f.runtime.state.setDeliveryAddressDetails({ state: 'Karnataka' })
  f.runtime.state.setDeliveryAddressDetails({ city: 'Bengaluru' })
  await f.runtime.state.refreshProducts()
  await vi.waitFor(() => expect(f.runtime.pricing.getSnapshot().status).toBe('ready'))
  return { ...f, controller, entry, submit, discover, check, readOrder,
    dispose() { registrations.forEach((registration) => registration.dispose()); controller.dispose(); entry.dispose() } }
}

it('coalesces duplicate confirmation loads and automatically refreshes account cart after the journal is gone', async () => {
  const f = await fixture()
  try {
    f.controller.setRoute(buildOrderConfirmationUrl('local', confirmedOrder.orderId))
    const reads = f.commerce.readSnapshot.mock.calls.length
    await Promise.all([f.controller.loadCompletedOrder(confirmedOrder.orderId), f.controller.loadCompletedOrder(confirmedOrder.orderId)])
    expect(f.readOrder).toHaveBeenCalledTimes(1)
    expect(f.commerce.readSnapshot).toHaveBeenCalledTimes(reads + 1)
    expect(f.controller.getSnapshot()).toMatchObject({ status: 'ready', error: '', completed: { orderId: confirmedOrder.orderId } })
    expect(f.runtime.state.getState().cart).toMatchObject([{ productId: 'SYNTH-2', quantity: 2 }])
    await f.controller.loadCompletedOrder(confirmedOrder.orderId)
    expect(f.controller.getSnapshot().error).toBe('')
    expect(f.submit).not.toHaveBeenCalled()
    expect(f.check).not.toHaveBeenCalled()
  } finally { f.dispose() }
})

it('confirmation for Buy Now preserves matching and unrelated cart entries without payment or cart mutation', async () => {
  const f = await fixture()
  try {
    f.controller.setRoute(buildOrderConfirmationUrl('local', confirmedOrder.orderId, true))
    f.commerce.readSnapshot.mockResolvedValue({ source: 'local', revision: 2, savedForLater: [], wishlist: [], cart: [
      { entryId: '22222222-2222-4222-8222-222222222222', productId: 'SYNTH-2', variantId: null, quantity: 2, reservedQuantity: 0 },
      { entryId: '44444444-4444-4444-8444-444444444444', productId: 'SYNTH-1', variantId: null, quantity: 2, reservedQuantity: 0 },
    ] })
    await f.runtime.commerce.refresh()
    const cart = f.runtime.state.getState().cart
    const reads = f.commerce.readSnapshot.mock.calls.length
    await f.controller.loadCompletedOrder(confirmedOrder.orderId)
    expect(f.runtime.state.getState().cart).toBe(cart)
    expect(f.commerce.readSnapshot).toHaveBeenCalledTimes(reads)
    expect(f.controller.getSnapshot().error).toBe('')
    expect(f.submit).not.toHaveBeenCalled()
  } finally { f.dispose() }
})

it('retains confirmed order details and compact failure feedback when account cart GET genuinely fails', async () => {
  const f = await fixture()
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    f.controller.setRoute(buildOrderConfirmationUrl('local', confirmedOrder.orderId))
    f.commerce.readSnapshot.mockRejectedValueOnce(new Error('Synthetic cart read failed'))
    await f.controller.loadCompletedOrder(confirmedOrder.orderId)
    expect(f.controller.getSnapshot()).toMatchObject({ status: 'ready', completed: { orderId: confirmedOrder.orderId },
      error: 'Order confirmed. Your cart could not be refreshed; reload to check again.' })
    expect(f.submit).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledWith('PAYMENT_CART_REFRESH_FAILED', expect.any(Error))
    await f.controller.loadCompletedOrder(confirmedOrder.orderId)
    expect(f.controller.getSnapshot().error).toBe('')
    expect(f.submit).not.toHaveBeenCalled()
  } finally { log.mockRestore(); f.dispose() }
})

it('validates source-aware independent purchase URLs and rejects unknown, repeated or invalid quantities', () => {
  const url = buildPurchaseUrl('checkout', 'local', { productId: 'P001', quantity: 2 })
  expect(readCommerceRoute(url, { count: 1, value: 'local' })).toMatchObject({ status: 'selected', buyNow: true, purchase: { productId: 'P001', quantity: 2 } })
  for (const invalid of [url + '&quantity=2', url + '&extra=1', url.replace('quantity=2', 'quantity=0'), url.replace('quantity=2', 'quantity=2.5')]) {
    expect(readCommerceRoute(invalid, { count: 1, value: 'local' }).status).toBe('invalid')
  }
})
it.each(['local', 'dummyjson'] as const)('preserves validated %s purchase intents through protected navigation and sign-in returnTo', (source) => {
  const base = 'http://localhost:4191/product'
  for (const step of ['checkout', 'payment'] as const) {
    const destination = buildPurchaseUrl(step, source, { productId: '81', quantity: 2 })
    expect(validateAuthDestination(destination, base)).toBe(destination)
    expect(new URL(buildAuthModeUrl('login', destination, base), base).searchParams.get('returnTo')).toBe(destination)
    for (const invalid of [destination + '&quantity=2', destination + '&source=local', destination.replace('quantity=2', 'quantity=0')]) {
      expect(validateAuthDestination(invalid, base)).toBeNull()
    }
  }
})
it('projects Buy Now without changing the cart, coalesces submissions and recovers uncertainty using GET only', async () => {
  const f = await fixture()
  try {
    const cart = f.runtime.state.getState().cart
    expect(f.controller.getSnapshot().order.cart.lines.map((line) => line.productId)).toEqual(['SYNTH-1'])
    expect(f.runtime.state.getState().cart).toBe(cart)
    const readiness = f.controller.getSnapshot()
    expect(readiness.canSubmit, JSON.stringify({ status: readiness.status, details: readiness.readiness.details,
      checkout: readiness.readiness.checkout, draft: readiness.app.checkoutDraft, commerce: readiness.app.commerce })).toBe(true)
    const first = f.controller.submit({ method: 'card', outcome: 'success' })
    expect(f.controller.submit({ method: 'card', outcome: 'success' })).toBe(first)
    expect(await f.controller.submit({ method: 'card', outcome: 'failure' })).toEqual({ kind: 'blocked', code: 'PAYMENT_BUSY' })
    expect((await first).kind).toBe('unknown')
    expect(f.submit).toHaveBeenCalledTimes(1)
    expect(f.submit.mock.calls[0]?.[0].items).toEqual([{ productId: 'SYNTH-1', quantity: 1 }])
    expect(f.runtime.state.getState().cart).toBe(cart)
    expect((await f.controller.checkPending()).kind).toBe('unknown')
    expect(f.check).toHaveBeenCalledTimes(1)
    expect(f.submit).toHaveBeenCalledTimes(1)
  } finally { f.dispose() }
})
it('retires an in-flight payment when the purchase route changes instead of reusing its promise', async () => {
  const f = await fixture()
  try {
    let finish!: () => void
    f.submit.mockImplementation(async (_input, id, options) => {
      if (!options?.canDispatch?.() || !options.onDispatch?.()) throw new Error('Synthetic dispatch was not authorized.')
      await new Promise<void>((resolve) => { finish = resolve })
      return { submissionId: id, status: 'unknown', orderId: null, updatedAt: Date.now() }
    })
    const payment = f.controller.submit({ method: 'card', outcome: 'success' })
    await vi.waitFor(() => expect(f.submit).toHaveBeenCalledTimes(1))
    f.controller.setRoute(buildPurchaseUrl('payment', 'local', { productId: 'SYNTH-2', quantity: 1 }))
    const next = f.controller.submit({ method: 'card', outcome: 'success' })
    expect(next).not.toBe(payment)
    finish()
    expect(await payment).toEqual({ kind: 'retired' })
    expect(f.controller.getPurchase()?.productId).toBe('SYNTH-2')
    expect((await next).kind).toBe('unknown')
    expect(f.check).toHaveBeenCalledTimes(1)
    expect(f.submit).toHaveBeenCalledTimes(1)
  } finally { f.dispose() }
})
it('keeps missing sections and expired drafts ineligible for submission', async () => {
  const f = await fixture()
  try {
    const registration = f.controller.register('billing')
    registration.setStatus('loading')
    f.runtime.state.setBillingSameAsDelivery(false)
    expect(f.controller.getSnapshot().canSubmit).toBe(false)
    registration.dispose()
    expect((await f.controller.submit({ method: 'card', outcome: 'success' })).kind).toBe('blocked')
    expect(f.submit).not.toHaveBeenCalled()
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(await f.controller.proceedToPayment()).toBe(false)
      expect(f.controller.getSnapshot().error).toMatch(/Complete and save the required checkout details/)
    } finally { logged.mockRestore() }
  } finally { f.dispose() }
})
