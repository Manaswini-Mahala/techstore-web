import { useId } from 'react'
import { Link } from 'react-router-dom'
import type { CartPresentationSnapshot } from '../../app/runtime/cart-presentation'
import type { ProductSource } from '../../domain/models/product'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { Button } from '../../components/Button/Button'
import { StateIcon } from '../../components/StateIcon/StateIcon'
import styles from './CartLine.module.scss'

type SavedLine = CartPresentationSnapshot['order']['cart']['saved'][number]
export interface SavedForLaterProps {
  readonly items: readonly SavedLine[]
  readonly source: ProductSource
  readonly pending: (item: SavedLine) => boolean
  readonly onRestore: (item: SavedLine) => void
  readonly onRemove: (item: SavedLine) => void
}
export function SavedForLater({ items, source, pending, onRestore, onRemove }: SavedForLaterProps) {
  const id = useId()
  return <section aria-labelledby={id}>
    <h2 id={id}>Saved for later</h2>
    {!items.length ? <p>No items saved for later.</p> : <ul style={{ padding: 0, listStyle: 'none' }}>
      {items.map((item) => <li key={JSON.stringify([item.productId, item.variantId])}>
        <article className={styles.line}>
          <ProductImage className={styles.media} src={item.product?.image} alt={item.product?.name ?? 'Unavailable product'} />
          <div className={styles.details}>
            <h3>{item.product ? <Link to={buildProductUrl(item.productId, source)}>{item.product.name}</Link> : `Unavailable product (${item.productId})`}</h3>
            {item.selectionSummary && <p>{item.selectionSummary}</p>}
            <div className={styles.actions}>
              <Button variant="outline" loading={pending(item)} disabled={!item.canRestore} onClick={() => onRestore(item)}><StateIcon kind="cart" />Move to cart</Button>
              <Button variant="destructive" disabled={!item.canRemove || pending(item)} onClick={() => onRemove(item)}><StateIcon kind="remove" />Remove saved item</Button>
            </div>
          </div>
        </article>
      </li>)}
    </ul>}
  </section>
}
