import {
  PRODUCT_PRICE_LOADING_TEXT,
  PRODUCT_PRICE_UNAVAILABLE_TEXT,
} from '../../domain/constants/product-constants.js'
import styles from './ProductPrice.module.css'

export type PricePresentation =
  | {
    readonly status: 'ready'
    readonly text: string
    readonly comparison?: {
      readonly originalText: string
      readonly savingsText?: string
      readonly discountLabel?: string
    }
  }
  | { readonly status: 'loading' | 'unavailable'; readonly message?: string }

export interface ProductPriceProps {
  readonly price: PricePresentation
  readonly size?: 'compact' | 'regular' | 'detail'
}

export function ProductPrice({ price, size = 'regular' }: ProductPriceProps) {
  return (
    <p
      className={styles.price}
      data-size={size}
      data-status={price.status}
      aria-busy={price.status === 'loading' || undefined}
    >
      {price.status === 'ready' ? (
        <>
          <span>
            <span className="ds-visually-hidden">Price: </span>
            {price.text}
          </span>
          {price.comparison && (
            <>
              <del className={styles.original}>
                <span className="ds-visually-hidden">Original price: </span>
                {price.comparison.originalText}
              </del>
              {price.comparison.discountLabel && (
                <span className={styles.discount}>{price.comparison.discountLabel}</span>
              )}
              {size === 'detail' && price.comparison.savingsText && <span>You save {price.comparison.savingsText}</span>}
            </>
          )}
        </>
      ) : (
        price.message ?? (price.status === 'loading'
          ? PRODUCT_PRICE_LOADING_TEXT : PRODUCT_PRICE_UNAVAILABLE_TEXT)
      )}
    </p>
  )
}
