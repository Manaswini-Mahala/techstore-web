import { selectOrder } from '../../domain/selectors/order-selectors.js'
import { MAX_TIMER_DELAY_MS } from '../../domain/constants/runtime-constants.js'
import type { createAppState } from '../../domain/state/app-state.js'
import type { ProductPricingServiceContract } from '../../domain/models/product-discovery'
import type { CurrencyServiceContract } from '../../domain/models/services'

export function createCartPresentation({
  state, pricing, currency, document: doc, now,
}: {
  state: ReturnType<typeof createAppState>
  pricing: ProductPricingServiceContract
  currency: CurrencyServiceContract
  document: Document
  now: () => number
}) {
  function project() {
    const app = state.getState()
    const prices = pricing.getSnapshot()
    return Object.freeze({ app, prices, order: selectOrder(app, prices, app.checkout, currency, true) })
  }
  let snapshot = project()
  const listeners = new Set<() => void>()
  let active = false
  let updating = false
  let offState = () => {}
  let offPricing = () => {}
  let timer: ReturnType<typeof setTimeout> | undefined
  let deadline: number | null = null

  function armExpiry() {
    const expiry = snapshot.app.checkout.appliedCoupon?.definition.expiresAt
    const next = expiry && doc.visibilityState !== 'hidden' ? Date.parse(expiry) : null
    if (deadline === next) return
    clearTimeout(timer)
    deadline = next
    if (next === null) return
    timer = setTimeout(() => {
      deadline = null
      if (!active) return
      if (now() >= next) void state.revalidateCoupon()
      update()
    }, Math.min(Math.max(0, next - now()), MAX_TIMER_DELAY_MS))
  }
  function update() {
    if (!active || updating) return
    updating = true
    try {
      if (state.getState().status === 'ready') state.initializeCheckoutPreferences()
      if (snapshot.app !== state.getState() || snapshot.prices !== pricing.getSnapshot()) snapshot = project()
      armExpiry()
    } finally { updating = false }
    const published = snapshot
    for (const listener of listeners) {
      if (snapshot === published && listeners.has(listener)) listener()
    }
  }
  function resume() {
    if (doc.visibilityState !== 'hidden' && active) void state.revalidateCoupon()
    armExpiry()
    update()
  }
  return Object.freeze({
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    connect() {
      if (active) return
      active = true
      offState = state.subscribe(update)
      offPricing = pricing.subscribe(update)
      doc.addEventListener('visibilitychange', resume)
      update()
    },
    dispose() {
      active = false
      offState()
      offPricing()
      doc.removeEventListener('visibilitychange', resume)
      clearTimeout(timer)
      listeners.clear()
    },
  })
}

export type CartPresentation = ReturnType<typeof createCartPresentation>
export type CartPresentationSnapshot = ReturnType<CartPresentation['getSnapshot']>
