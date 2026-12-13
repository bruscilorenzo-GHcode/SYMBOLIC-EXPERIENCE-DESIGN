import { describe, expect, it } from 'vitest'
import { HIGH_VS_LOW_DB, HIGH_VS_MID_DB, MIX_BALANCE, spectralGainWeight } from '../src/creature/mixBalance'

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
