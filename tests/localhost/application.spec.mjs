import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startIsolatedBackend, assertBackendPortFree } from '../../scripts/isolated-backend.mjs';

const password = 'Synthetic-Test-Only-8!';
const widths = [320, 360, 375, 600, 768, 900, 1024, 1064, 1065, 1100, 1280, 1440, 1600];
let harness;
test.beforeAll(() => {
  const commands = execFileSync('powershell', ['-NoProfile', '-Command',
    '$ids = Get-NetTCPConnection -State Listen -LocalPort 4191 | Select-Object -ExpandProperty OwningProcess -Unique; '
    + 'foreach ($id in $ids) { (Get-CimInstance Win32_Process -Filter "ProcessId=$id").CommandLine }'],
  ).toString().trim().toLowerCase();
  assert.ok([...commands.matchAll(/"([^"]+)"/g)].map((match) => resolve(match[1]))
    .includes(resolve('node_modules', 'vite', 'bin', 'vite.js').toLowerCase()), 'Frontend listener is not this checkout.');
});
test.beforeEach(async () => { harness = await startIsolatedBackend(); });
test.afterEach(async () => { await harness.stop(); await assertBackendPortFree(); });

async function mountApplication(context, source, path) {
  const unexpected = [];
  const errors = [];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://localhost:4191' && url.pathname === '/src/data/coupons.json') {
      await route.fulfill({ json: { version: 1, coupons: [{ code: 'TECH10', active: true, type: 'percentage', basisPoints: 1000 }] } });
    } else if (['http://localhost:4191', 'http://localhost:3003'].includes(url.origin)) await route.continue();
    else { unexpected.push(`${url.origin}${url.pathname}`); await route.abort('blockedbyclient'); }
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => { errors.push(error.message); });
  await page.goto('/src/domain/config/platform.js');
  await page.setContent('<!doctype html><html><head><title>Synthetic TechStore application</title></head><body><div id="root"></div></body></html>');
  const products = await harness.inputs.loadProducts(source);
  await page.evaluate(async ({ source, path, products }) => {
    history.replaceState(null, '', path);
    // The same development preamble Vite supplies to index.html, in this inert,
    // real loopback document. Neither main.tsx nor the reused server is modified.
    const refresh = (await import('/@react-refresh')).default;
    refresh.injectIntoGlobalHook(window);
    window.$RefreshReg$ = () => {};
    window.$RefreshSig$ = () => (type) => type;
    window.__vite_plugin_react_preamble_installed__ = true;
    const { mount } = await import('/tests/localhost/mount-app.ts');
    const mounted = await mount(source, products);
    window.applicationTestRuntime = mounted.runtime;
    window.applicationTestDispose = mounted.dispose;
  }, { source, path, products });
  return { page, unexpected, errors };
}
async function register(page, address) {
  await page.getByLabel('Full name', { exact: true }).fill('Synthetic Shopper');
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Registration request received.' })).toBeVisible();
}
async function login(page, address, secret = password) {
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
}
async function capture(page, name) {
  if (!process.env.PHASE5_VISUAL_DIR) return;
  await mkdir(process.env.PHASE5_VISUAL_DIR, { recursive: true });
  await page.screenshot({ path: join(process.env.PHASE5_VISUAL_DIR, `${name}.png`), fullPage: true });
  if (name.endsWith('-375')) {
    const snapshot = await page.evaluate(() => ({
      app: window.applicationTestRuntime.state.getState(),
      prices: window.applicationTestRuntime.pricing.getSnapshot(),
    }));
    await writeFile(join(process.env.PHASE5_VISUAL_DIR, `${name.replace(/-375$/, '')}-fixture.json`), JSON.stringify(snapshot));
  }
}

