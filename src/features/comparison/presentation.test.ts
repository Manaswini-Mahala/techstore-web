import { describe, expect, it } from 'vitest'
import { comparisonSpecificationGroups } from './presentation'
import type { ComparisonProduct } from './presentation'

const first: ComparisonProduct = {
  id: 'one', name: 'Portable Computer', sourceCurrency: 'USD', rating: 4.5, availability: true,
  description: 'Travel workstation',
  specifications: { Memory: '16GB', Weight: '1kg', Blank: '', ' RAM ': '8GB', 'Release Date': '2026-01-01' },
}
const second: ComparisonProduct = {
  id: 'two', name: 'Desk Display', sourceCurrency: 'USD', rating: 0, availability: false,
  specifications: { Resolution: '4K', Memory: '8GB', toString: 'Custom value', Zero: 0, False: false },
}
describe('comparison specification presentation', () => {
  it('keeps upstream group order, key union insertion order and exact supplied labels', () => {
    const groups = comparisonSpecificationGroups([first, second])
    expect(groups.map(({ name }) => name)).toEqual(['Summary', 'Performance', 'Display', 'Other Specifications'])
    expect(groups.flatMap(({ rows }) => rows.map(({ key }) => key))).toEqual([
      'rating', 'availability', 'description', 'spec:Release Date', 'spec:Memory', 'spec: RAM ',
      'spec:Resolution', 'spec:Weight', 'spec:toString', 'spec:Zero', 'spec:False',
    ])
    expect(groups[1]!.rows[1]!.label).toBe(' RAM ')
  })

  it('preserves zero and false and fills only absent individual values', () => {
    const rows = comparisonSpecificationGroups([first, second]).flatMap(({ rows }) => rows)
    const values = (key: string) => rows.find((row) => row.key === key)?.values
    expect(values('rating')).toEqual(['4.5 out of 5', '0 out of 5'])
    expect(values('availability')).toEqual(['In stock', 'Out of stock'])
    expect(values('spec:Memory')).toEqual(['16GB', '8GB'])
    expect(values('spec:Zero')).toEqual(['Not available', '0'])
    expect(values('spec:False')).toEqual(['Not available', 'false'])
    expect(values('spec:toString')).toEqual(['Not available', 'Custom value'])
    expect(values('spec:Blank')).toBeUndefined()
  })

  it('omits empty groups, blank keys, inherited properties and unsupported non-finite scalar values', () => {
    const specifications: Record<string, string | number | null> = Object.create({ Inherited: 'not supplied' })
    Object.assign(specifications, { ' ': 'ignored', Blank: '  ', Missing: null, Invalid: NaN, Infinite: Infinity })
    expect(comparisonSpecificationGroups([{ id: 'minimal', name: 'Minimal', sourceCurrency: 'USD', specifications }])).toEqual([])
    expect(comparisonSpecificationGroups([])).toEqual([])
  })

  it('uses the supplied product order for aligned values without mutating input', () => {
    const products = Object.freeze([Object.freeze(second), Object.freeze(first)])
    const groups = comparisonSpecificationGroups(products)
    expect(groups[0]!.rows[0]!.values).toEqual(['0 out of 5', '4.5 out of 5'])
    expect(products[0]).toBe(second)
    expect(first.specifications?.Memory).toBe('16GB')
  })
})
