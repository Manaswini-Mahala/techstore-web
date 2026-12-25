import type { ButtonHTMLAttributes, Ref } from 'react'
import { StateIcon } from '../StateIcon/StateIcon'
import styles from './Button.module.scss'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>
  variant?: 'primary' | 'secondary' | 'outline' | 'neutral' | 'quiet' | 'destructive'
  icon?: 'previous' | 'next' | 'expand' | 'chevron' | 'close' | 'plus' | 'minus'
  iconOnly?: boolean
  loading?: boolean
  loadingLabel?: string
  status?: 'idle' | 'pending' | 'success' | 'error'
}

export function Button({
  variant = 'primary',
  loading,
  loadingLabel = 'Loading...',
  status,
  disabled,
  icon,
  iconOnly = false,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const pending = loading || status === 'pending'
  const stateful = status !== undefined || loading !== undefined
  const compact = Boolean(icon) || iconOnly
  return (
    <button
      {...props}
      type={type}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      data-status={status}
      data-icon={icon}
      data-icon-only={iconOnly || undefined}
      data-stateful={!compact && stateful || undefined}
    >
      {(stateful || pending) && <span className={styles.statusSlot} aria-hidden="true">
        {pending ? <span className={styles.spinner} /> : status === 'success' && !iconOnly
          ? <span className={styles.confirmation}><StateIcon kind="check" active /></span>
          : status === 'error' && !iconOnly ? '!' : null}
      </span>}
      {icon ? <>
        {!pending && status !== 'success' && <span className={styles.icon} aria-hidden="true" />}
        <span className="ds-visually-hidden">{pending ? loadingLabel : children}</span>
      </> : <span className={styles.content}>
        <span className={styles.label} aria-hidden={pending || undefined} style={{ visibility: pending ? 'hidden' : undefined }}>{children}</span>
        {stateful && !iconOnly && <span className={styles.label} aria-hidden={!pending || undefined}
          style={{ visibility: pending ? undefined : 'hidden' }}>{loadingLabel}</span>}
      </span>}
    </button>
  )
}
