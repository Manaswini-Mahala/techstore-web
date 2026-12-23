import {
  loadProducts as loadLocalCatalogue, refreshProducts as refreshLocalCatalogue,
} from './product-service.js';
import { normalizeLocalCatalogue } from './product-normalizer.js';
import loadProductEnrichment, {
  enrichmentBaseUrl, invalidateProductEnrichment,
} from '../config/product-enrichment.js';
import { ProductServiceError } from './product-service.js';

/** @returns {import('../models/services').NormalizedProductServiceContract} */
export default function createLocalProductService() {
  /** @type {Promise<readonly import('../models/product').Product[]> | null} */
  let catalogueRequest = null;
  /** @type {Promise<readonly import('../models/product').Product[]> | null} */
  let refreshRequest = null;

  /** @param {() => Promise<readonly import('../models/product').CatalogueProduct[]>} load */
  async function fetchCatalogue(load) {
    const [records, configuration] = await Promise.all([load(), loadProductEnrichment()]);
    try {
      return normalizeLocalCatalogue(records, undefined, configuration.local, enrichmentBaseUrl);
    } catch (error) {
      if (error instanceof ProductServiceError && error.code === 'INVALID_DATA'
        && error.message.includes('enrichment')) invalidateProductEnrichment(configuration);
      throw error;
    }
  }

  function refreshProducts() {
    if (!refreshRequest) {
      refreshRequest = fetchCatalogue(refreshLocalCatalogue).then((products) => {
        catalogueRequest = Promise.resolve(products);
        return products;
      }).finally(() => { refreshRequest = null; });
    }
    return refreshRequest;
  }

  function loadProducts() {
    if (refreshRequest) return refreshRequest;
    if (!catalogueRequest) {
      catalogueRequest = fetchCatalogue(loadLocalCatalogue)
        .catch((error) => {
          catalogueRequest = null;
          throw error;
        });
    }
    return catalogueRequest;
  }

  /** @param {string} id */
  async function getProductById(id) {
    if (typeof id !== 'string' || !id.trim() || id !== id.trim()) {
      throw new TypeError('Product ID must be a nonblank string without surrounding whitespace.');
    }
    const products = await loadProducts();
    return products.find((product) => product.id === id) ?? null;
  }

  return { loadProducts, getProductById, refreshProducts };
}
