import { describe, expect, it } from 'vitest'
import {
  CREATURE_ORGANISMS,
  CROSS_ONTOLOGY,
  LIVING_FUNCTIONS,
  applyLivingFunction,
  applyDisruption,
  CONDITION_SEQUENCE,
  applyCondition,
  FUNCTION_TEMPO_RANGES,
  GARDEN_REFERENCES,
  HABITAT_LAYOUTS,
  HABITAT_ORGANS,
  ORGANISM_TEXTURES,
  habitatOrganForm,
  STREET_CONTEXT,
  streetProfile,
  cityMobility,
  habitatCorrelation,
  conditionEdm,
  conditionEnvelope,
  creatureComplexity,
  ORGANISM_SYNTH,
  organismSynth,
  CREATURE_MODULES,
  creatureModules,
  parameterTuning,
  WEATHER_CITIES,
  TRAFFIC_AREAS,
  GEO_AREAS,
  dataSnapshot,
  applyDataInputs,
  microHarmonicTuning,
  generatePercussivePattern,
  creatureMapping,
  creaturePalette,
  edmObjectives,
  evolutionAt,
  evolutionVariation,
  EVOLUTION_STEP_SECONDS,
  evolvedSoundMapping,
  habitatImpact,
  weakestObjective,
  microtonalTuning,
  morphParameters,
  organismById,
  type CreatureParameters,
  type LivingFunctionId,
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
      expect(mapping.sound.baseHz).toBeGreaterThanOrEqual(mapping.sound.pitchMinHz)
      expect(mapping.sound.baseHz).toBeLessThanOrEqual(mapping.sound.pitchMaxHz)
      expect(mapping.sound.voiceCount).toBeGreaterThanOrEqual(3)
      expect(mapping.sound.voiceCount).toBeLessThanOrEqual(8)
      expect(mapping.sound.tempoBpm).toBeGreaterThanOrEqual(118)
      expect(mapping.sound.tempoBpm).toBeLessThanOrEqual(140)
      expect(mapping.sound.drumIntensity).toBeLessThanOrEqual(0.85)
      expect(mapping.sound.droneStability).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.droneStability).toBeLessThanOrEqual(1)
      expect(mapping.sound.accentRate).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.accentRate).toBeLessThanOrEqual(1)
      expect(mapping.sound.clusterRate).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.clusterSize).toBeGreaterThanOrEqual(2)
      expect(mapping.sound.clusterSize).toBeLessThanOrEqual(8)
      expect(mapping.sound.stab).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.stab).toBeLessThanOrEqual(1)
      expect(mapping.sound.drumRegularity).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.drumRegularity).toBeLessThanOrEqual(1)
      expect(mapping.sound.drumBreak).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.drumBreak).toBeLessThanOrEqual(1)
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

