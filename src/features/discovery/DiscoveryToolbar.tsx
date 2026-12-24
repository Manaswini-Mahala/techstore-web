import { SegmentedControl } from '../../components/SelectionControl/SelectionControl'
import { PRODUCT_SORT_OPTIONS } from '../../domain/constants/product-constants.js'
import type { SortOrder } from '../../domain/models/product-discovery'
import { isSortOrder } from './presentation'
import styles from './Discovery.module.scss'

export interface DiscoveryToolbarProps {
  readonly count: number
  readonly start: number
  readonly end: number
  readonly ready: boolean
  readonly sort: SortOrder
  readonly layout: 'grid' | 'list'
  readonly desktop: boolean
  readonly onSort: (sort: SortOrder) => void
  readonly onLayout: (layout: 'grid' | 'list') => void
}

export function DiscoverySort({ sort, ready, onSort }: Pick<DiscoveryToolbarProps, 'sort' | 'ready' | 'onSort'>) {
  return (
    <label className={styles.sort}>Sort by
      <select className="ds-control" aria-label="Sort products" value={sort} disabled={!ready} onChange={(event) => {
        const value = event.currentTarget.value
        if (!isSortOrder(value)) throw new TypeError('Unsupported sort option.')
        onSort(value)
      }}>
        {PRODUCT_SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  )
}

export function DiscoveryToolbar({ count, start, end, ready, sort, layout, desktop, onSort, onLayout }: DiscoveryToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <p className={styles.count} role="status">{ready ? `${start}-${end} of ${count} ${count === 1 ? 'product' : 'products'}` : 'Loading results...'}</p>
      {desktop && <DiscoverySort sort={sort} ready={ready} onSort={onSort} />}
      <SegmentedControl label="Product display" value={layout}
        options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]}
        onChange={value => {
          if (value !== 'grid' && value !== 'list') throw new TypeError('Unsupported product layout.')
          onLayout(value)
        }} />
    </div>
  )
}
