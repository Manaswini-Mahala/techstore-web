import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { Button } from '../../components/Button/Button'
import type { ProductFilters } from '../../domain/models/product-discovery'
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
  const chips: { key: string; label: string; changes: Partial<ProductFilters> }[] = []
  if (filters.searchQuery) chips.push({ key: 'search', label: `Search: ${filters.searchQuery}`, changes: { searchQuery: '' } })
  for (const [field, label] of [
    ['selectedCategories', 'Category'], ['selectedBrands', 'Brand'], ['selectedAvailability', 'Availability'],
  ] as const) {
    for (const value of filters[field]) {
      const text = field === 'selectedAvailability' ? (value === 'in-stock' ? 'In stock' : 'Out of stock') : value
      chips.push({
        key: `${field}:${value}`, label: `${label}: ${text}`,
        changes: { [field]: filters[field].filter((selected) => selected !== value) },
      })
    }
  }
  for (const field of ['minPrice', 'maxPrice'] as const) {
    if (filters[field] !== null) chips.push({
      key: field, label: `${field === 'minPrice' ? 'Minimum' : 'Maximum'} (USD): ${filters[field]}`,
      changes: { [field]: null },
    })
  }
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
