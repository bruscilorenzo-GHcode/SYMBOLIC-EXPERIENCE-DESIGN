export type OrganismId = 'embryo' | 'mycelium' | 'coral' | 'jellyfish' | 'physarum' | 'flock' | 'river' | 'lichen' | 'bacterium'

export type LivingFunctionId = 'eating' | 'sleeping' | 'reproduction' | 'social'

export type CreatureParameterId =
  | 'metabolism'
  | 'membrane'
  | 'pulse'
  | 'tissue'
  | 'irritability'
  | 'regeneration'
  | 'symbiosis'
  | 'growth'

export type SpaceParameterId =
  | 'stimulation'
  | 'immersion'
  | 'luminosity'
  | 'density'
  | 'aperture'
  | 'breath'
  | 'glitch'
  | 'growth'

export type SoundParameterId =
  | 'baseHz'
  | 'tuning'
  | 'drift'
  | 'voices'
  | 'glitchRate'
  | 'drums'
  | 'tempo'
  | 'breath'

export type CreatureParameters = Record<CreatureParameterId, number>

export interface Bi {
  it: string
  en: string
}

export interface OrganismArchetype {
  id: OrganismId
  name: Bi
  motto: Bi
  /** Its ecological function when the organism becomes a city mobility pattern. */
  cityRole: Bi
  parameters: CreatureParameters
}

export interface CreatureParameterSpec {
  id: CreatureParameterId
  label: Bi
  low: Bi
  high: Bi
  summary: Bi
}

export interface CreatureSpaceMapping {
  /** Media stimulation intensity, 0..1. */
  stimulation: number
  /** Spatial immersion, 0..1. */
  immersion: number
  /** Light energy, 0..1. */
  luminosity: number
  /** Density of bodies / tissue in the space, 0..1. */
  density: number
  /** Permeability of the envelope, 0..1. */
  aperture: number
  /** Spatial breath in seconds, 4..11. */
  breathSeconds: number
  /** Tech-glitch amount, 0..1. */
  glitch: number
  /** Spatial growth rate, 0..1. */
  growthRate: number
}

export interface CreatureSoundMapping {
  /** Fundamental in Hz, 26..80. */
  baseHz: number
  /** Microtonal tuning set in cents above the fundamental. */
  tuningCents: number[]
  /** Continuous detune drift in cents per second, 0..4.5. */
  driftCentsPerSecond: number
  /** Number of sustained voices, 3..8. */
  voiceCount: number
  /** Glitch events per second, 0.4..7.4. */
  glitchRate: number
  /** Minimal drum intensity, 0..0.85. */
  drumIntensity: number
  /** House-oriented tempo, 118..126 BPM. */
  tempoBpm: number
  /** Breath period in seconds, 4..11. */
  breathSeconds: number
}

export interface CreatureMapping {
  space: CreatureSpaceMapping
  sound: CreatureSoundMapping
}

/** The cross-ontology: which organism property drives which space and sound parameter. */
export const CROSS_ONTOLOGY: Array<{
  organism: CreatureParameterId
  space: SpaceParameterId
  sound: SoundParameterId
}> = [
  { organism: 'metabolism', space: 'luminosity', sound: 'baseHz' },
  { organism: 'membrane', space: 'aperture', sound: 'tuning' },
  { organism: 'pulse', space: 'breath', sound: 'tempo' },
  { organism: 'tissue', space: 'density', sound: 'voices' },
  { organism: 'irritability', space: 'glitch', sound: 'glitchRate' },
  { organism: 'regeneration', space: 'stimulation', sound: 'drift' },
  { organism: 'symbiosis', space: 'immersion', sound: 'breath' },
  { organism: 'growth', space: 'growth', sound: 'drums' },
]

