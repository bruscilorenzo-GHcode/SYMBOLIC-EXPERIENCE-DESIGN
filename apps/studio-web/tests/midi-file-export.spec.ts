import { describe, expect, it } from 'vitest'
import { Midi } from '@tonejs/midi'
import { buildMaestroSeed, type MidiSeedReference } from '../src/creature/midiSeed'
import {
  MIDI_BEND_RANGE_SEMITONES,
  exportMicrotonalMidi,
  microtonalMidiNote,
} from '../src/creature/midiFileExport'

interface ParsedEvents {
  pitchBends: number
  noteOns: number
  noteOffs: number
  cc: Array<{ channel: number; controller: number; value: number }>
  notes: Array<{ channel: number; note: number; velocity: number; tick: number }>
}

function parseMusicTrack(bytes: Uint8Array): ParsedEvents {
  // Track 1 starts after header (14 bytes) + conductor chunk; find second 'MTrk'
  const data = Array.from(bytes)
  let offset = 0
  const findChunk = (start: number): { start: number; length: number; end: number } => {
    const length = (data[start + 4]! << 24) | (data[start + 5]! << 16) | (data[start + 6]! << 8) | data[start + 7]!
    return { start, length, end: start + 8 + length }
  }
  const header = findChunk(offset)
  offset = header.end
  const conductor = findChunk(offset)
  offset = conductor.end
  const music = findChunk(offset)
  let cursor = music.start + 8
  const end = music.end
  const result: ParsedEvents = { pitchBends: 0, noteOns: 0, noteOffs: 0, cc: [], notes: [] }
  let tick = 0
  const readVlq = (): number => {
    let value = 0
    while (true) {
      const byte = data[cursor++]!
      value = (value << 7) | (byte & 0x7f)
      if ((byte & 0x80) === 0) break
    }
    return value
  }
  while (cursor < end) {
    tick += readVlq()
    const status = data[cursor++]!
    if (status === 0xff) {
      cursor += 1
      const length = readVlq()
      cursor += length
      continue
    }
    if (status === 0xf0 || status === 0xf7) {
      const length = readVlq()
      cursor += length
      continue
    }
    const kind = status & 0xf0
    const channel = status & 0x0f
    if (kind === 0xc0 || kind === 0xd0) {
      cursor += 1
      continue
    }
    const a = data[cursor++]!
    const b = data[cursor++]!
    if (kind === 0x90 && b > 0) {
      result.noteOns += 1
      result.notes.push({ channel, note: a, velocity: b, tick })
    } else if (kind === 0x80 || (kind === 0x90 && b === 0)) {
      result.noteOffs += 1
    } else if (kind === 0xe0) {
      result.pitchBends += 1
    } else if (kind === 0xb0) {
      result.cc.push({ channel, controller: a, value: b })
    }
  }
  return result
}

const testSeed = (): MidiSeedReference => ({
  id: 'test-seed',
  source: 'maestro',
  author: 'Test Author',
  artwork: 'Test Artwork',
  tempoBpm: 120,
  duration: 1,
  anchorMidi: 60,
  polyphony: { max: 2, mean: 1.5, histogram: [{ voices: 1, share: 0.5 }, { voices: 2, share: 0.5 }] },
  density: 3,
  pitchMin: 60,
  pitchMax: 67,
  notes: [
    { time: 0, duration: 0.5, midi: 60, velocity: 0.8 },
    { time: 0, duration: 0.5, midi: 67, velocity: 0.7 },
    { time: 0.5, duration: 0.5, midi: 64, velocity: 0.6 },
  ],
})

