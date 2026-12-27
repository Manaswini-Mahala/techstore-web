import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { returnLabels as labels, returnReasonLabel } from '../../domain/config/returns.js'
import type { ReturnSnapshot, ReturnDetails, ReturnEligibility, ReturnPage } from '../../domain/models/returns'
import type { Money } from '../../domain/models/currency'
import { ReturnBadge, HistoricalProduct, RefundSummary } from './ReturnPresentation'
import styles from './Returns.module.scss'

export function ReturnHistoryView({ value, requests, orders, errors, formatMoney, onSelect, onPage, onRetry, onRequest }: {
  readonly value: ReturnSnapshot
  readonly requests: Readonly<Record<string, ReturnDetails>>
  readonly orders: Readonly<Record<string, ReturnEligibility>>
  readonly errors: readonly string[]
  readonly formatMoney: (money: Money) => string
  readonly onSelect: (id: string | null) => void
  readonly onPage: (page: ReturnPage) => void
  readonly onRetry: () => void
  readonly onRequest: () => void
}) {
  const history = value.history.data
  const detail = value.details.data
  const pages = history ? Math.max(1, Math.ceil(history.total / history.pageSize)) : 1
  return <section className={styles.page}>
    <header className={styles.header}><h1>Returns & Refunds</h1><Button variant="outline" onClick={onRequest}>Request Return</Button></header>
    <p>{labels.description}</p><p>{labels.simulation}</p>
    <div className={styles.layout} data-selected={!!value.selectedReturnId}>
      <div className={styles.history}>
        {value.history.status === 'loading' && <div role="status" aria-label="Loading returns"><Skeleton shape="line" /><Skeleton shape="line" /></div>}
        {value.history.status === 'error' && <><p role="alert">{labels.unavailable}</p><Button variant="outline" onClick={onRetry}>Retry</Button></>}
        {history && !history.returns.length && <p role="status">{labels.emptyHistory}</p>}
        {history?.returns.map((entry) => {
          const request = requests[entry.returnId]
          const order = orders[entry.orderId]
          return <article className={styles.card} key={entry.returnId} data-selected={value.selectedReturnId === entry.returnId}>
            <div className={styles.header}><strong>{entry.returnReference}</strong><ReturnBadge status={entry.status} /></div>
            <p>Requested: <time dateTime={new Date(entry.requestedAt).toISOString()}>{new Date(entry.requestedAt).toLocaleDateString()}</time></p>
            <p>Original order: {request?.orderReference ?? entry.orderId}</p>
            {request?.items.map((item) => <div key={item.lineId}><HistoricalProduct product={order?.products.find((product) => product.lineId === item.lineId)} quantity={item.quantity} /></div>)}
            {(!request || !order) && <p role={errors.includes(entry.returnId) || errors.includes(entry.orderId) ? 'alert' : 'status'}>
              {errors.includes(entry.returnId) || errors.includes(entry.orderId) ? labels.productsUnavailable : labels.productsLoading}</p>}
            <RefundSummary refund={entry.estimatedRefund} formatMoney={formatMoney} />
            <Button variant="outline" aria-pressed={value.selectedReturnId === entry.returnId} onClick={() => onSelect(entry.returnId)}
              aria-label={`View Return Details ${entry.returnReference}`}>View Return Details</Button>
          </article>
        })}
        {errors.length > 0 && <Button variant="outline" onClick={onRetry}>Retry historical products</Button>}
        {history && pages > 1 && <nav className={styles.pagination} aria-label="Return history pagination">
          <Button variant="outline" disabled={history.page <= 1} onClick={() => onPage({ page: history.page - 1, pageSize: history.pageSize })}>Previous</Button>
          <span>Page {history.page} of {pages}</span><Button variant="outline" disabled={history.page >= pages}
            onClick={() => onPage({ page: history.page + 1, pageSize: history.pageSize })}>Next</Button></nav>}
      </div>
      {value.selectedReturnId && <section className={styles.detail} aria-label="Return Details">
        <div className={styles.header}><Button variant="outline" onClick={() => onSelect(null)}>Back to Returns</Button><h2>Return Details</h2></div>
        {value.details.status === 'loading' && <div role="status" aria-label="Loading return details"><Skeleton shape="line" /></div>}
        {value.details.status === 'error' && <><p role="alert">{labels.unavailable}</p><Button variant="outline" onClick={() => onSelect(value.selectedReturnId)}>Retry details</Button></>}
        {detail && <>
          <div className={styles.header}><h3>{detail.returnReference}</h3><ReturnBadge status={detail.status} /></div>
          <p>Original order: {detail.orderReference}</p><p>Requested: {new Date(detail.requestedAt).toLocaleString()}</p>
          <h3>Return tracking</h3><ol className={styles.tracking}>{detail.events.map((event, index) => <li key={index}>
            <strong>{labels[event.status]}</strong> <time dateTime={new Date(event.recordedAt).toISOString()}>{new Date(event.recordedAt).toLocaleString()}</time>
          </li>)}</ol>
          {detail.items.map((item) => <article key={item.lineId}><HistoricalProduct quantity={item.quantity}
            product={orders[detail.orderId]?.products.find((product) => product.lineId === item.lineId)} />
            <p>Reason: {returnReasonLabel(item.reason)}</p>{item.comment && <p>{item.comment}</p>}
            <RefundSummary refund={item.refund} formatMoney={formatMoney} heading="Item estimated refund" />
          </article>)}
          {detail.attachments.map((attachment, index) => <p key={index}>{attachment.name} — {attachment.kind} (simulated descriptor)</p>)}
          <RefundSummary refund={detail.estimatedRefund} formatMoney={formatMoney} />
          {detail.approvedRefund && <RefundSummary refund={detail.approvedRefund} formatMoney={formatMoney} heading="Approved refund" />}
          {detail.simulatedCompletedRefund && <RefundSummary refund={detail.simulatedCompletedRefund} formatMoney={formatMoney} heading="Simulated completed refund" />}
          {detail.status === 'rejected' && <p>{labels.rejectedMessage}</p>}
        </>}
      </section>}
    </div>
  </section>
}
