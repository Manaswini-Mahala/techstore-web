import { ProductCard } from '../../components/ProductCard/ProductCard'
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton'
import { Button } from '../../components/Button/Button'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { selectAddCapacity, canPurchaseProduct } from '../../domain/selectors/cart-selectors.js'
import { selectCommerceReadiness } from '../../domain/selectors/commerce-selectors.js'
import type { Product, ProductSource } from '../../domain/models/product'
import type { ProductDiscoveryState, ProductPricingSnapshot } from '../../domain/models/product-discovery'
import type { CurrencyServiceContract } from '../../domain/models/services'
import { prepareProductPrice } from '../../components/ProductPrice/presentation'
import styles from './Discovery.module.scss'

interface ProductResultsProps {
  readonly products: readonly Product[]
  readonly snapshot: ProductDiscoveryState
  readonly prices: ProductPricingSnapshot
  readonly formatMoney: CurrencyServiceContract['formatMoney']
  readonly source: ProductSource
  readonly layout: 'grid' | 'list'
  readonly loadingCount: number
  readonly onRetry: () => void
  readonly onCompare: (id: string, selected: boolean) => void
  readonly onAdd: (product: Readonly<Product>) => void
  readonly onWishlist: (id: string, selected: boolean) => void
}

export function ProductResults({ products, snapshot, prices, formatMoney, source, layout, loadingCount, onRetry, onCompare, onAdd, onWishlist }: ProductResultsProps) {
  if (snapshot.status === 'error') return (
    <div><p role="alert">Products could not be loaded. Please try again.</p><Button variant="outline" onClick={onRetry}>Retry products</Button></div>
  )
  if (snapshot.status !== 'ready') return <>
    <p role="status" className="ds-visually-hidden">Loading products...</p>
    <ul className={styles.products} data-layout={layout} aria-hidden="true">
      {Array.from({ length: loadingCount }, (_, index) => <li key={index}><ProductCardSkeleton layout={layout} /></li>)}
    </ul>
  </>
  if (!snapshot.products.length) return <p role="status">No products are available yet.</p>
  if (!products.length) return <p role="status">No products match your filters.</p>
  const commerce = selectCommerceReadiness(snapshot)
  return (
    <ul className={styles.products} data-layout={layout} aria-label="Products">
      {products.map((product, index) => {
        const selected = snapshot.comparisonIds.includes(product.id)
        const wishlisted = snapshot.wishlistIds.includes(product.id)
        const canAdd = commerce.canMutate && canPurchaseProduct(product) && selectAddCapacity(snapshot, product) > 0
        return (
          <li key={product.id}>
            <ProductCard product={product} destination={{ to: buildProductUrl(product.id, source) }}
              price={prepareProductPrice(product, prices, formatMoney)} layout={layout} headingLevel={2}
              imageLoading={index < 2 ? 'eager' : 'lazy'}
              availability={{ status: product.availability === false || product.stock === 0 ? 'unavailable'
                : product.availability === true || product.stock !== undefined ? 'available' : 'unknown' }}
              actions={{
                compare: {
                  selected, disabled: !selected && snapshot.comparisonIds.length >= snapshot.comparisonLimit,
                  onChange: (value) => onCompare(product.id, value),
                },
                add: { disabled: !canAdd, onActivate: () => onAdd(product) },
                wishlist: { selected: wishlisted, disabled: !commerce.canMutate, onActivate: () => onWishlist(product.id, !wishlisted) },
              }} />
          </li>
        )
      })}
    </ul>
  )
}
