import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentedControl, Tabs } from './SelectionControl'

const meta = { title: 'Components/SelectionControl', component: SegmentedControl,
  args: { label: 'Product display', value: 'grid', options: [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }], onChange: () => {} },
} satisfies Meta<typeof SegmentedControl>
export default meta
type Story = StoryObj<typeof meta>
export const Segmented: Story = { render: args => <Preview {...args} /> }
export const ManualTabs: Story = { render: () => <TabsPreview /> }
function Preview(args: Parameters<typeof SegmentedControl>[0]) {
  const [value, setValue] = useState(args.value)
  return <SegmentedControl {...args} value={value} onChange={setValue} />
}
function TabsPreview() {
  const [value, setValue] = useState('overview')
  const options = ['overview', 'specifications', 'reviews'].map(name => ({
    value: name, label: name, id: `tab-${name}`, controls: `panel-${name}`,
  }))
  return <div style={{ width: 'min(540px, calc(100vw - 48px))' }}>
    <Tabs label="Product details" options={options} value={value} onChange={setValue} />
    {options.map(option => <div key={option.value} id={option.controls} role="tabpanel"
      aria-labelledby={option.id} hidden={option.value !== value} tabIndex={0}>{option.label} content</div>)}
  </div>
}
