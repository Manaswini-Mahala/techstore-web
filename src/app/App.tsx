import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { pendingRoutes } from '../content/routes'
import { AppLayout } from './layouts/AppLayout'
import { DiscoveryPage } from '../features/discovery/DiscoveryPage'
import { ProductDetailPage } from '../features/product/ProductDetailPage'
import { PendingPage } from './PendingPage'
import { NotFoundPage } from './NotFoundPage'
import { RouterRuntime } from './runtime/RouterRuntime'
import { RouteBoundary } from './runtime/RouteBoundary'
import { AuthenticationPage } from '../features/authentication/AuthenticationPage'
import { authRoutes } from '../domain/config/auth-forms.js'
import type { AuthenticationMode } from '../features/authentication/AuthenticationView'
import { CartPage } from '../features/cart/CartPage'
import { WishlistPage } from '../features/wishlist/WishlistPage'
import { CheckoutPage } from '../features/checkout/CheckoutPage'
import { OrderConfirmationPage } from '../features/checkout/OrderConfirmationPage'
import { ProfilePage } from '../features/account/ProfilePage'
import { AddressesPage } from '../features/account/AddressesPage'
import { OrdersPage } from '../features/orders/OrdersPage'
import { ReturnsPage } from '../features/returns/ReturnsPage'

export function App() {
  return (
    <BrowserRouter>
      <RouterRuntime />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<RouteBoundary><DiscoveryPage /></RouteBoundary>} />
          <Route path="/local" element={<RouteBoundary><DiscoveryPage /></RouteBoundary>} />
          <Route path="/product" element={<RouteBoundary><ProductDetailPage /></RouteBoundary>} />
          <Route path="/cart" element={<RouteBoundary><CartPage /></RouteBoundary>} />
          <Route path="/local/cart" element={<RouteBoundary><CartPage /></RouteBoundary>} />
          <Route path="/account/wishlist" element={<RouteBoundary><WishlistPage /></RouteBoundary>} />
          <Route path="/account/profile" element={<RouteBoundary><ProfilePage /></RouteBoundary>} />
          <Route path="/account/addresses" element={<RouteBoundary><AddressesPage /></RouteBoundary>} />
          <Route path="/account/orders" element={<RouteBoundary><OrdersPage /></RouteBoundary>} />
          <Route path="/account/returns" element={<RouteBoundary><ReturnsPage /></RouteBoundary>} />
          <Route path="/account/return-request" element={<RouteBoundary><ReturnsPage request /></RouteBoundary>} />
          {['', '/local'].flatMap((prefix) => [
            <Route key={`${prefix}/checkout`} path={`${prefix}/checkout`} element={<RouteBoundary><CheckoutPage /></RouteBoundary>} />,
            <Route key={`${prefix}/payment`} path={`${prefix}/payment`} element={<RouteBoundary><CheckoutPage payment /></RouteBoundary>} />,
            <Route key={`${prefix}/order-confirmation`} path={`${prefix}/order-confirmation`} element={<RouteBoundary><OrderConfirmationPage /></RouteBoundary>} />,
          ])}
          {(Object.entries(authRoutes) as [AuthenticationMode, string][]).map(([mode, path]) => (
            <Route key={path} path={path} element={<RouteBoundary><AuthenticationPage key={mode} mode={mode} /></RouteBoundary>} />
          ))}
          {pendingRoutes.filter(({ path }) => !Object.values(authRoutes).some((route) => route === path)
            && !/^\/(?:local\/)?(?:checkout|payment|order-confirmation)$/.test(path)).map(({ path, title, scope }) => (
            <Route key={path} path={path} element={<RouteBoundary><PendingPage title={title} scope={scope} /></RouteBoundary>} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
