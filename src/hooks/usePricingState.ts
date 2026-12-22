import { useRuntime } from '../app/runtime/runtime-context'
import { useExternalStore } from './useExternalStore'

export function usePricingState() {
  return useExternalStore(useRuntime().pricingState)
}
