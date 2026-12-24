import { StrictMode, createRef } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProductTabs } from './ProductTabs'
import type { ProductTabsHandle } from './ProductTabs'
import { ProductReviews } from './ProductReviews'
import { RelatedProducts } from './RelatedProducts'
import { createSyntheticReviewStorage, syntheticContentProduct, syntheticRelatedProducts } from './fixtures'
import createReviewStorage from '../../domain/services/product-review-storage.js'
import { readyPrice } from '../../components/fixtures/products'

afterEach(() => vi.useRealTimers())
describe('complete PDP presentation', () => {
  it('uses manual tab activation, roving focus and linked panels, retaining selection across effective products', () => {
    const storage = createSyntheticReviewStorage()
    const view = render(<ProductTabs product={syntheticContentProduct} source="local" storage={storage} />)
    const tabs = screen.getAllByRole('tab')
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' })
    expect(tabs[1]).toHaveFocus()
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(tabs[1]!)
    const panel = screen.getByRole('tabpanel', { name: 'Specifications' })
    expect(tabs[1]).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveAttribute('aria-labelledby', tabs[1]!.id)
    expect(within(panel).getAllByRole('term').map((node) => node.textContent)).toEqual(['Processor', 'Memory', 'Ports'])
    expect(within(panel).getByText('0')).toBeVisible()
    view.rerender(<ProductTabs product={null} source="local" storage={storage} />)
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    view.rerender(<ProductTabs product={{ ...syntheticContentProduct, specifications: { memory: '32 GB' } }} source="local" storage={storage} revision={1} />)
    expect(screen.getByRole('tab', { name: 'Specifications' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Specifications' })).toHaveTextContent('32 GB')
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Specifications' }), { key: 'End' })
    expect(screen.getByRole('tab', { name: 'Support' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Support' }), { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Overview' }), { key: 'ArrowLeft' })
    expect(screen.getByRole('tab', { name: 'Support' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Support' }), { key: 'Home' })
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus()
  })
  it('renders factual missing states and disclosures only on the enriched fields', () => {
    render(<ProductTabs product={{ id: 'MISSING', name: 'Missing', sourceCurrency: 'USD' }} source="local" storage={createSyntheticReviewStorage()} />)
    expect(screen.getByText('Product overview is not available.')).toBeVisible()
    for (const [tab, text] of [['Specifications', 'Specifications are not available.'], ['Q&A', 'No Q&A available.'], ['Support', 'Warranty information is unavailable.']]) {
      fireEvent.click(screen.getByRole('tab', { name: tab }))
      expect(screen.getByText(text!)).toBeVisible()
    }
    expect(screen.queryByText(/Illustrative value|Example attribute|Example answer/)).not.toBeInTheDocument()
  })
  it('opens the actual review form through its explicit local presentation handle', () => {
    const ref = createRef<ProductTabsHandle>()
    render(<><button onClick={() => ref.current?.openReviews()}>Write a review</button>
      <ProductTabs ref={ref} product={syntheticContentProduct} source="local" storage={createSyntheticReviewStorage()} /></>)
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }))
    expect(screen.getByRole('tab', { name: 'Reviews' })).toHaveAttribute('aria-selected', 'true')
    expect(within(screen.getByRole('form', { name: 'Write a review' })).getByRole('heading', { name: 'Write a review' })).toHaveFocus()
  })
  it('validates, safely renders and persists local reviews without replacing supplied ratings or demonstration filtering', () => {
    const storage = createSyntheticReviewStorage()
    const product = { ...syntheticContentProduct, reviews: [...syntheticContentProduct.reviews!, { author: 'Not a real customer', rating: 5, comment: 'Hidden demonstration', demonstration: true }] }
    const view = render(<ProductReviews product={product} source="local" storage={storage} />)
    expect(screen.getByText('Your reviews are saved in this browser only, not published or included in product ratings.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Save review' })).toBeVisible()
    fireEvent.submit(screen.getByRole('form'))
    expect(screen.getByRole('textbox', { name: 'Reviewer name' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Enter your name')
    fireEvent.change(screen.getByRole('textbox', { name: 'Reviewer name' }), { target: { value: ' <b>Local author</b> ' } })
    fireEvent.click(screen.getByRole('radio', { name: '5 stars' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Review' }), { target: { value: ' <img src=x> Great device ' } })
    fireEvent.submit(screen.getByRole('form'))
    expect(screen.getByRole('status')).toHaveTextContent('Review saved in this browser.')
    expect(screen.getByText('<img src=x> Great device')).toBeVisible()
    expect(screen.queryByText('Hidden demonstration')).not.toBeInTheDocument()
    expect(screen.getByText('Supplied synthetic review.')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Product rating' })).toHaveTextContent('4.5')
    expect(storage.read('local', product.id).reviews).toEqual([{ name: '<b>Local author</b>', rating: 5, text: '<img src=x> Great device' }])
    view.unmount()
    render(<ProductReviews product={product} source="local" storage={storage} />)
    expect(screen.getByText('<b>Local author</b>')).toBeVisible()
  })
  it.each(['unavailable', 'invalid-data', 'full'] as const)('reports %s storage without clearing a failed draft', (status) => {
    const storage = createReviewStorage(() => ({
      getItem: () => {
        if (status === 'unavailable') throw new Error('Synthetic denied access')
        return status === 'invalid-data' ? '{' : JSON.stringify({ version: 1, source: 'local', productId: syntheticContentProduct.id,
          reviews: Array.from({ length: 200 }, () => ({ name: 'Saved', rating: 3, text: 'Saved review' })) })
      },
      setItem: () => { throw new Error('Must not write rejected data') },
    }))
    render(<ProductReviews product={syntheticContentProduct} source="local" storage={storage} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Reviewer name' }), { target: { value: 'Draft name' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Review' }), { target: { value: 'Draft text' } })
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    fireEvent.submit(screen.getByRole('form'))
    expect(screen.getByRole('status')).toHaveTextContent(/draft has been kept/i)
    expect(screen.getByRole('textbox', { name: 'Review' })).toHaveValue('Draft text')
  })
  it('refreshes cross-tab reviews and releases the sole storage listener through Strict Mode cleanup', () => {
    const storage = createSyntheticReviewStorage()
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const view = render(<StrictMode><ProductReviews product={syntheticContentProduct} source="local" storage={storage} /></StrictMode>)
    storage.append('local', syntheticContentProduct.id, { name: 'Other tab', rating: 3, text: 'External saved review' })
    fireEvent(window, new StorageEvent('storage', { key: 'product-discovery.reviews.v1.local.any' }))
    expect(screen.getByText('External saved review')).toBeVisible()
    view.unmount()
    const added = add.mock.calls.filter(([name]) => name === 'storage').map(([, listener]) => listener)
    const removed = remove.mock.calls.filter(([name]) => name === 'storage').map(([, listener]) => listener)
    expect(added).toHaveLength(2)
    expect(removed).toEqual(added)
  })
  it('briefly confirms only a successfully stored review and clears its presentation timer on unmount', () => {
    vi.useFakeTimers()
    const view = render(<ProductReviews product={syntheticContentProduct} source="local" storage={createSyntheticReviewStorage()} />)
    const button = screen.getByRole('button', { name: 'Save review' })
    fireEvent.submit(screen.getByRole('form'))
    expect(button).toHaveAttribute('data-status', 'error')
    fireEvent.change(screen.getByRole('textbox', { name: 'Reviewer name' }), { target: { value: 'Preview reviewer' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Review' }), { target: { value: 'Confirmed storage test' } })
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    fireEvent.submit(screen.getByRole('form'))
    expect(button).toHaveAttribute('data-status', 'success')
    act(() => vi.advanceTimersByTime(899))
    expect(button).toHaveAttribute('data-status', 'success')
    act(() => vi.advanceTimersByTime(1))
    expect(button).toHaveAttribute('data-status', 'idle')
    fireEvent.change(screen.getByRole('textbox', { name: 'Reviewer name' }), { target: { value: 'Another reviewer' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Review' }), { target: { value: 'Unmount during confirmation' } })
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    fireEvent.submit(screen.getByRole('form'))
    expect(button).toHaveAttribute('data-status', 'success')
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('reuses summary ProductCard outside Discovery with source-aware links, unavailable prices and keyboard carousel windows', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    const view = render(<MemoryRouter><RelatedProducts products={syntheticRelatedProducts} source="dummyjson" priceFor={() => ({ status: 'unavailable' })} /></MemoryRouter>)
    const slides = screen.getByRole('list', { name: 'Related product slides' })
    expect(slides).toHaveAttribute('data-page-size', '2')
    expect(slides.querySelectorAll('article[data-presentation="summary"]')).toHaveLength(6)
    expect(slides.querySelector('a')).toHaveAttribute('href', '/product?productId=related-1&source=dummyjson')
    expect(slides.querySelector('article')).toHaveTextContent('Price unavailable')
    fireEvent.keyDown(slides, { key: 'End' })
    expect(screen.getByRole('status')).toHaveTextContent('Products 5\u20136 of 6')
    expect(slides.querySelectorAll('li')[0]).toHaveAttribute('inert')
    expect(slides.querySelectorAll('li')[4]).not.toHaveAttribute('inert')
    expect(slides.querySelectorAll('a')[4]).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Next products' })).toBeDisabled()
    fireEvent.keyDown(slides, { key: 'Home' })
    fireEvent.click(screen.getByRole('button', { name: 'Next products' }))
    expect(screen.getByRole('status')).toHaveTextContent('Products 3\u20134 of 6')
    view.rerender(<MemoryRouter><RelatedProducts products={syntheticRelatedProducts} source="dummyjson" priceFor={() => readyPrice} /></MemoryRouter>)
    expect(screen.getByRole('status')).toHaveTextContent('Products 3\u20134 of 6')
    expect(slides.querySelector('article')).toHaveTextContent('INR 9,000.00')
  })
  it('cleans carousel observers, media listeners and pending scroll reconciliation through Strict Mode', () => {
    vi.useFakeTimers()
    const media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('matchMedia', () => media)
    const callbacks: (() => void)[] = []
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { callbacks.push(callback) }
      observe = observe
      disconnect = disconnect
    })
    const view = render(<StrictMode><MemoryRouter>
      <RelatedProducts products={syntheticRelatedProducts} source="local" priceFor={() => readyPrice} />
    </MemoryRouter></StrictMode>)
    const slides = screen.getByRole('list', { name: 'Related product slides' })
    fireEvent.keyDown(slides, { key: 'End' })
    expect(screen.getByRole('status')).toHaveTextContent('Products 6\u20136 of 6')
    media.matches = true
    fireEvent(window, new Event('resize'))
    expect(screen.getByRole('status')).toHaveTextContent('Products 5\u20136 of 6')
    const schedule = vi.spyOn(globalThis, 'setTimeout')
    const cancel = vi.spyOn(globalThis, 'clearTimeout')
    fireEvent.scroll(slides)
    expect(schedule).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 100)
    const scrollTimer = schedule.mock.results[0]!.value
    view.unmount()
    expect(cancel).toHaveBeenCalledWith(scrollTimer)
    const scheduledOnUnmount = schedule.mock.calls.length
    callbacks.forEach((callback) => callback())
    expect(schedule).toHaveBeenCalledTimes(scheduledOnUnmount)
    expect(observe).toHaveBeenCalledTimes(2)
    expect(disconnect).toHaveBeenCalledTimes(2)
    expect(media.addEventListener).toHaveBeenCalledTimes(2)
    expect(media.removeEventListener.mock.calls).toEqual(media.addEventListener.mock.calls)
  })
})
