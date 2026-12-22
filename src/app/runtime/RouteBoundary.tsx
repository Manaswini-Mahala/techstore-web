import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useRuntime } from './runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useAppState } from '../../hooks/useAppState'
import { readProductRoute, readCommerceRoute } from '../../domain/utils/product-navigation.js'
import { resolveAccessPolicy } from '../../domain/config/access-policy.js'
import { buildAuthModeUrl } from '../../domain/utils/auth-navigation.js'
import { NotFoundPage } from '../NotFoundPage'

export function RouteBoundary({ children }: { children: ReactNode }) {
  const runtime = useRuntime()
  const location = useLocation()
  const app = useAppState()
  const access = useExternalStore(runtime.accessState)
  const input = new URL(`${location.pathname}${location.search}${location.hash}`, window.location.origin)
  const metadata = { count: 1, value: runtime.configuration.catalogue.source }
  const policy = resolveAccessPolicy(input.href, metadata)
  if (input.pathname === '/product') {
    const route = readProductRoute(input)
    if (route.status !== 'selected') return <NotFoundPage />
    if (route.source !== metadata.value) return <ScopeBoundary href={`${input.pathname}${input.search}`} />
    if (app.status === 'ready' && !app.products.some(({ id }) => id === route.productId)) {
      return <NotFoundPage />
    }
    if (app.status === 'error') return <p role="alert">The catalogue is unavailable. Product existence cannot be verified.</p>
    if (app.status !== 'ready') return <p role="status">Checking product...</p>
  }
  const commercePath = /^\/(?:local\/)?(?:cart|checkout|payment|order-confirmation)$/.test(input.pathname)
  if (commercePath) {
    const expected = input.pathname.startsWith('/local/') ? 'local' : 'dummyjson'
    if (readCommerceRoute(input, { count: 1, value: expected }).status !== 'selected') return <NotFoundPage />
    if (expected !== metadata.value) return <ScopeBoundary href={`${input.pathname}${input.search}`} />
  }
  if ((input.pathname === '/local' || input.pathname === '/local/') && metadata.value !== 'local') {
    return <ScopeBoundary href={`${input.pathname}${input.search}`} />
  }
  if (input.pathname === '/' && metadata.value !== 'dummyjson') {
    return <ScopeBoundary href={`${input.pathname}${input.search}`} />
  }
  if (policy.kind === 'invalid') return <NotFoundPage />
  if (policy.kind === 'protected') {
    if (access.kind === 'signin-required') {
      const destination = buildAuthModeUrl('login', `${input.pathname}${input.search}`, input.href)
      return <Navigate to={destination} replace />
    }
    if (access.kind === 'unavailable') {
      return <section><h1>Protected page unavailable</h1><p role="alert">Your session could not be verified. No protected content or customer operations are available.</p></section>
    }
    if (access.kind !== 'allowed' || runtime.access.policy.kind !== 'protected'
      || runtime.access.policy.source !== policy.source || runtime.access.policy.step !== policy.step) {
      return <p role="status">Checking your session...</p>
    }
  }
  return children
}

function ScopeBoundary({ href }: { href: string }) {
  return <section><h1>Catalogue reload required</h1><p>A catalogue source is fixed for this document. Switching sources requires a full page load.</p><a href={href}>Reload with this catalogue</a></section>
}
