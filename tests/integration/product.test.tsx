import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { ProductDetailPage } from '../../src/features/product/ProductDetailPage'
import { ProductActions } from '../../src/features/product/ProductActions'
import { createProductDetail } from '../../src/features/product/create-product-detail'
import { syntheticDetailProducts, syntheticVariantState } from '../../src/features/product/fixtures'
import { normalizeLocalCatalogue } from '../../src/domain/services/product-normalizer.js'
import { runtimeFixture } from './runtime-fixture'
import pdpVariantFixture from '../domain/pdp-variant-fixture.js'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'
import type { ProductSource } from '../../src/domain/models/product'
import type { CommerceInteractionResult, CustomerCommerceService } from '../../src/domain/models/commerce'

const runtimes: AppRuntime[] = []
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/local')
})
afterEach(() => {
  runtimes.splice(0).forEach((runtime) => runtime.dispose())
  vi.useRealTimers()
})
function fixture(url = '/product?productId=preview-laptop&source=local', source: ProductSource = 'local', authenticated = false) {
  const f = runtimeFixture({ source, authenticated })
  runtimes.push(f.runtime)
  f.catalogue.loadProducts.mockResolvedValue(syntheticDetailProducts)
  return {
    ...f,
    show(runtime = f.runtime) {
      return render(<StrictMode><RuntimeContext value={runtime}><MemoryRouter initialEntries={[url]}><ProductDetailPage /></MemoryRouter></RuntimeContext></StrictMode>)
    },
  }
}

