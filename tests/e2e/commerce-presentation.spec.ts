import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const widths = [320, 360, 375, 600, 768, 900, 1024, 1064, 1065, 1100, 1280, 1440, 1600]
test.beforeEach(async ({ context }) => {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === 'http://127.0.0.1:6006') await route.continue()
    else throw new Error(`Unexpected presentation request: ${url.origin}${url.pathname}`)
  })
})
async function capture(page: import('@playwright/test').Page, name: string) {
  if (!process.env.PHASE5_VISUAL_DIR) return
  await mkdir(process.env.PHASE5_VISUAL_DIR, { recursive: true })
  await page.screenshot({ path: join(process.env.PHASE5_VISUAL_DIR, `${name}.png`), fullPage: true })
}

test('controlled commerce stories preserve containment, Wishlist tracks, errors and unavailable checkout', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const story of [
    'cart-cartline--long-content', 'cart-savedforlater--missing', 'cart-ordersummary--coupon-rejected',
    'wishlist-wishlistview--missing', 'components-commercestatus--uncertain',
  ]) {
    await page.goto(`http://127.0.0.1:6006/iframe.html?id=${story}&viewMode=story`)
    await page.waitForFunction((id) => document.documentElement.dataset.storybookPrepared === id, story)
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      if (story.startsWith('wishlist')) {
        const tracks = await page.getByRole('list', { name: 'Saved products' }).evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(' ').length)
        expect(tracks).toBe(width < 600 ? 1 : width < 1100 ? 2 : 4)
      }
      if ([375, 900, 1280].includes(width)) await capture(page, `react-story-${story}-${width}`)
    }
    if (story.includes('ordersummary')) {
      await expect(page.getByRole('alert')).toHaveText('This coupon code is not valid.')
      await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled()
    }
    if (story.includes('commercestatus')) await expect(page.getByRole('button', { name: 'Recover operation' })).toBeEnabled()
    await page.setViewportSize({ width: 375, height: 500 })
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' })
  }
  expect(errors).toEqual([])
})

test('four authentication modes have isolated matched-width visual evidence', async ({ page }) => {
  for (const mode of ['sign-in', 'registration', 'forgot-password', 'reset-password']) {
    const story = `authentication-authenticationview--${mode}`
    await page.goto(`http://127.0.0.1:6006/iframe.html?id=${story}&viewMode=story`)
    await page.waitForFunction((id) => document.documentElement.dataset.storybookPrepared === id, story)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const width of [375, 900, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await capture(page, `react-auth-${mode}-${width}`)
    }
  }
})
