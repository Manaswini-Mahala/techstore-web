import { test as base, expect } from '@playwright/test'
import localProducts from '../../src/data/products.json' with { type: 'json' }
import pdpVariantFixture from '../domain/pdp-variant-fixture.js'
import currencyConfig from '../../src/domain/config/currency.js'
import type { ProductEnrichmentConfiguration, ProductVariantGroup } from '../../src/domain/models/product'

const productName = 'Synthetic route laptop'
const localProduct = {
  ...localProducts[0]!, id: 'LOCAL-PDP', name: productName, stock: 5, rating: 0, reviewCount: 0,
  images: ['/icons/laptop.svg', '/icons/cart.svg'], description: 'Synthetic route description',
}
interface ProductFixture {
  local: unknown[]
  dummy?: Record<string, unknown>[]
  enrichment?: ProductEnrichmentConfiguration
  failures: number
  ratesFail: boolean
  catalogueGate?: Promise<void>
  pricingGate?: Promise<void>
  catalogues: string[]
  rates: string[]
  enrichments: string[]
}
const test = base.extend<{ productFixture: ProductFixture }>({
  productFixture: [async ({ context, page }, use) => {
    const fixture: ProductFixture = { local: [localProduct], failures: 0, ratesFail: false, catalogues: [], rates: [], enrichments: [] }
    const prohibited: string[] = []
    const errors: string[] = []
    context.on('page', (newPage) => newPage.on('pageerror', (error) => errors.push(error.message)))
    page.on('pageerror', (error) => errors.push(error.message))
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const isLocal = /\/(?:src\/data\/products\.json|assets\/products-[^/]+\.json)$/.test(url.pathname)
      if (isLocal || (url.origin === 'https://dummyjson.com' && url.pathname === '/products')) {
        fixture.catalogues.push(url.href)
        if (fixture.catalogueGate) await fixture.catalogueGate
        if (fixture.failures > 0) {
          fixture.failures -= 1
          await route.fulfill({ status: 503, json: { error: 'Synthetic catalogue failure' } })
        } else {
          const products = fixture.dummy ?? [{
            id: 81, title: productName, price: 100, stock: 5, rating: 0,
            thumbnail: 'http://localhost:4191/icons/laptop.svg',
            images: ['http://localhost:4191/icons/laptop.svg', 'http://localhost:4191/icons/cart.svg'],
            description: 'Synthetic provider description',
          }]
          await route.fulfill({ json: isLocal ? fixture.local : {
            products, total: products.length, skip: 0, limit: products.length,
          } })
        }
      } else if (/\/(?:src\/data\/product-enrichment\.json|assets\/product-enrichment-[^/]+\.json)$/.test(url.pathname)) {
        fixture.enrichments.push(url.href)
        if (fixture.enrichment) await route.fulfill({ json: fixture.enrichment })
        else await route.continue()
      } else if (url.origin === 'https://api.frankfurter.dev' && url.pathname === '/v2/rates') {
        fixture.rates.push(url.href)
        if (fixture.pricingGate) await fixture.pricingGate
        await route.fulfill(fixture.ratesFail ? { status: 503, json: { error: 'Synthetic expired rates' } } : {
          json: ['INR', 'EUR', 'GBP'].map((quote, index) => ({
            base: 'USD', quote, rate: [90, 0.9, 0.8][index], date: new Date().toISOString().slice(0, 10),
          })),
        })
      } else if (['http://localhost:4191', 'http://localhost:4173', 'http://127.0.0.1:6006'].includes(url.origin)) {
        await route.continue()
      } else {
        prohibited.push(`${url.origin}${url.pathname}`)
        await route.abort('blockedbyclient')
      }
    })
    await use(fixture)
    expect(prohibited, 'No customer, payment, EDS or other external requests.').toEqual([])
    expect(errors, 'PDP must not throw runtime errors.').toEqual([])
    if (new URL(page.url()).port === '6006') {
      expect(fixture.catalogues).toEqual([])
      expect(fixture.rates).toEqual([])
      expect(fixture.enrichments).toEqual([])
    }
  }, { auto: true }],
})

function loadedImageState(node: Element) {
  if (!(node instanceof HTMLImageElement)) throw new TypeError('Expected a gallery image.')
  return { src: node.src, complete: node.complete, naturalWidth: node.naturalWidth }
}

