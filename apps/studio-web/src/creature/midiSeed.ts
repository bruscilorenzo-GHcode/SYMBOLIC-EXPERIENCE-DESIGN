import { Midi } from '@tonejs/midi'

export interface SeedNote {
  /** Seconds from the start of the reference window. */
  time: number
  duration: number
  midi: number
  velocity: number
}

export interface PolyphonyBin {
  voices: number
  share: number
}

export interface PolyphonyStats {
  max: number
  mean: number
  histogram: PolyphonyBin[]
}

export interface MidiSeedReference {
  id: string
  source: 'maestro' | 'midi'
  author: string
  artwork: string
  year?: number
  tempoBpm: number
  /** Loop window in seconds. */
  duration: number
  notes: SeedNote[]
  /** Pitch centre the microtonal generation is anchored to. */
  anchorMidi: number
  polyphony: PolyphonyStats
  density: number
  pitchMin: number
  pitchMax: number
}

export type SeedPattern = 'nocturne' | 'etude' | 'waltz' | 'fugue' | 'prelude' | 'impromptu' | 'ballade' | 'song'

export interface MaestroEntry {
  id: string
  author: string
  artwork: string
  year: number
  tonicMidi: number
  mode: 'major' | 'minor'
  meterBeats: number
  bars: number
  tempoBpm: number
  pattern: SeedPattern
  /** Optional catalogue note shown in the UI. */
  note: { it: string; en: string }
}

/**
 * Catalogue selection inspired by the MAESTRO dataset (authors and artworks).
 * Each entry builds a deterministic local structural reference (rhythm,
 * harmony, melodic contour, polyphonic distribution); a real .mid file can be
 * loaded at any time for an exact structural reference.
 */
