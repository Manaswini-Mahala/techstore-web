import type { Meta, StoryObj } from '@storybook/react-vite'
import { OrderConfirmationView } from './OrderConfirmationPage'
import { confirmedLines, confirmedOrder } from './fixtures'
import createCurrencyService from '../../domain/services/currency-service.js'
import styles from './OrderConfirmationPage.module.scss'

const meta = {
  title: 'Checkout/OrderConfirmation', component: OrderConfirmationView,
  args: { order: confirmedOrder, formatMoney: createCurrencyService().formatMoney, shippingLabel: 'Standard Delivery', onContinue: () => {}, onDetails: () => {} },
  decorators: [(Story) => <div className={styles.page}><Story /></div>],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof OrderConfirmationView>
export default meta
type Story = StoryObj<typeof meta>
export const Confirmed: Story = {}
export const CashOnDelivery: Story = { args: { order: { ...confirmedOrder, paymentMethod: 'cod', paymentStatus: 'due_on_delivery', outcome: 'accepted' } } }
export const MissingThumbnail: Story = { args: { order: { ...confirmedOrder, lines: confirmedLines.map((line) => ({ ...line, image: null })) } } }
