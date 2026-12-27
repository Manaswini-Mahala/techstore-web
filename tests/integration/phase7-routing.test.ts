import { expect, it } from 'vitest'
import { sourceForDocument } from '../../src/domain/config/platform.js'
import { resolveAccessPolicy } from '../../src/domain/config/access-policy.js'
import { validateAuthDestination, buildAuthModeUrl } from '../../src/domain/utils/auth-navigation.js'
import { returnHistoryUrl, readReturnRoute } from '../../src/domain/config/returns.js'

const id = '11111111-1111-4111-8111-111111111111'
const base = 'http://localhost:4191'
it.each([`/account/orders?orderId=${id}&source=local`, `/account/return-request?orderId=${id}&source=local`,
  `${returnHistoryUrl(id)}&source=local`])('preserves exact identity and source through direct entry and sign-in: %s', (path) => {
  expect(sourceForDocument(base + path)).toBe('local')
  expect(resolveAccessPolicy(base + path, { count: 1, value: 'local' }).kind).toBe('protected')
  expect(validateAuthDestination(path, base)).toBe(path)
  const auth = new URL(buildAuthModeUrl('login', path, base + path), base)
  expect(auth.searchParams.get('source')).toBe('local')
  expect(auth.searchParams.get('returnTo')).toBe(path)
})
it.each([`/account/orders?orderId=invalid&source=local`, `/account/orders?orderId=${id}&orderId=${id}`,
  `/account/returns?returnId=${id}&extra=1`, `/account/return-request?source=local&source=dummyjson`,
  '/account/profile?orderId=' + id])('rejects invalid and duplicate identity/query metadata: %s', (path) => {
  expect(resolveAccessPolicy(base + path, { count: 1, value: 'local' }).kind).toBe('invalid')
  expect(validateAuthDestination(path, base)).toBeNull()
})
it('keeps legacy return identities valid and rejects conflicting document sources', () => {
  expect(readReturnRoute(base + returnHistoryUrl(id))?.id).toBe(id)
  expect(resolveAccessPolicy(base + `/account/returns?source=local`, { count: 1, value: 'dummyjson' }).kind).toBe('invalid')
})
