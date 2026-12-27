import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { chromium, expect } from '@playwright/test';
import baseConfiguration from '../vite.config.ts';
import { assertBackendPortFree, startIsolatedBackend } from './isolated-backend.mjs';
import { loadManualAcceptanceData, createManualAcceptanceInputs } from './manual-acceptance-data.mjs';
import { calculateOrderTotals, calculateDisplayTotals } from '../src/domain/selectors/order-selectors.js';
import { canonicalPriceMinor, resolveCartProduct } from '../src/domain/selectors/cart-selectors.js';
import { createInterface } from 'node:readline';
import { verifyPhase6Browser } from './local-checkout/browser-acceptance.mjs';
import { verifyPhase7Browser } from './local-checkout/phase7-browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const flags = process.argv.slice(2);
const verifyOnly = flags.includes('--verify-only');
const phase7 = flags.includes('--phase7');
const password = 'TechStoreDemo2026!';
const accounts = [
  { email: 'manual.shopper@example.test', source: 'local', mobile: '+919000000001' },
  { email: 'manual.other@example.test', source: 'dummyjson', mobile: '+919000000002' },
];
let backend;
let frontend;
let stopping;
let operator;
function stop() {
  if (!stopping) stopping = (async () => {
    await frontend?.close();
    operator?.close();
    await backend?.stop();
  })();
  return stopping;
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  void stop().catch((error) => { console.error('MANUAL_ACCEPTANCE_SHUTDOWN_FAILED', error); process.exitCode = 1; });
});