export const MAESTRO_CATALOG: MaestroEntry[] = [
  {
    id: 'bach-english-suite-3',
    author: 'Bach, Johann Sebastian',
    artwork: 'English Suite No. 3 in G minor, BWV 808',
    year: 2015,
    tonicMidi: 67,
    mode: 'minor',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 84,
    pattern: 'fugue',
    note: { it: 'Contrappunto a tre voci, soggetto in canone.', en: 'Three-voice counterpoint, subject in canon.' },
  },
  {
    id: 'bach-french-suite-5',
    author: 'Bach, Johann Sebastian',
    artwork: 'French Suite No. 5 in G major, BWV 816',
    year: 2014,
    tonicMidi: 67,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 92,
    pattern: 'prelude',
    note: { it: 'Arpeggi fluenti con melodia interna.', en: 'Flowing arpeggios with inner melody.' },
  },
  {
    id: 'beethoven-moonlight',
    author: 'Beethoven, Ludwig van',
    artwork: 'Piano Sonata No. 14 in C-sharp minor, Op. 27 No. 2 “Moonlight”',
    year: 2016,
    tonicMidi: 61,
    mode: 'minor',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 66,
    pattern: 'impromptu',
    note: { it: 'Terzine oscillanti, melodia lunga sopra il moto.', en: 'Swaying triplets, long melody above the motion.' },
  },
  {
    id: 'beethoven-appassionata',
    author: 'Beethoven, Ludwig van',
    artwork: 'Piano Sonata No. 23 in F minor, Op. 57 “Appassionata”',
    year: 2017,
    tonicMidi: 65,
    mode: 'minor',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 112,
    pattern: 'ballade',
    note: { it: 'Accordi pieni, ottave e slanci drammatici.', en: 'Full chords, octaves and dramatic sweeps.' },
  },
  {
    id: 'chopin-nocturne-9-2',
    author: 'Chopin, Fryderyk',
    artwork: 'Nocturne in E-flat major, Op. 9 No. 2',
    year: 2018,
    tonicMidi: 63,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 72,
    pattern: 'nocturne',
    note: { it: 'Canto ornato sulla mano sinistra arpeggiata.', en: 'Ornamented song over an arpeggiated left hand.' },
  },
  {
    id: 'chopin-ballade-1',
    author: 'Chopin, Fryderyk',
    artwork: 'Ballade No. 1 in G minor, Op. 23',
    year: 2013,
    tonicMidi: 67,
    mode: 'minor',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 96,
    pattern: 'ballade',
    note: { it: 'Narrazione armonica con crolli e risalite.', en: 'Harmonic narration with falls and climbs.' },
  },
  {
    id: 'debussy-clair-de-lune',
    author: 'Debussy, Claude',
    artwork: 'Suite bergamasque: III. Clair de lune',
    year: 2015,
    tonicMidi: 64,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 70,
    pattern: 'nocturne',
    note: { it: 'Armonie sospese e arpeggi larghi.', en: 'Suspended harmonies and wide arpeggios.' },
  },
  {
    id: 'debussy-cathedrale',
    author: 'Debussy, Claude',
    artwork: 'Préludes I: X. La Cathédrale engloutie',
    year: 2019,
    tonicMidi: 60,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 76,
    pattern: 'prelude',
    note: { it: 'Blocchi armonici paralleli e risonanze gravi.', en: 'Parallel harmonic blocks and low resonances.' },
  },
  {
    id: 'liszt-un-sospiro',
    author: 'Liszt, Franz',
    artwork: 'Trois études de concert: III. Un Sospiro',
    year: 2017,
    tonicMidi: 61,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 90,
    pattern: 'impromptu',
    note: { it: 'Arpeggi incrociati e canto ampio.', en: 'Crossed arpeggios and a broad cantabile.' },
  },
  {
    id: 'mozart-sonata-331',
    author: 'Mozart, Wolfgang Amadeus',
    artwork: 'Piano Sonata No. 11 in A major, K. 331',
    year: 2016,
    tonicMidi: 69,
    mode: 'major',
    meterBeats: 3,
    bars: 8,
    tempoBpm: 104,
    pattern: 'waltz',
    note: { it: 'Tema in tre tempi, basso e accordi leggeri.', en: 'Theme in triple time, bass and light chords.' },
  },
  {
    id: 'schubert-impromptu-90-3',
    author: 'Schubert, Franz',
    artwork: 'Impromptu in G-flat major, Op. 90 No. 3',
    year: 2014,
    tonicMidi: 66,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 92,
    pattern: 'prelude',
    note: { it: 'Trama di accordi e melodia che respira.', en: 'A weave of chords and a breathing melody.' },
  },
  {
    id: 'schumann-traumerei',
    author: 'Schumann, Robert',
    artwork: 'Kinderszenen, Op. 15: No. 7 “Träumerei”',
    year: 2018,
    tonicMidi: 65,
    mode: 'major',
    meterBeats: 4,
    bars: 4,
    tempoBpm: 72,
    pattern: 'song',
    note: { it: 'Melodia semplice su accordi tenuti.', en: 'Simple melody over held chords.' },
  },
]

export const MAESTRO_AUTHORS: string[] = Array.from(new Set(MAESTRO_CATALOG.map((entry) => entry.author)))

export function artworksByAuthor(author: string): MaestroEntry[] {
  return MAESTRO_CATALOG.filter((entry) => entry.author === author)
}

export function maestroEntryById(id: string): MaestroEntry | null {
  return MAESTRO_CATALOG.find((entry) => entry.id === id) ?? null
}

