import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createNonpayableQr } from './nonpayable-qr.mjs';

export const mockedQrUrl = 'https://quickchart.io/qr?text=EDS-UPI-DEMO-NOT-PAYABLE&size=220&format=png';
const image = createNonpayableQr();

export function createSimulation() {
  let control = 'normal';
  const waiting = new Set();
  let attempts = 0;
  const provider = Object.freeze({
    async submitWithEvidence(method, outcome) {
      assert.ok(['card', 'upi'].includes(method));
      assert.ok(['success', 'failure', 'timeout'].includes(outcome));
      attempts += 1;
      if (control === 'uncertain') throw new Error('LOCAL_SIMULATION_UNCERTAIN');
      if (control === 'pending') await new Promise((resolve, reject) => waiting.add({ resolve, reject }));
      return { outcome, transactionId: randomUUID() };
    },
  });
  return Object.freeze({
    provider,
    setProviderControl(value) {
      assert.ok(['normal', 'pending', 'uncertain'].includes(value));
      control = value;
    },
    settlePending({ cancel = false } = {}) {
      for (const entry of waiting) {
        if (cancel) entry.reject(new Error('LOCAL_SIMULATION_CANCELLED_UNCERTAIN'));
        else entry.resolve();
      }
      waiting.clear();
    },
    attempts: () => attempts,
    async fetchQr(url, options) {
      assert.equal(url, mockedQrUrl);
      assert.equal(options.redirect, 'error');
      assert.equal(options.credentials, 'omit');
      return new Response(image, { headers: { 'content-type': 'image/png' } });
    },
  });
}
