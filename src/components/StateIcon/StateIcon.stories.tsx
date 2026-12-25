import { useState } from 'react'
import type { ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button'
import { StateIcon } from './StateIcon'

const meta = { title: 'Components/StateIcon', component: StateIcon, args: { kind: 'heart', active: false } } satisfies Meta<typeof StateIcon>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = { render: args => <IconPreview kind={args.kind} /> }
export const Menu: Story = { ...Interactive, args: { kind: 'menu' } }
export const Disclosure: Story = { ...Interactive, args: { kind: 'chevron' } }
export const Confirmed: Story = { args: { kind: 'check' } }
export const SaveForLater: Story = { args: { kind: 'save' } }
export const Remove: Story = { args: { kind: 'remove' } }
export const Cart: Story = { args: { kind: 'cart' } }
function IconPreview({ kind }: Pick<ComponentProps<typeof StateIcon>, 'kind'>) {
  const [active, setActive] = useState(false)
  return <Button variant="outline" aria-pressed={active} onClick={() => setActive(!active)}>
    <StateIcon kind={kind} active={active} />Toggle {kind}
  </Button>
}
