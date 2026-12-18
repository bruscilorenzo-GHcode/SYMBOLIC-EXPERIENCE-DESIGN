/**
 * Three-band split of the creature mix. Band gains are linear: 0 mutes the
 * band completely, 1 is unity. Defaults keep the requested tilt (highs are
 * 8 dB under lows and 6 dB under mids).
 */
export const MIX_BANDS = {
  lowCrossoverHz: 250,
  highCrossoverHz: 3500,
  defaultGains: { low: 1.26, mid: 1, high: 0.5 },
} as const

export type MixGains = { low: number; mid: number; high: number }

export function gainToDb(gain: number): number {
  return gain <= 0 ? -Infinity : 20 * Math.log10(gain)
}

export const HIGH_VS_LOW_DB = gainToDb(MIX_BANDS.defaultGains.high) - gainToDb(MIX_BANDS.defaultGains.low)
export const HIGH_VS_MID_DB = gainToDb(MIX_BANDS.defaultGains.high) - gainToDb(MIX_BANDS.defaultGains.mid)

export function spectralGainWeight(index: number): number {
  return 1 / (1 + index * 0.35)
}

/** Drawn patch lines are a soloist: +3 dB above the rest of the piece. */
export const PATCH_SOLO_DB = 3
export const PATCH_SOLO_GAIN = 10 ** (PATCH_SOLO_DB / 20)

/** Base drumming sits at least +3 dB above every other timbre. */
export const DRUM_BOOST_DB = 3
export const DRUM_BOOST_GAIN = 10 ** (DRUM_BOOST_DB / 20)


/** Dice roll for the spectral mixer: random gains inside the 0..2 range. */
export const MIX_DICE_MIN = 0.15
export const MIX_DICE_MAX = 1.85

export function rollMixGains(random: () => number = Math.random): MixGains {
  const pick = (): number => {
    const value = MIX_DICE_MIN + random() * (MIX_DICE_MAX - MIX_DICE_MIN)
    return Math.round(Math.max(0, Math.min(2, value)) * 100) / 100
  }
  return { low: pick(), mid: pick(), high: pick() }
}
