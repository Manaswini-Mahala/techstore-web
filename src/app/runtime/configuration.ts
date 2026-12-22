import contactFixture from '../../data/configuration/forms-da-contact.json' with { type: 'json' }
import addressFixture from '../../data/configuration/forms-da-address.json' with { type: 'json' }
import shippingFixture from '../../data/configuration/shipping-da-presentation.json' with { type: 'json' }
import { normalizeConfigurationDocuments } from '../../domain/forms/loader.js'
import { prepareContactSchema } from '../../domain/checkout/contact.js'
import { prepareAddressSchema } from '../../domain/checkout/address.js'
import { dialCountryOptions } from '../../domain/config/countries.js'
import { addressOptionProviders } from '../../domain/config/address-geography.js'
import { validateShippingPresentation } from '../../domain/config/shipping-presentation.js'
import { accountNavigation } from '../../domain/config/access-policy.js'
import { validateAccountNavigation } from '../../domain/config/account-navigation.js'
import { isProductSource } from '../../domain/config/product-sources.js'
import { supportedCurrencies } from '../../domain/config/currency.js'
import { developmentOrigin, localCustomerApiOrigin, sourceForDocument } from '../../domain/config/platform.js'
import { isRecord } from '../../domain/forms/validation.js'
import type { ProductSource } from '../../domain/models/product'
import type { CurrencyCode } from '../../domain/models/currency'

export function createConfiguration(input: unknown, href: string) {
  if (!isRecord(input) || Object.keys(input).some((key) => ![
    'catalogueSource', 'currency', 'customerApiEnabled', 'customerApiOrigin',
  ].includes(key))) throw new TypeError('Unknown standalone configuration.')
  const source = input.catalogueSource ?? sourceForDocument(href)
  const currency = input.currency
  if (!isProductSource(source)) throw new TypeError('Invalid catalogue source.')
  if (typeof currency !== 'string' || !supportedCurrencies.some(({ code }) => code === currency)) {
    throw new TypeError('Unsupported display currency.')
  }
  if (typeof input.customerApiEnabled !== 'boolean'
    || input.customerApiOrigin !== localCustomerApiOrigin) {
    throw new TypeError('Only the approved local synthetic customer backend may be configured.')
  }
  if (input.customerApiEnabled && new URL(href).origin !== developmentOrigin) {
    throw new TypeError(`Customer API activation requires ${developmentOrigin}.`)
  }
  const contact = prepareContactSchema(normalizeConfigurationDocuments(
    contactFixture, undefined, 1, dialCountryOptions,
  ))
  const address = prepareAddressSchema(normalizeConfigurationDocuments(
    addressFixture, undefined, 1, addressOptionProviders,
  ))
  const shipping = validateShippingPresentation(shippingFixture)
  const navigation = Object.freeze([
    Object.freeze({ label: 'Products', path: '/', source: 'dummyjson' as const }),
    Object.freeze({ label: 'Local catalogue', path: '/local/', source: 'local' as const }),
    Object.freeze({ label: 'My account', path: '/account/profile', source: null }),
  ])
  return Object.freeze({
    catalogue: Object.freeze({ source: source as ProductSource }),
    currency: currency as CurrencyCode,
    customerApi: Object.freeze({
      enabled: input.customerApiEnabled,
      origin: localCustomerApiOrigin,
      frontendOrigin: developmentOrigin,
      hostedEnabled: false as const,
    }),
    navigation,
    pages: Object.freeze({
      discovery: Object.freeze({
        dummyjson: Object.freeze({ heading: 'Explore our products', description: 'Discover products from the DummyJSON catalogue. Enriched specifications and variants may include demonstration content.' }),
        local: Object.freeze({ heading: 'Local product listing', description: 'Explore the TechStore local catalogue. Enriched specifications and variants may include demonstration content.' }),
      }),
      foundation: Object.freeze({
        heading: 'Runtime foundation',
        description: 'Shared domain services are connected. Customer operations and payment submission remain disabled.',
      }),
      contact: Object.freeze({ heading: 'Contact information', description: 'How we can contact you about this order.' }),
      address: Object.freeze({ heading: 'Delivery address', description: 'Where this order should be delivered.' }),
    }),
    checkout: Object.freeze({ contact, address, billing: address, shipping }),
    accountNavigation: validateAccountNavigation({
      ':type': 'sheet',
      total: accountNavigation.destinations.length,
      limit: accountNavigation.destinations.length,
      offset: 0,
      data: accountNavigation.destinations.map(({ id, label, enabled }) => ({ routeId: id, label, enabled })),
    }),
    features: Object.freeze({
      skuCommerce: false as const,
      accountCartPayments: true as const,
      paymentUi: false as const,
      hostedCustomerApi: false as const,
    }),
    fixtureNotice: 'Repository authoring fixtures, validated locally; not verified snapshots of published content.',
  })
}

export type RuntimeConfiguration = ReturnType<typeof createConfiguration>

export function developmentConfiguration(href: string) {
  const flag: unknown = import.meta.env.VITE_CUSTOMER_API_ENABLED
  if (flag !== undefined && flag !== 'true' && flag !== 'false') {
    throw new TypeError('VITE_CUSTOMER_API_ENABLED must be true or false.')
  }
  return createConfiguration({
    currency: 'INR',
    customerApiEnabled: flag === 'true',
    customerApiOrigin: localCustomerApiOrigin,
  }, href)
}
