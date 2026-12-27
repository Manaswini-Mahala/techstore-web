import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useToast } from '../../components/Toast/toast-context'
import { buildSharedSourceUrl } from '../../domain/config/shared-route-source.js'
import { returnRequestUrl, returnHistoryUrl } from '../../domain/config/returns.js'
import type { ReturnDetails, ReturnEligibility } from '../../domain/models/returns'
import { AccountLayout } from '../account/AccountLayout'
import { ReturnHistoryView } from './ReturnHistoryView'
import { ReturnRequestView } from './ReturnRequestView'
import { useDraftGuard } from '../account/useDraftGuard'

export function ReturnsPage({ request = false }: { readonly request?: boolean }) {
  const runtime = useRuntime()
  const value = useExternalStore(runtime.returnState)
  useEffect(() => runtime.returns.acquire(), [runtime])
  return <AccountLayout><ReturnContent key={JSON.stringify([value.owner, request])} request={request} /></AccountLayout>
}

function ReturnContent({ request }: { readonly request: boolean }) {
  const runtime = useRuntime()
  const value = useExternalStore(runtime.returnState)
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const [requests, setRequests] = useState<Readonly<Record<string, ReturnDetails>>>({})
  const [orders, setOrders] = useState<Readonly<Record<string, ReturnEligibility>>>({})
  const [errors, setErrors] = useState<readonly string[]>([])
  const [retry, setRetry] = useState(0)
  const requestReads = useRef(new Map<string, Promise<ReturnDetails | null>>())
  const orderReads = useRef(new Map<string, Promise<ReturnEligibility | null>>())
  const id = new URLSearchParams(location.search).get(request ? 'orderId' : 'returnId')
  const history = value.history.data
  const selectedOrder = value.details.data?.orderId
  const source = runtime.configuration.catalogue.source
  const historyUrl = (returnId?: string) => buildSharedSourceUrl(returnHistoryUrl(returnId ?? null), source)
  useDraftGuard(request && value.draft.items.length > 0 && value.submission.status === 'idle')
  useEffect(() => {
    if (!value.owner) return
    if (request) {
      if (id && value.draft.orderId !== id && value.recovery.status === 'clear' && value.submission.status === 'idle') {
        void runtime.returns.selectOrder(id).catch((error: unknown) => console.error('RETURN_ROUTE_SELECTION_FAILED', error))
      }
    } else if (id !== value.selectedReturnId) void runtime.returns.selectReturn(id)
  }, [runtime, request, id, value.owner, value.draft.orderId, value.recovery.status, value.submission.status, value.selectedReturnId])
  useEffect(() => {
    if (request || !value.owner) return
    let active = true
    const fail = (identity: string, error: unknown) => {
      console.error('RETURN_HISTORY_PRESENTATION_FAILED', error)
      if (active) setErrors((previous) => [...new Set([...previous, identity])])
    }
    const readOrder = async (orderId: string) => {
      try {
        let read = orderReads.current.get(orderId)
        if (!read) {
          read = runtime.returns.readOrder(orderId)
          orderReads.current.set(orderId, read)
        }
        const result = await read
        if (active && result) setOrders((previous) => ({ ...previous, [orderId]: result }))
      } catch (error) { fail(orderId, error) }
    }
    for (const entry of history?.returns ?? []) {
      const key = JSON.stringify(entry)
      let read = requestReads.current.get(key)
      if (!read) {
        read = runtime.returns.readReturn(entry.returnId)
        requestReads.current.set(key, read)
      }
      void read.then((result) => {
        if (active && result) setRequests((previous) => ({ ...previous, [entry.returnId]: result }))
      }, (error: unknown) => fail(entry.returnId, error))
    }
    const ids = new Set((history?.returns ?? []).map((entry) => entry.orderId))
    if (selectedOrder) ids.add(selectedOrder)
    for (const orderId of ids) void readOrder(orderId)
    return () => { active = false }
  }, [runtime, request, history, selectedOrder, value.owner, retry])
  const onHistory = (returnId?: string) => { void navigate(historyUrl(returnId)) }
  if (request) return <ReturnRequestView key={JSON.stringify([value.owner, value.draft.step])} value={value}
    commands={{ ...runtime.returns, submit: async () => {
      const owner = runtime.returns.getSnapshot().owner
      const result = await runtime.returns.submit()
      if (result && runtime.returns.getSnapshot().owner === owner) toast?.notify({ message: 'Return request submitted. No money was moved.', tone: 'success' })
      return result
    } }} formatMoney={runtime.formatMoney} onCancel={() => onHistory()} onHistory={onHistory} />
  return <ReturnHistoryView value={value} requests={requests} orders={orders} errors={errors} formatMoney={runtime.formatMoney}
    onSelect={(returnId) => {
      if (returnId === value.selectedReturnId) void runtime.returns.selectReturn(returnId)
      else void navigate(historyUrl(returnId ?? undefined))
    }} onPage={(page) => { void runtime.returns.loadHistory(page) }}
    onRetry={() => {
      requestReads.current.clear(); orderReads.current.clear()
      setErrors([]); setRetry((previous) => previous + 1); void runtime.returns.loadHistory()
    }}
    onRequest={() => { void navigate(buildSharedSourceUrl(returnRequestUrl(), source)) }} />
}
