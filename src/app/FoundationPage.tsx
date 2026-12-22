import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button/Button'
import { catalogueScopes, pendingRoutes } from '../content/routes'
import styles from './FoundationPage.module.css'

export function FoundationPage() {
  const [selected, setSelected] = useState(false)
  return (
    <>
      <section className={styles.hero} aria-labelledby="foundation-title">
        <p className={styles.eyebrow}>TECHSTORE / STANDALONE FOUNDATION</p>
        <h1 id="foundation-title">A familiar store.<br />An independent foundation.</h1>
        <p className={styles.introduction}>
          React, existing design tokens and verified domain logic.
          No EDS runtime, customer API connections or live commerce.
        </p>
        <span className={styles.status}>Foundation ready. Product listing is pending.</span>
      </section>
      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="design-title">
          <h2 id="design-title">Design foundation</h2>
          <p>Local Roboto fonts, shared colour tokens, accessible controls and scoped styles.</p>
          <div className={styles.controls}>
            <Button aria-pressed={selected} onClick={() => setSelected(!selected)}>
              {selected ? 'Preview selected' : 'Select preview'}
            </Button>
            <Button variant="outline" disabled>Not available yet</Button>
            <Button loading loadingLabel="Loading preview..." />
          </div>
          <p className={styles.caption}>This interaction changes only local presentation state.</p>
        </section>
        <section className={styles.panel} aria-labelledby="scopes-title">
          <h2 id="scopes-title">Two catalogue scopes</h2>
          <p>Existing local and DummyJSON identities are preserved for future migration.</p>
          <ul className={styles.scopeList}>
            {catalogueScopes.map((scope) => (
              <li key={scope.id}>
                <strong>{scope.label}</strong>
                <span>Product listing pending</span>
                {scope.id === 'local' && <Link to={scope.home}>View route status</Link>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className={styles.routes} aria-labelledby="routes-title">
        <h2 id="routes-title">Migration route map</h2>
        <p>Routes below identify intended screens only. None performs customer operations.</p>
        <ul className={styles.routeList}>
          {pendingRoutes.map(({ path, title }) => (
            <li key={path}><Link to={path}>{title}</Link><code>{path}</code><span>Pending</span></li>
          ))}
        </ul>
      </section>
    </>
  )
}
