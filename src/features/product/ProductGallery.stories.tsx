import type { Meta, StoryObj } from '@storybook/react-vite'
import { syntheticProduct } from '../../components/fixtures/products'
import { ProductGallery } from './ProductGallery'

const meta = {
  title: 'Features/ProductGallery', component: ProductGallery,
  args: { product: { ...syntheticProduct, images: ['/icons/laptop.svg', '/icons/cart.svg', '/icons/search.svg'] } },
  decorators: [(Story) => <div style={{ width: 'min(560px, calc(100vw - 48px))' }}><Story /></div>],
} satisfies Meta<typeof ProductGallery>
export default meta
type Story = StoryObj<typeof meta>
export const MultipleImages: Story = {}
export const SingleImage: Story = { args: { product: syntheticProduct } }
export const MissingImage: Story = { args: { product: { ...syntheticProduct, image: undefined } } }
export const BrokenImage: Story = { args: { product: { ...syntheticProduct, image: '/synthetic-broken-gallery-image.svg' } } }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 'min(280px, calc(100vw - 48px))' }}><Story /></div>] }
