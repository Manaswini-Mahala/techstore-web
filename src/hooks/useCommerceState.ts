import { useRuntime } from '../app/runtime/runtime-context'
import { useExternalStore } from './useExternalStore'

export function useCommerceState() {
  return useExternalStore(useRuntime().commerceState)
}
