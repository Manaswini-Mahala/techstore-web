import type { Product } from '../../domain/models/product'
import type { ProductDiscoveryState, ProductPricingSnapshot } from '../../domain/models/product-discovery'
import type { CurrencyServiceContract } from '../../domain/models/services'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import { selectAvailability } from '../../domain/selectors/product-selectors.js'
import { selectCartUnitPrice } from '../../domain/selectors/cart-selectors.js'

export const discoveryPresentation = Object.freeze({
  desktopPageSize: 6,
  mobileBatchSize: 8,
  visibleFacetOptions: 3,
})

export interface FacetOption {
  readonly value: string
  readonly label: string
  readonly count: number
}

export type ChoiceField = 'selectedCategories' | 'selectedBrands' | 'selectedAvailability'

// Facets describe the complete catalogue, never the currently filtered results.
export function catalogueFacets(products: readonly Product[]) {
  function choices(key: 'category' | 'brand'): readonly FacetOption[] {
    const values = new Map<string, FacetOption>()
    for (const product of products) {
      const label = product[key]?.trim()
      if (!label) continue
      const normalized = label.toLowerCase()
      const previous = values.get(normalized)
      values.set(normalized, { value: previous?.value ?? label, label: previous?.label ?? label, count: (previous?.count ?? 0) + 1 })
    }
    return [...values.values()].sort((first, second) => first.label.localeCompare(second.label))
  }
  const availability = products.map(selectAvailability)
  return {
    selectedCategories: choices('category'),
    selectedBrands: choices('brand'),
    selectedAvailability: [
      { value: 'in-stock', label: 'In stock', count: availability.filter((value) => value === 'in-stock').length },
      { value: 'out-of-stock', label: 'Out of stock', count: availability.filter((value) => value === 'out-of-stock').length },
    ],
  }
}

export function facetInitial(value: string) {
  const initial = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').charAt(0).toUpperCase()
  return /^[A-Z]$/.test(initial) ? initial : '#'
}

export function matchingFacetOptions(options: readonly FacetOption[], query: string) {
  const prefix = query.trim().toLocaleLowerCase('en')
  return options.filter(({ label }) => label.trim().toLocaleLowerCase('en').startsWith(prefix))
}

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

export function resultCriteria(state: ProductDiscoveryState) {
  const selections = (values: readonly string[]) => [...values].map((value) => value.toLowerCase()).sort()
  return JSON.stringify([
    state.searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean),
    selections(state.selectedCategories), selections(state.selectedBrands),
    selections(state.selectedAvailability), state.minPrice, state.maxPrice, state.sort,
  ])
}
