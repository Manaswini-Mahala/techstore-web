import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductReviews } from './ProductReviews'
import { createSyntheticReviewStorage, syntheticContentProduct } from './fixtures'
import createReviewStorage from '../../domain/services/product-review-storage.js'

function ReviewsPreview(args: ComponentProps<typeof ProductReviews>) {
  const [storage] = useState(createSyntheticReviewStorage)
  return <ProductReviews {...args} storage={args.storage ?? storage} />
}
const meta = {
  title: 'Features/ProductReviews', component: ProductReviews,
  args: { product: syntheticContentProduct, source: 'local' },
  render: (args) => <ReviewsPreview {...args} />,
  decorators: [(Story) => <div style={{ width: 'min(600px, calc(100vw - 32px))', maxWidth: '100%' }}><Story /></div>],
} satisfies Meta<typeof ProductReviews>
export default meta
type Story = StoryObj<typeof meta>
export const Populated: Story = {}
export const Empty: Story = { args: { product: { ...syntheticContentProduct, reviews: [] } } }
export const DemonstrationReviews: Story = { args: { product: { ...syntheticContentProduct, reviews: syntheticContentProduct.reviews?.map((review) => ({ ...review, demonstration: true })) } } }
export const StorageUnavailable: Story = { args: { storage: createReviewStorage(() => { throw new Error('Synthetic denied storage') }) } }
export const InvalidSavedData: Story = { args: { storage: createReviewStorage(() => ({ getItem: () => '{', setItem: () => { throw new Error('Must not overwrite invalid data') } })) } }
export const LongReview: Story = { args: { product: { ...syntheticContentProduct, reviews: [{ author: 'LongName'.repeat(12), rating: 0, comment: 'LongUnbrokenReview'.repeat(100) }] } } }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>] }
