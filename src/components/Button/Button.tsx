import type { ButtonHTMLAttributes, Ref } from 'react'
import styles from './Button.module.scss'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>
  variant?: 'primary' | 'secondary' | 'outline' | 'neutral' | 'quiet'
  icon?: 'previous' | 'next' | 'expand' | 'chevron' | 'close'
  loading?: boolean
  loadingLabel?: string
}

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Loading...',
  disabled,
  icon,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-icon={icon}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {!loading && icon && <span className={styles.icon} aria-hidden="true" />}
      {icon ? <span className="ds-visually-hidden">{loading ? loadingLabel : children}</span> : loading ? loadingLabel : children}
    </button>
  )
}
