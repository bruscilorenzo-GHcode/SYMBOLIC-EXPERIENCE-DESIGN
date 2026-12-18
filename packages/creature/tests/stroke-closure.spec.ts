import { describe, expect, it } from 'vitest'
import { polylineLength, strokeClosure } from '../src/index'

const square = (size = 20, gap = 0): Array<[number, number]> => [
  [20, 20],
  [20 + size / 2, 20],
  [20 + size, 20],
  [20 + size, 20 + size / 2],
  [20 + size, 20 + size],
  [20 + size / 2, 20 + size],
  [20, 20 + size],
  [20, 20 + gap],
]

describe('stroke closure — lines close in habitat and street', () => {
  it('measures polyline length', () => {
    expect(polylineLength([[0, 0], [3, 4], [3, 8]])).toBe(9)
  })

  it('closes a loop that ends near its start', () => {
    const result = strokeClosure(square(20))
    expect(result.closed).toBe(true)
    expect(result.length).toBeGreaterThan(60)
    const withGap = strokeClosure(square(20, 4))
    expect(withGap.closed).toBe(true)
  })

  it('accepts scaled tolerance for large loops and rejects open strokes', () => {
    expect(strokeClosure([[10, 10], [30, 10], [50, 10], [50, 30], [30, 30], [10, 12]]).closed).toBe(true)
    expect(strokeClosure([[10, 10], [20, 12], [30, 16], [45, 20], [60, 25], [80, 30]]).closed).toBe(false)
    expect(strokeClosure([[10, 10], [10, 11]]).closed).toBe(false)
    expect(strokeClosure([]).closed).toBe(false)
  })
})
