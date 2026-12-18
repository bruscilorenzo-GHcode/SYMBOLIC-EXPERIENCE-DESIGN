import { describe, expect, it } from 'vitest'
import {
  TOUCH_REGIONS,
  applyTouchDisruptions,
  touchDecaySeconds,
  touchIntensity,
  touchRegionAt,
  touchRegionById,
  touchResidual,
  type CreatureParameters,
} from '../src/index'

const base: CreatureParameters = {
  metabolism: 0.5,
  membrane: 0.5,
  pulse: 0.5,
  tissue: 0.4,
  irritability: 0.3,
  regeneration: 0.6,
  symbiosis: 0.4,
  growth: 0.5,
}

describe('touch interference — areas of the creature', () => {
  it('maps the normalised radius to core, boundary, outgrowths and field', () => {
    expect(touchRegionAt(0)).toBe('core')
    expect(touchRegionAt(0.3)).toBe('core')
    expect(touchRegionAt(0.5)).toBe('membrane')
    expect(touchRegionAt(0.9)).toBe('outgrowth')
    expect(touchRegionAt(1.4)).toBe('field')
    expect(touchRegionAt(2.2)).toBeNull()
    expect(touchRegionAt(Number.NaN)).toBeNull()
    expect(touchRegionAt(-1)).toBeNull()
  })

  it('lists four regions with their own parameter weights', () => {
    expect(TOUCH_REGIONS.map((region) => region.id)).toEqual(['core', 'membrane', 'outgrowth', 'field'])
    expect(touchRegionById('core').weights.pulse).toBeGreaterThan(0)
    expect(touchRegionById('membrane').weights.membrane).toBeGreaterThan(0.4)
    expect(touchRegionById('outgrowth').weights.growth).toBeGreaterThan(0.3)
    expect(touchRegionById('field').weights.symbiosis).toBeGreaterThan(0.2)
  })

  it('alters the corresponding parameters for each area', () => {
    const core = applyTouchDisruptions(base, [{ region: 'core', intensity: 1 }])
    expect(core.pulse).toBeGreaterThan(base.pulse)
    expect(core.metabolism).toBeGreaterThan(base.metabolism)
    expect(core.irritability).toBeGreaterThan(base.irritability)
    expect(core.growth).toBe(base.growth)

    const membrane = applyTouchDisruptions(base, [{ region: 'membrane', intensity: 1 }])
    expect(membrane.membrane).toBeGreaterThan(base.membrane)
    expect(membrane.irritability).toBeGreaterThan(base.irritability)
    expect(membrane.regeneration).toBeLessThan(base.regeneration)
    expect(membrane.pulse).toBe(base.pulse)

    const outgrowth = applyTouchDisruptions(base, [{ region: 'outgrowth', intensity: 1 }])
    expect(outgrowth.growth).toBeGreaterThan(base.growth)
    expect(outgrowth.tissue).toBeGreaterThan(base.tissue)
    expect(outgrowth.symbiosis).toBeGreaterThan(base.symbiosis)
    expect(outgrowth.pulse).toBe(base.pulse)

    const field = applyTouchDisruptions(base, [{ region: 'field', intensity: 1 }])
    expect(field.symbiosis).toBeGreaterThan(base.symbiosis)
    expect(field.membrane).toBeGreaterThan(base.membrane)
  })

  it('is identity at zero intensity, clamps to 0..1 and layers multiple touches', () => {
    expect(applyTouchDisruptions(base, [])).toEqual(base)
    expect(applyTouchDisruptions(base, [{ region: 'core', intensity: 0 }])).toEqual(base)
    const one = applyTouchDisruptions(base, [{ region: 'core', intensity: 0.5 }])
    const two = applyTouchDisruptions(base, [
      { region: 'core', intensity: 0.5 },
      { region: 'core', intensity: 0.5 },
    ])
    expect(two.pulse).toBeGreaterThanOrEqual(one.pulse)
    const saturated = applyTouchDisruptions(
      { ...base, pulse: 0.99, irritability: 0.97 },
      [{ region: 'core', intensity: 1 }],
    )
    expect(saturated.pulse).toBeLessThanOrEqual(1)
    expect(saturated.irritability).toBeLessThanOrEqual(1)
    expect(saturated.pulse).toBeGreaterThanOrEqual(0)
  })
})

describe('touch interference — duration coherence', () => {
  it('grows with hold time and persists in proportion to its duration', () => {
    expect(touchIntensity(0)).toBeGreaterThan(0)
    expect(touchIntensity(2)).toBeGreaterThan(touchIntensity(0.5))
    expect(touchIntensity(30)).toBe(1)
    expect(touchDecaySeconds(3)).toBeGreaterThan(touchDecaySeconds(1))
    expect(touchDecaySeconds(1)).toBeGreaterThan(0.9)
    const shortPeak = touchIntensity(1)
    const longPeak = touchIntensity(5)
    expect(longPeak).toBeGreaterThan(shortPeak)
    // the same instant after release: the longer interference is still stronger
    expect(touchResidual(5, 2)).toBeGreaterThan(touchResidual(1, 2))
    // after the decay window proportional to hold time, it is gone
    expect(touchResidual(3, touchDecaySeconds(3))).toBe(0)
    expect(touchResidual(3, 0)).toBeCloseTo(touchIntensity(3), 5)
  })
})
