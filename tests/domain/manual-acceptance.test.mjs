import test from 'node:test';
import assert from 'node:assert/strict';
import { loadManualAcceptanceData, createManualAcceptanceInputs } from '../../scripts/manual-acceptance-data.mjs';
import { calculateOrderTotals } from '../../src/domain/selectors/order-selectors.js';
import createCurrency from '../../src/domain/services/currency-service.js';

const provider = { products: [{ id: 81, title: 'Synthetic acceptance product', price: 1000, stock: 3 }], total: 1, skip: 0, limit: 1 };
function fetchInputs(payload = provider) {
  return async (url) => new Response(JSON.stringify(new URL(url).hostname === 'dummyjson.com' ? payload
    : ['INR', 'EUR', 'GBP'].map((quote) => ({ base: 'USD', quote, rate: quote === 'INR' ? 90 : 1, date: '2026-01-01' }))),
  { headers: { 'Content-Type': 'application/json' } });
}

test('manual profile retains the entire Local catalogue and shares immutable authoritative inputs', async (t) => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-25T00:00:00.000Z'));
  const data = await loadManualAcceptanceData({ fetchImpl: fetchInputs() });
  const inputs = createManualAcceptanceInputs(data);
  assert.equal(data.metadata.counts.local, 8);
  assert.equal(data.metadata.counts.dummyjson, provider.total);
  assert.ok(data.catalogues.local.every((product) => product.stock === undefined));
  assert.equal((await inputs.loadProducts('local')), data.catalogues.local);
  assert.equal((await inputs.loadProducts('dummyjson')), data.catalogues.dummyjson);
  assert.ok(Object.isFrozen(data.catalogues.local[0]));
  assert.ok(Object.isFrozen(data.rates));
  assert.equal(data.metadata.hashes.local.length, 64);
  const frontend = createCurrency({ rateCache: { loadRates: async () => data.rates } });
  const backendQuote = await inputs.currencyService.getRate('USD', 'INR', { refresh: true });
  const frontendQuote = await frontend.getRate('USD', 'INR', { refresh: true });
  assert.deepEqual(backendQuote, frontendQuote);
  assert.deepEqual(inputs.currencyService.convertAmount(1000, backendQuote), frontend.convertAmount(1000, frontendQuote));
  await assert.rejects(inputs.loadProducts('unknown'), /Unknown manual catalogue source/);
});

test('manual profile rejects incomplete or unavailable public catalogues instead of falling back to fixtures', async (t) => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-25T00:00:00.000Z'));
  await assert.rejects(loadManualAcceptanceData({ fetchImpl: fetchInputs({ ...provider, total: 2 }) }), /incomplete response/);
  await assert.rejects(loadManualAcceptanceData({ fetchImpl: async () => new Response('', { status: 503 }) }), /HTTP 503/);
});

test('shared manual coupons preserve TECH10 cap, minimum subtotal and expiry', async (t) => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-25T00:00:00.000Z'));
  const data = await loadManualAcceptanceData({ fetchImpl: fetchInputs() });
  const inputs = createManualAcceptanceInputs(data);
  const context = { source: 'dummyjson', hasItems: true, subtotalMinor: 1000000 };
  const validated = await inputs.couponService.validateCoupon('TECH10', context);
  assert.equal(validated.status, 'valid');
  assert.deepEqual(validated.definition, data.coupons.coupons.find(({ code }) => code === 'TECH10'));
  const totals = calculateOrderTotals({ products: data.catalogues.dummyjson, cart: [{ productId: '81', quantity: 10 }] }, validated.definition);
  assert.equal(totals.status, 'ready');
  assert.equal(totals.totals.discount.minorUnits, 20000);
  assert.equal((await inputs.couponService.validateCoupon('SAVE15', { ...context, subtotalMinor: 100 })).reason, 'minimum');
  assert.equal((await inputs.couponService.validateCoupon('EXPIRED10', context)).reason, 'expired');
});
