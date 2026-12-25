import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthenticationView, type AuthenticationViewProps } from './AuthenticationView'
import { authSchemas } from '../../domain/config/auth-forms.js'
import { initializeValues } from '../../domain/forms/validation.js'
import { validateAuthForm } from '../../domain/forms/auth-validation.js'

const props: AuthenticationViewProps = {
  mode: 'register', values: initializeValues(authSchemas.register), alternateUrl: '/login?source=local',
  forgotUrl: '/forgot-password?source=local', onChange: vi.fn(), onBlur: vi.fn(), onSubmit: vi.fn(),
  onRetry: vi.fn(), onContinue: vi.fn(), onLogout: vi.fn(),
}
it('renders schema errors with labels and accessible password visibility without submitting', () => {
  render(<MemoryRouter><AuthenticationView {...props} errors={validateAuthForm('register', props.values).errors} /></MemoryRouter>)
  expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true')
  const password = screen.getByLabelText('Password', { exact: true })
  expect(password).toHaveAttribute('type', 'password')
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
  expect(password).toHaveAttribute('type', 'text')
  expect(props.onSubmit).not.toHaveBeenCalled()
})
it('pending and disabled prevent mutations; checking does not fabricate forms or success', () => {
  const { rerender } = render(<MemoryRouter><AuthenticationView {...props} pending /></MemoryRouter>)
  expect(screen.getByRole('button', { name: 'Please wait...' })).toBeDisabled()
  fireEvent.submit(screen.getByLabelText('Full name').closest('form')!)
  expect(props.onSubmit).not.toHaveBeenCalled()
  rerender(<MemoryRouter><AuthenticationView {...props} checking /></MemoryRouter>)
  expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Checking')
})
it('acknowledgment remains generic and hides sensitive fields', () => {
  render(<MemoryRouter><AuthenticationView {...props} success="Registration request received." /></MemoryRouter>)
  expect(screen.queryByLabelText('Password', { exact: true })).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Registration request received.')
})
