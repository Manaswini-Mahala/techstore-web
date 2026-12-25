import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { StoreHeader } from './StoreHeader'

const navigation = [
  { path: '/', label: 'Products', source: 'dummyjson' },
  { path: '/account/profile', label: 'My account', source: null },
] as const

const meta = {
  title: 'Components/StoreHeader',
  component: StoreHeader,
  parameters: { layout: 'fullscreen' },
  args: { source: 'dummyjson', navigation },
  decorators: [(Story, { args }) => <MemoryRouter initialEntries={[args.source === 'local' ? '/local/' : '/']}><Story /></MemoryRouter>],
} satisfies Meta<typeof StoreHeader>
export default meta
type Story = StoryObj<typeof meta>
export const Responsive: Story = {}
export const LocalCatalogue: Story = { args: { source: 'local' } }
export const LongNavigation: Story = {
  args: { navigation: [{ path: '/', label: 'Products with an intentionally longer navigation label', source: 'dummyjson' }] },
}
export const Authenticated: Story = { args: { sessionAction: { label: 'Sign out', pending: false, onActivate: () => {} } } }
export const SigningOut: Story = { args: { sessionAction: { label: 'Sign out', pending: true, onActivate: () => {} } } }
export const SessionFailure: Story = { args: { sessionError: 'The result could not be confirmed. Check your session before trying again.' } }
