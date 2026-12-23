import { syntheticProduct } from '../../components/fixtures/products'
import { normalizeLocalCatalogue } from '../../domain/services/product-normalizer.js'
import type { ProductDetailVariantState } from '../../domain/models/product-detail'
import {
  resolveDefaultVariantSelections, resolveSelectedSku, selectCompatibleVariantOptions,
  variantSelectionSummary,
} from '../../domain/selectors/product-variant-selectors.js'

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
