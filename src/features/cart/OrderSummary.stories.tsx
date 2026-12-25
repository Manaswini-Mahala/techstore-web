import type { Meta, StoryObj } from '@storybook/react-vite'
import { OrderSummary } from './OrderSummary'
import { syntheticSummaryTotals } from './fixtures'

const meta = {
  title: 'Cart/OrderSummary', component: OrderSummary,
  args: { totals: syntheticSummaryTotals, coupon: { code: null, status: 'none', fingerprint: null, message: '' }, disabled: false,
    onApply: () => {}, onRemove: () => {}, onRetrySave: () => {} },
  decorators: [(Story) => <div style={{ width: 'min(360px, calc(100vw - 32px))' }}><Story /></div>],
} satisfies Meta<typeof OrderSummary>
export default meta
type Story = StoryObj<typeof meta>
export const Ready: Story = {}
export const Unavailable: Story = { args: { totals: null, disabled: true } }
export const CouponPending: Story = { args: { coupon: { code: 'SYNTH10', status: 'pending', fingerprint: 'fixture', message: 'Verifying coupon...' } } }
export const CouponApplied: Story = { args: { appliedCode: 'SYNTH10', coupon: { code: 'SYNTH10', status: 'valid', fingerprint: 'fixture', message: 'SYNTH10 applied.' } } }
export const CouponRejected: Story = { args: { coupon: { code: 'SYNTH10', status: 'invalid', fingerprint: 'fixture', message: 'This coupon code is not valid.' } } }
export const StorageRefusal: Story = { args: { persistenceWarning: 'Your order preferences have not been saved.' } }
