import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSimulation, mockedQrUrl } from './local-checkout/simulation.mjs';
import { createCheckoutExtension } from './local-checkout/extension.mjs';

export const pins = Object.freeze({
  backend: '6ed4836a476140473c19622fe065da50dd8f29cd',
  frontend: '7d28ce0da1da3f8dc92ff6d4891d452414bc510f',
});
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositories = {
  backend: resolve(root, '..', 'EDS-payment-backend'),
  frontend: resolve(root, '..', 'EDS-block-product'),
};
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const git = (repository, ...args) => execFileSync('git', ['-C', repository, ...args], { maxBuffer: 16777216 });

export async function assertBackendPortFree() {
  for (const host of ['127.0.0.1', '::1']) {
    const occupied = await new Promise((resolvePromise, reject) => {
      const socket = createConnection({ host, port: 3003 });
      socket.setTimeout(1500);
      socket.once('connect', () => { socket.destroy(); resolvePromise(true); });
      socket.once('error', (error) => {
        if (['ECONNREFUSED', 'EAFNOSUPPORT', 'ENETUNREACH'].includes(error.code)) resolvePromise(false);
        else reject(error);
      });
      socket.once('timeout', () => { socket.destroy(); reject(new Error('Backend port probe timed out.')); });
    });
    assert.equal(occupied, false, 'Port 3003 is occupied; existing processes are never stopped.');
  }
}

async function archive(directory, kind, name, paths) {
  const repository = repositories[kind];
  assert.equal(git(repository, 'rev-parse', 'HEAD').toString().trim(), pins[kind], `${kind} pin changed`);
  assert.equal(git(repository, 'status', '--porcelain', '--untracked-files=no').toString(), '',
    `${kind} tracked source must remain unchanged`);
  const bytes = git(repository, '-c', 'core.autocrlf=false', '-c', 'core.eol=lf',
    'archive', '--format=tar', `--prefix=${name}/`, pins[kind], ...paths);
  const filename = join(directory, `${kind}.tar`);
  await writeFile(filename, bytes);
  execFileSync('tar', ['-xf', filename, '-C', directory]);
  const tree = git(repository, 'ls-tree', '-r', pins[kind], '--', ...paths).toString().trim().split('\n');
  for (const line of tree) {
    const [metadata, path] = line.split('\t');
    const [mode, type, blob] = metadata.split(' ');
    assert.equal(type, 'blob');
    assert.equal(mode, '100644', 'No symlink/executable source is accepted in this harness.');
    const extracted = await readFile(join(directory, name, ...path.split('/')));
    const actual = createHash('sha1').update(`blob ${extracted.length}\0`).update(extracted).digest('hex');
    assert.equal(actual, blob, `Archived ${kind} blob mismatch: ${path}`);
  }
  return Object.freeze({ pin: pins[kind], archiveSha256: sha256(bytes), verifiedBlobs: tree.length });
}

