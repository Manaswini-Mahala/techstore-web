import { describe, expect, it } from 'vitest'
import createEventBus from '../../src/domain/events/event-bus.js'
import type { EventBus } from '../../src/domain/events/event-bus.types'
import { selectRelatedProducts } from '../../src/domain/selectors/related-product-selectors.js'
import type { Product } from '../../src/domain/models/product'

describe('JavaScript / TypeScript boundary', () => {
  it('consumes original declarations and immutable event payloads without a platform runtime', () => {
    const bus: EventBus<{ selected: { id: string } }> = createEventBus({
      validators: {
        selected: (value: unknown): value is { readonly id: string } => (
          value !== null && typeof value === 'object' && 'id' in value && typeof value.id === 'string'
        ),
      },
    })
    const received: string[] = []
    const off = bus.subscribe('selected', (payload) => {
      expect(Object.isFrozen(payload)).toBe(true)
      received.push(payload.id)
    })
    bus.publish('selected', { id: 'synthetic-product' })
    off()
    bus.publish('selected', { id: 'not-delivered' })
    expect(received).toEqual(['synthetic-product'])
  })

  it('uses the existing selector with typed synthetic products', () => {
    const product: Product = {
      id: 'current', name: 'Synthetic laptop', category: 'Laptop',
      description: '', sourceCurrency: 'USD',
    }
    const related: Product = { ...product, id: 'related' }
    expect(selectRelatedProducts(product, [product, related])).toEqual([related])
  })
})
