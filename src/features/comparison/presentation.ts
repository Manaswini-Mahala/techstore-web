import type { Product, ProductContentProvenance } from '../../domain/models/product'
import { REVIEW_MAX_RATING } from '../../domain/constants/product-constants.js'
import { contentDisclosure } from '../../components/ProductContent/presentation'

const sectionNames = ['Summary', 'Performance', 'Display', 'Other Specifications'] as const
type SpecificationSection = typeof sectionNames[number]

// Normalized catalogues currently supply strings. Keeping scalar presentation
// explicit also preserves zero/false when comparing independently supplied data.
export type ComparisonProduct = Omit<Product, 'specifications'> & {
  readonly specifications?: Readonly<Record<string, string | number | boolean | null | undefined>>
}
export interface SpecificationRow {
  readonly key: string
  readonly label: string
  readonly values: readonly string[]
  readonly disclosures?: readonly (string | null)[]
}
export interface SpecificationGroup {
  readonly name: SpecificationSection
  readonly rows: readonly SpecificationRow[]
}

function specificationSection(key: string): SpecificationSection {
  const normalized = key.trim().toLowerCase()
  if (['spec score', 'release date'].includes(normalized)) return 'Summary'
  if (['processor', 'cpu', 'ram', 'memory', 'storage'].includes(normalized)) return 'Performance'
  if (['display', 'screen', 'resolution'].includes(normalized)) return 'Display'
  return 'Other Specifications'
}

function scalarText(value: string | number | boolean | null | undefined): string | null {
  if (typeof value === 'string') return value.trim() ? value : null
  if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) return String(value)
  return null
}

export function comparisonSpecificationGroups(products: readonly ComparisonProduct[]): readonly SpecificationGroup[] {
  const rows: {
    key: string; label: string; section: SpecificationSection; values: readonly (string | null)[]
    origins?: readonly (ProductContentProvenance | undefined)[]
  }[] = [
    { key: 'rating', label: 'Rating', section: 'Summary', values: products.map((product) =>
      Number.isFinite(product.rating) ? `${product.rating} out of ${REVIEW_MAX_RATING}` : null) },
    { key: 'availability', label: 'Availability', section: 'Summary', values: products.map((product) =>
      typeof product.availability === 'boolean' ? (product.availability ? 'In stock' : 'Out of stock') : null) },
    { key: 'description', label: 'Description', section: 'Summary', values: products.map((product) => scalarText(product.description)),
      origins: products.map((product) => product.pdpContentOrigins?.description) },
  ]
  const keys = new Set(products.flatMap((product) => Object.keys(product.specifications ?? {})))
  for (const key of keys) {
    if (!key.trim()) continue
    rows.push({
      key: `spec:${key}`, label: key, section: specificationSection(key),
      values: products.map((product) => scalarText(product.specifications && Object.hasOwn(product.specifications, key)
        ? product.specifications[key] : null)),
      origins: products.map((product) => product.pdpContentOrigins?.specifications?.[key]),
    })
  }
  return sectionNames.flatMap((name) => {
    const sectionRows = rows.filter((row) => row.section === name && row.values.some((value) => value !== null))
      .map(({ key, label, values, origins }) => {
        const disclosures = values.map((value, index) => value === null ? null : contentDisclosure(origins?.[index]))
        return { key, label, values: values.map((value) => value ?? 'Not available'),
          ...(disclosures.some(Boolean) ? { disclosures } : {}) }
      })
    return sectionRows.length ? [{ name, rows: sectionRows }] : []
  })
}
