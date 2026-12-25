import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { startIsolatedBackend } from '../../scripts/isolated-backend.mjs';

const origin = 'http://localhost:4191';
const password = 'Synthetic-Test-Only-8!';
async function shopper(harness, email) {
  const { authentication: auth } = harness.applicationForTest;
  await auth.authentication.register({ fullName: 'Synthetic Shopper', email, password, confirmPassword: password });
  const receipt = await auth.authentication.verifyForSession({ email, password });
  const issued = auth.sessions.create(receipt);
  return { identifier: issued.identifier, cookie: `__Secure-EDSCustomerSession=${issued.identifier}`, email };
}
function http(harness, user, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const bytes = body === undefined ? undefined : JSON.stringify(body);
    const req = request({ hostname: '127.0.0.1', port: harness.portForTest, path,
      method: body === undefined ? 'GET' : 'POST', headers: {
        host: 'localhost:3003', origin, 'x-eds-customer': '1', cookie: user.cookie,
        ...(bytes ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(bytes) } : {}),
        ...headers,
      } }, (response) => {
      let result = '';
      response.on('data', (chunk) => { result += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: result ? JSON.parse(result) : null }));
    });

    req.on('error', reject);
    req.end(bytes);
  });
}
function csrf(harness, user) {
  const incoming = { headers: { cookie: user.cookie } };
  const values = new Map();
  const response = { getHeader: (key) => values.get(key), setHeader: (key, value) => values.set(key, value) };
  const issued = harness.applicationForTest.authentication.security.issue(incoming, response, origin);
  const cookie = values.get('Set-Cookie')?.[0]?.split(';')[0];
  if (cookie) user.cookie += `; ${cookie}`;
  return { 'x-eds-csrf': issued.csrfToken };
}
async function payment(harness, { productId = '81', quantity = 1, outcome = 'success', method = 'card', couponCode = null } = {}) {
  const { createQuoteService } = await import(pathToFileURL(join(harness.directory, 'EDS-payment-backend', 'src', 'quotes.mjs')));
  const quote = await createQuoteService({ db: harness.applicationForTest.db, inputs: harness.inputs }).calculateForOrder({
    source: 'dummyjson', items: [{ productId, quantity }], shippingMethodId: 'standard', couponCode,
  });
  return {
    source: 'dummyjson', items: [{ productId, quantity }], shippingMethodId: 'standard', couponCode,
    expectedMoney: quote.display.total, payment: { method, outcome },
    fulfillment: { recipientName: 'Synthetic Shopper', email: 'shopper@example.test', mobile: '+919000000001',
      deliveryAddress: { line1: '1 Synthetic Street', line2: '', city: 'Bengaluru', region: 'Karnataka',
        postalCode: '560001', countryCode: 'IN' } },
  };
}
function post(h, user, path, input, id = randomUUID()) {
  return http(h, user, path, input, { ...csrf(h, user), 'idempotency-key': id });
}
async function cart(h, user, items) {
  const commerce = h.applicationForTest.commerce;
  for (const item of items) {
    const previous = commerce.read(user.identifier, 'dummyjson');
    await commerce.mutate(user.identifier, 'dummyjson', randomUUID(), previous.revision,
      { kind: 'cart-add', input: { ...item, variantId: null } });
  }
  return commerce.read(user.identifier, 'dummyjson');
}
function cartInput(input, snapshot) {
  const base = { ...input };
  delete base.items;
  return { ...base, version: 2, cart: { revision: snapshot.revision,
    entries: snapshot.cart.map(({ entryId, productId, variantId, quantity }) => ({ entryId, productId, variantId, quantity })) } };
}

