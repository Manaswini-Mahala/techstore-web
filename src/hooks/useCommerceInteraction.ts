import { useEffect, useRef, useState } from 'react'
import { useRuntime } from '../app/runtime/runtime-context'
import { useCommerceState } from './useCommerceState'
import createCommerceInteraction, { commerceInteractionScope, commerceResultSuffix } from '../domain/utils/commerce-interaction.js'
import { commerceFailureMessage, commerceMessages } from '../domain/config/commerce.js'
import { useToast } from '../components/Toast/toast-context'
import type { CommerceInteractionResult } from '../domain/models/commerce'

interface Feedback { readonly scope: readonly unknown[]; readonly message: string }
interface Confirmation { readonly scope: readonly unknown[]; readonly key: string; readonly status: 'success' | 'error' }
const emptyScope: readonly unknown[] = []

export function useCommerceInteraction(extraScope: readonly unknown[] = emptyScope) {
  const runtime = useRuntime()
  const commerce = useCommerceState()
  const toast = useToast()
  const commands = useRef<ReturnType<typeof createCommerceInteraction> | null>(null)
  const keys = useRef(new Set<string>())
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [pending, setPending] = useState<{ scope: readonly unknown[]; keys: readonly string[] } | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [confirmed, setConfirmed] = useState<Confirmation | null>(null)

  useEffect(() => {
    let active = true
    const getScope = () => [...commerceInteractionScope(runtime.state.getState()), ...extraScope]
    const interaction = createCommerceInteraction({
      isCurrent: () => active, getScope,
      changed: () => setPending({ scope: getScope(), keys: [...keys.current].filter(interaction.isPending) }),
      toast: { show: ({ message }) => setFeedback({ scope: getScope(), message }) },
    })
    commands.current = interaction
    const ownedKeys = keys.current
    return () => {
      active = false
      interaction.dispose()
      commands.current = null
      ownedKeys.clear()
      clearTimeout(timer.current)
    }
  }, [runtime, extraScope])

  const scope = [commerce.mode, commerce.owner, commerce.source, ...extraScope]
  const current = (value: { scope: readonly unknown[] } | null) => value?.scope.length === scope.length
    && value.scope.every((part, index) => part === scope[index])
  return {
    message: current(feedback) ? feedback?.message : '',
    status(key: string): 'idle' | 'pending' | 'success' | 'error' {
      return current(pending) && pending?.keys.includes(key) ? 'pending'
        : current(confirmed) && confirmed?.key === key ? confirmed.status : 'idle'
    },
    async run(key: string, action: () => Promise<CommerceInteractionResult>, message: string, fallbackFocus?: () => void) {
      const interaction = commands.current
      if (!interaction || interaction.isPending(key)) return undefined
      keys.current.add(key)
      clearTimeout(timer.current)
      setConfirmed(null)
      setFeedback(null)
      const control = document.activeElement
      const operationScope = [...commerceInteractionScope(runtime.state.getState()), ...extraScope]
      const result = await interaction.run(key, action, { notice: { message } })
      const nextScope = [...commerceInteractionScope(runtime.state.getState()), ...extraScope]
      if (commands.current !== interaction || operationScope.length !== nextScope.length
        || operationScope.some((part, index) => part !== nextScope[index])) return undefined
      if (result?.outcome !== 'committed' || result.changed) {
        toast?.notify({
          message: result?.outcome === 'committed' ? message + commerceResultSuffix(result)
            : result?.outcome === 'uncertain' ? commerceMessages.uncertain
              : result ? commerceFailureMessage(result.code) : commerceMessages.unavailable,
          tone: result?.outcome === 'committed' && result.refresh !== 'failed' && result.durability !== 'session-only' ? 'success'
            : result?.outcome === 'uncertain' || result?.outcome === 'committed' ? 'warning' : 'error',
        })
      }
      if (!interaction.isPending(key)) keys.current.delete(key)
      if (result?.outcome === 'committed' && result.changed && result.refresh !== 'failed') {
        setConfirmed({ key, status: 'success', scope: [...commerceInteractionScope(runtime.state.getState()), ...extraScope] })
        timer.current = setTimeout(() => setConfirmed(null), 900)
      } else if (!result || result.outcome === 'rejected') {
        setConfirmed({ key, status: 'error', scope: [...commerceInteractionScope(runtime.state.getState()), ...extraScope] })
        timer.current = setTimeout(() => setConfirmed(null), 900)
      }
      if (result?.outcome === 'committed' && result.changed && control && !control.isConnected
        && (document.activeElement === control || document.activeElement === document.body)) fallbackFocus?.()
      return result
    },
  }
}
