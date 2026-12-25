import { useRuntime } from '../app/runtime/runtime-context'
import { useCommerceInteraction } from './useCommerceInteraction'
import { canPurchaseProduct, selectAddCapacity } from '../domain/selectors/cart-selectors.js'
import { selectCommerceReadiness } from '../domain/selectors/commerce-selectors.js'
import { commerceNotice } from '../domain/config/commerce.js'
import type { Product } from '../domain/models/product'
import type { ProductDiscoveryState } from '../domain/models/product-discovery'
import type { ProductCardActions } from '../components/ProductCard/ProductCard.types'

export function useProductCommerce(snapshot: ProductDiscoveryState, scope?: readonly unknown[]) {
  const runtime = useRuntime()
  const interaction = useCommerceInteraction(scope)
  const commerce = selectCommerceReadiness(snapshot)
  return {
    ...interaction,
    actionsFor(product: Readonly<Product>): ProductCardActions {
      const selected = snapshot.wishlistIds.includes(product.id)
      const eligible = canPurchaseProduct(product)
      const capacity = selectAddCapacity(snapshot, product)
      const addStatus = interaction.status(`add:${product.id}`)
      const wishlistStatus = interaction.status(`wishlist:${product.id}`)
      return {
        add: {
          disabled: !commerce.canMutate || !eligible || capacity <= 0,
          pending: addStatus === 'pending', status: addStatus,
          reason: !eligible ? 'Purchasing is unavailable for this configuration.'
            : capacity <= 0 ? 'No more can be added to your cart.' : undefined,
          onActivate: () => {
            void interaction.run(`add:${product.id}`, () => runtime.commerce.addToCart(product.id, 1),
              commerceNotice('add', product.name).message)
          },
        },
        wishlist: {
          selected, disabled: !commerce.canMutate,
          pending: wishlistStatus === 'pending', status: wishlistStatus,
          onActivate: () => {
            void interaction.run(`wishlist:${product.id}`, () => runtime.commerce.setWishlistSelected(product.id, !selected),
              commerceNotice(selected ? 'wishlist-remove' : 'wishlist-add', product.name).message)
          },
        },
      }
    },
  }
}
