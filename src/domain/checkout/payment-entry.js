import { initializeValues } from '../forms/validation.js';
import { draftFieldTypes } from '../config/checkout.js';
import { prepareContactSchema, validateContactDetails } from './contact.js';
import { prepareAddressSchema, validateAddressDetails, loadAddressLocations } from './address.js';
import { validateShippingPresentation } from '../config/shipping-presentation.js';

/** @param {import('../models/checkout').PaymentEntryState} state @param {number} [now] */
export function paymentDraftReady(state, now = Date.now(), billingRequired = false) {
  const app = state.getState();
  const draft = app.checkoutDraft;
  if (!draft || draft.expiresAt === null || draft.expiresAt <= now
    || !['idle', 'success'].includes(draft.writeStatus)
    || (draft.writeStatus !== 'success'
      && ['storage-error', 'storage-unavailable', 'invalid-data'].includes(draft.readStatus))) return false;
  /** @typedef {'contact'|'deliveryAddress'|'billingAddress'} DraftRole */
  /** @type {Array<readonly [DraftRole, import('../models/forms').FormSchema|null,
   * typeof validateContactDetails]>} */
  const branches = [['contact', state.getContactSchema(), validateContactDetails],
    ['deliveryAddress', state.getDeliveryAddressSchema(), validateAddressDetails]];
  if (billingRequired && !app.checkoutDetails.billingSameAsDelivery) {
    branches.push(['billingAddress', state.getDeliveryAddressSchema('billing'), validateAddressDetails]);
  }
  return branches.every(([branch, schema, validate]) => {
    if (!schema) return false;
    const values = app.checkoutDetails[branch];
    const allowed = /** @type {Readonly<Record<string, string>>} */ (draftFieldTypes[branch]);
    const saved = Object.fromEntries(schema.fields
      .filter((field) => allowed[field.id] === field.type)
      .map((field) => [field.id, values[field.id]]));
    return validate(initializeValues(schema, saved), schema).valid;
  });
}

/** @param {import('../models/checkout').PaymentEntryOptions} settings */
export default function createPaymentEntry({
  state, source, configuration, captureAccess, loadLocations = loadAddressLocations,
}) {
  const contact = prepareContactSchema(configuration.contact);
  const address = prepareAddressSchema(configuration.address);
  const billing = prepareAddressSchema(configuration.billing);
  validateShippingPresentation({
    ':type': 'sheet', total: configuration.shipping.length,
    limit: configuration.shipping.length, offset: 0, data: configuration.shipping,
  });
  const owner = Symbol('Owned checkout schemas');
  /** @type {Promise<void> | null} */
  let pending = null;
  /** @type {AbortController | null} */
  let controller = null;
  let generation = 0;
  let disposed = false;
  /** @type {'idle' | 'loading' | 'ready' | 'error'} */
  let status = 'idle';

  function release() {
    state.releaseContactDetails(owner);
    state.releaseDeliveryAddressDetails(owner);
    state.releaseDeliveryAddressDetails(owner, 'billing');
  }

  return Object.freeze({
    getStatus: () => status,
    load() {
      if (disposed) return Promise.reject(new Error('Checkout schema lifecycle is disposed.'));
      if (pending) return pending;
      const access = captureAccess();
      if (!access?.isCurrent()) return Promise.reject(new Error('Verified checkout ownership is required.'));
      if (state.resolveProductSourceSelection().source !== source) {
        return Promise.reject(new Error('Checkout catalogue source does not match.'));
      }
      const current = ++generation;
      controller = new AbortController();
      const { signal } = controller;
      status = 'loading';
      pending = Promise.resolve().then(async () => {
        if (disposed || current !== generation || !access.isCurrent()) throw new Error('Checkout entry superseded.');
        state.initializeCheckoutDraft(access.customerId);
        state.initializeContactDetails(contact, owner);
        state.initializeDeliveryAddressDetails(address, owner);
        state.initializeDeliveryAddressDetails(billing, owner, 'billing');
        await loadLocations(state.getState().checkoutDetails.deliveryAddress, undefined, { signal });
        if (disposed || current !== generation || !access.isCurrent()) throw new Error('Checkout entry superseded.');
        status = 'ready';
      }).catch((error) => {
        release();
        if (current === generation && !disposed) status = 'error';
        throw error;
      }).finally(() => { pending = null; controller = null; });
      return pending;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      generation += 1;
      controller?.abort();
      release();
      status = 'idle';
    },
  });
}
