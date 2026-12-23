import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { normalizeLocalCatalogue, normalizeDummyJSONCatalogue } from '../../src/domain/services/product-normalizer.js'
import { resolveEffectiveProduct } from '../../src/domain/selectors/product-variant-selectors.js'
import pdpVariantFixture from './pdp-variant-fixture.js'

const base = 'https://store.example/data/enrichment.json'
const origin = { kind: 'demonstration', source: 'Synthetic curated content' }
const supplementary = {
  description: 'Supplementary overview',
  specifications: { supplied: 'Must not replace', display: '14-inch panel' },
  qAndA: [{ question: 'Does it support a monitor?', answer: 'Use the HDMI output.', demonstration: true }],
  support: { text: 'Keep your order reference ready.', links: [{ label: 'Help', url: './help' }] },
  contentProvenance: origin,
}
function normalize(source, fields = {}, entry = supplementary) {
  return source === 'local'
    ? normalizeLocalCatalogue([{ id: '1', name: 'Synthetic', ...fields }], base, { 1: entry }, base)[0]
    : normalizeDummyJSONCatalogue({ products: [{ id: 1, title: 'Synthetic', ...fields }], total: 1, skip: 0, limit: 1 }, base, { 1: entry }, base)[0]
}
for (const source of ['local', 'dummyjson']) {
  test(`${source}: fills missing content, attributes only applied fields and freezes detached values`, () => {
    const entry = structuredClone(supplementary)
    entry.contentProvenance.ignored = true
    entry.support.ignored = 'Not copied or attributed'
    const product = normalize(source, { specifications: { supplied: 'Source value' } }, entry)
    assert.equal(product.description, supplementary.description)
    assert.deepEqual(Object.entries(product.specifications), [['supplied', 'Source value'], ['display', '14-inch panel']])
    assert.deepEqual(product.pdpContentOrigins, {
      description: origin, specifications: { display: origin }, qAndA: origin, support: { text: origin, links: origin },
    })
    assert.equal(product.pdpContentProvenance, undefined)
    assert.equal(product.support.links[0].url, 'https://store.example/data/help')
    assert(Object.isFrozen(product.pdpContentOrigins.specifications))
    entry.qAndA[0].answer = 'Changed later'
    assert.equal(product.qAndA[0].answer, supplementary.qAndA[0].answer)
  })
  test(`${source}: preserves explicit empties, zero, false and partial support`, () => {
    const sourceLinks = [{ label: 'Provider help', url: 'https://provider.example/help' }]
    const product = normalize(source, {
      description: '', specifications: { supplied: '' }, qAndA: [], support: { text: '', links: sourceLinks },
      rating: 0, price: 0, stock: 0, availability: false,
    })
    assert.equal(product.description, '')
    assert.equal(product.rating, 0)
    assert.equal(product.price, 0)
    assert.equal(product.stock, 0)
    assert.equal(product.availability, false)
    assert.deepEqual(product.qAndA, [])
    assert.deepEqual(product.support, { text: '', links: sourceLinks })
    assert.deepEqual(product.pdpContentOrigins, { specifications: { display: origin } })
    const partial = normalize(source, { support: { links: sourceLinks } })
    assert.deepEqual(partial.support, { links: sourceLinks, text: supplementary.support.text })
    assert.deepEqual(partial.pdpContentOrigins.support, { text: origin })
    const emptyLinks = normalize(source, { support: { text: 'Source support', links: [] } })
    assert.deepEqual(emptyLinks.support, { text: 'Source support', links: [] })
    assert.equal(emptyLinks.pdpContentOrigins.support, undefined)
  })
  test(`${source}: validates losing enrichment and never changes identity or commerce data`, () => {
    for (const entry of [
      { description: 12 }, { support: { links: [{ label: 'Unsafe', url: 'javascript:alert(1)' }] } },
      { contentProvenance: { kind: 'verified' } }, { specifications: { screen: false } },
      { price: 1 }, { rating: 5 }, { stock: 1 }, { discountPercentage: 50 },
    ]) assert.throws(() => normalize(source, { description: 'Source', price: 80, rating: 0, stock: 0 }, entry), /enrichment/)
    const product = normalize(source, { price: 80, originalPrice: 100, discountPercentage: 20, rating: 0, reviewCount: 0, reviews: [] })
    assert.equal(product.id, '1')
    assert.equal(product.sourceCurrency, 'USD')
    assert.equal(product.originalPrice, 100)
    assert.equal(product.discountPercentage, 20)
    assert.equal(product.rating, 0)
    assert.equal(product.reviewCount, 0)
    assert.deepEqual(product.reviews, [])
    assert.equal(product.pdpContentProvenance, undefined)
  })
}
test('variant overrides remove only overridden attribution and restore the captured base for later SKUs', () => {
  const raw = pdpVariantFixture('1')
  delete raw.description
  const product = normalize('local', raw, {
    ...supplementary, specifications: { color: 'Base color', size: 'Base size', display: '14-inch panel', SKU: 'Sample base SKU' },
  })
  assert.equal(product.description, 'Red configuration overview')
  assert.equal(product.pdpContentOrigins.description, undefined)
  assert.deepEqual(product.pdpContentOrigins.specifications, { display: origin })
  const soldOut = resolveEffectiveProduct(product, 'black-small')
  assert.equal(soldOut.description, supplementary.description)
  assert.deepEqual(soldOut.pdpContentOrigins.description, origin)
  assert.deepEqual(Object.keys(soldOut.pdpContentOrigins.specifications), ['color', 'size', 'display'])
  assert.equal(soldOut.stock, 0)
  assert.equal(resolveEffectiveProduct(soldOut, 'blue-large').description, 'Blue configuration overview')
  assert.deepEqual(product.variants.skus.map((sku) => sku.id), raw.variants.skus.map((sku) => sku.id))
})
test('all curated JSON records contain realistic supplied sections and never replace authoritative Local descriptions', async () => {
  const config = JSON.parse(await readFile(new URL('../../src/data/product-enrichment.json', import.meta.url)))
  const local = JSON.parse(await readFile(new URL('../../src/data/products.json', import.meta.url)))
  const entries = [...local.map((product) => config.local[product.id]),
    ...['1', '78', '79', '80', '81', '82'].map((id) => config.dummyjson[id])]
  for (const entry of entries) {
    assert(entry)
    assert(entry.description.trim())
    assert(Object.keys(entry.specifications).length)
    assert(entry.qAndA.every((question) => question.answer.trim() && question.demonstration))
    assert(entry.support.text.trim())
    assert.equal(entry.contentProvenance.kind, 'demonstration')
    assert(!Object.keys(entry.specifications).some((key) => /demo|example|note/i.test(key)))
  }
  const products = normalizeLocalCatalogue(local, base, config.local, base)
  products.forEach((product) => {
    assert(product.pdpContentOrigins.qAndA)
    assert(product.pdpContentOrigins.support.text)
    assert.equal(product.pdpContentOrigins.description, undefined)
  })
})
