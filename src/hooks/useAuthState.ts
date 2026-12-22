import { useRuntime } from '../app/runtime/runtime-context'
import { useExternalStore } from './useExternalStore'

export function useAuthState() {
  return useExternalStore(useRuntime().identity)
}
