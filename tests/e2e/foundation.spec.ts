import { test as base, expect } from '@playwright/test'
import { pendingRoutes } from '../../src/content/routes'

const allowedOrigins = new Set([
  'http://127.0.0.1:4191',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:6006',
])

const test = base.extend<{ networkGuard: undefined }>({
  networkGuard: [async ({ context, page }, use) => {
    const blocked: string[] = []
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (allowedOrigins.has(url.origin)) await route.continue()
      else {
        blocked.push(`${url.origin}${url.pathname}`)
        await route.abort('blockedbyclient')
      }
    })
    await use(undefined)
    expect(blocked, 'No EDS, DA.live, Railway or other external requests are permitted.').toEqual([])
    expect(errors, 'The foundation must not throw browser runtime errors.').toEqual([])
  }, { auto: true }],
})

test('development shell renders, navigates and uses local fonts without external requests', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A familiar store.An independent foundation.')
  await page.getByRole('button', { name: 'Select preview', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Preview selected' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'Local catalogue', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Local product listing' })).toBeVisible()
  await expect(page.getByText('This route is not implemented.', { exact: false })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Local product listing' })).toBeVisible()
  await page.goto('/product?productId=81&source=dummyjson')
  await expect(page.getByRole('heading', { name: 'Product detail' })).toBeVisible()
  const fontLoaded = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check('16px roboto')
  })
  expect(fontLoaded).toBe(true)
  expect(errors).toEqual([])
})

test('production deep links and mobile layout remain explicit and usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('http://127.0.0.1:4173/local/payment')
  await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Return to the foundation' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goto('http://127.0.0.1:4173/not-a-storefront-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

for (const { path, title } of pendingRoutes) {
  test(`pending route ${path} does not expose customer operations`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByText('This route is not implemented.', { exact: false })).toBeVisible()
    await expect(page.getByRole('button')).toHaveCount(0)
  })
}

test('Storybook serves the normal Button without APIs', async ({ page }) => {
  await page.goto('http://127.0.0.1:6006/iframe.html?id=components-button--normal&viewMode=story')
  await expect(page.getByRole('button', { name: 'Explore TechStore' })).toBeEnabled()
})

test('Storybook serves the disabled Button without APIs', async ({ page }) => {
  await page.goto('http://127.0.0.1:6006/iframe.html?id=components-button--disabled&viewMode=story')
  await expect(page.getByRole('button', { name: 'Explore TechStore' })).toBeDisabled()
})

test('Storybook serves the loading Button without APIs', async ({ page }) => {
  await page.goto('http://127.0.0.1:6006/iframe.html?id=components-button--loading&viewMode=story')
  await expect(page.getByRole('button', { name: 'Preparing preview...' })).toHaveAttribute('aria-busy', 'true')
})

test('Storybook serves the interactive Button without APIs', async ({ page }) => {
  await page.goto('http://127.0.0.1:6006/iframe.html?id=components-button--interactive&viewMode=story')
  await expect(page.getByRole('button', { name: 'Select preview' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Select preview' }).click()
  await expect(page.getByRole('button', { name: 'Preview selected' })).toHaveAttribute('aria-pressed', 'true')
})
