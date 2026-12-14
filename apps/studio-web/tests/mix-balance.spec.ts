import { describe, expect, it } from 'vitest'
import {
  HIGH_VS_LOW_DB,
  HIGH_VS_MID_DB,
  MIX_BANDS,
  DRUM_BOOST_DB,
  DRUM_BOOST_GAIN,
  gainToDb,
  spectralGainWeight,
} from '../src/creature/mixBalance'

describe('creature mix balance', () => {
  it('keeps highs at least 8 dB under lows and 6 dB under mids', () => {
    expect(HIGH_VS_LOW_DB).toBeLessThanOrEqual(-8)
    expect(HIGH_VS_MID_DB).toBeLessThanOrEqual(-6)
    expect(MIX_BANDS.highCrossoverHz).toBeGreaterThan(MIX_BANDS.lowCrossoverHz)
  })

  it('truly mutes a band at gain 0', () => {
    expect(gainToDb(0)).toBe(-Infinity)
    expect(MIX_BANDS.defaultGains.high).toBeLessThan(MIX_BANDS.defaultGains.low)
  })

  it('makes higher spectral partials progressively quieter', () => {
    expect(spectralGainWeight(0)).toBe(1)
    expect(spectralGainWeight(3)).toBeLessThan(spectralGainWeight(1))
  })
})

describe('drum prominence', () => {
  it('keeps the drumming at least 3 dB above other timbres', () => {
    expect(DRUM_BOOST_DB).toBeGreaterThanOrEqual(3)
    expect(DRUM_BOOST_GAIN).toBeCloseTo(1.4125, 3)
  })
})
