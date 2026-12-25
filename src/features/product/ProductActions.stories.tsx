import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { resolveSelectedSku, resolveEffectiveProduct, updateVariantSelections } from '../../domain/selectors/product-variant-selectors.js'
import { syntheticDetailProducts, syntheticVariantState } from './fixtures'
import { ProductActions } from './ProductActions'
import { ProductVariants } from './ProductVariants'
import type { ProductActionsProps } from './ProductActions'

const product = syntheticDetailProducts[0]!
function InteractiveActions(args: ProductActionsProps) {
  const [selections, setSelections] = useState(args.variants.variantSelections)
  const [selected, setSelected] = useState(false)
  const [added, setAdded] = useState(0)
  const sku = resolveSelectedSku(product, selections)
  const effective = sku ? resolveEffectiveProduct(product, sku.id) : null
  return <>
    <ProductVariants variants={{ ...args.variants, variantSelections: selections, selectedSkuId: sku?.id ?? null }}
      onSelect={(group, option) => setSelections(updateVariantSelections(product, selections, group, option))} />
    <ProductActions {...args} product={effective} capacity={Math.max(0, (effective?.stock ?? 0) - added)}
      variants={{ ...args.variants, variantSelections: selections, selectedSkuId: sku?.id ?? null }}
      wishlisted={selected} inCart={added} onWishlist={() => setSelected(!selected)}
      onAdd={(quantity) => setAdded(added + quantity)} />
    <p role="status">Synthetic cart callbacks: {added}</p>
  </>
}
const meta = {
  title: 'Features/ProductActions', component: ProductActions,
  args: {
    product, variants: syntheticVariantState(), canMutate: true, capacity: 5, inCart: 0, wishlisted: false,
    adding: false, wishing: false, onAdd: fn(), onWishlist: fn(),
  },
  decorators: [(Story) => <div style={{ width: 'min(320px, calc(100vw - 48px))' }}><Story /></div>],
} satisfies Meta<typeof ProductActions>
export default meta
type Story = StoryObj<typeof meta>
export const Available: Story = {}
export const Disabled: Story = { args: { canMutate: false } }
export const Unavailable: Story = { args: { product: { ...product, stock: 0, availability: false }, capacity: 0 } }
export const Selected: Story = { args: { wishlisted: true, inCart: 2, capacity: 3 } }
export const QuantityBoundary: Story = { args: { capacity: 1, product: { ...product, stock: 1 } } }
export const UnknownStock: Story = { args: { capacity: Number.MAX_SAFE_INTEGER, product: { ...product, stock: undefined } } }
export const Pending: Story = { args: { adding: true, wishing: true, addStatus: 'pending', wishlistStatus: 'pending' } }
export const ControlledConfirmation: Story = { args: { addStatus: 'success', wishlistStatus: 'success', wishlisted: true, inCart: 1 } }
export const ControlledFailure: Story = { args: { addStatus: 'error', wishlistStatus: 'error' } }
export const VariantSelection: Story = { render: (args) => <InteractiveActions {...args} /> }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 'min(260px, calc(100vw - 48px))' }}><Story /></div>], render: (args) => <InteractiveActions {...args} /> }
