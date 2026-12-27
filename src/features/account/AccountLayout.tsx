import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useAuthState } from '../../hooks/useAuthState'
import { Button } from '../../components/Button/Button'
import { buildSharedSourceUrl } from '../../domain/config/shared-route-source.js'
import styles from './Account.module.scss'

export function AccountLayout({ children }: { readonly children: ReactNode }) {
  const runtime = useRuntime()
  const auth = useAuthState()
  const [expanded, setExpanded] = useState(false)
  return <div className={styles.layout}>
    <aside className={styles.sidebar}>
      <h2>My Account</h2><p>Hi, {auth.customer?.fullName}</p>
      <Button variant="outline" className={styles.menu} aria-expanded={expanded} aria-controls="account-navigation"
        onClick={() => setExpanded(!expanded)}>Account navigation</Button>
      <nav id="account-navigation" aria-label="My account" className={styles.navigation} data-expanded={expanded}>
        {runtime.configuration.accountNavigation.map((item) => <NavLink key={item.id}
          to={buildSharedSourceUrl(item.path, runtime.configuration.catalogue.source)}
          onClick={() => setExpanded(false)}>{item.label}</NavLink>)}
      </nav>
    </aside>
    <div className={styles.content}>{children}</div>
  </div>
}
