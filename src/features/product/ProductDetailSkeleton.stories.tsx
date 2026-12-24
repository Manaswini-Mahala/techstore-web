import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductDetailSkeleton } from './ProductDetailSkeleton'

const meta = { title: 'Features/ProductDetailSkeleton', component: ProductDetailSkeleton,
  args: { desktop: true }, parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ProductDetailSkeleton>
export default meta
type Story = StoryObj<typeof meta>
export const Desktop: Story = {}
export const Mobile: Story = { args: { desktop: false }, decorators: [(Story) => <div style={{ width: 375, maxWidth: '100%' }}><Story /></div>] }
