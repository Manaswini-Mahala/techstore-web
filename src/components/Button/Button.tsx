import type { ButtonHTMLAttributes, Ref } from 'react'
import styles from './Button.module.scss'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>
  variant?: 'primary' | 'secondary' | 'outline' | 'neutral' | 'quiet'
  icon?: 'previous' | 'next' | 'expand' | 'chevron' | 'close'
  loading?: boolean
  loadingLabel?: string
  status?: 'idle' | 'pending' | 'success' | 'error'
}

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Loading...',
  status,
  disabled,
  icon,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const pending = loading || status === 'pending'
  const confirmation = <span className={styles.confirmation} aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg>
  </span>
  return (
    <button
      {...props}
      type={type}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      data-status={status}
      data-icon={icon}
    >
      {status && !icon ? <span className={styles.statusSlot} aria-hidden="true">
        {pending ? <span className={styles.spinner} /> : status === 'success' ? confirmation : status === 'error' ? '!' : null}
      </span> : pending ? <span className={styles.spinner} aria-hidden="true" />
        : status === 'success' ? confirmation : icon ? <span className={styles.icon} aria-hidden="true" /> : null}
      {icon ? <span className="ds-visually-hidden">{pending ? loadingLabel : children}</span> : pending ? loadingLabel : children}
    </button>
  )
}
