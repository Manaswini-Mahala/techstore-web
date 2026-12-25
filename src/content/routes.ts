import { productSources } from '../domain/config/product-sources.js'

export const catalogueScopes = Object.freeze([
  { id: 'dummyjson', label: 'DummyJSON', home: productSources.dummyjson.homepagePath },
  { id: 'local', label: 'Local', home: productSources.local.homepagePath },
] as const)

const commercePages = [
  ['checkout', 'Checkout'],
  ['payment', 'Payment'],
  ['order-confirmation', 'Order confirmation'],
] as const

export const pendingRoutes = [
  ...catalogueScopes.flatMap(({ id }) => commercePages.map(([step, title]) => ({
    path: `${productSources[id].commercePrefix}/${step}`,
    title,
    scope: id,
  }))),
  ...[
    ['/account/profile', 'Customer profile'],
    ['/account/addresses', 'Saved addresses'],
    ['/account/orders', 'Order history and detail'],
    ['/account/returns', 'Return history'],
    ['/account/return-request', 'Return request'],
  ].map(([path, title]) => ({ path, title, scope: 'account / configured catalogue' })),
] as const