describe('EDM datafication', () => {
  it('increases dance structure with the EDM tendency', () => {
    const low = creatureMapping(base, { edmTendency: 0 })
    const high = creatureMapping(base, { edmTendency: 1 })
    expect(high.sound.tempoBpm).toBeGreaterThanOrEqual(low.sound.tempoBpm)
    expect(high.sound.hatDensity).toBeGreaterThan(low.sound.hatDensity)
    expect(high.sound.offbeatBass).toBeGreaterThan(low.sound.offbeatBass)
    expect(high.sound.clap).toBeGreaterThan(low.sound.clap)
    expect(high.sound.fourOnFloor).toBe(true)
    expect(high.sound.sidechain).toBeGreaterThan(low.sound.sidechain)
  })

  it('keeps objective functions in 0..1 and names the weakest', () => {
    const objectives = edmObjectives(creatureMapping(base, { edmTendency: 0.8 }))
    for (const value of Object.values(objectives)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
    expect(Object.keys(objectives)).toContain(weakestObjective(objectives))
  })

  it('stays microtonal even at full EDM tendency', () => {
    const mapping = creatureMapping(base, { edmTendency: 1 })
    const harmonic = mapping.sound.tuningCents.filter((cents) => cents !== 0 && cents % 100 === 0)
    expect(harmonic).toHaveLength(0)
  })
})

describe('habitat over human functions', () => {
  it('returns four zones and aggregate comfort in range', () => {
    const mapping = creatureMapping(base)
    const impact = habitatImpact(base, mapping)
    expect(Object.keys(impact.zones)).toEqual(['nourishment', 'rest', 'care', 'social'])
    for (const value of Object.values(impact.zones)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
    expect(impact.comfort).toBeGreaterThanOrEqual(0)
    expect(impact.comfort).toBeLessThanOrEqual(1)
  })

  it('moves the matching zone with the living function', () => {
    const sleeping = applyLivingFunction(base, 'sleeping', 1)
    const eating = applyLivingFunction(base, 'eating', 1)
    const restImpact = habitatImpact(sleeping, creatureMapping(sleeping))
    const eatImpact = habitatImpact(eating, creatureMapping(eating))
    expect(restImpact.zones.rest).toBeGreaterThan(eatImpact.zones.rest)
    expect(eatImpact.zones.nourishment).toBeGreaterThan(restImpact.zones.nourishment)
  })
})

describe('metaphorical evolution', () => {
  it('cycles through crisis, equilibrium, overwhelming, disruption', () => {
    expect(CONDITION_SEQUENCE).toEqual(['crisis', 'equilibrium', 'overwhelming', 'disruption'])
    const at0 = evolutionAt(0, 10)
    expect(at0.condition).toBe('crisis')
    expect(at0.index).toBe(0)
    expect(evolutionAt(10, 10).condition).toBe('equilibrium')
    expect(evolutionAt(20, 10).condition).toBe('overwhelming')
    expect(evolutionAt(30, 10).condition).toBe('disruption')
    expect(evolutionAt(40, 10)).toMatchObject({ condition: 'crisis', cycle: 1 })
  })

  it('keeps envelopes and EDM targets in range', () => {
    for (const id of CONDITION_SEQUENCE) {
      for (let i = 0; i <= 20; i++) {
        expect(conditionEnvelope(id, i / 20)).toBeGreaterThanOrEqual(0)
        expect(conditionEnvelope(id, i / 20)).toBeLessThanOrEqual(1)
        expect(conditionEdm(id, i / 20)).toBeGreaterThanOrEqual(0)
        expect(conditionEdm(id, i / 20)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('moves the organism in the expected direction per condition', () => {
    const crisis = applyCondition(base, 'crisis', 0.5, 1)
    expect(crisis.irritability).toBeGreaterThan(base.irritability)
    expect(crisis.pulse).toBeGreaterThan(base.pulse)

    const equilibrium = applyCondition(base, 'equilibrium', 0.5, 1)
    expect(equilibrium.regeneration).toBeGreaterThan(base.regeneration)
    expect(equilibrium.irritability).toBeLessThan(base.irritability)

    const overwhelming = applyCondition(base, 'overwhelming', 1, 1)
    expect(overwhelming.growth).toBeGreaterThan(base.growth)
    expect(overwhelming.tissue).toBeGreaterThan(base.tissue)

    const disruption = applyCondition(base, 'disruption', 0.8, 1)
    expect(disruption.membrane).toBeGreaterThan(base.membrane)
    expect(disruption.irritability).toBeGreaterThan(base.irritability)
  })

  it('scales with intensity and stays bounded', () => {
    const low = { ...base, growth: 0.2, tissue: 0.2 }
    const half = applyCondition(low, 'overwhelming', 1, 0.5)
    const full = applyCondition(low, 'overwhelming', 1, 1)
    expect(half.growth).toBeLessThan(full.growth)
    for (const value of Object.values(applyCondition({ ...base, growth: 0.98 }, 'overwhelming', 1, 1))) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})

describe('living functions drive the music', () => {
  it('locks the tempo to each function range', () => {
    for (const id of Object.keys(FUNCTION_TEMPO_RANGES) as LivingFunctionId[]) {
      const [min, max] = FUNCTION_TEMPO_RANGES[id]
      const mapping = creatureMapping(base, { functionId: id })
      expect(mapping.sound.tempoBpm).toBeGreaterThanOrEqual(min)
      expect(mapping.sound.tempoBpm).toBeLessThanOrEqual(max)
    }
    expect(FUNCTION_TEMPO_RANGES.sleeping).toEqual([40, 60])
    expect(FUNCTION_TEMPO_RANGES.eating).toEqual([70, 80])
    expect(FUNCTION_TEMPO_RANGES.reproduction).toEqual([90, 110])
    expect(FUNCTION_TEMPO_RANGES.social).toEqual([110, 130])
  })

  it('sleeping is still and drone-led, social is four-on-the-floor', () => {
    const sleeping = creatureMapping(base, { functionId: 'sleeping' })
    const social = creatureMapping(base, { functionId: 'social' })
    expect(sleeping.sound.fourOnFloor).toBe(false)
    expect(sleeping.sound.droneStability).toBeGreaterThan(0.8)
    expect(sleeping.sound.hatDensity).toBeLessThan(0.25)
    expect(sleeping.sound.clap).toBeLessThan(0.1)
    expect(social.sound.fourOnFloor).toBe(true)
    expect(social.sound.clap).toBeGreaterThan(0.5)
    expect(social.sound.droneStability).toBeLessThan(0.5)
  })

  it('eating and reproduction sit between the two extremes', () => {
    const eating = creatureMapping(base, { functionId: 'eating' })
    const repro = creatureMapping(base, { functionId: 'reproduction' })
    expect(eating.sound.hatDensity).toBeLessThan(repro.sound.hatDensity)
    expect(eating.sound.energy).toBeLessThan(repro.sound.energy)
    expect(repro.sound.accentRate).toBeGreaterThan(eating.sound.accentRate)
  })

  it('accent rates stay bounded and tuning stays microtonal', () => {
    for (const id of ['sleeping', 'eating', 'reproduction', 'social'] as LivingFunctionId[]) {
      const mapping = creatureMapping(base, { functionId: id })
      expect(mapping.sound.accentRate).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.accentRate).toBeLessThanOrEqual(1)
      expect(mapping.sound.clusterRate).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.clusterSize).toBeGreaterThanOrEqual(2)
      expect(mapping.sound.clusterSize).toBeLessThanOrEqual(8)
      expect(mapping.sound.stab).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.stab).toBeLessThanOrEqual(1)
      expect(mapping.sound.drumRegularity).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.drumRegularity).toBeLessThanOrEqual(1)
      expect(mapping.sound.drumBreak).toBeGreaterThanOrEqual(0)
      expect(mapping.sound.drumBreak).toBeLessThanOrEqual(1)
      const harmonic = mapping.sound.tuningCents.filter((cents) => cents !== 0 && cents % 100 === 0)
      expect(harmonic).toHaveLength(0)
    }
  })
})

describe('habitat correlation', () => {
  it('scores every Le Corbusier layout and Clément garden in 0..1', () => {
    const mapping = creatureMapping(base)
    const impact = habitatImpact(base, mapping)
    const correlation = habitatCorrelation(base, mapping, impact)
    for (const value of Object.values(correlation.layouts)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
    for (const value of Object.values(correlation.gardens)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
    expect(correlation.morph).toBeGreaterThanOrEqual(0)
    expect(correlation.morph).toBeLessThanOrEqual(1)
  })

  it('is deterministic and references both authors', () => {
    const mapping = creatureMapping(base)
    const impact = habitatImpact(base, mapping)
    expect(habitatCorrelation(base, mapping, impact)).toEqual(habitatCorrelation(base, mapping, impact))
    expect(HABITAT_LAYOUTS.map((layout) => layout.id)).toEqual(['unite', 'villa', 'roof', 'modulor'])
    expect(GARDEN_REFERENCES.map((garden) => garden.id)).toEqual(['mouvement', 'tiers', 'planetaire'])
    expect(HABITAT_LAYOUTS.every((layout) => layout.author.it.includes('Le Corbusier'))).toBe(true)
    expect(GARDEN_REFERENCES.every((garden) => garden.author.it.includes('Gilles Clément'))).toBe(true)
  })

  it('shifts the correlation with the living function', () => {
    const sleeping = applyLivingFunction(base, 'sleeping', 1)
    const eating = applyLivingFunction(base, 'eating', 1)
    const sleepImpact = habitatImpact(sleeping, creatureMapping(sleeping))
    const eatImpact = habitatImpact(eating, creatureMapping(eating))
    const a = habitatCorrelation(sleeping, creatureMapping(sleeping), sleepImpact)
    const b = habitatCorrelation(eating, creatureMapping(eating), eatImpact)
    expect(a.layouts.unite).not.toBe(b.layouts.unite)
    expect(a.morph).toBeGreaterThanOrEqual(0)
  })
})

describe('mobility sound profile', () => {
  it('turns clusters and stabs up compared with the habitat', () => {
    const habitat = creatureMapping(base, { functionId: 'social', scenario: 'habitat' })
    const mobility = creatureMapping(base, { functionId: 'social', scenario: 'mobility' })
    expect(mobility.sound.clusterRate).toBeGreaterThan(habitat.sound.clusterRate)
    expect(mobility.sound.clusterSize).toBeGreaterThanOrEqual(habitat.sound.clusterSize)
    expect(mobility.sound.stab).toBeGreaterThan(habitat.sound.stab)
    expect(mobility.sound.droneStability).toBeLessThan(habitat.sound.droneStability)
  })

  it('keeps clusters and stabs bounded in every function', () => {
    for (const id of ['sleeping', 'eating', 'reproduction', 'social'] as LivingFunctionId[]) {
      for (const scenario of ['habitat', 'mobility'] as const) {
        const mapping = creatureMapping(base, { functionId: id, scenario })
        expect(mapping.sound.clusterRate).toBeGreaterThanOrEqual(0)
        expect(mapping.sound.clusterSize).toBeGreaterThanOrEqual(2)
        expect(mapping.sound.clusterSize).toBeLessThanOrEqual(8)
        expect(mapping.sound.stab).toBeGreaterThanOrEqual(0)
        expect(mapping.sound.stab).toBeLessThanOrEqual(1)
      }
    }
  })
})

describe('distinct habitats and MG Road street context', () => {
  it('renders the dimensions as generative organs, not furniture', () => {
    const zones: Array<keyof typeof HABITAT_ORGANS> = ['nourishment', 'rest', 'care', 'social']
    const metaphors = new Set<string>()
    for (const zone of zones) {
      expect(HABITAT_ORGANS[zone].metaphor.en.length).toBeGreaterThan(2)
      expect(['cocoon', 'filter', 'bud', 'colony']).toContain(HABITAT_ORGANS[zone].organ)
      metaphors.add(HABITAT_ORGANS[zone].metaphor.en)
    }
    expect(metaphors.size).toBe(4)
  })

  it('gives every creature its own organic texture and form', () => {
    const textures = new Set(Object.values(ORGANISM_TEXTURES))
    expect(textures.size).toBeGreaterThanOrEqual(8)
    const embryo = habitatOrganForm('rest', 'embryo', base, creatureMapping(base))
    const mycelium = habitatOrganForm('rest', 'mycelium', base, creatureMapping(base))
    expect(embryo.texture).toBe('cellular')
    expect(mycelium.texture).toBe('filamentous')
    expect(embryo.seed).not.toBe(mycelium.seed)
  })

  it('mutates the organ state with the creature parameters', () => {
    const calm = habitatOrganForm('rest', 'embryo', { ...base, metabolism: 0.2, tissue: 0.2, membrane: 0.2, symbiosis: 0.2 }, creatureMapping(base))
    const vivid = habitatOrganForm('rest', 'embryo', { ...base, metabolism: 0.9, tissue: 0.9, membrane: 0.9, symbiosis: 0.9 }, creatureMapping(base))
    expect(vivid.vigor).toBeGreaterThan(calm.vigor)
    expect(vivid.aperture).toBeGreaterThan(calm.aperture)
    expect(vivid.units).toBeGreaterThan(calm.units)
    expect(habitatOrganForm('rest', 'embryo', base, creatureMapping(base))).toEqual(habitatOrganForm('rest', 'embryo', base, creatureMapping(base)))
  })

  it('reads MG Road traffic deterministically and in range', () => {
    const mapping = creatureMapping(base, { functionId: 'social', scenario: 'mobility' })
    const mobility = cityMobility(mapping, 'social')
    const profile = streetProfile(mapping, mobility)
    expect(streetProfile(mapping, mobility)).toEqual(profile)
    expect(STREET_CONTEXT.city.en).toBe('Bengaluru')
    expect(STREET_CONTEXT.road.en).toBe('MG Road')
    expect(profile.vehicles).toBeGreaterThan(0)
    expect(profile.buses + profile.autos + profile.cars + profile.scooters).toBeGreaterThanOrEqual(profile.vehicles - 1)
    expect(profile.speed).toBeGreaterThanOrEqual(0)
    expect(profile.speed).toBeLessThanOrEqual(1.5)
    expect(profile.angleDeg).toBeGreaterThanOrEqual(50)
    expect(profile.angleDeg).toBeLessThanOrEqual(95)
    expect(profile.pedestrians).toBeGreaterThan(0)
  })
})

describe('creature palette and hecticness', () => {
  it('takes habitat colours from the creature', () => {
    const eating = creaturePalette(base, creatureMapping(base, { functionId: 'eating' }), 'eating')
    const sleeping = creaturePalette(base, creatureMapping(base, { functionId: 'sleeping' }), 'sleeping')
    expect(eating.rooms).toHaveLength(4)
    expect(eating.accents).toHaveLength(3)
    expect(eating.hue).not.toBe(sleeping.hue)
    expect(eating.rooms[0]).toContain('hsl(')
    expect(eating.human).toContain('hsl(')
  })

  it('raises hecticness with complexity and keeps it bounded', () => {
    const calm: CreatureParameters = { ...base, tissue: 0.1, irritability: 0.05, metabolism: 0.2 }
    const hectic: CreatureParameters = { ...base, tissue: 0.95, irritability: 0.9, metabolism: 0.95 }
    const calmValue = creatureComplexity(calm, creatureMapping(calm, { functionId: 'sleeping' }))
    const hecticValue = creatureComplexity(hectic, creatureMapping(hectic, { functionId: 'social', scenario: 'mobility' }))
    expect(hecticValue).toBeGreaterThan(calmValue)
    expect(calmValue).toBeGreaterThanOrEqual(0)
    expect(hecticValue).toBeLessThanOrEqual(1)
  })
})

describe('disruptive acts', () => {
  it('perturbs the organism with intensity and decays to identity', () => {
    const hit = applyDisruption(base, 1)
    expect(hit.irritability).toBeGreaterThan(base.irritability)
    expect(hit.pulse).toBeGreaterThan(base.pulse)
    expect(hit.membrane).toBeGreaterThan(base.membrane)
    expect(applyDisruption(base, 0)).toEqual(base)
    const half = applyDisruption(base, 0.5)
    expect(half.irritability).toBeGreaterThan(base.irritability)
    expect(half.irritability).toBeLessThan(hit.irritability)
  })
})

describe('limitless evolution', () => {
  it('creates different fractal and tuning states at every step', () => {
    const mapping = creatureMapping(base, { functionId: 'social' })
    const a = evolutionVariation(mapping, 0, 7)
    const b = evolutionVariation(mapping, 120, 7)
    const c = evolutionVariation(mapping, 240, 7)
    expect([a.fractal.depth, a.fractal.symmetry, a.tuningCents.join()]).not.toEqual([b.fractal.depth, b.fractal.symmetry, b.tuningCents.join()])
    expect(a.tuningCents).not.toEqual(c.tuningCents)
    expect(a.fractal.depth).toBeGreaterThanOrEqual(2)
    expect(a.fractal.depth).toBeLessThanOrEqual(7)
    expect(a.fractal.symmetry).toBeGreaterThanOrEqual(2)
    expect(a.fractal.symmetry).toBeLessThanOrEqual(9)
    expect(a.spectral).toBeGreaterThanOrEqual(0)
    expect(a.spectral).toBeLessThanOrEqual(1)
    for (const cents of a.tuningCents) expect(cents % 100 === 0 && cents !== 0).toBe(false)
  })

  it('keeps the same seed deterministic and evolves the sound', () => {
    const mapping = creatureMapping(base)
    expect(evolutionVariation(mapping, 10, 3)).toEqual(evolutionVariation(mapping, 10, 3))
    const sameStep = evolutionVariation(mapping, 60, 3)
    expect(sameStep.baseHz).toBe(evolutionVariation(mapping, 10, 3).baseHz)
    expect(sameStep.tuningCents).toEqual(evolutionVariation(mapping, 10, 3).tuningCents)
    const variation = evolutionVariation(mapping, 10, 3)
    const evolved = evolvedSoundMapping(mapping, variation)
    expect(evolved.tuningCents).toEqual(variation.tuningCents)
    expect(evolved.voiceCount).toEqual(variation.voiceCount)
    expect(evolved.spectral).toEqual(variation.spectral)
    expect(mapping.sound.spectral).toBeGreaterThanOrEqual(0)
  })
})

describe('per-creature timbre and pitch worlds', () => {
  it('gives every creature a distinct timbre and pitch range', () => {
    const timbres = new Set(Object.values(ORGANISM_SYNTH).map((p) => p.timbre))
    expect(timbres.size).toBeGreaterThanOrEqual(6)
    for (const [id, profile] of Object.entries(ORGANISM_SYNTH)) {
      expect(profile.pitchRange[0]).toBeLessThan(profile.pitchRange[1])
      expect(profile.harmonics.length).toBeGreaterThanOrEqual(6)
      expect(organismSynth(id as keyof typeof ORGANISM_SYNTH)).toBe(profile)
    }
    const embryo = creatureMapping(base, { organismId: 'embryo' })
    const coral = creatureMapping(base, { organismId: 'coral' })
    expect(embryo.sound.timbre).not.toBe(coral.sound.timbre)
    expect(embryo.sound.pitchMaxHz).toBeGreaterThan(coral.sound.pitchMaxHz)
  })

  it('never settles the register: evolution re-seeds baseHz and harmonics', () => {
    const mapping = creatureMapping(base, { organismId: 'bacterium' })
    const a = evolutionVariation(mapping, 0, 4)
    const b = evolutionVariation(mapping, 120, 4)
    const c = evolutionVariation(mapping, 240, 4)
    const hz = new Set([a.baseHz, b.baseHz, c.baseHz])
    expect(hz.size).toBeGreaterThanOrEqual(2)
    expect(a.baseHz).toBeGreaterThanOrEqual(mapping.sound.pitchMinHz)
    expect(a.baseHz).toBeLessThanOrEqual(mapping.sound.pitchMaxHz)
    expect(a.harmonicProfile).not.toEqual(c.harmonicProfile)
  })
})

describe('slow evolution (techno-minimal)', () => {
  it('keeps the pitch world fixed within a step and changes it over minutes', () => {
    const mapping = creatureMapping(base)
    const a = evolutionVariation(mapping, 0, 9)
    const mid = evolutionVariation(mapping, EVOLUTION_STEP_SECONDS / 2, 9)
    const next = evolutionVariation(mapping, EVOLUTION_STEP_SECONDS, 9)
    expect(mid.baseHz).toBe(a.baseHz)
    expect(mid.tuningCents).toEqual(a.tuningCents)
    expect(next.baseHz).not.toBe(a.baseHz)
    expect(EVOLUTION_STEP_SECONDS).toBeGreaterThanOrEqual(120)
  })
})

describe('drumming follows the EDM fader', () => {
  it('is deconstructed at minimum and stable with breaks at maximum', () => {
    const low = creatureMapping(base, { edmTendency: 0 })
    const high = creatureMapping(base, { edmTendency: 1 })
    expect(low.sound.drumRegularity).toBeLessThan(0.2)
    expect(high.sound.drumRegularity).toBeGreaterThan(0.8)
    expect(low.sound.drumBreak).toBe(0)
    expect(high.sound.drumBreak).toBeGreaterThan(0.2)
  })
})

describe('parameters drive intervals and percussion', () => {
  it('tuning grows with the creature and stays microtonal', () => {
    const calm = parameterTuning({ ...base, growth: 0.1, tissue: 0.2, irritability: 0.1, symbiosis: 0.2, membrane: 0.2 }, 6, 5)
    const grown = parameterTuning({ ...base, growth: 0.9, tissue: 0.8, irritability: 0.1, symbiosis: 0.8, membrane: 0.6 }, 6, 5)
    expect(calm).not.toEqual(grown)
    for (const cents of [...calm, ...grown]) {
      expect(cents === 0 || cents % 100 !== 0).toBe(true)
    }
  })

  it('percussive patterns become denser with growth', () => {
    const sparse = generatePercussivePattern({ growth: 0.1, tissue: 0.1, irritability: 0.1, pulse: 0.1, metabolism: 0.1, symbiosis: 0.1 }, 3)
    const dense = generatePercussivePattern({ growth: 0.9, tissue: 0.9, irritability: 0.8, pulse: 0.9, metabolism: 0.9, symbiosis: 0.9 }, 3)
    const count = (pattern: typeof sparse): number => pattern.instruments.filter((value) => value > 0).length
    expect(count(dense)).toBeGreaterThan(count(sparse))
    expect(dense.instruments.some((value) => value === 1)).toBe(true)
  })
})

describe('per-creature habitat modules', () => {
  it('gives every creature its own named modules', () => {
    const names = new Set<string>()
    for (const organism of CREATURE_ORGANISMS) {
      const kit = creatureModules(organism.id)
      expect(kit.modules.length).toBeGreaterThanOrEqual(3)
      names.add(kit.label.en)
    }
    expect(names.size).toBe(CREATURE_ORGANISMS.length)
    expect(CREATURE_MODULES.bacterium.modules[0]!.en).not.toBe(CREATURE_MODULES.coral.modules[0]!.en)
  })
})

describe('distinct musical cycles', () => {
  it('social is micro-harmonic party time, sleeping is stillness', () => {
    const social = creatureMapping(base, { functionId: 'social' })
    const sleeping = creatureMapping(base, { functionId: 'sleeping' })
    expect(social.sound.microHarmonic).toBeGreaterThan(0.8)
    expect(social.sound.symmetry).toBeGreaterThan(sleeping.sound.symmetry)
    expect(social.sound.energy).toBeGreaterThan(sleeping.sound.energy)
    expect(sleeping.sound.droneStability).toBeGreaterThan(0.9)
    expect(sleeping.sound.pulseDepth).toBe(0)
    expect(sleeping.sound.jumpiness).toBe(0)
    for (const cents of social.sound.tuningCents) {
      if (cents === 0) continue
      expect(Math.abs(cents % 100) < 0.5).toBe(false)
    }
  })

  it('reproduction pulses and eating jumps', () => {
    const reproduction = creatureMapping(base, { functionId: 'reproduction' })
    const eating = creatureMapping(base, { functionId: 'eating' })
    expect(reproduction.sound.pulseDepth).toBeGreaterThan(0.8)
    expect(eating.sound.jumpiness).toBeGreaterThan(0.8)
  })
})

describe('data inputs: weather, Florence traffic, geopolitical climate', () => {
  it('builds deterministic bounded snapshots', () => {
    const selection = { weatherCity: 'florence' as const, trafficArea: 'centro' as const, geoArea: 'europe' as const }
    const a = dataSnapshot(selection, 0)
    const b = dataSnapshot(selection, 0)
    expect(a).toEqual(b)
    expect(a.weather.city.id).toBe('florence')
    expect(a.traffic.area.id).toBe('centro')
    expect(a.climate.area.id).toBe('europe')
    expect(a.traffic.intensity).toBeGreaterThanOrEqual(0)
    expect(a.traffic.intensity).toBeLessThanOrEqual(1)
    expect(a.climate.tension).toBeGreaterThanOrEqual(0)
    expect(a.climate.tension).toBeLessThanOrEqual(1)
  })

  it('moves the creature parameters with the data', () => {
    const calm = dataSnapshot({ weatherCity: 'london', trafficArea: 'campo-marte', geoArea: 'europe' }, 0)
    const tense = dataSnapshot({ weatherCity: 'bengaluru', trafficArea: 'centro', geoArea: 'mediterranean' }, 0)
    const low = { ...base, pulse: 0.2, irritability: 0.1 }
    const a = applyDataInputs(low, calm)
    const b = applyDataInputs(low, tense)
    expect(b.pulse).toBeGreaterThan(a.pulse)
    expect(b.irritability).toBeGreaterThan(a.irritability)
    for (const value of Object.values(b)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})