/** Starts archived customer handlers with isolated accounts, never customer-runtime.mjs. */
export async function startIsolatedBackend({ inputs: trustedInputs, profile, bind = true, testPort } = {}) {
  assert.ok(profile === undefined || profile === 'phase6-simulation', 'Unknown isolated backend profile.');
  assert.ok(typeof bind === 'boolean' && (bind || profile === 'phase6-simulation'),
    'Unbound assembly is test-only and requires the explicit simulation profile.');
  assert.ok(testPort === undefined || testPort === 0,
    'Only ephemeral test binding is accepted.');
  const simulation = profile === 'phase6-simulation' ? createSimulation() : undefined;
  if (trustedInputs !== undefined) {
    assert.equal(typeof trustedInputs.loadProducts, 'function');
    assert.equal(typeof trustedInputs.loadCurrency, 'function');
    assert.equal(typeof trustedInputs.currencyService?.getRate, 'function');
    assert.equal(typeof trustedInputs.couponService?.validateCoupon, 'function');
  }
  if (bind && testPort === undefined) await assertBackendPortFree();
  const directory = await mkdtemp(join(root, 'tests', 'localhost', '.isolated-'));
  let application;
  let server;
  let stopping;
  let extension;
  const stop = () => {
    if (!stopping) stopping = (async () => {
      simulation?.settlePending({ cancel: true });
      if (server) assert.equal(await server.shutdown(), true);
      extension?.http.close();
      application?.close();
      await rm(directory, { recursive: true, force: true });
    })();
    return stopping;
  };
  try {
    const provenance = {
      backend: await archive(directory, 'backend', 'EDS-payment-backend', ['src', 'package.json']),
      frontend: await archive(directory, 'frontend', 'EDS-block-product', ['scripts', 'package.json']),
    };
    // The upstream browser modules need an explicit Node ESM boundary, not edits to pinned bytes.
    await writeFile(join(directory, 'EDS-block-product', 'scripts', 'package.json'), '{"type":"module"}\n', { flag: 'wx' });
    // A junction reuses installed dependencies; no dependency bytes are copied or modified.
    await symlink(join(repositories.backend, 'node_modules'),
      join(directory, 'EDS-payment-backend', 'node_modules'), 'junction');
    const loadBackend = (name) => import(pathToFileURL(join(directory, 'EDS-payment-backend', 'src', name)).href);
    const loadFrontend = (name) => import(pathToFileURL(join(directory, 'EDS-block-product', 'scripts', ...name.split('/'))).href);
    const [
      { createCustomerApplication }, { readCustomerRuntimeConfig }, { prepareCustomerDatabase },
      { createHttpServer }, { normalizeLocalCatalogue, normalizeDummyJSONCatalogue },
      { default: createCurrencyService }, { default: createCouponService }, { validateCouponConfiguration },
    ] = await Promise.all([
      loadBackend('application.mjs'), loadBackend('customer-runtime-config.mjs'),
      loadBackend('customer-payment-database.mjs'), loadBackend('http-server.mjs'),
      loadFrontend('services/product-normalizer.js'), loadFrontend('services/currency-service.js'),
      loadFrontend('services/coupon-service.js'), loadFrontend('config/coupons.js'),
    ]);
    const now = Date.now;
    const products = {
      local: normalizeLocalCatalogue([
        { id: 'P001', name: 'Synthetic Local phone', price: 10, stock: 10 },
        { id: 'P002', name: 'Synthetic Local tablet', price: 20, stock: 10 },
      ], 'http://localhost:4191/data/products.json'),
      dummyjson: normalizeDummyJSONCatalogue({ products: [
        { id: 81, title: 'Synthetic Dummy phone', price: 10, stock: 10 },
        { id: 82, title: 'Synthetic Dummy tablet', price: 20, stock: 10 },
      ], total: 2, skip: 0, limit: 2 }, 'https://dummyjson.com/products?limit=0&skip=0'),
    };
    const inputs = trustedInputs ?? {
      async loadProducts(source) { assert.ok(Object.hasOwn(products, source)); return products[source]; },
      async loadCurrency() { return { currency: 'INR', expiresAt: now() + 60000 }; },
      currencyService: createCurrencyService({ now, rateCache: {
        loadRates: async () => [{ base: 'USD', target: 'INR', rate: 90, provider: 'frankfurter',
          fetchedAt: now(), expiresAt: now() + 86400000, asOf: new Date(now()).toISOString().slice(0, 10) }],
      } }),
      couponService: createCouponService({ now, loadConfiguration: async () => validateCouponConfiguration({
        version: 1, coupons: [{ code: 'TECH10', active: true, type: 'percentage', basisPoints: 1000 }],
      }) }),
    };
    let providerAttempts = 0;
    let outboundAttempts = 0;
    const provider = simulation?.provider ?? Object.freeze({
      async submitWithEvidence() {
        providerAttempts += 1;
        throw new Error('ISOLATED_PAYMENT_SUBMISSION_FORBIDDEN');
      },
    });
    const fetchImpl = async (url, options) => {
      if (simulation && url === mockedQrUrl) return simulation.fetchQr(url, options);
      outboundAttempts += 1;
      throw new Error('ISOLATED_OUTBOUND_FETCH_FORBIDDEN');
    };
    const config = readCustomerRuntimeConfig({
      CUSTOMER_RUNTIME_PROFILE: 'synthetic-demo',
      CUSTOMER_DATABASE_PATH: join(directory, 'customers-synthetic-demo.sqlite'),
      CUSTOMER_REQUIRE_ACCOUNT_CART_PAYMENTS: '1',
      ALLOWED_ORIGINS: 'http://localhost:4191',
    });
    prepareCustomerDatabase(config);
    application = createCustomerApplication(config, {
      inputs, provider, fetchImpl, contentOrigin: 'http://localhost:4191',
      requireAccountCartPayments: true,
    });
    if (simulation) extension = await createCheckoutExtension(application, inputs, simulation, loadBackend);
    if (bind) server = createHttpServer(config, null, {
      customerHttp: application.customerHttp,
      customerCommerceHttp: application.customerCommerceHttp,
      customerAccountHttp: application.customerAccountHttp,
      customerPaymentHttp: extension?.http ?? application.customerPaymentHttp,
      customerReturnHttp: application.customerReturnHttp,
    });
    if (server) await new Promise((resolvePromise, reject) => {
      server.once('error', reject);
      server.listen(testPort ?? 3003, '127.0.0.1', () => { server.removeListener('error', reject); resolvePromise(); });
    });
    return Object.freeze({
      directory, provenance: Object.freeze(provenance), stop,
      ...(testPort === 0 ? { portForTest: server?.address()?.port } : {}),
      // Reset delivery is consumed in the test process only, never HTTP, logs, files or environment.
      takeResetForTest(email) { return application.authentication.delivery.takeForTest(email); },
      ...(simulation ? {
        setProviderControl: simulation.setProviderControl,
        settlePending: simulation.settlePending,
        takeCodForTest: extension.takeCodForTest,
        verifyCodForOperator: extension.verifyCodForOperator,
        recoverForTest: extension.recoverForTest,
        recoverForOperator: extension.recoverForOperator,
        // Private in-process access for focused backend tests only, never an HTTP route.
        applicationForTest: application,
        paymentHttpForTest: extension.http,
        async deliverForOperator(id) {
          const { simulateOrderDelivered } = await loadBackend('customer-return-demo.mjs');
          return simulateOrderDelivered(application.db, id);
        },
        async advanceReturnForOperator(id, reject = false) {
          const { simulateReturnProgress } = await loadBackend('customer-return-demo.mjs');
          return simulateReturnProgress(application.db, id, reject);
        },
        portForTest: server?.address()?.port,
      } : {}),
      safety() { return { providerAttempts: simulation?.attempts() ?? providerAttempts,
        outboundAttempts, requireAccountCartPayments: config.requireAccountCartPayments }; },
      inputs, provider, fetchImpl,
    });
  } catch (error) {
    await stop();
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    assert.equal(process.argv.length, 2, 'No runtime/environment overrides are accepted.');
    const harness = await startIsolatedBackend();
    console.log(JSON.stringify({ ready: 'http://localhost:3003', provenance: harness.provenance }));
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void harness.stop().then(() => process.stdin.pause()); });
    process.stdin.resume();
    process.stdin.once('end', () => { void harness.stop().then(() => process.stdin.pause()); });
  } catch {
    console.error('ISOLATED_BACKEND_STARTUP_FAILED: check pins, installed dependencies and free port 3003.');
    process.exitCode = 1;
  }
}
