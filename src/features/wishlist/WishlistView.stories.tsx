import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { syntheticProduct, discountedPrice } from '../../components/fixtures/products'
import { WishlistView } from './WishlistView'
import type { WishlistItem } from './WishlistView'

const rows: readonly WishlistItem[] = [
  { id: syntheticProduct.id, product: syntheticProduct, price: discountedPrice, canAdd: true, canRemove: true },
  { id: 'synthetic-tablet', product: { ...syntheticProduct, id: 'synthetic-tablet', name: 'Synthetic tablet', image: '/icons/tablet.svg' },
    price: { status: 'ready', text: 'INR 18,000.00' }, canAdd: true, canRemove: true },
]
const meta = {
  title: 'Wishlist/WishlistView', component: WishlistView, parameters: { layout: 'fullscreen' },
  args: { source: 'local', rows, total: 2, status: 'ready', search: '', sort: 'recent', sharing: false, canShare: true,
    pending: (): boolean => false, onSearch: () => {}, onSort: () => {}, onShare: () => {}, onRetry: () => {}, onAdd: () => {}, onRemove: () => {} },
  decorators: [(Story) => <MemoryRouter><div style={{ padding: 24 }}><Story /></div></MemoryRouter>],
} satisfies Meta<typeof WishlistView>
export default meta
type Story = StoryObj<typeof meta>
export const Ready: Story = {}
export const Loading: Story = { args: { status: 'loading', rows: [] } }
export const Unavailable: Story = { args: { status: 'unavailable', rows: [] } }
export const Empty: Story = { args: { rows: [], total: 0, canShare: false } }
export const NoResults: Story = { args: { rows: [], search: 'not found' } }
export const Pending: Story = { args: { pending: () => true, sharing: true } }
export const Missing: Story = { args: { rows: [...rows, { id: 'missing', product: null, price: { status: 'unavailable' }, canAdd: false, canRemove: true }], total: 3 } }
export const PricesUnavailable: Story = { args: { pricesUnavailable: true, rows: rows.map((row) => ({ ...row, price: { status: 'unavailable' } })) } }
