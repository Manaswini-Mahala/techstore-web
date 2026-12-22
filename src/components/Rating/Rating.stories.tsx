import type { Meta, StoryObj } from '@storybook/react-vite'
import { Rating } from './Rating'

const meta = {
  title: 'Components/Rating',
  component: Rating,
  args: { value: 4.5, reviewCount: 12 },
} satisfies Meta<typeof Rating>
export default meta
type Story = StoryObj<typeof meta>

export const Compact: Story = {}
export const Stars: Story = { args: { presentation: 'stars' } }
export const Zero: Story = { args: { presentation: 'stars', value: 0, reviewCount: 0 } }
export const NotRated: Story = { args: { value: undefined, reviewCount: undefined } }
