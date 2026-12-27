import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { Button } from '../../components/Button/Button'
import { StateIcon } from '../../components/StateIcon/StateIcon'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CheckoutProgress } from '../../components/CheckoutProgress/CheckoutProgress'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { ProductIcon } from '../../components/ProductContent/ProductIcon'
import { useToast } from '../../components/Toast/toast-context'
import type { CustomerOrderSnapshot } from '../../domain/models/customer-payment'
import type { Money } from '../../domain/models/currency'
import styles from './OrderConfirmationPage.module.scss'
import { buildSharedSourceUrl } from '../../domain/config/shared-route-source.js'

export function OrderConfirmationPage() {
  const runtime = useRuntime()
  const location = useLocation()
  const navigate = useNavigate()
  const value = useExternalStore(runtime.orderContext)
  const orderId = new URLSearchParams(location.search).get('orderId')
  useEffect(() => {
    runtime.orderContext.setRoute(new URL(location.pathname + location.search, window.location.origin).href)
    if (orderId) void runtime.orderContext.loadCompletedOrder(orderId)
  }, [runtime, location.pathname, location.search, orderId])
  const order = value.completed
  const retry = () => { if (orderId) void runtime.orderContext.loadCompletedOrder(orderId) }
  return <section className={styles.page}>
    <CheckoutProgress currentStep="order-confirmation" completedSteps={order ? ['cart', 'checkout', 'payment', 'order-confirmation'] : []} unavailableSteps={[]} />
    {!order && <h1>Order Confirmation</h1>}
    {value.status === 'loading' && <div role="status" aria-label="Loading confirmed order"><Skeleton shape="line" /></div>}
    {value.error && <div className={order ? styles.notification : styles.card}><p role="alert">{value.error}</p>
      {!order && <Button variant="outline" onClick={retry}>Retry order confirmation</Button>}</div>}
    {order && <OrderConfirmationView key={order.orderId} order={order} formatMoney={runtime.formatMoney}
      shippingLabel={runtime.configuration.checkout.shipping.find((method) => method.id === order.shippingMethodId)?.label ?? order.shippingMethodId}
      onDetails={() => { void navigate(buildSharedSourceUrl(`/account/orders?orderId=${order.orderId}`, runtime.configuration.catalogue.source)) }}
      onContinue={() => { void navigate(runtime.configuration.catalogue.source === 'local' ? '/local/' : '/') }} />}
  </section>
}

