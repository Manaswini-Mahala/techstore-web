import type { Product } from '../../domain/models/product'
import type { ProductDiscoveryState, ProductFilters, SortOrder } from '../../domain/models/product-discovery'
import { PRODUCT_SORT_OPTIONS } from '../../domain/constants/product-constants.js'
import { selectAvailability } from '../../domain/selectors/product-selectors.js'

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

export function isSortOrder(value: string): value is SortOrder {
  return PRODUCT_SORT_OPTIONS.some(([option]) => option === value)
}

export function appliedFilterChips(filters: ProductFilters) {
  const chips: { key: string; label: string; changes: Partial<ProductFilters> }[] = []
  if (filters.searchQuery) chips.push({ key: 'search', label: `Search: ${filters.searchQuery}`, changes: { searchQuery: '' } })
  for (const [field, label] of [
    ['selectedCategories', 'Category'], ['selectedBrands', 'Brand'], ['selectedAvailability', 'Availability'],
  ] as const) {
    for (const value of filters[field]) {
      const text = field === 'selectedAvailability' ? (value === 'in-stock' ? 'In stock' : 'Out of stock') : value
      chips.push({
        key: `${field}:${value}`, label: `${label}: ${text}`,
        changes: { [field]: filters[field].filter((selected) => selected !== value) },
      })
    }
  }
  for (const field of ['minPrice', 'maxPrice'] as const) {
    if (filters[field] !== null) chips.push({
      key: field, label: `${field === 'minPrice' ? 'Minimum' : 'Maximum'} (USD): ${filters[field]}`,
      changes: { [field]: null },
    })
  }
  return chips
}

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

export function resultCriteria(state: ProductDiscoveryState) {
  const selections = (values: readonly string[]) => [...values].map((value) => value.toLowerCase()).sort()
  return JSON.stringify([
    state.searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean),
    selections(state.selectedCategories), selections(state.selectedBrands),
    selections(state.selectedAvailability), state.minPrice, state.maxPrice, state.sort,
  ])
}
