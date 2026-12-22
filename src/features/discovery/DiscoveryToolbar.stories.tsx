import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { SortOrder } from '../../domain/models/product-discovery'
import { DiscoveryToolbar } from './DiscoveryToolbar'

function ToolbarPreview({ count, ready }: { count: number; ready: boolean }) {
  const [sort, setSort] = useState<SortOrder>('price-asc')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  return <div style={{ width: 'min(900px, calc(100vw - 48px))' }}>
    <DiscoveryToolbar count={count} start={count ? 1 : 0} end={Math.min(count, 6)}
      ready={ready} sort={sort} layout={layout} desktop onSort={setSort} onLayout={setLayout} />
  </div>
}
const meta = {
  title: 'Features/DiscoveryToolbar', component: ToolbarPreview, args: { count: 25, ready: true },
} satisfies Meta<typeof ToolbarPreview>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = {}
export const Loading: Story = { args: { ready: false } }
export const NoResults: Story = { args: { count: 0 } }
