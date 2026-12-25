import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { QuantityStepper } from './QuantityStepper'

it('honors minimum, stock maximum and confirmed quantity rather than updating optimistically', () => {
  const onChange = vi.fn()
  const { rerender } = render(<QuantityStepper label="Quantity for phone" value={2} minimum={2} maximum={3} onChange={onChange} />)
  expect(screen.getByRole('button', { name: 'Decrease quantity for phone' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for phone' }))
  expect(onChange).toHaveBeenCalledExactlyOnceWith(3)
  expect(screen.getByRole('spinbutton')).toHaveValue(2)
  rerender(<QuantityStepper label="Quantity for phone" value={3} minimum={2} maximum={3} onChange={onChange} />)
  expect(screen.getByRole('button', { name: 'Increase quantity for phone' })).toBeDisabled()
})
it('blocks pending commands and supports bounded keyboard stepping', () => {
  const onChange = vi.fn()
  const { rerender } = render(<QuantityStepper label="Quantity for phone" value={2} minimum={1} maximum={3} status="pending" onChange={onChange} />)
  for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled()
  fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' })
  expect(onChange).not.toHaveBeenCalled()
  rerender(<QuantityStepper label="Quantity for phone" value={2} minimum={1} maximum={3} onChange={onChange} />)
  fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'End' })
  expect(onChange).toHaveBeenCalledExactlyOnceWith(3)
})
