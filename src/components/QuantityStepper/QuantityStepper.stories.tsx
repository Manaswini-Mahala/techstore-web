import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { QuantityStepper } from './QuantityStepper'

const meta = { title: 'Components/QuantityStepper', component: QuantityStepper,
  args: { label: 'Quantity for synthetic phone', value: 2, minimum: 1, maximum: 5, onChange: () => {} } } satisfies Meta<typeof QuantityStepper>
export default meta
type Story = StoryObj<typeof meta>
export const Ready: Story = {}
export const Minimum: Story = { args: { value: 1 } }
export const StockLimit: Story = { args: { value: 5 } }
export const Reserved: Story = { args: { minimum: 2 } }
export const Pending: Story = { args: { status: 'pending' } }
export const Confirmed: Story = { args: { status: 'success' } }
export const Rejected: Story = { args: { status: 'error' } }
export const Interactive: Story = { render: function Demo(args) {
  const [value, setValue] = useState(args.value)
  return <QuantityStepper {...args} value={value} onChange={setValue} />
} }
