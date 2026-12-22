import { useAppState } from '../../hooks/useAppState'
import { useAuthState } from '../../hooks/useAuthState'
import { useCommerceState } from '../../hooks/useCommerceState'
import { usePricingState } from '../../hooks/usePricingState'
import { useRuntime } from './runtime-context'

export function RuntimeStatus() {
  const app = useAppState()
  const auth = useAuthState()
  const commerce = useCommerceState()
  const pricing = usePricingState()
  const { configuration } = useRuntime()
  return (
    <aside aria-label="Application runtime">
      <h2>{configuration.pages.foundation.heading}</h2>
      <p>{configuration.pages.foundation.description}</p>
      <dl>
        <dt>Catalogue</dt><dd data-testid="catalogue-status">{configuration.catalogue.source}: {app.status} ({app.products.length} products)</dd>
        <dt>Display prices</dt><dd data-testid="pricing-status">{configuration.currency}: {pricing.status}{pricing.status === 'error' ? ' - Prices are unavailable.' : ''}</dd>
        <dt>Customer API</dt><dd>{configuration.customerApi.enabled ? 'Local synthetic backend enabled' : 'Disabled; no customer API requests'}</dd>
        <dt>Authentication / commerce</dt><dd>{auth.status} / {commerce.mode}</dd>
      </dl>
      {app.error && <p role="alert">{app.error.message}</p>}
    </aside>
  )
}
