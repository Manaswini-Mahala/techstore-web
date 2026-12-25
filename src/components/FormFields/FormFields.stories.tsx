import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { authSchemas } from '../../domain/config/auth-forms.js'
import { initializeValues } from '../../domain/forms/validation.js'
import { FormFields } from './FormFields'

const meta = {
  title: 'Components/FormFields', component: FormFields,
  args: { schema: authSchemas.login, values: initializeValues(authSchemas.login), onChange: () => {} },
  render: function Render(args) {
    const [values, setValues] = useState(args.values)
    return <div style={{ width: 'min(400px, 85vw)' }}><FormFields {...args} values={values}
      onChange={(id, value) => setValues((previous) => ({ ...previous, [id]: value }))} /></div>
  },
} satisfies Meta<typeof FormFields>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = {}
export const Invalid: Story = { args: { errors: { email: 'Enter a valid email address.', password: 'Enter your password.' } } }
export const Disabled: Story = { args: { disabled: true } }
export const CheckoutGeography: Story = { args: {
  schema: { version: 1, optionSets: {}, fields: [
    { id: 'country', label: 'Country', type: 'select', required: true, order: 1, span: 12 },
    { id: 'state', label: 'State', type: 'select', required: true, order: 2, span: 12 },
  ] },
  values: { country: '', state: '' },
  runtime: { country: { options: [{ value: 'IN', label: 'India (synthetic story)' }], help: 'Validated supported coverage.' },
    state: { disabled: true, options: [], help: 'Choose a country first.' } },
} }
