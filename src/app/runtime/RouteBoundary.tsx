import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useRuntime } from './runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { readProductRoute, readCommerceRoute } from '../../domain/utils/product-navigation.js'
import { resolveAccessPolicy } from '../../domain/config/access-policy.js'
import { buildAuthModeUrl } from '../../domain/utils/auth-navigation.js'
import { isSharedSourceRoute, readSharedRouteSource } from '../../domain/config/shared-route-source.js'
import { NotFoundPage } from '../NotFoundPage'

export function RouteBoundary({ children }: { children: ReactNode }) {
  const runtime = useRuntime()
  const location = useLocation()
  const access = useExternalStore(runtime.accessState)
  const input = new URL(`${location.pathname}${location.search}${location.hash}`, window.location.origin)
  const metadata = { count: 1, value: runtime.configuration.catalogue.source }
  const policy = resolveAccessPolicy(input.href, metadata)
  if (isSharedSourceRoute(input)) {
    const route = readSharedRouteSource(input)
    if (route.status === 'selected' && route.source && route.source !== metadata.value) {
      return <ScopeBoundary href={`${input.pathname}${input.search}`} />
    }
  }
  if (input.pathname === '/product') {
    const route = readProductRoute(input)
    if (route.status === 'selected' && route.source !== metadata.value) return <ScopeBoundary href={`${input.pathname}${input.search}`} />
    return children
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
      return <section><h1>Page unavailable</h1><p role="alert">Your session could not be verified. Account changes and purchases are unavailable.</p></section>
    }
    if (access.kind !== 'allowed' || runtime.access.policy.kind !== 'protected'
      || runtime.access.policy.source !== policy.source || runtime.access.policy.step !== policy.step) {
      return <p role="status">Checking your session...</p>
    }
  }
  return children
}

function ScopeBoundary({ href }: { href: string }) {
  return <section><h1>Refresh required</h1><p>Refresh the page to view these products.</p><a href={href}>Refresh page</a></section>
}
