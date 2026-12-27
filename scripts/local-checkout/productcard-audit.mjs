import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';

const root = path.resolve('storybook-static');
const origin = 'http://127.0.0.1:6006';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    assert.equal(url.origin, origin, 'Isolated stories must not request external services.');
    const file = path.resolve(root, `.${decodeURIComponent(url.pathname)}`);
    assert.ok(file.startsWith(`${root}${path.sep}`));
    try {
      await route.fulfill({ body: await readFile(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await route.fulfill({ status: 404, body: 'Not found' });
    }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('the server responded with a status of 404')) errors.push(message.text());
  });
  for (const id of ['components-productcard--full', 'components-productcard--summary',
    'components-productcard--list', 'components-productcard--summary-list',
    'components-productcard--long-name', 'components-productcard--interactive',
    'features-relatedproducts--populated', 'wishlist-wishlistview--ready']) {
    await page.goto(`${origin}/iframe.html?id=${id}&viewMode=story`);
    await expect(page.locator('article').first()).toBeVisible();
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const measured = await page.locator('article').first().evaluate((card) => ({
        display: getComputedStyle(card).display,
        rows: getComputedStyle(card).gridTemplateRows,
        width: card.getBoundingClientRect().width,
        overflow: document.documentElement.scrollWidth > innerWidth,
        listingStyles: [...document.styleSheets].some((sheet) => sheet.href?.includes('/Discovery-')),
      }));
      assert.equal(measured.overflow, false, `${id} overflow at ${width}px`);
      assert.ok(measured.width > 0 && measured.width <= width);
      assert.equal(measured.listingStyles, false, `${id} must not load Listing styles.`);
      if (id === 'components-productcard--full') {
        assert.equal(measured.display, 'grid');
        assert.notEqual(measured.rows, 'none');
        assert.notEqual(measured.rows, 'subgrid');
      }
    }
    if (id === 'components-productcard--interactive') {
      await page.getByRole('button', { name: /Add .* to cart/ }).click();
      await expect(page.getByRole('status')).toContainText('Synthetic add callbacks: 1');
    }
    console.log(`PRODUCTCARD_AUDIT_PASSED ${id} widths=375,1280`);
  }
  await page.goto(`${origin}/iframe.html?id=account-addresseditor--new-address&viewMode=story`);
  await expect(page.getByLabel('Address label', { exact: true })).toHaveValue('Synthetic New Address', { timeout: 15000 });
  await expect(page.getByLabel('Postal Code', { exact: true })).toHaveValue('560001');
  await expect(page.getByRole('button', { name: 'Save Address', exact: true })).toBeEnabled();
  assert.deepEqual(errors, []);
  console.log('ISOLATED_ADDRESS_STORY_PASSED');
} finally {
  await browser.close();
}
