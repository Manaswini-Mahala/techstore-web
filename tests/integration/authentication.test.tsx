import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { RouterRuntime } from '../../src/app/runtime/RouterRuntime'
import { RouteBoundary } from '../../src/app/runtime/RouteBoundary'
import { AuthenticationPage } from '../../src/features/authentication/AuthenticationPage'
import { runtimeFixture } from './runtime-fixture'
import { AuthServiceError } from '../../src/domain/services/auth-service.js'
import type { AppRuntime } from '../../src/app/runtime/create-runtime'
import { captureResetToken } from '../../src/domain/reset-token-bootstrap.js'

const runtimes: AppRuntime[] = []
beforeEach(() => { history.replaceState(null, '', '/login?source=local'); localStorage.clear(); sessionStorage.clear() })
afterEach(() => { for (const runtime of runtimes.splice(0)) runtime.dispose() })

async function setup(mode: 'login' | 'register' | 'reset-password' = 'login') {
  const f = runtimeFixture()
  runtimes.push(f.runtime)
  await f.runtime.start()
  render(<StrictMode><RuntimeContext value={f.runtime}>
    <MemoryRouter initialEntries={[`/${mode}?source=local&returnTo=%2Faccount%2Fwishlist%3Fsource%3Dlocal`]}>
      <RouterRuntime /><Routes>
        <Route path={`/${mode}`} element={<RouteBoundary><AuthenticationPage mode={mode} /></RouteBoundary>} />
        <Route path="/account/wishlist" element={<RouteBoundary><h1>Protected synthetic wishlist</h1></RouteBoundary>} />
      </Routes>
    </MemoryRouter>
  </RuntimeContext></StrictMode>)
  return f
}
function credentials() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' SYNTHETIC@example.test ' } })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'SyntheticPass123' } })
}
it('uses controller-confirmed login, preserves Local destination and synchronizes protected access', async () => {
  const f = await setup()
  f.authentication.restoreSession = vi.fn(async () => f.session)
  credentials()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Protected synthetic wishlist' })
  expect(f.authentication.login).toHaveBeenCalledWith(
    { email: 'synthetic@example.test', password: 'SyntheticPass123', rememberMe: false }, expect.anything(),
  )
  expect(f.runtime.identity.getSnapshot().status).toBe('authenticated')
  await waitFor(() => expect(f.runtime.state.getState().commerce.mode).toBe('account'))
})
it('keeps registration generic, validates through the shared schema and clears password fields', async () => {
  const f = await setup('register')
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(f.authentication.register).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Full name')).toHaveFocus()
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Synthetic Shopper' } })
  credentials()
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'SyntheticPass123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  await screen.findByText(/Registration request received/)
  expect(screen.queryByLabelText('Password', { exact: true })).not.toBeInTheDocument()
  expect(f.runtime.identity.getSnapshot().status).toBe('anonymous')
})
it('hides untouched authentication errors, validates blur and revalidates touched dependent fields on change', async () => {
  await setup('register')
  const email = screen.getByLabelText('Email')
  const name = screen.getByLabelText('Full name')
  expect(email).not.toHaveAttribute('aria-invalid')
  fireEvent.change(email, { target: { value: 'invalid' } })
  expect(email).not.toHaveAttribute('aria-invalid')
  fireEvent.blur(email)
  expect(email).toHaveAttribute('aria-invalid', 'true')
  expect(name).not.toHaveAttribute('aria-invalid')
  fireEvent.change(email, { target: { value: 'synthetic@example.test' } })
  expect(email).not.toHaveAttribute('aria-invalid')
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'SyntheticPass123' } })
  const confirmation = screen.getByLabelText('Confirm password')
  fireEvent.change(confirmation, { target: { value: 'SyntheticPass123' } })
  fireEvent.blur(confirmation)
  expect(confirmation).not.toHaveAttribute('aria-invalid')
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'DifferentPass123' } })
  expect(confirmation).toHaveAttribute('aria-invalid', 'true')
  fireEvent.change(confirmation, { target: { value: 'DifferentPass123' } })
  expect(confirmation).not.toHaveAttribute('aria-invalid')
})
it('does not report login success after an uncertain operation or automatically repeat it', async () => {
  const f = await setup()
  vi.mocked(f.authentication.login).mockRejectedValue(new AuthServiceError('HTTP_RESPONSE_LOST', 0, true))
  credentials()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByText(/No request was automatically repeated/)
  expect(screen.queryByRole('heading', { name: 'Protected synthetic wishlist' })).not.toBeInTheDocument()
  expect(f.authentication.login).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Check session' })).toBeEnabled()
})
it('captures reset capability once outside Strict Mode, scrubs URL and retires it after confirmation', async () => {
  const token = 's'.repeat(43)
  history.replaceState(null, '', `/reset-password?source=local#token=${token}`)
  captureResetToken(window)
  const f = await setup('reset-password')
  expect(window.location.hash).toBe('')
  fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'SyntheticPass123' } })
  fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'SyntheticPass123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Reset Password' }))
  await screen.findByText('Your password has been updated. You can now return to Login.')
  expect(f.runtime.getResetToken()).toBeNull()
  expect(f.authentication.resetPassword).toHaveBeenCalledWith(expect.objectContaining({ token }), expect.anything())
  await act(async () => { window.dispatchEvent(new PageTransitionEvent('pagehide')) })
  expect(f.runtime.getResetToken()).toBeNull()
})
