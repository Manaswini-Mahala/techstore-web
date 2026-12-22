import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { syntheticSwatches } from '../fixtures/products'
import { SwatchGroup } from './SwatchGroup'
import type { SwatchGroupProps } from './SwatchGroup'

function InteractiveSwatches(args: SwatchGroupProps) {
  const [selected, setSelected] = useState(args.selectedOptionId)
  return (
    <SwatchGroup
      {...args}
      selectedOptionId={selected}
      onSelect={(groupId, id) => {
        args.onSelect(groupId, id)
        setSelected(id)
      }}
    />
  )
}

const meta = {
  title: 'Components/SwatchGroup',
  component: SwatchGroup,
  args: { group: syntheticSwatches, selectedOptionId: 'silver', onSelect: fn() },
  decorators: [(Story) => <div style={{ maxWidth: 'min(600px, calc(100vw - 32px))' }}><Story /></div>],
  render: (args) => <InteractiveSwatches {...args} />,
} satisfies Meta<typeof SwatchGroup>
export default meta
type Story = StoryObj<typeof meta>

export const Interactive: Story = {}
export const UnavailableChoices: Story = {
  args: { optionStates: { purple: { unavailable: true }, dark: { disabled: true, unavailable: true } } },
}
export const Disabled: Story = { args: { disabled: true } }
export const BrokenImage: Story = {
  args: {
    group: {
      ...syntheticSwatches,
      options: [{ id: 'broken', label: 'Visible text fallback', presentation: { kind: 'image', src: '/synthetic-missing-swatch.svg' } }],
    },
    selectedOptionId: null,
  },
}
