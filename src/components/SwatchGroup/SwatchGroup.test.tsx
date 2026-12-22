import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { syntheticSwatches } from '../fixtures/products'
import { SwatchGroup } from './SwatchGroup'

it('keeps unavailable choices selectable and selection controlled', async () => {
  const user = userEvent.setup()
  const onSelect = vi.fn()
  const { rerender } = render(
    <SwatchGroup group={syntheticSwatches} selectedOptionId="silver" optionStates={{ purple: { unavailable: true }, dark: { disabled: true } }} onSelect={onSelect} />,
  )
  const purple = screen.getByRole('radio', { name: 'Purple' })
  expect(purple).toBeEnabled()
  expect(purple).toHaveAccessibleDescription('Unavailable')
  await user.click(purple)
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('finish', 'purple')
  expect(purple).not.toBeChecked()
  expect(screen.getByRole('radio', { name: 'Silver' })).toBeChecked()
  await user.click(screen.getByRole('radio', { name: 'Dark' }))
  expect(onSelect).toHaveBeenCalledOnce()
  rerender(<SwatchGroup group={syntheticSwatches} selectedOptionId="purple" onSelect={onSelect} />)
  expect(screen.getByRole('radio', { name: 'Purple' })).toBeChecked()
})

it('gives independent group instances distinct native radio names and keeps labels after image failure', () => {
  const onSelect = vi.fn()
  const { container } = render(
    <>
      <SwatchGroup group={syntheticSwatches} selectedOptionId="silver" onSelect={onSelect} />
      <SwatchGroup group={syntheticSwatches} selectedOptionId="dark" onSelect={onSelect} />
    </>,
  )
  const silver = screen.getAllByRole('radio', { name: 'Silver' })
  expect(silver[0]).not.toHaveAttribute('name', silver[1]?.getAttribute('name'))
  container.querySelectorAll('img').forEach((image) => fireEvent.error(image))
  expect(screen.getAllByRole('radio', { name: 'Dark' })).toHaveLength(2)
})

it('rejects unknown selection and unsafe presentation values rather than silently defaulting', () => {
  const onSelect = vi.fn()
  expect(() => render(<SwatchGroup group={syntheticSwatches} selectedOptionId="missing" onSelect={onSelect} />))
    .toThrow('Unknown swatch selection.')
  expect(() => render(
    <SwatchGroup
      group={{ id: 'unsafe', label: 'Unsafe', options: [{ id: 'bad', label: 'Bad', presentation: { kind: 'image', src: 'javascript:alert(1)' } }] }}
      selectedOptionId={null}
      onSelect={onSelect}
    />,
  )).toThrow('Swatch images must use HTTP or HTTPS without URL credentials.')
})
