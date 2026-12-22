import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const { pathname, search } = useLocation()
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    main.current?.focus({ preventScroll: true })
  }, [pathname, search])

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} to="/" aria-label="TechStore foundation home">
            <img src="/icons/laptop.svg" width="32" height="32" alt="" />
            TechStore
          </Link>
          <nav className={styles.navigation} aria-label="Main navigation">
            <NavLink to="/" end>Foundation</NavLink>
            <NavLink to="/local/">Local catalogue</NavLink>
            <NavLink to="/account/profile">My account</NavLink>
          </nav>
          <span className={styles.badge}>Phase 2</span>
        </div>
      </header>
      <main className={styles.main} id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        Independent frontend foundation. Commerce features are pending migration.
      </footer>
    </div>
  )
}
