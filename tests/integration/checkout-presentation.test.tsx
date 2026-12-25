import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { CheckoutPage } from '../../src/features/checkout/CheckoutPage'
import { runtimeFixture } from './runtime-fixture'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'

vi.mock('../../src/domain/services/location-service.js', () => ({
  locationOptionLimit: 5000,
  default: {
    peekCountries: () => [{ iso2: 'IN', name: 'India', dialCode: '+91' }],
    peekStates: () => [{ name: 'Karnataka' }], peekCities: () => ['Bengaluru'],
    getCountries: async () => [], getStates: async () => [], getCities: async () => [],
  },
}))
const runtimes: AppRuntime[] = []
afterEach(() => { runtimes.splice(0).forEach((runtime) => runtime.dispose()); localStorage.clear(); sessionStorage.clear() })

it('validates checkout fields individually on blur and all applicable sections on each submission', async () => {
  history.replaceState(null, '', '/local/checkout')
  const { runtime } = runtimeFixture({ authenticated: true })
  runtimes.push(runtime)
  await runtime.start()
  await runtime.access.setRoute(window.location.href)
  await runtime.orderContext.load()
  render(<RuntimeContext value={runtime}><MemoryRouter initialEntries={['/local/checkout']}>
    <CheckoutPage />
  </MemoryRouter></RuntimeContext>)
  const firstName = screen.getByLabelText('First Name')
  await waitFor(() => expect(firstName).toBeEnabled())
  const lastName = screen.getByLabelText('Last Name')
  const address = screen.getByLabelText('Address Line 1')
  expect(firstName).not.toHaveAttribute('aria-invalid')
  fireEvent.blur(firstName)
  expect(firstName).toHaveAttribute('aria-invalid', 'true')
  expect(lastName).not.toHaveAttribute('aria-invalid')
  expect(address).not.toHaveAttribute('aria-invalid')
  fireEvent.change(firstName, { target: { value: 'Synthetic' } })
  expect(firstName).not.toHaveAttribute('aria-invalid')
  fireEvent.blur(address)
  expect(address).toHaveAttribute('aria-invalid', 'true')
  fireEvent.change(address, { target: { value: 'Synthetic street' } })
  expect(address).not.toHaveAttribute('aria-invalid')
  fireEvent.click(screen.getByRole('button', { name: 'Continue to payment' }))
  expect(lastName).toHaveAttribute('aria-invalid', 'true')
  expect(lastName).toHaveFocus()
  fireEvent.change(lastName, { target: { value: 'Shopper' } })
  expect(lastName).not.toHaveAttribute('aria-invalid')
  fireEvent.click(screen.getByRole('button', { name: 'Continue to payment' }))
  expect(screen.getByLabelText('Email Address')).toHaveFocus()
})

it.each([false, true])('separates payment from editable checkout and preserves %s purchase intent and entered details on Back', async (buyNow) => {
  history.replaceState(null, '', '/local/payment')
  const { runtime } = runtimeFixture({ authenticated: true })
  runtimes.push(runtime)
  await runtime.start()
  await runtime.access.setRoute(window.location.href)
  await runtime.orderContext.load()
  runtime.state.setContactDetails({ firstName: 'Synthetic', lastName: 'Shopper', email: 'synthetic@example.test', dialCountry: 'IN', mobile: '9876543210' })
  runtime.state.setDeliveryAddressDetails({ addressLine1: 'Synthetic street', country: 'IN', postalCode: '560001' })
  runtime.state.setDeliveryAddressDetails({ state: 'Karnataka' })
  runtime.state.setDeliveryAddressDetails({ city: 'Bengaluru' })
  const intent = buyNow ? '?mode=buy-now&productId=SYNTH-1&quantity=2' : ''
  render(<RuntimeContext value={runtime}><MemoryRouter initialEntries={['/local/payment' + intent]}>
    <Routes><Route path="/local/payment" element={<CheckoutPage payment />} />
      <Route path="/local/checkout" element={<CheckoutPage />} /></Routes>
  </MemoryRouter></RuntimeContext>)
  await waitFor(() => expect(screen.getByRole('region', { name: 'Delivery and contact summary' })).toHaveTextContent('Synthetic street'))
  expect(screen.queryByLabelText('First Name')).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Choose delivery option' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Fictional card number')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Continue to payment' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to checkout' })).toHaveAttribute('href', '/local/checkout' + intent)
  expect(screen.getByRole('button', { name: 'Edit checkout details' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Edit checkout details' }))
  await waitFor(() => expect(screen.getByLabelText('First Name')).toHaveValue('Synthetic'))
  expect(screen.getByLabelText('Address Line 1')).toHaveValue('Synthetic street')
  expect(screen.queryByLabelText('Fictional card number')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: buyNow ? 'Back to product' : 'Back to cart' }))
    .toHaveAttribute('href', buyNow ? '/product?productId=SYNTH-1&source=local' : '/local/cart')
})
