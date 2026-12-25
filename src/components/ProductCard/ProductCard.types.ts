import type { Product } from '../../domain/models/product'
import type { AvailabilityProps } from '../Availability/Availability'
import type { PricePresentation } from '../ProductPrice/ProductPrice'

export interface ProductCardAction {
  readonly onActivate: () => void
  readonly disabled?: boolean
  readonly pending?: boolean
  readonly status?: 'idle' | 'pending' | 'success' | 'error'
  readonly reason?: string
}

export interface ProductCardActions {
  readonly add?: ProductCardAction & { readonly label?: string }
  readonly wishlist?: ProductCardAction & { readonly selected: boolean }
  readonly compare?: {
    readonly selected: boolean
    readonly disabled?: boolean
    readonly reason?: string
    readonly onChange: (selected: boolean) => void
  }
}

export interface ProductCardProps {
  readonly product: Readonly<Product>
  readonly destination: {
    readonly to: string
    readonly reloadDocument?: boolean
  }
  readonly price: PricePresentation
  readonly presentation?: 'full' | 'summary'
  readonly layout?: 'grid' | 'list'
  readonly headingLevel?: 2 | 3 | 4
  readonly imageLoading?: 'eager' | 'lazy'
  readonly availability?: AvailabilityProps
  readonly actions?: ProductCardActions
}