function hashSeed(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

const SCALE_MAJOR = [0, 2, 4, 5, 7, 9, 11]
const SCALE_MINOR = [0, 2, 3, 5, 7, 8, 10]

function scalePitch(tonicMidi: number, mode: 'major' | 'minor', degree: number): number {
  const scale = mode === 'major' ? SCALE_MAJOR : SCALE_MINOR
  const octave = Math.floor(degree / scale.length)
  const index = ((degree % scale.length) + scale.length) % scale.length
  return tonicMidi + 12 * octave + scale[index]!
}

export function polyphonyStats(notes: SeedNote[], duration: number): PolyphonyStats {
  if (notes.length === 0 || duration <= 0) return { max: 0, mean: 0, histogram: [] }
  const events: Array<{ time: number; delta: number }> = []
  for (const note of notes) {
    const start = Math.max(0, Math.min(duration, note.time))
    const end = Math.max(start, Math.min(duration, note.time + Math.max(0.01, note.duration)))
    if (end <= start) continue
    events.push({ time: start, delta: 1 })
    events.push({ time: end, delta: -1 })
  }
  events.sort((a, b) => a.time - b.time || b.delta - a.delta)
  const timeByVoices = new Map<number, number>()
  let active = 0
  let cursor = 0
  let max = 0
  let previousTime = 0
  while (cursor < events.length) {
    const time = events[cursor]!.time
    if (time > previousTime && active > 0) {
      timeByVoices.set(active, (timeByVoices.get(active) ?? 0) + (time - previousTime))
    }
    while (cursor < events.length && events[cursor]!.time === time) {
      active = Math.max(0, active + events[cursor]!.delta)
      cursor += 1
    }
    if (active > max) max = active
    previousTime = time
  }
  if (previousTime < duration && active > 0) {
    timeByVoices.set(active, (timeByVoices.get(active) ?? 0) + (duration - previousTime))
  }
  const total = Array.from(timeByVoices.values()).reduce((sum, value) => sum + value, 0)
  const histogram: PolyphonyBin[] = Array.from(timeByVoices.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([voices, time]) => ({ voices, share: total > 0 ? time / total : 0 }))
  let weighted = 0
  for (const bin of histogram) weighted += bin.voices * bin.share
  return { max, mean: Math.round(weighted * 100) / 100, histogram }
}

function median(values: number[]): number {
  if (values.length === 0) return 60
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]!
}

function finalizeSeed(
  base: Pick<MidiSeedReference, 'id' | 'source' | 'author' | 'artwork' | 'year' | 'tempoBpm'>,
  rawNotes: SeedNote[],
  duration: number,
  fallbackAnchor: number,
): MidiSeedReference {
  const notes = rawNotes
    .filter((note) => note.time >= 0 && note.time < duration && note.midi >= 0 && note.midi <= 127)
    .map((note) => ({
      time: Math.round(note.time * 1000) / 1000,
      duration: Math.max(0.03, Math.round(Math.min(note.duration, duration - note.time) * 1000) / 1000),
      midi: Math.round(note.midi),
      velocity: Math.max(0.05, Math.min(1, note.velocity)),
    }))
    .sort((a, b) => a.time - b.time || a.midi - b.midi)
  const pitches = notes.map((note) => note.midi)
  return {
    ...base,
    duration: Math.round(duration * 100) / 100,
    notes,
    anchorMidi: pitches.length > 0 ? Math.round(median(pitches)) : fallbackAnchor,
    polyphony: polyphonyStats(notes, duration),
    density: duration > 0 ? Math.round((notes.length / duration) * 100) / 100 : 0,
    pitchMin: pitches.length > 0 ? Math.min(...pitches) : fallbackAnchor,
    pitchMax: pitches.length > 0 ? Math.max(...pitches) : fallbackAnchor,
  }
}