describe('route-scoped product detail', () => {
  it('uses touched review validation and focuses the first applicable error on every submission', async () => {
    const f = fixture()
    f.show()
    await act(() => f.runtime.start())
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }))
    const reviews = screen.getByRole('tabpanel', { name: 'Reviews' })
    const name = within(reviews).getByRole('textbox', { name: 'Reviewer name' })
    const text = within(reviews).getByRole('textbox', { name: 'Review' })
    expect(name).not.toHaveAttribute('aria-invalid')
    fireEvent.blur(name)
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(text).not.toHaveAttribute('aria-invalid')
    fireEvent.change(name, { target: { value: 'Synthetic reviewer' } })
    expect(name).not.toHaveAttribute('aria-invalid')
    fireEvent.submit(within(reviews).getByRole('form'))
    expect(within(reviews).getByRole('radio', { name: '1 star' })).toHaveFocus()
    expect(text).toHaveAttribute('aria-invalid', 'true')
    fireEvent.click(within(reviews).getByRole('radio', { name: '5 stars' }))
    fireEvent.submit(within(reviews).getByRole('form'))
    expect(text).toHaveFocus()
    fireEvent.change(text, { target: { value: 'Synthetic review' } })
    expect(text).not.toHaveAttribute('aria-invalid')
    fireEvent.submit(within(reviews).getByRole('form'))
    expect(within(reviews).getByText('Synthetic review')).toBeVisible()
    expect(name).not.toHaveAttribute('aria-invalid')
  })

  it('allows independent Buy Now quantity when the existing cart is already at its capacity', () => {
    const onAdd = vi.fn(), onBuy = vi.fn()
    render(<ProductActions product={syntheticDetailProducts[0]!} variants={syntheticVariantState()}
      capacity={0} buyCapacity={5} canMutate inCart={5} wishlisted={false}
      onAdd={onAdd} onBuyNow={onBuy} onWishlist={() => {}} adding={false} wishing={false} />)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Quantity' }), { target: { value: '2' } })
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Buy Now' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Buy Now' }))
    expect(onBuy).toHaveBeenCalledWith(2)
    expect(onAdd).not.toHaveBeenCalled()
  })
  it('connects eligible related cards to the same guest controller while preserving out-of-stock guards', async () => {
    const f = fixture('/product?productId=PRIMARY&source=local')
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([
      { id: 'PRIMARY', name: 'Primary device', category: 'Laptop', price: 100, stock: 5 },
      { id: 'RELATED', name: 'Related device', category: 'Laptop', price: 80, stock: 2 },
      { id: 'SOLD', name: 'Sold-out device', category: 'Laptop', price: 90, stock: 0 },
    ]))
    f.show()
    await act(() => f.runtime.start())
    const carousel = screen.getByRole('region', { name: 'You May Also Like' })
    const add = within(carousel).getByRole('button', { name: 'Add Related device to cart' })
    expect(within(carousel).getByRole('button', { name: 'Add Sold-out device to cart' })).toBeDisabled()
    fireEvent.click(add)
    expect(add).toHaveAttribute('data-status', 'pending')
    await waitFor(() => expect(add).toHaveAttribute('data-status', 'success'))
    expect(f.runtime.state.getState().cart[0]).toMatchObject({ productId: 'RELATED', quantity: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    await waitFor(() => expect(f.runtime.state.getState().cart).toHaveLength(2))
    expect(screen.getByRole('button', { name: 'Add to cart' })).toHaveAttribute('data-status', 'success')
    expect(screen.getByRole('button', { name: 'Buy Now' })).toBeDisabled()
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('keeps authoritative discounts, ratings and supplied review filtering unchanged when new content is demonstration-only', async () => {
    const f = fixture('/product?productId=AUTH&source=local')
    const base = 'https://store.example/data/enrichment.json'
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([{
      id: 'AUTH', name: 'Authoritative synthetic device', price: 80, originalPrice: 100, discountPercentage: 20,
      rating: 3, reviewCount: 1, reviews: [{ author: 'Supplied author', rating: 3, comment: 'Supplied authoritative review' },
        { author: 'Example author', rating: 5, comment: 'Excluded sample review', demonstration: true }],
    }], base, { AUTH: {
      description: 'Supplementary synthetic overview', qAndA: [{ question: 'Monitor?', answer: 'HDMI.', demonstration: true }],
      support: { text: 'Supplementary support' }, contentProvenance: { kind: 'demonstration' },
    } }, base))
    f.show()
    await act(() => f.runtime.start())
    const price = screen.getByRole('status', { name: 'Product price' })
    await waitFor(() => expect(price).toHaveTextContent('7,200.00'))
    expect(price).toHaveTextContent('20% off')
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }))
    const reviews = screen.getByRole('tabpanel', { name: 'Reviews' })
    expect(within(reviews).getByText('Supplied authoritative review')).toBeVisible()
    expect(within(reviews).queryByText('Excluded sample review')).not.toBeInTheDocument()
    fireEvent.change(within(reviews).getByRole('textbox', { name: 'Reviewer name' }), { target: { value: 'Local reviewer' } })
    fireEvent.click(within(reviews).getByRole('radio', { name: '5 stars' }))
    fireEvent.change(within(reviews).getByRole('textbox', { name: 'Review' }), { target: { value: 'Local device review' } })
    fireEvent.submit(within(reviews).getByRole('form'))
    expect(within(reviews).getByText('Local device review')).toBeVisible()
    expect(f.runtime.state.getState().products[0]).toMatchObject({ rating: 3, reviewCount: 1, originalPrice: 100, discountPercentage: 20 })
    expect(price).toHaveTextContent('20% off')
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })
  it.each(['local', 'dummyjson'] as const)('resolves %s products from complete catalogue and synchronizes legacy variants and validated INR prices', async (source) => {
    const f = fixture(`/product?productId=preview-laptop&source=${source}`, source)
    const unsafe = vi.spyOn(f.runtime.pricing, 'formatPrice').mockImplementation(() => { throw new Error('Impure render pricing') })
    f.show()
    await act(() => f.runtime.start())
    const info = screen.getByRole('region', { name: 'Product information' })
    await waitFor(() => expect(info).toHaveTextContent('9,000.00'))
    expect(info).toHaveTextContent('20% off')
    expect(info).toHaveTextContent('You save')
    act(() => f.runtime.state.applyFilters({ searchQuery: 'not in filtered results' }))
    fireEvent.click(screen.getByRole('radio', { name: '16 GB' }))
    expect(info).toHaveTextContent('16 GB RAM')
    expect(info).toHaveTextContent('Synthetic 16 GB description')
    expect(info).toHaveTextContent('13,500.00')
    expect(info).toHaveTextContent('25% off')
    expect(screen.getByRole('radio', { name: '16 GB' })).toBeChecked()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
    expect(unsafe).not.toHaveBeenCalled()
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('owns exactly one context subscription through Strict Mode and disposes without retiring the runtime', async () => {
    const f = fixture()
    await f.runtime.start()
    const active = new Set<unknown>()
    const tracked = { ...f.runtime, state: {
      ...f.runtime.state,
      subscribe(listener: Parameters<AppRuntime['state']['subscribe']>[0]) {
        active.add(listener)
        const off = f.runtime.state.subscribe(listener)
        return () => { active.delete(listener); return off() }
      },
    } }
    const view = f.show(tracked)
    expect(active.size).toBe(1)
    view.unmount()
    expect(active.size).toBe(0)
    expect(f.authentication.dispose).not.toHaveBeenCalled()
    await expect(f.runtime.start()).resolves.toBeUndefined()
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
  })

  it('publishes stable pure snapshots, reconnects safely, preserves identity and rejects malformed selections', async () => {
    const f = fixture()
    await f.runtime.start()
    const detail = createProductDetail(f.runtime, '/product?productId=preview-laptop&source=local')
    detail.connect()
    const first = detail.getSnapshot()
    const notify = vi.fn()
    detail.subscribe(notify)
    expect(detail.getSnapshot()).toBe(first)
    expect(notify).not.toHaveBeenCalled()
    act(() => f.runtime.state.applyFilters({ searchQuery: 'filtered' }))
    expect(detail.getSnapshot().product).toBe(first.product)
    expect(notify).toHaveBeenCalledTimes(1)
    expect(() => detail.selectVariant('ram', 'unknown')).toThrow()
    detail.dispose()
    act(() => f.runtime.state.applyFilters({ searchQuery: 'changed while disconnected' }))
    detail.connect()
    expect(detail.getSnapshot().appState.searchQuery).toBe('changed while disconnected')
    detail.dispose()
  })

  it.each([
    ['/product', 'No product selected.'],
    ['/product?productId=&source=local', 'This product link is invalid.'],
    ['/product?productId=preview-laptop&source=foreign', 'This product link is invalid.'],
    ['/product?productId=absent&source=local', 'Product not found.'],
    ['/product?productId=preview-laptop&source=local&skuId=absent', 'The requested product configuration is not available.'],
    ['/product?productId=preview-laptop&source=local&skuId=%20', 'This product link is invalid.'],
  ])('does not silently replace invalid route %s', async (url, message) => {
    const f = fixture(url)
    f.show()
    await act(() => f.runtime.start())
    expect(screen.getByText(message)).toBeVisible()
    expect(screen.queryByRole('form', { name: 'Product actions' })).not.toBeInTheDocument()
  })

  it('keeps an explicit legacy SKU selected and refreshes expired pricing fail-closed', async () => {
    vi.useFakeTimers()
    const f = fixture('/product?productId=preview-laptop&source=local&skuId=ram-16')
    f.show()
    await act(() => f.runtime.start())
    expect(screen.getByRole('radio', { name: '16 GB' })).toBeChecked()
    expect(screen.getByRole('status', { name: 'Product price' })).toHaveTextContent('13,500.00')
    f.loadRates.mockRejectedValueOnce(new Error('Synthetic expired pricing outage'))
    await act(() => vi.advanceTimersByTimeAsync(600000))
    expect(screen.getByRole('status', { name: 'Product price' })).toHaveTextContent('Price unavailable')
    expect(screen.getByRole('status', { name: 'Product price' })).not.toHaveTextContent('13,500.00')
    expect(screen.getByRole('status', { name: 'Product price' })).not.toHaveTextContent('25% off')
  })

  it('preserves catalogue failure and existing retry instead of presenting a successful empty product', async () => {
    const f = fixture()
    f.catalogue.loadProducts.mockRejectedValueOnce(new Error('Synthetic catalogue failure'))
    f.show()
    await act(() => f.runtime.start())
    expect(screen.getByRole('alert')).toHaveTextContent('Product could not be loaded.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByRole('heading', { name: 'Synthetic everyday laptop' })
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(2)
    expect(f.onError).toHaveBeenCalledTimes(1)
  })

  it('uses the existing commerce controller and stock policies with synthetic guest services', async () => {
    const f = fixture()
    f.show()
    await act(() => f.runtime.start())
    const actions = screen.getByRole('form', { name: 'Product actions' })
    expect(within(actions).getByRole('button', { name: 'Buy Now' })).toBeDisabled()
    const quantity = within(actions).getByRole('spinbutton', { name: 'Quantity' })
    fireEvent.change(quantity, { target: { value: '6' } })
    expect(within(actions).getByRole('button', { name: 'Add to cart' })).toBeDisabled()
    fireEvent.change(quantity, { target: { value: '2' } })
    fireEvent.click(within(actions).getByRole('button', { name: 'Add to cart' }))
    await waitFor(() => expect(f.runtime.state.getState().cart).toHaveLength(1))
    expect(f.runtime.state.getState().cart[0]).toMatchObject({ productId: 'preview-laptop', quantity: 2 })
    await screen.findByText('Synthetic everyday laptop has been added to your cart.')
    fireEvent.click(within(actions).getByRole('button', { name: 'Add to wishlist' }))
    await screen.findByText('Please log in to add items to your wishlist.')
    expect(f.runtime.state.getState().wishlistIds).toEqual([])
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('does not treat unknown stock or missing pricing as zero or unlimited inventory', async () => {
    const f = fixture('/product?productId=UNKNOWN&source=local')
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([{ id: 'UNKNOWN', name: 'Unknown inventory' }]))
    f.show()
    await act(() => f.runtime.start())
    expect(screen.getByText('Stock quantity not provided.')).toBeVisible()
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).not.toHaveAttribute('max')
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    await waitFor(() => expect(f.runtime.state.getState().cart).toHaveLength(1))
    expect(screen.getByRole('status', { name: 'Product price' })).toHaveTextContent('Price unavailable')
  })

  it('uses synthetic account services for controlled wishlist addition and removal', async () => {
    const f = fixture(undefined, 'local', true)
    let selected = false
    let revision = 0
    const entry = { entryId: '33333333-3333-4333-8333-333333333333', productId: 'preview-laptop', addedAt: Date.now() }
    f.commerce.readSnapshot.mockImplementation(async () => ({
      source: 'local', revision, cart: [], savedForLater: [], wishlist: selected ? [entry] : [],
    }))
    f.commerce.addWishlistEntry = vi.fn<CustomerCommerceService['addWishlistEntry']>(async (source, _input, options) => {
      options.onDispatch?.()
      selected = true
      revision += 1
      return {
        source, operationId: options.operationId, outcome: 'committed', status: 201, revision,
        body: { operation: { operationId: options.operationId, kind: 'wishlist-add', outcome: 'committed', revision }, entry, items: [], warnings: [] },
      }
    })
    f.commerce.removeWishlistEntry = vi.fn<CustomerCommerceService['removeWishlistEntry']>(async (source, _id, options) => {
      options.onDispatch?.()
      selected = false
      revision += 1
      return { source, operationId: options.operationId, outcome: 'committed', status: 204, revision, body: null }
    })
    f.show()
    await act(() => f.runtime.start())
    fireEvent.click(screen.getByRole('button', { name: 'Add to wishlist' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove from wishlist' })).toHaveAttribute('aria-pressed', 'true'))
    fireEvent.click(screen.getByRole('button', { name: 'Remove from wishlist' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add to wishlist' })).toHaveAttribute('aria-pressed', 'false'))
    expect(f.commerce.addWishlistEntry).toHaveBeenCalledTimes(1)
    expect(f.commerce.removeWishlistEntry).toHaveBeenCalledTimes(1)
    expect(f.unexpectedFetch).not.toHaveBeenCalled()
  })

  it('retires pending interaction feedback on variant changes and unmounting', async () => {
    const f = fixture()
    let complete!: (result: CommerceInteractionResult) => void
    const promise = new Promise<CommerceInteractionResult>((resolve) => { complete = resolve })
    const addToCart = vi.fn(() => promise)
    const view = f.show({ ...f.runtime, commerce: { ...f.runtime.commerce, addToCart } })
    await act(() => f.runtime.start())
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByRole('button', { name: 'Adding...' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: '16 GB' }))
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeEnabled()
    await act(async () => complete({
      mode: 'guest', operationId: null, outcome: 'committed', refresh: 'not-needed', changed: true,
      durability: 'persisted', code: null, warnings: [],
    }))
    expect(screen.queryByText(/has been added to your cart/)).not.toBeInTheDocument()
    view.unmount()
    expect(f.authentication.dispose).not.toHaveBeenCalled()
  })

  it('clears conflicting modern choices without base-product fallback and synchronizes effective media and price', async () => {
    const f = fixture('/product?productId=P001&source=local')
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([pdpVariantFixture()]))
    f.show()
    await act(() => f.runtime.start())
    expect(within(screen.getByRole('region', { name: 'Product information' })).getByText('Red configuration overview')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
    expect(screen.getByText('Purchasing is unavailable for this option.')).toBeVisible()
    fireEvent.click(screen.getByRole('radio', { name: /Blue/ }))
    expect(screen.getByText('Choose an option for each group to see this configuration.')).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Product information' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Large/ }))
    expect(within(screen.getByRole('region', { name: 'Product information' })).getByText('Blue configuration overview')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Product images' }).querySelector('img')).toHaveAttribute('src', new URL('/icons/cart.svg', location.origin).href)
    expect(screen.getByRole('status', { name: 'Product price' })).toHaveTextContent('1,350.00')
    fireEvent.click(screen.getByRole('radio', { name: /Black/ }))
    fireEvent.click(screen.getByRole('radio', { name: /Small/ }))
    expect(screen.getByText('This variant is sold out.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
    expect(f.catalogue.loadProducts).toHaveBeenCalledTimes(1)
    expect(f.loadRates).toHaveBeenCalledTimes(1)
  })

  it.each([false, true])('does not silently replace a removed selected SKU on catalogue refresh (all variants removed: %s)', async (removeAll) => {
    const f = fixture('/product?productId=P001&source=local')
    const raw = pdpVariantFixture()
    f.catalogue.loadProducts.mockResolvedValue(normalizeLocalCatalogue([raw]))
    f.show()
    await act(() => f.runtime.start())
    const replacement = removeAll ? { id: raw.id, name: raw.name, price: raw.price } : {
      ...raw, variants: { ...raw.variants, defaultSkuId: 'blue-large', skus: raw.variants.skus.filter((sku) => sku.id !== 'red-small') },
    }
    f.catalogue.refreshProducts.mockResolvedValue(normalizeLocalCatalogue([replacement]))
    await act(() => f.runtime.state.refreshProducts())
    expect(screen.queryByRole('region', { name: 'Product information' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
    expect(screen.getByText(removeAll
      ? 'This configuration is no longer available. Reload the product page to review current options.'
      : 'Choose an option for each group to see this configuration.')).toBeVisible()
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0)
  })
})
