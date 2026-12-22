import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { createAppState } from '../../domain/state/app-state.js'
import { useExternalStore } from '../../hooks/useExternalStore'
import { syntheticProduct } from '../../components/fixtures/products'
import { SearchFilters } from './SearchFilters'
import { Button } from '../../components/Button/Button'
import type { SearchFiltersProps } from './SearchFilters'
import { catalogueFacets } from './presentation'

const facets = catalogueFacets(['Alpha', 'Beta', 'Delta', 'Echo', 'Zebra'].map((brand, index) => ({
  ...syntheticProduct, id: `fixture-${index}`, brand, category: index % 2 ? 'Tablets' : 'Laptops',
})))

function ControlledFilters({ desktop, ready }: Pick<SearchFiltersProps, 'desktop' | 'ready'>) {
  // An isolated command instance validates synthetic drafts; it is never
  // initialized, and has no catalogue, pricing, auth or commerce lifecycle.
  const [state] = useState(() => createAppState({ readSource: () => ({ count: 1, value: 'local' }) }))
  const [open, setOpen] = useState(false)
  const snapshot = useExternalStore({ subscribe: state.subscribe, getSnapshot: state.getState })
  return <div style={{ width: 'min(320px, calc(100vw - 48px))' }}>
    <SearchFilters filters={snapshot} facets={facets} desktop={desktop} ready={ready} dialogOpen={open} onCloseDialog={() => setOpen(false)} onFilters={state.applyFilters} onClear={state.clearFilters} />
    {!desktop && <Button disabled={!ready} onClick={() => setOpen(true)}>Filters</Button>}
  </div>
}

const meta = {
  title: 'Features/DiscoveryFilters',
  component: ControlledFilters,
  args: { desktop: true, ready: true },
} satisfies Meta<typeof ControlledFilters>
export default meta
type Story = StoryObj<typeof meta>
export const Desktop: Story = {}
export const Mobile: Story = { args: { desktop: false } }
export const Loading: Story = { args: { ready: false } }
