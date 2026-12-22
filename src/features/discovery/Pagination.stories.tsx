import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Pagination } from './Pagination'

function ControlledPagination({ pageCount }: { pageCount: number }) {
  const [page, setPage] = useState(1)
  return <Pagination page={page} pageCount={pageCount} onChange={setPage} />
}
const meta = {
  title: 'Features/DiscoveryPagination', component: ControlledPagination, args: { pageCount: 20 },
} satisfies Meta<typeof ControlledPagination>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = {}
export const SinglePage: Story = { args: { pageCount: 1 } }
