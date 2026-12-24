import { test as base, expect } from '@playwright/test'
import { syntheticProduct } from '../../src/components/fixtures/products'
import { openStory, storybookOrigin } from './storybook'

const test = base.extend<{ presentationIsolation: undefined }>({
  presentationIsolation: [async ({ context, page }, use) => {
    const unexpected: string[] = []
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== storybookOrigin || /^\/src\/(?:app\/runtime|data)\//.test(url.pathname)) {
        unexpected.push(url.href)
        await route.abort('blockedbyclient')
      } else {
        await route.continue()
      }
    })
    await use(undefined)
    expect(unexpected, 'Presentation must not initialize runtime, catalogue, FX or customer connections.').toEqual([])
    expect(errors, 'Shared presentation must not throw browser runtime errors.').toEqual([])
  }, { auto: true }],
})

test('isolated store header follows responsive navigation and purple interaction states', async ({ page }) => {
  for (const story of ['responsive', 'local-catalogue', 'long-navigation']) {
    await page.setViewportSize({ width: 1280, height: 900 })
    await openStory(page, 'storeheader', story)
    const home = page.getByRole('link', { name: 'TechStore home', exact: true })
    await expect(home).toBeVisible()
    await home.hover()
    await expect(home).toHaveCSS('color', 'rgb(133, 0, 223)')
    for (const width of [320, 375, 899]) {
      await page.setViewportSize({ width, height: 900 })
      const trigger = page.getByRole('button', { name: 'Open navigation', exact: true })
      await trigger.click()
      await expect(page.getByRole('dialog', { name: 'Navigation', exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
  }
})

for (const story of [
  'full', 'summary', 'list', 'summary-list', 'long-name', 'missing-optional-fields',
  'missing-image', 'broken-image', 'loading-price', 'unavailable-price',
  'validated-discount', 'zero-values', 'disabled', 'selected', 'pending',
]) {
  test(`isolated ProductCard: ${story}`, async ({ page }) => {
    await openStory(page, 'productcard', story)
    const card = page.getByRole('article')
    await expect(card).toBeVisible()
    await expect(card.getByRole('heading')).toBeVisible()
    await expect(card.getByRole('link')).toHaveAttribute('href', '/product?productId=preview-laptop&source=local')
    if (story === 'missing-image' || story === 'broken-image') {
      await expect(card.getByRole('img', { name: `${syntheticProduct.name}: Image unavailable` })).toBeVisible()
    } else if (story === 'loading-price') {
      await expect(card.getByText('Loading price...')).toHaveAttribute('aria-busy', 'true')
    } else if (story === 'unavailable-price') {
      await expect(card.getByText('Price unavailable')).toBeVisible()
      await expect(card).not.toContainText('USD')
    } else if (story === 'validated-discount') {
      await expect(card.locator('del')).toContainText('INR 11,250.00')
      await expect(card.getByText('20% off')).toBeVisible()
    } else if (story === 'zero-values') {
      await expect(card.getByText('INR 0.00')).toBeVisible()
      await expect(card.getByRole('img', { name: 'Rating: 0 out of 5' })).toBeVisible()
    } else if (story === 'selected') {
      await expect(card.getByRole('checkbox')).toBeChecked()
      await expect(card.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
    } else if (story === 'disabled') {
      await expect(card.getByRole('checkbox')).toBeDisabled()
      for (const button of await card.getByRole('button').all()) await expect(button).toBeDisabled()
      await expect(card.getByRole('button', { name: `Add ${syntheticProduct.name} to cart` }))
        .toHaveAccessibleDescription('Customer actions are disabled in this preview.')
    } else if (story === 'pending') {
      await expect(card.locator('button[aria-busy="true"]')).toHaveCount(2)
      for (const button of await card.getByRole('button').all()) await expect(button).toBeDisabled()
    } else if (story === 'summary' || story === 'summary-list') {
      await expect(card.getByText('Preview / Laptops')).toHaveCount(0)
      await expect(card.getByRole('button')).toHaveCount(0)
    }
  })
}

test('card keyboard intents remain controlled, named and visibly focused', async ({ page }) => {
  await openStory(page, 'productcard', 'interactive')
  await expect(page.getByRole('article')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: syntheticProduct.name })).toBeFocused()
  await expect(page.getByRole('link')).toHaveCSS('outline-width', '3px')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('checkbox')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox')).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('Synthetic add callbacks: 1')
  await page.keyboard.press('Tab')
  const wishlist = page.getByRole('button', { name: `Add ${syntheticProduct.name} to wishlist` })
  await expect(wishlist).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: `Remove ${syntheticProduct.name} from wishlist` })).toHaveAttribute('aria-pressed', 'true')
})

