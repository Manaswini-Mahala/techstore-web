import type { Meta, StoryObj } from '@storybook/react-vite'
import { Availability } from './Availability'

const meta = {
  title: 'Components/Availability',
  component: Availability,
  args: { status: 'available' },
} satisfies Meta<typeof Availability>
export default meta
type Story = StoryObj<typeof meta>

export const Available: Story = {}
export const Unavailable: Story = { args: { status: 'unavailable' } }
export const Unknown: Story = { args: { status: 'unknown' } }