for (const source of ['local', 'dummyjson']) {
  test(`${source} real React authentication, cart, coupons, Wishlist and GET-only uncertainty recovery`, async ({ browser }) => {
    const context = await browser.newContext();
    try {
      const { page, unexpected, errors } = await mountApplication(context, source, `/register?source=${source}`);
      const address = `phase5-ui-${crypto.randomUUID()}@example.test`;
      const id = source === 'local' ? 'P001' : '81';
      const name = source === 'local' ? 'Synthetic Local phone' : 'Synthetic Dummy phone';
      await register(page, address);
      await page.locator('#main').getByRole('link', { name: 'Sign in', exact: true }).click();
      await login(page, address);
      await page.getByRole('link', { name: 'Products', exact: true }).click();
      await page.getByRole('button', { name: `Add ${name} to cart`, exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: `${name} has been added to your cart.` })).toBeVisible();
      await page.getByRole('button', { name: `Add ${name} to wishlist`, exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Added to wishlist.' })).toBeVisible();
      await page.getByRole('link', { name: /Cart/ }).click();
      await expect(page).toHaveURL(new RegExp(`${source === 'local' ? '/local/cart' : '/cart'}$`));
      await page.getByRole('button', { name: `Increase quantity for ${name.toLowerCase()}`, exact: true }).click();
      await expect(page.getByLabel(`Quantity for ${name}`)).toHaveValue('2');
      await expect(page.getByRole('status').filter({ hasText: `${name} quantity updated to 2.` })).toBeVisible();
      await page.getByLabel('Coupon code').fill('TECH10');
      await page.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'TECH10 applied.' })).toBeVisible();
      await expect(page.locator('[data-total="true"] dd')).toHaveText('₹1,911.60');
      await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled();
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await capture(page, `react-${source}-cart-${width}`);
      }
      await page.getByRole('button', { name: 'Save for later' }).click();
      await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Move to cart' }).click();
      await expect(page.getByLabel(`Quantity for ${name}`)).toHaveValue('1');
      await page.getByRole('link', { name: 'Wishlist', exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/account/wishlist\\?source=${source}$`));
      await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', `/product?productId=${id}&source=${source}`);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await capture(page, `react-${source}-wishlist-${width}`);
      }
      await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
      await page.setViewportSize({ width: 375, height: 500 });
      await page.getByLabel('Search saved items').fill('no match');
      await expect(page.getByText('No saved items match your search.')).toBeVisible();
      await page.getByRole('button', { name: 'Clear search' }).click();
      await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
      await page.setViewportSize({ width: 1280, height: 900 });
      let dispatched = 0;
      await context.route('http://localhost:3003/v1/customer/commerce/**', async (route) => {
        if (route.request().method() === 'POST' && route.request().url().endsWith('/cart')) {
          dispatched += 1;
          await route.fetch();
          await route.abort('failed');
        } else await route.continue();
      });
      await page.getByRole('button', { name: `Add ${name} to cart`, exact: true }).click();
      await expect(page.getByRole('region', { name: 'Notifications' }).getByRole('alert')
        .filter({ hasText: 'The outcome is not confirmed.' })).toBeVisible();
      await expect(page.getByRole('button', { name: `Add ${name} to cart`, exact: true })).toBeDisabled();
      await page.getByRole('button', { name: 'Recover operation' }).click();
      await expect.poll(() => page.evaluate(() => window.applicationTestRuntime.state.getState().commerce.recoveryStatus)).toBe('clear');
      expect(dispatched).toBe(1);
      expect(await page.evaluate(() => window.applicationTestRuntime.state.getState().cart[0]?.quantity)).toBe(2);
      await context.unroute('http://localhost:3003/v1/customer/commerce/**');
      await page.getByRole('button', { name: `Remove ${name} from wishlist`, exact: true }).click();
      await expect(page.getByText('Your wishlist is empty.', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Sign out', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
      expect(unexpected).toEqual([]);
      expect(errors).toEqual([]);
      expect(harness.safety()).toMatchObject({ providerAttempts: 0, outboundAttempts: 0, requireAccountCartPayments: true });
    } finally { await context.close(); }
  });
}

test('real React private reset delivery is scrubbed, single-use and enables only the new password', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const address = `phase5-reset-${crypto.randomUUID()}@example.test`;
    const registered = await mountApplication(context, 'local', '/register?source=local');
    await register(registered.page, address);
    await registered.page.locator('#main').getByRole('link', { name: 'Sign in', exact: true }).click();
    await registered.page.getByRole('link', { name: 'Forgot password?', exact: true }).click();
    await registered.page.getByLabel('Email', { exact: true }).fill(address);
    await registered.page.getByRole('button', { name: 'Send Reset Link' }).click();
    await expect(registered.page.getByRole('status').filter({ hasText: 'Request received. If eligible' })).toBeVisible();
    const delivery = harness.takeResetForTest(address);
    assert.ok(delivery, 'Private reset delivery was not produced.');
    await registered.page.close();
    const reset = await mountApplication(context, 'local', `/reset-password?source=local#token=${delivery.token}`);
    expect(await reset.page.evaluate(() => location.hash === '' && !location.search.includes('token'))).toBe(true);
    await reset.page.getByLabel('New Password', { exact: true }).fill(`${password}New`);
    await reset.page.getByLabel('Confirm New Password', { exact: true }).fill(`${password}New`);
    await reset.page.getByRole('button', { name: 'Reset Password', exact: true }).click();
    await expect(reset.page.getByRole('status').filter({ hasText: 'Your password has been updated.' })).toBeVisible();
    expect(await reset.page.evaluate(() => window.applicationTestRuntime.getResetToken() === null)).toBe(true);
    expect(await reset.page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)]
      .every((value) => !value.includes('token')))).toBe(true);
    await reset.page.getByRole('link', { name: 'Back to Login' }).click();
    await login(reset.page, address, `${password}New`);
    expect(reset.unexpected).toEqual([]);
    expect(reset.errors).toEqual([]);
    expect(harness.safety()).toMatchObject({ providerAttempts: 0, outboundAttempts: 0 });
  } finally { await context.close(); }
});
