import { describe, expect, it } from 'vitest'
import {
  CREATURE_ORGANISMS,
  CROSS_ONTOLOGY,
  creatureMapping,
  microtonalTuning,
  organismById,
  type CreatureParameters,
} from '../src/index'

const base: CreatureParameters = { ...CREATURE_ORGANISMS[0]!.parameters }

describe('creature cross-ontology', () => {
  it('is deterministic for the same parameters', () => {
    expect(creatureMapping(base)).toEqual(creatureMapping({ ...base }))
  })

  it('keeps every spatial and sound value in range', () => {
    for (const organism of CREATURE_ORGANISMS) {
      const mapping = creatureMapping(organism.parameters)
      for (const value of Object.values(mapping.space)) {
        if (typeof value === 'number') {
          expect(value).toBeGreaterThanOrEqual(0)
          expect(value).toBeLessThanOrEqual(12)
        }
      }
      expect(mapping.sound.baseHz).toBeGreaterThanOrEqual(26)
      expect(mapping.sound.baseHz).toBeLessThanOrEqual(80)
      expect(mapping.sound.voiceCount).toBeGreaterThanOrEqual(3)
      expect(mapping.sound.voiceCount).toBeLessThanOrEqual(8)
      expect(mapping.sound.tempoBpm).toBeGreaterThanOrEqual(118)
      expect(mapping.sound.tempoBpm).toBeLessThanOrEqual(126)
      expect(mapping.sound.drumIntensity).toBeLessThanOrEqual(0.85)
      expect(mapping.sound.breathSeconds).toBeGreaterThanOrEqual(4)
      expect(mapping.sound.breathSeconds).toBeLessThanOrEqual(11)
    }
  })

  it('maps irritability to glitch and pulse to tempo', () => {
    const still = creatureMapping({ ...base, irritability: 0, pulse: 0 })
    const frantic = creatureMapping({ ...base, irritability: 1, pulse: 1 })
    expect(frantic.space.glitch).toBeGreaterThan(still.space.glitch)
    expect(frantic.sound.glitchRate).toBeGreaterThan(still.sound.glitchRate)
    expect(frantic.sound.tempoBpm).toBeGreaterThan(still.sound.tempoBpm)
    expect(frantic.space.breathSeconds).toBeLessThan(still.space.breathSeconds)
  })

  it('covers every organism parameter in the cross-ontology table', () => {
    expect(CROSS_ONTOLOGY).toHaveLength(8)
    expect(new Set(CROSS_ONTOLOGY.map((row) => row.organism)).size).toBe(8)
  })

  it('resolves archetypes and falls back to the first', () => {
    expect(organismById('coral').name.en).toBe('Coral')
    expect(organismById('nope' as never).id).toBe('embryo')
  })
})

describe('microtonal tuning', () => {
  it('is deterministic and sized by the voice count', () => {
    const a = microtonalTuning(12345, 6)
    const b = microtonalTuning(12345, 6)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(1)
    expect(a.length).toBeLessThanOrEqual(6)
  })

  it('never follows the semitone grid', () => {
    for (let seed = 1; seed < 40; seed++) {
      const tuning = microtonalTuning(seed * 7919, 8)
      const harmonic = tuning.filter((cents) => cents !== 0 && cents % 100 === 0)
      expect(harmonic).toHaveLength(0)
      for (const cents of tuning) {
        expect(cents).toBeGreaterThanOrEqual(0)
        expect(cents).toBeLessThan(1200)
      }
    }
  })

  it('uses the voice count from the mapping', () => {
    const mapping = creatureMapping(base)
    expect(mapping.sound.tuningCents.length).toBeLessThanOrEqual(mapping.sound.voiceCount)
    expect(mapping.sound.tuningCents[0]).toBe(0)
  })
})
