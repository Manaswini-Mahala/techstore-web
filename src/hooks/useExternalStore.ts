import { useSyncExternalStore } from 'react'

export interface ExternalStore<Snapshot> {
  subscribe: (notify: () => void) => () => void
  getSnapshot: () => Snapshot
}

export function useExternalStore<Snapshot>(store: ExternalStore<Snapshot>): Snapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
