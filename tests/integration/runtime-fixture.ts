import { vi } from 'vitest'
import { createRuntime } from '../../src/app/runtime/create-runtime'
import { createConfiguration } from '../../src/app/runtime/configuration'
import { AuthServiceError } from '../../src/domain/services/auth-service.js'
import createAccountService from '../../src/domain/services/account-service.js'
import createCommerceService from '../../src/domain/services/commerce-service.js'
import createCurrencyService from '../../src/domain/services/currency-service.js'
import { normalizeLocalCatalogue } from '../../src/domain/services/product-normalizer.js'
import type { AuthService, AuthSessionResponse } from '../../src/domain/models/auth'
import type { CommerceCoordinationService, CustomerCommerceService } from '../../src/domain/models/commerce'
import type { CurrencyCode } from '../../src/domain/models/currency'
import type { ProductSource } from '../../src/domain/models/product'

export function runtimeFixture({ authenticated = false, source = 'local' }: { authenticated?: boolean; source?: ProductSource } = {}) {
  const now = Date.now()
  const session: AuthSessionResponse = {
    authenticated: true,
    customer: { customerId: '11111111-1111-4111-8111-111111111111', fullName: 'Synthetic Shopper', email: 'synthetic@example.test', createdAt: now - 1000 },
    session: { rememberMe: false, createdAt: now - 1000, lastSeenAt: now, idleExpiresAt: now + 600000, absoluteExpiresAt: now + 1200000 },
  }
  const authentication: AuthService = {
    restoreSession: vi.fn<AuthService['restoreSession']>(async () => {
      if (!authenticated) throw new AuthServiceError('INVALID_SESSION', 401)
      return session
    }),
    register: vi.fn(async () => ({ accepted: true as const })),
    login: vi.fn(async () => session),
    rotateSession: vi.fn(async () => session),
    logout: vi.fn(async () => {}),
    requestPasswordReset: vi.fn(async () => ({ accepted: true as const })),
    resetPassword: vi.fn(async () => ({ reset: true as const })),
    dispose: vi.fn(),
  }
  const products = normalizeLocalCatalogue([
    { id: 'SYNTH-1', name: 'Synthetic laptop', price: 100, stock: 5, brand: 'Fixture', category: 'Laptop' },
    { id: 'SYNTH-2', name: 'Synthetic tablet', price: 200, stock: 3, brand: 'Fixture', category: 'Tablet' },
  ])
  const catalogue = {
    loadProducts: vi.fn(async () => products),
    refreshProducts: vi.fn(async () => products),
    getProductById: vi.fn(async (id: string) => products.find((product) => product.id === id) ?? null),
  }
  const unexpectedFetch = vi.fn<typeof fetch>(async () => { throw new Error('Unexpected customer HTTP in synthetic runtime fixture.') })
  const account = { ...createAccountService({ fetchImpl: unexpectedFetch }), dispose: vi.fn() }
  const commerce = {
    ...createCommerceService({ fetchImpl: unexpectedFetch }),
    readSnapshot: vi.fn<CustomerCommerceService['readSnapshot']>(async () => ({ source, revision: 0, cart: [], wishlist: [], savedForLater: [] })),
    dispose: vi.fn(),
  }
  const leaseRelease = vi.fn()
  const coordination: CommerceCoordinationService = {
    async acquireGuest(source) {
      let active = true
      return { source, isCurrent: () => active, release() { active = false; leaseRelease() } }
    },
    async updateRegistry(action) { return action() },
  }
  const loadRates = vi.fn(async () => (['INR', 'EUR', 'GBP'] as CurrencyCode[]).map((target, index) => ({
    base: 'USD' as const, target, rate: [90, 0.9, 0.8][index],
    provider: 'synthetic', asOf: new Date(now).toISOString().slice(0, 10),
    fetchedAt: now, expiresAt: now + 600000,
  })))
  const currency = createCurrencyService({ rateCache: { loadRates } })
  const configuration = createConfiguration({
    catalogueSource: source, currency: 'INR', customerApiEnabled: false, customerApiOrigin: 'http://localhost:3003',
  }, window.location.href)
  const onError = vi.fn()
  const runtime = createRuntime({
    configuration, document,
    services: { catalogue, authentication, account, commerce, currency, coordination },
    onError,
  })
  return { runtime, configuration, catalogue, authentication, commerce, account, currency, products, session, loadRates, leaseRelease, unexpectedFetch, onError }
}
