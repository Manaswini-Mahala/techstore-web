import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, expect, vi } from 'vitest'

const forbiddenFetch = vi.fn<typeof fetch>(() => {
  throw new Error('Network requests are forbidden in isolated unit tests.')
})
vi.stubGlobal('fetch', forbiddenFetch)

beforeEach(() => {
  forbiddenFetch.mockClear()
  vi.stubGlobal('fetch', forbiddenFetch)
  vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {
    throw new Error('XMLHttpRequest is forbidden in foundation unit tests.')
  })
})

afterEach(() => {
  cleanup()
  expect(forbiddenFetch, 'Inject service fixtures; do not attempt real network requests.').not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})
