import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { discountedPrice, readyPrice, syntheticDestination, syntheticProduct } from '../fixtures/products'
import { ProductCard } from './ProductCard'
import { ProductCardSkeleton } from './ProductCardSkeleton'
import type { ProductCardProps } from './ProductCard.types'

const meta = {
  title: 'Components/ProductCard',
  component: ProductCard,
  decorators: [
    (Story, { args }) => (
      <MemoryRouter>
        <div style={{ width: `min(${args.layout === 'list' ? 760 : 360}px, calc(100vw - 32px))` }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  args: {
    product: syntheticProduct,
    destination: syntheticDestination,
    price: readyPrice,
    availability: { status: 'available' },
  },
  parameters: {
    docs: {
      description: {
        component: 'Presentation only: callers supply normalized product data, formatted/validated prices, source-safe destinations and controlled actions. No runtime, catalogue, FX or customer services are initialized.',
      },
    },
  },
} satisfies Meta<typeof ProductCard>

export default meta
type Story = StoryObj<typeof meta>

export const Full: Story = {}
export const SkeletonGrid: Story = { render: () => <ProductCardSkeleton /> }
export const SkeletonList: Story = { args: { layout: 'list' }, render: () => <ProductCardSkeleton layout="list" /> }
export const SkeletonSummary: Story = { render: () => <ProductCardSkeleton presentation="summary" /> }
export const Summary: Story = { args: { presentation: 'summary' } }
export const List: Story = { args: { layout: 'list' } }
export const SummaryList: Story = { args: { presentation: 'summary', layout: 'list' } }
export const LongName: Story = {
  args: { product: { ...syntheticProduct, name: 'An exceptionally long synthetic product name with UnbrokenReferenceABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' } },
}
export const MissingOptionalFields: Story = {
  args: { product: { id: syntheticProduct.id, name: 'Minimal synthetic product', sourceCurrency: 'USD' }, availability: undefined },
}
export const MissingImage: Story = { args: { product: { ...syntheticProduct, image: undefined } } }
export const BrokenImage: Story = { args: { product: { ...syntheticProduct, image: '/synthetic-missing-product-image.svg' } } }
export const LoadingPrice: Story = { args: { price: { status: 'loading' } } }
export const UnavailablePrice: Story = { args: { price: { status: 'unavailable' } } }
export const ValidatedDiscount: Story = { args: { price: discountedPrice } }
export const ZeroValues: Story = {
  args: {
    product: { ...syntheticProduct, price: 0, rating: 0, stock: 0, reviewCount: 0, availability: false },
    price: { status: 'ready', text: 'INR 0.00' },
    availability: { status: 'unavailable' },
  },
}
export const Disabled: Story = {
  args: {
    actions: {
      add: { disabled: true, reason: 'Customer actions are disabled in this preview.', onActivate: fn() },
      wishlist: { selected: false, disabled: true, onActivate: fn() },
      compare: { selected: false, disabled: true, reason: 'The comparison limit has been reached.', onChange: fn() },
    },
  },
}
export const Selected: Story = {
  args: {
    actions: {
      wishlist: { selected: true, onActivate: fn() },
      compare: { selected: true, onChange: fn() },
    },
  },
}
export const Pending: Story = {
  args: {
    actions: {
      add: { pending: true, onActivate: fn() },
      wishlist: { pending: true, selected: true, onActivate: fn() },
    },
  },
}

function InteractiveCard(args: ProductCardProps) {
  const [wishlistSelected, setWishlistSelected] = useState(false)
  const [comparisonSelected, setComparisonSelected] = useState(false)
  const [activations, setActivations] = useState(0)
  return (
    <>
      <ProductCard
        {...args}
        actions={{
          add: { onActivate: () => setActivations((count) => count + 1) },
          wishlist: { selected: wishlistSelected, onActivate: () => setWishlistSelected(!wishlistSelected) },
          compare: { selected: comparisonSelected, onChange: setComparisonSelected },
        }}
      />
      <p role="status">Synthetic add callbacks: {activations}</p>
    </>
  )
}

export const Interactive: Story = { render: (args) => <InteractiveCard {...args} /> }
