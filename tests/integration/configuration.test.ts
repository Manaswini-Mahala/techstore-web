import { describe, expect, it } from 'vitest'
import { createConfiguration } from '../../src/app/runtime/configuration'
import { resolveCustomerHttpConfig, hostedCustomerApiEnabled } from '../../src/domain/config/customer-http.js'
import { normalizeConfigurationDocuments } from '../../src/domain/forms/loader.js'
import { prepareContactSchema } from '../../src/domain/checkout/contact.js'
import { dialCountryOptions } from '../../src/domain/config/countries.js'
import contactFixture from '../../src/data/configuration/forms-da-contact.json' with { type: 'json' }

const owned = { currency: 'INR', customerApiEnabled: false, customerApiOrigin: 'http://localhost:3003' }
const origin = 'http://localhost:4191'
describe('owned standalone configuration', () => {
  it.each([
    ['/', 'dummyjson'], ['/local/', 'local'], ['/local/cart', 'local'],
    ['/product?productId=81&source=dummyjson', 'dummyjson'],
    ['/product?productId=P001&source=local', 'local'],
  ])('selects and freezes the document catalogue at %s', (path, source) => {
    const config = createConfiguration(owned, origin + path)
    expect(config.catalogue.source).toBe(source)
    expect(config.currency).toBe('INR')
    expect(Object.isFrozen(config)).toBe(true)
    expect(Object.isFrozen(config.catalogue)).toBe(true)
    expect(config.checkout.billing).toBe(config.checkout.address)
    expect(config.checkout.contact.fields.map(({ id }) => id)).toEqual(['firstName', 'lastName', 'email', 'dialCountry', 'mobile'])
    expect(config.fixtureNotice).toContain('not verified snapshots')
    expect(config.features.accountCartPayments).toBe(true)
    expect(config.features.skuCommerce).toBe(false)
    expect(config.navigation.map(({ path }) => path)).toEqual([source === 'local' ? '/local/' : '/', '/account/profile'])
  })
  it.each([
    { ...owned, currency: 'invalid' },
    { ...owned, catalogueSource: 'remote' },
    { ...owned, customerApiEnabled: 'true' },
    { ...owned, customerApiOrigin: 'https://hosted.invalid' },
    { ...owned, arbitraryProperty: true },
  ])('rejects invalid configuration without success-shaped fallbacks', (input) => {
    expect(() => createConfiguration(input, origin)).toThrow(TypeError)
  })
  it('permits opt-in local activation only at the backend-approved exact origin', () => {
    expect(createConfiguration({ ...owned, customerApiEnabled: true }, origin).customerApi.enabled).toBe(true)
    expect(() => createConfiguration({ ...owned, customerApiEnabled: true }, 'http://127.0.0.1:4191')).toThrow('requires')
    expect(() => createConfiguration({ ...owned, customerApiEnabled: true }, 'http://localhost:4173')).toThrow('requires')
    expect(resolveCustomerHttpConfig(origin)?.backendOrigin).toBe('http://localhost:3003')
    expect(resolveCustomerHttpConfig('http://127.0.0.1:4191')).toBeNull()
    expect(resolveCustomerHttpConfig('https://hosted.invalid')).toBeNull()
    expect(hostedCustomerApiEnabled).toBe(false)
  })
  it('validates fixture contracts before using authored data', () => {
    const malformed = { ...contactFixture, data: contactFixture.data.filter(({ id }) => id !== 'email') }
    expect(() => prepareContactSchema(normalizeConfigurationDocuments(malformed, undefined, 1, dialCountryOptions))).toThrow()
  })
})
