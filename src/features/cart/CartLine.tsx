import { Link } from 'react-router-dom'
import type { CartPresentationSnapshot } from '../../app/runtime/cart-presentation'
import type { ProductSource } from '../../domain/models/product'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { Button } from '../../components/Button/Button'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { ProductPrice } from '../../components/ProductPrice/ProductPrice'
import { StateIcon } from '../../components/StateIcon/StateIcon'
import { QuantityStepper } from '../../components/QuantityStepper/QuantityStepper'
import styles from './CartLine.module.scss'

export type CartLineModel = CartPresentationSnapshot['order']['cart']['lines'][number]
export interface CartLineProps {
  readonly line: CartLineModel
  readonly source: ProductSource
  readonly unitPrice: string | null
  readonly total: string | null
  readonly status?: 'idle' | 'pending' | 'success' | 'error'
  readonly pending?: boolean
  readonly maximumQuantity?: number
  readonly onQuantity: (quantity: number) => void
  readonly onRemove: () => void
  readonly onSave: () => void
  readonly onAcknowledge: () => void
}
export function CartLine({ line, source, unitPrice, total, status, pending, maximumQuantity = line.product?.stock ?? line.quantity, onQuantity, onRemove, onSave, onAcknowledge }: CartLineProps) {
  const name = line.product?.name ?? `Unavailable product (${line.productId})`
  const busy = pending || status === 'pending'
  return <article className={styles.line} aria-label={name}>
    <ProductImage className={styles.media} src={line.product?.image} alt={name} width={160} height={120} />
    <div className={styles.details}>
      <h2>{line.product ? <Link to={buildProductUrl(line.productId, source)}>{name}</Link> : name}</h2>
      {line.selectionSummary && <p>{line.selectionSummary}</p>}
      <ProductPrice price={unitPrice ? { status: 'ready', text: unitPrice } : { status: 'unavailable' }} size="compact" />
      <p>Line total: <strong>{total ?? 'Unavailable'}</strong></p>
      {line.reservedQuantity > 0 && <p>{line.reservedQuantity} reserved. Keep at least {line.minimumQuantity}.</p>}
      <div className={styles.quantity}>
        <span>Quantity</span>
        <QuantityStepper label={`Quantity for ${name}`} value={line.quantity} minimum={line.minimumQuantity}
          maximum={maximumQuantity} disabled={!line.canChangeQuantity} status={busy ? 'pending' : status} onChange={onQuantity} />
      </div>
      {line.issues.length > 0 && <ul className={styles.error}>{line.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
      {line.priceChanged && <div className={styles.notice}>
        <p>The current price has changed. Review it before continuing.</p>
        <Button variant="outline" disabled={busy || !line.canChangeQuantity || line.entryId !== null} onClick={onAcknowledge}>Accept current price</Button>
      </div>}
      <div className={styles.actions}>
        <Button variant="outline" disabled={!line.canSave || busy} onClick={onSave}><StateIcon kind="save" />Save for later</Button>
        <Button variant="destructive" disabled={!line.canRemove || busy} onClick={onRemove}><StateIcon kind="remove" />Remove</Button>
      </div>
    </div>
  </article>
}
