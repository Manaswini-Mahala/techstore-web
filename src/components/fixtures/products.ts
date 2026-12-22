import type { Product, ProductVariantAxis } from '../../domain/models/product'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import type { PricePresentation } from '../ProductPrice/ProductPrice'

export const syntheticProduct = Object.freeze({
  id: 'preview-laptop',
  name: 'Synthetic everyday laptop',
  brand: 'Preview',
  category: 'Laptops',
  description: 'Synthetic product content for isolated component previews. No customer services are connected.',
  sourceCurrency: 'USD',
  price: 100,
  originalPrice: 125,
  discountPercentage: 20,
  rating: 4.5,
  reviewCount: 12,
  image: '/icons/laptop.svg',
  stock: 5,
  availability: true,
} satisfies Product)

export const syntheticDestination = Object.freeze({
  to: buildProductUrl(syntheticProduct.id, 'local'),
})

export const readyPrice: PricePresentation = Object.freeze({
  status: 'ready',
  text: 'INR 9,000.00',
})

export const discountedPrice: PricePresentation = Object.freeze({
  status: 'ready',
  text: 'INR 9,000.00',
  comparison: Object.freeze({ originalText: 'INR 11,250.00', discountLabel: '20% off' }),
})

export const syntheticSwatches: ProductVariantAxis = Object.freeze({
  id: 'finish',
  label: 'Finish',
  options: [
    { id: 'silver', label: 'Silver', presentation: { kind: 'color', value: '#c0c0c0' } },
    { id: 'purple', label: 'Purple', presentation: { kind: 'color', value: '#8500df' } },
    { id: 'dark', label: 'Dark', presentation: { kind: 'image', src: '/icons/laptop-dark.svg' } },
    { id: 'custom', label: 'Personalized finish with a longer label', presentation: { kind: 'text' } },
  ],
} satisfies ProductVariantAxis)
