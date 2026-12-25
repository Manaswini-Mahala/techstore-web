import type { Meta, StoryObj } from '@storybook/react-vite'
import { initialCommerceLifecycle } from '../../domain/config/commerce.js'
import { CommerceStatus } from './CommerceStatus'

const meta = {
  title: 'Components/CommerceStatus', component: CommerceStatus,
  args: { commerce: { ...initialCommerceLifecycle(), mode: 'blocked' }, onRecover: () => {}, onRefresh: () => {}, onRetryMerge: () => {} },
} satisfies Meta<typeof CommerceStatus>
export default meta
type Story = StoryObj<typeof meta>
export const Blocked: Story = {}
export const Loading: Story = { args: { commerce: { ...initialCommerceLifecycle(), mode: 'account', status: 'loading' } } }
export const Confirmed: Story = { args: { commerce: { ...initialCommerceLifecycle(), status: 'ready' }, message: 'Synthetic laptop has been added to your cart.' } }
export const Uncertain: Story = { args: { commerce: { ...initialCommerceLifecycle(), mode: 'account', status: 'ready', recoveryStatus: 'pending',
  operation: { operationId: 'synthetic-operation', command: { kind: 'cart-add', input: { productId: 'synthetic', quantity: 1, variantId: null } },
    originalRevision: 1, outcome: 'uncertain', refresh: 'not-needed', receipt: null, failure: null } } } }
