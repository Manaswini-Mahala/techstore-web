import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { pendingRoutes } from '../content/routes'
import { AppLayout } from './layouts/AppLayout'
import { DiscoveryPage } from '../features/discovery/DiscoveryPage'
import { ProductDetailPage } from '../features/product/ProductDetailPage'
import { PendingPage } from './PendingPage'
import { NotFoundPage } from './NotFoundPage'
import { RouterRuntime } from './runtime/RouterRuntime'
import { RouteBoundary } from './runtime/RouteBoundary'

export function App() {
  return (
    <BrowserRouter>
      <RouterRuntime />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<RouteBoundary><DiscoveryPage /></RouteBoundary>} />
          <Route path="/local" element={<RouteBoundary><DiscoveryPage /></RouteBoundary>} />
          <Route path="/product" element={<RouteBoundary><ProductDetailPage /></RouteBoundary>} />
          {pendingRoutes.map(({ path, title, scope }) => (
            <Route key={path} path={path} element={<RouteBoundary><PendingPage title={title} scope={scope} /></RouteBoundary>} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
