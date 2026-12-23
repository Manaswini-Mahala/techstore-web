import type { ProductContentProvenance } from '../../domain/models/product'

export function contentDisclosure(origin?: ProductContentProvenance) {
  return origin?.kind === 'demonstration' ? 'Sample content, not manufacturer-verified. Confirm details with the seller.' : null
}
