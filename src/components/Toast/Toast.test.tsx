import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toast-context'

function Controls() {
  const toast = useToast()
  return <><button onClick={() => toast?.notify({ message: 'Phone added to cart.', tone: 'success' })}>Add</button>
    <button onClick={() => toast?.notify({ message: 'Operation is uncertain. Check its original result.', tone: 'warning' })}>Uncertain</button></>
}
afterEach(() => vi.useRealTimers())
it('stacks distinct notifications, suppresses active duplicates and automatically dismisses', () => {
  vi.useFakeTimers()
  render(<ToastProvider><Controls /></ToastProvider>)
  fireEvent.click(screen.getByText('Add'))
  fireEvent.click(screen.getByText('Add'))
  fireEvent.click(screen.getByText('Uncertain'))
  expect(screen.getAllByRole('status')).toHaveLength(1)
  expect(screen.getAllByRole('alert')).toHaveLength(1)
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(screen.getByRole('alert')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Dismiss notification: Operation/ }))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it('pauses dismissal for keyboard users and retires notifications with their presentation owner', () => {
  vi.useFakeTimers()
  const scope = [{}]
  const { rerender } = render(<ToastProvider scope={scope}><Controls /></ToastProvider>)
  fireEvent.click(screen.getByText('Add'))
  fireEvent.focus(screen.getByRole('button', { name: /Dismiss notification:/ }))
  act(() => vi.advanceTimersByTime(10000))
  expect(screen.getByRole('status')).toBeVisible()
  rerender(<ToastProvider scope={[{}]}><Controls /></ToastProvider>)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
