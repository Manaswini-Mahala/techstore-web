import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button'
import { StateIcon } from './StateIcon'

const meta = { title: 'Components/StateIcon', component: StateIcon, args: { kind: 'heart', active: false } } satisfies Meta<typeof StateIcon>
export default meta
type Story = StoryObj<typeof meta>
export const Interactive: Story = { render: args => <IconPreview kind={args.kind} /> }
export const Menu: Story = { ...Interactive, args: { kind: 'menu' } }
export const Disclosure: Story = { ...Interactive, args: { kind: 'chevron' } }
function IconPreview({ kind }: { kind: 'heart' | 'menu' | 'chevron' }) {
  const [active, setActive] = useState(false)
  return <Button variant="outline" aria-pressed={active} onClick={() => setActive(!active)}>
    <StateIcon kind={kind} active={active} />Toggle {kind}
  </Button>
}
