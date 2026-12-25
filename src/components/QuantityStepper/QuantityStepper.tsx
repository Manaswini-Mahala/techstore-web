import { Button } from '../Button/Button'
import styles from './QuantityStepper.module.scss'

export interface QuantityStepperProps {
  readonly label: string
  readonly value: number
  readonly minimum: number
  readonly maximum: number
  readonly disabled?: boolean
  readonly status?: 'idle' | 'pending' | 'success' | 'error'
  readonly onChange: (quantity: number) => void
}
export function QuantityStepper({ label, value, minimum, maximum, disabled, status = 'idle', onChange }: QuantityStepperProps) {
  const busy = status === 'pending'
  function change(next: number) {
    if (!disabled && !busy && Number.isSafeInteger(next) && next >= minimum && next <= maximum && next !== value) onChange(next)
  }
  return <div className={styles.stepper} role="group" aria-label={`${label} controls`} aria-busy={busy || undefined} data-status={status}>
    <Button icon="minus" variant="quiet" disabled={disabled || busy || value <= minimum}
      aria-label={`Decrease ${label.toLowerCase()}`} onClick={() => change(value - 1)}>Decrease quantity</Button>
    <input type="number" readOnly value={value} min={minimum} max={maximum} aria-label={label} disabled={disabled || busy}
      onKeyDown={(event) => {
        if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()
          change(event.key === 'ArrowUp' ? value + 1 : event.key === 'ArrowDown' ? value - 1 : event.key === 'Home' ? minimum : maximum)
        }
      }} />
    <Button icon="plus" variant="quiet" disabled={disabled || busy || value >= maximum}
      aria-label={`Increase ${label.toLowerCase()}`} onClick={() => change(value + 1)}>Increase quantity</Button>
  </div>
}
