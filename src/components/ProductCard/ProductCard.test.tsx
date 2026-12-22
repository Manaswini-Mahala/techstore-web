import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { readyPrice, syntheticDestination, syntheticProduct } from '../fixtures/products'
import { ProductCard } from './ProductCard'
import type { ProductCardProps } from './ProductCard.types'

const props: ProductCardProps = {
  product: syntheticProduct,
  price: readyPrice,
  destination: syntheticDestination,
}

function Location() {
  const location = useLocation()
  return <output aria-label="Destination">{location.pathname}{location.search}</output>
}

describe('ProductCard', () => {
  it('renders independently without initializing services or deriving price comparisons', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    const user = userEvent.setup()
    render(<MemoryRouter><ProductCard {...props} /><Location /></MemoryRouter>)
    expect(screen.getByRole('article')).toHaveAccessibleName(syntheticProduct.name)
    expect(screen.getByRole('img', { name: syntheticProduct.name })).toHaveAttribute('loading', 'lazy')
    expect(screen.getByText('INR 9,000.00')).toBeVisible()
    expect(screen.queryByText('20% off')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: syntheticProduct.name }))
    expect(screen.getByLabelText('Destination')).toHaveTextContent(syntheticDestination.to)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('renders summary content without full-card metadata and preserves zero ratings/prices', () => {
    render(
      <MemoryRouter>
        <ProductCard
          {...props}
          product={{ ...syntheticProduct, rating: 0, price: 0 }}
          price={{ status: 'ready', text: 'INR 0.00' }}
          presentation="summary"
          layout="list"
          headingLevel={2}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(syntheticProduct.name)
    expect(screen.getByRole('img', { name: 'Rating: 0 out of 5' })).toBeVisible()
    expect(screen.getByText('INR 0.00')).toBeVisible()
    expect(screen.queryByText(syntheticProduct.description)).not.toBeInTheDocument()
    expect(screen.queryByText('Preview / Laptops')).not.toBeInTheDocument()
  })

  it('sends controlled intents without mutating selection or product data', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onWishlist = vi.fn()
    const onCompare = vi.fn()
    const actions = {
      add: { onActivate: onAdd },
      wishlist: { selected: false, onActivate: onWishlist },
      compare: { selected: false, onChange: onCompare },
    }
    const { rerender } = render(<MemoryRouter><ProductCard {...props} actions={actions} /></MemoryRouter>)
    await user.click(screen.getByRole('button', { name: `Add ${syntheticProduct.name} to cart` }))
    await user.click(screen.getByRole('button', { name: `Add ${syntheticProduct.name} to wishlist` }))
    await user.click(screen.getByRole('checkbox'))
    expect(onAdd).toHaveBeenCalledExactlyOnceWith()
    expect(onWishlist).toHaveBeenCalledExactlyOnceWith()
    expect(onCompare).toHaveBeenCalledExactlyOnceWith(true)
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByRole('button', { name: `Add ${syntheticProduct.name} to wishlist` })).toHaveAttribute('aria-pressed', 'false')
    rerender(
      <MemoryRouter>
        <ProductCard {...props} actions={{ ...actions, wishlist: { ...actions.wishlist, selected: true }, compare: { ...actions.compare, selected: true } }} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByRole('button', { name: `Remove ${syntheticProduct.name} from wishlist` })).toHaveAttribute('aria-pressed', 'true')
  })

  it('blocks disabled and pending actions with accessible reasons and restores keyboard activation', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onWishlist = vi.fn()
    const onCompare = vi.fn()
    const { rerender } = render(
      <MemoryRouter>
        <ProductCard
          {...props}
          actions={{
            add: { onActivate: onAdd, pending: true, reason: 'Waiting for the current operation.' },
            wishlist: { onActivate: onWishlist, selected: true, disabled: true },
            compare: { onChange: onCompare, selected: true, disabled: true },
          }}
        />
      </MemoryRouter>,
    )
    const add = screen.getByRole('button', { name: `Adding ${syntheticProduct.name} to cart` })
    expect(add).toHaveAccessibleDescription('Waiting for the current operation.')
    expect(add).toHaveAttribute('aria-busy', 'true')
    await user.click(add)
    await user.click(screen.getByRole('button', { name: `Remove ${syntheticProduct.name} from wishlist` }))
    await user.click(screen.getByRole('checkbox'))
    expect(onAdd).not.toHaveBeenCalled()
    expect(onWishlist).not.toHaveBeenCalled()
    expect(onCompare).not.toHaveBeenCalled()
    rerender(<MemoryRouter><ProductCard {...props} actions={{ add: { onActivate: onAdd } }} /></MemoryRouter>)
    screen.getByRole('button').focus()
    await user.keyboard('{Enter}')
    expect(onAdd).toHaveBeenCalledOnce()
  })

  it('uses prepared availability rather than guessing eligibility from stock', () => {
    render(
      <MemoryRouter>
        <ProductCard {...props} product={{ ...syntheticProduct, stock: 0 }} availability={{ status: 'unknown' }} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Availability not provided')).toBeVisible()
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument()
  })

  it.each([
    'https://untrusted.example/product?productId=preview-laptop&source=local',
    '//untrusted.example/product?productId=preview-laptop&source=local',
    'javascript:alert(1)',
    '/product?productId=other&source=local',
    '/product?productId=preview-laptop&source=foreign',
  ])('rejects invalid or mismatched destinations: %s', (to) => {
    expect(() => render(<MemoryRouter><ProductCard {...props} destination={{ to }} /></MemoryRouter>))
      .toThrow('Product cards require a validated, same-origin destination for this product.')
  })
})
