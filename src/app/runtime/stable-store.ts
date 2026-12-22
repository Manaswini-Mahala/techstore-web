export interface SnapshotSource<Value> {
  getSnapshot(): Value
  subscribe(listener: (value: Value) => void): () => void
}

// Keep render-time reads pure even when a legacy getter checks expiry.
export function createStableStore<Value>(source: SnapshotSource<Value>) {
  let snapshot = source.getSnapshot()
  const listeners = new Set<() => void>()
  let disconnect: (() => void) | undefined
  return Object.freeze({
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    connect() {
      if (disconnect) return
      disconnect = source.subscribe((value) => {
        if (Object.is(snapshot, value)) return
        snapshot = value
        for (const listener of [...listeners]) if (listeners.has(listener)) listener()
      })
    },
    dispose() {
      disconnect?.()
      disconnect = undefined
      listeners.clear()
    },
  })
}
