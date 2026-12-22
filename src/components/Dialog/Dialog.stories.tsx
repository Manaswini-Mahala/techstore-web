import { StrictMode, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button'
import { Dialog } from './Dialog'

function DialogPreview({ initiallyOpen = false, longContent = false }: { initiallyOpen?: boolean; longContent?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const [mounted, setMounted] = useState(true)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button onClick={() => { setMounted(true); setOpen(true) }}>Open preview</Button>
      {mounted && (
        <Dialog
          open={open}
          title="Synthetic preview"
          description="An isolated native dialog. Nothing is submitted."
          initialFocusRef={inputRef}
          onClose={() => setOpen(false)}
        >
          <label className="ds-label" htmlFor="preview-name">Preview name</label>
          <input ref={inputRef} id="preview-name" className="ds-control" value={draft} onChange={(event) => setDraft(event.currentTarget.value)} />
          {longContent && Array.from({ length: 40 }, (_, index) => <p key={index}>Synthetic paragraph {index + 1}: long content remains scrollable inside the dialog.</p>)}
          <p><Button variant="outline" onClick={() => setMounted(false)}>Unmount dialog</Button></p>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </Dialog>
      )}
    </>
  )
}

function ExclusiveDialogs() {
  const [first, setFirst] = useState(false)
  const [second, setSecond] = useState(false)
  return (
    <>
      <Button onClick={() => setFirst(true)}>Open first dialog</Button>
      <Dialog open={first} title="First preview" onClose={() => setFirst(false)}>
        <Button onClick={() => setSecond(true)}>Open second dialog</Button>
      </Dialog>
      <Dialog open={second} title="Second preview" onClose={() => setSecond(false)}>
        <Button onClick={() => setSecond(false)}>Done</Button>
      </Dialog>
    </>
  )
}

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  decorators: [(Story) => <StrictMode><Story /></StrictMode>],
  parameters: { docs: { description: { component: 'Controlled native modal with exclusive ownership, focus restoration and scroll-lock cleanup, including Strict Mode.' } } },
} satisfies Meta<typeof Dialog>
export default meta
type Story = StoryObj<typeof meta>

export const Interactive: Story = { args: { open: false, title: 'Synthetic preview', onClose: () => {}, children: null }, render: () => <DialogPreview /> }
export const InitiallyOpen: Story = { ...Interactive, render: () => <DialogPreview initiallyOpen /> }
export const LongContent: Story = { ...Interactive, render: () => <DialogPreview longContent /> }
export const Exclusive: Story = { ...Interactive, render: () => <ExclusiveDialogs /> }
