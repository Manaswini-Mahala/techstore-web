import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { discountedPrice } from '../fixtures/products'
import { ProductPrice } from './ProductPrice'

it('keeps unavailable/loading pricing explicit and removes stale comparisons on transitions', () => {
  const { rerender, container } = render(<ProductPrice price={discountedPrice} />)
  expect(container.querySelector('del')).toHaveTextContent('Original price: INR 11,250.00')
  expect(screen.getByText('20% off')).toBeVisible()
  rerender(<ProductPrice price={{ status: 'unavailable' }} />)
  expect(screen.getByText('Price unavailable')).toBeVisible()
  expect(container.querySelector('del')).not.toBeInTheDocument()
  expect(container).not.toHaveTextContent('USD')
  rerender(<ProductPrice price={{ status: 'loading' }} />)
  expect(screen.getByText('Loading price...')).toHaveAttribute('aria-busy', 'true')
  rerender(<ProductPrice price={{ status: 'ready', text: 'INR 0.00' }} />)
  expect(screen.getByText('INR 0.00')).toBeVisible()
  expect(container.querySelector('[aria-busy]')).not.toBeInTheDocument()
})