for (const width of [320, 449, 450, 900, 1065]) {
  test(`card layout contains long content at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    for (const story of ['long-name', 'list']) {
      await openStory(page, 'productcard', story)
      const card = page.getByRole('article')
      await expect(card).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      const bounds = await card.boundingBox()
      if (!bounds) throw new Error('The rendered card must have layout bounds.')
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      if (story === 'long-name' && (width === 320 || width === 1065)) {
        const screenshot = test.info().outputPath(`card-${width}px.png`)
        await page.screenshot({ path: screenshot })
        await test.info().attach(`card-${width}px`, { path: screenshot, contentType: 'image/png' })
      }
    }
  })
}

test('swatches support native keyboard selection, unavailable choices and visible focus', async ({ page }) => {
  await openStory(page, 'swatchgroup', 'unavailable-choices')
  const silver = page.getByRole('radio', { name: 'Silver' })
  await expect(silver).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(silver).toBeFocused()
  await expect(silver.locator('..')).toHaveCSS('outline-width', '3px')
  await page.keyboard.press('ArrowRight')
  const purple = page.getByRole('radio', { name: 'Purple' })
  await expect(purple).toBeChecked()
  await expect(purple).toBeEnabled()
  await expect(purple).toHaveAccessibleDescription('Unavailable')
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeDisabled()
  await openStory(page, 'swatchgroup', 'broken-image')
  await expect(page.getByRole('radio', { name: 'Visible text fallback' })).toBeVisible()
  await page.getByRole('radio').check()
  await expect(page.getByRole('radio')).toBeChecked()
})

test('pending controls respect reduced motion and forced colors retain usable selections', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openStory(page, 'productcard', 'pending')
  const spinners = page.locator('button[aria-busy="true"] > span')
  await expect(spinners).toHaveCount(2)
  for (const spinner of await spinners.all()) await expect(spinner).toHaveCSS('animation-name', 'none')

  await page.emulateMedia({ forcedColors: 'active' })
  await openStory(page, 'productcard', 'selected')
  await expect(page.getByRole('button', { pressed: true })).toHaveCSS('outline-width', '2px')
  await openStory(page, 'swatchgroup', 'interactive')
  await expect(page.getByRole('radio', { name: 'Silver' })).toHaveCSS('opacity', '1')
  await page.getByRole('radio', { name: 'Purple' }).check()
  await expect(page.getByRole('radio', { name: 'Purple' })).toBeChecked()
})

test('standalone ratings and availability retain explicit zero and unknown states', async ({ page }) => {
  await openStory(page, 'rating', 'zero')
  await expect(page.getByRole('img', { name: 'Rating: 0 out of 5, 0 reviews' })).toBeVisible()
  await openStory(page, 'availability', 'unknown')
  await expect(page.getByText('Availability not provided')).toBeVisible()
})

test('dialog focuses input, contains Tab, keeps focus through updates and restores exact scroll state', async ({ page }) => {
  await openStory(page, 'dialog', 'interactive')
  const trigger = page.getByRole('button', { name: 'Open preview', exact: true })
  await expect(trigger).toBeVisible()
  await page.evaluate(() => { document.documentElement.style.overflow = 'clip' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Synthetic preview' })
  await expect(dialog).toHaveAccessibleDescription('An isolated native dialog. Nothing is submitted.')
  const input = dialog.getByRole('textbox', { name: 'Preview name' })
  await expect(input).toBeFocused()
  await input.fill('Still focused')
  await expect(input).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.getByRole('button', { name: 'Close Synthetic preview' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.getByRole('button', { name: 'Done', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close Synthetic preview' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'clip')
  await trigger.click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'clip')
})

test('dialog native close and unmount release resources and permit Strict Mode remount', async ({ page }) => {
  await openStory(page, 'dialog', 'interactive')
  const trigger = page.getByRole('button', { name: 'Open preview', exact: true })
  await trigger.click()
  await page.getByRole('dialog').evaluate((dialog: HTMLDialogElement) => dialog.close())
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
  await trigger.click()
  await page.getByRole('button', { name: 'Unmount dialog' }).click()
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
  await trigger.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('textbox')).toBeFocused()
  await page.getByRole('button', { name: 'Close Synthetic preview' }).click()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
})

test('initially open dialog survives Strict Mode effect replay', async ({ page }) => {
  await openStory(page, 'dialog', 'initially-open')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('textbox')).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
})

test('dialog ownership handoff never leaves a second modal or stale scroll lock', async ({ page }) => {
  await openStory(page, 'dialog', 'exclusive')
  const trigger = page.getByRole('button', { name: 'Open first dialog' })
  await trigger.click()
  await page.getByRole('button', { name: 'Open second dialog' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.getByRole('dialog', { name: 'Second preview' })).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
  await expect(trigger).toBeFocused()
})

test('long dialog content scrolls within a narrow viewport while close remains reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 })
  await openStory(page, 'dialog', 'long-content')
  await page.getByRole('button', { name: 'Open preview' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate((element) => element.scrollHeight <= window.innerHeight)).toBe(true)
  const close = dialog.getByRole('button', { name: 'Close Synthetic preview' })
  await expect(close).toBeInViewport()
  const screenshot = test.info().outputPath('narrow-dialog.png')
  await page.screenshot({ path: screenshot })
  await test.info().attach('narrow-dialog', { path: screenshot, contentType: 'image/png' })
  await close.click()
  await expect(page.getByRole('button', { name: 'Open preview' })).toBeFocused()
})

test('shared tabs glide only on selection while segmented controls retain pressed semantics', async ({ page }) => {
  await openStory(page, 'selectioncontrol', 'manual-tabs')
  const first = page.getByRole('tab', { name: 'overview', exact: true })
  const second = page.getByRole('tab', { name: 'specifications', exact: true })
  const indicator = page.getByRole('tablist').locator(':scope > span[aria-hidden="true"]')
  await expect(page.getByRole('tablist')).toHaveAttribute('data-measured', 'true')
  const initialPosition = await indicator.evaluate(node => getComputedStyle(node).transform)
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeFocused()
  await expect(first).toHaveAttribute('aria-selected', 'true')
  await expect(indicator).toHaveCSS('transform', initialPosition)
  await page.keyboard.press('Enter')
  await expect(second).toHaveAttribute('aria-selected', 'true')
  await expect(indicator).not.toHaveCSS('transform', initialPosition)
  await expect(page.getByRole('tabpanel', { name: 'specifications' })).toBeVisible()
  await openStory(page, 'selectioncontrol', 'segmented')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('tab')).toHaveCount(0)
})

test('confirmed button states never report success until the synthetic operation is confirmed', async ({ page }) => {
  await openStory(page, 'button', 'confirmed-states')
  await page.getByRole('button', { name: 'Save preview', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Saving preview...' })).toBeDisabled()
  await expect(page.getByRole('status')).toHaveText('Synthetic operation: pending')
  await page.getByRole('button', { name: 'Reject synthetic operation' }).click()
  await expect(page.getByRole('button', { name: 'Save preview', exact: true })).toHaveAttribute('data-status', 'error')
  await page.getByRole('button', { name: 'Save preview', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm synthetic success' }).click()
  await expect(page.getByRole('button', { name: 'Save preview', exact: true })).toHaveAttribute('data-status', 'success')
})

test('motion respects reduced preferences and preserves icon and press geometry', async ({ page }) => {
  await openStory(page, 'stateicon', 'interactive')
  const button = page.getByRole('button', { name: 'Toggle heart' })
  const icon = button.locator('[data-kind="heart"]')
  const before = await icon.boundingBox()
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  const after = await icon.boundingBox()
  expect(after!.width).toBe(before!.width)
  expect(after!.height).toBe(before!.height)
  await button.hover()
  const box = await button.boundingBox()
  await page.mouse.down()
  await expect(button).toHaveCSS('scale', '0.98')
  await page.mouse.up()
  await expect(button).toHaveCSS('scale', 'none')
  expect((await button.boundingBox())!.width).toBe(box!.width)
  await button.focus()
  await page.keyboard.down('Space')
  await expect(button).toHaveCSS('scale', '0.98')
  await page.keyboard.up('Space')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(icon.locator('span').first()).toHaveCSS('filter', 'none')
  await openStory(page, 'skeleton', 'block')
  await expect(page.locator('[aria-hidden="true"]').first()).toHaveCSS('animation-name', 'none')
})

test('summary skeletons reserve image geometry without clipping their content', async ({ page }) => {
  await openStory(page, 'relatedproducts', 'loading', 'features')
  const card = page.locator('article[data-presentation="summary"]').first()
  const geometry = await card.evaluate(node => {
    const box = node.getBoundingClientRect()
    const media = node.firstElementChild!.getBoundingClientRect()
    const body = node.lastElementChild!.getBoundingClientRect()
    const toolbar = node.closest('section')!.firstElementChild!.getBoundingClientRect()
    return { ratio: media.width / media.height, contentHeight: body.height, bottom: body.bottom, cardBottom: box.bottom, toolbarHeight: toolbar.height }
  })
  expect(geometry.ratio).toBeCloseTo(4 / 3, 1)
  expect(geometry.contentHeight).toBeGreaterThan(44)
  expect(geometry.toolbarHeight).toBeGreaterThanOrEqual(44)
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.cardBottom)
})
