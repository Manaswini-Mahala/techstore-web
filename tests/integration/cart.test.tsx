import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { CartPage } from '../../src/features/cart/CartPage'
import { ToastProvider } from '../../src/components/Toast/ToastProvider'
import { runtimeFixture } from './runtime-fixture'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'

vi.mock('../../src/domain/config/coupons.js', async (original) => ({
  ...await original<typeof import('../../src/domain/config/coupons.js')>(),
  default: async () => ({ version: 1, coupons: [{ code: 'SYNTH10', type: 'percentage', active: true, basisPoints: 1000 }] }),
}))
const runtimes: AppRuntime[] = []
beforeEach(() => { history.replaceState(null, '', '/local/cart'); localStorage.clear(); sessionStorage.clear() })
afterEach(() => { for (const runtime of runtimes.splice(0)) runtime.dispose() })
function mount(runtime: AppRuntime, notifications = false) {
  return render(<StrictMode><RuntimeContext value={runtime}><MemoryRouter>
    {notifications ? <ToastProvider><CartPage /></ToastProvider> : <CartPage />}
  </MemoryRouter></RuntimeContext></StrictMode>)
}
it('synchronizes quantity, Saved for Later and restored cart through existing controller publications', async () => {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  await f.runtime.commerce.addToCart('SYNTH-1', 1)
  mount(f.runtime)
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for synthetic laptop' }))
  await waitFor(() => expect(f.runtime.state.getState().cart[0]?.quantity).toBe(2))
  await screen.findByText(/^Synthetic laptop quantity updated to 2\./)
  fireEvent.click(screen.getByRole('button', { name: 'Save for later' }))
  screen.getByRole('link', { name: 'Continue shopping' }).focus()
  await screen.findByRole('button', { name: 'Move to cart' })
  expect(screen.getByRole('link', { name: 'Continue shopping' })).toHaveFocus()
  expect(f.runtime.state.getState().cart).toHaveLength(0)
  expect(f.runtime.state.getState().savedForLater).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Move to cart' }))
  await screen.findByLabelText('Quantity for Synthetic laptop')
  expect(f.runtime.state.getState().savedForLater).toHaveLength(0)
  expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled()
})
it('announces confirmed quantity and coupon operations once through the toast provider', async () => {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  await f.runtime.commerce.addToCart('SYNTH-1', 1)
  mount(f.runtime, true)
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for synthetic laptop' }))
  await waitFor(() => expect(screen.getAllByText(/^Synthetic laptop quantity updated to 2\./)).toHaveLength(1))
  expect(screen.getAllByRole('status').filter((node) => node.textContent?.startsWith('Synthetic laptop quantity updated to 2.'))).toHaveLength(1)
  expect(screen.getByLabelText('Quantity for Synthetic laptop')).toHaveValue(2)
  fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'SYNTH10' } })
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(screen.getAllByRole('status').filter((node) => node.textContent === 'SYNTH10 applied.')).toHaveLength(1))
  fireEvent.click(screen.getByRole('button', { name: 'Remove coupon' }))
  await screen.findByText('Coupon removed.')
})
it('applies/removes coupons through owned preferences and never enables checkout', async () => {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  await f.runtime.commerce.addToCart('SYNTH-1', 2)
  mount(f.runtime)
  fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'SYNTH10' } })
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
  await screen.findByText('SYNTH10 applied.')
  expect(f.runtime.state.getState().checkout.appliedCoupon?.definition.code).toBe('SYNTH10')
  fireEvent.click(screen.getByRole('button', { name: 'Remove coupon' }))
  await waitFor(() => expect(f.runtime.state.getState().checkout.appliedCoupon).toBeNull())
  expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled()
})
it('cached cart projection retains identity and hides retired owner items', async () => {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  await f.runtime.commerce.addToCart('SYNTH-1', 1)
  const snapshot = f.runtime.cartPresentation.getSnapshot()
  expect(f.runtime.cartPresentation.getSnapshot()).toBe(snapshot)
  mount(f.runtime)
  await act(async () => { f.runtime.identity.setIdentity('unknown', 'expired') })
  await waitFor(() => expect(f.runtime.state.getState().commerce.mode).toBe('blocked'))
  expect(screen.queryByLabelText('Quantity for Synthetic laptop')).not.toBeInTheDocument()
  expect(screen.getByText('Commerce access is not verified. Your items cannot be changed.')).toBeVisible()
})
it('does not announce a pending quantity operation after its owner is retired', async () => {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  await f.runtime.commerce.addToCart('SYNTH-1', 1)
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  const original = f.runtime.commerce.setCartQuantity
  const delayed: AppRuntime = { ...f.runtime, commerce: { ...f.runtime.commerce,
    setCartQuantity: async (...args) => { await gate; return original(...args) },
  } }
  mount(delayed, true)
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for synthetic laptop' }))
  await act(async () => { f.runtime.identity.setIdentity('unknown', 'expired') })
  await waitFor(() => expect(f.runtime.state.getState().commerce.mode).toBe('blocked'))
  await act(async () => { release(); await gate })
  expect(screen.queryByRole('region', { name: 'Notifications' })?.textContent).toBe('')
})
