import { beforeEach, describe, expect, it, vi } from 'vitest'

const record = { description: 'Synthetic enriched overview', qAndA: [{ question: 'Monitor?', answer: 'Use HDMI.', demonstration: true }],
  support: { text: 'Synthetic setup help' }, contentProvenance: { kind: 'demonstration', source: 'Synthetic loader fixture' } }
beforeEach(() => vi.resetModules())
describe('owned enrichment service integration', () => {
  it.each(['local', 'dummyjson'] as const)('loads and caches %s content through the existing adapter and source-isolated loader', async (source) => {
    const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/product-enrichment.json')) return Response.json({ local: { '1': record }, dummyjson: { '1': { ...record, description: 'Other source overview' } } })
      if (url.pathname.endsWith('/products.json')) return Response.json([{ id: '1', name: 'Synthetic Local' }])
      if (url.origin === 'https://dummyjson.com' && url.pathname === '/products') return Response.json({ products: [{ id: 1, title: 'Synthetic API' }], total: 1, skip: 0, limit: 1 })
      throw new Error(`Unexpected synthetic request: ${url.href}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { default: createAdapter } = source === 'local'
      ? await import('../../src/domain/services/local-product-adapter.js')
      : await import('../../src/domain/services/dummyjson-product-service.js')
    const adapter = createAdapter()
    const first = await adapter.loadProducts()
    expect(first[0]?.description).toBe(source === 'local' ? record.description : 'Other source overview')
    expect(first[0]?.pdpContentOrigins?.description?.kind).toBe('demonstration')
    expect(await adapter.loadProducts()).toBe(first)
    expect(fetch).toHaveBeenCalledTimes(2)
    await adapter.refreshProducts()
    expect(fetch).toHaveBeenCalledTimes(3)
  })
  it('keeps unavailable enrichment optional, reports failure and never hides malformed owned content', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let malformed = false
    const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/product-enrichment.json')) return malformed ? Response.json({ local: { '1': { description: 1 } }, dummyjson: {} }) : new Response('', { status: 503 })
      if (url.pathname.endsWith('/products.json')) return Response.json([{ id: '1', name: 'Source-only product' }])
      throw new Error(`Unexpected synthetic request: ${url.href}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { default: createAdapter } = await import('../../src/domain/services/local-product-adapter.js')
    const adapter = createAdapter()
    expect((await adapter.loadProducts())[0]?.name).toBe('Source-only product')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 503'))
    malformed = true
    vi.resetModules()
    const { default: reloaded } = await import('../../src/domain/services/local-product-adapter.js')
    await expect(reloaded().loadProducts()).rejects.toThrow('invalid enrichment description')
  })
  it('invalidates malformed Local enrichment so the existing retry can recover without another catalogue request', async () => {
    let broken = true
    const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/product-enrichment.json')) return Response.json({
        local: { '1': broken ? { description: 1 } : record }, dummyjson: {},
      })
      if (url.pathname.endsWith('/products.json')) return Response.json([{ id: '1', name: 'Retry fixture' }])
      throw new Error(`Unexpected synthetic request: ${url.href}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { default: createAdapter } = await import('../../src/domain/services/local-product-adapter.js')
    const adapter = createAdapter()
    await expect(adapter.loadProducts()).rejects.toThrow('invalid enrichment description')
    broken = false
    expect((await adapter.loadProducts())[0]?.description).toBe(record.description)
    expect(fetch.mock.calls.filter(([input]) => String(input).includes('product-enrichment.json'))).toHaveLength(2)
    expect(fetch.mock.calls.filter(([input]) => String(input).endsWith('/products.json'))).toHaveLength(1)
  })
})
