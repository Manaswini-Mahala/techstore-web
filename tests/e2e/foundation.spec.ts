import { test as base, expect } from '@playwright/test'
import { pendingRoutes } from '../../src/content/routes'
import { openStory } from './storybook'

const allowedOrigins = new Set([
  'http://localhost:4191',
  'http://localhost:4173',
  'http://127.0.0.1:6006',
])

const test = base.extend<{ networkGuard: undefined }>({
  networkGuard: [async ({ context, page }, use) => {
    const blocked: string[] = []
    const errors: string[] = []
    const publicRequests: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin === 'https://dummyjson.com' && url.pathname === '/products') {
        publicRequests.push(url.href)
        await route.fulfill({ json: {
          products: [{ id: 81, title: 'Synthetic laptop', price: 100, stock: 7, brand: 'Fixture', category: 'laptops', sku: 'SYNTHETIC-81' }],
          total: 1, skip: 0, limit: 1,
        } })
      } else if (url.origin === 'https://api.frankfurter.dev' && url.pathname === '/v2/rates') {
        publicRequests.push(url.href)
        await route.fulfill({ json: ['INR', 'EUR', 'GBP'].map((quote, index) => ({
          base: 'USD', quote, rate: [90, 0.9, 0.8][index], date: new Date().toISOString().slice(0, 10),
        })) })
      } else if (allowedOrigins.has(url.origin)) await route.continue()
      else {
        blocked.push(`${url.origin}${url.pathname}`)
        await route.abort('blockedbyclient')
      }
    })
    await use(undefined)
    expect(blocked, 'No EDS, DA.live, Railway or other external requests are permitted.').toEqual([])
    expect(errors, 'The foundation must not throw browser runtime errors.').toEqual([])
    if (new URL(page.url()).port === '6006') expect(publicRequests, 'Storybook must not initialize real runtime providers.').toEqual([])
  }, { auto: true }],
})

test('storefront shell renders, navigates and uses local fonts without diagnostics or unexpected requests', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore our products')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article').locator('p[data-status="ready"]')).toContainText('₹9,000.00')
  await expect(page.getByRole('complementary', { name: 'Application runtime' })).toHaveCount(0)
  await expect(page.getByText('Storefront preview', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'Local catalogue', exact: true })).toHaveCount(0)
  await page.goto('/local/')
  await expect(page.getByRole('heading', { name: 'Explore our products' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Products', exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Products', exact: true }).getByRole('link').first()).toHaveAttribute('href', /source=local$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Explore our products' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Products', exact: true }).getByRole('link').first()).toHaveAttribute('href', /source=local$/)
  await page.goto('/product?productId=81&source=dummyjson')
  await expect(page.getByRole('heading', { name: 'Synthetic laptop', level: 1 })).toBeVisible()
  const fontLoaded = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check('16px roboto')
  })
  expect(fontLoaded).toBe(true)
  expect(errors).toEqual([])
})

test('production deep links and mobile layout remain explicit and usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('http://localhost:4173/local/payment')
  await expect(page.getByRole('heading', { name: 'Page unavailable', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click()
  await page.getByRole('link', { name: 'Products', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goto('http://localhost:4173/not-a-storefront-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

for (const { path, title } of pendingRoutes) {
  test(`pending route ${path} does not expose customer operations`, async ({ page }) => {
    const destination = path.endsWith('/order-confirmation') ? `${path}?orderId=synthetic-order` : path
    await page.goto(destination)
    if (path.startsWith('/account/') || /\/(?:checkout|payment|order-confirmation)$/.test(path)) {
      await expect(page.getByRole('heading', { name: 'Page unavailable', exact: true })).toBeVisible()
      await expect(page.getByRole('alert')).toContainText('Your session could not be verified')
    } else {
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
      await expect(page.getByText('This page is currently unavailable.', { exact: false })).toBeVisible()
    }
    await expect(page.getByRole('button')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(/Migration pending|configured catalogue|foundation|route map|DummyJSON/)
  })
}

test('route changes retain one catalogue/pricing initialization and keep customer APIs disabled', async ({ page }) => {
  const catalogues: string[] = []
  const rates: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith('https://dummyjson.com/products')) catalogues.push(request.url())
    if (request.url().startsWith('https://api.frankfurter.dev/')) rates.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('article').locator('p[data-status="ready"]')).toContainText('₹9,000.00')
  await page.getByRole('link', { name: 'My account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
  await page.getByRole('link', { name: 'Products', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore our products')
  expect(catalogues).toHaveLength(1)
  expect(rates).toHaveLength(1)
  await expect(page.getByRole('button', { name: 'Add Synthetic laptop to cart', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Add Synthetic laptop to wishlist', exact: true })).toBeDisabled()
})

test('missing and invalid product references never become successful products', async ({ page }) => {
  await page.goto('/product')
  await expect(page.getByText('No product selected.', { exact: true })).toBeVisible()
  await page.goto('/product?productId=does-not-exist&source=dummyjson')
  await expect(page.getByText('Product not found.', { exact: true })).toBeVisible()
  await page.goto('/product?productId=81&source=foreign')
  await expect(page.getByText('This product link is invalid.', { exact: true })).toBeVisible()
})

test('an unavailable INR rate stays unavailable rather than displaying USD fallback prices', async ({ context, page }) => {
  await context.route('https://api.frankfurter.dev/**', (route) => route.fulfill({ status: 503, json: { error: 'Synthetic outage' } }))
  await page.goto('/')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article').locator('p[data-status="unavailable"]')).toHaveText('Price unavailable')
  await expect(page.getByRole('article').locator('p[data-status="ready"]')).toHaveCount(0)
})

test('password reset fragments are scrubbed before the pending screen renders', async ({ page }) => {
  const token = 's'.repeat(43)
  await page.goto(`/reset-password#token=${token}`)
  await expect(page.getByRole('heading', { name: 'Reset password', exact: true })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
})

test('Storybook serves the normal Button without APIs', async ({ page }) => {
  await openStory(page, 'button', 'normal')
  await expect(page.getByRole('button', { name: 'Explore TechStore' })).toBeEnabled()
})

test('runtime diagnostics are available only in an isolated developer story without provider initialization', async ({ page }) => {
  await page.goto('http://127.0.0.1:6006/iframe.html?id=development-runtimestatus--isolated&viewMode=story')
  await page.waitForFunction(() => document.documentElement.dataset.storybookPrepared === 'development-runtimestatus--isolated')
  await expect(page.getByTestId('catalogue-status')).toHaveText('local: idle (0 products)')
  await expect(page.getByText('Disabled; no customer API requests', { exact: true })).toBeVisible()
})

test('Storybook serves the disabled Button without APIs', async ({ page }) => {
  await openStory(page, 'button', 'disabled')
  await expect(page.getByRole('button', { name: 'Explore TechStore' })).toBeDisabled()
})

test('Storybook serves the loading Button without APIs', async ({ page }) => {
  await openStory(page, 'button', 'loading')
  await expect(page.getByRole('button', { name: 'Preparing preview...' })).toHaveAttribute('aria-busy', 'true')
})

test('Storybook serves the interactive Button without APIs', async ({ page }) => {
  await openStory(page, 'button', 'interactive')
  await expect(page.getByRole('button', { name: 'Select preview' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Select preview' }).click()
  await expect(page.getByRole('button', { name: 'Preview selected' })).toHaveAttribute('aria-pressed', 'true')
})
