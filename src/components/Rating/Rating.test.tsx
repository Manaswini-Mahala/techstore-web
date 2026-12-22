import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Rating } from './Rating'

it('distinguishes a zero rating/count from absent ratings and labels fractional ratings', () => {
  const { rerender } = render(<Rating value={0} reviewCount={0} presentation="stars" />)
  expect(screen.getByRole('img', { name: 'Rating: 0 out of 5, 0 reviews' })).toBeVisible()
  rerender(<Rating value={4.5} reviewCount={1} />)
  expect(screen.getByRole('img', { name: 'Rating: 4.5 out of 5, 1 review' })).toBeVisible()
  rerender(<Rating />)
  expect(screen.getByText('Not rated')).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})
