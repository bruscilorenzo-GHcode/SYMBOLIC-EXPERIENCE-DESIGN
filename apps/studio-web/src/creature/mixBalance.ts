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
