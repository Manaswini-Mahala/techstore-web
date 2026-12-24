import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { SortOrder } from '../../domain/models/product-discovery'
import { Button } from '../../components/Button/Button'
import { DiscoveryMobileActions } from './DiscoveryMobileActions'
import styles from './Discovery.module.scss'

function MobileActionsPreview({ ready, filterCount, comparing }: { ready: boolean; filterCount: number; comparing: boolean }) {
  const [sort, setSort] = useState<SortOrder>('price-asc')
  const [overlay, setOverlay] = useState<'sort' | 'filters' | null>(null)
  return <section className={styles.discovery} data-comparing={comparing}>
    <p>Selected sort: {sort}</p>
    <DiscoveryMobileActions sort={sort} ready={ready} onSort={setSort} filterCount={filterCount}
      sortOpen={overlay === 'sort'} filtersOpen={overlay === 'filters'} onOpenSort={() => setOverlay('sort')}
      onCloseSort={() => setOverlay(null)} onOpenFilters={() => setOverlay('filters')}
      comparisonAction={comparing ? <Button className={styles.compareAction} onClick={() => setOverlay(null)}>Compare (2/3)</Button> : undefined} />
    {overlay === 'filters' && <p role="status">Filter intent received</p>}
  </section>
}

const meta = {
  title: 'Features/DiscoveryMobileActions', component: MobileActionsPreview,
  parameters: { layout: 'fullscreen' },
  args: { ready: true, filterCount: 0, comparing: false },
} satisfies Meta<typeof MobileActionsPreview>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = {}
export const ActiveFilters: Story = { args: { filterCount: 3 } }
export const WithComparison: Story = { args: { filterCount: 2, comparing: true } }
export const Loading: Story = { args: { ready: false } }
