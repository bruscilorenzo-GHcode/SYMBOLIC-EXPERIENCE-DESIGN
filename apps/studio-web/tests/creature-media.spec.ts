import { describe, expect, it } from 'vitest'
import { BIM_LIBRARY, bimSpecimenById, cellColorAt, type CellGrid } from '../src/creature/creatureMedia'

function grid(colors: number[]): CellGrid {
  return { size: 2, colors: new Uint8ClampedArray(colors) }
}

describe('creature media — cells populated by an image', () => {
  it('samples a cell grid at normalised coordinates', () => {
    // 2x2 grid: top-left red, top-right green, bottom-left blue, bottom-right white
    const cells = grid([255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255])
    expect(cellColorAt(cells, -0.5, -0.5)).toEqual([255, 0, 0])
    expect(cellColorAt(cells, 0.5, -0.5)).toEqual([0, 255, 0])
    expect(cellColorAt(cells, -0.5, 0.5)).toEqual([0, 0, 255])
    expect(cellColorAt(cells, 0.5, 0.5)).toEqual([255, 255, 255])
  })

  it('clamps out-of-range and invalid grids', () => {
    const cells = grid([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120])
    expect(cellColorAt(cells, -5, -5)).toEqual([10, 20, 30])
    expect(cellColorAt(cells, 5, 5)).toEqual([100, 110, 120])
    expect(cellColorAt({ size: 0, colors: new Uint8ClampedArray() }, 0, 0)).toBeNull()
  })
})

describe('creature media — BIM library', () => {
  it('offers parametric specimens with primitives', () => {
    expect(BIM_LIBRARY.length).toBeGreaterThanOrEqual(4)
    for (const specimen of BIM_LIBRARY) {
      expect(specimen.label.it.length).toBeGreaterThan(0)
      expect(specimen.label.en.length).toBeGreaterThan(0)
      expect(specimen.primitives.length).toBeGreaterThan(0)
    }
    expect(bimSpecimenById('modulor')?.label.en).toBe('Modulor')
    expect(bimSpecimenById(null)).toBeNull()
  })
})
