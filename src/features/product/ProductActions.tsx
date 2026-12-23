import { useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { SwatchGroup } from '../../components/SwatchGroup/SwatchGroup'
import { UNKNOWN_STOCK_MESSAGE } from '../../domain/constants/product-constants.js'
import type { ProductDetailVariantState } from '../../domain/models/product-detail'
import type { Product } from '../../domain/models/product'
import { demonstrationDisclosure, hasDemonstration } from './presentation'
import styles from './ProductDetail.module.css'

export interface ProductActionsProps {
  readonly product: Readonly<Product> | null
  readonly variants: ProductDetailVariantState
  readonly canMutate: boolean
  readonly capacity: number
  readonly inCart: number | null
  readonly wishlisted: boolean
  readonly adding: boolean
  readonly wishing: boolean
  readonly onVariant: (groupId: string, optionId: string) => void
  readonly onAdd: (quantity: number) => void
  readonly onWishlist: () => void
}

export function ProductActions({ product, variants, canMutate, capacity, inCart, wishlisted, adding, wishing, onVariant, onAdd, onWishlist }: ProductActionsProps) {
  const [quantity, setQuantity] = useState('1')
  const [edited, setEdited] = useState(false)
  const errorId = useId()
  const helpId = useId()
  const quantityInput = useRef<HTMLInputElement>(null)
  const value = Number(quantity)
  const error = !Number.isSafeInteger(value) || value <= 0 ? 'Enter a positive whole-number quantity.'
    : value > capacity ? `You can add ${capacity} more to your cart.` : ''
  const quantityDisabled = !product || !variants.canPurchase || !canMutate || adding || capacity === 0
  const capacityMessage = !product ? 'Choose an available configuration.'
    : product.availability === false || product.stock === 0 ? 'Out of stock.'
      : !variants.canPurchase ? 'Purchasing SKU configurations is not available yet.'
        : capacity === 0 ? 'No more can be added to your cart.'
          : product.stock === undefined ? UNKNOWN_STOCK_MESSAGE : `${capacity} more available to add.`
  const policies = product ? [
    ['Delivery', product.delivery?.text], ['Warranty', product.warranty], ['Return policy', product.returnPolicy],
  ].filter(([, text]) => text?.trim()) : []
  function changeQuantity(next: string) { setQuantity(next); setEdited(true) }
  return <form className={styles.actions} aria-label="Product actions" noValidate onSubmit={(event) => {
    event.preventDefault()
    setEdited(true)
    if (!quantityDisabled && !error) onAdd(value)
  }}>
    {variants.variantGroups.length > 0 && <div className={styles.variants}>
      {variants.catalogueProduct.variants?.legacy === false && <p>Choose any option to change configuration. Conflicting choices are cleared; unavailable options remain selectable.</p>}
      {variants.variantGroups.map((group) => <SwatchGroup key={group.id} group={group}
        selectedOptionId={variants.variantSelections[group.id] ?? null} onSelect={onVariant}
        optionStates={variants.catalogueProduct.variants?.legacy === false ? Object.fromEntries(
          (variants.variantOptions[group.id] ?? []).map((option) => [option.id, { unavailable: !option.compatible || !option.available }]),
        ) : undefined} />)}
      {variants.selectionSummary && <p role="status">Selected {variants.selectionSummary}</p>}
      {variants.variantStatus === 'sold-out' && <p role="status">This variant is sold out.</p>}
    </div>}
    <fieldset className={styles.quantity} disabled={quantityDisabled}>
      <legend>Quantity</legend>
      <Button variant="outline" aria-label="Decrease quantity" disabled={!Number.isSafeInteger(value) || value <= 1}
        onClick={(event) => {
          changeQuantity(String(value - 1))
          if (event.detail === 0 && value === 2) quantityInput.current?.focus()
        }}>-</Button>
      <input ref={quantityInput} className="ds-control" aria-label="Quantity" type="number" min="1" step="1" required
        max={product?.stock === undefined ? undefined : Math.max(1, capacity)}
        value={quantity} aria-invalid={edited && Boolean(error)} aria-describedby={`${helpId} ${errorId}`}
        onChange={(event) => changeQuantity(event.currentTarget.value)} />
      <Button variant="outline" aria-label="Increase quantity" disabled={Boolean(error) || value >= capacity}
        onClick={(event) => {
          changeQuantity(String(value + 1))
          if (event.detail === 0 && value + 1 >= capacity) quantityInput.current?.focus()
        }}>+</Button>
    </fieldset>
    <p id={helpId} role="status">{capacityMessage}</p>
    {inCart !== null && <p>In cart: {inCart}</p>}
    {!canMutate && <p>Customer operations are disabled or unavailable. No purchase will be submitted.</p>}
    <Button type="submit" disabled={quantityDisabled || Boolean(error)} loading={adding} loadingLabel="Adding...">Add to cart</Button>
    <Button disabled aria-describedby={`${helpId}-buy`}>Buy Now</Button>
    <p id={`${helpId}-buy`} className={styles.muted}>Buy Now is deferred until the purchase workflow is approved.</p>
    <Button variant="outline" disabled={!product || !canMutate || wishing} loading={wishing} loadingLabel="Updating wishlist..."
      aria-pressed={wishlisted} onClick={onWishlist}>{wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}</Button>
    <p id={errorId} role="alert">{edited ? error : ''}</p>
    {policies.length > 0 && <><dl className={styles.policies} aria-label="Supplied delivery and policies">
      {policies.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
    </dl><p className={styles.disclosure}>{product && hasDemonstration(product) ? demonstrationDisclosure : 'Supplied policy information; not a verified store promise.'}</p></>}
  </form>
}
