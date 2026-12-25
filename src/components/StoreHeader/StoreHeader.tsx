import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import type { ProductSource } from '../../domain/models/product'
import { Button } from '../Button/Button'
import { Dialog } from '../Dialog/Dialog'
import { StateIcon } from '../StateIcon/StateIcon'
import styles from './StoreHeader.module.scss'

export interface StoreHeaderProps {
  readonly source: ProductSource
  readonly navigation: readonly {
    readonly path: string
    readonly label: string
    readonly source: ProductSource | null
    readonly count?: number
  }[]
  readonly sessionAction?: {
    readonly pending: boolean
    readonly label: string
    readonly onActivate: () => void
  }
  readonly sessionError?: string
}

export function StoreHeader({ source, navigation, sessionAction, sessionError }: StoreHeaderProps) {
  const location = useLocation()
  const [menu, setMenu] = useState({ location: location.key, open: false })
  const brand = useRef<HTMLAnchorElement>(null)
  const wasOpen = useRef(false)
  const menuId = useId()
  if (menu.location !== location.key) setMenu({ location: location.key, open: false })

  useEffect(() => {
    const desktop = window.matchMedia('(width >= 900px)')
    const closed = wasOpen.current && !menu.open
    wasOpen.current = menu.open
    if (!menu.open) {
      if (closed && desktop.matches) brand.current?.focus({ preventScroll: true })
      return
    }
    const closeOnDesktop = () => {
      if (!desktop.matches) return
      setMenu((previous) => ({ ...previous, open: false }))
    }
    desktop.addEventListener('change', closeOnDesktop)
    closeOnDesktop()
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [menu.open])

  const links = navigation.map(({ path, label, count, source: destinationSource }) => (
    <NavLink key={path} to={path} end={path === '/'}
      aria-label={count !== undefined ? label : undefined}
      aria-description={count !== undefined ? `${count} saved items` : undefined}
      reloadDocument={destinationSource !== null && destinationSource !== source}
      onClick={() => setMenu((previous) => ({ ...previous, open: false }))}>{label}
      {count !== undefined && <span aria-hidden="true">&nbsp;({count})</span>}</NavLink>
  ))
  const action = sessionAction && <Button variant="quiet" loading={sessionAction.pending}
    onClick={sessionAction.onActivate}>{sessionAction.label}</Button>

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Button className={styles.toggle} variant="quiet" aria-label="Open navigation"
          aria-haspopup="dialog" aria-controls={menuId} aria-expanded={menu.open}
          onClick={() => setMenu({ location: location.key, open: true })}>
          <StateIcon kind="menu" active={menu.open} />
        </Button>
        <Link ref={brand} className={styles.brand} to={source === 'local' ? '/local/' : '/'} aria-label="TechStore home">
          <img src="/icons/laptop.svg" width="32" height="32" alt="" />
          TechStore
        </Link>
        <nav className={styles.navigation} aria-label="Main navigation">{links}{action}</nav>
      </div>
      {sessionError && <p className={styles.error} role="alert">{sessionError}</p>}
      <Dialog id={menuId} open={menu.open} title="Navigation" size="fullscreen"
        onClose={() => setMenu((previous) => ({ ...previous, open: false }))}>
        <nav className={styles.mobileNavigation} aria-label="Main navigation">{links}{action}</nav>
      </Dialog>
    </header>
  )
}
