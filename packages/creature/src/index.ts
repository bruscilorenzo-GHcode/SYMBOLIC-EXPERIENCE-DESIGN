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
  /** Drum intensity, 0..0.85. */
  drumIntensity: number
  /** EDM tempo, 118..140 BPM. */
  tempoBpm: number
  /** Breath period in seconds, 4..11. */
  breathSeconds: number
  /** Four-on-the-floor kick when the EDM tendency is high. */
  fourOnFloor: boolean
  /** Offbeat bass push, 0..1. */
  offbeatBass: number
  /** 8th/16th hat density, 0..1. */
  hatDensity: number
  /** Clap on 2 and 4, 0..1. */
  clap: number
  /** Arrangement energy, 0..1. */
  energy: number
  /** Bar-to-bar variation and fills, 0..1. */
  variation: number
  /** Sidechain pump on the harmonic bus, 0..1. */
  sidechain: number
  /** Stability of the drones: high = long, still, slow-attack voices. */
  droneStability: number
  /** Sudden microtonal accents per second (pitched, not harmonic). */
  accentRate: number
  /** Clusters of short stabs per second (mobility scenario). */
  clusterRate: number
  /** Number of stabs inside a cluster, 2..8. */
  clusterSize: number
  /** Staccato/stabbing character, 0..1. */
  stab: number
  /** 0 = deconstructed glitch drums, 1 = stable minimal-techno drums. */
  drumRegularity: number
  /** Amplitude pulsing depth (reproduction = strong pulse). */
  pulseDepth: number
  /** Probability/strength of sudden aggressive formal jumps (eating). */
  jumpiness: number
  /** Groove symmetry (social alliances = most symmetric, party time). */
  symmetry: number
  /** 1 = micro-harmonic just-intonation microtonal tuning (social). */
  microHarmonic: number
  /** Probability of a minimal-techno pause (a bar without drums). */
  drumBreak: number
  /** Spectral richness of the microtonal field, 0..1. */
  spectral: number
  /** Modular-synth family used by this creature. */
  timbre: SynthTimbre
  pitchMinHz: number
  pitchMaxHz: number
  noiseMix: number
  /** Harmonic amplitudes for the periodic wave (index 0 = fundamental). */
  harmonicProfile: number[]
}

export type SynthTimbre = 'additive' | 'subtractive' | 'wavetable' | 'noise' | 'granular' | 'folded' | 'ring'

export interface OrganismSynthProfile {
  timbre: SynthTimbre
  /** Frequency world of the creature, Hz. */
  pitchRange: [number, number]
  /** Harmonic bias for the periodic wave. */
  harmonics: number[]
  noise: number
  spectral: number
  drift: number
}

/** Each creature lives in its own spectral and pitch world. */
export const ORGANISM_SYNTH: Record<OrganismId, OrganismSynthProfile> = {
  embryo: { timbre: 'additive', pitchRange: [160, 620], harmonics: [0.6, 0.9, 0.5, 0.35, 0.22, 0.15, 0.1, 0.07], noise: 0.05, spectral: 0.55, drift: 1.8 },
  mycelium: { timbre: 'wavetable', pitchRange: [55, 240], harmonics: [0.9, 0.35, 0.55, 0.2, 0.3, 0.12, 0.18, 0.08], noise: 0.18, spectral: 0.6, drift: 1.2 },
  coral: { timbre: 'subtractive', pitchRange: [40, 150], harmonics: [1, 0.5, 0.4, 0.25, 0.2, 0.1, 0.08, 0.05], noise: 0.12, spectral: 0.35, drift: 0.8 },
  jellyfish: { timbre: 'granular', pitchRange: [90, 430], harmonics: [0.7, 0.3, 0.5, 0.22, 0.18, 0.12, 0.08, 0.05], noise: 0.35, spectral: 0.5, drift: 2.2 },
  physarum: { timbre: 'wavetable', pitchRange: [65, 310], harmonics: [0.85, 0.45, 0.3, 0.4, 0.2, 0.18, 0.1, 0.06], noise: 0.15, spectral: 0.7, drift: 1.5 },
  flock: { timbre: 'noise', pitchRange: [280, 1400], harmonics: [0.4, 0.3, 0.2, 0.15, 0.12, 0.08, 0.06, 0.04], noise: 0.6, spectral: 0.65, drift: 2.6 },
  river: { timbre: 'granular', pitchRange: [70, 520], harmonics: [0.8, 0.25, 0.4, 0.3, 0.15, 0.12, 0.08, 0.05], noise: 0.45, spectral: 0.55, drift: 2.0 },
  lichen: { timbre: 'folded', pitchRange: [45, 190], harmonics: [0.95, 0.6, 0.45, 0.3, 0.25, 0.15, 0.1, 0.06], noise: 0.1, spectral: 0.4, drift: 0.6 },
  bacterium: { timbre: 'ring', pitchRange: [210, 1100], harmonics: [0.5, 0.7, 0.3, 0.45, 0.25, 0.2, 0.12, 0.08], noise: 0.08, spectral: 0.75, drift: 2.8 },
}

