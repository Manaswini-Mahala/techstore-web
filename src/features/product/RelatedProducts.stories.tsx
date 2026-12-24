import { MemoryRouter } from 'react-router-dom'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { RelatedProducts, RelatedProductsSkeleton } from './RelatedProducts'
import { syntheticRelatedProducts } from './fixtures'
import { readyPrice } from '../../components/fixtures/products'

const meta = {
  title: 'Features/RelatedProducts', component: RelatedProducts,
  args: { products: syntheticRelatedProducts, source: 'local', priceFor: () => readyPrice },
  decorators: [(Story) => <MemoryRouter><div style={{ width: 'min(760px, calc(100vw - 32px))', maxWidth: '100%' }}><Story /></div></MemoryRouter>],
} satisfies Meta<typeof RelatedProducts>
export default meta
type Story = StoryObj<typeof meta>
export const Populated: Story = {}
export const Empty: Story = { args: { products: [] } }
export const Loading: Story = { render: () => <RelatedProductsSkeleton /> }
export const Single: Story = { args: { products: syntheticRelatedProducts.slice(0, 1) } }
export const OddCount: Story = { args: { products: syntheticRelatedProducts.slice(0, 5) } }
export const UnavailablePrices: Story = { args: { priceFor: () => ({ status: 'unavailable' }) } }
export const MissingContent: Story = { args: { products: [{ id: 'MINIMAL', name: 'Minimal related device', sourceCurrency: 'USD' }] } }
export const LongNames: Story = { args: { products: syntheticRelatedProducts.map((product) => ({ ...product, name: 'LongUnbrokenRelatedProduct'.repeat(20) })) } }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>] }
