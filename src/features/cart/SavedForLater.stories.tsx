import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { syntheticProduct } from '../../components/fixtures/products'
import { SavedForLater } from './SavedForLater'

const meta = {
  title: 'Cart/SavedForLater', component: SavedForLater, parameters: { layout: 'fullscreen' },
  args: { items: [{ productId: syntheticProduct.id, product: syntheticProduct, selectionSummary: '', canRemove: true, canRestore: true }],
    source: 'local', pending: (): boolean => false, onRestore: () => {}, onRemove: () => {} },
  decorators: [(Story) => <MemoryRouter><div style={{ padding: 24, maxWidth: 800 }}><Story /></div></MemoryRouter>],
} satisfies Meta<typeof SavedForLater>
export default meta
type Story = StoryObj<typeof meta>
export const Available: Story = {}
export const Empty: Story = { args: { items: [] } }
export const Pending: Story = { args: { pending: () => true } }
export const Missing: Story = { args: { items: [{ productId: 'missing', product: null, selectionSummary: '', canRemove: true, canRestore: false }] } }
