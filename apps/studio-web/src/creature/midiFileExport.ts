import { seedNoteCents, type MidiSeedReference } from './midiSeed'

/**
 * Standard MIDI File export of the microtonal score.
 *
 * Microtones are encoded with MIDI Pitch Bend:
 *  - RPN 0,0 (Pitch Bend Sensitivity) is set to ±2 semitones (400 cents of
 *    travel, ~0.024 cent resolution with 14-bit pitch bend);
 *  - each note is rounded to the nearest semitone and its exact microtonal
 *    residual is written as a pitch bend ("cents of a tone");
 *  - optionally a short 35-cent pitch-bend slide at the note attack produces a
 *    glissando / bending into the exact microtonal pitch.
 *
 * Channels are allocated dynamically (channel 9 = GM drums is skipped) so
 * simultaneous chord tones with different microtonal bends never clash,
 * preserving the seed's polyphonic distribution.
 */

export const MIDI_PPQ = 480
export const MIDI_BEND_RANGE_SEMITONES = 2
const GLISSANDO_CENTS = 35

export interface MicrotonalMidiOptions {
  seed: MidiSeedReference
  tuningCents: number[]
  glissando?: boolean
}

export interface MicrotonalNoteMapping {
  /** Rounded semitone note number written in the MIDI note-on/off. */
  note: number
  /** Remaining microtonal deviation in cents, inside ±200 cents. */
  residualCents: number
  /** 14-bit pitch bend value (8192 = centre). */
  bend: number
  /** Target pitch in fractional semitones from MIDI note 0. */
  targetSemitones: number
}

export function microtonalMidiNote(noteMidi: number, cents: number): MicrotonalNoteMapping {
  const target = noteMidi + cents / 100
  const note = Math.max(0, Math.min(127, Math.round(target)))
  const spanCents = MIDI_BEND_RANGE_SEMITONES * 100
  const residual = Math.max(-spanCents, Math.min(spanCents, (target - note) * 100))
  const bend = Math.max(0, Math.min(16383, Math.round(8192 + (residual / spanCents) * 8192)))
  return {
    note,
    residualCents: Math.round(residual * 1000) / 1000,
    bend,
    targetSemitones: Math.round(target * 1000) / 1000,
  }
}

function ascii(text: string): number[] {
  return Array.from(new TextEncoder().encode(text))
}

function vlq(value: number): number[] {
  let remaining = Math.max(0, Math.floor(value))
  const bytes = [remaining & 0x7f]
  remaining = Math.floor(remaining / 128)
  while (remaining > 0) {
    bytes.unshift((remaining & 0x7f) | 0x80)
    remaining = Math.floor(remaining / 128)
  }
  return bytes
}

function be16(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff]
}

function be32(value: number): number[] {
  return [(value >> 24) & 0xff, (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff]
}

function metaEvent(type: number, data: number[]): number[] {
  return [0xff, type, ...vlq(data.length), ...data]
}

function chunk(id: string, data: number[]): number[] {
  return [...ascii(id), ...be32(data.length), ...data]
}

interface TrackEvent {
  tick: number
  order: number
  bytes: number[]
}

function encodeTrack(events: TrackEvent[]): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick || a.order - b.order)
  const out: number[] = []
  let lastTick = 0
  for (const event of sorted) {
    const tick = Math.max(lastTick, Math.round(event.tick))
    const delta = tick - lastTick
    lastTick = tick
    for (const byte of vlq(delta)) out.push(byte)
    for (const byte of event.bytes) out.push(byte)
  }
  out.push(0x00, 0xff, 0x2f, 0x00)
  return out
}

function concatBytes(parts: number[][]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const output = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    output.set(part, offset)
    offset += part.length
  }
  return output
}

function bendBytes(channel: number, bend: number): number[] {
  return [0xe0 | (channel & 0x0f), bend & 0x7f, (bend >> 7) & 0x7f]
}

function bendValueForCents(cents: number): number {
  const spanCents = MIDI_BEND_RANGE_SEMITONES * 100
  const clamped = Math.max(-spanCents, Math.min(spanCents, cents))
  return Math.max(0, Math.min(16383, Math.round(8192 + (clamped / spanCents) * 8192)))
}

