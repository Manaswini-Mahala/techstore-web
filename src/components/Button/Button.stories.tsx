import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Button } from './Button'
import type { ButtonProps } from './Button'

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Explore TechStore' },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Normal: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Loading: Story = {
  args: { loading: true, loadingLabel: 'Preparing preview...' },
}

function InteractiveButton(args: ButtonProps) {
  const [selected, setSelected] = useState(false)
  return (
    <Button {...args} aria-pressed={selected} onClick={() => setSelected(!selected)}>
      {selected ? 'Preview selected' : 'Select preview'}
    </Button>
  )
}

export const Interactive: Story = {
  render: (args) => <InteractiveButton {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button')
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
  },
}
