import { useId, useState } from 'react'
import type { FieldValue, FormErrors, FormSchema, FormValues } from '../../domain/models/forms'
import { Button } from '../Button/Button'
import styles from './FormFields.module.scss'

export interface FormFieldsProps {
  readonly schema: FormSchema
  readonly values: FormValues
  readonly errors?: FormErrors
  readonly disabled?: boolean
  readonly onChange: (id: string, value: FieldValue) => void
  readonly onBlur?: (id: string) => void
}

export function FormFields({ schema, values, errors = {}, disabled, onChange, onBlur }: FormFieldsProps) {
  const prefix = useId()
  const [visible, setVisible] = useState<Readonly<Record<string, boolean>>>({})
  return <div className={styles.fields}>
    {schema.fields.map((field) => {
      const id = `${prefix}-${field.id}`
      const error = errors[field.id]
      const checkbox = field.type === 'checkbox'
      const password = field.type === 'password'
      if (!['text', 'email', 'tel', 'password', 'checkbox'].includes(field.type)) {
        throw new TypeError(`Unsupported form field: ${field.type}`)
      }
      return <div key={field.id} className={styles.field} data-field-id={field.id} data-checkbox={checkbox}>
        {!checkbox && <label htmlFor={id}>{field.label}</label>}
        <div className={styles.control}>
          <input id={id} name={field.id} type={password && visible[field.id] ? 'text' : field.type}
            value={checkbox ? undefined : String(values[field.id] ?? '')}
            checked={checkbox ? values[field.id] === true : undefined}
            required={field.required} disabled={disabled} autoComplete={field.autocomplete}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : undefined}
            onBlur={() => onBlur?.(field.id)}
            onChange={(event) => onChange(field.id, checkbox ? event.target.checked : event.target.value)} />
          {checkbox && <label htmlFor={id}>{field.label}</label>}
          {password && <Button variant="quiet" className={styles.visibility}
            disabled={disabled} aria-label={`${visible[field.id] ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}
            aria-pressed={!!visible[field.id]}
            onClick={() => setVisible((previous) => ({ ...previous, [field.id]: !previous[field.id] }))}>
            {visible[field.id] ? 'Hide' : 'Show'}
          </Button>}
        </div>
        {error && <p className={styles.error} id={`${id}-error`}>{error}</p>}
      </div>
    })}
  </div>
}
