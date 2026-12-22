import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { runtimeFixture } from './runtime-fixture'
import createPaymentEntry from '../../src/domain/checkout/payment-entry.js'
import { captureCustomerAccess } from '../../src/domain/state/auth-state.js'
import { formSchemaKey } from '../../src/domain/forms/schema.js'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'

let runtime: AppRuntime | undefined
beforeEach(() => { history.replaceState(null, '', '/local/checkout'); localStorage.clear(); sessionStorage.clear() })
afterEach(() => { runtime?.dispose(); runtime = undefined })

it('replaces authored DOM registration with explicit owner-scoped roles and keeps missing sections unready', async () => {
  const f = runtimeFixture({ authenticated: true })
  runtime = f.runtime
  await runtime.start()
  const before = runtime.checkout.getReadiness()
  expect(before.checkout.sections.contact.status).toBe('missing')
  expect(before.paymentReady).toBe(false)
  const contact = runtime.checkout.register('contact')
  contact.setStatus('ready')
  expect(runtime.checkout.getReadiness().checkout.sections.contact.status).toBe('ready')
  expect(() => runtime!.checkout.register('contact')).toThrow('Duplicate')
  contact.dispose()
  expect(runtime.checkout.getReadiness().checkout.sections.contact.status).toBe('missing')
  expect(() => contact.setStatus('ready')).toThrow('retired')
})

it('loads the same owned schemas for checkout/payment, coalesces initialization and never requests checkout HTML', async () => {
  const f = runtimeFixture({ authenticated: true })
  runtime = f.runtime
  await runtime.start()
  await runtime.access.setRoute(window.location.href)
  const loadLocations = vi.fn(async () => {})
  const entry = createPaymentEntry({
    state: runtime.state, source: 'local', configuration: f.configuration.checkout,
    captureAccess: () => captureCustomerAccess(f.runtime.identity),
    loadLocations,
  })
  const first = entry.load()
  expect(entry.load()).toBe(first)
  await first
  expect(entry.getStatus()).toBe('ready')
  expect(loadLocations).toHaveBeenCalledTimes(1)
  const contact = runtime.state.getContactSchema()
  const address = runtime.state.getDeliveryAddressSchema()
  const billing = runtime.state.getDeliveryAddressSchema('billing')
  if (!contact || !address || !billing) throw new Error('Owned schemas must be registered.')
  expect(formSchemaKey(contact)).toBe(formSchemaKey(f.configuration.checkout.contact))
  expect(formSchemaKey(address)).toBe(formSchemaKey(billing))
  expect(runtime.checkout.getReadiness().paymentReady).toBe(false)
  const contactTarget = runtime.state.captureContactTarget()
  const addressTarget = runtime.state.captureDeliveryAddressTarget()
  expect(contactTarget.isCurrent()).toBe(true)
  expect(addressTarget.isCurrent()).toBe(true)
  entry.dispose()
  expect(contactTarget.isCurrent()).toBe(false)
  expect(addressTarget.isCurrent()).toBe(false)
})

it('rejects retired checkout owners and releases schema registrations when async preparation is disposed', async () => {
  const f = runtimeFixture({ authenticated: true })
  runtime = f.runtime
  await runtime.start()
  let release = () => {}
  const waiting = new Promise<void>((resolve) => { release = resolve })
  const entry = createPaymentEntry({
    state: runtime.state, source: 'local', configuration: f.configuration.checkout,
    captureAccess: () => captureCustomerAccess(f.runtime.identity),
    loadLocations: async () => waiting,
  })
  const pending = entry.load()
  await Promise.resolve()
  const target = runtime.state.captureContactTarget()
  expect(target.isCurrent()).toBe(true)
  entry.dispose()
  release()
  await expect(pending).rejects.toThrow('superseded')
  expect(target.isCurrent()).toBe(false)
  expect(entry.getStatus()).toBe('idle')
  await expect(entry.load()).rejects.toThrow('disposed')
})

it('cancels the disposed entry location waiter without publishing readiness', async () => {
  const f = runtimeFixture({ authenticated: true })
  runtime = f.runtime
  await runtime.start()
  let received: AbortSignal | undefined
  const entry = createPaymentEntry({
    state: runtime.state, source: 'local', configuration: f.configuration.checkout,
    captureAccess: () => captureCustomerAccess(f.runtime.identity),
    loadLocations: (_values, _progress, { signal } = {}) => {
      received = signal
      return new Promise<void>((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
    },
  })
  const pending = entry.load()
  const rejection = expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  await Promise.resolve()
  expect(received?.aborted).toBe(false)
  entry.dispose()
  await rejection
  expect(received?.aborted).toBe(true)
  expect(entry.getStatus()).toBe('idle')
})