export const CREATURE_PARAMETERS: CreatureParameterSpec[] = [
  {
    id: 'metabolism',
    label: { it: 'Metabolismo', en: 'Metabolism' },
    low: { it: 'lento', en: 'slow' },
    high: { it: 'acceso', en: 'lit' },
    summary: { it: 'Quanta energia il corpo spende e restituisce come luce.', en: 'How much energy the body spends and returns as light.' },
  },
  {
    id: 'membrane',
    label: { it: 'Membrana', en: 'Membrane' },
    low: { it: 'sigillata', en: 'sealed' },
    high: { it: 'porosa', en: 'porous' },
    summary: { it: 'La permeabilità del confine: cosa entra, cosa esce, cosa risuona.', en: 'The permeability of the boundary: what enters, leaves and resonates.' },
  },
  {
    id: 'pulse',
    label: { it: 'Polso', en: 'Pulse' },
    low: { it: 'lento', en: 'slow' },
    high: { it: 'serrato', en: 'tight' },
    summary: { it: 'Il ritmo interno che il respiro dello spazio segue.', en: 'The internal rhythm the room breath follows.' },
  },
  {
    id: 'tissue',
    label: { it: 'Tessuto', en: 'Tissue' },
    low: { it: 'gel', en: 'gel' },
    high: { it: 'denso', en: 'dense' },
    summary: { it: 'La densità del corpo e delle sue propaggini.', en: 'The density of the body and its outgrowths.' },
  },
  {
    id: 'irritability',
    label: { it: 'Irritabilità', en: 'Irritability' },
    low: { it: 'quiete', en: 'still' },
    high: { it: 'scatto', en: 'flicker' },
    summary: { it: 'La prontezza con cui il tessuto risponde a uno stimolo.', en: 'How quickly the tissue answers a stimulus.' },
  },
  {
    id: 'regeneration',
    label: { it: 'Rigenerazione', en: 'Regeneration' },
    low: { it: 'fragile', en: 'fragile' },
    high: { it: 'instancabile', en: 'tireless' },
    summary: { it: 'La capacità di ricucire la ferita e riprendere la forma.', en: 'The ability to suture the wound and resume the form.' },
  },
  {
    id: 'symbiosis',
    label: { it: 'Simbiosi', en: 'Symbiosis' },
    low: { it: 'solo', en: 'alone' },
    high: { it: 'colonia', en: 'colony' },
    summary: { it: 'Quanto il corpo vive con altri: ospiti, alghe, funghi.', en: 'How much the body lives with others: guests, algae, fungi.' },
  },
  {
    id: 'growth',
    label: { it: 'Crescita', en: 'Growth' },
    low: { it: 'stasi', en: 'stasis' },
    high: { it: 'gemmazione', en: 'budding' },
    summary: { it: 'La spinta a occupare spazio, a gemmare, a moltiplicarsi.', en: 'The push to occupy space, to bud, to multiply.' },
  },
]

