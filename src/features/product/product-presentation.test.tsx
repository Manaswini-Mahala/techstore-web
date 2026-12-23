import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProductGallery } from './ProductGallery'
import { ProductInformation } from './ProductInformation'
import { ProductActions } from './ProductActions'
import { ProductVariants } from './ProductVariants'
import { syntheticDetailProducts, syntheticVariantState } from './fixtures'
import createCommerceInteraction from '../../domain/utils/commerce-interaction.js'
import type { CommerceInteractionResult } from '../../domain/models/commerce'

const product = syntheticDetailProducts[0]!
describe('pure PDP presentation', () => {
  it('discloses derived enriched highlights without relabeling independent authoritative structured highlights', () => {
    const enriched = {
      ...product, variants: undefined, variantGroups: undefined,
      specifications: { display: 'Synthetic supplementary display' }, specificationHighlightKeys: ['display'],
      pdpContentOrigins: { specifications: { display: { kind: 'demonstration' as const } } },
    }
    const view = render(<ProductInformation product={enriched} price={{ status: 'unavailable' }} />)
    const highlights = screen.getByLabelText('Product specification highlights')
    expect(highlights).toHaveTextContent('Sample content, not manufacturer-verified.')
    view.rerender(<ProductInformation product={{ ...enriched, specificationHighlights: [
      { key: 'display', label: 'Supplied display', value: 'Authoritative display', icon: 'monitor' },
    ] }} price={{ status: 'unavailable' }} />)
    expect(screen.getByText('Authoritative display')).toBeVisible()
    expect(screen.queryByText('Sample content, not manufacturer-verified. Confirm details with the seller.')).not.toBeInTheDocument()
  })
  it('deduplicates images, navigates with keyboard and resets selected media for a new effective product', () => {
    const view = render(<ProductGallery product={{ ...product, images: [product.image!, '/icons/cart.svg', '/icons/cart.svg'] }} />)
    const gallery = screen.getByRole('region', { name: 'Product images' })
    const choices = within(gallery).getByRole('group', { name: 'Choose product image' })
    expect(within(choices).getAllByRole('button')).toHaveLength(2)
    fireEvent.keyDown(within(choices).getAllByRole('button')[0]!, { key: 'End' })
    expect(within(choices).getAllByRole('button')[1]).toHaveFocus()
    expect(within(choices).getAllByRole('button')[1]).toHaveAttribute('aria-pressed', 'true')
    expect(within(gallery).getByRole('button', { name: 'Next image' })).toBeDisabled()
    expect(gallery.querySelector('img')).toHaveAttribute('src', '/icons/cart.svg')
    view.rerender(<ProductGallery product={{ ...product, image: '/icons/search.svg', images: [] }} />)
    expect(gallery.querySelector('img')).toHaveAttribute('src', '/icons/search.svg')
    expect(within(gallery).getByRole('button', { name: 'Expand image' })).toBeDisabled()
    fireEvent.load(gallery.querySelector('img')!)
    expect(within(gallery).getByRole('button', { name: 'Expand image' })).toBeEnabled()
  })

  it('does not expand missing or broken images', () => {
    const view = render(<ProductGallery product={{ ...product, image: undefined, images: [] }} />)
    expect(screen.getByText('Image unavailable')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Expand image' })).not.toBeInTheDocument()
    view.rerender(<ProductGallery product={{ ...product, image: '/broken.svg', images: [] }} />)
    fireEvent.error(screen.getByRole('region', { name: 'Product images' }).querySelector('img')!)
    expect(screen.getByText('Image unavailable')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Expand image' })).toBeDisabled()
  })

  it('retains a loaded shared image but rejects retired events and clears readiness for changed or failed media', () => {
    const initial = { ...product, images: [product.image!, '/icons/cart.svg'] }
    const view = render(<ProductGallery product={initial} />)
    const gallery = screen.getByRole('region', { name: 'Product images' })
    const image = gallery.querySelector('img')!
    const expand = within(gallery).getByRole('button', { name: 'Expand image' })
    fireEvent.load(image)
    fireEvent.click(within(gallery).getByRole('group', { name: 'Choose product image' }).querySelector('button')!)
    expect(expand).toBeEnabled()
    view.rerender(<ProductGallery product={{ ...initial, subtitle: 'Different configuration, same image' }} />)
    expect(gallery.querySelector('img')).toBe(image)
    expect(expand).toBeEnabled()
    view.rerender(<ProductGallery product={{ ...initial, image: '/icons/search.svg', images: [] }} />)
    const changed = gallery.querySelector('img')!
    expect(expand).toBeDisabled()
    fireEvent.load(image)
    fireEvent.error(image)
    expect(expand).toBeDisabled()
    expect(changed).toBeInTheDocument()
    fireEvent.load(changed)
    expect(expand).toBeEnabled()
    fireEvent.error(changed)
    expect(expand).toBeDisabled()
    expect(within(gallery).getByText('Image unavailable')).toBeVisible()
  })

  it('retains zero price/rating/review counts and reports a missing review target without fake interaction', () => {
    render(<ProductInformation product={{ ...product, rating: 0, reviewCount: 0, availability: false, stock: 0 }}
      price={{ status: 'ready', text: 'INR 0.00' }} />)
    expect(screen.getByRole('img', { name: 'Rating: 0 out of 5, 0 reviews' })).toBeVisible()
    expect(screen.getByText('Review count: 0')).toBeVisible()
    expect(screen.getByRole('status', { name: 'Product price' })).toHaveTextContent('INR 0.00')
    expect(screen.getByText('Review form is not available on this page.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /review/i })).not.toBeInTheDocument()
  })

  it('validates quantity drafts, preserves stock boundaries and focuses the quantity input rather than a variant radio', () => {
    const onAdd = vi.fn()
    render(<ProductActions product={{ ...product, stock: 2 }} variants={syntheticVariantState()} canMutate capacity={2}
      inCart={0} wishlisted={false} adding={false} wishing={false} onAdd={onAdd} onWishlist={vi.fn()} />)
    const input = screen.getByRole('spinbutton', { name: 'Quantity' })
    const add = screen.getByRole('button', { name: 'Add to cart' })
    for (const value of ['', '0', '-1', '1.5', '3']) {
      fireEvent.change(input, { target: { value } })
      expect(add).toBeDisabled()
    }
    fireEvent.change(input, { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }), { detail: 0 })
    expect(input).toHaveFocus()
    expect(input).toHaveValue(2)
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()
    fireEvent.click(add)
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('distinguishes a sold-out legacy configuration from the unsupported modern SKU policy', () => {
    render(<><ProductVariants variants={{ ...syntheticVariantState(), canPurchase: false, variantStatus: 'sold-out' }} onSelect={vi.fn()} />
      <ProductActions product={{ ...product, stock: 0 }}
      variants={{ ...syntheticVariantState(), canPurchase: false, variantStatus: 'sold-out' }}
      canMutate capacity={0} inCart={0} wishlisted={false} adding={false} wishing={false}
      onAdd={vi.fn()} onWishlist={vi.fn()} /></>)
    expect(screen.getByText('This variant is sold out.')).toBeVisible()
    expect(screen.getByText('Out of stock.')).toBeVisible()
    expect(screen.queryByText('Purchasing SKU configurations is not available yet.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
  })
})

describe('retired commerce presentation', () => {
  it.each(['variant', 'owner', 'disposed'] as const)('does not publish completion for a retired %s scope', async (reason) => {
    let scope: readonly unknown[] = ['owner', 0]
    let finish!: (value: CommerceInteractionResult) => void
    const promise = new Promise<CommerceInteractionResult>((resolve) => { finish = resolve })
    const changed = vi.fn()
    const show = vi.fn()
    const interaction = createCommerceInteraction({ isCurrent: () => true, getScope: () => scope, changed, toast: { show } })
    const result = interaction.run('add', () => promise, { notice: { message: 'Added.' } })
    expect(changed).toHaveBeenCalledTimes(1)
    if (reason === 'variant') scope = ['owner', 1]
    if (reason === 'owner') scope = ['new-owner', 0]
    if (reason === 'disposed') interaction.dispose()
    finish({ mode: 'guest', operationId: null, outcome: 'committed', refresh: 'not-needed', changed: true, durability: 'persisted', code: null, warnings: [] })
    await result
    expect(show).not.toHaveBeenCalled()
    expect(changed).toHaveBeenCalledTimes(1)
  })
})
