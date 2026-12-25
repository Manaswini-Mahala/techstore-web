import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { CartLine } from './CartLine'
import { syntheticCartLine } from './fixtures'
import { syntheticProduct } from '../../components/fixtures/products'

const meta = {
  title: 'Cart/CartLine', component: CartLine, parameters: { layout: 'fullscreen' },
  args: { line: syntheticCartLine, source: 'local', unitPrice: 'INR 9,000.00', total: 'INR 18,000.00',
    onQuantity: () => {}, onRemove: () => {}, onSave: () => {}, onAcknowledge: () => {} },
  decorators: [(Story) => <MemoryRouter><div style={{ padding: 24, maxWidth: 800 }}><Story /></div></MemoryRouter>],
} satisfies Meta<typeof CartLine>
export default meta
type Story = StoryObj<typeof meta>
export const Available: Story = {}
export const Pending: Story = { args: { pending: true } }
export const ConfirmedQuantity: Story = { args: { status: 'success' } }
export const PriceChanged: Story = { args: { line: { ...syntheticCartLine, priceChanged: true } } }
export const Reserved: Story = { args: { line: { ...syntheticCartLine, entryId: 'synthetic-entry', reservedQuantity: 2, unreservedQuantity: 0, minimumQuantity: 2, canSave: false, canRemove: false } } }
export const Missing: Story = { args: { line: { ...syntheticCartLine, product: undefined, unitPrice: null, lineTotal: null, issues: ['This product is no longer available.'] }, unitPrice: null, total: null } }
export const LongContent: Story = { args: { line: { ...syntheticCartLine, product: { ...syntheticProduct, name: 'Synthetic laptop with a deliberately long product title for responsive containment and keyboard checks' } } } }
