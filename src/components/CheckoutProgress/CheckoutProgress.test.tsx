import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CheckoutProgress } from './CheckoutProgress'

it('exposes the current step without enabling unavailable destinations or inventing completion', () => {
  const { container, rerender } = render(<CheckoutProgress currentStep="cart" />)
  expect(screen.getByText('Cart').closest('li')).toHaveAttribute('aria-current', 'step')
  expect(container.querySelector('a, button, [data-state="complete"]')).toBeNull()
  rerender(<CheckoutProgress currentStep="checkout" completedSteps={['cart']} unavailableSteps={['payment']} />)
  expect(screen.getByText('Cart').closest('li')).toHaveAttribute('data-state', 'complete')
  expect(screen.getByText('Checkout').closest('li')).toHaveAttribute('aria-current', 'step')
  expect(container.querySelectorAll('[data-kind="check"]')).toHaveLength(1)
})
