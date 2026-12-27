import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { address as fillCheckoutAddress, card as fillTestCard } from './browser-acceptance.mjs';

async function containment(page) {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow at ${width}px`);
  }
}
async function savedAddress(page, label) {
  await page.getByRole('button', { name: 'Add Address', exact: true }).click();
  await page.getByLabel('Address label', { exact: true }).fill(label);
  await page.getByLabel('Address Line 1', { exact: true }).fill('1 Synthetic Saved Street');
  await page.getByRole('combobox', { name: 'Country', exact: true }).selectOption('IN');
  const state = page.getByRole('combobox', { name: 'State', exact: true });
  await expect(state).toBeEnabled(); await state.selectOption({ label: 'Karnataka' });
  const city = page.getByRole('combobox', { name: 'City', exact: true });
  await expect(city).toBeEnabled();
  const first = await city.locator('option').evaluateAll((options) => options.find((option) => option.value)?.value);
  assert.ok(first); await city.selectOption(first);
  await page.getByLabel('Postal Code', { exact: true }).fill('560001');
  await page.getByRole('button', { name: 'Save Address', exact: true }).click();
  await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
}

/** Bounded Phase 7 journeys use the actual React runtime and synthetic customer handlers. */
export async function verifyPhase7Browser({ page, context, backend, data, source, email }) {
  await page.goto(`http://localhost:4191/account/profile?source=${source}`);
  await expect(page.getByLabel('Full Name', { exact: true })).toHaveValue('Synthetic Manual Shopper');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Full Name', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
  await expect(page.getByLabel('Full Name', { exact: true })).toBeFocused();
  await page.getByLabel('Full Name', { exact: true }).fill('Phase Seven Shopper');
  await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
  await expect(page.getByText('Your profile changes were saved.', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Full Name', { exact: true })).toHaveValue('Phase Seven Shopper');
  await containment(page);
  await page.goto(`http://localhost:4191/account/addresses?source=${source}`);
  await expect(page.getByRole('button', { name: 'Add Address', exact: true })).toBeEnabled();
  await savedAddress(page, 'Synthetic Home');
  await containment(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Synthetic Home', exact: true })).toBeVisible();
  await savedAddress(page, 'Synthetic Office');
  await page.getByRole('radio', { name: 'Use as default address: Synthetic Office', exact: true }).check();
  await expect(page.getByRole('radio', { name: 'Use as default address: Synthetic Office', exact: true })).toBeChecked();
  const office = page.locator('li').filter({ has: page.getByRole('heading', { name: 'Synthetic Office', exact: true }) });
  await office.getByRole('button', { name: 'Delete', exact: true }).click();
  await office.getByRole('button', { name: 'Confirm Delete', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Synthetic Office', exact: true })).not.toBeVisible();
  await expect(page.getByRole('radio', { name: 'Use as default address: Synthetic Home', exact: true })).toBeChecked();
  await page.goto(`http://localhost:4191/account/orders?source=${source}`);
  if (source === 'local') {
    await expect(page.getByText('You have no orders yet.', { exact: true })).toBeVisible();
    await page.goto('http://localhost:4191/account/returns?source=local');
    await expect(page.getByText('You have no return requests yet.', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Request Return', exact: true }).click();
    await expect(page.getByText('No delivered orders have remaining return eligibility.', { exact: true })).toBeVisible();
    await containment(page);
    return;
  }
  const product = data.catalogues.dummyjson.find((item) => item.price > 0 && item.stock >= 2 && item.variants?.legacy !== false);
  assert.ok(product);
  // Keep separate acceptance phases within the unchanged shared customer quotas.
  await new Promise((resolve) => setTimeout(resolve, 61000));
  await page.goto(`http://localhost:4191/product?productId=${product.id}&source=dummyjson`);
  await page.getByRole('button', { name: 'Buy Now', exact: true }).click();
  await expect(page.getByLabel('Address Line 1', { exact: true })).toHaveValue('1 Synthetic Saved Street');
  await page.getByLabel('Address Line 1', { exact: true }).fill('Retained Draft Street');
  await page.reload();
  await expect(page.getByLabel('Address Line 1', { exact: true })).toHaveValue('Retained Draft Street');
  await fillCheckoutAddress(page, email);
  await fillTestCard(page);
  await page.getByRole('button', { name: /^Pay / }).click();
  await expect(page.getByRole('heading', { name: 'Order Confirmed!', exact: true })).toBeVisible();
  const orderId = new URL(page.url()).searchParams.get('orderId');
  assert.ok(orderId);
  await page.getByRole('button', { name: 'View Order Details', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Order Details', exact: true })).toBeVisible();
  await containment(page);
  const historicalTotal = await page.locator('[data-total="true"] dd').textContent();
  await page.reload();
  await expect(page.locator('[data-total="true"] dd')).toHaveText(historicalTotal);
  await expect(page.getByRole('button', { name: 'Buy Again', exact: true })).not.toBeVisible();
  await backend.deliverForOperator(orderId);
  await new Promise((resolve) => setTimeout(resolve, 61000));
  await page.reload();
  await page.getByRole('button', { name: 'Request Return', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Return Request', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Select order / }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('checkbox', { name: `Select ${product.name}`, exact: true }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const reason = page.getByRole('combobox', { name: `Return reason for ${product.name}`, exact: true });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(reason).toBeFocused();
  const selectedReason = await reason.locator('option').evaluateAll((options) => options.find((option) => option.value)?.value);
  assert.ok(selectedReason); await reason.selectOption(selectedReason);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Refund Summary', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('checkbox', { name: /I confirm the selected items/ }).check();
  await containment(page);
  let posts = 0;
  await context.route('http://localhost:3003/v1/customer/returns', async (route) => {
    if (route.request().method() === 'POST') {
      posts += 1;
      const response = await route.fetch(); assert.equal(response.status(), 200);
      await route.abort('failed');
    } else await route.continue();
  });
  await page.getByRole('button', { name: 'Submit Return Request', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Check submission outcome', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Check submission outcome', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Return request submitted', exact: true })).toBeVisible();
  assert.equal(posts, 1, 'Return recovery must never replay POST.');
  await context.unroute('http://localhost:3003/v1/customer/returns');
  await new Promise((resolve) => setTimeout(resolve, 61000));
  await page.getByRole('button', { name: 'View Return Details', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Return Details', exact: true })).toBeVisible();
  const returnId = new URL(page.url()).searchParams.get('returnId');
  assert.ok(returnId);
  await containment(page);
  for (let step = 0; step < 5; step += 1) await backend.advanceReturnForOperator(returnId);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Simulated completed refund', exact: true })).toBeVisible();
  await page.goto(`http://localhost:4191/account/orders?orderId=${orderId}&source=dummyjson`);
  await expect(page.locator('[data-total="true"] dd')).toHaveText(historicalTotal);
  assert.equal(backend.safety().outboundAttempts, 0);
}
