import { Button } from '../Button/Button'
import { StateIcon } from '../StateIcon/StateIcon'
import styles from './Toast.module.scss'

export interface ToastNotice {
  readonly message: string
  readonly tone: 'success' | 'error' | 'warning'
}
export interface ToastProps extends ToastNotice {
  readonly onDismiss: () => void
  readonly onPause?: () => void
  readonly onResume?: () => void
}
export function Toast({ message, tone, onDismiss, onPause, onResume }: ToastProps) {
  return <div className={styles.toast} data-tone={tone} onMouseEnter={onPause} onMouseLeave={onResume}
    onFocus={onPause} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) onResume?.()
    }}>
    <span className={styles.indicator} aria-hidden="true">{tone === 'success' ? <StateIcon kind="check" /> : '!'}</span>
    <p role={tone === 'success' ? 'status' : 'alert'}>{message}</p>
    <Button icon="close" variant="quiet" aria-label={`Dismiss notification: ${message}`} onClick={onDismiss}>Dismiss notification</Button>
  </div>
}
