import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { buildSharedSourceUrl } from '../../domain/config/shared-route-source.js'
import { returnRequestUrl, returnHistoryUrl } from '../../domain/config/returns.js'
import { AccountLayout } from '../account/AccountLayout'
import { OrderHistoryView } from './OrderHistoryView'
import { OrderDetailsView } from './OrderDetailsView'

export function OrdersPage() {
  const runtime = useRuntime()
  const location = useLocation()
  const navigate = useNavigate()
  const value = useExternalStore(runtime.orders)
  const id = new URLSearchParams(location.search).get('orderId')
  const source = runtime.configuration.catalogue.source
  const destination = (path: string) => buildSharedSourceUrl(path, source)
  useEffect(() => runtime.orders.acquire(), [runtime])
  useEffect(() => { void runtime.orders.select(id) }, [runtime, id, value.owner])
  const select = (orderId: string | null) => { void navigate(destination(`/account/orders${orderId ? `?orderId=${orderId}` : ''}`)) }
  return <AccountLayout><OrderHistoryView value={value} formatMoney={runtime.formatMoney} onQuery={runtime.orders.setQuery}
    onRetry={() => { void runtime.orders.load() }} onSelect={select}>
    {value.selectedId && (value.detail ? <OrderDetailsView detail={value.detail} formatMoney={runtime.formatMoney}
      onBack={() => select(null)} onReturn={() => { void navigate(destination(returnRequestUrl(value.selectedId))) }}
      onReturnDetails={(returnId) => { void navigate(destination(returnHistoryUrl(returnId))) }} />
      : <section><Button variant="outline" onClick={() => select(null)}>Back to Orders</Button>
        {value.detailStatus === 'error' ? <><p role="alert">Order details could not be loaded.</p>
          <Button variant="outline" onClick={() => { void runtime.orders.retryDetail() }}>Retry details</Button></>
          : <div role="status" aria-label="Loading order details"><Skeleton shape="line" /></div>}</section>)}
  </OrderHistoryView></AccountLayout>
}
