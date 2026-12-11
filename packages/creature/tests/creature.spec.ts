import { describe, expect, it } from 'vitest'
import {
  CREATURE_ORGANISMS,
  CROSS_ONTOLOGY,
  LIVING_FUNCTIONS,
  applyLivingFunction,
  cityMobility,
  creatureMapping,
  microtonalTuning,
  morphParameters,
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

describe('living functions', () => {
  it('offers the four human living functions', () => {
    expect(LIVING_FUNCTIONS.map((fn) => fn.id)).toEqual(['eating', 'sleeping', 'reproduction', 'social'])
  })

  it('morphs the organism in the expected direction', () => {
    const eating = applyLivingFunction(base, 'eating', 1)
    expect(eating.metabolism).toBeGreaterThan(base.metabolism)
    expect(eating.growth).toBeGreaterThan(base.growth)

    const sleeping = applyLivingFunction(base, 'sleeping', 1)
    expect(sleeping.pulse).toBeLessThan(base.pulse)
    expect(sleeping.irritability).toBeLessThan(base.irritability)
    expect(sleeping.regeneration).toBeGreaterThan(base.regeneration)

    const reproduction = applyLivingFunction(base, 'reproduction', 1)
    expect(reproduction.growth).toBeGreaterThan(base.growth)
    expect(reproduction.tissue).toBeLessThan(base.tissue)

    const social = applyLivingFunction(base, 'social', 1)
    expect(social.symbiosis).toBeGreaterThan(base.symbiosis)
    expect(social.irritability).toBeLessThan(base.irritability)
  })

  it('scales the morph with intensity and clamps to 0..1', () => {
    const half = applyLivingFunction(base, 'eating', 0.5)
    const full = applyLivingFunction(base, 'eating', 1)
    expect(half.metabolism).toBeGreaterThan(base.metabolism)
    expect(half.metabolism).toBeLessThan(full.metabolism)
    for (const value of Object.values(applyLivingFunction({ ...base, pulse: 1 }, 'eating', 1))) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })

  it('interpolates between two parameter sets', () => {
    const to = applyLivingFunction(base, 'sleeping', 1)
    const mid = morphParameters(base, to, 0.5)
    expect(mid.pulse).toBeCloseTo((base.pulse + to.pulse) / 2, 5)
    expect(morphParameters(base, to, 0)).toEqual(base)
    expect(morphParameters(base, to, 1)).toEqual(to)
  })
})

describe('city mobility use case', () => {
  it('is deterministic and bounded', () => {
    const mapping = creatureMapping(base)
    const a = cityMobility(mapping, 'eating')
    expect(cityMobility(mapping, 'eating')).toEqual(a)
    expect(a.throughput).toBeGreaterThanOrEqual(0)
    expect(a.throughput).toBeLessThanOrEqual(1)
    expect(a.sharing).toBeGreaterThanOrEqual(0)
    expect(a.sharing).toBeLessThanOrEqual(1)
    expect(a.resilience).toBeGreaterThanOrEqual(0)
    expect(a.resilience).toBeLessThanOrEqual(1)
    expect(a.waitSeconds).toBeGreaterThanOrEqual(0)
    expect(a.waitSeconds).toBeLessThanOrEqual(90)
    expect(a.energyPerTrip).toBeGreaterThanOrEqual(0)
    expect(a.energyPerTrip).toBeLessThanOrEqual(1)
    expect(a.coverage).toBeGreaterThanOrEqual(0)
    expect(a.coverage).toBeLessThanOrEqual(1)
  })

  it('lets social alliances improve sharing and sleep increase waiting', () => {
    const mapping = creatureMapping(base)
    const neutral = cityMobility(mapping, null)
    const social = cityMobility(mapping, 'social')
    const sleeping = cityMobility(mapping, 'sleeping')
    expect(social.sharing).toBeGreaterThan(neutral.sharing)
    expect(sleeping.waitSeconds).toBeGreaterThanOrEqual(neutral.waitSeconds)
    expect(sleeping.energyPerTrip).toBeLessThanOrEqual(neutral.energyPerTrip)
  })

  it('gives every organism a city mobility role', () => {
    for (const organism of CREATURE_ORGANISMS) {
      expect(organism.cityRole.it.length).toBeGreaterThan(10)
      expect(organism.cityRole.en.length).toBeGreaterThan(10)
    }
    expect(CREATURE_ORGANISMS.length).toBeGreaterThanOrEqual(9)
  })
})
