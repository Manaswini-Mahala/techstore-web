import type { Meta, StoryObj } from '@storybook/react-vite'
import { CheckoutProgress } from './CheckoutProgress'

const meta = { title: 'Components/CheckoutProgress', component: CheckoutProgress, args: { currentStep: 'cart' },
  decorators: [(Story) => <div style={{ width: 'min(560px, 100%)' }}><Story /></div>], parameters: { layout: 'fullscreen' } } satisfies Meta<typeof CheckoutProgress>
export default meta
type Story = StoryObj<typeof meta>
export const Cart: Story = {}
export const ConfirmedCart: Story = { args: { currentStep: 'checkout', completedSteps: ['cart'], unavailableSteps: ['payment'] } }
export const ConfirmedCheckout: Story = { args: { currentStep: 'payment', completedSteps: ['cart', 'checkout'], unavailableSteps: [] } }
export const OrderConfirmation: Story = { args: { currentStep: 'order-confirmation', completedSteps: ['cart', 'checkout', 'payment', 'order-confirmation'], unavailableSteps: [] } }
