import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { discoveryPresentation, facetInitial, matchingFacetOptions } from './presentation'
import type { FacetOption } from './presentation'
import styles from './SearchFilters.module.scss'

export interface FacetOptionsProps {
  readonly label: string
  readonly options: readonly FacetOption[]
  readonly selected: readonly string[]
  readonly desktop: boolean
  readonly disabled?: boolean
  readonly onChange: (value: string, selected: boolean) => void
}

export function FacetOptions({ label, options, selected, desktop, disabled, onChange }: FacetOptionsProps) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const anchor = useRef<HTMLFieldSetElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const popupId = useId()
  const expandable = options.length > discoveryPresentation.visibleFacetOptions

  useEffect(() => {
    if (!expanded || !desktop || !popup.current) return
    const element = popup.current
    const controller = new AbortController()
    const returnFocus = trigger.current
    let frame = 0
    function position() {
      if (!element || !anchor.current) return
      const bounds = anchor.current.getBoundingClientRect()
      const width = element.getBoundingClientRect().width
      const height = element.getBoundingClientRect().height
      const viewport = window.visualViewport
      const left = viewport?.offsetLeft ?? 0
      const top = viewport?.offsetTop ?? 0
      const availableWidth = viewport?.width ?? window.innerWidth
      const availableHeight = viewport?.height ?? window.innerHeight
      const margin = Number(styles.popupMargin)
      const overlap = Number(styles.popupOverlap)
      element.style.maxWidth = `${Math.max(0, availableWidth - margin * 2)}px`
      element.style.maxHeight = `${Math.max(0, Math.min(Number(styles.popupHeight), availableHeight - margin * 2))}px`
      element.style.left = `${Math.max(left + margin, Math.min(bounds.right - overlap, left + availableWidth - width - margin))}px`
      element.style.top = `${Math.max(top + margin, Math.min(bounds.top, top + availableHeight - height - margin))}px`
    }
    function schedulePosition() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(position)
    }
    element.showPopover()
    position()
    search.current?.focus()
    element.addEventListener('toggle', (event) => {
      if (event.newState === 'closed') setExpanded(false)
    }, { signal: controller.signal })
    window.addEventListener('resize', schedulePosition, { signal: controller.signal })
    window.visualViewport?.addEventListener('resize', schedulePosition, { signal: controller.signal })
    window.visualViewport?.addEventListener('scroll', schedulePosition, { signal: controller.signal })
    document.addEventListener('scroll', schedulePosition, { capture: true, passive: true, signal: controller.signal })
    const observer = new ResizeObserver(schedulePosition)
    observer.observe(element)
    return () => {
      controller.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      const restore = element.contains(document.activeElement)
      element.hidePopover()
      if (restore && returnFocus?.isConnected && returnFocus.getClientRects().length) returnFocus.focus()
    }
  }, [expanded, desktop])

  function choice(option: FacetOption) {
    return (
      <label key={option.value} className={styles.option}>
        <input className="ds-checkbox" type="checkbox" checked={selected.some((value) => value.toLowerCase() === option.value.toLowerCase())}
          disabled={disabled} onChange={(event) => onChange(option.value, event.currentTarget.checked)} />
        <span>{option.label}</span>
        {' '}<span title={`${option.count} products in the complete catalogue`}>({option.count})</span>
      </label>
    )
  }
  const matches = matchingFacetOptions(options, query)
  const letters = [...new Set(matches.map(({ label: text }) => facetInitial(text)))].sort()
  return (
    <fieldset className={styles.group} ref={anchor} disabled={disabled}>
      <legend>{label}</legend>
      {!desktop && expandable && (
        <label className="ds-label">Search {label}
          <input type="search" className="ds-control" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
      )}
      <div className={styles.options}>
        {(desktop ? options.slice(0, discoveryPresentation.visibleFacetOptions) : matches).map(choice)}
        {!options.length && <p>No options available.</p>}
        {!desktop && options.length > 0 && !matches.length && <p role="status">No matching options.</p>}
      </div>
      {desktop && expandable && (
        <>
          <Button ref={trigger} variant="outline" aria-haspopup="dialog" aria-controls={popupId} aria-expanded={expanded} onClick={() => {
            setQuery('')
            setExpanded((value) => !value)
          }}>View all<span className="ds-visually-hidden"> {label}</span></Button>
            <div className={styles.popover} id={popupId} ref={popup} popover="auto" role="dialog"
              aria-label={`All ${label}`} aria-modal="false" aria-hidden={!expanded || undefined} inert={!expanded}>
              <div className={styles.popupHeader}>
                <label className="ds-label">Search {label}
                  <input ref={search} type="search" className="ds-control" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
                </label>
                <Button variant="quiet" icon="close" aria-label="Close filter options" onClick={() => setExpanded(false)}>Close filter options</Button>
              </div>
              <div className={styles.popupOptions}>
                <div className={styles.letters}>
                {letters.map((letter) => (
                  <section key={letter} aria-label={`${label} starting with ${letter}`}>
                    <h3>{letter}</h3>
                    {matches.filter(({ label: text }) => facetInitial(text) === letter).map(choice)}
                  </section>
                ))}
                </div>
                {!matches.length && <p role="status">No matching options.</p>}
              </div>
            </div>
        </>
      )}
    </fieldset>
  )
}