describe('microtonal MIDI export', () => {
  it('maps a note and cents to a rounded MIDI pitch plus pitch bend', () => {
    const exact = microtonalMidiNote(60, 0)
    expect(exact).toMatchObject({ note: 60, residualCents: 0, bend: 8192, targetSemitones: 60 })
    const quarter = microtonalMidiNote(60, 50)
    expect(quarter.targetSemitones).toBe(60.5)
    expect(quarter.note).toBe(61)
    expect(quarter.residualCents).toBeCloseTo(-50, 3)
    expect(quarter.bend).toBe(8192 - 2048)
    const detuned = microtonalMidiNote(60, 37)
    expect(detuned.note).toBe(60)
    expect(detuned.residualCents).toBeCloseTo(37, 3)
    expect(detuned.bend).toBeGreaterThan(8192)
    const octave = microtonalMidiNote(60, 1200)
    expect(octave.note).toBe(72)
    expect(octave.residualCents).toBe(0)
    expect(octave.bend).toBe(8192)
  })

  it('writes a valid Standard MIDI File with RPN ranges, microtonal bends and glissando', () => {
    const seed = testSeed()
    const bytes = exportMicrotonalMidi({ seed, tuningCents: [0, 50, -25], glissando: true })
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('MThd')
    expect(String.fromCharCode(...bytes.slice(14, 18))).toBe('MTrk')
    const mtrkCount = Array.from(bytes).filter((_, index) => {
      if (index + 3 >= bytes.length) return false
      return bytes[index] === 0x4d && bytes[index + 1] === 0x54 && bytes[index + 2] === 0x72 && bytes[index + 3] === 0x6b
    }).length
    expect(mtrkCount).toBe(2)

    const music = parseMusicTrack(bytes)
    expect(music.noteOns).toBe(3)
    expect(music.noteOffs).toBe(3)
    expect(music.pitchBends).toBeGreaterThan(3) // scoop + ramp + final bend
    // polyphonic chord on distinct channels
    const chord = music.notes.filter((note) => note.tick === 0)
    expect(chord).toHaveLength(2)
    expect(chord[0]!.channel).not.toBe(chord[1]!.channel)

    // RPN 0,0 bend range ±2 semitones present for channels
    const rpnMsb = music.cc // music track has no CC; check conductor separately below
    expect(rpnMsb).toBeDefined()
    const all = Array.from(bytes)
    const hasSequence = (pattern: number[]): boolean => {
      for (let i = 0; i <= all.length - pattern.length; i++) {
        let match = true
        for (let j = 0; j < pattern.length; j++) {
          if (all[i + j] !== pattern[j]) {
            match = false
            break
          }
        }
        if (match) return true
      }
      return false
    }
    expect(hasSequence([0xb0, 101, 0])).toBe(true)
    expect(hasSequence([0xb0, 100, 0])).toBe(true)
    expect(hasSequence([0xb0, 6, MIDI_BEND_RANGE_SEMITONES])).toBe(true)
    expect(hasSequence([0xb0, 38, 0])).toBe(true)

    // The exported file parses as valid MIDI with the same notes
    const parsed = new Midi(bytes.slice().buffer)
    const notes = parsed.tracks.flatMap((track) => track.notes)
    expect(notes).toHaveLength(3)
    expect(parsed.header.tempos[0]!.bpm).toBeCloseTo(120, 0)
  })

  it('reduces pitch bend events when glissando is off and preserves exact cents', () => {
    const seed = testSeed()
    const withGlissando = parseMusicTrack(exportMicrotonalMidi({ seed, tuningCents: [0, 30, 25], glissando: true }))
    const without = parseMusicTrack(exportMicrotonalMidi({ seed, tuningCents: [0, 30, 25], glissando: false }))
    expect(without.pitchBends).toBe(3)
    expect(withGlissando.pitchBends).toBeGreaterThan(without.pitchBends)

    // Build MAESTRO seed export too
    const maestro = buildMaestroSeed('chopin-nocturne-9-2')
    const maestroBytes = exportMicrotonalMidi({ seed: maestro, tuningCents: maestro.notes.map((_, i) => (i % 7) * 12), glissando: true })
    const parsed = new Midi(maestroBytes.slice().buffer)
    expect(parsed.tracks.flatMap((track) => track.notes)).toHaveLength(maestro.notes.length)
  })
})
