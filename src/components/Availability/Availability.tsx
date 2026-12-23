import styles from './Availability.module.scss'

export interface AvailabilityProps {
  readonly status: 'available' | 'unavailable' | 'unknown'
  readonly label?: string
  readonly className?: string
}

const labels = {
  available: 'In stock',
  unavailable: 'Out of stock',
  unknown: 'Availability not provided',
} as const

export function Availability({ status, label, className }: AvailabilityProps) {
  return <span className={[styles.availability, className].filter(Boolean).join(' ')} data-status={status}>{label ?? labels[status]}</span>
}
