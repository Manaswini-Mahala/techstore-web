import { useLayoutEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from './runtime-context'

export function RouterRuntime() {
  const runtime = useRuntime()
  const navigate = useNavigate()
  const location = useLocation()
  useLayoutEffect(() => runtime.connectNavigation((destination, replace) => {
    void navigate(destination, { replace })
  }), [runtime, navigate])
  useLayoutEffect(() => {
    if (location.pathname !== '/reset-password') runtime.clearResetToken()
    const url = new URL(`${location.pathname}${location.search}${location.hash}`, window.location.origin)
    void runtime.access.setRoute(url.href)
    runtime.orderContext.setRoute(url.href)
  }, [runtime, location.pathname, location.search, location.hash])
  return null
}
