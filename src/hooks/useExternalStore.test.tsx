import { StrictMode } from 'react'
import { act, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { useExternalStore } from './useExternalStore'

it('supports immutable snapshots, immediate subscriptions and Strict Mode cleanup', () => {
  let snapshot: Readonly<{ count: number }> = Object.freeze({ count: 0 })
  const listeners = new Set<() => void>()
  const store = {
    getSnapshot: () => snapshot,
    subscribe(notify: () => void) {
      listeners.add(notify)
      notify()
      return () => { listeners.delete(notify) }
    },
  }
  function Consumer() {
    const value = useExternalStore(store)
    return <output aria-label="Synthetic count">{value.count}</output>
  }
  const { unmount } = render(<StrictMode><Consumer /></StrictMode>)
  expect(screen.getByLabelText('Synthetic count')).toHaveTextContent('0')
  expect(listeners.size).toBe(1)
  act(() => {
    snapshot = Object.freeze({ count: 1 })
    listeners.forEach((notify) => notify())
  })
  expect(screen.getByLabelText('Synthetic count')).toHaveTextContent('1')
  unmount()
  expect(listeners.size).toBe(0)
})
