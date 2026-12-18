import { describe, expect, it } from 'vitest'
import { Midi } from '@tonejs/midi'
import {
  MAESTRO_AUTHORS,
  MAESTRO_CATALOG,
  artworksByAuthor,
  buildMaestroSeed,
  parseMidiToSeed,
  polyphonyStats,
  seedNoteCents,
  seedNoteFrequency,
  type SeedNote,
} from '../src/creature/midiSeed'

describe('MAESTRO catalogue seeds', () => {
  it('offers authors and artworks grouped by author', () => {
    expect(MAESTRO_CATALOG.length).toBeGreaterThanOrEqual(10)
    expect(MAESTRO_AUTHORS.length).toBeGreaterThanOrEqual(5)
    for (const author of MAESTRO_AUTHORS) {
      expect(artworksByAuthor(author).length).toBeGreaterThan(0)
    }
  })

  it('builds deterministic structural references with polyphonic distribution', () => {
    for (const entry of MAESTRO_CATALOG) {
      const seed = buildMaestroSeed(entry.id)
      expect(seed.source).toBe('maestro')
      expect(seed.notes.length).toBeGreaterThan(8)
      expect(seed.duration).toBeGreaterThan(1)
      expect(seed.polyphony.max).toBeGreaterThanOrEqual(1)
      expect(seed.polyphony.mean).toBeGreaterThan(0)
      const share = seed.polyphony.histogram.reduce((sum, bin) => sum + bin.share, 0)
      expect(share).toBeCloseTo(1, 1)
      expect(seed.pitchMin).toBeLessThanOrEqual(seed.anchorMidi)
      expect(seed.pitchMax).toBeGreaterThanOrEqual(seed.anchorMidi)
      for (let i = 1; i < seed.notes.length; i++) {
        expect(seed.notes[i]!.time).toBeGreaterThanOrEqual(seed.notes[i - 1]!.time)
      }
      expect(buildMaestroSeed(entry.id)).toEqual(seed)
    }
  })

  it('includes polyphonic chords in the structure (max polyphony > 1)', () => {
    const nocturne = buildMaestroSeed('chopin-nocturne-9-2')
    expect(nocturne.polyphony.max).toBeGreaterThanOrEqual(2)
    const fugue = buildMaestroSeed('bach-english-suite-3')
    expect(fugue.polyphony.max).toBeGreaterThanOrEqual(2)
  })
})

describe('MIDI file parsing and microtonal mapping', () => {
  it('parses a MIDI file preserving timing, chords and polyphony', () => {
    const midi = new Midi()
    midi.header.setTempo(120)
    midi.name = 'Test Seed'
    const track = midi.addTrack()
    track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.8 })
    track.addNote({ midi: 64, time: 0, duration: 0.5, velocity: 0.7 })
    track.addNote({ midi: 67, time: 0, duration: 0.5, velocity: 0.6 })
    track.addNote({ midi: 72, time: 0.5, duration: 0.5, velocity: 0.9 })
    const bytes = midi.toArray()
    const seed = parseMidiToSeed(bytes.slice().buffer, 'test.mid')
    expect(seed.source).toBe('midi')
    expect(seed.author).toBe('test.mid')
    expect(seed.artwork).toContain('Test Seed')
    expect(seed.tempoBpm).toBe(120)
    expect(seed.notes).toHaveLength(4)
    expect(seed.polyphony.max).toBe(3)
    expect(seed.polyphony.mean).toBeGreaterThan(1)
    expect(seed.anchorMidi).toBeGreaterThanOrEqual(64)
    expect(seed.anchorMidi).toBeLessThanOrEqual(67)
  })

  it('rejects empty or invalid MIDI', () => {
    const midi = new Midi()
    const bytes = midi.toArray()
    expect(() => parseMidiToSeed(bytes.slice().buffer, 'empty.mid')).toThrow(/no notes/)
    expect(() => parseMidiToSeed(new ArrayBuffer(4), 'bad.mid')).toThrow()
  })

  it('computes polyphony statistics over overlapping notes', () => {
    const notes: SeedNote[] = [
      { time: 0, duration: 2, midi: 60, velocity: 0.5 },
      { time: 0, duration: 1.5, midi: 64, velocity: 0.5 },
      { time: 1, duration: 1, midi: 67, velocity: 0.5 },
      { time: 3, duration: 1, midi: 72, velocity: 0.5 },
    ]
    const stats = polyphonyStats(notes, 4)
    expect(stats.max).toBe(3)
    expect(stats.histogram.some((bin) => bin.voices === 3)).toBe(true)
    expect(stats.histogram.some((bin) => bin.voices === 1)).toBe(true)
    expect(stats.mean).toBeGreaterThan(1)
  })

  it('follows the MIDI intervals microtonally from the anchor pitch', () => {
    const ratio = seedNoteFrequency(67, 60, 100, 0) / seedNoteFrequency(60, 60, 100, 0)
    expect(ratio).toBeCloseTo(2 ** (7 / 12), 5)
    const micro = seedNoteFrequency(60, 60, 100, 50) / seedNoteFrequency(60, 60, 100, 0)
    expect(micro).toBeCloseTo(2 ** (50 / 1200), 5)
    expect(seedNoteFrequency(127, 60, 100, 0)).toBeLessThanOrEqual(9000)
    expect(seedNoteFrequency(0, 60, 100, 0)).toBeGreaterThanOrEqual(20)
    const seed = buildMaestroSeed('mozart-sonata-331')
    const cents = seedNoteCents(seed, 0, [-35, 12, 47])
    expect(cents).toBeTypeOf('number')
    expect(Number.isFinite(cents)).toBe(true)
    expect(seedNoteCents(seed, 1, [-35, 12, 47])).not.toBe(cents)
  })
})
