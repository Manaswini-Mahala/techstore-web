import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import productDiscovery from '../src/domain/config/product-discovery.js';
import { validateCouponConfiguration } from '../src/domain/config/coupons.js';
import { deepFreeze } from '../src/domain/services/product-service.js';
import { normalizeLocalCatalogue, normalizeDummyJSONCatalogue } from '../src/domain/services/product-normalizer.js';
import createFrankfurter from '../src/domain/services/frankfurter-rate-provider.js';
import createRateCache from '../src/domain/services/currency-rate-cache.js';
import createCurrency from '../src/domain/services/currency-service.js';
import createCoupons from '../src/domain/services/coupon-service.js';

const contentOrigin = 'http://localhost:4191';
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const readData = async (name) => JSON.parse(await readFile(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));

export async function loadManualAcceptanceData({ fetchImpl = fetch, now = Date.now } = {}) {
  const endpoint = new URL(productDiscovery.productsEndpoint);
  endpoint.searchParams.set('limit', '0');
  endpoint.searchParams.set('skip', '0');
  const providerRequest = (async () => {
    const response = await fetchImpl(endpoint, { signal: AbortSignal.timeout(10000), redirect: 'error', cache: 'no-cache' });
    assert.ok(response.ok, `Manual DummyJSON catalogue HTTP ${response.status}`);
    return response.json();
  })();
  const [local, dummyjson, enrichment, couponConfiguration, rates] = await Promise.all([
    readData('products.json'), providerRequest, readData('product-enrichment.json'), readData('coupons.json'),
    createRateCache({ provider: createFrankfurter({ fetchImpl, now }), now }).loadRates(),
  ]);
  assert.ok(enrichment && Object.keys(enrichment).length === 2
    && Object.hasOwn(enrichment, 'local') && Object.hasOwn(enrichment, 'dummyjson'),
  'Manual enrichment must retain the existing source envelope');
  const enrichmentBase = `${contentOrigin}/src/data/product-enrichment.json`;
  const catalogues = {
    local: normalizeLocalCatalogue(local, `${contentOrigin}/src/data/products.json`, enrichment.local, enrichmentBase),
    dummyjson: normalizeDummyJSONCatalogue(dummyjson, endpoint, enrichment.dummyjson, enrichmentBase),
  };
  assert.ok(catalogues.local.length > 0 && catalogues.dummyjson.length > 0, 'Manual catalogues must not be empty');
  const coupons = validateCouponConfiguration(couponConfiguration);
  return deepFreeze({
    catalogues, rates, coupons,
    metadata: {
      profile: 'manual-acceptance',
      preparedAt: now(),
      counts: { local: catalogues.local.length, dummyjson: catalogues.dummyjson.length },
      hashes: { local: digest(catalogues.local), dummyjson: digest(catalogues.dummyjson), rates: digest(rates), coupons: digest(coupons) },
    },
  });
}

export function createManualAcceptanceInputs(data) {
  return Object.freeze({
    async loadProducts(source) {
      assert.ok(Object.hasOwn(data.catalogues, source), 'Unknown manual catalogue source');
      return data.catalogues[source];
    },
    async loadCurrency() {
      return Object.freeze({ currency: 'INR', expiresAt: Math.min(...data.rates.map(({ expiresAt }) => expiresAt)) });
    },
    currencyService: createCurrency({
      rateCache: createRateCache({ provider: { loadRates: async () => data.rates } }),
    }),
    couponService: createCoupons({ loadConfiguration: async () => data.coupons }),
  });
}
