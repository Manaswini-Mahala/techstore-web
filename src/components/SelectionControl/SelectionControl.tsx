import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from '../Button/Button'
import styles from './SelectionControl.module.scss'

export interface SelectionOption {
  readonly value: string
  readonly label: string
  readonly id?: string
  readonly controls?: string
}
export interface SelectionControlProps {
  readonly label: string
  readonly options: readonly SelectionOption[]
  readonly value: string
  readonly onChange: (value: string) => void
}

function SelectionControl({ label, options, value, onChange, tabs = false }: SelectionControlProps & { readonly tabs?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState({ selection: value, value })
  if (focus.selection !== value) setFocus({ selection: value, value })
  useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    const selected = node.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]')
    if (!selected) return
    function measure() {
      if (!node || !selected) return
      const previousY = node.style.getPropertyValue('--selection-y')
      const y = `${selected.offsetTop}px`
      node.dataset.wrapped = String(Boolean(previousY && previousY !== y))
      node.style.setProperty('--selection-x', `${selected.offsetLeft}px`)
      node.style.setProperty('--selection-y', y)
      node.style.setProperty('--selection-width', `${selected.offsetWidth}px`)
      node.style.setProperty('--selection-height', `${selected.offsetHeight}px`)
    }
    measure()
    const frame = requestAnimationFrame(() => { node.dataset.measured = 'true' })
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(node)
    node.querySelectorAll('button').forEach(button => observer?.observe(button))
    window.addEventListener('resize', measure)
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', measure) }
  }, [value])
  return <div ref={root} className={styles.group} role={tabs ? 'tablist' : 'group'} aria-label={label} data-tabs={tabs}>
    <span className={styles.indicator} aria-hidden="true" />
    {options.map((option, index) => <Button key={option.value} variant="quiet" className={styles.choice}
      role={tabs ? 'tab' : undefined} id={option.id} aria-controls={option.controls}
      aria-selected={tabs ? option.value === value : undefined} aria-pressed={tabs ? undefined : option.value === value}
      tabIndex={tabs ? (option.value === focus.value ? 0 : -1) : undefined}
      onClick={() => { setFocus({ selection: option.value, value: option.value }); onChange(option.value) }}
      onKeyDown={event => {
        if (!tabs) return
        const next = event.key === 'ArrowRight' ? (index + 1) % options.length
          : event.key === 'ArrowLeft' ? (index + options.length - 1) % options.length
            : event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : null
        if (next === null) return
        event.preventDefault()
        const target = options[next]!
        setFocus({ selection: value, value: target.value })
        root.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
      }}>{option.label}</Button>)}
  </div>
}

export function Tabs(props: SelectionControlProps) { return <SelectionControl {...props} tabs /> }
export function SegmentedControl(props: SelectionControlProps) { return <SelectionControl {...props} /> }
