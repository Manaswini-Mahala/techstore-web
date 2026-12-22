import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import styles from './AppLayout.module.css'
import { useRuntime } from '../runtime/runtime-context'
import { RuntimeStatus } from '../runtime/RuntimeStatus'

export function AppLayout() {
  const { pathname, search } = useLocation()
  const main = useRef<HTMLElement>(null)
  const { configuration } = useRuntime()

  useEffect(() => {
    main.current?.focus({ preventScroll: true })
  }, [pathname, search])

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} to="/" reloadDocument={configuration.catalogue.source !== 'dummyjson'} aria-label="TechStore foundation home">
            <img src="/icons/laptop.svg" width="32" height="32" alt="" />
            TechStore
          </Link>
          <nav className={styles.navigation} aria-label="Main navigation">
            {configuration.navigation.map(({ path, label, source }) => (
              <NavLink key={path} to={path} end={path === '/'} reloadDocument={source !== null && source !== configuration.catalogue.source}>{label}</NavLink>
            ))}
          </nav>
          <span className={styles.badge}>Phase 3</span>
        </div>
      </header>
      <main className={styles.main} id="main" ref={main} tabIndex={-1}>
        <Outlet />
        <RuntimeStatus />
      </main>
      <footer className={styles.footer}>
        Independent frontend foundation. Commerce features are pending migration.
      </footer>
    </div>
  )
}
