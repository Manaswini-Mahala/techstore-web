import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.scss'
import './styles/fonts.scss'
import './styles/base.scss'
import { App } from './app/App'
import './domain/reset-token-bootstrap.js'
import { developmentConfiguration } from './app/runtime/configuration'
import { createRuntime } from './app/runtime/create-runtime'
import { RuntimeContext } from './app/runtime/runtime-context'
import { BrowserRouter } from 'react-router-dom'
import { NotFoundPage } from './app/NotFoundPage'
import { isSharedSourceRoute, readSharedRouteSource } from './domain/config/shared-route-source.js'

const root = document.getElementById('root')
if (!root) throw new Error('TechStore application root is missing.')

const reactRoot = createRoot(root)
const location = new URL(window.location.href)
if (isSharedSourceRoute(location) && readSharedRouteSource(location).status === 'invalid') {
  reactRoot.render(<BrowserRouter><NotFoundPage /></BrowserRouter>)
  if (import.meta.hot) import.meta.hot.dispose(() => reactRoot.unmount())
} else {
  const runtime = createRuntime({ configuration: developmentConfiguration(window.location.href), document })
  void runtime.start()
  reactRoot.render(
    <StrictMode>
      <RuntimeContext value={runtime}><App /></RuntimeContext>
    </StrictMode>,
  )
  if (import.meta.hot) import.meta.hot.dispose(() => { reactRoot.unmount(); runtime.dispose() })
}
