import { Button } from '../../components/Button/Button'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { orderLabels as labels } from '../../domain/config/orders.js'
import type { HistoricalOrder } from '../../domain/models/order-history'
import type { Money } from '../../domain/models/currency'
import styles from './Orders.module.scss'

export function OrderDetailsView({ detail, formatMoney, onBack, onReturn, onReturnDetails }: {
  readonly detail: HistoricalOrder
  readonly formatMoney: (money: Money) => string
  readonly onBack: () => void
  readonly onReturn: () => void
  readonly onReturnDetails: (id: string) => void
}) {
  const { order, delivery, returns } = detail
  const address = order.fulfillment.deliveryAddress
  const milestones = ['confirmed', 'processing', 'out_for_delivery', 'delivered'] as const
  const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return <section className={styles.details} aria-label="Order Details">
    <div className={styles.header}><Button variant="outline" onClick={onBack}>Back to Orders</Button><h2>Order Details</h2></div>
    <h3>{order.orderReference}</h3><time dateTime={order.completedAt}>{dates.format(new Date(order.completedAt))}</time>
    <h3>Order Tracking</h3><ol className={styles.timeline}>{milestones.map((status) => {
      const event = delivery.events.find((item) => item.status === status)
      return <li key={status} data-reached={!!event} aria-current={delivery.status === status ? 'step' : undefined}>
        <span className={styles.marker} aria-hidden="true">{event ? '✓' : '○'}</span><strong>{labels[status]}</strong>
        {event && <time dateTime={new Date(event.recordedAt).toISOString()}>{dates.format(event.recordedAt)}</time>}
      </li>
    })}</ol>
    {['cancelled', 'returned'].includes(delivery.status) && <p role="status">{labels[delivery.status]}</p>}
    <h3>Order Items</h3><ul className={styles.items}>{order.lines.map((line, index) => <li key={index}>
      <ProductImage className={styles.thumbnail} src={line.image ?? undefined} alt={line.name} width={64} height={64} />
      <div><h4>{line.name}</h4>{line.variantLabel && <p>{line.variantLabel}</p>}<p>{formatMoney(line.unitPrice)} each</p></div>
      <span>Qty: {line.quantity}</span><strong>{formatMoney(line.lineTotal)}</strong>
    </li>)}</ul>
    <div className={styles.information}>
      <section><h3>Delivery Information</h3><address><strong>{order.fulfillment.recipientName}</strong>
        <span>{address.line1}</span>{address.line2 && <span>{address.line2}</span>}
        <span>{address.city}, {address.region}</span><span>{address.postalCode}, {address.countryCode}</span>
        <span>{order.fulfillment.email}</span><span>{order.fulfillment.mobile}</span></address></section>
      <section><h3>Payment Information</h3><p>{labels[order.paymentMethod]}</p>
        <span className={styles.badge}>{order.paymentStatus === 'due_on_delivery' ? labels.due : labels.paid}</span>
        <p>Shipping method: {order.shippingMethodId}</p><p>No real payment or delivery is arranged.</p></section>
    </div>
    <dl className={styles.totals}>{(['subtotal', 'shipping', 'discount', 'tax', 'total'] as const).map((key) =>
      <div key={key} data-total={key === 'total'}><dt>{key === 'total' ? 'Order Total' : key[0].toUpperCase() + key.slice(1)}
        {key === 'discount' && order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>{formatMoney(order.displayedTotals[key])}</dd></div>)}</dl>
    {returns && <section><h3>Returns & Refunds</h3>
      <p>Completed coverage: {returns.coverage}. Pending items: {returns.pendingQuantity}.</p>
      {returns.eligibility.eligible ? <Button variant="outline" onClick={onReturn}>Request Return</Button>
        : <p>{returns.eligibility.reason ?? 'This order is not eligible for a return.'}</p>}
      {returns.requests.map((request) => <p key={request.returnId}>{request.returnReference} — {request.status}
        <Button variant="quiet" onClick={() => onReturnDetails(request.returnId)}>View Return Details</Button></p>)}
    </section>}
  </section>
}
