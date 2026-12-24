import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { Button } from '../../components/Button/Button'
import type { ProductFilters } from '../../domain/models/product-discovery'
import { appliedFilterChips } from './presentation'
import styles from './SearchFilters.module.scss'

export interface FilterSummaryProps {
  readonly filters: ProductFilters
  readonly onRemove: (changes: Partial<ProductFilters>) => void
  readonly onClear: () => void
  readonly disabled?: boolean
  readonly externalClearRef?: RefObject<HTMLButtonElement | null>
}

export function FilterSummary({ filters, onRemove, onClear, disabled, externalClearRef }: FilterSummaryProps) {
  const list = useRef<HTMLUListElement>(null)
  const clear = useRef<HTMLButtonElement>(null)
  const removedFocusIndex = useRef<number | null>(null)
  const chips = appliedFilterChips(filters)
  useLayoutEffect(() => {
    const index = removedFocusIndex.current
    if (index === null) return
    removedFocusIndex.current = null
    const buttons = list.current?.querySelectorAll('button')
    const next = buttons?.[Math.min(index, buttons.length - 1)] ?? (externalClearRef ?? clear).current
    next?.focus({ preventScroll: true })
  }, [chips.length, externalClearRef])
  return (
    <section className={styles.summary} aria-label="Applied filters">
      <p role="status">{chips.length} active {chips.length === 1 ? 'filter' : 'filters'}</p>
      <ul className={styles.chips} ref={list}>
        {chips.map(({ key, label, changes }, index) => (
          <li key={key}><Button variant="outline" disabled={disabled} aria-label={`Remove ${label}`} onClick={(event) => {
            if (event.currentTarget === document.activeElement) removedFocusIndex.current = index
            onRemove(changes)
          }}>{label} <span aria-hidden="true">x</span></Button></li>
        ))}
      </ul>
      {!externalClearRef && <Button ref={clear} variant="outline" disabled={disabled} onClick={onClear}>Clear all</Button>}
    </section>
  )
}
