import { useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Availability } from '../../components/Availability/Availability'
import { ProductIcon } from '../../components/ProductContent/ProductIcon'
import { StateIcon } from '../../components/StateIcon/StateIcon'
import type { ButtonProps } from '../../components/Button/Button'
import { UNKNOWN_STOCK_MESSAGE } from '../../domain/constants/product-constants.js'
import type { ProductDetailVariantState } from '../../domain/models/product-detail'
import type { Product } from '../../domain/models/product'
import { availabilityPresentation, demonstrationDisclosure, hasDemonstration } from './presentation'
import styles from './ProductDetail.module.scss'

export interface ProductActionsProps {
  readonly product: Readonly<Product> | null
  readonly variants: ProductDetailVariantState
  readonly canMutate: boolean
  readonly capacity: number
  readonly inCart: number | null
  readonly wishlisted: boolean
  readonly adding: boolean
  readonly wishing: boolean
  readonly addStatus?: ButtonProps['status']
  readonly wishlistStatus?: ButtonProps['status']
  readonly onAdd: (quantity: number) => void
  readonly onWishlist: () => void
  readonly showDemonstrationNotice?: boolean
}

export function ProductActions({ product, variants, canMutate, capacity, inCart, wishlisted, adding, wishing, addStatus, wishlistStatus, onAdd, onWishlist, showDemonstrationNotice = true }: ProductActionsProps) {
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
      : !variants.canPurchase ? 'Purchasing is unavailable for this option.'
        : capacity === 0 ? 'No more can be added to your cart.'
          : product.stock === undefined ? UNKNOWN_STOCK_MESSAGE : `${capacity} more available to add.`
  const policies = product ? ([
    ['Delivery', product.delivery?.text, 'truck'], ['Warranty', product.warranty, 'shield'], ['Return policy', product.returnPolicy, 'return'],
  ] as const).filter(([, text]) => text?.trim()) : []
  function changeQuantity(next: string) { setQuantity(next); setEdited(true) }
  return <form className={styles.actions} aria-label="Product actions" noValidate onSubmit={(event) => {
    event.preventDefault()
    setEdited(true)
    if (!quantityDisabled && !error) onAdd(value)
  }}>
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
    {product && <Availability className={styles.availabilityIndicator} {...availabilityPresentation(product)} />}
    <p id={helpId} role="status">{capacityMessage}</p>
    <div className={styles.commands}>
    <Button type="submit" status={addStatus} disabled={quantityDisabled || Boolean(error)} loading={adding} loadingLabel="Adding...">Add to cart</Button>
    <Button disabled aria-describedby={`${helpId}-buy`}>Buy Now</Button>
    <Button variant="outline" status={wishlistStatus} disabled={!product || !canMutate || wishing} loading={wishing} loadingLabel="Updating wishlist..."
      aria-pressed={wishlisted} onClick={onWishlist}><StateIcon kind="heart" active={wishlisted} />{wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}</Button>
    </div>
    <p id={`${helpId}-buy`} className={styles.muted}>{canMutate ? 'Buy Now is currently unavailable.' : 'Purchasing and wishlist updates are currently unavailable.'}</p>
    {inCart !== null && <p>In cart: {inCart}</p>}
    <p id={errorId} role="alert">{edited ? error : ''}</p>
    {policies.length > 0 && <><dl className={styles.policies} aria-label="Delivery and policies">
      {policies.map(([label, text, icon]) => <div key={label}><dt><ProductIcon kind={icon} /><span className="ds-visually-hidden">{label}</span></dt><dd>{text}</dd></div>)}
    </dl>{(!product || !hasDemonstration(product) || showDemonstrationNotice) && <p className={styles.disclosure}>{product && hasDemonstration(product) ? demonstrationDisclosure : 'Policy details are unverified. Confirm with the seller.'}</p>}</>}
  </form>
}
