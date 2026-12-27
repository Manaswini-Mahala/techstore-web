import type { Meta, StoryObj } from '@storybook/react-vite'
import { ReturnRequestView } from './ReturnRequestView'
import { ReturnHistoryView } from './ReturnHistoryView'
import { eligibilityFixture, returnFixture, returnSnapshotFixture, refundFixture } from '../account/fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'

const commands = { selectOrder: async () => {}, setQuantity: () => {}, setDetails: () => {}, setAttachments: () => {},
  next: async () => {}, back: () => {}, confirm: () => {}, submit: async () => null, recover: async () => {}, refreshOrder: async () => {},
  loadEligibleOrders: async () => {}, startNew: () => {} }
const formatMoney = createCurrencyService().formatMoney
const meta = { title: 'Returns/Request', component: ReturnRequestView,
  args: { value: returnSnapshotFixture, commands, formatMoney, onCancel: () => {}, onHistory: () => {} },
} satisfies Meta<typeof ReturnRequestView>
export default meta
type Story = StoryObj<typeof meta>
export const ReturnDetails: Story = {}
export const SelectOrder: Story = { args: { value: { ...returnSnapshotFixture, draft: { ...returnSnapshotFixture.draft, step: 'select_order' } } } }
export const SelectProducts: Story = { args: { value: { ...returnSnapshotFixture, draft: { ...returnSnapshotFixture.draft, step: 'select_products' } } } }
const preview = { status: 'ready' as const, error: null, data: returnFixture }
export const Review: Story = { args: { value: { ...returnSnapshotFixture, preview,
  draft: { ...returnSnapshotFixture.draft, step: 'review_submit', items: returnFixture.items } } } }
export const Pending: Story = { args: { value: { ...returnSnapshotFixture, submission: { status: 'submitting', key: returnFixture.returnId, returnId: null, error: null } } } }
export const Completed: Story = { args: { value: { ...returnSnapshotFixture, details: preview,
  submission: { status: 'completed', key: returnFixture.returnId, returnId: returnFixture.returnId, error: null } } } }
export const Recovery: Story = { args: { value: { ...returnSnapshotFixture,
  recovery: { status: 'pending', ticket: { version: 1, key: returnFixture.returnId, returnId: null }, error: null },
  submission: { status: 'uncertain', key: returnFixture.returnId, returnId: null, error: null } } } }
export const Empty: Story = { args: { value: { ...returnSnapshotFixture,
  draft: { ...returnSnapshotFixture.draft, step: 'select_order' }, eligibleOrders: { status: 'ready', data: { orders: [], total: 0, page: 1, pageSize: 10 }, error: null } } } }
export const History: Story = { render: () => <ReturnHistoryView value={returnSnapshotFixture}
  requests={{ [returnFixture.returnId]: returnFixture }} orders={{ [returnFixture.orderId]: eligibilityFixture }} errors={[]} formatMoney={formatMoney}
  onSelect={() => {}} onPage={() => {}} onRetry={() => {}} onRequest={() => {}} /> }
export const UncollectedRefund: Story = { args: { value: { ...returnSnapshotFixture,
  preview: { ...preview, data: { ...returnFixture, estimatedRefund: { ...refundFixture, totalMinor: 0, paymentCollection: 'not_evidenced' } } },
  draft: { ...returnSnapshotFixture.draft, step: 'refund_summary', items: returnFixture.items } } } }
