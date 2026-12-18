import { describe, expect, it } from 'vitest'
import {
  HIGH_VS_LOW_DB,
  HIGH_VS_MID_DB,
  MIX_BANDS,
  DRUM_BOOST_DB,
  DRUM_BOOST_GAIN,
  gainToDb,
  spectralGainWeight,
  rollMixGains,
  MIX_DICE_MIN,
  MIX_DICE_MAX,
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

describe('spectral mixer dice', () => {
  it('rolls three gains inside the dice range and clamps to 0..2', () => {
    const lowRoll = rollMixGains(() => 0)
    expect(lowRoll).toEqual({ low: MIX_DICE_MIN, mid: MIX_DICE_MIN, high: MIX_DICE_MIN })
    const highRoll = rollMixGains(() => 1)
    expect(highRoll).toEqual({ low: MIX_DICE_MAX, mid: MIX_DICE_MAX, high: MIX_DICE_MAX })
    const values = [0.2, 0.7, 0.4]
    let index = 0
    const mid = rollMixGains(() => values[index++]!)
    expect(mid.low).toBeGreaterThan(MIX_DICE_MIN)
    expect(mid.low).toBeLessThan(MIX_DICE_MAX)
    expect(mid.mid).toBeGreaterThan(mid.low)
    expect(mid.high).toBeLessThan(mid.mid)
  })

  it('clamps out-of-range random sources', () => {
    expect(rollMixGains(() => -1)).toEqual({ low: 0, mid: 0, high: 0 })
    expect(rollMixGains(() => 2)).toEqual({ low: 2, mid: 2, high: 2 })
  })
})