function generatePattern(entry: MaestroEntry): SeedNote[] {
  const random = mulberry32(hashSeed(entry.id))
  const beatsPerSecond = entry.tempoBpm / 60
  const notes: SeedNote[] = []
  const beatToSeconds = (beat: number): number => beat / beatsPerSecond
  const add = (beat: number, durationBeats: number, midi: number, velocity = 0.6): void => {
    notes.push({
      time: beatToSeconds(beat),
      duration: Math.max(0.04, durationBeats / beatsPerSecond),
      midi,
      velocity: Math.max(0.15, Math.min(1, velocity + (random() - 0.5) * 0.12)),
    })
  }
  const degree = (offset: number): number => scalePitch(entry.tonicMidi, entry.mode, offset)
  const progression = entry.mode === 'minor' ? [0, 3, 4, 0] : [0, 3, 4, 0]
  const totalBeats = entry.meterBeats * entry.bars

  if (entry.pattern === 'nocturne') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      const arpeggio = [0, 2, 4, 2, 7, 4, 2, 4]
      arpeggio.forEach((offset, index) => add(base + index * 0.5, 0.9, degree(chord + offset) + 12 * -1 + 12, 0.42 + (index % 2) * 0.08))
      const melodyDegrees = [7 + chord % 3, 9 + (bar % 2), 8 + chord % 3, 7]
      melodyDegrees.forEach((mel, index) => {
        if (index % 2 === 0 || bar % 2 === 1) {
          add(base + index * 1, 1.4 + (index === 0 ? 0.6 : 0), degree(mel + (bar % 2 === 0 ? 0 : 1)) + 12, 0.68 + (index === 0 ? 0.1 : 0))
        }
      })
    }
  } else if (entry.pattern === 'waltz') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      add(base, 0.9, degree(chord) - 12, 0.6)
      add(base + 1, 0.5, degree(chord + 2), 0.36)
      add(base + 1, 0.5, degree(chord + 4), 0.34)
      add(base + 2, 0.5, degree(chord + 2), 0.34)
      add(base + 2, 0.5, degree(chord + 4), 0.32)
      const melody = degree(7 + (bar % 4) + (bar % 2 === 0 ? 0 : 1)) + 12
      add(base, 1.6, melody, 0.66)
      add(base + 2, 0.8, degree(8 + (bar % 3)) + 12, 0.58)
    }
  } else if (entry.pattern === 'etude') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      const cycle = [0, 2, 4, 7, 4, 2]
      for (let step = 0; step < entry.meterBeats * 4; step++) {
        const offset = cycle[step % cycle.length]!
        add(base + step * 0.25, 0.32, degree(chord + offset) + 12, 0.38 + (step % 4 === 0 ? 0.1 : 0))
      }
      add(base, 2, degree(chord) - 12, 0.55)
    }
  } else if (entry.pattern === 'fugue') {
    const subject = [0, 2, 1, 3, 2, 4, 3, 5]
    const entries = [
      { start: 0, offset: 0 },
      { start: 2, offset: 4 },
      { start: 4, offset: -3 },
    ]
    const subjectBeats = subject.length * 0.5
    for (let bar = 0; bar < entry.bars; bar++) {
      for (const voice of entries) {
        for (let repeat = 0; repeat <= Math.floor(totalBeats / (subjectBeats * 2)); repeat++) {
          subject.forEach((deg, index) => {
            const beat = voice.start + repeat * subjectBeats * 2 + index * 0.5
            if (beat >= totalBeats) return
            add(beat, 0.55, degree(deg + voice.offset + (bar % 2 === 0 ? 0 : 1)) + 12, 0.5 + (index % 3) * 0.06)
          })
        }
      }
    }
  } else if (entry.pattern === 'prelude') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      const cycle = [0, 2, 4, 6, 4, 2, 5, 4]
      for (let step = 0; step < entry.meterBeats * 2; step++) {
        const offset = cycle[step % cycle.length]!
        add(base + step * 0.5, 0.8, degree(chord + offset) + 12, 0.4 + (step % 4 === 0 ? 0.08 : 0))
      }
      add(base + 1, 1.8, degree(7 + (bar % 4)) + 12, 0.65)
      add(base + 3, 1.2, degree(9 + (bar % 3)) + 12, 0.58)
    }
  } else if (entry.pattern === 'impromptu') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      const cycle = [0, 2, 4, 7, 4, 2]
      for (let step = 0; step < entry.meterBeats * 3; step++) {
        const offset = cycle[step % cycle.length]!
        add(base + step / 3, 0.55, degree(chord + offset) + 12, 0.36 + (step % 3 === 0 ? 0.06 : 0))
      }
      add(base, 2.4, degree(7 + (bar % 3)) + 12, 0.7)
      add(base + 2, 1.5, degree(8 + (bar % 4)) + 12, 0.62)
    }
  } else if (entry.pattern === 'ballade') {
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      add(base, 1.5, degree(chord) - 12, 0.62)
      add(base, 1.5, degree(chord + 2), 0.42)
      add(base, 1.5, degree(chord + 4), 0.4)
      add(base + 2, 0.5, degree(chord + 6), 0.35)
      add(base + 2.5, 0.5, degree(chord + 7), 0.35)
      const melody = degree(7 + (bar % 4)) + 12
      add(base, 1.8, melody, 0.7)
      add(base, 1.8, melody - 12, 0.5)
      add(base + 2, 1.4, degree(8 + (bar % 3)) + 12, 0.64)
    }
  } else {
    // song: melody + held chords
    for (let bar = 0; bar < entry.bars; bar++) {
      const base = bar * entry.meterBeats
      const chord = progression[bar % progression.length]!
      add(base, entry.meterBeats - 0.1, degree(chord), 0.32)
      add(base, entry.meterBeats - 0.1, degree(chord + 2), 0.3)
      add(base, entry.meterBeats - 0.1, degree(chord + 4), 0.3)
      add(base, 1.5, degree(7 + (bar % 3)) + 12, 0.66)
      add(base + 2, 1.6, degree(8 + (bar % 4)) + 12, 0.58)
    }
  }
  return notes
}