export function exportMicrotonalMidi(options: MicrotonalMidiOptions): Uint8Array {
  const { seed, tuningCents } = options
  const glissando = options.glissando ?? true
  const bpm = Math.max(20, Math.min(300, seed.tempoBpm || 120))
  const ticksPerSecond = (MIDI_PPQ * bpm) / 60
  const conductor: TrackEvent[] = []
  const music: TrackEvent[] = []
  let order = 0

  conductor.push({
    tick: 0,
    order: order++,
    bytes: metaEvent(0x03, ascii('SED · Living Creature · microtonal score')),
  })
  const usPerQuarter = Math.round(60000000 / bpm)
  conductor.push({
    tick: 0,
    order: order++,
    bytes: metaEvent(0x51, [(usPerQuarter >> 16) & 0xff, (usPerQuarter >> 8) & 0xff, usPerQuarter & 0xff]),
  })
  conductor.push({ tick: 0, order: order++, bytes: metaEvent(0x58, [4, 2, 24, 8]) })
  conductor.push({
    tick: 0,
    order: order++,
    bytes: metaEvent(
      0x01,
      ascii(
        `microtonal score: RPN 0,0 pitch bend range ±${MIDI_BEND_RANGE_SEMITONES} semitones; cents via pitch bend; glissando ${glissando ? `on (${GLISSANDO_CENTS} cents)` : 'off'}`,
      ),
    ),
  })

  // 15 melodic channels: skip channel 9 (index 9 = GM percussion).
  const channels = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15]
  for (const channel of channels) {
    // RPN 0,0 = Pitch Bend Sensitivity = ±2 semitones (MSB=2 semitones, LSB=0 cents)
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 101, 0] })
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 100, 0] })
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 6, MIDI_BEND_RANGE_SEMITONES] })
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 38, 0] })
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 101, 127] })
    conductor.push({ tick: 0, order: order++, bytes: [0xb0 | channel, 100, 127] })
    conductor.push({ tick: 0, order: order++, bytes: [0xc0 | channel, 0] })
  }

  music.push({ tick: 0, order: 0, bytes: metaEvent(0x03, ascii('microtonal notes · pitch bend cents · glissando')) })

  const channelEnd = new Map<number, number>()
  let previousMidi = seed.anchorMidi

  seed.notes.forEach((note, index) => {
    const cents = seedNoteCents(seed, index, tuningCents)
    const mapped = microtonalMidiNote(note.midi, cents)
    const startTick = Math.max(0, Math.round(note.time * ticksPerSecond))
    const durationTicks = Math.max(1, Math.round(note.duration * ticksPerSecond))
    const endTick = startTick + durationTicks

    let channel = channels.find((candidate) => (channelEnd.get(candidate) ?? -1) <= startTick)
    if (channel === undefined) {
      channel = channels.reduce((best, candidate) =>
        (channelEnd.get(candidate) ?? 0) < (channelEnd.get(best) ?? 0) ? candidate : best,
      )
    }
    channelEnd.set(channel, endTick)

    const direction = note.midi >= previousMidi ? 1 : -1
    previousMidi = note.midi
    const slideTicks = Math.min(durationTicks, Math.round(Math.min(0.16, note.duration * 0.45) * ticksPerSecond))
    const useGlissando = glissando && slideTicks >= 2
    const scoopResidual = Math.max(
      -(MIDI_BEND_RANGE_SEMITONES * 100),
      Math.min(MIDI_BEND_RANGE_SEMITONES * 100, mapped.residualCents - direction * GLISSANDO_CENTS),
    )

    if (useGlissando) {
      const startBend = bendValueForCents(scoopResidual)
      music.push({ tick: startTick, order: 1, bytes: bendBytes(channel, startBend) })
      music.push({
        tick: startTick,
        order: 2,
        bytes: [0x90 | channel, mapped.note, Math.max(1, Math.min(127, Math.round(note.velocity * 127)))],
      })
      if (startBend !== mapped.bend) {
        const steps = Math.min(12, Math.max(3, Math.round(slideTicks / 10)))
        for (let step = 1; step <= steps; step++) {
          const ratio = step / steps
          const bend = Math.round(startBend + (mapped.bend - startBend) * ratio)
          music.push({
            tick: startTick + Math.max(1, Math.round(slideTicks * ratio)),
            order: 1,
            bytes: bendBytes(channel, bend),
          })
        }
      }
    } else {
      music.push({ tick: startTick, order: 1, bytes: bendBytes(channel, mapped.bend) })
      music.push({
        tick: startTick,
        order: 2,
        bytes: [0x90 | channel, mapped.note, Math.max(1, Math.min(127, Math.round(note.velocity * 127)))],
      })
    }
    music.push({ tick: endTick, order: 0, bytes: [0x80 | channel, mapped.note, 0] })
  })

  const header = [...ascii('MThd'), ...be32(6), ...be16(1), ...be16(2), ...be16(MIDI_PPQ)]
  return concatBytes([header, chunk('MTrk', encodeTrack(conductor)), chunk('MTrk', encodeTrack(music))])
}
