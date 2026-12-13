import { describe, expect, it } from 'vitest'
import { HIGH_VS_LOW_DB, HIGH_VS_MID_DB, MIX_BALANCE, PATCH_SOLO_DB, PATCH_SOLO_GAIN, spectralGainWeight } from '../src/creature/mixBalance'

describe('creature mix balance', () => {
  it('keeps highs at least 8 dB under lows and 6 dB under mids', () => {
    expect(HIGH_VS_LOW_DB).toBeLessThanOrEqual(-8)
    expect(HIGH_VS_MID_DB).toBeLessThanOrEqual(-6)
    expect(MIX_BALANCE.highShelfHz).toBeGreaterThan(MIX_BALANCE.lowShelfHz)
  })

  it('makes higher spectral partials progressively quieter', () => {
    expect(spectralGainWeight(0)).toBe(1)
    expect(spectralGainWeight(3)).toBeLessThan(spectralGainWeight(1))
    expect(spectralGainWeight(5)).toBeLessThan(spectralGainWeight(3))
  })
})

describe('patch solo', () => {
  it('sits at least 3 dB above the rest', () => {
    expect(PATCH_SOLO_DB).toBeGreaterThanOrEqual(3)
    expect(PATCH_SOLO_GAIN).toBeCloseTo(1.4125, 3)
  })
})
