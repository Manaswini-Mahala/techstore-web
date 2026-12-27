import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ProfileView } from './ProfileView'
import { profileFixture } from './fixtures'
import type { MutationResult } from '../../domain/models/account'

it('uses touched-field validation, keeps email read-only and sends only changed fields', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn<(...args: unknown[]) => Promise<MutationResult>>().mockResolvedValue({ outcome: 'committed', refresh: 'succeeded', failure: null })
  render(<ProfileView profile={profileFixture} pending={false} onSave={onSave} onReview={async () => profileFixture} />)
  expect(screen.getByLabelText('Email Address')).toHaveAttribute('readonly')
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  await user.clear(screen.getByLabelText('Full Name'))
  expect(screen.queryByText('Enter a full name of up to 100 characters.')).not.toBeInTheDocument()
  await user.tab()
  expect(screen.getByText('Enter a full name of up to 100 characters.')).toBeVisible()
  await user.type(screen.getByLabelText('Full Name'), 'Changed Shopper')
  expect(screen.queryByText('Enter a full name of up to 100 characters.')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Save Changes' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith({ fullName: 'Changed Shopper' }))
  expect(await screen.findByText('Your profile changes were saved.')).toBeVisible()
})

it('retains uncertain edits and blocks saving until an explicit authoritative review', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn<(...args: unknown[]) => Promise<MutationResult>>().mockResolvedValue({ outcome: 'uncertain', refresh: 'succeeded', failure: null })
  const review = vi.fn().mockResolvedValue(profileFixture)
  render(<ProfileView profile={profileFixture} pending={false} onSave={onSave} onReview={review} />)
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  await user.clear(screen.getByLabelText('Mobile Number'))
  await user.click(screen.getByRole('button', { name: 'Save Changes' }))
  expect(await screen.findByText(/save result is uncertain/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled()
  expect(screen.getByLabelText('Mobile Number')).toHaveValue('')
  await user.click(screen.getByRole('button', { name: 'Review current profile' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled())
  expect(onSave).toHaveBeenCalledTimes(1)
})