function configureComparisonFixture(fixture: ProductFixture) {
  const products = Array.from({ length: 3 }, (_, index) => ({
    ...localProduct, id: `COMPARE-${index + 1}`, name: `${productName} ${index + 1}`, price: 100 + index * 10,
    variantGroups: undefined,
    specifications: index === 0 ? { display: 'Authoritative panel', ports: '0', wireless: 'false' }
      : index === 2 ? { display: '' } : {},
  }))
  const content = {
    specifications: { display: 'Synthetic supplementary display' },
    contentProvenance: { kind: 'demonstration' as const, source: 'Synthetic comparison fixture' },
  }
  fixture.local = products
  fixture.dummy = products.map((product, index) => ({
    ...product, id: 81 + index, title: product.name,
    thumbnail: 'http://localhost:4191/icons/laptop.svg',
  }))
  fixture.enrichment = {
    local: Object.fromEntries(products.map((product) => [product.id, content])),
    dummyjson: Object.fromEntries(products.map((_, index) => [String(81 + index), content])),
  }
}

for (const source of ['local', 'dummyjson'] as const) {
  test(`${source} comparison titles navigate to PDP with desktop and mobile cleanup`, async ({ page, productFixture: f }) => {
    configureComparisonFixture(f)
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(source === 'local' ? '/local' : '/')
    const checks = page.getByRole('checkbox', { name: /^Compare / })
    for (const index of [0, 1, 2]) await checks.nth(index).check()
    const comparison = page.getByRole('region', { name: 'Selected product comparison', exact: true })
    await expect(comparison.locator('a[href*="/product?"]')).toHaveCount(3)
    const title = comparison.getByRole('link', { name: `${productName} 1`, exact: true })
    const destination = `/product?productId=${source === 'local' ? 'COMPARE-1' : '81'}&source=${source}`
    await expect(title).toHaveAttribute('href', destination)
    await title.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(destination)
    await expect(page.getByRole('heading', { level: 1, name: `${productName} 1` })).toBeVisible()
    await page.goBack()
    await page.setViewportSize({ width: 375, height: 900 })
    await page.getByRole('button', { name: /^Expand product comparison/ }).click()
    await expect(page.getByRole('dialog', { name: 'Product Comparison', exact: true })).toBeVisible()
    await title.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(destination)
    await expect(page.getByRole('heading', { level: 1, name: `${productName} 1` })).toBeVisible()
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    expect(f.catalogues).toHaveLength(1)
    expect(f.rates).toHaveLength(1)
    expect(f.enrichments).toHaveLength(1)
  })

  test(`${source} comparison discloses only enriched specifications and retains table relationships`, async ({ page, productFixture: f }) => {
    configureComparisonFixture(f)
    await page.setViewportSize({ width: 375, height: 900 })
    await page.goto(source === 'local' ? '/local' : '/')
    const checks = page.getByRole('checkbox', { name: /^Compare / })
    for (const index of [0, 1, 2]) await checks.nth(index).check()
    await page.getByRole('button', { name: /^Expand product comparison/ }).click()
    const comparison = page.getByRole('region', { name: 'Selected product comparison', exact: true })
    const cells = comparison.locator('[data-attribute="spec:display"] td')
    await expect(cells.nth(0)).toHaveText('Authoritative panel')
    await expect(cells.nth(0).locator('small')).toHaveCount(0)
    await expect(cells.nth(1)).toContainText('Synthetic supplementary display')
    await expect(cells.nth(1)).toContainText('Sample content - not manufacturer-verified.')
    await expect(cells.nth(2)).toHaveText('Not available')
    await expect(comparison.locator('[data-attribute="spec:ports"] td').first()).toHaveText('0')
    await expect(comparison.locator('[data-attribute="spec:wireless"] td').first()).toHaveText('false')
    expect(await cells.evaluateAll((elements) => elements.every((cell) => {
      const headers = cell.getAttribute('headers')!.split(' ').map((id) => document.getElementById(id))
      return headers.length === 3 && headers[0]?.getAttribute('scope') === 'col'
        && headers[1]?.getAttribute('scope') === 'rowgroup' && headers[2]?.getAttribute('scope') === 'row'
    }))).toBe(true)
  })

  for (const action of ['variant-with-unchanged-image', 'already-selected-thumbnail']) {
    test(`${source} gallery remains expandable after ${action}`, async ({ page, productFixture: f }) => {
      const groups: ProductVariantGroup[] = [{
        id: 'ram', label: 'RAM', defaultVariantId: 'ram-8', provenance: 'demonstration',
        options: [
          { id: 'ram-8', label: '8 GB', sku: 'SYNTH-8', attributes: { ram: '8 GB' }, overrides: { price: 100 } },
          { id: 'ram-16', label: '16 GB', sku: 'SYNTH-16', attributes: { ram: '16 GB' },
            overrides: { price: 150, subtitle: '16 GB RAM' } },
        ],
      }]
      f.local = [{ ...localProduct, price: 100, variantGroups: groups }]
      f.enrichment = { local: {}, dummyjson: { '81': { variantGroups: groups } } }
      await page.goto(`/product?productId=${source === 'local' ? 'LOCAL-PDP' : '81'}&source=${source}`)
      const gallery = page.getByRole('region', { name: 'Product images' })
      const image = gallery.locator('img').first()
      const expand = gallery.getByRole('button', { name: 'Expand image', exact: true })
      await expect(expand).toBeEnabled()
      const before = await image.evaluate(loadedImageState)
      expect(before.naturalWidth).toBeGreaterThan(0)
      if (action === 'variant-with-unchanged-image') {
        await page.getByRole('radio', { name: '16 GB', exact: true }).check()
        await expect(page.getByRole('status', { name: 'Product price' })).toContainText('13,500.00')
      } else {
        await gallery.getByRole('button', { name: `Show ${productName} image 1`, exact: true }).click()
      }
      expect(await image.evaluate(loadedImageState)).toEqual(before)
      await expect(expand).toBeEnabled()
      await expand.click()
      const viewer = page.getByRole('dialog', { name: `Enlarged image of ${productName}`, exact: true })
      await expect(viewer).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(viewer).not.toBeVisible()
      await expect(expand).toBeFocused()
      expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
      expect(f.catalogues).toHaveLength(1)
      expect(f.rates).toHaveLength(1)
      expect(f.enrichments).toHaveLength(1)
    })
  }
}

