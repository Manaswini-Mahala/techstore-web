import createProductDetailContext from '../../domain/controllers/product-detail-context.js'
import { createStableStore } from '../../app/runtime/stable-store'
import type { AppRuntime } from '../../app/runtime/create-runtime'

export function createProductDetail(runtime: AppRuntime, url: string) {
  const context = createProductDetailContext({
    store: runtime.state, pricing: runtime.pricingState, url,
    readSource: () => ({ count: 1, value: runtime.configuration.catalogue.source }),
  })
  const store = createStableStore(context)
  return Object.freeze({
    ...store,
    selectVariant: context.selectVariant,
    retry: context.retry,
    connect() { store.connect(); context.connect() },
    dispose() { store.dispose(); context.dispose() },
  })
}