export function organismSynth(organismId: OrganismId): OrganismSynthProfile {
  return ORGANISM_SYNTH[organismId] ?? ORGANISM_SYNTH.embryo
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

function stimulationProxy(irritability: number, metabolism: number): number {
  return clamp01(0.25 + irritability * 0.5 + metabolism * 0.25)
}

export type SoundScenario = 'habitat' | 'mobility'

/**
 * Microtonal tuning derived from the creature parameters: growth widens the
 * intervals, irritability makes them odd and close, symbiosis adds wider
 * shared intervals, tissue tightens them. Never on the semitone grid.
 */
export function parameterTuning(
  parameters: CreatureParameters,
  count: number,
  seed = 0,
): number[] {
  const rng = mulberry32((seed ^ 0x27d4eb2f) >>> 0)
  const total = Math.max(2, Math.min(12, Math.round(count)))
  const growth = clamp01(parameters.growth)
  const tissue = clamp01(parameters.tissue)
  const irritability = clamp01(parameters.irritability)
  const symbiosis = clamp01(parameters.symbiosis)
  const membrane = clamp01(parameters.membrane)
  const pools: Array<{ step: number; weight: number }> = [
    { step: 43, weight: 0.6 + membrane * 0.6 },
    { step: 57, weight: 0.4 + tissue * 0.8 },
    { step: 71, weight: 0.4 + growth * 1.2 },
    { step: 83, weight: 0.5 + tissue * 0.9 },
    { step: 97, weight: 0.4 + growth * 1.4 },
    { step: 37, weight: 0.3 + irritability * 1.6 },
    { step: 53, weight: 0.3 + irritability * 1.4 },
    { step: 113, weight: 0.2 + symbiosis * 1.2 },
    { step: 149, weight: 0.2 + symbiosis * 1.0 },
  ]
  const totalWeight = pools.reduce((sum, item) => sum + item.weight, 0)
  let cents = 0
  const values: number[] = [0]
  for (let index = 1; index < total; index++) {
    let pick = rng() * totalWeight
    let step = 71
    for (const pool of pools) {
      pick -= pool.weight
      if (pick <= 0) {
        step = pool.step
        break
      }
    }
    cents += step
    let value = cents % 1200
    if (value !== 0 && value % 100 === 0) value += 7
    values.push(Number((value % 1200).toFixed(1)))
  }
  return [...new Set(values)].sort((a, b) => a - b)
}

/** Just-intonation microtonal intervals (in cents): consonant but off the semitone grid. */
const JUST_MICRO_INTERVALS = [203.91, 315.64, 386.31, 498.04, 701.96, 884.36, 1088.27]

export function microHarmonicTuning(parameters: CreatureParameters, count: number, seed = 0): number[] {
  const rng = mulberry32((seed ^ 0x51ed270b) >>> 0)
  const total = Math.max(2, Math.min(8, Math.round(count)))
  // Symbiosis opens toward the fifth; growth adds higher partials; keep exact
  // just intervals so the field feels micro-harmonic (party time).
  const pool = [...JUST_MICRO_INTERVALS]
  const picked: number[] = [0]
  const symbiosis = clamp01(parameters.symbiosis)
  while (picked.length < total && pool.length > 0) {
    const index = Math.floor(rng() * pool.length)
    const cents = pool.splice(index, 1)[0]!
    // slight parameter-weighted detune, still microtonal and consonant
    const detune = (symbiosis - 0.5) * 4 + (rng() - 0.5) * 2
    picked.push(Number((cents + detune).toFixed(2)))
  }
  return picked.sort((a, b) => a - b)
}

export interface PercussionStyle {
  growth: number
  tissue: number
  irritability: number
  pulse: number
  metabolism: number
  symbiosis: number
}

export interface PercussivePattern {
  /** 1 kick, 2 hat, 3 snare, 4 tom, 0 rest. */
  instruments: Uint8Array
  notes: Float32Array
  offset: number
}

/** A percussive 16-step loop whose density and instruments follow the creature. */
export function generatePercussivePattern(style: PercussionStyle, seed: number): PercussivePattern {
  const rng = mulberry32(seed >>> 0)
  const density = clamp01(0.22 + style.growth * 0.34 + style.tissue * 0.18 + style.metabolism * 0.14)
  const instruments = new Uint8Array(16)
  const notes = new Float32Array(16)
  for (let step = 0; step < 16; step++) {
    if (rng() > density) continue
    const roll = rng()
    if (roll < 0.34 + style.pulse * 0.28) instruments[step] = 1
    else if (roll < 0.7 + style.symbiosis * 0.15) instruments[step] = 2
    else if (roll < 0.86 + style.irritability * 0.1) instruments[step] = 3
    else instruments[step] = 4
    notes[step] = rng()
  }
  return { instruments, notes, offset: Math.floor(rng() * 16) }
}

export function creatureMapping(
  parameters: CreatureParameters,
  options: { edmTendency?: number; functionId?: LivingFunctionId | null; scenario?: SoundScenario; organismId?: OrganismId } = {},
): CreatureMapping {
  const edm = clamp01(options.edmTendency ?? 0.55)
  const fn = options.functionId ? livingFunctionById(options.functionId) : null
  const mobility = options.scenario === 'mobility'
  const profile = organismSynth(options.organismId ?? 'embryo')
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
  const drumIntensity = Math.min(0.85, clamp01(0.2 + pulse * 0.45 + metabolism * 0.15 + edm * 0.15))
  const baseFourOnFloor = edm >= 0.35 || pulse >= 0.7
  const baseTempo = 118 + pulse * 10 + edm * 12
  // Living functions dominate the tempo: sleeping 40-60, eating 70-80,
  // reproduction 90-110, social 110-130. The EDM tendency decides the spot
  // inside the range, so the transformation is unmistakable.
  const tempoBpm = fn
    ? Math.round(
        fn.tempoRange[0] +
          (fn.tempoRange[1] - fn.tempoRange[0]) *
            clamp01(0.25 + pulse * 0.4 + edm * 0.3 + (metabolism - 0.5) * 0.1),
      )
    : Math.round(baseTempo)

  // The living function dominates the arrangement (85%), the organism tints it.
  const mix = (base: number, bias: number | undefined): number => clamp01(base * 0.15 + (bias ?? base) * 0.85)
  const fourOnFloor = fn ? (fn.id === 'social' ? true : fn.id === 'sleeping' ? false : baseFourOnFloor && fn.soundBias.fourOnFloor >= 0.5) : baseFourOnFloor
  const offbeatBass = mix(clamp01(0.15 + edm * 0.7 + pulse * 0.15), fn?.soundBias.offbeatBass)
  const hatDensity = mix(clamp01(0.25 + edm * 0.65 + irritability * 0.1), fn?.soundBias.hatDensity)
  const clap = mix(clamp01(edm * 0.85 + growth * 0.1), fn?.soundBias.clap)
  const energy = mix(clamp01(0.25 + edm * 0.5 + stimulationProxy(irritability, metabolism) * 0.25), fn?.soundBias.energy)
  const variation = mix(clamp01(0.2 + growth * 0.4 + edm * 0.35), fn?.soundBias.variation)
  const sidechain = mix(clamp01(edm * 0.8 * (0.3 + symbiosis * 0.7)), fn?.soundBias.sidechain)
  const pulseDepth = fn ? fn.soundBias.pulseDepth : clamp01(sidechain * 0.4 + 0.1)
  const jumpiness = fn ? fn.soundBias.jumpiness : clamp01(0.1 + irritability * 0.2)
  const symmetry = fn ? fn.soundBias.symmetry : 0.5
  const microHarmonic = fn ? fn.soundBias.microHarmonic : clamp01(symbiosis * 0.5)
  const droneStability = mobility
    ? clamp01((fn ? fn.soundBias.droneStability : 0.5) * 0.58)
    : fn
      ? fn.soundBias.droneStability
      : clamp01(0.35 + (1 - pulse) * 0.3 + regeneration * 0.35)
  const accentRate = fn ? fn.soundBias.accentRate : clamp01(0.15 + irritability * 0.4 + growth * 0.2)
  const clusterRate = mobility
    ? round(0.6 + irritability * 2.2 + edm * 0.8)
    : round(0.06 + irritability * 0.28 + edm * 0.05)
  const clusterSize = mobility ? Math.max(3, Math.min(8, 3 + Math.round(growth * 4))) : 2
  const stab = mobility ? round(clamp01(0.55 + irritability * 0.35 + edm * 0.1)) : round(clamp01(0.12 + irritability * 0.22))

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
      baseHz: round(
        profile.pitchRange[0] + (profile.pitchRange[1] - profile.pitchRange[0]) * clamp01(0.3 + pulse * 0.4 + metabolism * 0.2),
        1,
      ),
      tuningCents:
        microHarmonic > 0.7
          ? microHarmonicTuning(parameters, voiceCount, seed)
          : parameterTuning(parameters, voiceCount, seed),
      driftCentsPerSecond: round(0.6 + irritability * 3.9, 2),
      voiceCount,
      glitchRate: round(0.4 + glitch * 7, 2),
      drumIntensity: round(drumIntensity),
      tempoBpm,
      breathSeconds,
      fourOnFloor,
      offbeatBass: round(offbeatBass),
      hatDensity: round(hatDensity),
      clap: round(clap),
      energy: round(energy),
      variation: round(variation),
      sidechain: round(sidechain),
      droneStability: round(droneStability),
      accentRate: round(accentRate),
      clusterRate,
      clusterSize,
      stab,
      drumRegularity: round(clamp01((edm - 0.1) / 0.75)),
      pulseDepth: round(pulseDepth),
      jumpiness: round(jumpiness),
      symmetry: round(symmetry),
      microHarmonic: round(microHarmonic),
      drumBreak: round(clamp01((edm - 0.45) / 0.55) * (0.3 + variation * 0.7)),
      spectral: round(clamp01(profile.spectral * 0.6 + parameters.irritability * 0.2 + edm * 0.2)),
      timbre: profile.timbre,
      pitchMinHz: profile.pitchRange[0],
      pitchMaxHz: profile.pitchRange[1],
      noiseMix: round(clamp01(profile.noise + parameters.irritability * 0.2)),
      harmonicProfile: profile.harmonics,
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

export interface FunctionSoundBias {
  fourOnFloor: number
  offbeatBass: number
  hatDensity: number
  clap: number
  sidechain: number
  energy: number
  variation: number
  droneStability: number
  accentRate: number
  pulseDepth: number
  jumpiness: number
  symmetry: number
  microHarmonic: number
}

export const FUNCTION_TEMPO_RANGES: Record<LivingFunctionId, [number, number]> = {
  sleeping: [40, 60],
  eating: [70, 80],
  reproduction: [90, 110],
  social: [110, 130],
}

export interface LivingFunctionSpec {
  id: LivingFunctionId
  label: Bi
  verb: Bi
  summary: Bi
  modulators: Partial<Record<CreatureParameterId, number>>
  cityBias: Partial<Record<keyof CityMobilityMapping, number>>
  tempoRange: [number, number]
  soundBias: FunctionSoundBias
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
    tempoRange: FUNCTION_TEMPO_RANGES.eating,
    soundBias: { fourOnFloor: 0.27, offbeatBass: 0.5, hatDensity: 0.45, clap: 0.3, sidechain: 0.25, energy: 0.65, variation: 0.6, droneStability: 0.55, accentRate: 0.1, pulseDepth: 0.15, jumpiness: 0.9, symmetry: 0.35, microHarmonic: 0.05 },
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
    tempoRange: FUNCTION_TEMPO_RANGES.sleeping,
    soundBias: { fourOnFloor: 0, offbeatBass: 0.03, hatDensity: 0.04, clap: 0, sidechain: 0.02, energy: 0.18, variation: 0.12, droneStability: 0.98, accentRate: 0.03, pulseDepth: 0, jumpiness: 0, symmetry: 0.25, microHarmonic: 0.2 },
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
    tempoRange: FUNCTION_TEMPO_RANGES.reproduction,
    soundBias: { fourOnFloor: 0.55, offbeatBass: 0.7, hatDensity: 0.75, clap: 0.5, sidechain: 0.9, energy: 0.75, variation: 0.7, droneStability: 0.4, accentRate: 0.12, pulseDepth: 0.9, jumpiness: 0.1, symmetry: 0.6, microHarmonic: 0.25 },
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
    tempoRange: FUNCTION_TEMPO_RANGES.social,
    soundBias: { fourOnFloor: 0.92, offbeatBass: 0.92, hatDensity: 0.95, clap: 0.95, sidechain: 0.7, energy: 0.95, variation: 0.75, droneStability: 0.3, accentRate: 0.4, pulseDepth: 0.22, jumpiness: 0.08, symmetry: 0.95, microHarmonic: 1 },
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

/* ------------------------------------------------------------------ */
/* Datafication: EDM objectives and habitat impact                     */
/* ------------------------------------------------------------------ */

export interface EdmObjectives {
  groove: number
  energy: number
  tension: number
  variation: number
  danceability: number
}

export const EDM_TARGETS: EdmObjectives = {
  groove: 0.8,
  energy: 0.85,
  tension: 0.45,
  variation: 0.8,
  danceability: 0.85,
}

export const EDM_HINTS: Record<keyof EdmObjectives, Bi> = {
  groove: { it: 'Più polso e basso in levare: alza EDM e irritabilità.', en: 'More pulse and offbeat bass: raise EDM and irritability.' },
  energy: { it: 'Più energia: alza metabolismo e EDM, abbassa la membrana.', en: 'More energy: raise metabolism and EDM, lower the membrane.' },
  tension: { it: 'La tensione è bassa: aggiungi glitch con più irritabilità.', en: 'Tension is low: add glitch with more irritability.' },
  variation: { it: 'Più variazione: alza crescita ed EDM per fill e cambi di sezione.', en: 'More variation: raise growth and EDM for fills and section changes.' },
  danceability: { it: 'Più danzabilità: quattro quarti, hat fitti, sidechain.', en: 'More danceability: four-on-the-floor, dense hats, sidechain.' },
}

/** Datafied objective functions: what the current organism sounds like as EDM. */
export function edmObjectives(mapping: CreatureMapping): EdmObjectives {
  const { space, sound } = mapping
  const groove = clamp01(
    (sound.fourOnFloor ? 0.35 : 0.1) + sound.offbeatBass * 0.3 + sound.hatDensity * 0.25 + sound.drumIntensity * 0.1,
  )
  const energy = clamp01(sound.energy * 0.6 + sound.drumIntensity * 0.2 + sound.clap * 0.2)
  const tension = clamp01(space.glitch * 0.6 + (sound.glitchRate / 7.4) * 0.4)
  const variation = clamp01(sound.variation * 0.7 + space.growthRate * 0.3)
  const danceability = clamp01(
    groove * 0.4 + energy * 0.3 + (1 - Math.abs(space.breathSeconds - 6) / 6) * 0.15 + sound.sidechain * 0.15,
  )
  return {
    groove: round(groove),
    energy: round(energy),
    tension: round(tension),
    variation: round(variation),
    danceability: round(danceability),
  }
}

export function weakestObjective(objectives: EdmObjectives): keyof EdmObjectives {
  const entries = Object.entries(objectives) as Array<[keyof EdmObjectives, number]>
  return entries.sort((a, b) => a[1] - b[1])[0]![0]
}

/* ------------------------------------------------------------------ */
/* Habitat: the creature over the layouts of basic human functions     */
/* ------------------------------------------------------------------ */

export type HumanFunctionZone = 'nourishment' | 'rest' | 'care' | 'social'

export interface HumanFunctionZoneSpec {
  id: HumanFunctionZone
  label: Bi
  /** The living function the zone hosts. */
  functionId: LivingFunctionId
  summary: Bi
}

export const HUMAN_FUNCTION_ZONES: HumanFunctionZoneSpec[] = [
  {
    id: 'nourishment',
    label: { it: 'Nutrimento', en: 'Nourishment' },
    functionId: 'eating',
    summary: { it: 'Cucina, dispensa, tavola condivisa.', en: 'Kitchen, pantry, shared table.' },
  },
  {
    id: 'rest',
    label: { it: 'Riposo', en: 'Rest' },
    functionId: 'sleeping',
    summary: { it: 'Sonno, buio, protezione acustica.', en: 'Sleep, darkness, acoustic protection.' },
  },
  {
    id: 'care',
    label: { it: 'Cura e riproduzione', en: 'Care and reproduction' },
    functionId: 'reproduction',
    summary: { it: 'Cura dei piccoli, rigenerazione, intimità.', en: 'Care of the young, regeneration, intimacy.' },
  },
  {
    id: 'social',
    label: { it: 'Alleanza sociale', en: 'Social alliance' },
    functionId: 'social',
    summary: { it: 'Stanza comune, ospiti, negoziazione.', en: 'Common room, guests, negotiation.' },
  },
]

export interface HabitatImpact {
  zones: Record<HumanFunctionZone, number>
  comfort: number
  privacy: number
  sharing: number
  energy: number
}

/** How the creature presses on the four basic functions of a habitat, 0..1. */
export function habitatImpact(parameters: CreatureParameters, mapping: CreatureMapping): HabitatImpact {
  const zones: Record<HumanFunctionZone, number> = {
    nourishment: clamp01(parameters.metabolism * 0.6 + parameters.tissue * 0.2 + parameters.growth * 0.2),
    rest: clamp01((1 - parameters.pulse) * 0.4 + parameters.regeneration * 0.4 + (1 - parameters.irritability) * 0.2),
    care: clamp01(parameters.regeneration * 0.5 + parameters.growth * 0.3 + parameters.symbiosis * 0.2),
    social: clamp01(parameters.symbiosis * 0.7 + parameters.membrane * 0.15 + (1 - parameters.irritability) * 0.15),
  }
  const comfort = round((zones.nourishment + zones.rest + zones.care + zones.social) / 4)
  const privacy = round(clamp01((1 - parameters.membrane) * 0.35 + (1 - parameters.symbiosis) * 0.35 + (1 - parameters.irritability) * 0.3))
  const sharing = round(zones.social)
  const energy = round(clamp01(parameters.metabolism * 0.5 + mapping.space.luminosity * 0.5))
  return {
    zones: {
      nourishment: round(zones.nourishment),
      rest: round(zones.rest),
      care: round(zones.care),
      social: round(zones.social),
    },
    comfort,
    privacy,
    sharing,
    energy,
  }
}

/* ------------------------------------------------------------------ */
/* Evolution: metaphorical conditions over time                        */
/* ------------------------------------------------------------------ */

export type ConditionId = 'crisis' | 'equilibrium' | 'overwhelming' | 'disruption'

export interface ConditionSpec {
  id: ConditionId
  label: Bi
  motto: Bi
  summary: Bi
  /** Parameter bias applied on top of the organism, scaled by the envelope. */
  modulators: Partial<Record<CreatureParameterId, number>>
  /** EDM tendency target for this condition. */
  edm: number
  color: string
}

export const CONDITIONS: ConditionSpec[] = [
  {
    id: 'crisis',
    label: { it: 'Crisi presente', en: 'Present crisis' },
    motto: { it: 'Il corpo si stringe e scatta.', en: 'The body tightens and flickers.' },
    summary: {
      it: 'Irritabilità e polso salgono, la rigenerazione scende: glitch fitti, cassa serrata, tensione alta.',
      en: 'Irritability and pulse rise, regeneration falls: dense glitch, tight kick, high tension.',
    },
    modulators: { irritability: 0.55, pulse: 0.45, regeneration: -0.3, membrane: -0.2 },
    edm: 0.85,
    color: '#f06a4a',
  },
  {
    id: 'equilibrium',
    label: { it: 'Equilibrio', en: 'Equilibrium' },
    motto: { it: 'Il corpo trova il suo centro.', en: 'The body finds its centre.' },
    summary: {
      it: 'Rigenerazione e simbiosi salgono, l’irritabilità scende: respiro lungo, hat radi, spazio che ascolta.',
      en: 'Regeneration and symbiosis rise, irritability falls: long breath, sparse hats, a room that listens.',
    },
    modulators: { regeneration: 0.5, symbiosis: 0.35, irritability: -0.4, pulse: -0.15 },
    edm: 0.45,
    color: '#a9e2d6',
  },
  {
    id: 'overwhelming',
    label: { it: 'Storico travolgente', en: 'Historical overwhelming' },
    motto: { it: 'Il passato arriva tutto insieme.', en: 'The past arrives all at once.' },
    summary: {
      it: 'Crescita, tessuto e simbiosi al massimo: build lunghi, drop larghi, voci e clap che si sommano.',
      en: 'Growth, tissue and symbiosis at maximum: long builds, wide drops, voices and claps piling up.',
    },
    modulators: { growth: 0.6, tissue: 0.5, symbiosis: 0.4, metabolism: 0.35 },
    edm: 0.95,
    color: '#f0b98a',
  },
  {
    id: 'disruption',
    label: { it: 'Disruzione futura', en: 'Future disruption' },
    motto: { it: 'Il corpo anticipa una forma che non esiste.', en: 'The body anticipates a form that does not exist.' },
    summary: {
      it: 'Membrana e irritabilità salgono, la crescita accelera: intonazioni instabili, syncope, glitch a raffica.',
      en: 'Membrane and irritability rise, growth accelerates: unstable tunings, syncopation, burst glitch.',
    },
    modulators: { membrane: 0.6, irritability: 0.45, growth: 0.5, pulse: 0.2 },
    edm: 0.75,
    color: '#a68cff',
  },
]

export const CONDITION_SEQUENCE: ConditionId[] = ['crisis', 'equilibrium', 'overwhelming', 'disruption']

export function conditionById(id: ConditionId): ConditionSpec {
  return CONDITIONS.find((condition) => condition.id === id) ?? CONDITIONS[0]!
}

/** The narrative envelope of a condition across its segment, 0..1. */
export function conditionEnvelope(id: ConditionId, phase: number): number {
  const t = clamp01(phase)
  if (id === 'crisis') return Math.sin(t * Math.PI) ** 1.4
  if (id === 'equilibrium') return 0.55 + Math.sin(t * Math.PI) * 0.25
  if (id === 'overwhelming') return t ** 0.7
  return clamp01((0.45 + 0.55 * t) * (0.55 + 0.45 * ((Math.sin(t * Math.PI * 6) + 1) / 2)))
}

/** Condition-driven EDM tendency, shaped by the phase. */
export function conditionEdm(id: ConditionId, phase: number): number {
  const spec = conditionById(id)
  const t = clamp01(phase)
  const shape = id === 'crisis' ? 1 - Math.abs(t - 0.5) * 0.4 : id === 'equilibrium' ? 0.85 + Math.sin(t * Math.PI) * 0.15 : id === 'overwhelming' ? 0.75 + t * 0.25 : 0.8 + ((Math.sin(t * Math.PI * 6) + 1) / 2) * 0.2
  return clamp01(spec.edm * shape)
}

/**
 * Applies a metaphorical condition to the organism. The envelope makes the
 * change breathe across the segment; intensity scales the whole gesture.
 */
export function applyCondition(
  parameters: CreatureParameters,
  id: ConditionId,
  phase: number,
  intensity = 1,
): CreatureParameters {
  const spec = conditionById(id)
  const envelope = conditionEnvelope(id, phase) * Math.min(1, Math.max(0, intensity))
  const next = { ...parameters }
  const weight = envelope * 0.4
  for (const key of Object.keys(spec.modulators) as CreatureParameterId[]) {
    next[key] = clamp01(parameters[key] + (spec.modulators[key] ?? 0) * weight)
  }
  return next
}

export interface EvolutionState {
  condition: ConditionId
  phase: number
  index: number
  cycle: number
}

/** Deterministic position in the evolution sequence for a given elapsed time. */
export function evolutionAt(elapsedSeconds: number, segmentSeconds: number): EvolutionState {
  const segment = Math.max(4, segmentSeconds)
  const total = segment * CONDITION_SEQUENCE.length
  const safe = Math.max(0, elapsedSeconds)
  const cycle = Math.floor(safe / total)
  const within = safe % total
  const index = Math.floor(within / segment)
  const phase = (within % segment) / segment
  return {
    condition: CONDITION_SEQUENCE[index] ?? 'crisis',
    phase: round(phase, 4),
    index,
    cycle,
  }
}

/* ------------------------------------------------------------------ */
/* Habitat correlation: Le Corbusier layouts × Clément gardens         */
/* ------------------------------------------------------------------ */

export type LayoutId = 'unite' | 'villa' | 'roof' | 'modulor'
export type GardenId = 'mouvement' | 'tiers' | 'planetaire'

export interface HabitatLayoutSpec {
  id: LayoutId
  label: Bi
  author: Bi
  /** Le Corbusier reference used by the drawing. */
  reference: Bi
  /** Modulor-based proportions (unit height 1 = 2.26 m). */
  proportions: { width: number; depth: number; grid: number }
  summary: Bi
}

export const HABITAT_LAYOUTS: HabitatLayoutSpec[] = [
  {
    id: 'unite',
    label: { it: 'Unité d’Habitation', en: 'Unité d’Habitation' },
    author: { it: 'Le Corbusier, 1952', en: 'Le Corbusier, 1952' },
    reference: { it: 'Unità di abitazione: cella duplex, sole, servizi collettivi.', en: 'Housing unit: duplex cell, sun, collective services.' },
    proportions: { width: 3.66, depth: 2.26, grid: 0.76 },
    summary: { it: 'Comfort e privacy della cella incontrano il corpo.', en: 'The comfort and privacy of the cell meet the body.' },
  },
  {
    id: 'villa',
    label: { it: 'Pianta libera / pilotis', en: 'Free plan / pilotis' },
    author: { it: 'Le Corbusier, 1927–29', en: 'Le Corbusier, 1927–29' },
    reference: { it: 'Cinque punti: pilotis, pianta libera, facciata libera, finestra a nastro, tetto-giardino.', en: 'Five points: pilotis, free plan, free façade, ribbon windows, roof garden.' },
    proportions: { width: 4.8, depth: 3.2, grid: 1.13 },
    summary: { it: 'Apertura e membrana: il corpo attraversa lo spazio libero.', en: 'Aperture and membrane: the body crosses the free space.' },
  },
  {
    id: 'roof',
    label: { it: 'Tetto-giardino', en: 'Roof garden' },
    author: { it: 'Le Corbusier, 1923', en: 'Le Corbusier, 1923' },
    reference: { it: 'Il tetto come giardino e stanza all’aperto.', en: 'The roof as garden and outdoor room.' },
    proportions: { width: 5.6, depth: 2.26, grid: 1.13 },
    summary: { it: 'Crescita e luce: l’esterno entra nell’abitare.', en: 'Growth and light: the outside enters the dwelling.' },
  },
  {
    id: 'modulor',
    label: { it: 'Modulor', en: 'Modulor' },
    author: { it: 'Le Corbusier, 1948', en: 'Le Corbusier, 1948' },
    reference: { it: 'Griglia di proporzioni umane: 1,83 m, 2,26 m, sezione aurea.', en: 'Grid of human proportions: 1.83 m, 2.26 m, golden section.' },
    proportions: { width: 2.26, depth: 1.83, grid: 0.38 },
    summary: { it: 'Densità e tessuto: il corpo diventa misura.', en: 'Density and tissue: the body becomes measure.' },
  },
]

export interface GardenReferenceSpec {
  id: GardenId
  label: Bi
  author: Bi
  summary: Bi
}

export const GARDEN_REFERENCES: GardenReferenceSpec[] = [
  {
    id: 'mouvement',
    label: { it: 'Giardino in movimento', en: 'Garden in movement' },
    author: { it: 'Gilles Clément', en: 'Gilles Clément' },
    summary: { it: 'Il giardino non è una forma: è ciò che cresce mentre lo guardi.', en: 'The garden is not a form: it is what grows while you watch.' },
  },
  {
    id: 'tiers',
    label: { it: 'Terzo paesaggio', en: 'Third landscape' },
    author: { it: 'Gilles Clément', en: 'Gilles Clément' },
    summary: { it: 'I margini non coltivati: rifugio della diversità.', en: 'Uncultivated edges: refuge of diversity.' },
  },
  {
    id: 'planetaire',
    label: { it: 'Giardino planetario', en: 'Planetary garden' },
    author: { it: 'Gilles Clément', en: 'Gilles Clément' },
    summary: { it: 'Il pianeta come giardino: ogni specie negozia il suo posto.', en: 'The planet as garden: every species negotiates its place.' },
  },
]

export interface HabitatCorrelation {
  layouts: Record<LayoutId, number>
  gardens: Record<GardenId, number>
  /** How far the creature can morph into the active layout, 0..1. */
  morph: number
}

/**
 * Deterministic correlation between the creature and the architectural
 * layouts / garden references. Higher = the organism presses on that spatial
 * condition more naturally.
 */
export function habitatCorrelation(
  parameters: CreatureParameters,
  mapping: CreatureMapping,
  impact: HabitatImpact,
): HabitatCorrelation {
  const p = parameters
  const sp = mapping.space
  const layouts: Record<LayoutId, number> = {
    unite: round(clamp01(impact.comfort * 0.4 + impact.privacy * 0.3 + impact.energy * 0.3)),
    villa: round(clamp01(sp.aperture * 0.4 + sp.immersion * 0.3 + sp.luminosity * 0.3)),
    roof: round(clamp01(sp.growthRate * 0.4 + sp.luminosity * 0.3 + p.regeneration * 0.3)),
    modulor: round(clamp01(sp.density * 0.35 + p.tissue * 0.35 + (1 - Math.abs(p.pulse - 0.5) * 2) * 0.3)),
  }
  const gardens: Record<GardenId, number> = {
    mouvement: round(clamp01(sp.growthRate * 0.4 + p.irritability * 0.3 + p.regeneration * 0.3)),
    tiers: round(clamp01((1 - p.metabolism) * 0.3 + p.membrane * 0.4 + p.symbiosis * 0.3)),
    planetaire: round(clamp01(p.symbiosis * 0.4 + sp.luminosity * 0.3 + sp.immersion * 0.3)),
  }
  const morph = round(clamp01((layouts.unite + layouts.villa + layouts.roof + layouts.modulor) / 4 * 0.6 + (gardens.mouvement + gardens.tiers + gardens.planetaire) / 3 * 0.4))
  return { layouts, gardens, morph }
}

/* ------------------------------------------------------------------ */
/* Distinct habitat interiors and the MG Road street context           */
/* ------------------------------------------------------------------ */

export type OrganKind = 'cocoon' | 'filter' | 'bud' | 'colony'
export type OrganismTexture =
  | 'cellular'
  | 'filamentous'
  | 'calcified'
  | 'membranous'
  | 'veinous'
  | 'swarm'
  | 'flowing'
  | 'crust'
  | 'capsular'

export interface HabitatOrgan {
  zone: HumanFunctionZone
  /** The metaphor of the human dimension, not its furniture. */
  metaphor: Bi
  /** The generative organ that embodies the metaphor. */
  organ: OrganKind
  idea: Bi
}

/**
 * The four basic human dimensions are not rendered as a kitchen or a bed but as
 * organic organs: an ingestion membrane, a folded resting chamber, a budding
 * regeneration and a connected colony. The idea of kitchen/bed/care/social is
 * mediated by the creature.
 */
export const HABITAT_ORGANS: Record<HumanFunctionZone, HabitatOrgan> = {
  nourishment: {
    zone: 'nourishment',
    metaphor: { it: 'Ingestione', en: 'Ingestion' },
    organ: 'filter',
    idea: {
      it: 'L’idea di cucina come membrana che assorbe, seleziona e trasforma.',
      en: 'The idea of a kitchen as a membrane that absorbs, selects and transforms.',
    },
  },
  rest: {
    zone: 'rest',
    metaphor: { it: 'Riposo profondo', en: 'Deep rest' },
    organ: 'cocoon',
    idea: {
      it: 'L’idea di letto come camera che si chiude e respira.',
      en: 'The idea of a bed as a chamber that closes and breathes.',
    },
  },
  care: {
    zone: 'care',
    metaphor: { it: 'Rigenerazione', en: 'Regeneration' },
    organ: 'bud',
    idea: {
      it: 'L’idea della cura come tessuto che gemma e ricuce.',
      en: 'The idea of care as tissue that buds and sutures.',
    },
  },
  social: {
    zone: 'social',
    metaphor: { it: 'Alleanza', en: 'Alliance' },
    organ: 'colony',
    idea: {
      it: 'L’idea del vivere insieme come colonia di corpi collegati.',
      en: 'The idea of living together as a colony of linked bodies.',
    },
  },
}

export const ORGANISM_TEXTURES: Record<OrganismId, OrganismTexture> = {
  embryo: 'cellular',
  mycelium: 'filamentous',
  coral: 'calcified',
  jellyfish: 'membranous',
  physarum: 'veinous',
  flock: 'swarm',
  river: 'flowing',
  lichen: 'crust',
  bacterium: 'capsular',
}

export interface HabitatOrganForm {
  organ: OrganKind
  texture: OrganismTexture
  /** 0..1 organic vigour (metabolism + tissue). */
  vigor: number
  /** 0..1 opening of the organ (membrane + symbiosis). */
  aperture: number
  /** Breath period in seconds. */
  breath: number
  /** Deterministic seed for the generative placement. */
  seed: number
  units: number
  filaments: number
  pores: number
}

function organSeed(zone: HumanFunctionZone, organismId: OrganismId): number {
  let hash = 0x811c9dc5
  const text = `${zone}:${organismId}`
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** The generative form of one habitat, for the current creature and parameters. */
export function habitatOrganForm(
  zone: HumanFunctionZone,
  organismId: OrganismId,
  parameters: CreatureParameters,
  mapping: CreatureMapping,
): HabitatOrganForm {
  const spec = HABITAT_ORGANS[zone]
  const vigor = clamp01(0.2 + parameters.metabolism * 0.4 + parameters.tissue * 0.35 + mapping.space.luminosity * 0.1)
  const aperture = clamp01(0.12 + parameters.membrane * 0.48 + parameters.symbiosis * 0.35 + mapping.sound.stab * 0.1)
  return {
    organ: spec.organ,
    texture: ORGANISM_TEXTURES[organismId],
    vigor: round(vigor),
    aperture: round(aperture),
    breath: mapping.space.breathSeconds,
    seed: organSeed(zone, organismId),
    units: 4 + Math.round(parameters.tissue * 8 + parameters.growth * 6),
    filaments: 12 + Math.round(parameters.growth * 18 + parameters.symbiosis * 10),
    pores: 6 + Math.round(parameters.metabolism * 14 + parameters.regeneration * 6),
  }
}

export interface StreetContext {
  city: Bi
  road: Bi
  landmarks: Bi[]
}

export const STREET_CONTEXT: StreetContext = {
  city: { it: 'Bengaluru', en: 'Bengaluru' },
  road: { it: 'MG Road', en: 'MG Road' },
  landmarks: [
    { it: 'Trinity Circle', en: 'Trinity Circle' },
    { it: 'Anil Kumble Circle', en: 'Anil Kumble Circle' },
    { it: 'Brigade Road', en: 'Brigade Road' },
    { it: 'Metro MG Road', en: 'MG Road Metro' },
  ],
}

export interface StreetProfile {
  vehicles: number
  buses: number
  autos: number
  cars: number
  scooters: number
  pedestrians: number
  speed: number
  waitSeconds: number
  /** Human field of attention in the middle of the traffic, degrees. */
  angleDeg: number
}

/** Deterministic MG Road traffic reading from the mobility scenario. */
export function streetProfile(mapping: CreatureMapping, mobility: CityMobilityMapping): StreetProfile {
  const vehicles = Math.round(6 + mobility.throughput * 26)
  const buses = Math.max(1, Math.round(vehicles * (0.08 + mobility.sharing * 0.14)))
  const autos = Math.round(vehicles * 0.22)
  const cars = Math.round(vehicles * 0.38)
  const scooters = Math.max(0, vehicles - buses - autos - cars)
  const pedestrians = Math.round(8 + mobility.coverage * 22)
  return {
    vehicles,
    buses,
    autos,
    cars,
    scooters,
    pedestrians,
    speed: round(0.4 + mobility.throughput * 0.9),
    waitSeconds: mobility.waitSeconds,
    angleDeg: Math.round(55 + mapping.sound.stab * 35),
  }
}

/* ------------------------------------------------------------------ */
/* Creature palette and hecticness for habitats and streets            */
/* ------------------------------------------------------------------ */

export const FUNCTION_HUES: Record<LivingFunctionId, number> = {
  sleeping: 210,
  eating: 35,
  reproduction: 320,
  social: 165,
}

export interface CreaturePalette {
  /** Base hue in degrees. */
  hue: number
  /** Four room colours derived from the creature hue. */
  rooms: string[]
  /** Accent colours for furniture, vehicles and highlights. */
  accents: string[]
  human: string
}

/**
 * The habitat and the street take their colours from the creature: the same
 * hue, saturation and luminosity that the organism is expressing now.
 */
export function creaturePalette(
  parameters: CreatureParameters,
  mapping: CreatureMapping,
  functionId: LivingFunctionId,
): CreaturePalette {
  const hue = (FUNCTION_HUES[functionId] + (mapping.sound.baseHz % 30) + parameters.irritability * 18) % 360
  const sat = Math.round(55 + parameters.symbiosis * 27)
  const light = Math.round(30 + mapping.space.luminosity * 26)
  const rooms = [0, 42, 84, 126].map((offset, index) =>
    `hsl(${(hue + offset) % 360}, ${sat}%, ${Math.max(18, light + (index % 2) * 8)}%)`,
  )
  const accents = [18, 66, 108].map((offset) => `hsl(${(hue + offset + 12) % 360}, ${sat + 10}%, ${Math.min(80, light + 20)}%)`)
  return { hue, rooms, accents, human: `hsl(${(hue + 200) % 360}, 90%, 70%)` }
}

/**
 * How hectic the habitat components should be: more complexity → more
 * movement, flicker, extra stools, faster traffic weaving.
 */
export function creatureComplexity(parameters: CreatureParameters, mapping: CreatureMapping): number {
  return round(
    clamp01(
      0.16 +
        parameters.tissue * 0.24 +
        mapping.space.density * 0.18 +
        parameters.irritability * 0.18 +
        parameters.metabolism * 0.1 +
        Math.min(0.18, mapping.sound.clusterRate * 0.05) +
        mapping.sound.stab * 0.08 +
        mapping.sound.variation * 0.06,
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Disruptive performance acts                                         */
/* ------------------------------------------------------------------ */

/**
 * A mouse-driven disruption: a sudden expressive act that perturbs the
 * organism for a moment. Intensity decays from 1 to 0 in the app, so repeated
 * clicks layer gestures over the live flow.
 */
export function applyDisruption(parameters: CreatureParameters, intensity: number): CreatureParameters {
  const k = clamp01(intensity)
  if (k <= 0) return parameters
  return {
    ...parameters,
    irritability: clamp01(parameters.irritability + k * 0.5),
    pulse: clamp01(parameters.pulse + k * 0.25),
    membrane: clamp01(parameters.membrane + k * 0.3),
    growth: clamp01(parameters.growth + k * 0.2),
    regeneration: clamp01(parameters.regeneration - k * 0.15),
  }
}

/* ------------------------------------------------------------------ */
/* Mouse / touch interference: areas of the creature, duration         */
/* ------------------------------------------------------------------ */

export type TouchRegionId = 'core' | 'membrane' | 'outgrowth' | 'field'

export interface TouchRegionSpec {
  id: TouchRegionId
  label: Bi
  summary: Bi
  /** Parameter deltas per unit of interference intensity. */
  weights: Partial<Record<CreatureParameterId, number>>
}

/**
 * Touching different areas of the creature alters the corresponding
 * parameters: the core (pulse, metabolism, irritability), the boundary
 * membrane (permeability, irritability, regeneration), the outgrowths
 * (growth, tissue, symbiosis) and the surrounding field (symbiosis, membrane).
 */
export const TOUCH_REGIONS: TouchRegionSpec[] = [
  {
    id: 'core',
    label: { it: 'Centro', en: 'Core' },
    summary: { it: 'Nucleo: polso, metabolismo, irritabilità.', en: 'Core: pulse, metabolism, irritability.' },
    weights: { pulse: 0.5, metabolism: 0.38, irritability: 0.28, regeneration: -0.12 },
  },
  {
    id: 'membrane',
    label: { it: 'Confine', en: 'Boundary' },
    summary: { it: 'Membrana: permeabilità, scatto, rigenerazione.', en: 'Membrane: permeability, flicker, regeneration.' },
    weights: { membrane: 0.55, irritability: 0.32, regeneration: -0.18, symbiosis: -0.08 },
  },
  {
    id: 'outgrowth',
    label: { it: 'Propaggini', en: 'Outgrowths' },
    summary: { it: 'Filamenti: crescita, tessuto, simbiosi.', en: 'Filaments: growth, tissue, symbiosis.' },
    weights: { growth: 0.48, tissue: 0.32, symbiosis: 0.24, regeneration: -0.1 },
  },
  {
    id: 'field',
    label: { it: 'Campo', en: 'Field' },
    summary: { it: 'Aura: simbiosi, membrana, crescita.', en: 'Aura: symbiosis, membrane, growth.' },
    weights: { symbiosis: 0.34, membrane: 0.22, growth: 0.2, pulse: 0.16 },
  },
]

export const TOUCH_RAMP_PER_SECOND = 0.34
export const TOUCH_BASE_INTENSITY = 0.24
export const TOUCH_MAX_HOLD_SECONDS = 12

/** Interference intensity grows with how long the creature is held. */
export function touchIntensity(holdSeconds: number): number {
  return clamp01(TOUCH_BASE_INTENSITY + Math.max(0, holdSeconds) * TOUCH_RAMP_PER_SECOND)
}

/** After release the interference persists in proportion to its duration. */
export function touchDecaySeconds(holdSeconds: number): number {
  const held = Math.max(0, Math.min(TOUCH_MAX_HOLD_SECONDS, holdSeconds))
  return 0.9 + held * 1.15
}

export function touchResidual(holdSeconds: number, secondsSinceRelease: number): number {
  const duration = touchDecaySeconds(holdSeconds)
  const elapsed = Math.max(0, secondsSinceRelease)
  if (duration <= 0 || elapsed >= duration) return 0
  return touchIntensity(holdSeconds) * (1 - elapsed / duration)
}

/** Normalised distance from the body centre (0 = centre, 1 = boundary). */
export function touchRegionAt(radiusNorm: number): TouchRegionId | null {
  if (!Number.isFinite(radiusNorm) || radiusNorm < 0) return null
  if (radiusNorm <= 0.38) return 'core'
  if (radiusNorm <= 0.76) return 'membrane'
  if (radiusNorm <= 1.15) return 'outgrowth'
  if (radiusNorm <= 1.7) return 'field'
  return null
}

export function touchRegionById(id: TouchRegionId): TouchRegionSpec {
  return TOUCH_REGIONS.find((region) => region.id === id) ?? TOUCH_REGIONS[0]!
}

export interface TouchDisruption {
  region: TouchRegionId
  intensity: number
}

/**
 * Apply the active interferences of the mouse/touch gestures to the
 * organism parameters, each area altering its own corresponding parameters.
 */
export function applyTouchDisruptions(
  parameters: CreatureParameters,
  disruptions: TouchDisruption[],
): CreatureParameters {
  if (disruptions.length === 0) return parameters
  const next: CreatureParameters = { ...parameters }
  let touched = false
  for (const disruption of disruptions) {
    const k = clamp01(disruption.intensity)
    if (k <= 0) continue
    const region = touchRegionById(disruption.region)
    for (const [param, weight] of Object.entries(region.weights) as Array<[CreatureParameterId, number]>) {
      next[param] = clamp01(next[param] + weight * k)
      touched = true
    }
  }
  return touched ? next : parameters
}

/* ------------------------------------------------------------------ */
/* Limitless evolution: fractal form and evolving microtonal spectrum  */
/* ------------------------------------------------------------------ */

export interface FractalDescriptor {
  /** Recursion depth, 2..7. */
  depth: number
  /** Deformation amplitude, 0..0.25. */
  amplitude: number
  /** Rotational symmetry of the fractal, 2..9. */
  symmetry: number
  /** Roughness of the self-similar modulation, 0..1. */
  roughness: number
  /** Phase inside the current evolution step, 0..1. */
  phase: number
}

export interface EvolutionVariation {
  t: number
  seed: number
  fractal: FractalDescriptor
  tuningCents: number[]
  voiceCount: number
  driftCentsPerSecond: number
  spectral: number
  accentBias: number
  baseHz: number
  harmonicProfile: number[]
  noiseMix: number
}

/**
 * Endless generation: a new microtonal tuning and a new fractal deformation at
 * every step, tied to the same seed. Nothing ever exactly repeats, but the
 * character of the creature persists.
 */
/** Pitch, harmonics and register move over minutes, not seconds. */
export const EVOLUTION_STEP_SECONDS = 120

export function evolutionVariation(
  mapping: CreatureMapping,
  t: number,
  seed = 0,
): EvolutionVariation {
  const step = Math.floor(t / EVOLUTION_STEP_SECONDS)
  const phase = (t % EVOLUTION_STEP_SECONDS) / EVOLUTION_STEP_SECONDS
  const s = (seed + Math.imul(step, 0x9e3779b1)) >>> 0
  const rng = mulberry32(s)
  const base = mapping.sound
  const voiceCount = Math.max(3, Math.min(8, base.voiceCount + Math.round(rng() * 2 - 1)))
  return {
    t,
    seed: s,
    fractal: {
      depth: 2 + Math.round(rng() * 5),
      amplitude: round(0.03 + rng() * 0.2, 3),
      symmetry: 2 + Math.round(rng() * 7),
      roughness: round(0.15 + rng() * 0.85, 3),
      phase: round(phase, 3),
    },
    tuningCents:
      base.microHarmonic > 0.7
        ? base.tuningCents.map((cents) => {
            // keep the just intervals intact: one shared slow offset for all
            const offset = (rng() - 0.5) * 8
            let value = (cents + offset + 1200) % 1200
            if (value !== 0 && Math.abs(value % 100) < 0.5) value += 7
            return round(value % 1200, 2)
          })
        : base.tuningCents
            .map((cents) => {
              let value = (cents + (rng() * 2 - 1) * 60 + 1200) % 1200
              if (value !== 0 && value % 100 === 0) value += 7
              return round(value % 1200, 1)
            })
            .sort((a, b) => a - b),
    voiceCount,
    driftCentsPerSecond: round(clamp01(0.4 + rng() * 3.6), 2),
    spectral: round(clamp01(base.spectral * 0.55 + rng() * 0.45), 3),
    accentBias: round(rng(), 3),
    // The register is re-seeded but biased by the creature's growth; tuning
    // keeps the parameter-derived intervals with a step-level micro offset.
    baseHz: round(
      base.pitchMinHz +
        (base.pitchMaxHz - base.pitchMinHz) *
          clamp01(mapping.space.growthRate * 0.45 + rng() * 0.55),
      1,
    ),
    harmonicProfile: base.harmonicProfile.map((value) => round(clamp01(value * (0.7 + rng() * 0.6)), 3)),
    noiseMix: round(clamp01(base.noiseMix * 0.5 + rng() * 0.5), 3),
  }
}

/** Applies an evolution step to the sound mapping, leaving form/space intact. */
export function evolvedSoundMapping(
  mapping: CreatureMapping,
  variation: EvolutionVariation,
): CreatureSoundMapping {
  return {
    ...mapping.sound,
    tuningCents: variation.tuningCents,
    voiceCount: variation.voiceCount,
    driftCentsPerSecond: variation.driftCentsPerSecond,
    spectral: variation.spectral,
    baseHz: variation.baseHz,
    harmonicProfile: variation.harmonicProfile,
    noiseMix: variation.noiseMix,
    accentRate: round(clamp01(mapping.sound.accentRate * 0.6 + variation.accentBias * 0.4), 3),
  }
}

/* ------------------------------------------------------------------ */
/* Per-creature habitat modules                                        */
/* ------------------------------------------------------------------ */

export interface CreatureModuleKit {
  label: Bi
  modules: Bi[]
}

export const CREATURE_MODULES: Record<OrganismId, CreatureModuleKit> = {
  embryo: {
    label: { it: 'Moduli embrionali', en: 'Embryonic modules' },
    modules: [
      { it: 'Blastomeri', en: 'Blastomeres' },
      { it: 'Vescicole', en: 'Vesicles' },
      { it: 'Membrane', en: 'Membranes' },
    ],
  },
  mycelium: {
    label: { it: 'Moduli miceliali', en: 'Mycelial modules' },
    modules: [
      { it: 'Ife', en: 'Hyphae' },
      { it: 'Nodi', en: 'Nodes' },
      { it: 'Rizomorfi', en: 'Rhizomorphs' },
    ],
  },
  coral: {
    label: { it: 'Moduli corallini', en: 'Coral modules' },
    modules: [
      { it: 'Polipi', en: 'Polyps' },
      { it: 'Calici', en: 'Calices' },
      { it: 'Scheletri', en: 'Skeletons' },
    ],
  },
  jellyfish: {
    label: { it: 'Moduli a medusa', en: 'Jellyfish modules' },
    modules: [
      { it: 'Campane', en: 'Bells' },
      { it: 'Tentacoli', en: 'Tentacles' },
      { it: 'Pulsazioni', en: 'Pulsations' },
    ],
  },
  physarum: {
    label: { it: 'Moduli a rete', en: 'Network modules' },
    modules: [
      { it: 'Vene', en: 'Veins' },
      { it: 'Nodi', en: 'Nodes' },
      { it: 'Flussi', en: 'Flows' },
    ],
  },
  flock: {
    label: { it: 'Moduli di stormo', en: 'Flock modules' },
    modules: [
      { it: 'Uccelli', en: 'Birds' },
      { it: 'Correnti', en: 'Currents' },
      { it: 'Vortici', en: 'Vortices' },
    ],
  },
  river: {
    label: { it: 'Moduli fluviali', en: 'River modules' },
    modules: [
      { it: 'Nastri', en: 'Ribbons' },
      { it: 'Gorghi', en: 'Pools' },
      { it: 'Rive', en: 'Banks' },
    ],
  },
  lichen: {
    label: { it: 'Moduli lichenici', en: 'Lichen modules' },
    modules: [
      { it: 'Crosta', en: 'Crust' },
      { it: 'Simbianti', en: 'Symbionts' },
      { it: 'Margini', en: 'Edges' },
    ],
  },
  bacterium: {
    label: { it: 'Moduli batterici', en: 'Bacterial modules' },
    modules: [
      { it: 'Bacilli', en: 'Bacilli' },
      { it: 'Capsule', en: 'Capsules' },
      { it: 'Flagelli', en: 'Flagella' },
    ],
  },
}

export function creatureModules(organismId: OrganismId): CreatureModuleKit {
  return CREATURE_MODULES[organismId] ?? CREATURE_MODULES.embryo
}

/* ------------------------------------------------------------------ */
/* External data inputs: weather, Florence traffic, geopolitical climate */
/* ------------------------------------------------------------------ */

export type WeatherCityId = 'florence' | 'milan' | 'montreal' | 'bengaluru' | 'london' | 'newyork' | 'tokyo'
export type TrafficAreaId = 'centro' | 'novoli' | 'campo-marte' | 'rifredi' | 'oltrarno' | 'peretola'
export type GeoAreaId = 'europe' | 'mediterranean' | 'north-america' | 'south-asia' | 'east-asia' | 'latin-america' | 'sub-saharan-africa'

export interface WeatherCitySpec {
  id: WeatherCityId
  label: Bi
  baseTempC: number
  humidity: number
  windKmh: number
  condition: Bi
}

export const WEATHER_CITIES: WeatherCitySpec[] = [
  { id: 'florence', label: { it: 'Firenze', en: 'Florence' }, baseTempC: 19, humidity: 0.58, windKmh: 8, condition: { it: 'Terso con nubi sparse', en: 'Clear with scattered clouds' } },
  { id: 'milan', label: { it: 'Milano', en: 'Milan' }, baseTempC: 15, humidity: 0.7, windKmh: 6, condition: { it: 'Grigio umido', en: 'Damp overcast' } },
  { id: 'montreal', label: { it: 'Montréal', en: 'Montreal' }, baseTempC: 7, humidity: 0.62, windKmh: 14, condition: { it: 'Vento freddo', en: 'Cold wind' } },
  { id: 'bengaluru', label: { it: 'Bengaluru', en: 'Bengaluru' }, baseTempC: 26, humidity: 0.66, windKmh: 9, condition: { it: 'Caldo tropicale', en: 'Tropical warmth' } },
  { id: 'london', label: { it: 'Londra', en: 'London' }, baseTempC: 12, humidity: 0.74, windKmh: 16, condition: { it: 'Pioggerella', en: 'Light drizzle' } },
  { id: 'newyork', label: { it: 'New York', en: 'New York' }, baseTempC: 18, humidity: 0.55, windKmh: 12, condition: { it: 'Sole pieno', en: 'Full sun' } },
  { id: 'tokyo', label: { it: 'Tokyo', en: 'Tokyo' }, baseTempC: 21, humidity: 0.6, windKmh: 10, condition: { it: 'Cielo velato', en: 'Veiled sky' } },
]

export interface TrafficAreaSpec {
  id: TrafficAreaId
  label: Bi
  pressure: number
}

export const TRAFFIC_AREAS: TrafficAreaSpec[] = [
  { id: 'centro', label: { it: 'Centro storico', en: 'Historic centre' }, pressure: 0.82 },
  { id: 'novoli', label: { it: 'Novoli', en: 'Novoli' }, pressure: 0.58 },
  { id: 'campo-marte', label: { it: 'Campo di Marte', en: 'Campo di Marte' }, pressure: 0.5 },
  { id: 'rifredi', label: { it: 'Rifredi', en: 'Rifredi' }, pressure: 0.64 },
  { id: 'oltrarno', label: { it: 'Oltrarno', en: 'Oltrarno' }, pressure: 0.7 },
  { id: 'peretola', label: { it: 'Peretola / aeroporto', en: 'Peretola / airport' }, pressure: 0.74 },
]

export interface GeoAreaSpec {
  id: GeoAreaId
  label: Bi
  tension: number
  solidarity: number
  stability: number
}

export const GEO_AREAS: GeoAreaSpec[] = [
  { id: 'europe', label: { it: 'Europa', en: 'Europe' }, tension: 0.45, solidarity: 0.62, stability: 0.7 },
  { id: 'mediterranean', label: { it: 'Mediterraneo', en: 'Mediterranean' }, tension: 0.7, solidarity: 0.55, stability: 0.45 },
  { id: 'north-america', label: { it: 'Nord America', en: 'North America' }, tension: 0.52, solidarity: 0.45, stability: 0.62 },
  { id: 'south-asia', label: { it: 'Sud Asia', en: 'South Asia' }, tension: 0.62, solidarity: 0.58, stability: 0.48 },
  { id: 'east-asia', label: { it: 'Asia orientale', en: 'East Asia' }, tension: 0.48, solidarity: 0.66, stability: 0.74 },
  { id: 'latin-america', label: { it: 'America Latina', en: 'Latin America' }, tension: 0.6, solidarity: 0.72, stability: 0.5 },
  { id: 'sub-saharan-africa', label: { it: 'Africa subsahariana', en: 'Sub-Saharan Africa' }, tension: 0.68, solidarity: 0.74, stability: 0.42 },
]

export interface DataSelection {
  weatherCity: WeatherCityId
  trafficArea: TrafficAreaId
  geoArea: GeoAreaId
}

export interface DataSnapshot {
  weather: { city: WeatherCitySpec; tempC: number; humidity: number; windKmh: number }
  traffic: { area: TrafficAreaSpec; intensity: number; waitSeconds: number; speedKmh: number }
  climate: { area: GeoAreaSpec; tension: number; solidarity: number; stability: number }
}

function hashSelection(value: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** Deterministic snapshot of the selected data inputs; varies slowly over time. */
export function dataSnapshot(selection: DataSelection, t = 0): DataSnapshot {
  const weatherCity = WEATHER_CITIES.find((item) => item.id === selection.weatherCity) ?? WEATHER_CITIES[0]!
  const trafficArea = TRAFFIC_AREAS.find((item) => item.id === selection.trafficArea) ?? TRAFFIC_AREAS[0]!
  const geoArea = GEO_AREAS.find((item) => item.id === selection.geoArea) ?? GEO_AREAS[0]!
  const slow = (seed: number): number => Math.sin(t / 420 + seed) * 0.06
  const weatherSeed = (hashSelection(weatherCity.id) % 100) / 100
  const trafficSeed = (hashSelection(trafficArea.id) % 100) / 100
  const geoSeed = (hashSelection(geoArea.id) % 100) / 100
  const intensity = Math.max(0.05, Math.min(1, trafficArea.pressure + slow(trafficSeed * 6) * 0.5))
  return {
    weather: {
      city: weatherCity,
      tempC: Math.round((weatherCity.baseTempC + slow(weatherSeed * 5) * 20) * 10) / 10,
      humidity: Math.max(0.1, Math.min(1, weatherCity.humidity + slow(weatherSeed * 9))),
      windKmh: Math.max(0, Math.round(weatherCity.windKmh + slow(weatherSeed * 3) * 40)),
    },
    traffic: {
      area: trafficArea,
      intensity: Number(intensity.toFixed(3)),
      waitSeconds: Math.round((1 - intensity) * 30 + intensity * 90 + Math.abs(slow(trafficSeed * 4)) * 20),
      speedKmh: Math.round(50 - intensity * 38 + slow(trafficSeed * 7) * 20),
    },
    climate: {
      area: geoArea,
      tension: Math.max(0, Math.min(1, geoArea.tension + slow(geoSeed * 8))),
      solidarity: Math.max(0, Math.min(1, geoArea.solidarity + slow(geoSeed * 2))),
      stability: Math.max(0, Math.min(1, geoArea.stability + slow(geoSeed * 6))),
    },
  }
}

/** Wires the external data into the creature parameters (subtle, bounded bias). */
export function applyDataInputs(parameters: CreatureParameters, snapshot: DataSnapshot): CreatureParameters {
  const { weather, traffic, climate } = snapshot
  const next = { ...parameters }
  next.membrane = clamp01(parameters.membrane + (weather.humidity - 0.5) * 0.32)
  next.metabolism = clamp01(parameters.metabolism + ((weather.tempC - 15) / 40) * 0.22)
  next.pulse = clamp01(parameters.pulse + traffic.intensity * 0.28)
  next.irritability = clamp01(parameters.irritability + traffic.intensity * 0.18 + climate.tension * 0.3)
  next.symbiosis = clamp01(parameters.symbiosis + climate.solidarity * 0.24)
  next.regeneration = clamp01(parameters.regeneration + climate.stability * 0.16)
  next.growth = clamp01(parameters.growth + traffic.intensity * 0.1 + weather.windKmh / 400)
  return next
}

/* ------------------------------------------------------------------ */
/* Drawn strokes: closure and length in screen coordinates (0..100)    */
/* ------------------------------------------------------------------ */

export function polylineLength(points: Array<[number, number]>): number {
  let length = 0
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
  }
  return length
}

/**
 * A stroke closes when it has enough points, covers a minimum length and
 * ends near its starting point. Tolerance scales gently with stroke length so
 * big closed shapes close as reliably as small ones, in habitat and street.
 */
export function strokeClosure(
  points: Array<[number, number]>,
  tolerance = 7,
): { closed: boolean; distance: number; length: number } {
  if (points.length < 2) return { closed: false, distance: 0, length: 0 }
  const first = points[0]!
  const last = points[points.length - 1]!
  const distance = Math.hypot(last[0] - first[0], last[1] - first[1])
  const length = polylineLength(points)
  const allowed = Math.max(tolerance, Math.min(12, length * 0.08))
  const closed = points.length >= 6 && length >= 12 && distance <= allowed
  return { closed, distance, length }
}
