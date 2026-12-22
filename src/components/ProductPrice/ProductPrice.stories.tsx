import type { Meta, StoryObj } from '@storybook/react-vite'
import { discountedPrice, readyPrice } from '../fixtures/products'
import { ProductPrice } from './ProductPrice'

const meta = {
  title: 'Components/ProductPrice',
  component: ProductPrice,
  args: { price: readyPrice },
} satisfies Meta<typeof ProductPrice>
export default meta
type Story = StoryObj<typeof meta>

export const Ready: Story = {}
export const ValidatedDiscount: Story = { args: { price: discountedPrice, size: 'detail' } }
export const Loading: Story = { args: { price: { status: 'loading' } } }
export const Unavailable: Story = { args: { price: { status: 'unavailable' } } }
export const Zero: Story = { args: { price: { status: 'ready', text: 'INR 0.00' } } }
