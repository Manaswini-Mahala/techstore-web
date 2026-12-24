import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SegmentedControl, Tabs } from './SelectionControl'

function Preview({ tabs = false }: { tabs?: boolean }) {
  const [value, setValue] = useState('one')
  const Control = tabs ? Tabs : SegmentedControl
  return <Control label="Preview" value={value} onChange={setValue}
    options={[{ value: 'one', label: 'One', id: 'tab-one', controls: 'panel-one' }, { value: 'two', label: 'Two', id: 'tab-two', controls: 'panel-two' }]} />
}
describe('selection controls', () => {
  it('moves tab focus without activating until the native button is activated', () => {
    render(<Preview tabs />)
    const one = screen.getByRole('tab', { name: 'One' })
    const two = screen.getByRole('tab', { name: 'Two' })
    fireEvent.keyDown(one, { key: 'End' })
    expect(two).toHaveFocus()
    expect(one).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(two)
    expect(two).toHaveAttribute('aria-selected', 'true')
    expect(two).toHaveAttribute('aria-controls', 'panel-two')
    fireEvent.keyDown(two, { key: 'ArrowRight' })
    expect(one).toHaveFocus()
    expect(two).toHaveAttribute('aria-selected', 'true')
  })
  it('preserves pressed-button semantics and native tab stops for segmented controls', () => {
    render(<Preview />)
    const two = screen.getByRole('button', { name: 'Two' })
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(two.tabIndex).toBe(0)
    fireEvent.click(two)
    expect(two).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'One' })).toHaveAttribute('aria-pressed', 'false')
  })
})
