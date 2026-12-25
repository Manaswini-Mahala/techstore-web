import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { DiscoveryPage } from '../../src/features/discovery/DiscoveryPage'
import { AppLayout } from '../../src/app/layouts/AppLayout'
import { normalizeLocalCatalogue } from '../../src/domain/services/product-normalizer.js'
import { runtimeFixture } from './runtime-fixture'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'

const runtimes: AppRuntime[] = []
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.stubGlobal('matchMedia', () => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
})
afterEach(() => {
  runtimes.splice(0).forEach((runtime) => runtime.dispose())
  vi.useRealTimers()
})

function fixture(count = 17, header = false) {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  const products = normalizeLocalCatalogue(Array.from({ length: count }, (_, index) => ({
    id: `TEST-${index + 1}`, name: `${index % 2 ? 'Red tablet' : 'Blue laptop'} ${index + 1}`,
    price: index * 10, stock: index, brand: index % 2 ? 'Beta' : 'Alpha', category: index % 2 ? 'Tablets' : 'Laptops',
  })))
  f.catalogue.loadProducts.mockResolvedValue(products)
  const content = header ? <Routes><Route element={<AppLayout />}><Route path="*" element={<DiscoveryPage />} /></Route></Routes> : <DiscoveryPage />
  const view = render(<StrictMode><RuntimeContext value={f.runtime}><MemoryRouter>{content}</MemoryRouter></RuntimeContext></StrictMode>)
  return { ...f, ...view }
}