test('independent purchase preserves unrelated and matching cart; full-cart endpoint remains authoritative', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'independent@example.test');
    const before = await cart(h, user, [{ productId: '81', quantity: 3 }, { productId: '82', quantity: 1 }]);
    const input = await payment(h, { quantity: 2, couponCode: 'TECH10' });
    const id = randomUUID();
    const result = await post(h, user, '/v1/customer/buy-now-orders', input, id);
    assert.equal(result.status, 200);
    assert.equal(result.body.status, 'successful');
    assert.equal(result.body.order.lines[0].quantity, 2);
    assert.deepEqual(h.applicationForTest.commerce.read(user.identifier, 'dummyjson'), before);
    assert.deepEqual((await post(h, user, '/v1/customer/buy-now-orders', input, id)).body, result.body);
    assert.equal(h.safety().providerAttempts, 1);
    const confirmation = await http(h, user, `/v1/customer/orders/${result.body.orderId}`);
    assert.equal(confirmation.body.orderId, result.body.orderId);
    const partial = { ...before, cart: before.cart.slice(0, 1) };
    assert.equal((await post(h, user, '/v1/customer/cart-orders', cartInput(input, partial))).status, 409);
    assert.equal((await post(h, user, '/v1/customer/orders', input)).body.code, 'ACCOUNT_CART_REQUIRED');
    assert.equal((await http(h, user, `/v1/customer/cart-submissions/${id}`)).status, 404);
    assert.equal((await post(h, user, '/v1/customer/cart-orders', cartInput(input, before), id)).status, 404);
    const full = await payment(h, { quantity: 3 });
    const { createQuoteService } = await import(pathToFileURL(join(h.directory, 'EDS-payment-backend', 'src', 'quotes.mjs')));
    full.expectedMoney = (await createQuoteService({ db: h.applicationForTest.db, inputs: h.inputs }).calculateForOrder({
      source: full.source, items: before.cart.map(({ productId, quantity }) => ({ productId, quantity })),
      shippingMethodId: full.shippingMethodId, couponCode: null,
    })).display.total;
    const regular = await post(h, user, '/v1/customer/cart-orders', cartInput(full, before));
    assert.equal(regular.body.payment.status, 'successful');
    assert.deepEqual(h.applicationForTest.commerce.read(user.identifier, 'dummyjson').cart, []);
    assert.equal(h.safety().outboundAttempts, 0);
    assert.equal(h.safety().requireAccountCartPayments, true);
  } finally { await h.stop(); }
});

test('one line, stock, quantity, totals, exact origin, CSRF and owner/idempotency guards', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'guards@example.test');
    const other = await shopper(h, 'other@example.test');
    const input = await payment(h);
    assert.equal((await http(h, user, '/v1/customer/buy-now-orders', input, { 'idempotency-key': randomUUID() })).status, 403);
    assert.equal((await http(h, user, '/v1/customer/buy-now-orders', input,
      { ...csrf(h, user), origin: 'http://127.0.0.1:4191', 'idempotency-key': randomUUID() })).status, 403);
    for (const altered of [
      { ...input, items: [...input.items, { productId: '82', quantity: 1 }] },
      { ...input, items: [{ productId: '81', quantity: 0 }] },
      { ...input, items: [{ productId: '81', quantity: 11 }] },
      { ...input, expectedMoney: { ...input.expectedMoney, minorUnits: 1 } },
    ]) assert.ok((await post(h, user, '/v1/customer/buy-now-orders', altered)).status >= 400);
    const id = randomUUID();
    const result = await post(h, user, '/v1/customer/buy-now-orders', input, id);
    assert.equal(result.body.status, 'successful');
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', { ...input, couponCode: 'TECH10' }, id)).status, 409);
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', { ...input, source: 'local' }, id)).status, 409);
    assert.equal((await http(h, other, `/v1/customer/buy-now-submissions/${id}`)).status, 404);
    assert.equal((await post(h, other, '/v1/customer/buy-now-orders', input, id)).status, 404);
    assert.equal((await http(h, other, `/v1/customer/orders/${result.body.orderId}`)).status, 404);
    assert.equal(h.safety().providerAttempts, 1);
  } finally { await h.stop(); }
});

