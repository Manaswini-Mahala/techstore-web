import { syntheticProduct } from '../../components/fixtures/products'
import type { CartLineModel } from './CartLine'
import type { OrderSummaryProps } from './OrderSummary'

export const syntheticCartLine: CartLineModel = {
  productId: syntheticProduct.id, product: syntheticProduct, variantId: undefined, quantity: 2,
  referenceUnitPriceMinor: 10000, selectionSummary: '', unitPrice: { currency: 'INR', fractionDigits: 2, minorUnits: 900000 },
  lineTotal: { currency: 'INR', fractionDigits: 2, minorUnits: 1800000 }, currentPriceMinor: 10000, priceChanged: false,
  entryId: null, reservedQuantity: 0, unreservedQuantity: 2, minimumQuantity: 1,
  canChangeQuantity: true, canRemove: true, canSave: true, issues: [],
}
export const syntheticSummaryTotals: NonNullable<OrderSummaryProps['totals']> = {
  subtotal: 'INR 18,000.00', discount: 'INR 0.00', shipping: 'INR 900.00', tax: 'INR 1,440.00', total: 'INR 20,340.00',
}
