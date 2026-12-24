import { useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../../components/Button/Button'
import { Dialog } from '../../components/Dialog/Dialog'
import { PRODUCT_SORT_OPTIONS } from '../../domain/constants/product-constants.js'
import type { DiscoveryToolbarProps } from './DiscoveryToolbar'
import { isSortOrder } from './presentation'
import styles from './Discovery.module.scss'

export interface DiscoveryMobileActionsProps extends Pick<DiscoveryToolbarProps, 'sort' | 'ready' | 'onSort'> {
  readonly filterCount: number
  readonly sortOpen: boolean
  readonly filtersOpen: boolean
  readonly onOpenSort: () => void
  readonly onCloseSort: () => void
  readonly onOpenFilters: () => void
  readonly comparisonAction?: ReactNode
}

export function DiscoveryMobileActions({
  sort, ready, onSort, filterCount, sortOpen, filtersOpen,
  onOpenSort, onCloseSort, onOpenFilters, comparisonAction,
}: DiscoveryMobileActionsProps) {
  const group = useId()
  const selected = useRef<HTMLInputElement>(null)
  const currentLabel = PRODUCT_SORT_OPTIONS.find(([value]) => value === sort)?.[1]
  if (!currentLabel) throw new TypeError('Unsupported sort option.')
  return (
    <>
      <div className={styles.mobileActions} role="group" aria-label="Product sort and filter">
        {comparisonAction}
        <Button variant="quiet" className={styles.mobileAction} disabled={!ready}
          aria-haspopup="dialog" aria-expanded={sortOpen} aria-description={`Sort by ${currentLabel}`}
          onClick={onOpenSort}><span className={styles.sortIcon} aria-hidden="true" />Sort</Button>
        <Button variant="quiet" className={styles.mobileAction} disabled={!ready}
          aria-label="Filters" aria-haspopup="dialog" aria-expanded={filtersOpen}
          aria-description={`${filterCount} active ${filterCount === 1 ? 'filter' : 'filters'}`}
          onClick={onOpenFilters}><span className={styles.filterIcon} aria-hidden="true" />Filter
          {filterCount > 0 && <span className={styles.filterCount} aria-hidden="true">{filterCount}</span>}
        </Button>
      </div>
      <Dialog open={sortOpen && ready} title="Sort products" size="sheet" initialFocusRef={selected}
        onClose={onCloseSort} footer={<Button onClick={onCloseSort}>Done</Button>}>
        <fieldset className={styles.sortOptions}>
          <legend className="ds-visually-hidden">Sort order</legend>
          {PRODUCT_SORT_OPTIONS.map(([value, label]) => (
            <label key={value}>
              <input ref={value === sort ? selected : undefined} className="ds-checkbox" type="radio"
                name={group} value={value} checked={value === sort} disabled={!ready} onChange={() => {
                  if (!isSortOrder(value)) throw new TypeError('Unsupported sort option.')
                  onSort(value)
                }} />
              {label}
            </label>
          ))}
        </fieldset>
      </Dialog>
    </>
  )
}
