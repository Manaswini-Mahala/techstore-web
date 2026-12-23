import type { Product } from '../../domain/models/product'
import type { ProductPricingSnapshot } from '../../domain/models/product-discovery'
import type { CurrencyServiceContract } from '../../domain/models/services'
import type { PricePresentation } from './ProductPrice'
import { selectCartUnitPrice } from '../../domain/selectors/cart-selectors.js'

export function prepareProductPrice(
  product: Readonly<Product>, snapshot: ProductPricingSnapshot, formatMoney: CurrencyServiceContract['formatMoney'],
): PricePresentation {
  if (!Number.isFinite(product.price) || snapshot.status === 'error') return { status: 'unavailable' }
  if (snapshot.status !== 'ready') return { status: 'loading' }
  const amount = selectCartUnitPrice(snapshot, product.id, undefined)
  if (!amount) return { status: 'unavailable' }
  const comparison = Object.hasOwn(snapshot.comparisons, product.id) ? snapshot.comparisons[product.id] : undefined
  return {
    status: 'ready', text: formatMoney(amount),
    ...(comparison ? {
      comparison: {
        originalText: formatMoney(comparison.original),
        ...(comparison.percentage > 0 ? {
          discountLabel: `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(comparison.percentage)}% off`,
        } : {}),
      },
    } : {}),
  }
}