test('pending, cancellation uncertainty, scoped discovery and evidence-only recovery never replay provider', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'recovery@example.test');
    const other = await shopper(h, 'recovery-other@example.test');
    const before = await cart(h, user, [{ productId: '82', quantity: 2 }]);
    const input = await payment(h);
    h.setProviderControl('pending');
    const id = randomUUID();
    const pending = post(h, user, '/v1/customer/buy-now-orders', input, id);
    for (let attempt = 0; h.safety().providerAttempts === 0 && attempt < 100; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(h.safety().providerAttempts, 1);
    const discovered = await http(h, user, '/v1/customer/buy-now-submissions?source=dummyjson');
    assert.equal(discovered.body.submission.status, 'processing');
    assert.equal((await http(h, user, '/v1/customer/buy-now-submissions?source=local')).body.submission, null);
    assert.equal((await http(h, other, '/v1/customer/buy-now-submissions?source=dummyjson')).body.submission, null);
    assert.equal((await http(h, user, '/v1/customer/cart-submissions?source=dummyjson')).body.submission, null);
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.code, 'PAYMENT_UNRESOLVED');
    const duplicate = await post(h, user, '/v1/customer/buy-now-orders', input, id);
    assert.equal(duplicate.body.status, 'processing');
    h.settlePending({ cancel: true });
    assert.equal((await pending).body.status, 'unknown');
    assert.throws(() => h.recoverForTest(other.identifier, id));
    const recovered = h.recoverForTest(user.identifier, id);
    assert.equal(recovered.status, 'successful');
    assert.equal((await http(h, user, `/v1/customer/buy-now-submissions/${id}`)).body.orderId, recovered.orderId);
    assert.equal(h.safety().providerAttempts, 1);
    assert.deepEqual(h.applicationForTest.commerce.read(user.identifier, 'dummyjson'), before);
    h.setProviderControl('normal');
    for (const outcome of ['failure', 'timeout']) {
      const next = await post(h, user, '/v1/customer/buy-now-orders', await payment(h, { outcome }));
      assert.equal(next.body.status, outcome === 'failure' ? 'failed' : 'timed_out');
    }
    h.setProviderControl('uncertain');
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.status, 'unknown');
  } finally { await h.stop(); }
});

test('COD is private, session/intent-bound, mode-safe; QR is mocked locally', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'cod@example.test');
    h.applicationForTest.accounts.updateProfile(user.identifier, { mobile: '+919000000001' });
    const input = await payment(h, { method: 'cod' });
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.code, 'COD_VERIFICATION_REQUIRED');
    const regularUser = await shopper(h, 'regular-cod@example.test');
    h.applicationForTest.accounts.updateProfile(regularUser.identifier, { mobile: '+919000000002' });
    const snapshot = await cart(h, regularUser, [{ productId: '81', quantity: 1 }]);
    const fullInput = cartInput(input, snapshot);
    const fullChallenge = await post(h, regularUser, '/v1/customer/cod-verification/send',
      { mode: 'account-cart', input: fullInput });
    assert.equal(fullChallenge.status, 200);
    const fullCode = h.takeCodForTest(regularUser.email);
    assert.equal((await post(h, regularUser, '/v1/customer/buy-now-cod-verification/verify',
      { challengeId: fullChallenge.body.challengeId, code: fullCode.code })).status, 404);
    const verified = await post(h, regularUser, '/v1/customer/cod-verification/verify',
      { challengeId: fullChallenge.body.challengeId, code: fullCode.code });
    assert.equal(verified.body.verified, true);
    assert.equal((await post(h, regularUser, '/v1/customer/cart-orders', fullInput)).body.payment.status, 'successful');
    const changedUser = await shopper(h, 'changed-cod@example.test');
    h.applicationForTest.accounts.updateProfile(changedUser.identifier, { mobile: '+919000000003' });
    await post(h, changedUser, '/v1/customer/buy-now-cod-verification/send', { mode: 'buy-now', input });
    h.verifyCodForOperator(changedUser.email);
    const changedIntent = { ...input, fulfillment: { ...input.fulfillment, recipientName: 'Another Synthetic Recipient' } };
    assert.equal((await post(h, changedUser, '/v1/customer/buy-now-orders', changedIntent)).body.code, 'COD_VERIFICATION_REQUIRED');
    assert.equal((await post(h, changedUser, '/v1/customer/buy-now-orders', input)).body.code, 'COD_VERIFICATION_REQUIRED');
    const challenge = await post(h, user, '/v1/customer/buy-now-cod-verification/send', { mode: 'buy-now', input });
    assert.equal(challenge.status, 200);
    const code = h.takeCodForTest(user.email);
    assert.match(code.code, /^\d{6}$/);
    assert.ok(!JSON.stringify(challenge.body).includes(code.code));
    assert.equal((await post(h, user, '/v1/customer/cod-verification/verify',
      { challengeId: challenge.body.challengeId, code: code.code })).status, 404);
    const { authentication: auth } = h.applicationForTest;
    const fresh = auth.sessions.create(await auth.authentication.verifyForSession({ email: user.email, password }));
    const changedSession = { identifier: fresh.identifier, cookie: `__Secure-EDSCustomerSession=${fresh.identifier}` };
    assert.equal((await post(h, changedSession, '/v1/customer/buy-now-cod-verification/verify',
      { challengeId: challenge.body.challengeId, code: code.code })).status, 404);
    assert.equal(h.verifyCodForOperator(user.email).verified, true);
    assert.equal(h.takeCodForTest(user.email), undefined);
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.status, 'successful');
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.code, 'COD_VERIFICATION_REQUIRED');
    assert.equal((await http(h, user, '/v1/customer/upi/qr')).body.imageDataUrl.startsWith('data:image/png;base64,'), true);
    assert.equal((await http(h, user, '/__demo/reset-inbox/messages')).status, 404);
    assert.equal(h.safety().providerAttempts, 0);
    assert.equal(h.safety().outboundAttempts, 0);
  } finally { await h.stop(); }
});