try {
  assert.ok(new Set(flags).size === flags.length && flags.every((flag) => ['--verify-only', '--phase7'].includes(flag)),
    'Only --verify-only and --phase7 are accepted; no runtime overrides.');
  assert.equal(resolve(process.cwd()), root, 'Run manual acceptance from the TechStore checkout.');
  await assertBackendPortFree();
  process.env.VITE_CUSTOMER_API_ENABLED = 'true';
  process.env.VITE_CUSTOMER_PAYMENT_UI_ENABLED = 'true';
  // Vite must not terminate when a detached operator's stdin reaches EOF.
  process.env.CI = 'true';
  const { loadOwnedGeography, serveOwnedGeography } = await import('./prepare-geography.mjs');
  const geography = await loadOwnedGeography();
  const data = await loadManualAcceptanceData();
  const inputs = createManualAcceptanceInputs(data);
  backend = await startIsolatedBackend({ inputs, profile: 'phase6-simulation' });
  const { validateCommerceCartProposal } = await import(pathToFileURL(
    join(backend.directory, 'EDS-payment-backend', 'src', 'customer-commerce-service.mjs'),
  ).href);
  const virtualId = 'virtual:manual-acceptance-inputs';
  const resolvedId = `\0${virtualId}`;
  const mainPath = join(root, 'src', 'main.tsx');
  const anchor = 'createRuntime({ configuration: developmentConfiguration(window.location.href), document })';
  const base = await baseConfiguration({ command: 'serve', mode: 'development', isSsrBuild: false, isPreview: false });
  frontend = await createServer({
    ...base, root, configFile: false,
    plugins: [{
      name: 'manual-acceptance-inputs',
      enforce: 'pre',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (serveOwnedGeography(geography, request, response)) return;
          if (request.url?.split('?')[0] !== '/src/data/coupons.json') return next();
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(data.coupons));
        });
      },
      resolveId(id) { if (id === virtualId) return resolvedId; },
      load(id) {
        if (id !== resolvedId) return;
        return `
          import {deepFreeze} from '/src/domain/services/product-service.js';
          import createCurrency from '/src/domain/services/currency-service.js';
          import createRateCache from '/src/domain/services/currency-rate-cache.js';
          import {sourceForDocument} from '/src/domain/config/platform.js';
          export const manualData=deepFreeze(${JSON.stringify(data)});
          export function manualServices() {
            const products=manualData.catalogues[sourceForDocument(window.location.href)];
            return {
              catalogue:{
                loadProducts:async()=>products,
                refreshProducts:async()=>products,
                getProductById:async id=>products.find(product=>product.id===id)??null,
              },
              currency:createCurrency({rateCache:createRateCache({
                provider:{loadRates:async()=>manualData.rates},
              })}),
            };
          }
        `;
      },
      transform(source, id) {
        if (resolve(id.split('?')[0]) !== mainPath) return;
        assert.equal(source.split(anchor).length, 2, 'Application bootstrap changed; manual injection must be reassessed.');
        return {
          code: `import {manualServices} from '${virtualId}';\n${source.replace(anchor,
            'createRuntime({ configuration: developmentConfiguration(window.location.href), document, services: manualServices() })')}`,
          map: null,
        };
      },
    }, ...base.plugins],
  });
  await frontend.listen();
  operator = createInterface({ input: process.stdin, terminal: false });
  operator.on('line', (line) => {
    try {
      const [command, value, extra] = line.trim().split(/\s+/);
      assert.equal(extra, undefined);
      if (command === 'cod-verify' && accounts.some(({ email }) => email === value)) backend.verifyCodForOperator(value);
      else if (command === 'recover' && accounts.some(({ email }) => email === value)) backend.recoverForOperator(value);
      else if (command === 'provider') backend.setProviderControl(value);
      else if (command === 'settle' && value === undefined) backend.settlePending();
      else if (command === 'cancel' && value === undefined) backend.settlePending({ cancel: true });
      else if (command === 'deliver' && value) {
        void backend.deliverForOperator(value).then(() => console.log('PRIVATE_DELIVERY_SIMULATION_ACCEPTED'),
          (error) => console.error('PRIVATE_DELIVERY_SIMULATION_REJECTED', error.code ?? error.message));
        return;
      } else if ((command === 'return-advance' || command === 'return-reject') && value) {
        void backend.advanceReturnForOperator(value, command === 'return-reject')
          .then(() => console.log('PRIVATE_RETURN_SIMULATION_ACCEPTED'),
            (error) => console.error('PRIVATE_RETURN_SIMULATION_REJECTED', error.code ?? error.message));
        return;
      }
      else throw new Error('Unknown private operator command');
      console.log('PRIVATE_OPERATOR_COMMAND_ACCEPTED');
    } catch { console.error('PRIVATE_OPERATOR_COMMAND_REJECTED'); }
  });
  console.log('MANUAL_SERVERS_LISTENING frontend=http://localhost:4191 backend=http://localhost:3003');
  const browser = await chromium.launch();
  try {
    for (const { email, source, mobile } of accounts) {
      if (phase7 && source !== accounts[0].source) {
        await new Promise((resolve) => setTimeout(resolve, 61000));
      }
      const context = await browser.newContext();
      try {
        context.on('response', (response) => {
          const url = new URL(response.url());
          if (url.origin === 'http://localhost:3003' && response.status() >= 400) {
            console.error('MANUAL_BACKEND_REJECTION', response.status(), url.pathname);
          }
        });
        await context.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          assert.ok(['http://localhost:4191', 'http://localhost:3003'].includes(url.origin)
            || (url.origin === 'https://cdn.dummyjson.com' && route.request().resourceType() === 'image'),
          `Unexpected manual-verification origin: ${url.origin}`);
          await route.continue();
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`http://localhost:4191/register?source=${source}`);
        await page.getByLabel('Full name', { exact: true }).fill('Synthetic Manual Shopper');
        await page.getByLabel('Email', { exact: true }).fill(email);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByLabel('Confirm password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Create account', exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: 'Registration request received.' })).toBeVisible();
        await page.locator('#main').getByRole('link', { name: 'Sign in', exact: true }).click();
        await page.getByLabel('Email', { exact: true }).fill(email);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
        await page.evaluate(async (syntheticMobile) => {
          const headers = { 'x-eds-customer': '1' };
          const challenge = await fetch('http://localhost:3003/v1/customer/auth/csrf', {
            credentials: 'include', headers,
          });
          if (!challenge.ok) throw new Error('Synthetic profile CSRF unavailable.');
          const { csrfToken } = await challenge.json();
          const result = await fetch('http://localhost:3003/v1/customer/profile', {
            method: 'PATCH', credentials: 'include',
            headers: { ...headers, 'content-type': 'application/json', 'x-eds-csrf': csrfToken },
            body: JSON.stringify({ mobile: syntheticMobile }),
          });
          if (!result.ok) throw new Error('Synthetic COD profile setup failed.');
        }, mobile);
        if (phase7) {
          await verifyPhase7Browser({ page, context, backend, data, source, email });
          assert.deepEqual(errors, []);
          console.log(`MANUAL_PHASE7_VERIFIED source=${source}`);
          continue;
        }
        const product = data.catalogues[source].find((entry) => entry.availability !== false
          && entry.price > 0 && (entry.stock === undefined || entry.stock >= 2));
        assert.ok(product, 'Manual catalogue needs an available product for commerce verification.');
        const proposal = validateCommerceCartProposal([], [{ productId: product.id, variantId: null, quantity: 1 }], data.catalogues[source]);
        assert.deepEqual(proposal.conflicts, []);
        if (source === 'local') assert.equal(proposal.warnings[0]?.code, 'STOCK_UNVERIFIED');
        else {
          const excessive = validateCommerceCartProposal([], [
            { productId: product.id, variantId: null, quantity: product.stock + 1 },
          ], data.catalogues[source]);
          assert.ok(excessive.conflicts.some(({ code }) => code === 'STOCK_INSUFFICIENT'), 'Backend must enforce actual DummyJSON stock.');
        }
        await page.getByRole('link', { name: 'Products', exact: true }).click();
        await expect(page.getByRole('status').filter({
          hasText: new RegExp(`of ${data.metadata.counts[source]} products`),
        })).toBeVisible();
        await page.getByRole('searchbox', { name: 'Search products', exact: true }).fill(product.name);
        await expect(page.getByRole('button', { name: `Add ${product.name} to cart`, exact: true })).toBeEnabled();
        await page.getByRole('button', { name: `Add ${product.name} to cart`, exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: `${product.name} has been added to your cart.` })).toBeVisible();
        await page.getByRole('button', { name: `Add ${product.name} to wishlist`, exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: 'Added to wishlist.' })).toBeVisible();
        await page.getByRole('link', { name: /Cart/ }).click();
        await expect(page.getByRole('spinbutton', { name: `Quantity for ${product.name}`, exact: true })).toHaveValue('1');
        for (const quantity of [2, 1]) {
          await page.getByRole('button', {
            name: `${quantity === 2 ? 'Increase' : 'Decrease'} quantity for ${product.name.toLowerCase()}`, exact: true,
          }).click();
          await expect(page.getByRole('spinbutton', { name: `Quantity for ${product.name}`, exact: true })).toHaveValue(String(quantity));
          await expect(page.getByRole('status').filter({
            hasText: `${product.name} quantity updated to ${quantity}.`,
          })).toBeVisible();
        }
        await page.getByLabel('Coupon code').fill('TECH10');
        await page.getByRole('button', { name: 'Apply', exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: 'TECH10 applied.' })).toBeVisible();
        if (source === 'local') await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled();
        else await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeEnabled();
        const shared = await page.evaluate(async () => {
          const { manualData } = await import('/@id/__x00__virtual:manual-acceptance-inputs');
          const coupons = await (await fetch('/src/data/coupons.json')).json();
          return { ...manualData, coupons };
        });
        assert.equal(JSON.stringify(shared), JSON.stringify(data));
        const commerce = await page.evaluate(async (selected) => {
          const response = await fetch(`http://localhost:3003/v1/customer/commerce/${selected}`, {
            credentials: 'include', headers: { 'X-EDS-Customer': '1' },
          });
          if (!response.ok) throw new Error(`Manual commerce verification HTTP ${response.status}`);
          return response.json();
        }, source);
        assert.equal(commerce.cart.length, 1);
        assert.equal(commerce.cart[0].productId, product.id);
        const coupon = await inputs.couponService.validateCoupon('TECH10', {
          source, hasItems: true, subtotalMinor: canonicalPriceMinor(product.price),
        });
        assert.equal(coupon.status, 'valid');
        const cart = commerce.cart.map(({ variantId, ...entry }) => ({
          ...entry, ...(variantId === null ? {} : { variantId }), referenceUnitPriceMinor: null,
        }));
        const calculation = calculateOrderTotals({ products: data.catalogues[source], cart }, coupon.definition);
        assert.equal(calculation.status, 'ready', calculation.reason);
        const quote = await inputs.currencyService.getRate('USD', 'INR', { refresh: true });
        const lines = commerce.cart.map((entry) => ({
          lineTotal: inputs.currencyService.convertMoney({
            currency: 'USD', fractionDigits: 2,
            minorUnits: canonicalPriceMinor(resolveCartProduct(
              data.catalogues[source].find(({ id }) => id === entry.productId), entry.variantId ?? undefined,
            ).price) * entry.quantity,
          }, quote),
        }));
        const display = calculateDisplayTotals(lines, calculation.totals, quote, inputs.currencyService);
        const expectedTotal = await page.evaluate(async (money) => {
          const { default: createCurrency } = await import('/src/domain/services/currency-service.js');
          return createCurrency().formatMoney(money);
        }, display.total);
        await expect(page.locator('[data-total="true"] dd')).toHaveText(expectedTotal);
        for (const code of ['FLAT10', 'EXPIRED10']) {
          await page.getByLabel('Coupon code').fill(code);
          await page.getByRole('button', { name: 'Apply', exact: true }).click();
          await expect(page.getByRole(code === 'FLAT10' ? 'status' : 'alert').filter({
            hasText: code === 'FLAT10' ? 'FLAT10 applied.' : 'This coupon has expired.',
          })).toBeVisible();
        }
        await expect(page.getByText('Applied coupon: FLAT10', { exact: true })).toBeVisible();
        await page.reload();
        await expect(page.getByRole('spinbutton', { name: `Quantity for ${product.name}`, exact: true })).toHaveValue('1');
        await page.getByRole('link', { name: 'Wishlist', exact: true }).click();
        await expect(page.getByRole('link', { name: product.name, exact: true })).toBeVisible();
        await page.getByRole('button', { name: `Remove ${product.name} from wishlist`, exact: true }).click();
        await expect(page.getByText('Your wishlist is empty.', { exact: true })).toBeVisible();
        if (source === 'dummyjson') {
          // Preserve the upstream per-client session quota across catalogue and payment checks.
          await new Promise((resolve) => setTimeout(resolve, 61000));
          await verifyPhase6Browser({ page, context, backend, data, product, email });
        }
        else {
          await page.getByRole('link', { name: /Cart/ }).click();
          await page.getByRole('button', { name: 'Remove', exact: true }).click();
          await expect(page.getByRole('complementary').getByText('Your cart is empty.', { exact: true })).toBeVisible();
        }
        await page.getByRole('button', { name: 'Sign out', exact: true }).click();
        await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
        assert.deepEqual(errors, []);
        console.log(`MANUAL_ACCOUNT_AND_COMMERCE_VERIFIED ${email} source=${source}`);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
  assert.deepEqual(backend.safety(), { providerAttempts: phase7 ? 1 : 3, outboundAttempts: 0, requireAccountCartPayments: true });
  console.log(`MANUAL_ACCEPTANCE_READY ${JSON.stringify(data.metadata)}`);
  console.log('Synthetic accounts verified. Only explicit localhost Phase 6 simulated payments are enabled; hosted APIs remain disabled.');
  console.log('Private stdin: provider normal|pending|uncertain; settle; cancel; recover <synthetic email>; cod-verify <synthetic email>. OTPs are never displayed.');
  console.log('Phase 7 private stdin: deliver <order UUID>; return-advance <return UUID>; return-reject <return UUID>. No customer simulation endpoints.');
  console.log('Rates expire after their original cache lifetime; restart this launcher to refresh the shared snapshots.');
  if (verifyOnly) await stop();
} catch (error) {
  console.error('MANUAL_ACCEPTANCE_STARTUP_FAILED', error);
  await stop();
  process.exitCode = 1;
}
