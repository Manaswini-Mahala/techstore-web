import { StrictMode } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { createRuntime } from '../../src/app/runtime/create-runtime'
import { useAppState } from '../../src/hooks/useAppState'
import { useAuthState } from '../../src/hooks/useAuthState'
import { useCommerceState } from '../../src/hooks/useCommerceState'
import { usePricingState } from '../../src/hooks/usePricingState'
import { applicationEvents, APPLICATION_EVENTS } from '../../src/domain/events/application-events.js'
import { runtimeFixture } from './runtime-fixture'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'
import type { ProductDiscoveryState } from '../../src/domain/models/product-discovery'

const runtimes: AppRuntime[] = []
beforeEach(() => {
  history.replaceState(null, '', '/local/')
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => { for (const runtime of runtimes.splice(0)) runtime.dispose() })
function fixture(authenticated = false) {
  const value = runtimeFixture({ authenticated })
  runtimes.push(value.runtime)
  return value
}
function Probe() {
  const app = useAppState()
  const auth = useAuthState()
  const commerce = useCommerceState()
  const pricing = usePricingState()
  return <output>{[app.status, app.searchQuery, auth.status, commerce.mode, pricing.status, pricing.targetCurrency].join('|')}</output>
}

describe('application runtime lifecycle', () => {
  it('coalesces startup, shares pricing and publishes immutable state through Strict Mode hooks', async () => {
    const f = fixture()
    const first = f.runtime.start()
    expect(f.runtime.start()).toBe(first)
    const active = new Set<(value: ProductDiscoveryState) => void>()
    const tracked = {
      ...f.runtime,
      state: {
        ...f.runtime.state,
        subscribe(listener: (value: ProductDiscoveryState) => void) {
          active.add(listener)
          const off = f.runtime.state.subscribe(listener)
          return () => { active.delete(listener); return off() }
        },
      },
    }
    const view = render(<StrictMode><RuntimeContext value={tracked}><Probe /></RuntimeContext></StrictMode>)
    await first
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('ready||anonymous|guest|ready|INR'))
    expect(active.size).toBe(1)
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.authentication.restoreSession).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    const snapshot = f.runtime.state.getState()
    expect(f.runtime.state.getState()).toBe(snapshot)
    expect(Object.isFrozen(snapshot)).toBe(true)
    const price = f.runtime.pricingState.getSnapshot()
    expect(f.runtime.pricingState.getSnapshot()).toBe(price)
    expect(price.amounts['SYNTH-1'].minorUnits).toBe(900000)
    act(() => { f.runtime.state.applyFilters({ searchQuery: 'tablet' }) })
    expect(screen.getByRole('status')).toHaveTextContent('ready|tablet|anonymous|guest|ready|INR')
    expect(f.runtime.pricingState.getSnapshot()).toBe(price)
    view.unmount()
    expect(active.size).toBe(0)
    f.runtime.dispose()
    expect(f.leaseRelease).toHaveBeenCalledTimes(1)
    expect(f.authentication.dispose).toHaveBeenCalledTimes(1)
    expect(f.commerce.dispose).toHaveBeenCalledTimes(1)
    expect(f.account.dispose).toHaveBeenCalledTimes(1)
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
    expect(f.onError).not.toHaveBeenCalled()
  })

  it('keeps state/Event Bus ownership isolated and releases application event listeners on disposal', async () => {
    const f = fixture(true)
    await f.runtime.start()
    expect(f.runtime.state.getState().commerce.mode).toBe('account')
    applicationEvents.publish(APPLICATION_EVENTS.AUTH_RECONCILIATION_REQUESTED, { reason: 'payment' })
    await act(async () => {})
    expect(f.authentication.restoreSession).toHaveBeenCalledTimes(1)
    f.runtime.events.publish(APPLICATION_EVENTS.AUTH_RECONCILIATION_REQUESTED, { reason: 'payment' })
    await waitFor(() => expect(f.authentication.restoreSession).toHaveBeenCalledTimes(2))
    f.runtime.dispose()
    const calls = vi.mocked(f.authentication.restoreSession).mock.calls.length
    f.runtime.events.publish(APPLICATION_EVENTS.AUTH_RECONCILIATION_REQUESTED, { reason: 'payment' })
    await act(async () => {})
    expect(f.authentication.restoreSession).toHaveBeenCalledTimes(calls)
    await expect(f.runtime.start()).rejects.toThrow('disposed')
  })

  it('does not silently price in USD when INR exchange rates are unavailable', async () => {
    const f = fixture()
    f.loadRates.mockRejectedValue(new Error('Synthetic rate outage'))
    await f.runtime.start()
    await waitFor(() => expect(f.runtime.pricingState.getSnapshot().status).toBe('error'))
    const prices = f.runtime.pricingState.getSnapshot()
    expect(prices.targetCurrency).toBe('INR')
    expect(prices.amounts).toEqual({})
    expect(f.runtime.pricing.formatPrice('SYNTH-1')).toBeNull()
  })

  it('preserves catalogue failures instead of presenting an empty successful catalogue', async () => {
    const f = fixture()
    f.catalogue.loadProducts.mockRejectedValue(new Error('Synthetic catalogue failure'))
    await f.runtime.start()
    expect(f.runtime.state.getState().status).toBe('error')
    expect(f.runtime.state.getState().error).not.toBeNull()
    expect(f.onError).toHaveBeenCalledTimes(1)
  })

  it('uses original fail-closed transports when customer activation is disabled', async () => {
    const base = fixture()
    base.runtime.dispose()
    const runtime = createRuntime({
      configuration: base.configuration, document,
      services: { catalogue: base.catalogue, currency: base.currency },
    })
    runtimes.push(runtime)
    await runtime.start()
    expect(runtime.identity.getSnapshot().status).toBe('unavailable')
    expect(runtime.state.getState().commerce.mode).toBe('blocked')
    expect(runtime.identity.getSnapshot().operation.failure?.code).toBe('AUTHENTICATION_DISABLED')
    await expect(runtime.authentication.login({ email: 'synthetic@example.test', password: 'SyntheticPass123' }))
      .rejects.toMatchObject({ code: 'AUTHENTICATION_DISABLED' })
  })
})
