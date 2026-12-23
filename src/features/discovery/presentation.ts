import type { Product } from '../../domain/models/product'
import type { ProductDiscoveryState } from '../../domain/models/product-discovery'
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
