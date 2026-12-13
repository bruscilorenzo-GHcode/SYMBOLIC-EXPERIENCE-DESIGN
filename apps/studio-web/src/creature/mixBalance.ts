/**
 * Static mix balance for the creature world (checked by tests):
 * highs sit at least 8 dB under the lows and 6 dB under the mids.
 */
export const MIX_BALANCE = {
  lowShelfHz: 140,
  lowShelfDb: 2,
  highShelfHz: 3800,
  highShelfDb: -6,
} as const

export const HIGH_VS_LOW_DB = MIX_BALANCE.highShelfDb - MIX_BALANCE.lowShelfDb
export const HIGH_VS_MID_DB = MIX_BALANCE.highShelfDb

export function spectralGainWeight(index: number): number {
  // Higher partials are progressively quieter, reinforcing the tilt.
  return 1 / (1 + index * 0.35)
}

/** Drawn patch lines are a soloist: +3 dB above the rest of the piece. */
export const PATCH_SOLO_DB = 3
export const PATCH_SOLO_GAIN = 10 ** (PATCH_SOLO_DB / 20)
