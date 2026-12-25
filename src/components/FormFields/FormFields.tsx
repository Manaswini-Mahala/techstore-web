import { useId, useState, type CSSProperties } from 'react'
import type { FieldValue, FormErrors, FormRuntime, FormSchema, FormValues } from '../../domain/models/forms'
import { Button } from '../Button/Button'
import styles from './FormFields.module.scss'

export interface FormFieldsProps {
  readonly schema: FormSchema
  readonly values: FormValues
  readonly errors?: FormErrors
  readonly disabled?: boolean
  readonly runtime?: FormRuntime
  readonly layout?: 'stacked' | 'schema'
  readonly onChange: (id: string, value: FieldValue) => void
  readonly onBlur?: (id: string) => void
}

export function FormFields({ schema, values, errors = {}, disabled, runtime = {}, layout = 'stacked', onChange, onBlur }: FormFieldsProps) {
  const prefix = useId()
  const [visible, setVisible] = useState<Readonly<Record<string, boolean>>>({})
  return <div className={styles.fields} data-layout={layout}>
    {schema.fields.map((field) => {
      const id = `${prefix}-${field.id}`
      const error = errors[field.id]
      const checkbox = field.type === 'checkbox'
      const password = field.type === 'password'
      const settings = runtime[field.id]
      const help = settings?.help ?? field.help
      const description = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined
      const span: CSSProperties & { '--field-span': number } = { '--field-span': field.span }
      const required = field.required && <span className={styles.required} aria-hidden="true">*</span>
      if (field.visibleWhen && values[field.visibleWhen.field] !== field.visibleWhen.equals) return null
      if (!['text', 'email', 'tel', 'password', 'checkbox', 'select', 'date'].includes(field.type)) {
        throw new TypeError(`Unsupported form field: ${field.type}`)
      }
      return <div key={field.id} className={styles.field} style={span} data-field-id={field.id} data-checkbox={checkbox}>
        {!checkbox && <div className={styles.label}><label htmlFor={id}>{field.label}</label>{required}</div>}
        <div className={styles.control}>
          {field.type === 'select' ? <select id={id} name={field.id} value={String(values[field.id] ?? '')}
            required={field.required} disabled={disabled || settings?.disabled} autoComplete={field.autocomplete}
            aria-invalid={!!error || undefined} aria-describedby={description}
            onBlur={() => onBlur?.(field.id)} onChange={(event) => onChange(field.id, event.target.value)}>
            <option value="">Choose {field.label.toLowerCase()}</option>
            {(settings?.options ?? schema.optionSets[field.optionsRef ?? ''] ?? []).map((option) =>
              <option key={option.value} value={option.value}>{option.label}</option>)}
          </select> : <input id={id} name={field.id} type={password && visible[field.id] ? 'text' : field.type}
            value={checkbox ? undefined : String(values[field.id] ?? '')}
            checked={checkbox ? values[field.id] === true : undefined}
            required={field.required} disabled={disabled || settings?.disabled} readOnly={settings?.readOnly}
            autoComplete={field.autocomplete} placeholder={field.placeholder} maxLength={field.maxLength}
            aria-invalid={!!error || undefined} aria-describedby={description}
            onBlur={() => onBlur?.(field.id)}
            onChange={(event) => onChange(field.id, checkbox ? event.target.checked : event.target.value)} />}
          {checkbox && <><label htmlFor={id}>{field.label}</label>{required}</>}
          {password && <Button variant="quiet" className={styles.visibility}
            disabled={disabled} aria-label={`${visible[field.id] ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}
            aria-pressed={!!visible[field.id]}
            onClick={() => setVisible((previous) => ({ ...previous, [field.id]: !previous[field.id] }))}>
            {visible[field.id] ? 'Hide' : 'Show'}
          </Button>}
        </div>
        {error && <p className={styles.error} id={`${id}-error`}>{error}</p>}
        {help && <p id={`${id}-help`}>{help}</p>}
      </div>
    })}
  </div>
}
