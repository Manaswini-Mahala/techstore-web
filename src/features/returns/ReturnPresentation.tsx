import { ProductImage } from '../../components/ProductImage/ProductImage'
import { returnLabels } from '../../domain/config/returns.js'
import type { EligibleReturnProduct, RefundBreakdown, ReturnStatus } from '../../domain/models/returns'
import type { Money } from '../../domain/models/currency'
import styles from './Returns.module.scss'

export function ReturnBadge({ status }: { readonly status: ReturnStatus }) {
  return <span className={styles.badge}>{returnLabels[status]}</span>
}
export function HistoricalProduct({ product, quantity }: { readonly product?: EligibleReturnProduct | null; readonly quantity: number }) {
  return <div className={styles.product}><ProductImage className={styles.thumbnail} src={product?.image ?? undefined}
    alt={product?.name ?? 'Historical product image unavailable'} width={64} height={64} />
    <div><strong>{product?.name ?? 'Historical product information unavailable'}</strong><p>Quantity: {quantity}</p></div></div>
}
export function RefundSummary({ refund, formatMoney, heading = 'Estimated refund' }: {
  readonly refund: RefundBreakdown
  readonly formatMoney: (money: Money) => string
  readonly heading?: string
}) {
  const money = (minorUnits: number) => formatMoney({ currency: refund.currency, fractionDigits: refund.fractionDigits, minorUnits })
  return <section className={styles.refund}><h3>{heading}</h3>
    <dl>{(['subtotalMinor', 'discountMinor', 'taxMinor', 'shippingMinor', 'totalMinor'] as const).map((key) =>
      <div key={key} data-total={key === 'totalMinor'}><dt>{{ subtotalMinor: 'Subtotal', discountMinor: 'Discount', taxMinor: 'Tax',
        shippingMinor: 'Shipping (excluded)', totalMinor: 'Refundable total' }[key]}</dt><dd>{money(refund[key])}</dd></div>)}</dl>
    {refund.paymentCollection === 'not_evidenced' && <p>{returnLabels.uncollected}</p>}<p>{returnLabels.simulation}</p>
  </section>
}