describe('discovery runtime composition', () => {
  it('confirms guest card commands, updates header quantities and never confirms a rejected guest wishlist', async () => {
    const f = fixture(3, true)
    await act(() => f.runtime.start())
    expect(screen.getByRole('button', { name: 'Add Blue laptop 1 to cart' })).toBeDisabled()
    const add = screen.getByRole('button', { name: 'Add Blue laptop 3 to cart' })
    fireEvent.click(add)
    expect(add).toHaveAttribute('data-status', 'pending')
    expect(add).toBeDisabled()
    await waitFor(() => expect(add).toHaveAttribute('data-status', 'success'))
    expect(screen.getByRole('link', { name: 'Cart (1)' })).toBeVisible()
    fireEvent.click(add)
    await waitFor(() => expect(screen.getByRole('link', { name: 'Cart (2)' })).toBeVisible())
    expect(add).toBeDisabled()
    const wishlist = screen.getByRole('button', { name: 'Add Blue laptop 3 to wishlist' })
    fireEvent.click(wishlist)
    await screen.findByText('Please log in to add items to your wishlist.')
    expect(wishlist).toHaveAttribute('data-status', 'error')
    expect(wishlist).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('link', { name: 'Wishlist' })).toHaveTextContent(/Wishlist\s*\(0\)/)
    expect(f.runtime.state.getState().wishlistIds).toEqual([])
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
    const catalogue = f.runtime.state.getState().products
    f.unmount()
    f.runtime.dispose()
    const reloaded = runtimeFixture()
    runtimes.push(reloaded.runtime)
    reloaded.catalogue.loadProducts.mockResolvedValue(catalogue)
    await act(() => reloaded.runtime.start())
    expect(reloaded.runtime.state.getState().cart).toEqual([
      expect.objectContaining({ productId: 'TEST-3', quantity: 2 }),
    ])
    expect(reloaded.runtime.state.getState().commercePersistence.readStatus).toBe('success')
  })

  it('explains a legitimate guest writer conflict and retries access explicitly without relaxing readiness', async () => {
    const f = fixture(3)
    await act(() => f.runtime.start())
    act(() => { f.runtime.state.blockCommerce('COMMERCE_COORDINATION_BUSY') })
    expect(screen.getByRole('button', { name: 'Add Blue laptop 3 to cart' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent("Another tab owns this catalogue's guest cart.")
    fireEvent.click(screen.getByRole('button', { name: 'Retry commerce access' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add Blue laptop 3 to cart' })).toBeEnabled())
    expect(f.runtime.state.getState().commerce.mode).toBe('guest')
    expect(f.authentication.restoreSession).toHaveBeenCalledTimes(1)
  })

  it('derives mobile filter counts from the same applied chips, including zero USD, without extra requests', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    const f = fixture()
    const filter = screen.getByRole('button', { name: 'Filters' })
    expect(filter).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sort' })).toBeDisabled()
    await act(() => f.runtime.start())
    act(() => f.runtime.state.applyFilters({ minPrice: 0, selectedBrands: ['Alpha'], searchQuery: 'Blue' }))
    expect(filter).toBeEnabled()
    expect(filter).toHaveAccessibleDescription('3 active filters')
    expect(screen.queryByRole('combobox', { name: 'Sort products' })).not.toBeInTheDocument()
    act(() => f.runtime.state.clearFilters())
    expect(filter).toHaveAccessibleDescription('0 active filters')
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('uses shared catalogue/pricing, defaults to six price-ascending products, paginates and resets on sort/filter', async () => {
    const f = fixture()
    const renderUnsafeFormatter = vi.spyOn(f.runtime.pricing, 'formatPrice').mockImplementation(() => {
      throw new Error('Legacy expiry-checking getters must not run during React rendering.')
    })
    await act(() => f.runtime.start())
    const list = screen.getByRole('list', { name: 'Products' })
    await waitFor(() => expect(within(list).getAllByRole('article')).toHaveLength(6))
    expect(within(list).getAllByRole('heading')[0]).toHaveTextContent('Blue laptop 1')
    expect(within(list).getByRole('link', { name: 'Blue laptop 1' })).toHaveAttribute('href', '/product?productId=TEST-1&source=local')
    await waitFor(() => expect(within(list).getAllByText(/Price:/)[0]?.parentElement).toHaveTextContent('0.00'))
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    expect(within(list).getAllByRole('article')).toHaveLength(5)
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort products' }), { target: { value: 'price-desc' } })
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
    expect(within(list).getAllByRole('heading')[0]).toHaveTextContent('Blue laptop 17')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tablets (8)' }))
    expect(screen.getByText('1-6 of 8 products')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'List' }))
    expect(list).toHaveAttribute('data-layout', 'list')
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
    expect(renderUnsafeFormatter).not.toHaveBeenCalled()
  })

  it('retains three ordered comparison selections across windows, disables only unselected controls and permits deselection', async () => {
    const f = fixture()
    await act(() => f.runtime.start())
    const list = screen.getByRole('list', { name: 'Products' })
    const comparisons = within(list).getAllByRole('checkbox')
    comparisons.slice(0, 3).forEach((checkbox) => fireEvent.click(checkbox))
    expect(f.runtime.state.getState().comparisonIds).toEqual(['TEST-1', 'TEST-2', 'TEST-3'])
    expect(comparisons[3]).toBeDisabled()
    fireEvent.click(comparisons[0]!)
    expect(comparisons[3]).toBeEnabled()
    expect(f.runtime.state.getState().comparisonIds).toEqual(['TEST-2', 'TEST-3'])
  })

  it('resolves comparison from the complete catalogue and retains insertion order through all discovery changes', async () => {
    const f = fixture()
    await act(() => f.runtime.start())
    const list = screen.getByRole('list', { name: 'Products' })
    const controls = within(list).getAllByRole('checkbox')
    fireEvent.click(controls[2]!)
    fireEvent.click(controls[0]!)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').map((header) => header.getAttribute('data-product-id'))).toEqual(['TEST-3', 'TEST-1'])
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    fireEvent.click(screen.getByRole('button', { name: 'List' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort products' }), { target: { value: 'name-desc' } })
    act(() => f.runtime.state.applyFilters({ searchQuery: 'no matches', selectedBrands: ['Beta'] }))
    expect(screen.getByText('No products match your filters.')).toBeVisible()
    expect(within(table).getAllByRole('columnheader').map((header) => header.getAttribute('data-product-id'))).toEqual(['TEST-3', 'TEST-1'])
    const unsafeFormatter = vi.spyOn(f.runtime.pricing, 'formatPrice')
    const removal = within(table).getByRole('button', { name: 'Remove Blue laptop 3 from comparison' })
    removal.focus()
    fireEvent.click(removal)
    expect(f.runtime.state.getState().comparisonIds).toEqual(['TEST-1'])
    expect(within(table).getByRole('button', { name: 'Remove Blue laptop 1 from comparison' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Clear Comparison' }))
    expect(f.runtime.state.getState().comparisonIds).toEqual([])
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Product Comparison' })).toHaveFocus()
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    expect(unsafeFormatter).not.toHaveBeenCalled()
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('keeps comparison and card prices synchronized through validated discounts and expiry failure', async () => {
    vi.useFakeTimers()
    const f = fixture(0)
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([
      { id: 'DISCOUNT', name: 'Validated discount', price: 80, originalPrice: 100 },
    ]))
    await act(() => f.runtime.start())
    fireEvent.click(screen.getByRole('checkbox', { name: 'Compare Validated discount' }))
    expect(screen.getAllByText('20% off')).toHaveLength(2)
    const table = screen.getByRole('table')
    expect(table).toHaveTextContent('7,200.00')
    f.loadRates.mockRejectedValueOnce(new Error('Synthetic expired pricing outage'))
    await act(async () => { await vi.advanceTimersByTimeAsync(600000) })
    expect(screen.getAllByText('Price unavailable')).toHaveLength(2)
    expect(table).not.toHaveTextContent('7,200.00')
    expect(table).not.toHaveTextContent('20% off')
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
  })

  it('keeps title-only all-term matching in the existing selector and distinguishes no matches', async () => {
    const f = fixture()
    await act(() => f.runtime.start())
    act(() => { f.runtime.state.applyFilters({ searchQuery: 'LAPTOP blue 1' }) })
    expect(screen.getByText('1-5 of 5 products')).toBeVisible()
    act(() => { f.runtime.state.applyFilters({ searchQuery: 'Alpha' }) })
    expect(screen.getByText('No products match your filters.')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Alpha (9)' })).toBeVisible()
  })

  it('distinguishes loading, failure, retry and an empty successful catalogue using the same lifecycle', async () => {
    const f = fixture(0)
    expect(screen.getByText('Loading products...')).toBeVisible()
    f.catalogue.loadProducts.mockRejectedValueOnce(new Error('Synthetic failure'))
    await act(() => f.runtime.start())
    expect(screen.getByRole('alert')).toHaveTextContent('Products could not be loaded.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry products' }))
    await waitFor(() => expect(screen.getByText('No products are available yet.')).toBeVisible())
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(2)
    expect(f.runtime.state.getState().status).toBe('ready')
  })

  it('renders fail-closed prices without USD fallback after an INR rate outage', async () => {
    const f = fixture(1)
    f.loadRates.mockRejectedValue(new Error('Synthetic FX outage'))
    await act(() => f.runtime.start())
    await waitFor(() => expect(screen.getByText('Price unavailable')).toBeVisible())
    expect(screen.queryByText(/US\$/)).not.toBeInTheDocument()
  })

  it('resets the result window when the authoritative catalogue changes', async () => {
    const f = fixture()
    await act(() => f.runtime.start())
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    f.catalogue.refreshProducts.mockResolvedValue(f.products)
    await act(() => f.runtime.state.refreshProducts())
    expect(screen.queryByRole('navigation', { name: 'Product pages' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('renders only the shared pricing service validated discounts, retaining demonstration disclosure policy', async () => {
    const f = fixture(0)
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([
      { id: 'DISCOUNT', name: 'Validated discount', price: 80, originalPrice: 100 },
      { id: 'REGULAR', name: 'Regular price product', price: 80 },
      { id: 'DEMO', name: 'Demonstration product', price: 80, originalPrice: 100, pdpContentProvenance: { kind: 'demonstration' } },
    ]))
    await act(() => f.runtime.start())
    await waitFor(() => expect(screen.getByText('20% off')).toBeVisible())
    expect(screen.getAllByText('20% off')).toHaveLength(1)
    expect(screen.getByText('Browse products and compare features. Sample details are labelled.')).toBeVisible()
  })

  it('removes expired rendered prices while refreshing, publishes fresh prices and fails closed on a later outage', async () => {
    vi.useFakeTimers()
    const f = fixture(2)
    await act(() => f.runtime.start())
    const card = screen.getByRole('article', { name: 'Red tablet 2' })
    expect(card).toHaveTextContent('900.00')
    let finishRefresh: () => void = () => { throw new Error('The pricing refresh has not started.') }
    f.loadRates.mockImplementationOnce(() => new Promise((resolve) => {
      finishRefresh = () => resolve([{
        base: 'USD', target: 'INR', rate: 180, provider: 'synthetic',
        asOf: new Date().toISOString().slice(0, 10),
        fetchedAt: Date.now(), expiresAt: Date.now() + 600000,
      }])
    }))

    await act(async () => { await vi.advanceTimersByTimeAsync(600000) })
    expect(f.runtime.pricingState.getSnapshot().status).toBe('loading')
    expect(card).toHaveTextContent('Loading price...')
    expect(card).not.toHaveTextContent('900.00')
    await act(async () => { finishRefresh() })
    expect(f.runtime.pricingState.getSnapshot().status).toBe('ready')
    expect(card).toHaveTextContent('1,800.00')

    f.loadRates.mockRejectedValueOnce(new Error('Synthetic expired-rate outage'))
    await act(async () => { await vi.advanceTimersByTimeAsync(600000) })
    expect(f.runtime.pricingState.getSnapshot().status).toBe('error')
    expect(card).toHaveTextContent('Price unavailable')
    expect(card).not.toHaveTextContent('1,800.00')
    expect(f.runtime.pricingState.getSnapshot().amounts).toEqual({})
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
  })

  it.each(['visibilitychange', 'pageshow'])('invalidates suspended pricing on %s without a render-time pricing getter', async (eventName) => {
    vi.useFakeTimers()
    const f = fixture(2)
    await act(() => f.runtime.start())
    const card = screen.getByRole('article', { name: 'Red tablet 2' })
    expect(card).toHaveTextContent('900.00')
    const legacyGetter = vi.spyOn(f.runtime.pricing, 'formatPrice')
    f.loadRates.mockRejectedValueOnce(new Error('Synthetic resume outage'))
    // Moving wall time alone simulates a suspended document whose timers
    // could not run. The existing lifecycle must invalidate its cached quote.
    vi.setSystemTime(Date.now() + 600001)
    await act(async () => {
      if (eventName === 'visibilitychange') {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
        document.dispatchEvent(new Event(eventName))
      } else {
        const event = new Event(eventName)
        Object.defineProperty(event, 'persisted', { value: true })
        window.dispatchEvent(event)
      }
    })
    expect(f.runtime.pricingState.getSnapshot().status).toBe('error')
    expect(card).toHaveTextContent('Price unavailable')
    expect(card).not.toHaveTextContent('900.00')
    expect(legacyGetter).not.toHaveBeenCalled()
    expect(f.loadRates).toHaveBeenCalledTimes(2)
  })

  it('preserves upstream availability semantics for unknown stock, zero stock and combined selections', async () => {
    const f = fixture(0)
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([
      { id: 'UNKNOWN', name: 'Unspecified stock', price: 10 },
      { id: 'ZERO', name: 'Zero stock', price: 20, stock: 0 },
      { id: 'UNAVAILABLE', name: 'Explicitly unavailable', price: 30, stock: 5, availability: false },
      { id: 'AVAILABLE', name: 'Available stock', price: 40, stock: 5 },
    ]))
    await act(() => f.runtime.start())
    const available = screen.getByRole('checkbox', { name: 'In stock (2)' })
    const unavailable = screen.getByRole('checkbox', { name: 'Out of stock (2)' })
    fireEvent.click(available)
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Unspecified stock' })).toBeVisible()
    fireEvent.click(unavailable)
    expect(screen.getAllByRole('article')).toHaveLength(4)
    fireEvent.click(available)
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Zero stock' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Explicitly unavailable' })).toBeVisible()
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
  })
})
