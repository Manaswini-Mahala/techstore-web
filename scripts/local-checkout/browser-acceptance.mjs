import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

const backendOrigin = 'http://localhost:3003';
async function cartSnapshot(page) {
  return page.evaluate(async (origin) => {
    const response = await fetch(`${origin}/v1/customer/commerce/dummyjson`, {
      credentials: 'include', headers: { 'x-eds-customer': '1' },
    });
    if (!response.ok) throw new Error('Manual cart snapshot unavailable.');
    return response.json();
  }, backendOrigin);
}
export async function address(page, email) {
  await page.getByLabel('First Name', { exact: true }).fill('Synthetic');
  await page.getByLabel('Last Name', { exact: true }).fill('Shopper');
  await page.getByLabel('Email Address', { exact: true }).fill(email);
  await page.getByRole('combobox', { name: 'Country Code', exact: true }).selectOption('IN');
  await page.getByLabel('Mobile Number', { exact: true }).fill('9000000002');
  await page.getByLabel('Address Line 1', { exact: true }).fill('1 Synthetic Street');
  await page.getByRole('combobox', { name: 'Country', exact: true }).selectOption('IN');
  const state = page.getByRole('combobox', { name: 'State', exact: true });
  await expect(state).toBeEnabled();
  await state.selectOption({ label: 'Karnataka' });
  const city = page.getByRole('combobox', { name: 'City', exact: true });
  await expect(city).toBeEnabled();
  const value = await city.locator('option').evaluateAll((options) => options.find((option) => option.value && !option.disabled)?.value);
  assert.ok(value, 'Validated geography must supply a city.');
  await city.selectOption(value);
  await page.getByLabel('Postal Code', { exact: true }).fill('560001');
  await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
}
export async function card(page) {
  await page.getByLabel('Fictional card number', { exact: true }).fill('4242 4242 4242 4242');
  await page.getByLabel('Fictional cardholder name', { exact: true }).fill('TEST USER');
  await page.getByLabel('Fictional expiry', { exact: true }).fill('12/30');
  await page.getByLabel('Fictional CVV', { exact: true }).fill('123');
}
function placeOrder(page) {
  return page.getByRole('button', { name: /^(Pay |Place order · )/ });
}
async function confirmed(page) {
  await expect(page.getByRole('heading', { name: 'Order Confirmed!', exact: true })).toBeVisible({ timeout: 20000 });
  assert.ok(new URL(page.url()).searchParams.get('orderId'));
}
async function addProduct(page, product) {
  await page.goto(`http://localhost:4191/product?productId=${encodeURIComponent(product.id)}&source=dummyjson`);
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: `${product.name} has been added to your cart.` })).toBeVisible();
}
async function buyNow(page, product, email) {
  await page.goto(`http://localhost:4191/product?productId=${encodeURIComponent(product.id)}&source=dummyjson`);
  await page.getByRole('button', { name: 'Buy Now', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Checkout', exact: true })).toBeVisible();
  await address(page, email);
}
async function cartCheckout(page, email) {
  await page.goto('http://localhost:4191/cart');
  await page.getByRole('button', { name: 'Proceed to checkout', exact: true }).click();
  await address(page, email);
}

/** Real browser commands against the explicitly simulated, frozen manual profile. */
export async function verifyPhase6Browser({ page, context, backend, data, product, email }) {
  const unrelated = data.catalogues.dummyjson.find((entry) => entry.id !== product.id
    && entry.availability !== false && entry.price > 0 && entry.stock >= 2 && entry.variants?.legacy !== false);
  assert.ok(unrelated);
  await addProduct(page, unrelated);
  const before = await cartSnapshot(page);
  assert.equal(before.cart.length, 2);
  await buyNow(page, product, email);
  await card(page);
  await placeOrder(page).click();
  await confirmed(page);
  assert.deepEqual(await cartSnapshot(page), before, 'Buy Now must preserve matching and unrelated cart entries.');

  await buyNow(page, product, email);
  await card(page);
  const submissionRequests = [];
  const record = (request) => {
    if (/\/v1\/customer\/buy-now-(orders|submissions)/.test(request.url())) submissionRequests.push(request.method());
  };
  context.on('request', record);
  let lost = false;
  const loseResponse = async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    lost = true;
    await route.abort('failed');
  };
  await context.route(`${backendOrigin}/v1/customer/buy-now-orders`, loseResponse);
  try {
    await placeOrder(page).click();
    await expect(page.getByRole('status').filter({ hasText: /uncertain|pending/i })).toBeVisible({ timeout: 20000 });
    assert.equal(lost, true);
    await page.getByRole('button', { name: 'Check payment status', exact: true }).click();
    await confirmed(page);
    assert.equal(submissionRequests.filter((method) => method === 'POST').length, 1);
    assert.ok(submissionRequests.includes('GET'), 'Lost response recovery must read the owned submission.');
  } finally {
    await context.unroute(`${backendOrigin}/v1/customer/buy-now-orders`, loseResponse);
    context.off('request', record);
  }
  assert.deepEqual(await cartSnapshot(page), before);

  // Each scenario stays within the original session quota; it is never reset or relaxed.
  await new Promise((resolve) => setTimeout(resolve, 61000));
  await cartCheckout(page, email);
  await card(page);
  await placeOrder(page).click();
  await confirmed(page);
  assert.deepEqual((await cartSnapshot(page)).cart, [], 'Ordinary payment must reconcile the full cart.');
  await addProduct(page, product);
  await cartCheckout(page, email);
  await page.getByRole('radio', { name: 'Cash on Delivery', exact: true }).check();
  await page.getByRole('button', { name: 'Send test OTP', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'awaiting verification' })).toBeVisible();
  const delivery = backend.takeCodForTest(email);
  assert.ok(delivery, 'COD delivery must remain available privately in the owning harness.');
  await page.getByLabel('Six-digit test verification code', { exact: true }).fill(delivery.code);
  await page.getByRole('button', { name: 'Verify test OTP', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: / - verified$/ })).toBeVisible();
  await placeOrder(page).click();
  await confirmed(page);
  await expect(page.getByRole('status').filter({ hasText: 'Payment is due on delivery.' })).toBeVisible();
  assert.deepEqual((await cartSnapshot(page)).cart, []);
  assert.equal(backend.takeCodForTest(email), undefined);
  console.log('MANUAL_PHASE6_BROWSER_VERIFIED buy-now-isolation lost-response-get-recovery full-cart-reconciliation private-cod');
}
