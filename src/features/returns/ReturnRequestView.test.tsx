import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ReturnRequestView } from './ReturnRequestView'
import { returnFixture, returnSnapshotFixture } from '../account/fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'

const commands = () => ({ selectOrder: vi.fn(async () => {}), setQuantity: vi.fn(), setDetails: vi.fn(), setAttachments: vi.fn(),
  next: vi.fn(async () => {}), back: vi.fn(), confirm: vi.fn(), submit: vi.fn(async () => null), recover: vi.fn(async () => {}),
  refreshOrder: vi.fn(async () => {}), loadEligibleOrders: vi.fn(async () => {}), startNew: vi.fn() })
const formatMoney = createCurrencyService().formatMoney
it('reveals reason errors on blur and blocks an untouched invalid step with first-invalid focus', async () => {
  const user = userEvent.setup()
  const actions = commands()
  render(<ReturnRequestView value={returnSnapshotFixture} commands={actions} formatMoney={formatMoney} onCancel={() => {}} onHistory={() => {}} />)
  const reason = screen.getByRole('combobox', { name: 'Return reason for Synthetic laptop' })
  expect(screen.queryByText('Choose a return reason.')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(screen.getByText('Choose a return reason.')).toBeVisible()
  expect(reason).toHaveFocus()
  expect(screen.getByRole('combobox', { name: 'Return reason for Synthetic laptop' })).toBe(reason)
  expect(reason).toHaveAccessibleDescription('Choose a return reason.')
  expect(actions.next).not.toHaveBeenCalled()
  await user.selectOptions(reason, 'damaged')
  expect(screen.queryByText('Choose a return reason.')).not.toBeInTheDocument()
  expect(actions.setDetails).toHaveBeenCalledWith(returnFixture.items[0].lineId, 'damaged', null)
})
it('keeps uncertain operations locked and only invokes explicit read recovery', async () => {
  const user = userEvent.setup()
  const actions = commands()
  render(<ReturnRequestView value={{ ...returnSnapshotFixture, recovery: { status: 'pending',
    ticket: { version: 1, key: returnFixture.returnId, returnId: null }, error: null },
  submission: { status: 'uncertain', key: returnFixture.returnId, returnId: null, error: null } }}
    commands={actions} formatMoney={formatMoney} onCancel={() => {}} onHistory={() => {}} />)
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Check submission outcome' }))
  expect(actions.recover).toHaveBeenCalledOnce()
  expect(actions.submit).not.toHaveBeenCalled()
})
