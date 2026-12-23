import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ProductComparison } from './ProductComparison'
import type { ProductComparisonProps } from './ProductComparison'

const props: ProductComparisonProps = {
  entries: [
    { product: { id: 'one', name: 'First product', sourceCurrency: 'USD', rating: 0, specifications: { Memory: '0', Wireless: false } }, price: { status: 'ready', text: 'INR 0.00' } },
    { product: { id: 'two', name: 'Second product', sourceCurrency: 'USD', specifications: { Resolution: '4K' } }, price: { status: 'loading' } },
  ],
  source: 'local', limit: 3, status: 'ready', desktop: true, open: false, onClose: vi.fn(), onRemove: vi.fn(), onClear: vi.fn(),
}
describe('independent product comparison', () => {
  it('renders only product columns with explicit product, group and label header associations', () => {
    render(<ProductComparison {...props} />, { wrapper: MemoryRouter })
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2)
    expect(within(table).getByRole('columnheader', { name: 'First product' })).toBeVisible()
    for (const cell of table.querySelectorAll('td')) {
      const headers = cell.getAttribute('headers')!.split(' ')
      expect(headers).toHaveLength(3)
      const [product, group, label] = headers.map((id) => document.getElementById(id)!)
      expect(product).toHaveAttribute('scope', 'col')
      expect(group).toHaveAttribute('scope', 'rowgroup')
      expect(label).toHaveAttribute('scope', 'row')
      expect(group).toHaveAttribute('colspan', '2')
      expect(label).toHaveAttribute('colspan', '2')
    }
    expect(within(table).getByText('0 out of 5')).toBeVisible()
    expect(within(table).getByText('false')).toBeVisible()
    expect(within(table).getByText('INR 0.00')).toBeVisible()
    expect(within(table).getByText('Loading price...')).toBeVisible()
  })

  it('uses controlled removal and Clear All, restoring focus after a removed column', () => {
    const onRemove = vi.fn()
    const onClear = vi.fn()
    const { rerender } = render(<ProductComparison {...props} onRemove={onRemove} onClear={onClear} />, { wrapper: MemoryRouter })
    const first = screen.getByRole('button', { name: 'Remove First product from comparison' })
    first.focus()
    fireEvent.click(first)
    expect(onRemove).toHaveBeenCalledWith('one')
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
    rerender(<ProductComparison {...props} entries={props.entries.slice(1)} onRemove={onRemove} onClear={onClear} />)
    expect(screen.getByRole('button', { name: 'Remove Second product from comparison' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Clear Comparison' }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('retains the H2 and empty prompt, without a table or selected-only description', () => {
    render(<ProductComparison {...props} entries={[]} />, { wrapper: MemoryRouter })
    expect(screen.getByRole('heading', { name: 'Product Comparison', level: 2 })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Select products to compare their features and specifications.')
    expect(screen.queryByText(/Select up to/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
