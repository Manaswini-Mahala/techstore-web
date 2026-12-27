import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { createConfiguration } from '../../app/runtime/configuration'
import { AddressEditor } from './AddressEditor'
import { addressFixture } from './fixtures'

const configuration = createConfiguration({ currency: 'INR', customerApiEnabled: false, customerApiOrigin: 'http://localhost:3003' }, 'http://localhost:4191/')
const meta = { title: 'Account/AddressEditor', component: AddressEditor,
  beforeEach: () => {
    const original = globalThis.fetch
    globalThis.fetch = async (input) => {
      const url = new URL(String(input), window.location.href)
      if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/geography/')) {
        throw new Error('Storybook outbound request forbidden.')
      }
      const data = url.pathname.endsWith('/codes') ? [{ name: 'India', code: 'IN', dial_code: '+91' }, { name: 'United States', code: 'US', dial_code: '+1' }]
        : url.pathname.endsWith('/flag/images') ? [{ name: 'India', iso2: 'IN', iso3: 'IND', flag: 'https://synthetic.invalid/in.svg' },
          { name: 'United States', iso2: 'US', iso3: 'USA', flag: 'https://synthetic.invalid/us.svg' }]
          : url.pathname.endsWith('/states/q') ? { iso2: url.searchParams.get('country') === 'India' ? 'IN' : 'US',
            states: [{ name: 'Karnataka', state_code: 'KA' }] }
            : url.pathname.endsWith('/state/cities/q') ? ['Bengaluru'] : null
      if (data === null) throw new Error('Unknown synthetic geography request.')
      return Response.json({ error: false, data })
    }
    return () => { globalThis.fetch = original }
  },
  args: { schema: configuration.checkout.address, pending: false, locked: false, onCancel: () => {},
    onSave: fn(async () => ({ outcome: 'committed' as const, refresh: 'succeeded' as const, failure: null })) },
} satisfies Meta<typeof AddressEditor>
export default meta
type Story = StoryObj<typeof meta>
export const NewAddress: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText('Address label'), 'Synthetic New Address')
    await userEvent.type(canvas.getByLabelText('Address Line 1'), '2 Synthetic Street')
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Country' })).toBeEnabled())
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Country' }), 'IN')
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'State' })).toBeEnabled())
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'State' }), 'Karnataka')
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'City' })).toBeEnabled())
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'City' }), 'Bengaluru')
    await userEvent.type(canvas.getByLabelText('Postal Code'), '560001')
    await userEvent.click(canvas.getByRole('button', { name: 'Save Address' }))
    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith({
      label: 'Synthetic New Address',
      deliveryAddress: { line1: '2 Synthetic Street', line2: '', countryCode: 'IN', region: 'Karnataka', city: 'Bengaluru', postalCode: '560001' },
    }))
  },
}
export const ExistingAddress: Story = { args: { address: addressFixture } }
export const Pending: Story = { args: { address: addressFixture, pending: true } }
export const RecoveryLocked: Story = { args: { address: addressFixture, locked: true } }
