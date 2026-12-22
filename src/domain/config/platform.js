import { isProductSource } from './product-sources.js';
import { readProductRoute } from '../utils/product-navigation.js';

export const developmentOrigin = 'http://localhost:4191';
export const localCustomerApiOrigin = 'http://localhost:3003';
export const developmentCurrency = 'INR';

/** Source is selected once per application/document, never from a changing React route.
 * @param {string} href @returns {import('../models/product').ProductSource} */
export function sourceForDocument(href) {
  const url = new URL(href);
  if (url.pathname === '/product') {
    const route = readProductRoute(url);
    if (route.status === 'selected' && isProductSource(route.source)) return route.source;
  }
  return url.pathname === '/local' || url.pathname.startsWith('/local/') ? 'local' : 'dummyjson';
}
