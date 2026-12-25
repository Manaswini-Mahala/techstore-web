import { useId, useState, type ReactNode } from 'react'
import type { OrderTotals } from '../../domain/models/order'
import type { CheckoutState } from '../../domain/models/checkout'
import { Button } from '../../components/Button/Button'
import { useToast } from '../../components/Toast/toast-context'
import styles from './OrderSummary.module.scss'

export interface OrderSummaryProps {
  readonly totals: Readonly<Record<keyof OrderTotals, string>> | null
  readonly coupon: CheckoutState['coupon']
  readonly appliedCode?: string
  readonly disabled: boolean
  readonly persistenceWarning?: string
  readonly onApply: (code: string) => void
  readonly onRemove: () => void
  readonly onRetrySave: () => void
  readonly actionLabel?: string
  readonly onProceed?: () => void
  readonly canProceed?: boolean
  readonly proceeding?: boolean
  readonly note?: string
  readonly showAction?: boolean
  readonly presentation?: 'checkout'
  readonly children?: ReactNode
}
export function OrderSummary({ totals, coupon, appliedCode, disabled, persistenceWarning, onApply, onRemove, onRetrySave,
  actionLabel = 'Proceed to checkout', onProceed, canProceed = false, proceeding = false,
  note = 'Checkout and payment are not available yet.', showAction = true, presentation, children }: OrderSummaryProps) {
  const id = useId()
  const toast = useToast()
  const [draft, setDraft] = useState('')
  const pending = coupon.status === 'pending'
  return <aside className={styles.summary} data-presentation={presentation} aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>Order summary</h2>
    {children}
    <dl>{(['subtotal', 'discount', 'shipping', 'tax', 'total'] as const).map((key) => <div key={key} data-total={key === 'total'}>
      <dt>{key === 'total' ? 'Total payable' : key[0].toUpperCase() + key.slice(1)}</dt>
      <dd>{totals?.[key] ?? 'Unavailable'}</dd>
    </div>)}</dl>
    {!totals && <p role="status">Current order prices are unavailable.</p>}
    <form noValidate onSubmit={(event) => { event.preventDefault(); if (!disabled && !pending) onApply(draft) }}>
      <label htmlFor={id}>Coupon code</label>
      <div className={styles.controls}>
        <input id={id} value={draft} maxLength={64} autoComplete="off" spellCheck={false}
          disabled={disabled || pending} aria-describedby={`${id}-status`}
          onChange={(event) => setDraft(event.target.value)} />
        <Button type="submit" disabled={disabled || !draft.trim()} status={pending ? 'pending' : 'idle'} loadingLabel="Verifying...">Apply</Button>
      </div>
      <p id={`${id}-status`} role={toast ? undefined : ['invalid', 'error'].includes(coupon.status) ? 'alert' : 'status'}>{coupon.message}</p>
      {appliedCode && <div><p>Applied coupon: {appliedCode}</p><Button variant="quiet" disabled={disabled || pending} onClick={onRemove}>Remove coupon</Button></div>}
    </form>
    {persistenceWarning && <div><p role="alert">{persistenceWarning}</p><Button variant="outline" disabled={disabled || pending} onClick={onRetrySave}>Retry saving preferences</Button></div>}
    {showAction && <Button disabled={!onProceed || !canProceed} loading={proceeding} loadingLabel="Checking order..." onClick={onProceed}>{actionLabel}</Button>}
    {note && <p className={styles.note}>{note}</p>}
  </aside>
}
