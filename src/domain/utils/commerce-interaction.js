import { commerceMessages, commerceFailureMessage } from '../config/commerce.js';

/** @param {Pick<import('../models/product-discovery').ProductDiscoveryState, 'commerce'>} state */
export function commerceInteractionScope(state) {
  return [state.commerce.mode, state.commerce.owner, state.commerce.source];
}
/** @param {import('../models/commerce').CommerceInteractionResult} result */
export function commerceResultSuffix(result) {
  if (result.refresh === 'failed') return commerceMessages.refreshSuffix;
  return result.durability === 'session-only' ? commerceMessages.sessionOnly : '';
}
/**
 * @param {{isCurrent: () => boolean, getScope: () => readonly unknown[],
 * changed: () => void, toast: {show: (notice: {message: string}) => void}}} settings
 */
export default function createCommerceInteraction({ isCurrent, getScope, changed, toast }) {
  /** @type {Map<string, readonly unknown[]>} */
  const pending = new Map();
  let disposed = false;
  /** @param {readonly unknown[]} scope */
  function current(scope) {
    if (disposed || !isCurrent()) return false;
    const next = getScope();
    return scope.length === next.length
      && scope.every((value, index) => value === next[index]);
  }
  /** @param {string} key */
  function isPending(key) {
    const scope = pending.get(key);
    return !!scope && current(scope);
  }
  return {
    isPending,
    /** @param {string} key
     * @param {() => Promise<import('../models/commerce').CommerceInteractionResult>} action
     * @param {{notice?: {message: string}}} [options] */
    async run(key, action, { notice } = {}) {
      if (disposed || !isCurrent() || isPending(key)) return undefined;
      const scope = getScope();
      pending.set(key, scope);
      try {
        changed();
        const result = await action();
        if (!current(scope) || pending.get(key) !== scope) return undefined;
        if (result.outcome === 'committed') {
          if (notice) toast.show({ message: notice.message + commerceResultSuffix(result) });
        } else {
          toast.show({ message: result.outcome === 'uncertain'
            ? commerceMessages.uncertain : commerceFailureMessage(result.code) });
        }
        return result;
      } catch (error) {
        console.error('COMMERCE_INTERACTION_UNEXPECTED_ERROR', error);
        if (current(scope)) toast.show({ message: commerceMessages.unavailable });
        return undefined;
      } finally {
        if (pending.get(key) === scope) {
          pending.delete(key);
          if (current(scope)) changed();
        }
      }
    },
    dispose() { disposed = true; pending.clear(); },
  };
}