export const CREATURE_ORGANISMS: OrganismArchetype[] = [
  {
    id: 'embryo',
    name: { it: 'Embrione', en: 'Embryo' },
    motto: { it: 'Tutto è ancora possibile, e già orientato.', en: 'Everything is still possible, already oriented.' },
    cityRole: { it: 'Crescita dei quartieri: la rete che si estende prima di essere abitata.', en: 'Neighbourhood growth: the network that extends before being inhabited.' },
    parameters: { metabolism: 0.8, membrane: 0.75, pulse: 0.9, tissue: 0.3, irritability: 0.35, regeneration: 0.8, symbiosis: 0.4, growth: 0.9 },
  },
  {
    id: 'mycelium',
    name: { it: 'Micelio', en: 'Mycelium' },
    motto: { it: 'Non ho un centro: sono la rete che ti tiene.', en: 'I have no centre: I am the network that holds you.' },
    cityRole: { it: 'Rete intermodale: nodi minori collegati, nessuna strozzatura.', en: 'Intermodal network: connected minor nodes, no bottleneck.' },
    parameters: { metabolism: 0.45, membrane: 0.9, pulse: 0.25, tissue: 0.5, irritability: 0.45, regeneration: 0.7, symbiosis: 0.95, growth: 0.6 },
  },
  {
    id: 'coral',
    name: { it: 'Corallo', en: 'Coral' },
    motto: { it: 'Costruisco la mia casa con il tempo e con gli altri.', en: 'I build my house with time and with others.' },
    cityRole: { it: 'Stazioni condivise: strutture lente che tengono insieme molti flussi.', en: 'Shared stations: slow structures holding many flows together.' },
    parameters: { metabolism: 0.35, membrane: 0.5, pulse: 0.5, tissue: 0.9, irritability: 0.25, regeneration: 0.85, symbiosis: 0.8, growth: 0.35 },
  },
  {
    id: 'jellyfish',
    name: { it: 'Medusa', en: 'Jellyfish' },
    motto: { it: 'Sono un ritmo con un corpo appena accennato.', en: 'I am a rhythm with a barely sketched body.' },
    cityRole: { it: 'Onda di punta: il traffico che si allarga e si stringe con il respiro della città.', en: 'Peak wave: traffic that widens and tightens with the city breath.' },
    parameters: { metabolism: 0.55, membrane: 0.95, pulse: 0.85, tissue: 0.2, irritability: 0.2, regeneration: 0.6, symbiosis: 0.3, growth: 0.4 },
  },
  {
    id: 'physarum',
    name: { it: 'Fungo mucillaginoso', en: 'Slime mould' },
    motto: { it: 'Trovo la strada senza occhi, ricordo senza cervello.', en: 'I find the way without eyes, remember without a brain.' },
    cityRole: { it: 'Percorsi adattivi: la mappa dei desideri che diventa pista ciclabile.', en: 'Adaptive paths: the map of desires becoming a cycle lane.' },
    parameters: { metabolism: 0.7, membrane: 0.65, pulse: 0.4, tissue: 0.35, irritability: 0.9, regeneration: 0.95, symbiosis: 0.5, growth: 0.75 },
  },
  {
    id: 'flock',
    name: { it: 'Stormo', en: 'Murmuration' },
    motto: { it: 'Non conto i miei vicini: mi muovo con loro.', en: 'I do not count my neighbours: I move with them.' },
    cityRole: { it: 'Transito condiviso: molti corpi, una sola direzione, cambi di forma immediati.', en: 'Shared transit: many bodies, one direction, immediate shape changes.' },
    parameters: { metabolism: 0.65, membrane: 0.85, pulse: 0.75, tissue: 0.15, irritability: 0.6, regeneration: 0.7, symbiosis: 0.9, growth: 0.55 },
  },
  {
    id: 'river',
    name: { it: 'Fiume', en: 'River' },
    motto: { it: 'Non scavo: trovo la pendenza e la seguo.', en: 'I do not dig: I find the slope and follow it.' },
    cityRole: { it: 'Flusso urbano: capacità di smaltire la punta senza fermare il corpo.', en: 'Urban flow: capacity to drain the peak without stopping the body.' },
    parameters: { metabolism: 0.6, membrane: 0.95, pulse: 0.55, tissue: 0.1, irritability: 0.15, regeneration: 0.9, symbiosis: 0.6, growth: 0.3 },
  },
  {
    id: 'lichen',
    name: { it: 'Lichene', en: 'Lichen' },
    motto: { it: 'Sono due esseri che hanno imparato a essere uno.', en: 'I am two beings who learned to be one.' },
    cityRole: { it: 'Zone lente e condivise: pedoni e micromobilità in simbiosi.', en: 'Slow shared zones: pedestrians and micro-mobility in symbiosis.' },
    parameters: { metabolism: 0.2, membrane: 0.55, pulse: 0.2, tissue: 0.75, irritability: 0.1, regeneration: 0.6, symbiosis: 0.95, growth: 0.15 },
  },
  {
    id: 'bacterium',
    name: { it: 'Batterio', en: 'Bacterium' },
    motto: { it: 'Mi divido per essere più utile, non più grande.', en: 'I divide to be more useful, not bigger.' },
    cityRole: { it: 'Micromobilità on-demand: replicazione rapida nei nodi, ritiro quando basta.', en: 'On-demand micro-mobility: rapid replication at nodes, withdrawal when enough.' },
    parameters: { metabolism: 0.9, membrane: 0.7, pulse: 0.8, tissue: 0.2, irritability: 0.55, regeneration: 0.95, symbiosis: 0.35, growth: 0.95 },
  },
]

export function organismById(id: OrganismId): OrganismArchetype {
  return CREATURE_ORGANISMS.find((organism) => organism.id === id) ?? CREATURE_ORGANISMS[0]!
}

export const DEFAULT_CREATURE: CreatureParameters = { ...CREATURE_ORGANISMS[0]!.parameters }

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.min(1, Math.max(0, value))
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seedFrom(parameters: CreatureParameters): number {
  const order: CreatureParameterId[] = ['metabolism', 'membrane', 'pulse', 'tissue', 'irritability', 'regeneration', 'symbiosis', 'growth']
  let seed = 0x811c9dc5
  for (const id of order) {
    const value = Math.round(clamp01(parameters[id]) * 1000)
    seed ^= value
    seed = Math.imul(seed, 0x01000193)
  }
  return seed >>> 0
}

const MICRO_STEPS = [43, 61, 71, 83, 97]

/**
 * A microtonal tuning set with no harmonic mandate: cumulative irregular steps
 * in cents, never multiples of the semitone grid. Same seed → same tuning.
 */
