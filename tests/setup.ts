import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => {
    throw new Error('Network requests are forbidden in foundation unit tests.')
  }))
  vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {
    throw new Error('XMLHttpRequest is forbidden in foundation unit tests.')
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
