import { useRuntime } from '../app/runtime/runtime-context'
import { useExternalStore } from './useExternalStore'

export function useAppState() {
  const { state } = useRuntime()
  return useExternalStore({ subscribe: state.subscribe, getSnapshot: state.getState })
}
