import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../../components/Button/Button'
import { syntheticProduct } from '../../components/fixtures/products'
import { ProductComparison } from './ProductComparison'
import type { ComparisonEntry, ProductComparisonProps } from './ProductComparison'

const entries: readonly ComparisonEntry[] = [
  { product: { ...syntheticProduct, rating: 0, availability: false, specifications: { Memory: '16GB', Weight: '0kg', Ports: 0, Wireless: false, Blank: '' } },
    price: { status: 'ready', text: 'INR 9,000.00', comparison: { originalText: 'INR 10,000.00', discountLabel: '10% off' } } },
  { product: { id: 'DISPLAY', name: 'Synthetic display', sourceCurrency: 'USD', specifications: { Resolution: '4K', Memory: '8GB', toString: 'Supplied value' } },
    price: { status: 'ready', text: 'INR 0.00' } },
  { product: { id: 'MINIMAL', name: 'Minimal synthetic device', sourceCurrency: 'USD' }, price: { status: 'unavailable' } },
]
function ControlledComparison(args: ProductComparisonProps) {
  const [removed, setRemoved] = useState<readonly string[]>([])
  const [open, setOpen] = useState(false)
  const selected = args.entries.filter(({ product }) => !removed.includes(product.id))
  return <div style={{ width: args.desktop ? 'min(1000px, calc(100vw - 48px))' : 'min(320px, calc(100vw - 48px))' }}>
    <ProductComparison {...args} entries={selected} open={open && selected.length > 0} onClose={() => setOpen(false)}
      onRemove={(id) => setRemoved([...removed, id])} onClear={() => setRemoved(args.entries.map(({ product }) => product.id))} />
    {!args.desktop && selected.length > 0 && <Button onClick={() => setOpen(true)}>Compare ({selected.length}/{args.limit})</Button>}
  </div>
}
const meta = {
  title: 'Features/ProductComparison', component: ProductComparison,
  args: { entries, source: 'local', limit: 3, status: 'ready', desktop: true, open: false, onClose: () => {}, onRemove: () => {}, onClear: () => {} },
  decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>],
  render: (args) => <ControlledComparison {...args} />,
} satisfies Meta<typeof ProductComparison>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = { args: { entries: [] } }
export const OneProduct: Story = { args: { entries: entries.slice(0, 1) } }
export const TwoProducts: Story = { args: { entries: entries.slice(0, 2) } }
export const MixedSpecifications: Story = {}
export const MissingAndZeroValues: Story = {
  args: { entries: [
    { ...entries[0]!, product: { ...entries[0]!.product, specifications: { Ports: 0, Wireless: false } }, price: { status: 'ready', text: 'INR 0.00' } },
    entries[2]!,
  ] },
}
export const LoadingPrice: Story = { args: { entries: entries.map((entry) => ({ ...entry, price: { status: 'loading' } })) } }
export const UnavailablePrice: Story = { args: { entries: entries.map((entry) => ({ ...entry, price: { status: 'unavailable' } })) } }
export const LongContent: Story = {
  args: { entries: entries.map((entry) => ({ ...entry, product: {
    ...entry.product, name: `${entry.product.name} ${'LongUnbrokenProductName'.repeat(12)}`,
    specifications: { ...entry.product.specifications, ['Long specification label '.repeat(8)]: 'LongUnbrokenValue'.repeat(50) },
  } })) },
}
export const NarrowSheet: Story = { args: { desktop: false } }
export const EnrichedSpecifications: Story = {
  args: { entries: [{ ...entries[0]!, product: { ...entries[0]!.product,
    pdpContentOrigins: { specifications: { Ports: { kind: 'demonstration', source: 'Synthetic port fixture' } } },
  } }, entries[1]!] },
}
