import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from './Toast'
import type { ToastNotice } from './Toast'
import { ToastContext } from './toast-context'
import styles from './Toast.module.scss'

interface Entry extends ToastNotice { readonly id: number; readonly scope: readonly unknown[] }
const emptyScope: readonly unknown[] = []

export function ToastProvider({ children, scope = emptyScope }: { readonly children: ReactNode; readonly scope?: readonly unknown[] }) {
  const [entries, setEntries] = useState<readonly Entry[]>([])
  const active = useRef(new Map<number, Entry>())
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const nextId = useRef(0)
  const pause = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])
  const dismiss = useCallback((id: number) => {
    pause(id)
    active.current.delete(id)
    setEntries([...active.current.values()])
  }, [pause])
  const resume = useCallback((id: number) => {
    const entry = active.current.get(id)
    if (!entry || timers.current.has(id)) return
    timers.current.set(id, setTimeout(() => dismiss(id), entry.tone === 'success' ? 5000 : 10000))
  }, [dismiss])
  const notify = useCallback((notice: ToastNotice) => {
    if (!notice.message.trim()
      || [...active.current.values()].some((entry) => entry.scope === scope && entry.message === notice.message && entry.tone === notice.tone)) return
    const id = ++nextId.current
    active.current.set(id, { ...notice, id, scope })
    setEntries([...active.current.values()])
    resume(id)
  }, [scope, resume])
  useEffect(() => {
    const owned = timers.current
    const notices = active.current
    return () => {
      for (const timer of owned.values()) clearTimeout(timer)
      owned.clear()
      notices.clear()
    }
  }, [scope])
  const api = useMemo(() => ({ notify }), [notify])
  return <ToastContext value={api}>
    {children}
    <section className={styles.stack} aria-label="Notifications">
      {entries.filter((entry) => entry.scope === scope).map((entry) => <Toast key={entry.id} {...entry}
        onDismiss={() => dismiss(entry.id)} onPause={() => pause(entry.id)} onResume={() => resume(entry.id)} />)}
    </section>
  </ToastContext>
}
