import { useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { returnLabels as labels, returnSteps, returnReasonLabel, returnLimits } from '../../domain/config/returns.js'
import { selectReturnNavigation, selectReturnedProducts } from '../../domain/selectors/return-selectors.js'
import { validReturnAttachment, validReturnComment } from '../../domain/services/return-validation.js'
import type { ReturnController, ReturnSnapshot } from '../../domain/models/returns'
import type { Money } from '../../domain/models/currency'
import { HistoricalProduct, RefundSummary } from './ReturnPresentation'
import styles from './Returns.module.scss'

type Commands = Pick<ReturnController, 'selectOrder' | 'setQuantity' | 'setDetails' | 'setAttachments' | 'next' | 'back' | 'confirm' | 'submit' | 'recover' | 'refreshOrder' | 'loadEligibleOrders' | 'startNew'>
export function ReturnRequestView({ value, commands, formatMoney, onCancel, onHistory }: {
  readonly value: ReturnSnapshot
  readonly commands: Commands
  readonly formatMoney: (money: Money) => string
  readonly onCancel: () => void
  readonly onHistory: (id?: string) => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const navigation = selectReturnNavigation(value)
  const step = value.draft.step
  const products = selectReturnedProducts(value)
  const [fields, setFields] = useState<Readonly<Record<string, string>>>({})
  const errors: Record<string, string> = {}
  if (step === 'select_order' && !value.selectedOrder.data?.eligible) errors.order = 'Choose an eligible delivered order.'
  if (step === 'select_products') {
    if (!products.length) errors.products = 'Select at least one eligible item.'
    products.forEach((item) => {
      const quantity = Number(fields[`quantity:${item.lineId}`] ?? item.quantity)
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > (item.product?.remainingQuantity ?? 0)) {
        errors[`quantity:${item.lineId}`] = 'Choose an eligible remaining quantity.'
      }
    })
  }
  if (step === 'return_details') products.forEach((item) => {
    if (!value.selectedOrder.data?.reasons.includes(fields[`reason:${item.lineId}`] ?? item.reason)) {
      errors[`reason:${item.lineId}`] = 'Choose a return reason.'
    }
    if (!validReturnComment(fields[`comment:${item.lineId}`] ?? item.comment)) errors[`comment:${item.lineId}`] = 'Use up to 1000 characters without control characters.'
  })
  if (step === 'review_submit' && !value.draft.confirmed) errors.confirm = 'Confirm the selected items and simulated refund.'
  const validation = useFieldValidation(errors, ref)
  const prefix = useId()
  const busy = pending || value.submission.status === 'submitting'
  async function command(action: () => unknown) {
    setPending(true); setError('')
    try { await action() } catch (failure) {
      console.error('RETURN_COMMAND_FAILED', failure)
      setError('This step could not be completed. Review the current eligibility and required fields.')
    } finally { setPending(false) }
  }
  function details(lineId: string, kind: 'reason' | 'comment', text: string) {
    const item = products.find((product) => product.lineId === lineId)
    if (!item) throw new TypeError('Unknown return item.')
    const next = { ...fields, [`${kind}:${lineId}`]: text }; setFields(next)
    const reason = next[`reason:${lineId}`] ?? item.reason
    const comment = next[`comment:${lineId}`] ?? item.comment
    if (value.selectedOrder.data?.reasons.includes(reason) && validReturnComment(comment)) {
      commands.setDetails(lineId, reason, comment || null)
    }
  }
  const fieldError = (id: string) => validation.errors[id] && <p id={`${prefix}-${id}-error`} className={styles.error}>{validation.errors[id]}</p>
  const fieldProps = (id: string) => ({
    'aria-invalid': !!validation.errors[id] || undefined,
    'aria-describedby': validation.errors[id] ? `${prefix}-${id}-error` : undefined,
    onBlur: () => validation.onBlur(id),
  })
  const completed = value.submission.status === 'completed'
  const page = value.eligibleOrders.data
  const pages = page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1
  return <section className={styles.page}><h1>Return Request</h1><p>{labels.description}</p><p>{labels.simulation}</p>
    <ol className={styles.progress} aria-label="Return request progress">{returnSteps.map((entry, index) => <li key={entry}
      aria-current={entry === step ? 'step' : undefined} data-completed={returnSteps.indexOf(step) > index}>
      <span aria-hidden="true">{returnSteps.indexOf(step) > index ? '✓' : index + 1}</span>{labels[entry]}</li>)}</ol>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {value.submission.error && <p role="alert">{value.submission.status === 'uncertain' ? labels.recovery : labels.failed}</p>}
    {value.recovery.status !== 'clear' && <div className={styles.panel}><p role="alert">{labels.recovery}</p>
      {value.recovery.error && <p>{labels.recoveryFailed}</p>}
      <Button variant="outline" loading={pending} onClick={() => { void command(commands.recover) }}>{labels.recover}</Button></div>}
    {completed && <div className={styles.panel}><h2>{labels.success}</h2><p role="status">{value.details.data?.returnReference}</p>
      {value.details.data && <RefundSummary refund={value.details.data.estimatedRefund} formatMoney={formatMoney} />}
      <div className={styles.actions}><Button onClick={() => onHistory(value.submission.returnId ?? undefined)}>View Return Details</Button>
        <Button variant="outline" disabled={value.recovery.status !== 'clear'} onClick={() => { void command(commands.startNew) }}>Start another return</Button></div></div>}
    {!completed && <form ref={ref} noValidate className={styles.panel} onSubmit={(event) => {
      event.preventDefault()
      if (!validation.submit() || navigation.locked || busy) return
      void command(step === 'review_submit' ? async () => { const result = await commands.submit(); if (result) onHistory(result.returnId) }
        : async () => { await commands.next(); setFields({}); validation.reset() })
    }}>
      <h2 tabIndex={-1}>{labels[step]}</h2>
      {step === 'select_order' && <>
        {value.eligibleOrders.status === 'loading' && <div role="status" aria-label="Loading eligible orders"><Skeleton shape="line" /></div>}
        {value.eligibleOrders.status === 'error' && <><p role="alert">{labels.unavailable}</p><Button variant="outline" onClick={() => { void command(() => commands.loadEligibleOrders()) }}>Retry eligible orders</Button></>}
        {page && !page.orders.length && <p>{labels.emptyOrders}</p>}
        <div className={styles.cards}>{page?.orders.map((order) => <article className={styles.card} key={order.orderId}
          data-selected={value.draft.orderId === order.orderId}><div className={styles.header}><h3>{order.orderReference}</h3><span className={styles.badge}>Delivered</span></div>
          <p>Delivered: {new Date(order.deliveredAt).toLocaleDateString()}</p><p>Eligible until: {new Date(order.eligibleUntil).toLocaleDateString()}</p>
          <p>{order.remainingQuantity} items remaining</p>
          <Button variant="outline" disabled={busy || navigation.locked} onClick={() => { validation.onBlur('order'); void command(() => commands.selectOrder(order.orderId)) }}
            aria-invalid={!!validation.errors.order || undefined} aria-describedby={validation.errors.order ? `${prefix}-order-error` : undefined}
            aria-pressed={value.draft.orderId === order.orderId}>Select order {order.orderReference}</Button>
          {value.selectedOrder.data?.orderId === order.orderId && value.selectedOrder.data.products.map((product) =>
            <HistoricalProduct key={product.lineId} product={product} quantity={product.purchasedQuantity} />)}
        </article>)}</div>
        {value.draft.orderId && value.selectedOrder.status === 'loading' && <p role="status">Loading historical products...</p>}
        {value.selectedOrder.status === 'error' && <><p role="alert">{labels.productsUnavailable}</p><Button variant="outline"
          onClick={() => { void command(commands.refreshOrder) }}>Retry selected order</Button></>}
        {value.selectedOrder.data && !value.selectedOrder.data.eligible && <p role="alert">{value.selectedOrder.data.reason}</p>}
        {fieldError('order')}
        {page && pages > 1 && <nav className={styles.pagination} aria-label="Eligible order pagination"><Button variant="outline" disabled={busy || page.page <= 1}
          onClick={() => { void command(() => commands.loadEligibleOrders({ page: page.page - 1, pageSize: page.pageSize })) }}>Previous</Button>
          <span>Page {page.page} of {pages}</span><Button variant="outline" disabled={busy || page.page >= pages}
            onClick={() => { void command(() => commands.loadEligibleOrders({ page: page.page + 1, pageSize: page.pageSize })) }}>Next</Button></nav>}
      </>}
      {step === 'select_products' && <>
        {value.selectedOrder.data?.products.map((product) => {
          const item = products.find((entry) => entry.lineId === product.lineId)
          const field = `quantity:${product.lineId}`
          return <article className={styles.card} key={product.lineId}><HistoricalProduct product={product} quantity={product.purchasedQuantity} />
            <label className={styles.check}><input type="checkbox" checked={!!item} disabled={busy || navigation.locked || !product.remainingQuantity}
              aria-invalid={!!validation.errors.products || undefined} aria-describedby={validation.errors.products ? `${prefix}-products-error` : undefined}
              onChange={(event) => { commands.setQuantity(product.lineId, event.target.checked ? 1 : 0); setFields((previous) => {
                const next = { ...previous }; delete next[field]; return next
              }) }} />Select {product.name}</label><p>{product.remainingQuantity} remaining; {product.reservedQuantity} reserved.</p>
            {item && <><label className={styles.field}>Return quantity for {product.name}<input type="number" min={1} max={product.remainingQuantity}
              disabled={busy || navigation.locked} value={fields[field] ?? item.quantity} {...fieldProps(field)} onChange={(event) => {
                const text = event.target.value; setFields((previous) => ({ ...previous, [field]: text }))
                const quantity = Number(text)
                if (Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= product.remainingQuantity) commands.setQuantity(product.lineId, quantity)
              }} /></label>{fieldError(field)}</>}
          </article>
        })}{fieldError('products')}
      </>}
      {step === 'return_details' && <>
        {products.map((item) => <article className={styles.card} key={item.lineId}><HistoricalProduct product={item.product} quantity={item.quantity} />
          <label className={styles.field}>Return reason for {item.product?.name}<select required disabled={busy || navigation.locked}
            value={fields[`reason:${item.lineId}`] ?? item.reason} {...fieldProps(`reason:${item.lineId}`)}
            onChange={(event) => details(item.lineId, 'reason', event.target.value)}><option value="">Choose reason</option>
            {value.selectedOrder.data?.reasons.map((reason) => <option key={reason} value={reason}>{returnReasonLabel(reason)}</option>)}</select>
          </label>{fieldError(`reason:${item.lineId}`)}
          <label className={styles.field}>Additional details for {item.product?.name} (optional)<textarea maxLength={returnLimits.maximumCommentLength}
            disabled={busy || navigation.locked} value={fields[`comment:${item.lineId}`] ?? item.comment ?? ''} {...fieldProps(`comment:${item.lineId}`)}
            onChange={(event) => details(item.lineId, 'comment', event.target.value)} /></label>{fieldError(`comment:${item.lineId}`)}
        </article>)}
        <AttachmentFields key={JSON.stringify(value.owner)} value={value} disabled={busy || navigation.locked} onChange={commands.setAttachments} />
      </>}
      {(step === 'refund_summary' || step === 'review_submit') && <div className={styles.review}>
        <div>{products.map((item) => <article key={item.lineId} className={styles.card}><HistoricalProduct product={item.product} quantity={item.quantity} />
          <p>Reason: {returnReasonLabel(item.reason)}</p>{item.comment && <p>{item.comment}</p>}</article>)}
          {value.draft.attachments.map((attachment, index) => <p key={index}>{attachment.name} — {attachment.kind} (simulated)</p>)}</div>
        {value.preview.data && <RefundSummary refund={value.preview.data.estimatedRefund} formatMoney={formatMoney} />}
      </div>}
      {value.preview.status === 'loading' && <p role="status">Loading authoritative refund preview...</p>}
      {value.preview.status === 'error' && <p role="alert">Refund preview is unavailable. No request was submitted.</p>}
      {step === 'review_submit' && <><label className={styles.check}><input type="checkbox" checked={value.draft.confirmed}
        disabled={busy || navigation.locked} {...fieldProps('confirm')} onChange={(event) => commands.confirm(event.target.checked)} />{labels.confirm}</label>{fieldError('confirm')}</>}
      <div className={styles.actions}><Button variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button>
        {step !== 'select_order' && <Button variant="outline" disabled={!navigation.canBack || busy}
          onClick={() => { void command(() => { commands.back(); setFields({}); validation.reset() }) }}>Back</Button>}
        <Button type="submit" loading={busy} disabled={navigation.locked} loadingLabel={step === 'review_submit' ? labels.submitting : 'Checking step...'}>
          {step === 'review_submit' ? labels.submit : labels.continue}</Button>
      </div>
    </form>}
  </section>
}

function AttachmentFields({ value, disabled, onChange }: {
  readonly value: ReturnSnapshot
  readonly disabled: boolean
  readonly onChange: ReturnController['setAttachments']
}) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'image' | 'document'>('image')
  const ref = useRef<HTMLDivElement>(null)
  const attachment = { name, kind, simulated: true as const }
  const validation = useFieldValidation(validReturnAttachment(attachment) ? {} : { attachment: 'Enter a valid simulated attachment name without paths.' }, ref)
  return <div ref={ref}><h3>Simulated attachments</h3><p>{labels.attachments}</p>
    <label className={styles.field}>Attachment descriptor<input value={name} disabled={disabled}
      aria-invalid={!!validation.errors.attachment || undefined} aria-describedby={validation.errors.attachment ? 'attachment-error' : undefined}
      onBlur={() => validation.onBlur('attachment')} onChange={(event) => setName(event.target.value)} /></label>
    <label className={styles.field}>Attachment kind<select value={kind} disabled={disabled} onChange={(event) => {
      if (event.target.value === 'image' || event.target.value === 'document') setKind(event.target.value)
    }}><option value="image">Image</option><option value="document">Document</option></select></label>
    {validation.errors.attachment && <p className={styles.error} id="attachment-error">{validation.errors.attachment}</p>}
    <Button variant="outline" disabled={disabled || value.draft.attachments.length >= returnLimits.maximumAttachments} onClick={() => {
      if (validation.submit()) { onChange([...value.draft.attachments, attachment]); setName(''); validation.reset() }
    }}>Add simulated attachment</Button>
    {value.draft.attachments.map((item, index) => <p key={index}>{item.name} ({item.kind}) <Button variant="quiet" disabled={disabled}
      onClick={() => onChange(value.draft.attachments.filter((_, selected) => selected !== index))}>Remove attachment {index + 1}</Button></p>)}
  </div>
}
