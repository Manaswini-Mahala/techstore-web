import { useRef, useState, type ReactNode } from 'react'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { deliveryStatuses, isDeliveryStatus, orderLabels as labels, validateOrderQuery } from '../../domain/config/orders.js'
import type { OrderQuery, OrderView } from '../../domain/models/order-history'
import type { Money } from '../../domain/models/currency'
import styles from './Orders.module.scss'

export function OrderHistoryView({ value, formatMoney, onQuery, onSelect, onRetry, children }: {
  readonly value: OrderView
  readonly formatMoney: (money: Money) => string
  readonly onQuery: (patch: Partial<OrderQuery>) => void
  readonly onSelect: (id: string) => void
  readonly onRetry: () => void
  readonly children?: ReactNode
}) {
  const [dates, setDates] = useState({ from: value.query.from, to: value.query.to })
  const ref = useRef<HTMLFormElement>(null)
  let dateError = ''
  try { validateOrderQuery({ ...value.query, ...dates }) } catch { dateError = labels.invalidDates }
  const validation = useFieldValidation(dateError ? { to: dateError } : {}, ref)
  const list = value.list
  const pages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1
  return <section className={styles.page}>
    <header className={styles.header}><h1>Order History</h1></header><p>View and manage your orders.</p>
    <div className={styles.layout} data-selected={!!value.selectedId}>
      <div className={styles.history}>
        <form ref={ref} className={styles.controls} noValidate onSubmit={(event) => {
          event.preventDefault(); if (validation.submit()) onQuery(dates)
        }}>
          <label>Search by order reference or product name<input type="search" maxLength={100} value={value.query.search}
            onChange={(event) => onQuery({ search: event.target.value })} /></label>
          <label>Delivery status<select value={value.query.status} onChange={(event) => {
            const status = event.target.value
            if (status === 'all' || isDeliveryStatus(status)) onQuery({ status })
          }}><option value="all">All Orders</option>{deliveryStatuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
          {(['from', 'to'] as const).map((field) => <label key={field}>{field === 'from' ? 'From date' : 'To date'}<input type="date"
            value={dates[field]} onBlur={() => validation.onBlur(field)} aria-invalid={!!validation.errors[field] || undefined}
            aria-describedby={validation.errors[field] ? 'order-date-error' : 'order-date-timezone'}
            onChange={(event) => {
              const next = { ...dates, [field]: event.target.value }; setDates(next)
              try { validateOrderQuery({ ...value.query, ...next }); onQuery(next) } catch { /* The touched validation reports invalid ranges. */ }
            }} /></label>)}
          <label>Sort by<select value={value.query.sort} onChange={(event) => {
            const sort = event.target.value
            if (sort === 'recent' || sort === 'oldest') onQuery({ sort })
          }}><option value="recent">Most Recent</option><option value="oldest">Oldest First</option></select></label>
          <Button type="submit" variant="outline">Apply dates</Button>
          <p id="order-date-timezone">Dates use UTC calendar days.</p>
          {validation.errors.to && <p id="order-date-error" className={styles.error}>{validation.errors.to}</p>}
        </form>
        {value.status === 'loading' && <div role="status" aria-label="Loading orders" className={styles.skeleton}><Skeleton shape="line" /><Skeleton shape="line" /></div>}
        {value.status === 'error' && <><p role="alert">Orders could not be loaded.</p><Button variant="outline" onClick={onRetry}>Retry</Button></>}
        {list && <p role="status">{list.total} Orders Found</p>}
        {list && !list.orders.length && <p>{value.query.search || value.query.status !== 'all' || value.query.from || value.query.to
          ? labels.noResults : labels.empty}</p>}
        <ul className={styles.list}>{list?.orders.map((order) => <li key={order.orderId} className={styles.order} data-selected={value.selectedId === order.orderId}>
          <div className={styles.thumbnails}>{order.thumbnails.map((item, index) => <ProductImage key={index} className={styles.thumbnail}
            src={item.image ?? undefined} alt={item.name} width={48} height={48} />)}</div>
          <div><strong>{order.orderReference}</strong><p><time dateTime={order.completedAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(order.completedAt))}</time></p>
            <p>{order.itemCount} items | {formatMoney(order.total)}</p>{order.lineCount > order.thumbnails.length && <p>+{order.lineCount - order.thumbnails.length} more products</p>}</div>
          <div className={styles.badges}><span className={styles.badge}>{order.paymentStatus === 'due_on_delivery' ? labels.due : labels.paid}</span>
            <span className={styles.badge}>{labels[order.deliveryStatus]}</span></div>
          <Button variant="outline" onClick={() => onSelect(order.orderId)} aria-label={`View Order Details ${order.orderReference}`}>View Order Details</Button>
        </li>)}</ul>
        {list && pages > 1 && <nav className={styles.pagination} aria-label="Order pagination">
          <Button variant="outline" disabled={list.page <= 1} onClick={() => onQuery({ page: list.page - 1 })}>Previous</Button>
          <span>Page {list.page} of {pages}</span><Button variant="outline" disabled={list.page >= pages}
            onClick={() => onQuery({ page: list.page + 1 })}>Next</Button></nav>}
      </div>{children}
    </div>
  </section>
}
