import { useId } from 'react'
import { Link } from 'react-router-dom'
import { readProductRoute } from '../../domain/utils/product-navigation.js'
import { Availability } from '../Availability/Availability'
import { Button } from '../Button/Button'
import { ProductImage } from '../ProductImage/ProductImage'
import { ProductPrice } from '../ProductPrice/ProductPrice'
import { Rating } from '../Rating/Rating'
import { StateIcon } from '../StateIcon/StateIcon'
import type { ProductCardProps } from './ProductCard.types'
import styles from './ProductCard.module.scss'

const headings = { 2: 'h2', 3: 'h3', 4: 'h4' } as const

export function ProductCard({
  product,
  destination,
  price,
  presentation = 'full',
  layout = 'grid',
  headingLevel = 3,
  imageLoading = 'lazy',
  availability,
  actions,
}: ProductCardProps) {
  const instanceId = useId()
  const route = readProductRoute(destination.to)
  if (!destination.to.startsWith('/') || route.status !== 'selected' || route.productId !== product.id) {
    throw new TypeError('Product cards require a validated, same-origin destination for this product.')
  }
  const Heading = headings[headingLevel]
  const titleId = `${instanceId}-title`
  const addReasonId = `${instanceId}-add-reason`
  const wishlistReasonId = `${instanceId}-wishlist-reason`
  const compareReasonId = `${instanceId}-compare-reason`
  const metadata = [product.brand, product.category].filter((value) => value?.trim()).join(' / ')
  const { add, compare, wishlist } = actions ?? {}

  return (
    <article
      className={styles.card}
      data-presentation={presentation}
      data-layout={layout}
      aria-labelledby={titleId}
    >
      <ProductImage
        className={styles.media}
        src={product.image}
        alt={product.name}
        loading={imageLoading}
        height={layout === 'list' ? 480 : undefined}
      />
      <div className={styles.body}>
        {presentation === 'full' && metadata && <p className={styles.meta}>{metadata}</p>}
        <Heading id={titleId} className={styles.title}>
          <Link className={styles.link} to={destination.to} reloadDocument={destination.reloadDocument}>{product.name}</Link>
        </Heading>
        {presentation === 'summary' && product.rating !== undefined && <Rating className={styles.rating} value={product.rating} />}
        <ProductPrice className={styles.price} price={price} size={presentation === 'summary' || layout === 'list' ? 'compact' : 'regular'} />
        {presentation === 'full' && (
          <>
            {product.rating !== undefined && <Rating className={styles.rating} value={product.rating} />}
            {product.description?.trim() && <p className={styles.description}>{product.description}</p>}
            {availability && <Availability className={styles.availability} {...availability} />}
          </>
        )}
        {(add || compare) && (
          <div className={styles.actions}>
            {compare && (
              <div className={styles.compareAction}>
                <label className={styles.compare}>
                  <input
                    className="ds-checkbox"
                    type="checkbox"
                    checked={compare.selected}
                    disabled={compare.disabled}
                    aria-label={`Compare ${product.name}`}
                    aria-describedby={compare.reason ? compareReasonId : undefined}
                    onChange={(event) => compare.onChange(event.currentTarget.checked)}
                  />
                  Compare
                </label>
                {compare.reason && <p id={compareReasonId} className={styles.hint}>{compare.reason}</p>}
              </div>
            )}
            {add && (
              <div className={styles.addAction}>
                <Button
                  className={styles.add}
                  onClick={() => add.onActivate()}
                  disabled={add.disabled}
                  loading={add.pending}
                  status={add.status}
                  loadingLabel="Adding..."
                  aria-label={add.pending ? `Adding ${product.name} to cart` : `Add ${product.name} to cart`}
                  aria-describedby={add.reason ? addReasonId : undefined}
                >
                  {add.label ?? 'Add to cart'}
                </Button>
                {add.reason && <p id={addReasonId} className={styles.hint}>{add.reason}</p>}
              </div>
            )}
          </div>
        )}
        {wishlist?.reason && <p id={wishlistReasonId} className={styles.hint}>{wishlist.reason}</p>}
      </div>
      {wishlist && (
        <Button
          variant="quiet"
          iconOnly
          className={styles.wishlist}
          onClick={() => wishlist.onActivate()}
          disabled={wishlist.disabled}
          status={wishlist.status}
          loading={wishlist.pending}
          loadingLabel=""
          aria-label={wishlist.pending ? `Updating wishlist for ${product.name}`
            : `${wishlist.selected ? 'Remove' : 'Add'} ${product.name} ${wishlist.selected ? 'from' : 'to'} wishlist`}
          aria-pressed={wishlist.selected}
          aria-describedby={wishlist.reason ? wishlistReasonId : undefined}
        >
          <StateIcon kind="heart" active={wishlist.selected} />
        </Button>
      )}
    </article>
  )
}
