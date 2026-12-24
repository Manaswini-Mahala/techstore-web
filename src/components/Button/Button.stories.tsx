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
export const Success: Story = { args: { children: 'Save preview', status: 'success' } }
export const Error: Story = { args: { children: 'Save preview', status: 'error' } }
export const Idle: Story = { args: { children: 'Save preview', status: 'idle' } }
export const Pending: Story = { args: { children: 'Save preview', status: 'pending', loadingLabel: 'Saving preview...' } }

function ConfirmedOperation() {
  const [status, setStatus] = useState<ButtonProps['status']>('idle')
  return <div style={{ display: 'grid', gap: 12 }}>
    <Button status={status} loadingLabel="Saving preview..." onClick={() => setStatus('pending')}>Save preview</Button>
    <p role="status">Synthetic operation: {status}</p>
    <Button variant="outline" disabled={status !== 'pending'} onClick={() => setStatus('success')}>Confirm synthetic success</Button>
    <Button variant="outline" disabled={status !== 'pending'} onClick={() => setStatus('error')}>Reject synthetic operation</Button>
    <Button variant="quiet" onClick={() => setStatus('idle')}>Reset preview</Button>
  </div>
}
export const ConfirmedStates: Story = { render: () => <ConfirmedOperation /> }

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
