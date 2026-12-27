import type { Meta, StoryObj } from '@storybook/react-vite'
import { OrderHistoryView } from './OrderHistoryView'
import { OrderDetailsView } from './OrderDetailsView'
import { orderViewFixture, historicalFixture } from '../account/fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'

const formatMoney = createCurrencyService().formatMoney
const meta = { title: 'Orders/History', component: OrderHistoryView,
  args: { value: orderViewFixture, formatMoney, onQuery: () => {}, onSelect: () => {}, onRetry: () => {} },
} satisfies Meta<typeof OrderHistoryView>
export default meta
type Story = StoryObj<typeof meta>
export const History: Story = {}
export const Loading: Story = { args: { value: { ...orderViewFixture, list: null, status: 'loading' } } }
export const Empty: Story = { args: { value: { ...orderViewFixture, list: { orders: [], total: 0, page: 1, pageSize: 10 } } } }
export const Error: Story = { args: { value: { ...orderViewFixture, list: null, status: 'error', error: 'ORDER_UNAVAILABLE' } } }
export const Details: Story = { args: { value: { ...orderViewFixture, selectedId: historicalFixture.order.orderId },
  children: <OrderDetailsView detail={historicalFixture} formatMoney={formatMoney} onBack={() => {}} onReturn={() => {}} onReturnDetails={() => {}} /> } }
