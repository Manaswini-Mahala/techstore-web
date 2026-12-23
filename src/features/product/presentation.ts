import type { Product, ProductContentProvenance } from '../../domain/models/product'
import type { ProductDetailSnapshot } from '../../domain/models/product-detail'
import type { AvailabilityProps } from '../../components/Availability/Availability'

export const demonstrationDisclosure = 'Demonstration configurations and supplementary details are not manufacturer-verified. Confirm specifications and policies with the seller.'
export function contentDisclosure(origin?: ProductContentProvenance) {
  return origin?.kind === 'demonstration' ? 'Sample content, not manufacturer-verified. Confirm details with the seller.' : null
}
export function productSpecificationLabel(key: string) {
  return key.replace(/_+/g, ' ').replace(/\b[a-z]+\b/gi, (word) =>
    ['ram', 'sku', 'cpu', 'gpu', 'ssd', 'hdd', 'usb'].includes(word.toLowerCase())
      ? word.toUpperCase() : word[0]!.toUpperCase() + word.slice(1))
}
export function hasDemonstration(product: Readonly<Product>) {
  return product.pdpContentProvenance?.kind === 'demonstration'
    || (product.variants?.groups ?? product.variantGroups)?.some((group) => group.provenance === 'demonstration') === true
}
export function availabilityPresentation(product: Readonly<Product>): AvailabilityProps {
  if (product.availability === false || product.stock === 0) return { status: 'unavailable' }
  if (product.stock !== undefined || product.availability === true) return {
    status: 'available', label: product.stock === undefined ? 'In stock' : `In stock (${product.stock} available)`,
  }
  return { status: 'unknown' }
}
export function productDetailMessage(snapshot: ProductDetailSnapshot): string {
  if (snapshot.status === 'configuration-required') return !snapshot.variantGroups.length
    ? 'This configuration is no longer available. Reload the product page to review current options.'
    : snapshot.variantStatus === 'nonexistent' ? 'This configuration is not offered. Choose different options.'
      : 'Choose an option for each group to see this configuration.'
  const messages = {
    loading: 'Loading product...', 'missing-id': 'No product selected.',
    'invalid-id': 'This product link is invalid.', 'not-found': 'Product not found.',
    'loading-error': 'Product could not be loaded.',
    'invalid-configuration': 'The requested product configuration is not available.', ready: '',
  }
  return messages[snapshot.status]
}
export function specificationHighlights(product: Readonly<Product>) {
  const entries = product.specificationHighlights ?? (product.specificationHighlightKeys ?? [])
    .map((key) => ({ key, label: productSpecificationLabel(key), value: product.specifications?.[key] }))
  return entries.filter((entry) => entry.value?.trim() && entry.label.trim()).slice(0, 4)
}
