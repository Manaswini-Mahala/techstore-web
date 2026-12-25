import type { Meta, StoryObj } from '@storybook/react-vite'
import { PaymentView } from './PaymentFields'

const meta = {
  title: 'Checkout/Payment', component: PaymentView,
  args: { busy: false, canSubmit: true, outcome: null, payableAmount: '₹303.25', testMode: true,
    onValidate: () => {}, onSubmit: () => {}, onCheck: () => {},
    onLoadQr: async () => 'data:image/png;base64,iVBORw0KGgoAAAAA',
    onSendCod: async () => { throw new Error('Synthetic verification unavailable.') },
    onVerifyCod: async () => { throw new Error('Synthetic verification unavailable.') } },
  decorators: [(Story) => <div style={{ maxWidth: 720, margin: 'auto', padding: 16 }}><Story /></div>],
} satisfies Meta<typeof PaymentView>
export default meta
type Story = StoryObj<typeof meta>
export const Ready: Story = {}
export const Pending: Story = { args: { busy: true, canSubmit: false, outcome: { kind: 'processing' } } }
export const Failed: Story = { args: { outcome: { kind: 'failed' } } }
export const Uncertain: Story = { args: { canSubmit: false, outcome: { kind: 'unknown' } } }
export const ReviewRequired: Story = { args: { outcome: { kind: 'review_required', code: 'ORDER_CHANGED' } } }
export const Unavailable: Story = { args: { canSubmit: false, outcome: { kind: 'blocked', code: 'PAYMENT_DISABLED' } } }