export function OrderConfirmationView({ order, formatMoney, shippingLabel, onContinue, onDetails }: {
  readonly order: CustomerOrderSnapshot
  readonly formatMoney: (money: Money) => string
  readonly shippingLabel: string
  readonly onContinue: () => void
  readonly onDetails?: () => void
}) {
  const toast = useToast()
  const [copyStatus, setCopyStatus] = useState('')
  const cod = order.paymentMethod === 'cod'
  const paymentName = { card: 'Card (Test Mode)', upi: 'UPI (Test Mode)', cod: 'Cash on Delivery' }[order.paymentMethod]
  const address = order.fulfillment.deliveryAddress
  const count = order.lines.reduce((total, line) => total + line.quantity, 0)
  async function copyReference() {
    try {
      await navigator.clipboard.writeText(order.orderReference)
      setCopyStatus('Order reference copied.')
      toast?.notify({ message: 'Order reference copied.', tone: 'success' })
    } catch (failure) {
      console.error('ORDER_REFERENCE_COPY_FAILED', failure)
      setCopyStatus('Unable to copy. Select the order reference to copy it manually.')
      toast?.notify({ message: 'Unable to copy the order reference.', tone: 'error' })
    }
  }
  return <>
    <header className={styles.success}>
      <div className={styles.successMark} aria-hidden="true"><StateIcon kind="check" />
        {Array.from({ length: 8 }, (_, index) => <span key={index} className={styles.confetti} />)}
      </div>
      <h1>Order Confirmed!</h1>
      <p role="status">{cod ? 'Order accepted. Payment is due on delivery.'
        : `${order.paymentMethod === 'card' ? 'Card' : 'UPI'} test payment confirmed. No money was transferred.`}</p>
      {cod && <p className={styles.supporting}>Test order only. No real payment or delivery is arranged.</p>}
    </header>
    <article className={`${styles.card} ${styles.referenceCard}`} aria-label="Order confirmation reference">
      <div className={styles.referenceTitle}><span className={styles.packageIcon}><ProductIcon kind="package" /></span>
        <div><h2>Order Confirmation</h2><p>Order reference: <strong>{order.orderReference}</strong></p></div>
        <Button variant="quiet" aria-label="Copy order reference" onClick={() => { void copyReference() }}><ProductIcon kind="copy" /></Button>
      </div>
      <time dateTime={order.completedAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(order.completedAt))}</time>
      <span className={styles.badge}>{cod ? 'Payment due on delivery' : 'Simulation successful'}</span>
      {copyStatus && <p className={styles.copyStatus} role={toast ? undefined : 'status'}>{copyStatus}</p>}
    </article>
    <div className={styles.columns}>
      <section className={styles.card} aria-labelledby="confirmed-order-details"><h2 id="confirmed-order-details"><StateIcon kind="cart" />Order Details</h2>
        <ul className={styles.items}>{order.lines.map((line) => <li key={JSON.stringify([line.productId, line.variantId])}>
          <ProductImage className={styles.thumbnail} src={line.image ?? undefined} alt={`${line.name} product image`} width={76} height={76} />
          <div><h3>{line.name}</h3><p className={styles.supporting}>{line.variantLabel
            ? `${line.variantLabel} / SKU: ${line.sku}` : 'Product details recorded at purchase'}</p></div>
          <p className={styles.unit}>Qty: {line.quantity} × {formatMoney(line.unitPrice)}</p><strong className={styles.lineTotal}>{formatMoney(line.lineTotal)}</strong>
        </li>)}</ul>
        <dl className={styles.totals}>
          <div><dt>Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt><dd>{formatMoney(order.displayedTotals.subtotal)}</dd></div>
          <div><dt>Shipping</dt><dd>{formatMoney(order.displayedTotals.shipping)}</dd></div>
          <div><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>{formatMoney(order.displayedTotals.discount)}</dd></div>
          <div><dt>Tax</dt><dd>{formatMoney(order.displayedTotals.tax)}</dd></div>
          <div className={styles.total}><dt>{cod ? 'Order Total' : 'Simulated Total'}</dt><dd>{formatMoney(order.displayedTotals.total)}</dd></div>
        </dl>
      </section>
      <div className={styles.rightColumn}>
        <section className={styles.card} aria-labelledby="confirmed-delivery"><h2 id="confirmed-delivery"><ProductIcon kind="truck" />Delivery Information</h2>
          <div className={styles.deliverySection}><h3>Ship to</h3><address><strong>{order.fulfillment.recipientName}</strong>
            <span>{address.line1}</span>{address.line2 && <span>{address.line2}</span>}
            <span>{address.city}, {address.region}, {address.postalCode}</span><span>{address.countryCode}</span>
            <span>{order.fulfillment.email}</span><span>{order.fulfillment.mobile}</span></address></div>
          <div className={styles.deliverySection}><h3>Estimated Delivery</h3>
            <p>{shippingLabel}</p><p>Delivery estimate unavailable.</p></div>
          <div className={styles.deliverySection}><h3>Payment Method</h3><p>{paymentName}</p></div>
        </section>
        <section className={styles.card}><h2><ProductIcon kind="package" />What's Next?</h2>
          <p>Your order details are saved. Keep this reference for your records. View order history to track your order and eligible returns.</p>
        </section>
        <div className={styles.actions}><Button variant="outline" disabled={!onDetails} onClick={onDetails}>View Order Details</Button>
          <Button onClick={onContinue}>Continue Shopping <span aria-hidden="true">→</span></Button></div>
      </div>
    </div>
  </>
}
