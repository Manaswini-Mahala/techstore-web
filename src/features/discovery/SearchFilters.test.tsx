import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppState } from '../../domain/state/app-state.js'
import { useExternalStore } from '../../hooks/useExternalStore'
import { syntheticProduct } from '../../components/fixtures/products'
import { SearchFilters } from './SearchFilters'
import { FilterSummary } from './FilterSummary'
import { catalogueFacets, matchingFacetOptions } from './presentation'

function fixture() {
  const state = createAppState({ readSource: () => ({ count: 1, value: 'local' }) })
  const commands = vi.fn(state.applyFilters)
  function Filters() {
    const snapshot = useExternalStore({ subscribe: state.subscribe, getSnapshot: state.getState })
    const [, rerender] = useState(0)
    return (
      <>
        <SearchFilters filters={snapshot} facets={catalogueFacets([syntheticProduct])} desktop ready dialogOpen={false} onCloseDialog={() => {}} onFilters={commands} onClear={state.clearFilters} />
        <button onClick={() => { state.setSort('name-desc'); rerender((value) => value + 1) }}>Other update</button>
      </>
    )
  }
  const view = render(<Filters />)
  return { state, commands, ...view }
}

afterEach(() => { vi.useRealTimers() })

describe('discovery filter drafts', () => {
  it('returns focus to the fixed mobile Clear All control when the final chip is removed', () => {
    const state = createAppState({ readSource: () => ({ count: 1, value: 'local' }) })
    state.applyFilters({ selectedCategories: ['Laptops'] })
    function SummaryWithFooter() {
      const filters = useExternalStore({ subscribe: state.subscribe, getSnapshot: state.getState })
      const clear = useRef<HTMLButtonElement>(null)
      return <>
        <FilterSummary filters={filters} onRemove={state.applyFilters} onClear={state.clearFilters} externalClearRef={clear} />
        <button ref={clear} onClick={() => state.clearFilters()}>Clear all filters</button>
      </>
    }
    render(<SummaryWithFooter />)
    const chip = screen.getByRole('button', { name: 'Remove Category: Laptops' })
    chip.focus()
    fireEvent.click(chip)
    expect(state.getState().selectedCategories).toEqual([])
    expect(screen.getByRole('button', { name: 'Clear all filters' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument()
  })

  it('debounces for 300ms and preserves the draft across unrelated publications', () => {
    vi.useFakeTimers()
    const f = fixture()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: ' LAPTOP  synthetic ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Other update' }))
    expect(screen.getByRole('searchbox')).toHaveValue(' LAPTOP  synthetic ')
    act(() => vi.advanceTimersByTime(299))
    expect(f.commands).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(f.state.getState().searchQuery).toBe('LAPTOP  synthetic')
    expect(f.commands).toHaveBeenCalledTimes(1)
  })

  it('cancels pending work on clear-search, Clear All and unmount', () => {
    vi.useFakeTimers()
    const f = fixture()
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: 'not yet committed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    act(() => vi.advanceTimersByTime(300))
    expect(f.state.getState().searchQuery).toBe('')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Laptops (1)' }))
    fireEvent.change(input, { target: { value: 'second draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    act(() => vi.advanceTimersByTime(300))
    expect(f.state.getState().searchQuery).toBe('')
    expect(f.state.getState().selectedCategories).toEqual([])
    fireEvent.change(input, { target: { value: 'unmounted draft' } })
    const count = f.commands.mock.calls.length
    f.unmount()
    act(() => vi.advanceTimersByTime(1000))
    expect(f.commands).toHaveBeenCalledTimes(count)
  })

  it('applies valid USD bounds immediately, retains invalid drafts and the previous valid state', () => {
    const f = fixture()
    const minimum = screen.getByRole('spinbutton', { name: 'Minimum price (USD)' })
    const maximum = screen.getByRole('spinbutton', { name: 'Maximum price (USD)' })
    fireEvent.change(minimum, { target: { value: '10' } })
    fireEvent.change(maximum, { target: { value: '20' } })
    expect(f.state.getState().minPrice).toBe(10)
    expect(f.state.getState().maxPrice).toBe(20)
    fireEvent.change(minimum, { target: { value: '30' } })
    expect(minimum).toHaveValue(30)
    expect(minimum).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter non-negative prices with minimum no greater than maximum.')).toBeVisible()
    expect(f.state.getState().minPrice).toBe(10)
    fireEvent.click(screen.getByRole('button', { name: 'Other update' }))
    expect(minimum).toHaveValue(30)
    fireEvent.change(maximum, { target: { value: '40' } })
    expect(f.state.getState().minPrice).toBe(30)
    expect(f.state.getState().maxPrice).toBe(40)
    expect(minimum).toHaveAttribute('aria-invalid', 'false')
    fireEvent.change(minimum, { target: { value: '-1' } })
    expect(f.state.getState().minPrice).toBe(30)
  })

  it('removes individual chips without clearing unrelated criteria', () => {
    const f = fixture()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Laptops (1)' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Preview (1)' }))
    const summary = screen.getByRole('region', { name: 'Applied filters' })
    fireEvent.click(within(summary).getByRole('button', { name: 'Remove Category: Laptops' }))
    expect(f.state.getState().selectedCategories).toEqual([])
    expect(f.state.getState().selectedBrands).toEqual(['Preview'])
  })

  it('does not commit the other bound while either number control has malformed input', () => {
    const f = fixture()
    const minimum = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Minimum price (USD)' })
    const maximum = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Maximum price (USD)' })
    fireEvent.change(minimum, { target: { value: '10' } })
    const malformed = vi.spyOn(minimum.validity, 'badInput', 'get').mockReturnValue(true)
    fireEvent.change(minimum, { target: { value: '' } })
    malformed.mockReturnValue(false)
    fireEvent.change(maximum, { target: { value: '50' } })
    expect(f.state.getState().minPrice).toBe(10)
    expect(f.state.getState().maxPrice).toBeNull()
    fireEvent.change(minimum, { target: { value: '20' } })
    expect(f.state.getState().minPrice).toBe(20)
    expect(f.state.getState().maxPrice).toBe(50)
  })

  it('derives alphabetic, deduplicated full-catalogue facets and matches prefixes only', () => {
    const facets = catalogueFacets([
      { ...syntheticProduct, brand: 'Zebra' },
      { ...syntheticProduct, id: 'b', brand: ' alpha ' },
      { ...syntheticProduct, id: 'c', brand: 'ALPHA' },
      { ...syntheticProduct, id: 'd', brand: '' },
    ])
    expect(facets.selectedBrands).toEqual([
      { value: 'alpha', label: 'alpha', count: 2 },
      { value: 'Zebra', label: 'Zebra', count: 1 },
    ])
    expect(matchingFacetOptions(facets.selectedBrands, ' AL')).toHaveLength(1)
    expect(matchingFacetOptions(facets.selectedBrands, 'pha')).toHaveLength(0)
  })

  it('restores keyboard focus to the next chip or Clear All after removing a focused chip', () => {
    fixture()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Laptops (1)' }))
    const chip = screen.getByRole('button', { name: 'Remove Category: Laptops' })
    chip.focus()
    fireEvent.click(chip)
    expect(screen.getByRole('button', { name: 'Clear all' })).toHaveFocus()
  })
})
