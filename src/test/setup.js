import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom has none of these.
window.matchMedia = (media) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} })
window.scrollTo = () => {}
Element.prototype.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}

beforeEach(() => {
  localStorage.clear()
  // Failed requests are part of the tests and are logged by the app.
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    if (/not wrapped in act|Warning:/.test(String(args[0]))) throw new Error(args.join(' '))
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
