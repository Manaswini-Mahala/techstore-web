import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductTabs } from './ProductTabs'
import { createSyntheticReviewStorage, syntheticContentProduct } from './fixtures'

function TabsPreview(args: ComponentProps<typeof ProductTabs>) {
  const [storage] = useState(createSyntheticReviewStorage)
  return <ProductTabs {...args} storage={storage} />
}
const meta = {
  title: 'Features/ProductTabs', component: ProductTabs,
  args: { product: syntheticContentProduct, source: 'local' },
  render: (args) => <TabsPreview {...args} />,
  decorators: [(Story) => <div style={{ width: 'min(760px, calc(100vw - 32px))', maxWidth: '100%' }}><Story /></div>],
} satisfies Meta<typeof ProductTabs>
export default meta
type Story = StoryObj<typeof meta>
export const Populated: Story = {}
export const MissingContent: Story = { args: { product: { id: 'MINIMAL', name: 'Minimal device', sourceCurrency: 'USD' } } }
export const ExplicitEmpty: Story = { args: { product: { id: 'EMPTY', name: 'Empty content', sourceCurrency: 'USD', description: '', specifications: {}, qAndA: [] } } }
export const LongContent: Story = { args: { product: { ...syntheticContentProduct, description: 'LongUnbrokenOverview'.repeat(100),
  specifications: { memory: 'LongUnbrokenSpecification'.repeat(50) }, qAndA: [{ question: 'LongQuestion'.repeat(40), answer: 'LongAnswer'.repeat(100) }] } } }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>] }
