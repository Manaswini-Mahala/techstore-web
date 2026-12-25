import { test, expect } from '@playwright/test'

test.beforeEach(async ({ context }) => {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === 'https://dummyjson.com') await route.fulfill({ json: {
      products: [{ id: 81, title: 'Synthetic laptop', price: 100, stock: 5, category: 'laptops' }],
      total: 1, skip: 0, limit: 1,
    } })
    else if (url.origin === 'https://api.frankfurter.dev') await route.fulfill({ json: [
      { base: 'USD', quote: 'INR', rate: 90, date: new Date().toISOString().slice(0, 10) },
    ] })
    else if (['http://localhost:4191', 'http://127.0.0.1:6006'].includes(url.origin)) await route.continue()
    else throw new Error(`Unexpected authentication request: ${url.origin}${url.pathname}`)
  })
})

for (const source of ['local', 'dummyjson']) {
  test(`${source} authentication remains API-off and source-correct across mode changes and refresh`, async ({ page }) => {
    const customers: string[] = []
    page.on('request', (request) => { if (request.url().includes('/v1/customer/')) customers.push(request.url()) })
    await page.goto(`/login?source=${source}`)
    await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Authentication is unavailable')
    await expect(page.getByLabel('Email', { exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeDisabled()
    await expect(page.getByRole('link', { name: 'TechStore home' })).toHaveAttribute('href', source === 'local' ? '/local/' : '/')
    await page.getByRole('link', { name: 'Sign up', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/register\\?source=${source}`))
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Full name')).toBeDisabled()
    expect(customers).toEqual([])
  })

  test(`${source} reset capability is scrubbed without persistence or unauthorized submission`, async ({ page }) => {
    await page.goto(`/reset-password?source=${source}#token=${'s'.repeat(43)}`)
    await expect(page.getByRole('heading', { name: 'Reset Password', exact: true })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/reset-password\\?source=${source}$`))
    await expect(page.getByText('Reset link received. You can now choose a new password.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reset Password', exact: true })).toBeDisabled()
    const stored = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '))
    expect(stored).not.toContain('s'.repeat(43))
    await page.reload()
    await expect(page.getByRole('alert')).toContainText('reopen the original link')
  })
}

test('invalid shared source metadata fails explicitly before runtime initialization', async ({ page }) => {
  for (const query of ['source=other', 'source=local&source=dummyjson', 'source=local&extra=1', 'source=local&returnTo=%2Fcart']) {
    await page.goto(`/login?${query}`)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveCount(0)
  }
})

test('controlled form stories retain keyboard validation, disabled states and responsive containment', async ({ page }) => {
  const story = 'authentication-authenticationview--registration'
  await page.goto(`http://127.0.0.1:6006/iframe.html?id=${story}&viewMode=story`)
  await page.waitForFunction((id) => document.documentElement.dataset.storybookPrepared === id, story)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Full name')).toBeFocused()
  await page.getByLabel('Password', { exact: true }).fill('SyntheticPass123')
  await page.getByRole('button', { name: 'Show password', exact: true }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  for (const width of [320, 360, 375, 600, 768, 900, 1024, 1064, 1065, 1100, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
})