export function microtonalTuning(seed: number, count: number): number[] {
  const rng = mulberry32(seed)
  const total = Math.max(1, Math.min(12, Math.round(count)))
  let cents = 0
  const values: number[] = [0]
  for (let index = 1; index < total; index++) {
    cents += MICRO_STEPS[Math.floor(rng() * MICRO_STEPS.length)]!
    let value = cents % 1200
    // Never land on the semitone grid, even when a cumulative sum does.
    if (value !== 0 && value % 100 === 0) value += 7
    value %= 1200
    values.push(Number(value.toFixed(1)))
  }
  return [...new Set(values)].sort((a, b) => a - b)
}

export function creatureMapping(parameters: CreatureParameters): CreatureMapping {
  const p = (id: CreatureParameterId): number => clamp01(parameters[id])
  const metabolism = p('metabolism')
  const membrane = p('membrane')
  const pulse = p('pulse')
  const tissue = p('tissue')
  const irritability = p('irritability')
  const regeneration = p('regeneration')
  const symbiosis = p('symbiosis')
  const growth = p('growth')

  const breathSeconds = round(11 - pulse * 7, 2)
  const voiceCount = Math.max(3, Math.min(8, 3 + Math.round((tissue + symbiosis) * 2.6)))
  const seed = seedFrom(parameters)
  const glitch = clamp01(irritability * 0.8 + (1 - regeneration) * 0.2)
  const drumIntensity = Math.min(0.85, clamp01(0.15 + pulse * 0.5 + metabolism * 0.2))

  return {
    space: {
      stimulation: round(clamp01(0.25 + irritability * 0.5 + metabolism * 0.25)),
      immersion: round(clamp01(0.3 + symbiosis * 0.4 + tissue * 0.3)),
      luminosity: round(clamp01(0.2 + metabolism * 0.5 + regeneration * 0.3)),
      density: round(tissue),
      aperture: round(membrane),
      breathSeconds,
      glitch: round(glitch),
      growthRate: round(growth),
    },
    sound: {
      baseHz: round(28 + (1 - metabolism) * 30 + (1 - pulse) * 22, 1),
      tuningCents: microtonalTuning(seed, voiceCount),
      driftCentsPerSecond: round(0.6 + irritability * 3.9, 2),
      voiceCount,
      glitchRate: round(0.4 + glitch * 7, 2),
      drumIntensity: round(drumIntensity),
      tempoBpm: Math.round(118 + pulse * 8),
      breathSeconds,
    },
  }
}

/** Label helper so the UI and the docs speak the same names. */
export function parameterLabel(id: CreatureParameterSpec['id'], lang: 'it' | 'en'): string {
  const spec = CREATURE_PARAMETERS.find((item) => item.id === id)
  if (!spec) return id
  return lang === 'it' ? spec.label.it : spec.label.en
}

/* ------------------------------------------------------------------ */
/* Living functions: eating, sleeping, reproduction, social alliances  */
/* ------------------------------------------------------------------ */

export interface CityMobilityMapping {
  /** People per hour, normalised 0..1. */
  throughput: number
  /** Occupancy / sharing of vehicles, 0..1. */
  sharing: number
  /** Ability to keep moving when a path fails, 0..1. */
  resilience: number
  /** Expected wait at a node in seconds, 0..90. */
  waitSeconds: number
  /** Energy per trip, 0..1 (lower is better). */
  energyPerTrip: number
  /** Share of the city reached within the service, 0..1. */
  coverage: number
}

export interface LivingFunctionSpec {
  id: LivingFunctionId
  label: Bi
  verb: Bi
  summary: Bi
  modulators: Partial<Record<CreatureParameterId, number>>
  cityBias: Partial<Record<keyof CityMobilityMapping, number>>
}

