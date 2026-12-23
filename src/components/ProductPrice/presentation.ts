import type { Product } from '../../domain/models/product'
import type { ProductPricingSnapshot } from '../../domain/models/product-discovery'
import type { CurrencyServiceContract } from '../../domain/models/services'
import type { PricePresentation } from './ProductPrice'
import { cartPriceKey, selectCartUnitPrice } from '../../domain/selectors/cart-selectors.js'

export function prepareProductPrice(
  product: Readonly<Product>, snapshot: ProductPricingSnapshot, formatMoney: CurrencyServiceContract['formatMoney'], variantId?: string,
): PricePresentation {
  if (!Number.isFinite(product.price) || snapshot.status === 'error') return { status: 'unavailable' }
  if (snapshot.status !== 'ready') return { status: 'loading' }
  const amount = selectCartUnitPrice(snapshot, product.id, variantId)
  if (!amount) return { status: 'unavailable' }
  const comparisons = variantId === undefined ? snapshot.comparisons : snapshot.configurationComparisons
  const key = cartPriceKey(product.id, variantId)
  const comparison = comparisons && Object.hasOwn(comparisons, key) ? comparisons[key] : undefined
  return {
    status: 'ready', text: formatMoney(amount),
    ...(comparison ? {
      comparison: {
        originalText: formatMoney(comparison.original),
        savingsText: formatMoney(comparison.savings),
        ...(comparison.percentage > 0 ? {
          discountLabel: `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(comparison.percentage)}% off`,
        } : {}),
      },
    } : {}),
  }
}
