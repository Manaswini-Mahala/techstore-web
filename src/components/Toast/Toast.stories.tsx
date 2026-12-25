import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button'
import { Toast } from './Toast'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toast-context'

const meta = { title: 'Components/Toast', component: Toast, args: { message: 'Synthetic phone added to cart.', tone: 'success', onDismiss: () => {} } } satisfies Meta<typeof Toast>
export default meta
type Story = StoryObj<typeof meta>
export const Confirmed: Story = {}
export const Failed: Story = { args: { message: 'The item could not be removed. Please try again.', tone: 'error' } }
export const Uncertain: Story = { args: { message: 'The result is uncertain. Check the original operation before trying again.', tone: 'warning' } }
function NotificationsDemo() {
  const toast = useToast()
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
    <Button onClick={() => toast?.notify({ message: 'Synthetic phone added to cart.', tone: 'success' })}>Confirmed operation</Button>
    <Button onClick={() => toast?.notify({ message: 'The result is uncertain. Check the original operation.', tone: 'warning' })}>Uncertain operation</Button>
    <p>Repeat to check duplicate suppression; focus a dismissal control to pause its timer.</p>
  </div>
}
export const StackingAndDismissal: Story = { render: () => <ToastProvider><NotificationsDemo /></ToastProvider>, parameters: { layout: 'fullscreen' } }
