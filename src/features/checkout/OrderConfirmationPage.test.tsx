import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { OrderConfirmationView } from './OrderConfirmationPage'
import { confirmedOrder } from './fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
const formatMoney = createCurrencyService().formatMoney

it('renders recorded values without invented estimates and enables the supplied order-details action', () => {
  const onContinue = vi.fn()
  const onDetails = vi.fn()
  render(<OrderConfirmationView order={confirmedOrder} formatMoney={formatMoney} shippingLabel="Standard Delivery" onContinue={onContinue} onDetails={onDetails} />)
  expect(screen.getByRole('heading', { name: 'Order Confirmed!', level: 1 })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Order Details' })).toBeInTheDocument()
  expect(screen.getByText('Card test payment confirmed. No money was transferred.')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Synthetic laptop product image' })).toHaveAttribute('src', '/icons/laptop.svg')
  expect(screen.getByText('Qty: 2 × ₹90.00')).toBeInTheDocument()
  expect(screen.getByText('₹180.00', { selector: 'strong' })).toBeInTheDocument()
  expect(screen.getByText('₹212.40')).toBeInTheDocument()
  expect(screen.getByText('synthetic@example.test')).toBeInTheDocument()
  expect(screen.getByText('+91 9876543210')).toBeInTheDocument()
  expect(screen.getByText('Delivery estimate unavailable.')).toBeInTheDocument()
  expect(screen.queryByText(/Cart.*pending/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'View Order Details' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'View Order Details' }))
  expect(onDetails).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: 'Continue Shopping' }))
  expect(onContinue).toHaveBeenCalledTimes(1)
})
it('copies the actual order reference and reports clipboard failures explicitly', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<OrderConfirmationView order={confirmedOrder} formatMoney={formatMoney} shippingLabel="Standard Delivery" onContinue={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy order reference' }))
  await screen.findByText('Order reference copied.')
  expect(writeText).toHaveBeenCalledWith(confirmedOrder.orderReference)
  writeText.mockRejectedValueOnce(new Error('Synthetic clipboard unavailable'))
  fireEvent.click(screen.getByRole('button', { name: 'Copy order reference' }))
  await screen.findByText(/Unable to copy. Select the order reference/)
  expect(log).toHaveBeenCalledWith('ORDER_REFERENCE_COPY_FAILED', expect.any(Error))
})
it('keeps COD acceptance distinct from simulated payment success and uses the recorded historical total', async () => {
  render(<OrderConfirmationView order={{ ...confirmedOrder, paymentMethod: 'cod', paymentStatus: 'due_on_delivery', outcome: 'accepted',
    displayedTotals: { ...confirmedOrder.displayedTotals, total: { currency: 'INR', fractionDigits: 2, minorUnits: 30325 } } }}
    formatMoney={formatMoney} shippingLabel="Standard Delivery" onContinue={() => {}} />)
  expect(screen.getByText('Order accepted. Payment is due on delivery.')).toBeInTheDocument()
  expect(screen.getByText('Payment due on delivery')).toBeInTheDocument()
  expect(screen.queryByText('Simulation successful')).not.toBeInTheDocument()
  await waitFor(() => expect(screen.getByText('₹303.25')).toBeInTheDocument())
  expect(screen.getByText('Test order only. No real payment or delivery is arranged.')).toBeInTheDocument()
})
