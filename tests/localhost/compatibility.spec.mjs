import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { startIsolatedBackend, assertBackendPortFree, pins } from '../../scripts/isolated-backend.mjs';

let harness;
const password = 'Synthetic-Test-Only-8!';
const email = () => `gate5c-${crypto.randomUUID()}@example.test`;

test.beforeAll(async () => {
  // Verify an occupied frontend belongs to this checkout; never restart/reconfigure it.
  const listeners = execFileSync('powershell', ['-NoProfile', '-Command',
    '$ids = Get-NetTCPConnection -State Listen -LocalPort 4191 | Select-Object -ExpandProperty OwningProcess -Unique; '
    + 'foreach ($id in $ids) { (Get-CimInstance Win32_Process -Filter "ProcessId=$id").CommandLine }'],
  ).toString().trim().toLowerCase();
  const quotedPaths = [...listeners.matchAll(/"([^"]+)"/g)].map((match) => resolve(match[1]));
  assert.ok(quotedPaths.includes(resolve('node_modules', 'vite', 'bin', 'vite.js').toLowerCase()),
    'Port 4191 is not the verified checkout Vite server.');
});

test.beforeEach(async () => { harness = await startIsolatedBackend(); });

test.afterEach(async () => {
  if (!harness) return;
  const directory = harness.directory;
  await harness.stop();
  await expect(access(directory).then(() => true, () => false)).resolves.toBe(false);
  await assertBackendPortFree();
});

