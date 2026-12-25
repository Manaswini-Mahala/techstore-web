import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '../../src/app/App'
import { RuntimeContext } from '../../src/app/runtime/runtime-context'
import { createRuntime } from '../../src/app/runtime/create-runtime'
import { createConfiguration } from '../../src/app/runtime/configuration'
import createCurrency from '../../src/domain/services/currency-service.js'
import type { Product, ProductSource } from '../../src/domain/models/product'
import '../../src/styles/tokens.scss'
import '../../src/styles/fonts.scss'
import '../../src/styles/base.scss'

export async function mount(source: ProductSource, products: readonly Product[]) {
  const now = Date.now()
  const currency = createCurrency({ rateCache: { loadRates: async () => [{
    base: 'USD', target: 'INR', rate: 90, provider: 'synthetic', asOf: new Date(now).toISOString().slice(0, 10),
    fetchedAt: now, expiresAt: now + 600000,
  }] } })
  const runtime = createRuntime({
    configuration: createConfiguration({ catalogueSource: source, currency: 'INR',
      customerApiEnabled: true, customerApiOrigin: 'http://localhost:3003' }, location.href),
    document, services: { currency, catalogue: {
      loadProducts: async () => products, refreshProducts: async () => products,
      getProductById: async (id) => products.find((product) => product.id === id) ?? null,
    } },
  })
  const container = document.getElementById('root')
  if (!container) throw new Error('Isolated application root is missing.')
  const root = createRoot(container)
  const started = runtime.start()
  root.render(React.createElement(React.StrictMode, null,
    React.createElement(RuntimeContext, { value: runtime }, React.createElement(App))))
  await started
  return { runtime, dispose() { root.unmount(); runtime.dispose() } }
}
