import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProfileView } from './ProfileView'
import { profileFixture } from './fixtures'
import type { MutationResult } from '../../domain/models/account'

const meta = { title: 'Account/Profile', component: ProfileView,
  args: { profile: profileFixture, pending: false, onReview: async () => profileFixture,
    onSave: async (): Promise<MutationResult> => ({ outcome: 'committed', refresh: 'succeeded', failure: null }) },
} satisfies Meta<typeof ProfileView>
export default meta
type Story = StoryObj<typeof meta>
export const ReadOnly: Story = {}
export const Pending: Story = { args: { pending: true } }
export const Uncertain: Story = { args: { onSave: async () => ({ outcome: 'uncertain', refresh: 'failed', failure: null }) } }
export const Rejected: Story = { args: { onSave: async () => ({ outcome: 'rejected', refresh: 'not-needed', failure: null }) } }
