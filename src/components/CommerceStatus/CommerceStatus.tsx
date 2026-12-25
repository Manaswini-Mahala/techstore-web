import { useState } from 'react'
import type { CommerceLifecycle } from '../../domain/models/commerce'
import { selectCommerceInteractionStatus } from '../../domain/selectors/commerce-selectors.js'
import { commerceMessages } from '../../domain/config/commerce.js'
import { Button } from '../Button/Button'
import { useToast } from '../Toast/toast-context'
import styles from './CommerceStatus.module.scss'

export interface CommerceStatusProps {
  readonly commerce: CommerceLifecycle
  readonly message?: string
  readonly onRecover: () => void
  readonly onRefresh: () => void
  readonly onRetryMerge: () => void
  readonly onRetryAccess?: () => Promise<void>
}
export function CommerceStatus({ commerce, message, onRecover, onRefresh, onRetryMerge, onRetryAccess }: CommerceStatusProps) {
  const [retryStatus, setRetryStatus] = useState<'idle' | 'pending' | 'error'>('idle')
  const toast = useToast()
  const status = selectCommerceInteractionStatus({ commerce })
  const text = status.status ? commerceMessages[status.status as keyof typeof commerceMessages] : ''
  const writerBusy = commerce.mode === 'blocked' && commerce.blockReason === 'COMMERCE_COORDINATION_BUSY'
  return <div className={styles.status}>
    {text && <p role={toast && text === message ? undefined : 'status'}>{text}</p>}
    {commerce.failure && !text && <p role={toast && message === commerceMessages.unavailable ? undefined : 'alert'}>{commerceMessages.unavailable}</p>}
    {!toast && message && message !== text && <p role="status">{message}</p>}
    {writerBusy && <p role="alert">Another tab owns this catalogue's guest cart. Close that tab, then retry commerce access.</p>}
    {writerBusy && retryStatus === 'error' && <p role="alert">Commerce access could not be restored.</p>}
    <div className={styles.actions}>
      {writerBusy && onRetryAccess && <Button variant="outline" status={retryStatus} loadingLabel="Retrying commerce access..."
        onClick={() => {
          setRetryStatus('pending')
          void onRetryAccess().then(() => setRetryStatus('idle'), (error: unknown) => {
            console.error('COMMERCE_ACCESS_RETRY_FAILED', error)
            setRetryStatus('error')
          })
        }}>Retry commerce access</Button>}
      {status.canRecover && <Button variant="outline" onClick={onRecover}>{commerceMessages.recover}</Button>}
      {status.canRefresh && <Button variant="outline" onClick={onRefresh}>{commerceMessages.refresh}</Button>}
      {status.canRetryMerge && <Button variant="outline" onClick={onRetryMerge}>{commerceMessages.retryMerge}</Button>}
    </div>
  </div>
}
