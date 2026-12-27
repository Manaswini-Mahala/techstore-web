import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { OrderDetailsView } from './OrderDetailsView'
import { historicalFixture } from '../account/fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'

it('renders recorded line and aggregate values independently of current catalogue and excludes Buy Again', () => {
  render(<OrderDetailsView detail={historicalFixture} formatMoney={createCurrencyService().formatMoney}
    onBack={() => {}} onReturn={() => {}} onReturnDetails={() => {}} />)
  expect(screen.getByText('₹90.00 each')).toBeVisible()
  expect(screen.getByText('₹180.00', { selector: 'strong' })).toBeVisible()
  expect(screen.getByText('₹212.40')).toBeVisible()
  expect(screen.getByText('Card (simulated)')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Buy Again' })).not.toBeInTheDocument()
})
