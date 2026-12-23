import assert from 'node:assert/strict'
import test from 'node:test'
import createReviewStorage, { validReview } from '../../src/domain/services/product-review-storage.js'

test('review storage persists validated text with product and source isolation', () => {
  const values = new Map()
  const getStorage = () => ({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) })
  const storage = createReviewStorage(getStorage)
  const review = { name: '<b>Name</b>', rating: 5, text: '<img src=x>' }
  assert.equal(storage.append('local', 'A /&', review).status, 'success')
  assert.deepEqual(createReviewStorage(getStorage).read('local', 'A /&').reviews, [review])
  assert.deepEqual(storage.read('local', 'B').reviews, [])
  assert.deepEqual(storage.read('dummyjson', 'A /&').reviews, [])
  assert.deepEqual(review, { name: '<b>Name</b>', rating: 5, text: '<img src=x>' })
})
test('review validation preserves inclusive bounds and rejects malformed submissions', () => {
  const review = { name: 'x'.repeat(100), text: 'x'.repeat(5000), rating: 5 }
  assert(validReview(review))
  assert(validReview({ ...review, rating: 1 }))
  for (const entry of [null, {}, { ...review, name: ' ' }, { ...review, text: '' },
    { ...review, name: `${review.name}x` }, { ...review, text: `${review.text}x` },
    { ...review, rating: 0 }, { ...review, rating: 6 }, { ...review, rating: 1.5 }, { ...review, extra: true }]) assert(!validReview(entry))
})
test('invalid saved data and access/write failures never report persistence success', () => {
  const review = { name: 'Name', rating: 3, text: 'Text' }
  for (const raw of ['{', '{}', JSON.stringify({ version: 1, source: 'dummyjson', productId: 'A', reviews: [] })]) {
    const storage = createReviewStorage(() => ({ getItem: () => raw, setItem: () => assert.fail('Must not overwrite') }))
    assert.equal(storage.read('local', 'A').status, 'invalid-data')
    assert.equal(storage.append('local', 'A', review).status, 'invalid-data')
  }
  const denied = createReviewStorage(() => { throw new Error('Denied') })
  assert.equal(denied.read('local', 'A').status, 'unavailable')
  assert.equal(denied.append('local', 'A', review).status, 'unavailable')
  const quota = createReviewStorage(() => ({ getItem: () => null, setItem: () => { throw new Error('Quota') } }))
  assert.equal(quota.append('local', 'A', review).status, 'unavailable')
})
test('review read and append caps never overwrite rejected data', () => {
  const review = { name: 'Name', rating: 5, text: 'Text' }
  for (const count of [199, 200, 201]) {
    let raw = JSON.stringify({ version: 1, source: 'local', productId: 'A', reviews: Array.from({ length: count }, () => review) })
    const original = raw
    const storage = createReviewStorage(() => ({ getItem: () => raw, setItem: (_key, value) => { raw = value } }))
    assert.equal(storage.read('local', 'A').status, count > 200 ? 'invalid-data' : 'success')
    assert.equal(storage.append('local', 'A', review).status, count < 200 ? 'success' : count === 200 ? 'full' : 'invalid-data')
    if (count < 200) assert.equal(storage.read('local', 'A').reviews.length, 200)
    else assert.equal(raw, original)
  }
})
