import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ProductImage } from './ProductImage'

it('replaces broken media accessibly and retries when the source changes, including a return to the original source', () => {
  const { rerender } = render(<ProductImage src="/first.svg" alt="Preview laptop" />)
  fireEvent.error(screen.getByRole('img'))
  expect(screen.getByRole('img', { name: 'Preview laptop: Image unavailable' })).toBeVisible()
  rerender(<ProductImage src="/second.svg" alt="Preview laptop" />)
  expect(screen.getByRole('img', { name: 'Preview laptop' })).toHaveAttribute('src', '/second.svg')
  rerender(<ProductImage src="/first.svg" alt="Preview laptop" />)
  expect(screen.getByRole('img', { name: 'Preview laptop' })).toHaveAttribute('src', '/first.svg')
})

it('does not request empty media and keeps decorative missing media out of the accessibility tree', () => {
  const { rerender, container } = render(<ProductImage src=" " alt="Preview laptop" />)
  expect(container.querySelector('img')).not.toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Preview laptop: Image unavailable' })).toBeVisible()
  rerender(<ProductImage alt="" width={32} height={32} fallbackText="" />)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(container).not.toHaveTextContent('Image unavailable')
})
