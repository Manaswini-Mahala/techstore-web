import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('blocks activation while loading and restores its action afterwards', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const { rerender } = render(<Button loading loadingLabel="Saving..." onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Saving...' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()

    rerender(<Button onClick={onClick}>Save</Button>)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(button).not.toHaveAttribute('aria-busy')
  })

  it('supports keyboard activation without implicitly submitting an enclosing form', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const onSubmit = vi.fn((event) => event.preventDefault())
    render(<form onSubmit={onSubmit}><Button onClick={onClick}>Preview</Button></form>)
    await user.tab()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledOnce()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('retains explicit disabled state after loading finishes', () => {
    const { rerender } = render(<Button loading disabled>Save</Button>)
    rerender(<Button disabled>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })
  it('renders only the supplied confirmed state and keeps disabled authoritative', () => {
    const { rerender } = render(<Button status="pending" loadingLabel="Saving...">Save</Button>)
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled()
    rerender(<Button status="error">Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('data-status', 'error')
    expect(screen.getByRole('button').querySelector('[data-kind="check"]')).toBeNull()
    rerender(<Button status="success" disabled>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('button').querySelector('[data-kind="check"]')).not.toBeNull()
  })
})