test('completion rollback and interrupted submission recovery preserve durable intent and never replay', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'crash@example.test');
    const before = await cart(h, user, [{ productId: '81', quantity: 2 }]);
    const input = await payment(h);
    const id = randomUUID();
    const db = h.applicationForTest.db;
    db.exec(`CREATE TRIGGER local_test_completion_failure BEFORE INSERT ON customer_orders
      BEGIN SELECT RAISE(ABORT,'LOCAL_TEST_COMPLETION_FAILURE'); END`);
    const failedCompletion = await post(h, user, '/v1/customer/buy-now-orders', input, id);
    assert.equal(failedCompletion.status, 500);
    assert.equal(db.get('SELECT status FROM customer_payment_outcomes WHERE submission_id=?', id).status, 'successful');
    assert.equal(db.get('SELECT stage FROM customer_payment_submissions WHERE id=?', id).stage, 'provider_started');
    db.exec('DROP TRIGGER local_test_completion_failure');
    const { createCustomerPaymentRepository } = await import(pathToFileURL(
      join(h.directory, 'EDS-payment-backend', 'src', 'customer-payment-repository.mjs')));
    createCustomerPaymentRepository(db).recoverInterrupted();
    const restored = await http(h, user, `/v1/customer/buy-now-submissions/${id}`);
    assert.equal(restored.body.status, 'successful');
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input, id)).body.orderId, restored.body.orderId);
    assert.equal(h.safety().providerAttempts, 1);
    assert.deepEqual(h.applicationForTest.commerce.read(user.identifier, 'dummyjson'), before);
  } finally { await h.stop(); }
});

test('default harness still rejects all provider and outbound operations', async () => {
  const h = await startIsolatedBackend({ testPort: 0 });
  try {
    await assert.rejects(h.provider.submitWithEvidence('card', 'success'), /ISOLATED_PAYMENT_SUBMISSION_FORBIDDEN/);
    await assert.rejects(h.fetchImpl('https://quickchart.io/qr'), /ISOLATED_OUTBOUND_FETCH_FORBIDDEN/);
    assert.deepEqual(h.safety(), { providerAttempts: 1, outboundAttempts: 1, requireAccountCartPayments: true });
  } finally { await h.stop(); }
});

test('full-cart pending reservation remains original and cannot be discovered or retried as buy-now', async () => {
  const h = await startIsolatedBackend({ profile: 'phase6-simulation', testPort: 0 });
  try {
    const user = await shopper(h, 'cart-pending@example.test');
    const snapshot = await cart(h, user, [{ productId: '81', quantity: 1 }]);
    const input = await payment(h);
    const id = randomUUID();
    h.setProviderControl('pending');
    const pending = post(h, user, '/v1/customer/cart-orders', cartInput(input, snapshot), id);
    for (let attempt = 0; h.safety().providerAttempts === 0 && attempt < 100; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(h.applicationForTest.commerce.read(user.identifier, 'dummyjson').cart[0].reservedQuantity, 1);
    assert.equal((await http(h, user, '/v1/customer/buy-now-submissions?source=dummyjson')).body.submission, null);
    assert.equal((await http(h, user, `/v1/customer/buy-now-submissions/${id}`)).status, 404);
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input, id)).status, 409);
    assert.equal((await post(h, user, '/v1/customer/buy-now-orders', input)).body.code, 'PAYMENT_UNRESOLVED');
    const discovered = await http(h, user, '/v1/customer/cart-submissions?source=dummyjson');
    assert.equal(discovered.body.submission.payment.status, 'processing');
    h.settlePending();
    assert.equal((await pending).body.payment.status, 'successful');
    assert.deepEqual(h.applicationForTest.commerce.read(user.identifier, 'dummyjson').cart, []);
    assert.equal(h.safety().providerAttempts, 1);
  } finally { await h.stop(); }
});
