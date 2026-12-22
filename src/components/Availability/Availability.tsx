import styles from './Availability.module.css'

export interface AvailabilityProps {
  readonly status: 'available' | 'unavailable' | 'unknown'
  readonly label?: string
}

const labels = {
  available: 'In stock',
  unavailable: 'Out of stock',
  unknown: 'Availability not provided',
} as const

export function Availability({ status, label }: AvailabilityProps) {
  return <span className={styles.availability} data-status={status}>{label ?? labels[status]}</span>
}
