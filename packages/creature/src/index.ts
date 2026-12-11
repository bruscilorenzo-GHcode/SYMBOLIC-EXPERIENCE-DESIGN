export type OrganismId = 'embryo' | 'mycelium' | 'coral' | 'jellyfish' | 'physarum'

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
    parameters: { metabolism: 0.8, membrane: 0.75, pulse: 0.9, tissue: 0.3, irritability: 0.35, regeneration: 0.8, symbiosis: 0.4, growth: 0.9 },
  },
  {
    id: 'mycelium',
    name: { it: 'Micelio', en: 'Mycelium' },
    motto: { it: 'Non ho un centro: sono la rete che ti tiene.', en: 'I have no centre: I am the network that holds you.' },
    parameters: { metabolism: 0.45, membrane: 0.9, pulse: 0.25, tissue: 0.5, irritability: 0.45, regeneration: 0.7, symbiosis: 0.95, growth: 0.6 },
  },
  {
    id: 'coral',
    name: { it: 'Corallo', en: 'Coral' },
    motto: { it: 'Costruisco la mia casa con il tempo e con gli altri.', en: 'I build my house with time and with others.' },
    parameters: { metabolism: 0.35, membrane: 0.5, pulse: 0.5, tissue: 0.9, irritability: 0.25, regeneration: 0.85, symbiosis: 0.8, growth: 0.35 },
  },
  {
    id: 'jellyfish',
    name: { it: 'Medusa', en: 'Jellyfish' },
    motto: { it: 'Sono un ritmo con un corpo appena accennato.', en: 'I am a rhythm with a barely sketched body.' },
    parameters: { metabolism: 0.55, membrane: 0.95, pulse: 0.85, tissue: 0.2, irritability: 0.2, regeneration: 0.6, symbiosis: 0.3, growth: 0.4 },
  },
  {
    id: 'physarum',
    name: { it: 'Fungo mucillaginoso', en: 'Slime mould' },
    motto: { it: 'Trovo la strada senza occhi, ricordo senza cervello.', en: 'I find the way without eyes, remember without a brain.' },
    parameters: { metabolism: 0.7, membrane: 0.65, pulse: 0.4, tissue: 0.35, irritability: 0.9, regeneration: 0.95, symbiosis: 0.5, growth: 0.75 },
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