async function controlledPage(context) {
  const unexpected = [];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (['http://localhost:4191', 'http://localhost:3003'].includes(url.origin)) {
      await route.continue();
    } else {
      unexpected.push(`${url.origin}${url.pathname}`);
      await route.abort('blockedbyclient');
    }
  });
  const page = await context.newPage();
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    console.log(`Browser request failed: ${url.origin}${url.pathname} ${request.failure()?.errorText}`);
  });
  // A real, inert JS document retains Chromium's loopback address space. A fulfilled
  // synthetic navigation is classified as public and would fail Local Network Access.
  await page.goto('/src/domain/config/platform.js');
  await page.setContent('<!doctype html><title>Gate 5C service compatibility only</title>');
  await page.evaluate(async () => {
    const [{ default: createAuth }, { default: createCommerce }] = await Promise.all([
      import('/src/domain/services/auth-service.js'),
      import('/src/domain/services/commerce-service.js'),
    ]);
    window.gateAuth = createAuth();
    window.gateCommerce = createCommerce();
    window.gateRaw = async (path, { method = 'GET', body, headers = {}, csrf = false } = {}) => {
      if (csrf) {
        const response = await fetch('http://localhost:3003/v1/customer/auth/csrf', {
          credentials: 'include', headers: { 'X-EDS-Customer': '1' },
        });
        headers = { ...headers, 'X-EDS-CSRF': (await response.json()).csrfToken };
      }
      const response = await fetch(`http://localhost:3003${path}`, {
        credentials: 'include', method,
        headers: { 'X-EDS-Customer': '1', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
  });
  return { page, unexpected };
}

async function registerLogin(page, address = email()) {
  return page.evaluate(async ({ address, password }) => {
    try {
      await window.gateAuth.register({ fullName: 'Synthetic Gate Five', email: address,
        password, confirmPassword: password });
    } catch (error) { throw new Error(`Registration failed: ${error.code} (${error.httpStatus})`, { cause: error }); }
    const session = await window.gateAuth.login({ email: address, password, rememberMe: true });
    window.gateOwner = session.customer.customerId;
    return { owner: session.customer.customerId, authenticated: session.authenticated };
  }, { address, password });
}

test('pinned archived provenance, synthetic INR/coupons, blocked provider/fetch and exact port refusal', async () => {
  expect(harness.provenance.backend.pin).toBe(pins.backend);
  expect(harness.provenance.frontend.pin).toBe(pins.frontend);
  for (const provenance of Object.values(harness.provenance)) {
    expect(provenance.archiveSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(provenance.verifiedBlobs).toBeGreaterThan(0);
  }
  expect((await harness.inputs.loadCurrency()).currency).toBe('INR');
  for (const source of ['local', 'dummyjson']) expect((await harness.inputs.loadProducts(source)).length).toBe(2);
  for (const method of ['card', 'upi', 'cod']) {
    for (const outcome of ['success', 'failure']) {
      await expect(harness.provider.submitWithEvidence(method, outcome)).rejects.toThrow('ISOLATED_PAYMENT_SUBMISSION_FORBIDDEN');
    }
  }
  await expect(harness.fetchImpl('https://example.test')).rejects.toThrow('ISOLATED_OUTBOUND_FETCH_FORBIDDEN');
  await expect(assertBackendPortFree()).rejects.toThrow('Port 3003 is occupied');
  expect(harness.safety()).toEqual({ providerAttempts: 6, outboundAttempts: 1, requireAccountCartPayments: true });
  console.log(`Archived pin provenance: ${JSON.stringify(harness.provenance)}`);
});

test('real Chromium cookie register/login/session/rotation/logout and private single-use reset', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const { page, unexpected } = await controlledPage(context);
    const address = email();
    const login = await registerLogin(page, address);
    expect(login.authenticated).toBe(true);
    const cookies = await context.cookies('http://localhost:3003/v1/customer/auth/session');
    expect(cookies.length).toBe(2);
    // Inspect attributes, not secret cookie values (including in failure output).
    expect(cookies.map(({ secure, httpOnly, sameSite, partitionKey, path }) => ({
      secure, httpOnly, sameSite, partitioned: Boolean(partitionKey), path,
    }))).toEqual(cookies.map(() => ({
      secure: true, httpOnly: true, sameSite: 'None', partitioned: true, path: '/v1/customer/',
    })));
    expect(await page.evaluate(() => document.cookie)).toBe('');
    expect(await page.evaluate(async () => (await window.gateAuth.restoreSession()).customer.customerId)).toBe(login.owner);
    expect(await page.evaluate(async () => (await window.gateAuth.rotateSession()).customer.customerId)).toBe(login.owner);
    await page.evaluate(() => window.gateAuth.logout());
    expect(await page.evaluate(async () => {
      try { await window.gateAuth.restoreSession(); return 'unexpected'; } catch (error) { return error.code; }
    })).toBe('INVALID_SESSION');
    await page.evaluate(({ address }) => window.gateAuth.requestPasswordReset({ email: address }), { address });
    const delivery = harness.takeResetForTest(address);
    assert.ok(delivery, 'Private synthetic reset delivery was not produced.');
    const reset = await page.evaluate(async ({ token, address, password }) => {
      const newPassword = `${password}New`;
      await window.gateAuth.resetPassword({ token, newPassword, confirmPassword: newPassword });
      let reuse;
      try { await window.gateAuth.resetPassword({ token, newPassword, confirmPassword: newPassword }); }
      catch (error) { reuse = error.code; }
      let oldPassword;
      try { await window.gateAuth.login({ email: address, password }); }
      catch (error) { oldPassword = error.code; }
      const session = await window.gateAuth.login({ email: address, password: newPassword });
      return { reuse, oldPassword, authenticated: session.authenticated };
    }, { token: delivery.token, address, password });
    expect(reset).toEqual({ reuse: 'INVALID_RESET_TOKEN', oldPassword: 'INVALID_CREDENTIALS', authenticated: true });
    expect(harness.takeResetForTest(address) === undefined).toBe(true);
    expect(unexpected).toEqual([]);
  } finally { await context.close(); }
});

for (const source of ['local', 'dummyjson']) {
  test(`real browser ${source} Cart/Wishlist CRUD, stale revisions, owner/source safety and payment boundary`, async ({ browser }) => {
    const context = await browser.newContext();
    const foreignContext = await browser.newContext();
    try {
      const { page, unexpected } = await controlledPage(context);
      await registerLogin(page);
      const result = await page.evaluate(async (source) => {
        const service = window.gateCommerce;
        const options = (revision, customerId = window.gateOwner) => ({
          customerId, canDispatch: () => true, revision, operationId: crypto.randomUUID(),
        });
        const read = () => service.readSnapshot(source, options(0));
        const initial = await read();
        const input = { productId: source === 'local' ? 'P001' : '81', variantId: null, quantity: 1 };
        const added = await service.addCartEntry(source, input, options(0));
        const id = added.body.entry.entryId;
        const stale = await service.updateCartEntry(source, id, { quantity: 2 }, options(0));
        const updated = await service.updateCartEntry(source, id, { quantity: 2 }, options(1));
        const saved = await service.saveCartEntry(source, id, options(2));
        const savedSnapshot = await read();
        const restored = await service.restoreSavedEntry(source, savedSnapshot.savedForLater[0].entryId, options(3));
        const current = await read();
        const wish = await service.addWishlistEntry(source, { productId: input.productId }, options(4));
        const populated = await read();
        const removedWish = await service.removeWishlistEntry(source, wish.body.entry.entryId, options(5));
        const removedCart = await service.removeCartEntry(source, current.cart[0].entryId, options(6));
        const last = await read();
        const otherSource = source === 'local' ? 'dummyjson' : 'local';
        const other = await service.readSnapshot(otherSource, options(0));
        let spoof;
        try { await service.readSnapshot(source, options(0, crypto.randomUUID())); }
        catch (error) { spoof = error.code; }
        const live = await service.addCartEntry(source, input, options(7));
        const liveId = live.body.entry.entryId;
        const crossSource = await window.gateRaw(`/v1/customer/commerce/${otherSource}/cart/${liveId}`, {
          method: 'DELETE', csrf: true,
          headers: { 'Idempotency-Key': crypto.randomUUID(), 'If-Match': `"commerce-${otherSource}-0"` },
        });
        const payment = await window.gateRaw('/v1/customer/orders', {
          method: 'POST', csrf: true, headers: { 'Idempotency-Key': crypto.randomUUID() },
          body: { source, items: [{ productId: input.productId, quantity: 1 }],
            shippingMethodId: 'standard', couponCode: null, payment: { method: 'card', outcome: 'success' },
            expectedMoney: { currency: 'INR', fractionDigits: 2, minorUnits: 900 },
            fulfillment: { recipientName: 'Synthetic Recipient', email: 'recipient@example.test', mobile: '+15555550100',
              deliveryAddress: { line1: '1 Synthetic Street', line2: '', city: 'Demo City',
                region: 'Demo Region', postalCode: '12345', countryCode: 'US' } } },
        });
        return {
          initial, revisions: [added, updated, saved, restored, wish, removedWish, removedCart].map((r) => r.revision),
          stale: { outcome: stale.outcome, code: stale.body.code },
          savedCount: savedSnapshot.savedForLater.length, populatedCounts: [populated.cart.length, populated.wishlist.length],
          last, other, spoof, crossSource, payment, id: liveId,
        };
      }, source);
      expect(result.initial).toEqual({ source, revision: 0, cart: [], wishlist: [], savedForLater: [] });
      expect(result.revisions).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(result.stale).toEqual({ outcome: 'rejected', code: 'COMMERCE_REVISION_CONFLICT' });
      expect(result.savedCount).toBe(1);
      expect(result.populatedCounts).toEqual([1, 1]);
      expect(result.last).toEqual({ source, revision: 7, cart: [], wishlist: [], savedForLater: [] });
      expect(result.other.revision).toBe(0);
      expect(result.spoof).toBe('COMMERCE_IDENTITY_CHANGED');
      expect(result.crossSource).toEqual({ status: 404, body: { code: 'NOT_FOUND' } });
      expect(result.payment).toEqual({ status: 409, body: { code: 'ACCOUNT_CART_REQUIRED' } });
      const foreign = await controlledPage(foreignContext);
      await registerLogin(foreign.page);
      expect(await foreign.page.evaluate(async ({ source, id }) => {
        const snapshot = await window.gateCommerce.readSnapshot(source, { customerId: window.gateOwner, canDispatch: () => true });
        const removed = await window.gateRaw(`/v1/customer/commerce/${source}/cart/${id}`, {
          method: 'DELETE', csrf: true,
          headers: { 'Idempotency-Key': crypto.randomUUID(), 'If-Match': `"commerce-${source}-0"` },
        });
        return { revision: snapshot.revision, cart: snapshot.cart.length, wishlist: snapshot.wishlist.length, removed };
      }, { source, id: result.id })).toEqual({
        revision: 0, cart: 0, wishlist: 0, removed: { status: 404, body: { code: 'NOT_FOUND' } },
      });
      expect(await page.evaluate(async ({ source, id }) => {
        const options = { customerId: window.gateOwner, canDispatch: () => true };
        const owned = await window.gateCommerce.readSnapshot(source, options);
        await window.gateCommerce.removeCartEntry(source, id, {
          ...options, revision: owned.revision, operationId: crypto.randomUUID(),
        });
        const final = await window.gateCommerce.readSnapshot(source, options);
        return { liveOwnedCount: owned.cart.length, revision: final.revision, cart: final.cart.length };
      }, { source, id: result.id })).toEqual({ liveOwnedCount: 1, revision: 9, cart: 0 });
      expect(unexpected).toEqual([]);
      expect(foreign.unexpected).toEqual([]);
      expect(harness.safety().providerAttempts).toBe(0);
      expect(harness.safety().outboundAttempts).toBe(0);
    } finally { await context.close(); await foreignContext.close(); }
  });
}

test('real browser rejects missing/replayed CSRF and opaque-origin preflight; private inbox stays unrouted', async ({ browser }) => {
  const context = await browser.newContext();
  const wrongContext = await browser.newContext();
  try {
    const { page, unexpected } = await controlledPage(context);
    const network = await context.newCDPSession(page);
    await network.send('Network.enable');
    const rejectedStatuses = [];
    network.on('Network.responseReceivedExtraInfo', ({ statusCode }) => { rejectedStatuses.push(statusCode); });
    await registerLogin(page);
    expect(await page.evaluate(() => window.gateRaw('/v1/customer/auth/session', { method: 'DELETE' })))
      .toEqual({ status: 403, body: { code: 'FORBIDDEN' } });
    expect(await page.evaluate(async () => {
      const response = await fetch('http://localhost:3003/v1/customer/auth/csrf', {
        credentials: 'include', headers: { 'X-EDS-Customer': '1' },
      });
      const headers = { 'X-EDS-CSRF': (await response.json()).csrfToken };
      const first = await window.gateRaw('/v1/customer/auth/session/rotate', { method: 'POST', body: {}, headers });
      const replay = await window.gateRaw('/v1/customer/auth/session/rotate', { method: 'POST', body: {}, headers });
      return { first: first.status, replay };
    })).toEqual({ first: 200, replay: { status: 403, body: { code: 'FORBIDDEN' } } });
    expect(await page.evaluate(async () => {
      try { await window.gateRaw('/__demo/reset-inbox/messages', { method: 'POST', body: {} }); return false; }
      catch { return true; }
    })).toBe(true);
    expect(rejectedStatuses).toContain(404);
    const { page: wrongPage } = await controlledPage(wrongContext);
    const wrongNetwork = await wrongContext.newCDPSession(wrongPage);
    await wrongNetwork.send('Network.enable');
    const wrongStatuses = [];
    wrongNetwork.on('Network.responseReceivedExtraInfo', ({ statusCode }) => { wrongStatuses.push(statusCode); });
    // A sandboxed frame has a browser-owned opaque Origin (null), not an invented
    // Origin header or a second frontend server.
    await wrongPage.evaluate(() => {
      const frame = document.createElement('iframe');
      frame.sandbox = 'allow-scripts';
      frame.srcdoc = '<!doctype html><title>Opaque-origin rejection</title>';
      document.body.append(frame);
    });
    await expect.poll(() => wrongPage.frames().length).toBe(2);
    const wrongResult = await wrongPage.frames()[1].evaluate(async () => {
      try {
        const response = await fetch('http://localhost:3003/v1/customer/auth/csrf', {
          credentials: 'include', headers: { 'X-EDS-Customer': '1' },
        });
        return { status: response.status };
      } catch { return { blocked: true }; }
    });
    expect(wrongResult).toEqual({ blocked: true });
    expect(wrongStatuses).toContain(403);
    expect(await page.evaluate(async () => (await window.gateAuth.restoreSession()).authenticated)).toBe(true);
    expect(unexpected).toEqual([]);
  } finally { await context.close(); await wrongContext.close(); }
});
