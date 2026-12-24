import type { Meta, StoryObj } from '@storybook/react-vite'
import { Skeleton } from './Skeleton'

const meta = { title: 'Components/Skeleton', component: Skeleton,
  decorators: [(Story) => <div style={{ width: 280, maxWidth: '100%' }}><Story /></div>],
} satisfies Meta<typeof Skeleton>
export default meta
type Story = StoryObj<typeof meta>
export const Line: Story = {}
export const Block: Story = { args: { shape: 'block', style: { aspectRatio: '4 / 3' } } }
export const Circle: Story = { args: { shape: 'circle' } }
