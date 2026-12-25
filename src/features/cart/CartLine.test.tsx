import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { CartLine } from './CartLine'
import { syntheticCartLine } from './fixtures'

it('steps through the quantity contract and waits for authoritative reconciliation', () => {
  const onQuantity = vi.fn()
  render(<MemoryRouter><CartLine line={syntheticCartLine} source="local" unitPrice="INR 9,000.00" total="INR 18,000.00"
    onQuantity={onQuantity} onSave={() => {}} onRemove={() => {}} onAcknowledge={() => {}} /></MemoryRouter>)
  const quantity = screen.getByRole('spinbutton')
  expect(quantity).toHaveAttribute('readonly')
  fireEvent.click(screen.getByRole('button', { name: /Increase quantity/ }))
  expect(onQuantity).toHaveBeenCalledExactlyOnceWith(3)
  expect(quantity).toHaveValue(2)
})
it('reserved entries cannot be removed or saved and never enable a guest price acknowledgment', () => {
  render(<MemoryRouter><CartLine line={{ ...syntheticCartLine, entryId: 'synthetic-entry', reservedQuantity: 2, minimumQuantity: 2, priceChanged: true, canRemove: false, canSave: false }}
    source="local" unitPrice={null} total={null} onQuantity={() => {}} onSave={() => {}} onRemove={() => {}} onAcknowledge={() => {}} /></MemoryRouter>)
  expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Save for later' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Accept current price' })).toBeDisabled()
})
