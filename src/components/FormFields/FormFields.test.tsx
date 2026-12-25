import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FormFields } from './FormFields'
import type { FormSchema } from '../../domain/models/forms'

const schema: FormSchema = { version: 1, optionSets: {}, fields: [
  { id: 'country', label: 'Country', type: 'select', required: true, order: 1, span: 12 },
  { id: 'state', label: 'State', type: 'select', required: true, order: 2, span: 12 },
] }
it('renders controlled geography choices with accessible errors, help and dependent disabled states', () => {
  const onChange = vi.fn()
  render(<FormFields schema={schema} values={{ country: '', state: '' }} errors={{ country: 'Choose a country.' }}
    runtime={{ country: { options: [{ value: 'IN', label: 'India' }], help: 'Validated coverage only.' }, state: { disabled: true, options: [] } }}
    onChange={onChange} />)
  const country = screen.getByRole('combobox', { name: 'Country' })
  expect(country).toHaveAccessibleDescription('Choose a country. Validated coverage only.')
  expect(country).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByRole('combobox', { name: 'State' })).toBeDisabled()
  fireEvent.change(country, { target: { value: 'IN' } })
  expect(onChange).toHaveBeenCalledWith('country', 'IN')
})
it('marks required schema fields visibly without changing accessible names or optional fields', () => {
  render(<FormFields schema={{ ...schema, fields: [...schema.fields,
    { id: 'note', label: 'Optional note', type: 'text', required: false, order: 3, span: 12 },
    { id: 'consent', label: 'Consent', type: 'checkbox', required: true, order: 4, span: 12 },
  ] }} values={{}} onChange={() => {}} />)
  for (const label of ['Country', 'State', 'Consent']) {
    const control = screen.getByLabelText<HTMLInputElement>(label)
    expect(control).toBeRequired()
    expect(control.labels?.[0]?.parentElement).toHaveTextContent('*')
  }
  const optional = screen.getByLabelText<HTMLInputElement>('Optional note')
  expect(optional).not.toBeRequired()
  expect(optional.labels?.[0]?.parentElement).not.toHaveTextContent('*')
})
