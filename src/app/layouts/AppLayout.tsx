import { Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import styles from './AppLayout.module.scss'
import { useRuntime } from '../runtime/runtime-context'
import { StoreHeader } from '../../components/StoreHeader/StoreHeader'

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
      <StoreHeader source={configuration.catalogue.source} navigation={configuration.navigation} />
      <main className={styles.main} id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        TechStore
      </footer>
    </div>
  )
}
