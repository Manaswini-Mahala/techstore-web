import type { Meta, StoryObj } from '@storybook/react-vite'
import { readyPrice } from '../../components/fixtures/products'
import { syntheticDetailProducts } from './fixtures'
import { ProductInformation } from './ProductInformation'

const product = syntheticDetailProducts[0]!
const meta = {
  title: 'Features/ProductInformation', component: ProductInformation,
  args: { product, price: readyPrice },
  decorators: [(Story) => <div style={{ width: 'min(400px, calc(100vw - 48px))' }}><Story /></div>],
} satisfies Meta<typeof ProductInformation>
export default meta
type Story = StoryObj<typeof meta>
export const Normal: Story = {}
export const Discounted: Story = { args: { price: {
  status: 'ready', text: 'INR 9,000.00', comparison: { originalText: 'INR 11,250.00', discountLabel: '20% off', savingsText: 'INR 2,250.00' },
} } }
export const LoadingPrice: Story = { args: { price: { status: 'loading' } } }
export const UnavailablePrice: Story = { args: { price: { status: 'unavailable' } } }
export const MissingInformation: Story = { args: { product: { id: 'MINIMAL', name: 'Minimal synthetic device', sourceCurrency: 'USD' } } }
export const ZeroValues: Story = { args: { product: { ...product, rating: 0, reviewCount: 0, stock: 0, availability: false }, price: { status: 'ready', text: 'INR 0.00' } } }
export const LongInformation: Story = { args: { product: {
  ...product, subtitle: 'LongUnbrokenSubtitle'.repeat(12), description: 'LongUnbrokenDescription'.repeat(30),
  highlights: ['LongUnbrokenSuppliedFeature'.repeat(20)], specifications: { ram: 'LongUnbrokenSpecification'.repeat(20) },
} } }
