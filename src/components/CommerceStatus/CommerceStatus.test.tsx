import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { commerceMessages, initialCommerceLifecycle } from '../../domain/config/commerce.js'
import { CommerceStatus } from './CommerceStatus'

it('announces an authoritative blocked outcome once when interaction feedback agrees', () => {
  render(<CommerceStatus commerce={{ ...initialCommerceLifecycle(), mode: 'blocked' }}
    message={commerceMessages.blocked} onRecover={() => {}} onRefresh={() => {}} onRetryMerge={() => {}} />)
  expect(screen.getAllByRole('status')).toHaveLength(1)
  expect(screen.getByRole('status')).toHaveTextContent(commerceMessages.blocked)
})
