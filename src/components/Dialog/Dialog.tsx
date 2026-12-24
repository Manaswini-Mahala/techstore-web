import { useEffect, useEffectEvent, useId, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Button } from '../Button/Button'
import styles from './Dialog.module.scss'

export interface DialogProps {
  readonly id?: string
  readonly open: boolean
  readonly title: string
  readonly description?: string
  readonly size?: 'regular' | 'fullscreen' | 'sheet' | 'viewer'
  readonly footer?: ReactNode
  readonly headerStatus?: string
  readonly initialFocusRef?: RefObject<HTMLElement | null>
  readonly onClose: () => void
  readonly children: ReactNode
}

const dismissEvent = 'techstore-dialog-dismiss'
const focusableSelector = 'button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]'

function canFocus(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && element.isConnected && !element.matches(':disabled')
    && !element.closest('[hidden], [inert]') && element.getClientRects().length > 0
}

export function Dialog({ id, open, title, description, size = 'regular', footer, headerStatus, initialFocusRef, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const notifyClose = useEffectEvent(onClose)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    const doc = dialog.ownerDocument

    doc.querySelectorAll<HTMLDialogElement>('dialog[data-techstore-dialog]').forEach((other) => {
      if (other !== dialog && other.open) other.dispatchEvent(new Event(dismissEvent))
    })
    if (doc.querySelector('dialog:modal')) {
      throw new Error('Close the existing modal before opening a TechStore dialog.')
    }

    const returnFocus = doc.activeElement
    const previousOverflow = doc.documentElement.style.overflow
    let active = true

    function release(restoreFocus: boolean) {
      if (!active) return
      active = false
      if (dialog?.open) dialog.close()
      doc.documentElement.style.overflow = previousOverflow
      if (restoreFocus && canFocus(returnFocus)) returnFocus.focus({ preventScroll: true })
    }

    function requestClose(restoreFocus = true) {
      release(restoreFocus)
      notifyClose()
    }

    function cancel(event: Event) {
      event.preventDefault()
      requestClose()
    }

    function closed() {
      if (!dialog?.open && active) requestClose()
    }

    function coordinatedClose() {
      requestClose(false)
    }

    function trapFocus(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !dialog) return
      const controls = [...dialog.querySelectorAll<HTMLElement>(focusableSelector)]
        .filter((element) => canFocus(element) && element.tabIndex >= 0)
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (!first) {
        event.preventDefault()
        dialog.focus()
      } else if (event.shiftKey && (doc.activeElement === first || doc.activeElement === dialog)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && (doc.activeElement === last || doc.activeElement === dialog)) {
        event.preventDefault()
        first.focus()
      }
    }

    doc.documentElement.style.overflow = 'hidden'
    try {
      dialog.showModal()
      if (canFocus(initialFocusRef?.current ?? null)) initialFocusRef?.current?.focus()
    } catch (error) {
      release(false)
      throw error
    }
    dialog.addEventListener('cancel', cancel)
    dialog.addEventListener('close', closed)
    dialog.addEventListener('keydown', trapFocus)
    dialog.addEventListener(dismissEvent, coordinatedClose)

    return () => {
      dialog.removeEventListener('cancel', cancel)
      dialog.removeEventListener('close', closed)
      dialog.removeEventListener('keydown', trapFocus)
      dialog.removeEventListener(dismissEvent, coordinatedClose)
      release(true)
    }
  }, [open, initialFocusRef])

  return (
    <dialog
      id={id}
      ref={dialogRef}
      className={styles.dialog}
      data-size={size}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      data-techstore-dialog=""
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        {headerStatus && <p className={styles.headerStatus} role="status" aria-atomic="true">{headerStatus}</p>}
        <Button variant={size === 'fullscreen' || size === 'viewer' ? 'neutral' : 'quiet'} className={styles.close} aria-label={`Close ${title}`} onClick={() => onClose()}>
          <span className={styles.closeIcon} aria-hidden="true" />
        </Button>
      </div>
      <div className={styles.body}>
        {description && <p id={descriptionId} className={styles.description}>{description}</p>}
        {children}
      </div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </dialog>
  )
}
