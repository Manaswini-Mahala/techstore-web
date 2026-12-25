import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { WishlistPage } from '../../src/features/wishlist/WishlistPage'
import { selectWishlist } from '../../src/domain/selectors/wishlist-selectors.js'
import { buildWishlistShare, shareWishlist } from '../../src/domain/utils/wishlist-sharing.js'
import { captureCustomerAccess } from '../../src/domain/state/auth-state.js'
import { runtimeFixture } from './runtime-fixture'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'
import type { CustomerWishlistEntry } from '../../src/domain/models/commerce'

const runtimes: AppRuntime[] = []
beforeEach(() => { history.replaceState(null, '', '/account/wishlist?source=local'); localStorage.clear(); sessionStorage.clear() })
afterEach(() => { for (const runtime of runtimes.splice(0)) runtime.dispose(); vi.unstubAllGlobals() })
async function fixture() {
  const f = runtimeFixture({ authenticated: true })
  runtimes.push(f.runtime)
  let revision = 1
  let entries: readonly CustomerWishlistEntry[] = [
    { entryId: '22222222-2222-4222-8222-222222222222', productId: 'SYNTH-1', addedAt: 1 },
    { entryId: '33333333-3333-4333-8333-333333333333', productId: 'SYNTH-2', addedAt: 2 },
    { entryId: '44444444-4444-4444-8444-444444444444', productId: 'missing', addedAt: 3 },
  ]
  vi.mocked(f.commerce.readSnapshot).mockImplementation(async () => ({ source: 'local', revision, cart: [], wishlist: entries, savedForLater: [] }))
  vi.spyOn(f.commerce, 'removeWishlistEntry').mockImplementation(async (source, id, options) => {
    entries = entries.filter((entry) => entry.entryId !== id)
    revision += 1
    return { source, operationId: options.operationId, outcome: 'committed', status: 204, revision, body: null }
  })
  await f.runtime.start()
  return f
}
function mount(runtime: AppRuntime) {
  return render(<StrictMode><RuntimeContext value={runtime}><MemoryRouter><WishlistPage /></MemoryRouter></RuntimeContext></StrictMode>)
}
it('uses protected ProductCards, selector search/sort and authoritative removal including missing products', async () => {
  const f = await fixture()
  mount(f.runtime)
  const products = await screen.findByRole('list', { name: 'Saved products' })
  expect(within(products).getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Unavailable product (missing)', 'Synthetic tablet', 'Synthetic laptop'])
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'low' } })
  expect(within(products).getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Synthetic laptop', 'Synthetic tablet', 'Unavailable product (missing)'])
  fireEvent.change(screen.getByLabelText('Search saved items'), { target: { value: 'TABLET' } })
  expect(screen.queryByRole('link', { name: 'Synthetic laptop' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Synthetic tablet' })).toHaveAttribute('href', '/product?productId=SYNTH-2&source=local')
  const remove = screen.getByRole('button', { name: 'Remove Synthetic tablet from wishlist' })
  remove.focus()
  fireEvent.click(remove)
  await screen.findByText('Removed from wishlist.')
  expect(f.commerce.removeWishlistEntry).toHaveBeenCalledTimes(1)
  expect(f.runtime.state.getState().wishlistIds).toEqual(['SYNTH-1', 'missing'])
  expect(screen.getByRole('heading', { name: 'Wishlist' })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
  await screen.findByText('1 of 1 saved items shown.')
  expect(f.runtime.state.getState().wishlistIds).toEqual(['SYNTH-1'])
})
it('rejects foreign principal/source and removes retired owner products immediately', async () => {
  const f = await fixture()
  const state = f.runtime.state.getState()
  const prices = f.runtime.pricing.getSnapshot()
  const principal = captureCustomerAccess(f.runtime.identity)
  expect(selectWishlist(state, prices, { customerId: 'foreign', epoch: principal!.epoch }).rows).toHaveLength(0)
  expect(selectWishlist({ ...state, commerce: { ...state.commerce, source: 'dummyjson' } }, prices, principal).rows).toHaveLength(0)
  mount(f.runtime)
  await screen.findByRole('link', { name: 'Synthetic laptop' })
  await act(async () => { f.runtime.identity.setIdentity('unknown', 'expired') })
  expect(screen.queryByRole('list', { name: 'Saved products' })).not.toBeInTheDocument()
  expect(screen.queryByText('Your wishlist is empty.')).not.toBeInTheDocument()
})
it('shares all products rather than filtered rows and never includes customer identifiers', async () => {
  const f = await fixture()
  const writeText = vi.fn<(text: string) => Promise<void>>(async () => {})
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  mount(f.runtime)
  fireEvent.change(screen.getByLabelText('Search saved items'), { target: { value: 'tablet' } })
  fireEvent.click(screen.getByRole('button', { name: 'Share Wishlist' }))
  await screen.findByText('Wishlist copied to clipboard.')
  const text = writeText.mock.calls[0]?.[0]
  expect(text).toContain('Synthetic laptop')
  expect(text).toContain('Synthetic tablet')
  expect(text).toContain('source=local')
  expect(text).not.toContain(f.session.customer.customerId)
  expect(text).not.toContain(f.session.customer.email)
  expect(text).not.toContain('missing')
})
it('sharing cancellation and owner retirement produce no success; unavailable clipboard rejects explicitly', async () => {
  const data = buildWishlistShare([{ product: { id: 'synthetic', name: 'Synthetic product', sourceCurrency: 'USD' } }], 'dummyjson', 'http://localhost:4191', 'Wishlist')
  expect(data).not.toBeNull()
  expect(data?.text).toContain('source=dummyjson')
  const cancelled = Object.assign(new Error('Cancelled'), { name: 'AbortError' })
  await expect(shareWishlist(data!, { navigator: { share: async () => { throw cancelled } } })).resolves.toBe('cancelled')
  await expect(shareWishlist(data!, { navigator: {}, isCurrent: () => false })).resolves.toBe('retired')
  await expect(shareWishlist(data!, { navigator: {} })).rejects.toThrow('Clipboard unavailable.')
})
