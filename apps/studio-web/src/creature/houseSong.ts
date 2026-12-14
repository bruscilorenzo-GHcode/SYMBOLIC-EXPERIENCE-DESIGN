import { Midi } from '@tonejs/midi'

const BPM = 124
const STEP_SECONDS = 60 / BPM / 4

interface HouseNote {
  midi: number
  velocity: number
  duration: number
}

interface HousePart {
  loopSteps: number
  notes: Map<number, HouseNote[]>
}

async function loadPart(kind: string, track: number): Promise<HousePart> {
  const url = `/styles/AcidJazz/${kind}/AcidJazz_${kind}_track_${String(track).padStart(3, '0')}.mid`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  const midi = new Midi(await response.arrayBuffer())
  const notes = new Map<number, HouseNote[]>()
  let maxStep = 0
  for (const trackItem of midi.tracks) {
    for (const note of trackItem.notes) {
      const step = Math.round(note.time / STEP_SECONDS)
      if (step > 128) continue
      const list = notes.get(step) ?? []
      list.push({ midi: note.midi, velocity: note.velocity, duration: note.duration })
      notes.set(step, list)
      if (step > maxStep) maxStep = step
    }
  }
  return { loopSteps: Math.max(16, Math.min(64, maxStep + 1)), notes }
}

/**
 * House mode: a formal house song built from the SYNTAGMA ASF Acid Jazz stem
 * library (drums, bass, hammond, rhodes) at 124 BPM, with a 16-bar arrangement
 * (intro, full groove, breakdown, full groove). It replaces the creature
 * drums while closed drawn surfaces cover more than half of the screen.
 */
export class HouseSong {
  private parts: HousePart[] = []
  private drums: HousePart | null = null
  private timer: number | null = null
  private step = 0
  private playing = false

  constructor(
    private readonly context: AudioContext,
    private readonly drumBus: AudioNode,
    private readonly melodicBus: AudioNode,
  ) {}

  async load(seed = Math.floor(Math.random() * 6) + 1): Promise<void> {
    const track = Math.max(1, Math.min(6, seed))
    const [drums, bass, hammond, rhodes] = await Promise.all([
      loadPart('drums', track),
      loadPart('bass', track),
      loadPart('hammond', track),
      loadPart('rhodes', track),
    ])
    this.drums = drums
    this.parts = [bass, hammond, rhodes]
  }

  start(): void {
    if (this.playing) return
    this.playing = true
    this.step = 0
    this.timer = window.setInterval(() => this.tick(), STEP_SECONDS * 1000)
  }

  stop(): void {
    this.playing = false
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
  }

  private tick(): void {
    if (!this.playing) return
    const now = this.context.currentTime + 0.02
    const step = this.step
    this.step += 1
    const bar = Math.floor(step / 16) % 16
    const breakdown = bar === 10 || bar === 11
    const intro = bar < 2
    if (this.drums && !breakdown && !intro) {
      const notes = this.drums.notes.get(step % this.drums.loopSteps)
      if (notes) for (const note of notes) this.playDrum(note, now)
    }
    if (this.drums && intro && step % 2 === 0) {
      // light hats in the intro
      this.playDrum({ midi: 42, velocity: 0.4, duration: 0.02 }, now)
    }
    for (const part of this.parts) {
      const notes = part.notes.get(step % part.loopSteps)
      if (notes) for (const note of notes) this.playMelodic(note, now)
    }
  }

  private playDrum(note: HouseNote, now: number): void {
    const level = 0.4 + note.velocity * 0.6
    if (note.midi < 40 || note.midi === 35 || note.midi === 36) {
      const osc = this.context.createOscillator()
      const gain = this.context.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(120, now)
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.12)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.2 * level, now + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
      osc.connect(gain).connect(this.drumBus)
      osc.start(now)
      osc.stop(now + 0.24)
    } else if (note.midi === 38 || note.midi === 40) {
      const source = this.context.createBufferSource()
      const buffer = this.context.createBuffer(1, Math.floor(this.context.sampleRate * 0.08), this.context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      source.buffer = buffer
      const band = this.context.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 1900
      band.Q.value = 1.6
      const gain = this.context.createGain()
      gain.gain.setValueAtTime(0.15 * level, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
      source.connect(band).connect(gain).connect(this.drumBus)
      source.start(now)
    } else {
      const source = this.context.createBufferSource()
      const buffer = this.context.createBuffer(1, Math.floor(this.context.sampleRate * 0.045), this.context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      source.buffer = buffer
      const high = this.context.createBiquadFilter()
      high.type = 'highpass'
      high.frequency.value = 6500
      const gain = this.context.createGain()
      gain.gain.setValueAtTime(0.07 * level, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
      source.connect(high).connect(gain).connect(this.drumBus)
      source.start(now)
    }
  }

  private playMelodic(note: HouseNote, now: number): void {
    const hz = 440 * 2 ** ((note.midi - 69) / 12)
    const osc = this.context.createOscillator()
    const gain = this.context.createGain()
    const filter = this.context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 750
    filter.Q.value = 0.8
    osc.type = note.midi < 55 ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(hz, now)
    const duration = Math.max(0.08, Math.min(note.duration, 0.6))
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime((note.midi < 55 ? 0.085 : 0.05) * (0.4 + note.velocity * 0.6), now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(filter).connect(gain).connect(this.melodicBus)
    osc.start(now)
    osc.stop(now + duration + 0.05)
  }
}
