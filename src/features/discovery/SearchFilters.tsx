import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Dialog } from '../../components/Dialog/Dialog'
import discoveryConfig from '../../domain/config/product-discovery.js'
import type { ProductFilters } from '../../domain/models/product-discovery'
import { FacetOptions } from './FacetOptions'
import { FilterSummary } from './FilterSummary'
import type { ChoiceField, catalogueFacets } from './presentation'
import styles from './SearchFilters.module.scss'

export interface SearchFiltersProps {
  readonly filters: ProductFilters
  readonly facets: ReturnType<typeof catalogueFacets>
  readonly desktop: boolean
  readonly ready: boolean
  readonly dialogOpen: boolean
  readonly onCloseDialog: () => void
  readonly onFilters: (changes: Partial<ProductFilters>) => void
  readonly onClear: () => void
}

function priceDraft(filters: Pick<ProductFilters, 'minPrice' | 'maxPrice'>) {
  return {
    minimum: String(filters.minPrice ?? ''), maximum: String(filters.maxPrice ?? ''),
    appliedMin: filters.minPrice, appliedMax: filters.maxPrice, error: '',
    badInput: { minimum: false, maximum: false },
  }
}

export function SearchFilters({ filters, facets, desktop, ready, dialogOpen, onCloseDialog, onFilters, onClear }: SearchFiltersProps) {
  const [search, setSearch] = useState({ value: filters.searchQuery, applied: filters.searchQuery })
  const [price, setPrice] = useState(() => priceDraft(filters))
  const [activeGroup, setActiveGroup] = useState('selectedCategories')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const priceFocus = useRef<HTMLInputElement>(null)
  const focusPriceOnChange = useRef(false)
  const priceErrorId = useId()
  const searchId = useId()
  const clearFiltersButton = useRef<HTMLButtonElement>(null)

  // Only external changes to the corresponding field replace a draft. Sort,
  // comparison, pricing and other snapshot publications must leave it alone.
  if (search.applied !== filters.searchQuery) setSearch({ value: filters.searchQuery, applied: filters.searchQuery })
  if (price.appliedMin !== filters.minPrice || price.appliedMax !== filters.maxPrice) {
    setPrice(priceDraft(filters))
  }

  useEffect(() => {
    if (!ready || search.value === filters.searchQuery) return
    searchTimer.current = setTimeout(() => {
      searchTimer.current = null
      onFilters({ searchQuery: search.value })
    }, discoveryConfig.searchDebounceMs)
    return () => {
      if (searchTimer.current !== null) clearTimeout(searchTimer.current)
      searchTimer.current = null
    }
  }, [search.value, filters.searchQuery, ready, onFilters])

  useEffect(() => {
    if (focusPriceOnChange.current && activeGroup === 'price') {
      focusPriceOnChange.current = false
      priceFocus.current?.focus()
    }
  }, [activeGroup])

  function cancelSearch() {
    if (searchTimer.current !== null) clearTimeout(searchTimer.current)
    searchTimer.current = null
  }
  function clearSearch() {
    cancelSearch()
    setSearch({ value: '', applied: '' })
    onFilters({ searchQuery: '' })
  }
  function resetPrices() {
    setPrice(priceDraft(filters))
  }
  function clearAll() {
    cancelSearch()
    setSearch({ value: '', applied: '' })
    setPrice(priceDraft({ minPrice: null, maxPrice: null }))
    onClear()
  }
  function remove(changes: Partial<ProductFilters>) {
    if ('searchQuery' in changes) clearSearch()
    else onFilters(changes)
    resetPrices()
  }
  function changePrice(field: 'minimum' | 'maximum', value: string, badInput: boolean) {
    const draft = { ...price, [field]: value, badInput: { ...price.badInput, [field]: badInput } }
    const changes = {
      minPrice: draft.minimum === '' ? null : Number(draft.minimum),
      maxPrice: draft.maximum === '' ? null : Number(draft.maximum),
    }
    try {
      if (draft.badInput.minimum || draft.badInput.maximum) throw new TypeError('Invalid numeric input.')
      onFilters(changes)
      setPrice({ ...draft, appliedMin: changes.minPrice, appliedMax: changes.maxPrice, error: '' })
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error
      setPrice({ ...draft, error: 'Enter non-negative prices with minimum no greater than maximum.' })
    }
  }
  function choose(field: ChoiceField, value: string, selected: boolean) {
    const previous = filters[field].filter((item) => item.toLowerCase() !== value.toLowerCase())
    onFilters({ [field]: selected ? [...previous, value] : previous })
  }
  const groups = [
    { field: 'selectedCategories', label: 'Categories' },
    { field: 'selectedBrands', label: 'Brands' },
    { field: 'price', label: 'Price range (USD)' },
    { field: 'selectedAvailability', label: 'Availability' },
  ] as const
  const summary = <FilterSummary filters={filters} disabled={!ready} onRemove={remove} onClear={clearAll}
    externalClearRef={desktop ? undefined : clearFiltersButton} />
  const controls = (
    <div className={styles.filterBody}>
      {!desktop && (
        <nav className={styles.groupNav} aria-label="Filter groups" onKeyDown={(event) => {
          const buttons = [...event.currentTarget.querySelectorAll('button')]
          const index = buttons.findIndex((button) => button === event.target)
          if (index < 0) return
          const destinations: Record<string, number> = {
            ArrowUp: Math.max(0, index - 1), ArrowDown: Math.min(groups.length - 1, index + 1),
            Home: 0, End: groups.length - 1,
          }
          const next = destinations[event.key]
          if (next === undefined) return
          event.preventDefault()
          setActiveGroup(groups[next]!.field)
          buttons[next]?.focus()
        }}>
          {groups.map(({ field, label }) => {
            const count = field === 'price' ? Number(filters.minPrice !== null) + Number(filters.maxPrice !== null) : filters[field].length
            return <Button key={field} variant="outline" aria-label={label} aria-description={count ? `${count} selected` : undefined}
              aria-pressed={field === activeGroup} onClick={() => setActiveGroup(field)}>
              <span>{label}</span>{count > 0 && <span aria-hidden="true">{count}</span>}
            </Button>
          })}
        </nav>
      )}
      <div className={styles.groupOptions}>
        {groups.map(({ field, label }) => (
          <div key={field} hidden={!desktop && field !== activeGroup}>
            {field === 'price' ? (
              <fieldset className={styles.group} disabled={!ready}>
                <legend>{label}</legend>
                <div className={styles.priceRange}>
                {(['minimum', 'maximum'] as const).map((key) => (
                  <label key={key} className="ds-label">{key === 'minimum' ? 'Minimum' : 'Maximum'} price (USD)
                    <input className="ds-control" type="number" min="0" step="any" inputMode="decimal"
                      ref={key === 'minimum' ? priceFocus : undefined}
                      value={price[key]} aria-invalid={Boolean(price.error)} aria-describedby={priceErrorId}
                      onChange={(event) => changePrice(key, event.currentTarget.value, event.currentTarget.validity.badInput)} />
                  </label>
                ))}
                </div>
                <p className={styles.error} role="status" id={priceErrorId}>{price.error}</p>
              </fieldset>
            ) : (
              <FacetOptions label={label} options={facets[field]} selected={filters[field]} desktop={desktop}
                disabled={!ready} onChange={(value, selected) => choose(field, value, selected)} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
  return (
    <aside className={styles.filters} aria-label="Product search and filters">
      <label className="ds-label" htmlFor={searchId}>Search products</label>
      <div className={styles.searchControl}>
        <input id={searchId} className="ds-control" type="search" placeholder="Search products" disabled={!ready} value={search.value}
          onChange={(event) => {
            const value = event.currentTarget.value
            cancelSearch()
            if (!value) clearSearch()
            else setSearch({ ...search, value })
          }} />
        <Button variant="quiet" icon="close" disabled={!ready || !search.value} onClick={clearSearch}>Clear search</Button>
      </div>
      {desktop ? <div className={styles.panel}>{controls}{summary}</div> : (
          <Dialog open={dialogOpen && ready} title="Filters" size="fullscreen" onClose={onCloseDialog} footer={
            <div className={styles.dialogActions}>
              <Button ref={clearFiltersButton} variant="outline" onClick={clearAll}>Clear all filters</Button>
              <Button onClick={() => {
                if (price.error) {
                  if (activeGroup === 'price') priceFocus.current?.focus()
                  else focusPriceOnChange.current = true
                  setActiveGroup('price')
                } else onCloseDialog()
              }}>Apply filters</Button>
            </div>
          }>
            {controls}
            {summary}
          </Dialog>
      )}
    </aside>
  )
}
