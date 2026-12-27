import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { ReturnsPage } from './ReturnsPage'
import { eligibilityFixture, returnFixture, returnSnapshotFixture } from '../account/fixtures'

const { useRuntime } = vi.hoisted(() => ({ useRuntime: vi.fn() }))
vi.mock('../../app/runtime/runtime-context', () => ({ useRuntime }))
vi.mock('../account/AccountLayout', () => ({ AccountLayout: ({ children }: { children: ReactNode }) => children }))
vi.mock('./ReturnHistoryView', () => ({ ReturnHistoryView: () => <p>Historical returns</p> }))

it('coalesces same-owner historical hydration while refreshing changed status records', async () => {
  let snapshot = returnSnapshotFixture
  const readReturn = vi.fn(async () => returnFixture)
  const readOrder = vi.fn(async () => eligibilityFixture)
  useRuntime.mockReturnValue({
    returnState: { getSnapshot: () => snapshot, subscribe: () => () => {} },
    returns: { acquire: () => () => {}, readReturn, readOrder, selectReturn: vi.fn(async () => {}) },
    configuration: { catalogue: { source: 'dummyjson' } },
    formatMoney: () => '',
  })
  const view = () => <MemoryRouter initialEntries={['/account/returns?source=dummyjson']}><ReturnsPage /></MemoryRouter>
  const rendered = render(view())
  await waitFor(() => expect(readReturn).toHaveBeenCalledTimes(1))
  expect(readOrder).toHaveBeenCalledTimes(1)
  snapshot = { ...snapshot, details: { status: 'ready', data: returnFixture, error: null } }
  rendered.rerender(view())
  await waitFor(() => expect(readOrder).toHaveBeenCalledTimes(1))
  expect(readReturn).toHaveBeenCalledTimes(1)
  snapshot = { ...snapshot, history: { ...snapshot.history, data: {
    ...snapshot.history.data!, returns: [{ ...snapshot.history.data!.returns[0], status: 'approved' }],
  } } }
  rendered.rerender(view())
  await waitFor(() => expect(readReturn).toHaveBeenCalledTimes(2))
  expect(readOrder).toHaveBeenCalledTimes(1)
})