/** Build a deterministic structural reference for a MAESTRO catalogue entry. */
export function buildMaestroSeed(id: string): MidiSeedReference {
  const entry = maestroEntryById(id)
  if (!entry) throw new Error('unknown MAESTRO artwork: ' + id)
  const notes = generatePattern(entry)
  const lastEnd = notes.reduce((max, note) => Math.max(max, note.time + note.duration), 0)
  const duration = Math.max(1, lastEnd)
  return finalizeSeed(
    {
      id: entry.id,
      source: 'maestro',
      author: entry.author,
      artwork: entry.artwork,
      year: entry.year,
      tempoBpm: entry.tempoBpm,
    },
    notes,
    duration,
    entry.tonicMidi + 12,
  )
}

const MIDI_WINDOW_SECONDS = 16
const MIDI_MAX_NOTES = 720

/** Parse a Standard MIDI File into a structural reference window. */
export function parseMidiToSeed(buffer: ArrayBuffer, fileName: string): MidiSeedReference {
  const midi = new Midi(buffer)
  const tempoBpm = Math.round(midi.header.tempos[0]?.bpm ?? 120)
  const raw: SeedNote[] = []
  for (const track of midi.tracks) {
    for (const note of track.notes) {
      if (note.time >= MIDI_WINDOW_SECONDS) continue
      raw.push({
        time: note.time,
        duration: Math.max(0.03, Math.min(note.duration, MIDI_WINDOW_SECONDS - note.time)),
        midi: note.midi,
        velocity: note.velocity > 0 ? note.velocity : 0.6,
      })
    }
  }
  raw.sort((a, b) => a.time - b.time || a.midi - b.midi)
  const notes = raw.slice(0, MIDI_MAX_NOTES)
  if (notes.length === 0) throw new Error('MIDI file has no notes')
  const firstTime = notes[0]!.time
  const shifted = notes.map((note) => ({ ...note, time: note.time - firstTime }))
  const lastEnd = shifted.reduce((max, note) => Math.max(max, note.time + note.duration), 0)
  const duration = Math.max(0.6, Math.min(MIDI_WINDOW_SECONDS, lastEnd))
  const displayName = midi.name?.trim() ? `${midi.name.trim()} · ${fileName}` : fileName
  return finalizeSeed(
    {
      id: `midi-${Date.now()}`,
      source: 'midi',
      author: fileName,
      artwork: displayName,
      tempoBpm,
    },
    shifted,
    duration,
    median(notes.map((note) => note.midi)),
  )
}

/**
 * Microtonal pitch mapping that follows the MIDI structural reference:
 * intervals are preserved from the anchor pitch, and each voice receives a
 * microtonal tuning offset (cents) from the creature's tuning array.
 */
export function seedNoteFrequency(noteMidi: number, anchorMidi: number, baseHz: number, cents: number): number {
  const hz = baseHz * 4 * 2 ** ((noteMidi - anchorMidi) / 12) * 2 ** (cents / 1200)
  return Math.max(20, Math.min(9000, hz))
}

export function seedNoteCents(seed: MidiSeedReference, noteIndex: number, tuningCents: number[]): number {
  const tuning = tuningCents.length > 0 ? tuningCents : [0]
  const base = tuning[noteIndex % tuning.length] ?? 0
  // Small structural inflection so repeated notes never collapse to a grid.
  const inflection = ((seed.notes[noteIndex % Math.max(1, seed.notes.length)]?.midi ?? seed.anchorMidi) - seed.anchorMidi) * 0.15
  return Math.round((base + inflection) * 100) / 100
}
