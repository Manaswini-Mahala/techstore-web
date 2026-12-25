import { Outlet, useLocation } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './AppLayout.module.scss'
import { useRuntime } from '../runtime/runtime-context'
import { StoreHeader } from '../../components/StoreHeader/StoreHeader'
import { useAuthState } from '../../hooks/useAuthState'
import { useAppState } from '../../hooks/useAppState'
import { buildAuthModeUrl } from '../../domain/utils/auth-navigation.js'
import { buildSharedSourceUrl } from '../../domain/config/shared-route-source.js'
import { buildCartUrl } from '../../domain/utils/product-navigation.js'
import { authLabels } from '../../domain/config/auth-forms.js'
import { AuthServiceError } from '../../domain/services/auth-service.js'
import { ToastProvider } from '../../components/Toast/ToastProvider'

export function AppLayout() {
  const { pathname, search } = useLocation()
  const main = useRef<HTMLElement>(null)
  const runtime = useRuntime()
  const { configuration } = runtime
  const auth = useAuthState()
  const app = useAppState()
  const [sessionError, setSessionError] = useState('')
  const source = configuration.catalogue.source
  const toastScope = useMemo(() => [auth.status, app.commerce.mode, app.commerce.owner, source],
    [auth.status, app.commerce.mode, app.commerce.owner, source])
  const account = buildSharedSourceUrl('/account/profile', source)
  const navigation = [
    configuration.navigation[0],
    { label: `Cart (${app.cart.reduce((total, entry) => total + entry.quantity, 0)})`, path: buildCartUrl(source), source },
    { label: 'Wishlist', count: auth.status === 'authenticated' ? app.wishlistIds.length : 0,
      path: buildSharedSourceUrl('/account/wishlist', source), source: null },
    {
      label: auth.status === 'anonymous' ? 'Sign in' : 'My account',
      path: auth.status === 'anonymous' ? buildAuthModeUrl('login', account, window.location.href) : account,
      source: null,
    },
  ]

  useEffect(() => {
    main.current?.focus({ preventScroll: true })
  }, [pathname, search])

  return (
    <ToastProvider scope={toastScope}><div className={styles.layout}>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <StoreHeader source={source} navigation={navigation} sessionError={sessionError}
        sessionAction={auth.status === 'authenticated' ? {
          label: 'Sign out', pending: auth.operation.phase === 'pending',
          onActivate: () => {
            setSessionError('')
            void runtime.authentication.logout().catch((error: unknown) => {
              if (!(error instanceof AuthServiceError)) console.error('Header session command failed.', error)
              setSessionError(error instanceof AuthServiceError && error.uncertain ? authLabels.uncertain : authLabels.failed)
            })
          },
        } : undefined} />
      <main className={styles.main} id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        TechStore
      </footer>
    </div></ToastProvider>
  )
}
