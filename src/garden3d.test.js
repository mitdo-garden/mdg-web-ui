import { describe, expect, it } from 'vitest'
import { wrapName } from './garden3d.js'

const widthOf = (text) => Array.from(text).length

describe('the whole name on a garden label', () => {
  it('wraps between words and keeps every word', () => {
    const lines = wrapName('Horizontal pod autoscaler on custom metrics', 16, widthOf)
    expect(lines.join(' ')).toBe('Horizontal pod autoscaler on custom metrics')
    expect(lines.every((l) => widthOf(l) <= 16)).toBe(true)
  })

  it('breaks a word that is too long alone', () => {
    const lines = wrapName('a pneumonoultramicroscopic b', 10, widthOf)
    expect(lines.join('').replaceAll(' ', '')).toBe('apneumonoultramicroscopicb')
    expect(lines.every((l) => widthOf(l) <= 10)).toBe(true)
  })
})
