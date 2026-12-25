import { isProductSource } from './product-sources.js';
import { readProductRoute } from '../utils/product-navigation.js';
import { isSharedSourceRoute, readSharedRouteSource } from './shared-route-source.js';

export { developmentOrigin, localCustomerApiOrigin } from './platform-origins.js';
export const developmentCurrency = 'INR';

/** Source is selected once per application/document, never from a changing React route.
 * @param {string} href @returns {import('../models/product').ProductSource} */
export function sourceForDocument(href) {
  const url = new URL(href);
  if (isSharedSourceRoute(url)) {
    const route = readSharedRouteSource(url);
    if (route.status === 'invalid') throw new TypeError('Invalid shared-route catalogue source.');
    return route.source ?? 'dummyjson';
  }
  if (url.pathname === '/product') {
    const route = readProductRoute(url);
    if (route.status === 'selected' && isProductSource(route.source)) return route.source;
  }
  return url.pathname === '/local' || url.pathname.startsWith('/local/') ? 'local' : 'dummyjson';
}
