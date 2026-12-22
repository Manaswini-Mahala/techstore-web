import { test as base, expect } from '@playwright/test'

interface SyntheticProduct {
  id: number
  title: string
  name: string
  price?: number
  stock: number
  brand: string
  category: string
  description: string
}
interface DiscoveryFixture {
  products: SyntheticProduct[]
  failures: number
  ratesFail: boolean
  catalogueGate?: Promise<void>
  pricingGate?: Promise<void>
  catalogueRequests: string[]
  pricingRequests: string[]
}
const test = base.extend<{ discoveryFixture: DiscoveryFixture }>({
  discoveryFixture: [async ({ context, page }, use) => {
    const fixture: DiscoveryFixture = {
      products: Array.from({ length: 25 }, (_, index) => {
        const name = `${index % 2 ? 'Red Tablet' : 'Blue Laptop'} ${String(index + 1).padStart(2, '0')}`
        return {
          id: index + 1001, title: name, name, price: index * 10, stock: index,
          brand: ['Alpha', 'Beta', 'Delta', 'Echo', 'Gamma', 'Zebra'][index % 6]!,
          category: ['Audio', 'Computers', 'Displays', 'Gaming', 'Tablets'][index % 5]!,
          description: 'Synthetic descriptive text, not a title search match.',
        }
      }),
      failures: 0, ratesFail: false, catalogueRequests: [], pricingRequests: [],
    }
    const prohibited: string[] = []
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const localCatalogue = /\/(?:src\/data\/products\.json|assets\/products-[^/]+\.json)$/.test(url.pathname)
      if ((url.origin === 'https://dummyjson.com' && url.pathname === '/products') || localCatalogue) {
        fixture.catalogueRequests.push(url.href)
        if (fixture.catalogueGate) await fixture.catalogueGate
        if (fixture.failures > 0) {
          fixture.failures -= 1
          await route.fulfill({ status: 503, json: { error: 'Synthetic catalogue outage' } })
        } else {
          await route.fulfill({ json: localCatalogue ? fixture.products.map(({ id, ...product }) => ({ ...product, id: `TEST-${id}` }))
            : { products: fixture.products, total: fixture.products.length, skip: 0, limit: fixture.products.length } })
        }
      } else if (url.origin === 'https://api.frankfurter.dev' && url.pathname === '/v2/rates') {
        fixture.pricingRequests.push(url.href)
        if (fixture.pricingGate) await fixture.pricingGate
        await route.fulfill(fixture.ratesFail ? { status: 503, json: { error: 'Synthetic FX outage' } } : {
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
    expect(prohibited, 'No customer, payment, EDS, DA.live or other external connections.').toEqual([])
    expect(errors, 'Discovery must not throw browser runtime errors.').toEqual([])
    if (new URL(page.url()).port === '6006') {
      expect(fixture.catalogueRequests).toEqual([])
      expect(fixture.pricingRequests).toEqual([])
    }
  }, { auto: true }],
})

for (const path of ['/', '/local']) {
  test(`${path} uses its document source, shared pricing and cards without refetching on UI changes`, async ({ page, discoveryFixture: fixture }) => {
    await page.goto(path)
    const products = page.getByRole('list', { name: 'Products', exact: true })
    await expect(products.getByRole('article')).toHaveCount(6)
    await expect(products.getByRole('link').first()).toHaveText('Blue Laptop 01')
    await expect(products).toContainText('0.00')
    await expect(page.getByText('1-6 of 25 products', { exact: true })).toBeVisible()
    await expect(products.getByRole('button', { name: /to cart$/ }).first()).toBeDisabled()
    await expect(products.getByRole('button', { name: /to wishlist$/ }).first()).toBeDisabled()
    await page.getByRole('button', { name: 'Page 5', exact: true }).click()
    await expect(products.getByRole('article')).toHaveCount(1)
    await page.getByRole('combobox', { name: 'Sort products' }).selectOption('price-desc')
    await expect(products.getByRole('article')).toHaveCount(6)
    await expect(products.getByRole('link').first()).toHaveText('Blue Laptop 25')
    await page.getByRole('button', { name: 'List', exact: true }).click()
    await expect(products).toHaveAttribute('data-layout', 'list')
    await page.getByRole('checkbox', { name: 'Audio (5)', exact: true }).check()
    await expect(page.getByText('1-5 of 5 products', { exact: true })).toBeVisible()
    expect(fixture.catalogueRequests).toHaveLength(1)
    expect(fixture.pricingRequests).toHaveLength(1)
    await products.getByRole('link').first().click()
    await expect(page.getByRole('heading', { name: 'Product detail', exact: true })).toBeVisible()
    expect(new URL(page.url()).searchParams.get('source')).toBe(path === '/' ? 'dummyjson' : 'local')
  })
}

test('all-term title search debounces, survives sort/comparison and cancels pending drafts on clear', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Search products', exact: true })
  await expect(search).toBeEnabled()
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
  await search.fill('LAPTOP blue')
  await page.getByRole('combobox', { name: 'Sort products' }).selectOption('name-desc')
  await page.getByRole('checkbox', { name: /^Compare / }).first().check()
  await expect(search).toHaveValue('LAPTOP blue')
  await page.clock.runFor(299)
  await expect(page.getByText('1-6 of 25 products', { exact: true })).toBeVisible()
  await page.clock.runFor(1)
  await expect(page.getByText('1-6 of 13 products', { exact: true })).toBeVisible()
  await search.fill('descriptive')
  await page.clock.runFor(300)
  await expect(page.getByText('No products match your filters.')).toBeVisible()
  await search.fill('uncommitted draft')
  await page.getByRole('button', { name: 'Clear search', exact: true }).click()
  await page.clock.runFor(1000)
  await expect(page.getByText('1-6 of 25 products', { exact: true })).toBeVisible()
  await expect(search).toHaveValue('')
})

test('category, brand, canonical USD bounds, individual chips and Clear All share domain commands', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Audio (5)', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Alpha (5)', exact: true }).check()
  await expect(page.getByText('1-1 of 1 product', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remove Brand: Alpha', exact: true }).click()
  await expect(page.getByText('1-5 of 5 products', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear all', exact: true }).click()
  const minimum = page.getByRole('spinbutton', { name: 'Minimum price (USD)' })
  const maximum = page.getByRole('spinbutton', { name: 'Maximum price (USD)' })
  await minimum.fill('20')
  await maximum.fill('50')
  await expect(page.getByText('1-4 of 4 products', { exact: true })).toBeVisible()
  await minimum.fill('60')
  await expect(minimum).toHaveAttribute('aria-invalid', 'true')
  await expect(minimum).toHaveAccessibleDescription('Enter non-negative prices with minimum no greater than maximum.')
  await expect(page.getByText('1-4 of 4 products', { exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Sort products' }).selectOption('rating-desc')
  await expect(minimum).toHaveValue('60')
  await page.getByRole('button', { name: 'Remove Minimum (USD): 20', exact: true }).click()
  await expect(minimum).toHaveValue('')
  await expect(page.getByText('1-6 of 6 products', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear all', exact: true }).click()
  await expect(page.getByText('1-6 of 25 products', { exact: true })).toBeVisible()
  await minimum.fill('0')
  await expect(page.getByRole('button', { name: 'Remove Minimum (USD): 0', exact: true })).toBeVisible()
})

test('anchored View All is alphabetic, prefix-only, keyboard dismissible and based on the complete catalogue', async ({ page }) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'View all Brands', exact: true })
  await trigger.click()
  const popup = page.getByRole('dialog', { name: 'All Brands', exact: true })
  await expect(popup).toBeVisible()
  const search = popup.getByRole('searchbox', { name: 'Search Brands' })
  await expect(search).toBeFocused()
  await search.fill(' eC')
  await expect(popup.getByRole('checkbox')).toHaveCount(1)
  await expect(popup.getByRole('checkbox')).toHaveAccessibleName('Echo (4)')
  await search.fill('cho')
  await expect(popup.getByText('No matching options.')).toBeVisible()
  await search.fill('')
  expect(await popup.getByRole('heading').allTextContents()).toEqual(['A', 'B', 'D', 'E', 'G', 'Z'])
  await popup.getByRole('checkbox', { name: 'Zebra (4)' }).check()
  await expect(popup.getByRole('checkbox', { name: 'Alpha (5)' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(popup).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.getByText('1-4 of 4 products', { exact: true })).toBeVisible()
})

test('three comparison selections remain ordered across pages and allow deselection', async ({ page }) => {
  await page.goto('/')
  const comparisons = page.getByRole('checkbox', { name: /^Compare / })
  await expect(comparisons).toHaveCount(6)
  await comparisons.nth(0).check()
  await comparisons.nth(1).check()
  await comparisons.nth(2).check()
  await expect(comparisons.nth(3)).toBeDisabled()
  await expect(comparisons.nth(0)).toBeEnabled()
  await page.getByRole('button', { name: 'Page 2', exact: true }).click()
  await expect(comparisons.nth(0)).toBeDisabled()
  await page.getByRole('button', { name: 'Page 1', exact: true }).click()
  await expect(comparisons.nth(0)).toBeChecked()
  await comparisons.nth(1).uncheck()
  await comparisons.nth(3).check()
  await expect(page.getByText('3 of 3 selected for comparison. The comparison view is pending.')).toBeVisible()
})

test('mobile progressive fallback appends eight and resets on sort with two-column cards', async ({ page, discoveryFixture: fixture }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'IntersectionObserver', { value: undefined }) })
  await page.setViewportSize({ width: 540, height: 900 })
  await page.goto('/')
  const products = page.getByRole('list', { name: 'Products', exact: true })
  await expect(products.getByRole('article')).toHaveCount(8)
  const columns = await products.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length)
  expect(columns).toBe(2)
  for (const count of [16, 24, 25]) {
    await page.getByRole('button', { name: 'Load more products', exact: true }).click()
    await expect(products.getByRole('article')).toHaveCount(count)
  }
  await expect(page.getByText('You have reached the end of the products.')).toBeVisible()
  await page.getByRole('combobox', { name: 'Sort products' }).selectOption('name-desc')
  await expect(products.getByRole('article')).toHaveCount(8)
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(products).toHaveAttribute('data-layout', 'list')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(fixture.catalogueRequests).toHaveLength(1)
})

test('mobile observer appends a batch when its sentinel enters the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 540, height: 900 })
  await page.goto('/')
  const products = page.getByRole('list', { name: 'Products', exact: true })
  await expect(products.getByRole('article')).toHaveCount(8)
  await page.getByRole('button', { name: 'Load more products', exact: true }).scrollIntoViewIfNeeded()
  await expect(products.getByRole('article')).toHaveCount(16)
})

test('mobile dialog applies immediately, traps focus, locks scrolling and restores the trigger on Apply or Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Filters', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true })
  await expect(dialog).toHaveCSS('width', '375px')
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')
  await dialog.getByRole('checkbox', { name: 'Audio (5)', exact: true }).check()
  await dialog.getByRole('button', { name: 'Apply filters', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.getByText('1-5 of 5 products', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  await trigger.click()
  await dialog.getByRole('button', { name: 'Apply filters', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close Filters', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('1065px transition resets result windows and releases the open mobile dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1064, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('article')).toHaveCount(8)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.setViewportSize({ width: 1065, height: 900 })
  await expect(page.getByRole('dialog', { name: 'Filters', exact: true })).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  await expect(page.getByRole('button', { name: 'View all Brands', exact: true })).toBeVisible()
})

test('mobile Apply keeps invalid USD drafts open and focuses their error without committing a second store', async ({ page }) => {
  await page.setViewportSize({ width: 540, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true })
  await dialog.getByRole('button', { name: 'Price range (USD)', exact: true }).click()
  const minimum = dialog.getByRole('spinbutton', { name: 'Minimum price (USD)' })
  const maximum = dialog.getByRole('spinbutton', { name: 'Maximum price (USD)' })
  await minimum.fill('20')
  await maximum.fill('50')
  await minimum.fill('60')
  await dialog.getByRole('button', { name: 'Brands', exact: true }).click()
  await dialog.getByRole('button', { name: 'Apply filters', exact: true }).click()
  await expect(dialog).toBeVisible()
  await expect(minimum).toBeFocused()
  await expect(dialog.getByRole('button', { name: 'Remove Minimum (USD): 20', exact: true })).toBeVisible()
  await maximum.fill('70')
  await dialog.getByRole('button', { name: 'Apply filters', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.getByText('1-2 of 2 products', { exact: true })).toBeVisible()
})

test('client-side source mismatches require a document reload instead of switching catalogue authority', async ({ page, discoveryFixture: fixture }) => {
  await page.goto('/')
  await expect(page.getByRole('article')).toHaveCount(6)
  await page.evaluate(() => {
    history.pushState(null, '', '/local')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('heading', { name: 'Catalogue reload required', exact: true })).toBeVisible()
  expect(fixture.catalogueRequests).toHaveLength(1)
  await page.getByRole('link', { name: 'Reload with this catalogue', exact: true }).click()
  await expect(page.getByTestId('catalogue-status')).toContainText('local: ready')
  await page.evaluate(() => {
    history.pushState(null, '', '/')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('heading', { name: 'Catalogue reload required', exact: true })).toBeVisible()
  expect(fixture.catalogueRequests).toHaveLength(2)
})

test('catalogue loading, failure, lifecycle retry and empty catalogue are distinct', async ({ page, discoveryFixture: fixture }) => {
  let release = () => {}
  fixture.catalogueGate = new Promise<void>((resolve) => { release = resolve })
  fixture.failures = 1
  fixture.products = []
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('Loading products...', { exact: true })).toBeVisible()
  release()
  await expect(page.getByText('Products could not be loaded. Please try again.')).toBeVisible()
  await page.getByRole('button', { name: 'Retry products', exact: true }).click()
  await expect(page.getByText('No products are available yet.')).toBeVisible()
  expect(fixture.catalogueRequests).toHaveLength(2)
})

test('INR pricing loading and failure never become USD fallback', async ({ page, discoveryFixture: fixture }) => {
  let release = () => {}
  fixture.pricingGate = new Promise<void>((resolve) => { release = resolve })
  fixture.ratesFail = true
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('article').first().getByText('Loading price...')).toBeVisible()
  release()
  await expect(page.getByRole('article').first().getByText('Price unavailable')).toBeVisible()
  await expect(page.getByRole('article').first()).not.toContainText('USD')
})

test('long content, missing optional fields, keyboard focus and forced colors fit narrow layouts', async ({ page, discoveryFixture: fixture }) => {
  fixture.products = [{
    id: 1001, name: '', title: `Laptop ${'LongUnbrokenProductName'.repeat(12)}`, stock: 0, brand: '', category: '',
    description: '',
  }]
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByRole('article')).toBeVisible()
  await expect(page.getByRole('article').getByText('Price unavailable')).toBeVisible()
  const filters = page.getByRole('button', { name: 'Filters', exact: true })
  await filters.focus()
  await expect(filters).toBeFocused()
  await expect(filters).toHaveCSS('outline-width', '3px')
  await page.keyboard.press('Space')
  await expect(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(filters).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('discovery filter and pagination stories stay isolated without runtime providers', async ({ page }) => {
  for (const [story, control] of [
    ['features-discoveryfilters--desktop', 'View all Brands'],
    ['features-discoverypagination--interactive', 'Page 1'],
  ]) {
    await page.goto(`http://127.0.0.1:6006/iframe.html?id=${story}&viewMode=story`)
    await page.waitForFunction((id) => document.documentElement.dataset.storybookPrepared === id, story)
    await expect(page.getByRole('button', { name: control, exact: true })).toBeVisible()
  }
})
