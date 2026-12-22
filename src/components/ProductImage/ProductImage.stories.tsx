import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductImage } from './ProductImage'

const meta = {
  title: 'Components/ProductImage',
  component: ProductImage,
  args: { src: '/icons/laptop.svg', alt: 'Synthetic laptop', loading: 'eager' },
  decorators: [(Story) => <div style={{ width: 'min(360px, calc(100vw - 32px))' }}><Story /></div>],
} satisfies Meta<typeof ProductImage>
export default meta
type Story = StoryObj<typeof meta>

export const Available: Story = {}
export const Missing: Story = { args: { src: undefined } }
export const Broken: Story = { args: { src: '/synthetic-missing-product-image.svg' } }
