import { syntheticProduct } from '../../components/fixtures/products'
import { normalizeLocalCatalogue } from '../../domain/services/product-normalizer.js'
import type { ProductDetailVariantState } from '../../domain/models/product-detail'
import {
  resolveDefaultVariantSelections, resolveSelectedSku, selectCompatibleVariantOptions,
  variantSelectionSummary,
} from '../../domain/selectors/product-variant-selectors.js'
import type { Product } from '../../domain/models/product'
import createReviewStorage from '../../domain/services/product-review-storage.js'

export const syntheticContentProduct: Product = {
  ...syntheticProduct,
  specifications: { processor: 'Synthetic processor', memory: '16 GB', ports: '0' },
  qAndA: [{ question: 'Can I connect a monitor?', answer: 'The synthetic configuration includes a display output.', demonstration: true }],
  support: { text: 'Synthetic setup assistance for this device.' },
  reviews: [{ author: 'Synthetic reviewer', rating: 4, comment: 'Supplied synthetic review.' }],
  pdpContentOrigins: {
    support: { text: { kind: 'demonstration', source: 'Synthetic content fixture' } },
    qAndA: { kind: 'demonstration', source: 'Synthetic content fixture' },
  },
}
export const syntheticRelatedProducts: readonly Product[] = Array.from({ length: 6 }, (_, index) => ({
  ...syntheticProduct, id: `related-${index + 1}`, name: `Synthetic related laptop ${index + 1}`,
}))
export function createSyntheticReviewStorage() {
  const values = new Map<string, string>()
  return createReviewStorage(() => ({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }))
}

export const syntheticDetailProducts = normalizeLocalCatalogue([{
  ...syntheticProduct,
  images: ['/icons/laptop.svg', '/icons/cart.svg'],
  subtitle: '8 GB RAM', highlights: ['Synthetic supplied feature'],
  specifications: { ram: '8GB', ports: '0' }, specificationHighlightKeys: ['ram', 'ports'],
  delivery: { text: 'Synthetic delivery information' }, warranty: 'Synthetic warranty', returnPolicy: 'Synthetic return policy',
  variantGroups: [{
    id: 'ram', label: 'RAM', defaultVariantId: 'ram-8', provenance: 'demonstration',
    options: [
      { id: 'ram-8', label: '8 GB', sku: 'SYNTH-8', attributes: { ram: '8 GB' }, overrides: { price: 100 } },
      { id: 'ram-16', label: '16 GB', sku: 'SYNTH-16', attributes: { ram: '16 GB' },
        overrides: { price: 150, originalPrice: 200, discountPercentage: 25, subtitle: '16 GB RAM', stock: 2, description: 'Synthetic 16 GB description', specifications: { ram: '16GB' } } },
    ],
  }],
}])

export function syntheticVariantState(product = syntheticDetailProducts[0]!): ProductDetailVariantState {
  const selections = resolveDefaultVariantSelections(product)
  return {
    catalogueProduct: product, variantGroups: product.variants?.groups ?? [],
    variantSelections: selections, variantOptions: selectCompatibleVariantOptions(product, selections),
    variantStatus: product.variants ? 'resolved' : 'none', selectedSkuId: resolveSelectedSku(product, selections)?.id ?? null,
    selectionSummary: variantSelectionSummary(product, selections), defaultVariantSelected: true, canPurchase: true,
  }
}
