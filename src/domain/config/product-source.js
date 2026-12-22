import { sourceForDocument, developmentOrigin } from './platform.js';

/**
 * @typedef {object} ProductSourceMetadata
 * @property {number} count Number of matching custom metadata keys.
 * @property {string} value Exact corresponding values, joined for duplicate keys.
 */

/**
 * @param {Pick<Document, 'location'>} [doc]
 * @returns {ProductSourceMetadata}
 */
export default function readProductSource(doc = globalThis.document) {
  return Object.freeze({
    count: 1,
    value: sourceForDocument(doc?.location.href ?? developmentOrigin),
  });
}
