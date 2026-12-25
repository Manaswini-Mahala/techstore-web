import { expect, it } from 'vitest'
import { sourceForDocument } from '../../src/domain/config/platform.js'
import { resolveAccessPolicy } from '../../src/domain/config/access-policy.js'
import { buildAuthModeUrl, readAuthDestination, validateAuthDestination } from '../../src/domain/utils/auth-navigation.js'

const base = 'http://localhost:4191'
it('preserves Local across direct auth/account entry, mode changes and protected returns', () => {
  const destination = '/account/wishlist?source=local'
  const login = buildAuthModeUrl('login', destination, `${base}/local/cart`)
  expect(sourceForDocument(base + login)).toBe('local')
  expect(readAuthDestination(base + login)).toBe(destination)
  expect(sourceForDocument(base + buildAuthModeUrl('register', destination, base + login))).toBe('local')
  expect(resolveAccessPolicy(base + destination, { count: 1, value: 'local' }).kind).toBe('protected')
  expect(readAuthDestination(`${base}/login?source=local`)).toBe('/local/')
  expect(sourceForDocument(`${base}/login`)).toBe('dummyjson')
  expect(readAuthDestination(`${base}/login?source=local&returnTo=%2Faccount%2Fwishlist`))
    .toBe('/account/wishlist?source=local')
  expect(buildAuthModeUrl('login', '/account/profile', `${base}/local/cart`))
    .toContain('source=local')
})

it.each([
  'source=other', 'source=local&source=dummyjson', 'source=local&extra=1',
  'source=local&returnTo=%2Fcart', 'source=local&returnTo=%2Faccount%2Fwishlist%3Fsource%3Ddummyjson',
])('rejects ambiguous or conflicting shared-route input: %s', (query) => {
  expect(() => sourceForDocument(`${base}/login?${query}`)).toThrow('shared-route')
})

it('does not relax account query validation or accept external return destinations', () => {
  expect(validateAuthDestination('/account/wishlist?extra=1', base)).toBeNull()
  expect(validateAuthDestination('//outside.invalid', base)).toBeNull()
  expect(resolveAccessPolicy(`${base}/account/wishlist?source=local`, { count: 1, value: 'dummyjson' }).kind).toBe('invalid')
})
