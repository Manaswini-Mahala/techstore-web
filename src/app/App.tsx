import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { pendingRoutes } from '../content/routes'
import { AppLayout } from './layouts/AppLayout'
import { FoundationPage } from './FoundationPage'
import { PendingPage } from './PendingPage'
import { NotFoundPage } from './NotFoundPage'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<FoundationPage />} />
          {pendingRoutes.map(({ path, title, scope }) => (
            <Route key={path} path={path} element={<PendingPage title={title} scope={scope} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
