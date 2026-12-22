import { supportedCurrencies } from './currency.js';
import { developmentCurrency } from './platform.js';

/** Owned display authority, not a claim about hosted checkout currency.
 * @param {{currency?: import('../models/currency').CurrencyCode,
 * now?: () => number}} [options] */
export default function createProductCurrencyLoader({
  currency = developmentCurrency, now = Date.now,
} = {}) {
  if (!supportedCurrencies.some(({ code }) => code === currency)) {
    throw new TypeError('Unsupported configured display currency.');
  }
  return async () => {
    const time = now();
    if (!Number.isSafeInteger(time) || time < 0) throw new TypeError('Invalid currency configuration clock.');
    return Object.freeze({ currency, expiresAt: time + 86400000 });
  };
}