export const LIVING_FUNCTIONS: LivingFunctionSpec[] = [
  {
    id: 'eating',
    label: { it: 'Nutrirsi', en: 'Eating' },
    verb: { it: 'inghiotte e trasforma', en: 'swallows and transforms' },
    summary: {
      it: 'Assorbe energia dall’intorno: metabolismo, tessuto e crescita salgono; il corpo si scalda e accelera.',
      en: 'Absorbs energy from the surroundings: metabolism, tissue and growth rise; the body warms and accelerates.',
    },
    modulators: { metabolism: 0.5, tissue: 0.3, growth: 0.4, membrane: -0.1 },
    cityBias: { throughput: 0.06, energyPerTrip: 0.05 },
  },
  {
    id: 'sleeping',
    label: { it: 'Dormire', en: 'Sleeping' },
    verb: { it: 'si spegne e ripara', en: 'powers down and repairs' },
    summary: {
      it: 'Riduce il polso e l’irritabilità, alza la rigenerazione: la città rallenta, le tracce si ricuciono.',
      en: 'Lowers pulse and irritability, raises regeneration: the city slows down, traces are sutured.',
    },
    modulators: { pulse: -0.5, irritability: -0.45, regeneration: 0.5, metabolism: -0.3, membrane: -0.1 },
    cityBias: { waitSeconds: 10, sharing: -0.04, energyPerTrip: -0.05 },
  },
  {
    id: 'reproduction',
    label: { it: 'Riprodursi', en: 'Reproduction' },
    verb: { it: 'si divide e gemma', en: 'divides and buds' },
    summary: {
      it: 'Crescita e rigenerazione salgono, il tessuto si alleggerisce: il corpo si moltiplica in unità più piccole.',
      en: 'Growth and regeneration rise, tissue lightens: the body multiplies into smaller units.',
    },
    modulators: { growth: 0.6, tissue: -0.2, regeneration: 0.3, symbiosis: 0.2 },
    cityBias: { coverage: 0.08, sharing: 0.03 },
  },
  {
    id: 'social',
    label: { it: 'Alleanze sociali', en: 'Social alliances' },
    verb: { it: 'si lega e negozia', en: 'bonds and negotiates' },
    summary: {
      it: 'La simbiosi sale e l’irritabilità scende: il corpo condivide percorsi, attese e risorse con altri.',
      en: 'Symbiosis rises and irritability falls: the body shares paths, waits and resources with others.',
    },
    modulators: { symbiosis: 0.6, irritability: -0.25, growth: 0.2, membrane: 0.15 },
    cityBias: { sharing: 0.1, resilience: 0.05 },
  },
]

export function livingFunctionById(id: LivingFunctionId): LivingFunctionSpec {
  return LIVING_FUNCTIONS.find((fn) => fn.id === id) ?? LIVING_FUNCTIONS[0]!
}

/**
 * Morphs the organism toward a living function. The intensity is the share of
 * the function expressed right now (0..1), so the same call animates the
 * transition instead of switching it.
 */
export function applyLivingFunction(
  parameters: CreatureParameters,
  id: LivingFunctionId,
  intensity = 1,
): CreatureParameters {
  const spec = livingFunctionById(id)
  const next = { ...parameters }
  const weight = Math.min(1, Math.max(0, intensity)) * 0.35
  for (const key of Object.keys(spec.modulators) as CreatureParameterId[]) {
    next[key] = clamp01(parameters[key] + (spec.modulators[key] ?? 0) * weight)
  }
  return next
}

/** Linear morph between two parameter sets; t = 0 → from, t = 1 → to. */
export function morphParameters(
  from: CreatureParameters,
  to: CreatureParameters,
  t: number,
): CreatureParameters {
  const k = Math.min(1, Math.max(0, t))
  const next = { ...from }
  for (const key of Object.keys(from) as CreatureParameterId[]) {
    next[key] = clamp01(from[key] + (to[key] - from[key]) * k)
  }
  return next
}

/**
 * The city use case: the creature as an optimised ecological function in
 * mobility. Spatial stimulation becomes throughput, immersion becomes sharing,
 * aperture and growth become resilience, glitch becomes wait, and so on.
 */
export function cityMobility(
  mapping: CreatureMapping,
  functionId: LivingFunctionId | null = null,
): CityMobilityMapping {
  const { space, sound } = mapping
  const bias = functionId ? livingFunctionById(functionId).cityBias : {}
  const throughput = clamp01(space.stimulation * 0.45 + sound.drumIntensity * 0.3 + space.growthRate * 0.25 + (bias.throughput ?? 0))
  const sharing = clamp01(space.immersion * 0.5 + space.density * 0.3 + (sound.voiceCount / 10) * 0.2 + (bias.sharing ?? 0))
  const resilience = clamp01(space.aperture * 0.4 + space.growthRate * 0.3 + (1 - space.glitch) * 0.3 + (bias.resilience ?? 0))
  const waitSeconds = Math.round(
    Math.min(90, Math.max(0, (1 - throughput) * 40 + space.glitch * 35 + (bias.waitSeconds ?? 0))),
  )
  const energyPerTrip = clamp01(
    0.2 + space.luminosity * 0.3 + space.glitch * 0.3 + (1 - sharing) * 0.2 + (bias.energyPerTrip ?? 0),
  )
  const coverage = clamp01(space.immersion * 0.4 + space.density * 0.3 + space.growthRate * 0.3 + (bias.coverage ?? 0))
  return {
    throughput: round(throughput),
    sharing: round(sharing),
    resilience: round(resilience),
    waitSeconds,
    energyPerTrip: round(energyPerTrip),
    coverage: round(coverage),
  }
}
