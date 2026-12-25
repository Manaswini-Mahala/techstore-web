import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { authSchemas, authLabels } from '../../domain/config/auth-forms.js'
import { initializeValues } from '../../domain/forms/validation.js'
import { validateAuthForm } from '../../domain/forms/auth-validation.js'
import { AuthenticationView } from './AuthenticationView'

const meta = {
  title: 'Authentication/AuthenticationView', component: AuthenticationView,
  parameters: { layout: 'fullscreen' },
  decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>],
  args: {
    mode: 'login', values: initializeValues(authSchemas.login),
    alternateUrl: '/register?source=local', forgotUrl: '/forgot-password?source=local',
    onChange: () => {}, onBlur: () => {}, onSubmit: () => {}, onRetry: () => {}, onContinue: () => {}, onLogout: () => {},
  },
  render: function Render(args) {
    const [values, setValues] = useState(initializeValues(authSchemas[args.mode], args.values))
    const [submitted, setSubmitted] = useState(false)
    return <AuthenticationView {...args} values={values}
      errors={args.errors ?? (submitted ? validateAuthForm(args.mode, values).errors : {})}
      onChange={(id, value) => setValues((previous) => ({ ...previous, [id]: value }))}
      onSubmit={() => setSubmitted(true)} />
  },
} satisfies Meta<typeof AuthenticationView>
export default meta
type Story = StoryObj<typeof meta>
export const SignIn: Story = {}
export const Registration: Story = { args: { mode: 'register', values: initializeValues(authSchemas.register) } }
export const ForgotPassword: Story = { args: { mode: 'forgot-password', values: initializeValues(authSchemas['forgot-password']) } }
export const ResetPassword: Story = { args: { mode: 'reset-password', resetAvailable: true, values: initializeValues(authSchemas['reset-password']) } }
export const Checking: Story = { args: { checking: true } }
export const Pending: Story = { args: { pending: true } }
export const Unavailable: Story = { args: { disabled: true, error: authLabels.unavailable } }
export const Uncertain: Story = { args: { disabled: true, error: authLabels.uncertain } }
export const ConfirmedAcknowledgment: Story = { args: { mode: 'register', values: initializeValues(authSchemas.register), success: authLabels.accepted } }
export const MissingReset: Story = { args: { mode: 'reset-password', values: initializeValues(authSchemas['reset-password']), disabled: true, error: authLabels.resetMissing } }