for (const source of ['local', 'dummyjson'] as const) {
  test(`${source} enriched tabs preserve source content, manual keyboard activation and device review persistence`, async ({ page, productFixture: f }) => {
    const id = source === 'local' ? 'P001' : '81'
    f.local = [{ ...localProduct, id: 'P001', variantGroups: undefined, description: 'Authoritative synthetic overview' }]
    f.dummy = [{ id: 81, title: productName, price: 100, rating: 3.5, stock: 5,
      description: 'Authoritative synthetic overview', thumbnail: 'http://localhost:4191/icons/laptop.svg' }]
    await page.goto(`/product?productId=${id}&source=${source}`)
    const overview = page.getByRole('tabpanel', { name: 'Overview' })
    await expect(overview).toContainText('Authoritative synthetic overview')
    await page.getByRole('tab', { name: 'Overview' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Specifications' })).toBeFocused()
    await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    const specifications = page.getByRole('tabpanel', { name: 'Specifications' })
    await expect(specifications).toBeVisible()
    await expect(specifications.getByText('Sample content - not manufacturer-verified.').first()).toBeVisible()
    await page.getByRole('tab', { name: 'Q&A' }).click()
    await expect(page.getByRole('tabpanel', { name: 'Q&A' })).toContainText('Sample Q&A - not manufacturer-verified.')
    await expect(page.getByRole('tabpanel', { name: 'Q&A' }).getByRole('heading', { level: 3 }).first()).toBeVisible()
    await page.getByRole('tab', { name: 'Support' }).click()
    await expect(page.getByRole('tabpanel', { name: 'Support' })).toContainText('Sample content - not manufacturer-verified.')
    await page.getByRole('button', { name: 'Write a review', exact: true }).click()
    const form = page.getByRole('form', { name: 'Write a review' })
    await expect(page.getByText('Your reviews are saved in this browser only, not published or included in product ratings.', { exact: true })).toBeVisible()
    await expect(form.getByRole('heading')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(form.getByRole('radio', { name: '1 star', exact: true })).toBeFocused()
    await form.getByRole('textbox', { name: 'Reviewer name' }).fill('Synthetic local reviewer')
    await form.getByRole('textbox', { name: 'Review', exact: true }).fill('A review saved on this browser only.')
    await form.getByRole('radio', { name: '4 stars' }).check()
    await form.getByRole('button', { name: 'Save review' }).click()
    await expect(form.getByRole('status')).toHaveText('Review saved in this browser.')
    await expect(page.getByRole('tabpanel', { name: 'Reviews' }).getByText('A review saved on this browser only.')).toBeVisible()
    expect(f.catalogues).toHaveLength(1)
    expect(f.rates).toHaveLength(1)
    expect(f.enrichments).toHaveLength(1)
    await page.reload()
    await page.getByRole('button', { name: 'Write a review', exact: true }).click()
    await expect(page.getByRole('tabpanel', { name: 'Reviews' }).getByText('Synthetic local reviewer')).toBeVisible()
    const rating = page.getByRole('region', { name: 'Product rating' })
    await expect(rating).toContainText(source === 'local' ? '0' : '3.5')
    await expect(page.getByRole('button', { name: 'Buy Now', exact: true })).toBeDisabled()
  })
}

test('explicit empty source fields retain factual missing states instead of being silently enriched', async ({ page, productFixture: f }) => {
  f.local = [{ ...localProduct, id: 'P001', variantGroups: undefined, description: '', qAndA: [],
    support: { text: '', links: [{ label: 'Supplied support link', url: 'http://localhost:4191/support' }] } }]
  await page.goto('/product?productId=P001&source=local')
  await expect(page.getByRole('tabpanel', { name: 'Overview' }).getByText('Product overview is not available.', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Q&A' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Q&A' })).toHaveText('No Q&A available.')
  await page.getByRole('tab', { name: 'Support' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Support' })).toContainText('Support information is unavailable.')
  await expect(page.getByRole('link', { name: 'Supplied support link' })).toHaveAttribute('href', 'http://localhost:4191/support')
})

test('related products preserve category order, six-item limit, INR prices and route-scoped review isolation', async ({ page, productFixture: f }) => {
  f.local = [{ ...localProduct, id: 'P001', variantGroups: undefined },
    ...Array.from({ length: 7 }, (_, index) => ({ id: `RELATED-${index + 1}`, name: `Synthetic companion ${index + 1}`, category: 'Laptop',
      price: index === 1 ? undefined : index + 10, stock: index === 2 ? 0 : 5, image: '/icons/laptop.svg' })),
    { id: 'OTHER', name: 'Unrelated category', category: 'Phone', price: 10 }]
  await page.goto('/product?productId=P001&source=local')
  const related = page.getByRole('region', { name: 'You May Also Like' })
  await expect(related.locator('article')).toHaveCount(6)
  expect(await related.locator('h3').allTextContents()).toEqual(Array.from({ length: 6 }, (_, index) => `Synthetic companion ${index + 1}`))
  await expect(related.locator('article').first()).toContainText('900.00')
  await expect(related.locator('article').nth(1)).toContainText('Price unavailable')
  await expect(related.getByRole('button', { name: /cart|wishlist/i })).toHaveCount(0)
  await page.getByRole('button', { name: 'Write a review', exact: true }).click()
  const form = page.getByRole('form', { name: 'Write a review' })
  await form.getByRole('textbox', { name: 'Reviewer name' }).fill('First product author')
  await form.getByRole('textbox', { name: 'Review', exact: true }).fill('Isolated first product review')
  await form.getByRole('radio', { name: '5 stars' }).check()
  await form.getByRole('button', { name: 'Save review' }).click()
  await related.getByRole('link', { name: 'Synthetic companion 1', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Synthetic companion 1' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: 'Write a review', exact: true }).click()
  await expect(page.getByRole('tabpanel', { name: 'Reviews' })).not.toContainText('Isolated first product review')
  await page.goBack()
  await page.getByRole('button', { name: 'Write a review', exact: true }).click()
  await expect(page.getByRole('tabpanel', { name: 'Reviews' })).toContainText('Isolated first product review')
  expect(f.catalogues).toHaveLength(1)
  expect(f.rates).toHaveLength(1)
  expect(f.enrichments).toHaveLength(1)
})

test('source-scoped device reviews never cross between catalogues with the same product ID', async ({ page, productFixture: f }) => {
  f.local = [{ id: '1', name: 'Synthetic Local one', price: 10 }]
  f.dummy = [{ id: 1, title: 'Synthetic provider one', price: 10 }]
  await page.goto('/product?productId=1&source=local')
  await page.getByRole('button', { name: 'Write a review', exact: true }).click()
  const form = page.getByRole('form', { name: 'Write a review' })
  await form.getByRole('textbox', { name: 'Reviewer name' }).fill('Local-only author')
  await form.getByRole('textbox', { name: 'Review', exact: true }).fill('Local-only review')
  await form.getByRole('radio', { name: '3 stars' }).check()
  await form.getByRole('button', { name: 'Save review' }).click()
  await expect(form.getByRole('status')).toHaveText('Review saved in this browser.')
  await page.goto('/product?productId=1&source=dummyjson')
  await page.getByRole('button', { name: 'Write a review', exact: true }).click()
  await expect(page.getByRole('tabpanel', { name: 'Reviews' })).not.toContainText('Local-only review')
  await expect(page.getByRole('tabpanel', { name: 'Reviews' })).toContainText('No reviews yet.')
})

test('modern sparse configurations preserve the selected tab through incomplete and nonexistent states', async ({ page, productFixture: f }) => {
  const product = pdpVariantFixture()
  product.variants.groups[0]!.options.push({ id: 'silver', label: 'Silver', presentation: { kind: 'text' } })
  f.local = [product]
  await page.goto('/product?productId=P001&source=local')
  await page.getByRole('tab', { name: 'Specifications' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Specifications' })).toContainText('Red only')
  await page.getByRole('radio', { name: /Silver/ }).check()
  await expect(page.getByText('This configuration is not offered. Choose different options.', { exact: true })).toBeVisible()
  await expect(page.getByRole('tab')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeDisabled()
  await page.getByRole('radio', { name: /Blue/ }).check()
  await page.getByRole('radio', { name: /Large/ }).check()
  await expect(page.getByRole('tab', { name: 'Specifications' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel', { name: 'Specifications' })).not.toContainText('Red only')
  await expect(page.getByRole('tabpanel', { name: 'Specifications' })).toContainText('Blue')
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeDisabled()
  expect(f.catalogues).toHaveLength(1)
})

test('isolated related carousel responds at 599/600px, supports keyboard paging and needs no Discovery styles', async ({ page }) => {
  await page.setViewportSize({ width: 599, height: 900 })
  await page.goto('http://127.0.0.1:6006/iframe.html?id=features-relatedproducts--populated&viewMode=story')
  const related = page.getByRole('region', { name: 'You May Also Like' })
  const slides = related.getByRole('list')
  await expect(slides).toHaveAttribute('data-page-size', '1')
  await slides.focus()
  await page.keyboard.press('End')
  await expect(related.getByRole('status')).toHaveText('Products 6\u20136 of 6')
  await expect(related.getByRole('link', { name: 'Synthetic related laptop 6' })).toBeFocused()
  await page.setViewportSize({ width: 600, height: 900 })
  await expect(slides).toHaveAttribute('data-page-size', '2')
  await expect(related.getByRole('status')).toHaveText('Products 5\u20136 of 6')
  await page.keyboard.press('Home')
  await expect(related.getByRole('status')).toHaveText('Products 1\u20132 of 6')
  await expect(related.getByRole('button', { name: 'Previous products' })).toBeDisabled()
  const appearance = await related.locator('article').first().evaluate((element) => {
    const style = getComputedStyle(element)
    return { border: style.borderTopWidth, font: style.fontSize, width: element.getBoundingClientRect().width }
  })
  expect(appearance.border).toBe('1px')
  expect(appearance.font).toBe('14px')
  expect(appearance.width).toBeGreaterThan(100)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

for (const [component, stories] of [
  ['producttabs', ['populated', 'missing-content', 'explicit-empty', 'long-content', 'narrow']],
  ['productreviews', ['populated', 'empty', 'demonstration-reviews', 'storage-unavailable', 'invalid-saved-data', 'long-review', 'narrow']],
  ['relatedproducts', ['populated', 'empty', 'single', 'odd-count', 'unavailable-prices', 'missing-content', 'long-names', 'narrow']],
] as const) {
  test(`${component} completion stories remain isolated and render their intended states`, async ({ page }) => {
    for (const story of stories) {
      const id = `features-${component}--${story}`
      await page.goto(`http://127.0.0.1:6006/iframe.html?id=${id}&viewMode=story`)
      await page.waitForFunction((storyId) => document.documentElement.dataset.storybookPrepared === storyId, id)
      if (component === 'producttabs') await expect(page.getByRole('tablist', { name: 'Product details' })).toBeVisible()
      else if (component === 'productreviews') await expect(page.getByRole('form', { name: 'Write a review' })).toBeVisible()
      else await expect(page.getByRole('region', { name: 'You May Also Like' })).toBeVisible()
      if (component === 'productreviews' && story === 'populated') {
        const form = page.getByRole('form', { name: 'Write a review' })
        await form.getByRole('textbox', { name: 'Reviewer name' }).fill('Story-only reviewer')
        await form.getByRole('textbox', { name: 'Review', exact: true }).fill('Synthetic in-memory story review')
        await form.getByRole('radio', { name: '4 stars' }).check()
        await form.getByRole('button', { name: 'Save review' }).click()
        await expect(form.getByRole('status')).toHaveText('Review saved in this browser.')
      }
      if (story === 'narrow') {
        const element = component === 'producttabs' ? page.getByRole('region', { name: 'Product Details' })
          : component === 'productreviews' ? page.getByRole('form', { name: 'Write a review' })
            : page.getByRole('region', { name: 'You May Also Like' })
        expect((await element.boundingBox())!.width).toBeLessThanOrEqual(280)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
    }
  })
}

for (const source of ['local', 'dummyjson'] as const) {
  const id = source === 'local' ? 'LOCAL-PDP' : '81'
  const sku = source === 'local' ? 'p001-ram-16gb' : 'dummyjson-81-ram-16gb'
  const destination = `/product?productId=${id}&source=${source}`
  test(`${source} listing navigation shares runtime; explicit PDP SKU survives refresh and new tab`, async ({ page, context, productFixture: f }) => {
    await page.goto(source === 'local' ? '/local' : '/')
    const link = page.getByRole('link', { name: productName, exact: true })
    await expect(link).toHaveAttribute('href', destination)
    await link.click()
    await expect(page.getByRole('heading', { level: 1, name: productName, exact: true })).toBeVisible()
    await expect(page.getByRole('radio', { name: '8 GB', exact: true })).toBeChecked()
    await page.getByRole('radio', { name: '16 GB', exact: true }).check()
    await expect(page.getByRole('region', { name: 'Product information' })).toContainText('16 GB RAM')
    expect(f.catalogues).toHaveLength(1)
    expect(f.rates).toHaveLength(1)
    await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Add to wishlist', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Buy Now', exact: true })).toBeDisabled()
    await page.goto(`${destination}&skuId=${sku}`)
    await expect(page.getByRole('radio', { name: '16 GB', exact: true })).toBeChecked()
    await page.reload()
    await expect(page.getByRole('radio', { name: '16 GB', exact: true })).toBeChecked()
    const tab = await context.newPage()
    await tab.goto(`http://localhost:4191${destination}&skuId=${sku}`)
    await expect(tab.getByRole('radio', { name: '16 GB', exact: true })).toBeChecked()
    await expect(tab.getByRole('heading', { level: 1, name: productName, exact: true })).toBeVisible()
    await tab.close()
  })
}

test('route identity changes retire old variants; cross-source client navigation still requires reload', async ({ page }) => {
  await page.goto('/product?productId=LOCAL-PDP&source=local')
  await page.getByRole('radio', { name: '16 GB', exact: true }).check()
  await page.evaluate(() => {
    history.pushState(null, '', '/product?productId=LOCAL-PDP&source=local&skuId=p001-ram-8gb')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('radio', { name: '8 GB', exact: true })).toBeChecked()
  await page.evaluate(() => {
    history.pushState(null, '', '/product?productId=81&source=dummyjson')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('heading', { name: 'Refresh required' })).toBeVisible()
  await expect(page.getByRole('form', { name: 'Product actions' })).toHaveCount(0)
})

test('catalogue loading/failure/retry and invalid SKU stay explicit', async ({ page, productFixture: f }) => {
  let release = () => {}
  f.catalogueGate = new Promise<void>((resolve) => { release = resolve })
  f.failures = 1
  await page.goto('/product?productId=LOCAL-PDP&source=local', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('Loading product...', { exact: true })).toBeVisible()
  release()
  await expect(page.getByRole('alert').filter({ hasText: /^Product could not be loaded\.$/ })).toHaveText('Product could not be loaded.')
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: productName })).toBeVisible()
  expect(f.catalogues).toHaveLength(2)
  await page.goto('/product?productId=LOCAL-PDP&source=local&skuId=absent')
  await expect(page.getByText('The requested product configuration is not available.', { exact: true })).toBeVisible()
  await expect(page.getByRole('form', { name: 'Product actions' })).toHaveCount(0)
})

test('gallery keyboard selection, native viewer focus, broken media and route cleanup', async ({ page, productFixture: f }) => {
  await page.setViewportSize({ width: 899, height: 900 })
  await page.goto('/product?productId=LOCAL-PDP&source=local')
  const gallery = page.getByRole('region', { name: 'Product images' })
  const expand = gallery.getByRole('button', { name: 'Expand image', exact: true })
  await expect(expand).toBeEnabled()
  const thumbnails = gallery.getByRole('group', { name: 'Choose product image' })
  await thumbnails.getByRole('button').first().focus()
  await page.keyboard.press('End')
  await expect(thumbnails.getByRole('button').last()).toBeFocused()
  await expect(thumbnails.getByRole('button').last()).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Home')
  await expect(thumbnails.getByRole('button').first()).toBeFocused()
  await expand.click()
  const viewer = page.getByRole('dialog', { name: `Enlarged image of ${productName}`, exact: true })
  await expect(viewer).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(viewer).not.toBeVisible()
  await expect(expand).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  await expand.click()
  await page.getByRole('button', { name: `Close Enlarged image of ${productName}`, exact: true }).click()
  await expect(expand).toBeFocused()
  await expand.click()
  await page.evaluate(() => {
    history.pushState(null, '', '/local')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('heading', { name: 'Explore our products' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Products', exact: true }).getByRole('link').first()).toHaveAttribute('href', /source=local$/)
  expect(await page.locator('dialog[open]').count()).toBe(0)
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  f.local = [{ ...localProduct, image: '/synthetic-broken-image.svg', images: [] }]
  await page.goto('/product?productId=LOCAL-PDP&source=local')
  await expect(page.getByRole('region', { name: 'Product images' }).getByText('Image unavailable', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Expand image' })).toBeDisabled()
})

test('modern SKU selection updates gallery and info without falling back to base purchases', async ({ page, productFixture: f }) => {
  f.local = [pdpVariantFixture()]
  await page.goto('/product?productId=P001&source=local')
  await expect(page.getByRole('region', { name: 'Product information' }).getByText('Red configuration overview', { exact: true })).toBeVisible()
  await page.getByRole('radio', { name: /Blue/ }).check()
  await expect(page.getByText('Choose an option for each group to see this configuration.', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Product information' })).toHaveCount(0)
  await page.getByRole('radio', { name: /Large/ }).check()
  await expect(page.getByRole('region', { name: 'Product information' }).getByText('Blue configuration overview', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Product images' }).locator('img').first()).toHaveAttribute('src', /\/icons\/cart.svg$/)
  await expect(page.getByRole('status', { name: 'Product price' })).toContainText('1,350.00')
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeDisabled()
  expect(f.catalogues).toHaveLength(1)
  expect(f.rates).toHaveLength(1)
})

test('pricing loading and expiry remove prior valid amounts and discounts without extra catalogue loads', async ({ page, productFixture: f }) => {
  await page.clock.install()
  f.local = [{ ...localProduct, originalPrice: 93750, discountPercentage: 20 }]
  let release = () => {}
  f.pricingGate = new Promise<void>((resolve) => { release = resolve })
  await page.goto('/product?productId=LOCAL-PDP&source=local', { waitUntil: 'domcontentloaded' })
  const price = page.getByRole('status', { name: 'Product price' })
  await expect(price).toContainText('Loading price...')
  release()
  await expect(price).toContainText('6,750,000.00')
  await expect(price).toContainText('20% off')
  f.ratesFail = true
  await page.clock.fastForward(currencyConfig.rateCacheDurationMs)
  await expect(price).toHaveText('Price unavailable')
  await expect(price).not.toContainText('6,750,000.00')
  await expect(price).not.toContainText('20% off')
  expect(f.catalogues).toHaveLength(1)
  expect(f.rates).toHaveLength(2)
})

for (const width of [320, 899, 900, 1099, 1100]) {
  test(`${width}px preserves responsive columns, one mobile-first heading and contained long content`, async ({ page, productFixture: f }) => {
    const longName = `${productName} ${'UnbrokenName'.repeat(18)}`
    f.local = [{ ...localProduct, name: longName, description: 'UnbrokenDescription'.repeat(40) }]
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('http://localhost:4173/product?productId=LOCAL-PDP&source=local')
    const heading = page.getByRole('heading', { level: 1, name: longName, exact: true })
    await expect(heading).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    const positions = await page.locator('[data-product-status="ready"]').evaluate((article) => {
      const bounds = (selector: string) => {
        const element = article.querySelector(selector)!
        const rect = element.getBoundingClientRect()
        return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom }
      }
      return {
        heading: bounds('h1'), gallery: bounds('[aria-label="Product images"]'),
        info: bounds('[aria-label="Product information"]'), actions: bounds('form'),
        tabs: bounds('section:has(> [role="tablist"])'), related: bounds('[aria-roledescription="carousel"]'),
        areas: getComputedStyle(article).gridTemplateAreas,
        columnGap: parseFloat(getComputedStyle(article).columnGap),
        first: article.firstElementChild?.tagName,
      }
    })
    expect(positions.first).toBe(width < 900 ? 'H1' : 'SECTION')
    await expect(page.getByRole('region', {name:'Product information'}).getByRole('heading', {level:1})).toHaveCount(width < 900 ? 0 : 1)
    if (width < 900) {
      expect(positions.heading.bottom).toBeLessThanOrEqual(positions.gallery.y)
      expect(positions.gallery.bottom).toBeLessThanOrEqual(positions.info.y)
      expect(positions.areas).toBe('"heading" "gallery" "information" "actions" "lower"')
    } else if (width < 1100) {
      expect(positions.gallery.right).toBeLessThan(positions.info.x)
      expect(positions.actions.x).toBe(positions.info.x)
      expect(positions.actions.y).toBeGreaterThan(positions.info.y)
    } else {
      expect(positions.gallery.right).toBeLessThan(positions.info.x)
      expect(positions.info.right).toBeLessThan(positions.actions.x)
    }
    if (width < 1100) {
      expect(positions.tabs.x).toBe(positions.related.x)
      expect(positions.tabs.bottom).toBeLessThan(positions.related.y)
    } else {
      expect(positions.tabs.right).toBeLessThan(positions.related.x)
      const tabsWidth = positions.tabs.right - positions.tabs.x + positions.columnGap
      const relatedWidth = positions.related.right - positions.related.x + positions.columnGap
      expect(Math.abs(tabsWidth - relatedWidth * 2)).toBeLessThan(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByRole('img', { name: /^Rating: 0/ })).toHaveCount(1)
  })
}

for (const [component, stories] of [
    ['productgallery', ['single-image', 'multiple-images', 'missing-image', 'broken-image', 'narrow']],
    ['productinformation', ['normal', 'discounted', 'loading-price', 'unavailable-price', 'missing-information', 'zero-values', 'long-information']],
    ['productactions', ['available', 'disabled', 'unavailable', 'selected', 'quantity-boundary', 'unknown-stock', 'pending', 'variant-selection', 'narrow']],
  ] as const) {
  test(`${component} stories remain isolated and support presentation callbacks`, async ({ page }) => {
    for (const story of stories) {
      const id = `features-${component}--${story}`
      await page.goto(`http://127.0.0.1:6006/iframe.html?id=${id}&viewMode=story`)
      await page.waitForFunction((storyId) => document.documentElement.dataset.storybookPrepared === storyId, id)
      if (component === 'productgallery') await expect(page.getByRole('region', { name: 'Product images' })).toBeVisible()
      else if (component === 'productinformation') await expect(page.getByRole('region', { name: 'Product information' })).toBeVisible()
      else {
        await expect(page.getByRole('form', { name: 'Product actions' })).toBeVisible()
        if (story === 'variant-selection') {
          await page.getByRole('radio', { name: '16 GB', exact: true }).check()
          await page.getByRole('button', { name: 'Add to cart', exact: true }).click()
          await expect(page.getByText('Synthetic cart callbacks: 1', { exact: true })).toBeVisible()
        }
      }
    }
  })
}
