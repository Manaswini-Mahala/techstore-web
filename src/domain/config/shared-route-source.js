import { authRoutes } from './auth-forms.js';
import { isProductSource } from './product-sources.js';
import { returnPaths } from './returns.js';
import { isAccountId } from '../forms/customer-details-validation.js';

/** @param {URL} url */
export function isSharedSourceRoute(url) {
  return Object.values(authRoutes).includes(url.pathname)
    || url.pathname.startsWith('/account/');
}

/** Shared routes accept source metadata, not arbitrary query parameters.
 * @param {URL} url
 * @returns {{status: 'selected', source: import('../models/product').ProductSource|null}|{status: 'invalid'}} */
export function readSharedRouteSource(url) {
  const authentication = Object.values(authRoutes).includes(url.pathname);
  const identity = url.pathname === '/account/orders' ? 'orderId'
    : url.pathname === returnPaths.request ? 'orderId'
      : url.pathname === returnPaths.history ? 'returnId' : null;
  const allowed = authentication ? ['source', 'returnTo'] : ['source', ...(identity ? [identity] : [])];
  const sources = url.searchParams.getAll('source');
  if (url.hash || [...url.searchParams.keys()].some((key) => !allowed.includes(key))
    || sources.length > 1 || url.searchParams.getAll('returnTo').length > 1
    || (sources.length === 1 && !isProductSource(sources[0]))) return { status: 'invalid' };
  if (identity && (url.searchParams.getAll(identity).length > 1
    || (url.searchParams.has(identity) && !isAccountId(url.searchParams.get(identity))))) {
    return { status: 'invalid' };
  }
  if (sources.length === 1 && authentication && url.searchParams.has('returnTo')) {
    let destination;
    try { destination = new URL(url.searchParams.get('returnTo') ?? '/', url); } catch {
      return { status: 'invalid' };
    }
    const explicit = destination.searchParams.getAll('source');
    const routeSource = destination.pathname === '/local' || destination.pathname.startsWith('/local/') ? 'local'
      : ['/', '/cart', '/checkout', '/payment', '/order-confirmation'].includes(destination.pathname)
        ? 'dummyjson' : explicit[0];
    if (explicit.length > 1 || (routeSource && routeSource !== sources[0])) return { status: 'invalid' };
  }
  return { status: 'selected', source: sources.length ? sources[0] : null };
}

/** @param {string} path @param {import('../models/product').ProductSource} source */
export function buildSharedSourceUrl(path, source) {
  const url = new URL(path, 'http://localhost');
  url.searchParams.set('source', source);
  return `${url.pathname}${url.search}`;
}
