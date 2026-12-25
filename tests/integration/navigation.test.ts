import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { runtimeFixture } from './runtime-fixture'
import { validateAuthDestination, readAuthDestination } from '../../src/domain/utils/auth-navigation.js'
import { readProductRoute } from '../../src/domain/utils/product-navigation.js'
import { captureResetToken, takeResetToken } from '../../src/domain/reset-token-bootstrap.js'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'

const runtimes: AppRuntime[] = []
beforeEach(() => { history.replaceState(null, '', '/local/'); localStorage.clear(); sessionStorage.clear() })
afterEach(() => { for (const runtime of runtimes.splice(0)) runtime.dispose() })
function fixture(authenticated = false) {
  const f = runtimeFixture({ authenticated })
  runtimes.push(f.runtime)
  return f
}

it('reuses controllers/catalogue across public and protected routes, with stable access snapshots', async () => {
  const f = fixture(true)
  await f.runtime.start()
  const controller = f.runtime.authentication
  await f.runtime.access.setRoute('http://localhost:4191/local/checkout')
  expect(f.runtime.access.canAccess('checkout')).toBe(true)
  expect(f.runtime.access.getSnapshot().kind).toBe('allowed')
  expect(f.runtime.access.getSnapshot()).toBe(f.runtime.access.getSnapshot())
  await f.runtime.access.setRoute('http://localhost:4191/account/profile')
  await f.runtime.access.setRoute('http://localhost:4191/account/orders')
  expect(f.runtime.authentication).toBe(controller)
  expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
  expect(f.authentication.restoreSession).toHaveBeenCalledTimes(1)
  await f.runtime.access.setRoute('http://localhost:4191/checkout')
  expect(f.runtime.access.getSnapshot().kind).toBe('invalid')
  expect(f.runtime.access.canAccess()).toBe(false)
  expect(() => f.runtime.access.setRoute('https://outside.invalid/account/profile')).toThrow('origin')
})

it('redirects only verified anonymous sessions and retains a validated same-origin returnTo', async () => {
  const f = fixture()
  const navigate = vi.fn()
  const disconnect = f.runtime.connectNavigation(navigate)
  await f.runtime.start()
  await f.runtime.access.setRoute('http://localhost:4191/local/checkout')
  expect(f.runtime.access.getSnapshot().kind).toBe('signin-required')
  f.runtime.access.login()
  expect(navigate).toHaveBeenLastCalledWith('/login?source=local&returnTo=%2Flocal%2Fcheckout', true)
  await expect(f.runtime.access.navigate('//outside.invalid')).rejects.toThrow('Invalid protected destination')
  expect(readAuthDestination('http://localhost:4191/login?returnTo=https://outside.invalid')).toBe('/')
  expect(validateAuthDestination('/%5coutside.invalid', 'http://localhost:4191')).toBeNull()
  expect(validateAuthDestination('/local/checkout', 'http://localhost:4191')).toBe('/local/checkout')
  disconnect()
})

it('retires document lifecycle listeners and prevents restoration after runtime disposal', async () => {
  const f = fixture(true)
  await f.runtime.start()
  f.runtime.dispose()
  const after = f.runtime.identity.getSnapshot()
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  document.dispatchEvent(new Event('visibilitychange'))
  await Promise.resolve()
  expect(f.runtime.identity.getSnapshot()).toBe(after)
  expect(f.authentication.restoreSession).toHaveBeenCalledTimes(1)
})

it('scrubs reset fragments early, retains a one-use in-memory token and rejects ambiguous/query tokens', () => {
  const token = 's'.repeat(43)
  history.replaceState(null, '', `/reset-password#token=${token}`)
  captureResetToken(window)
  expect(window.location.hash).toBe('')
  expect(takeResetToken(window)).toBe(token)
  expect(takeResetToken(window)).toBeNull()
  history.replaceState(null, '', `/reset-password?token=${token}#token=${token}`)
  captureResetToken(window)
  expect(window.location.search).toBe('')
  expect(window.location.hash).toBe('')
  expect(takeResetToken(window)).toBeNull()
  history.replaceState(null, '', `/reset-password#token=${token}&token=${token}`)
  captureResetToken(window)
  expect(takeResetToken(window)).toBeNull()
})

it.each([
  '/product?productId=1&source=other',
  '/product?productId=1&source=local&source=dummyjson',
  '/product?productId=%20x&source=local',
  '/product?productId=1&source=local&skuId=bad%2Fsku',
])('rejects invalid product identity/source input: %s', (path) => {
  expect(readProductRoute(path).status).toBe('invalid')
})
