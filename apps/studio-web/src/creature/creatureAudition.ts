import type { CreatureSoundMapping, TouchRegionId } from '@aura-spec/creature'
import { DRUM_BOOST_GAIN, MIX_BANDS, PATCH_SOLO_GAIN, spectralGainWeight, type MixGains } from './mixBalance'
import { generatePercussivePattern, type PercussionStyle } from '@aura-spec/creature'
import { HouseSong } from './houseSong'
import { seedNoteCents, seedNoteFrequency, type MidiSeedReference, type SeedNote } from './midiSeed'

const MAX_VOICES = 8

/**
 * Microtonal creature audition. Sustained voices are tuned in cents, not in a
 * scale: no harmonic mandate, only continuity and drift. The percussion stays
 * minimal, tech-glitch and house-oriented (118–126 BPM), and glitch bursts
 * follow the irritability of the tissue.
 */
export class CreatureAudition {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private voices: OscillatorNode[] = []
  private voiceGains: GainNode[] = []
  private breathLfo: OscillatorNode | null = null
  private breathDepth: GainNode | null = null
  private musicGain: GainNode | null = null
  private glitchTimer: number | null = null
  private accentTimer: number | null = null
  private clusterTimer: number | null = null
  private currentAccentRate = 0
  private currentClusterRate = 0
  private patches = new Map<number, { osc: OscillatorNode; gain: GainNode; timer: number }>()
  private patterns = new Map<number, { instruments: Uint8Array; notes: Float32Array; offset: number }>()
  private spectralOscs: OscillatorNode[] = []
  private spectralGains: GainNode[] = []
  private spectralTimer: number | null = null
  private wanderTimer: number | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private noiseGain: GainNode | null = null
  private noiseFilter: BiquadFilterNode | null = null
  private wave: PeriodicWave | null = null
  private waveKey = ''
  private lowGain: GainNode | null = null
  private midGain: GainNode | null = null
  private highGain: GainNode | null = null
  private autoGain: GainNode | null = null
  private patchBus: GainNode | null = null
  private drumBus: GainNode | null = null
  private house: HouseSong | null = null
  private houseActive = false
  private pulseGain: GainNode | null = null
  private pulseLfo: OscillatorNode | null = null
  private pulseDepthGain: GainNode | null = null
  private jumpTimer: number | null = null
  private autoVolumeTimer: number | null = null
  private autoVolumeEnabled = false
  private recordDest: MediaStreamAudioDestinationNode | null = null
  private recordSource: AudioNode | null = null
  private captureNode: AudioWorkletNode | ScriptProcessorNode | null = null
  private captureSink: GainNode | null = null
  private captureLeft: Float32Array[] = []
  private captureRight: Float32Array[] = []
  private captureSampleRate = 48000
  private captureWorkletReady = false
  private drumTimer: number | null = null
  private drumStep = 0
  private mapping: CreatureSoundMapping | null = null
  private currentTempo = 0
  private playing = false
  private seed: MidiSeedReference | null = null
  private seedTimer: number | null = null
  private seedNextLoop = 0
  private seedOscs: OscillatorNode[] = []

  get isPlaying(): boolean {
    return this.playing
  }

  /** Clean audible marker between living-function cycles. */
  functionTransition(): void {
    if (!this.playing || !this.context || !this.musicGain) return
    const context = this.context
    const now = context.currentTime
    const osc = context.createOscillator()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(1800, now + 0.16)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(600, now)
    filter.frequency.exponentialRampToValueAtTime(3500, now + 0.16)
    filter.Q.value = 2
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.035, now + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    osc.connect(filter).connect(gain).connect(this.musicGain)
    osc.start(now)
    osc.stop(now + 0.26)
    // clean cut: brief dip and drum-grid phase reset
    this.musicGain.gain.setTargetAtTime(0.25, now, 0.02)
    this.musicGain.gain.setTargetAtTime(1, now + 0.12, 0.06)
    this.drumStep = 0
    if (this.drumTimer !== null) {
      window.clearInterval(this.drumTimer)
      this.drumTimer = null
    }
    this.scheduleDrums()
    if (this.mapping) this.apply(this.mapping)
  }

  private scheduleJumps(): void {
    if (!this.playing || !this.context) return
    const jumpiness = this.mapping?.jumpiness ?? 0
    if (jumpiness > 0.25) this.playJump(jumpiness)
    const interval = jumpiness > 0.25 ? 650 + Math.random() * 1300 : 1600 + Math.random() * 1600
    this.jumpTimer = window.setTimeout(() => this.scheduleJumps(), interval)
  }

  /** Sudden, formal, aggressive jump (eating): abrupt hit + sharp stab. */
  private playJump(strength: number): void {
    if (!this.context || !this.mapping) return
    const context = this.context
    const now = context.currentTime
    const level = 0.5 + strength * 0.5
    // abrupt low thud on the drum bus
    const thud = context.createOscillator()
    const thudGain = context.createGain()
    thud.type = 'sine'
    thud.frequency.setValueAtTime(150, now)
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.09)
    thudGain.gain.setValueAtTime(0.0001, now)
    thudGain.gain.linearRampToValueAtTime(0.16 * level, now + 0.004)
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    thud.connect(thudGain).connect(this.drumBus ?? this.master ?? context.destination)
    thud.start(now)
    thud.stop(now + 0.22)
    // sharp formal stab on the melodic bus
    const tuning = this.mapping.tuningCents
    const cents = tuning[Math.floor(Math.random() * Math.max(1, tuning.length))] ?? 0
    const stab = context.createOscillator()
    const stabGain = context.createGain()
    const filter = context.createBiquadFilter()
    stab.type = 'sawtooth'
    stab.frequency.setValueAtTime(this.mapping.baseHz * 2 * 2 ** (cents / 1200), now)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(2200, now)
    filter.Q.value = 2.5
    stabGain.gain.setValueAtTime(0.0001, now)
    stabGain.gain.linearRampToValueAtTime(0.045 * level, now + 0.005)
    stabGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1)
    stab.connect(filter).connect(stabGain).connect(this.musicGain ?? context.destination)
    stab.start(now)
    stab.stop(now + 0.14)
  }

  /** Formal HOUSE song from SYNTAGMA AcidJazz when closed shapes cover >50%. */
  async setHouseMode(active: boolean): Promise<void> {
    if (!active) {
      this.house?.stop()
      this.house = null
      document.documentElement.dataset.creatureHouse = 'off'
      if (this.houseActive) {
        this.houseActive = false
        if (this.mapping) this.apply(this.mapping)
      }
      return
    }
    if (!this.playing || !this.context || !this.drumBus || !this.musicGain || this.houseActive) return
    try {
      const song = new HouseSong(this.context, this.drumBus, this.musicGain)
      await song.load()
      if (!this.playing) return
      song.start()
      this.house = song
      this.houseActive = true
      document.documentElement.dataset.creatureHouse = 'on'
      if (this.mapping) this.apply(this.mapping)
    } catch (error) {
      document.documentElement.dataset.creatureHouse = 'error'
      console.warn('[CreatureAudition] house mode unavailable', error)
    }
  }

  /**
   * MIDI generative seed: the structural reference (rhythm, pitch contour and
   * polyphonic distribution) is followed note by note, tuned microtonally with
   * the creature's tuning cents. Passing null removes the seed.
   */
  setMidiSeed(seed: MidiSeedReference | null): void {
    this.stopSeedLoop()
    this.seed = seed
    if (this.playing && seed) this.startSeedLoop()
  }

  private stopSeedLoop(): void {
    if (this.seedTimer !== null) {
      window.clearInterval(this.seedTimer)
      this.seedTimer = null
    }
    const now = this.context?.currentTime ?? 0
    for (const osc of this.seedOscs) {
      try {
        osc.stop(now)
      } catch {
        // already stopped
      }
    }
    this.seedOscs = []
  }

  private startSeedLoop(): void {
    if (!this.playing || !this.context || !this.seed || this.seedTimer !== null) return
    this.seedNextLoop = this.context.currentTime + 0.08
    const tick = (): void => {
      const seed = this.seed
      const context = this.context
      const mapping = this.mapping
      if (!seed || !context || !mapping || !this.playing) return
      const loopDuration = Math.max(0.5, seed.duration)
      const horizon = context.currentTime + 1.6
      let guard = 0
      while (this.seedNextLoop < horizon && guard < 8) {
        guard += 1
        const loopStart = this.seedNextLoop
        seed.notes.forEach((note, index) => {
          const when = loopStart + note.time
          if (when < context.currentTime - 0.05) return
          this.scheduleSeedNote(note, when, seed, mapping, index)
        })
        this.seedNextLoop += loopDuration
      }
    }
    tick()
    this.seedTimer = window.setInterval(tick, 240)
  }

  private scheduleSeedNote(
    note: SeedNote,
    when: number,
    seed: MidiSeedReference,
    mapping: CreatureSoundMapping,
    noteIndex: number,
  ): void {
    if (!this.context || !this.musicGain) return
    const context = this.context
    const tuning = mapping.tuningCents.length > 0 ? mapping.tuningCents : [0]
    const cents = seedNoteCents(seed, noteIndex, tuning)
    const hz = seedNoteFrequency(note.midi, seed.anchorMidi, mapping.baseHz, cents)
    const osc = context.createOscillator()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    osc.type = note.midi < seed.anchorMidi - 10 ? 'triangle' : note.midi > seed.anchorMidi + 12 ? 'sawtooth' : 'sine'
    osc.frequency.setValueAtTime(hz, when)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(Math.min(7000, Math.max(500, hz * 4.5 + mapping.drumIntensity * 700)), when)
    filter.Q.value = 0.8
    const duration = Math.max(0.06, Math.min(note.duration, 3.2))
    const polyphony = Math.max(1, Math.min(8, seed.polyphony.max || 1))
    const level = (0.034 + note.velocity * 0.05) / Math.sqrt(polyphony)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.linearRampToValueAtTime(level, when + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, duration))
    osc.connect(filter).connect(gain).connect(this.musicGain)
    osc.start(when)
    osc.stop(when + duration + 0.06)
    this.seedOscs.push(osc)
    osc.addEventListener('ended', () => {
      const index = this.seedOscs.indexOf(osc)
      if (index >= 0) this.seedOscs.splice(index, 1)
      try {
        osc.disconnect()
        filter.disconnect()
        gain.disconnect()
      } catch {
        // context already closed
      }
    })
  }

  /** User-controlled spectral mix, in dB (LOW / MID / HIGH). */
  setMix(mix: MixGains): void {
    if (!this.context) return
    const now = this.context.currentTime
    const clamp = (value: number): number => Math.max(0, Math.min(2, value))
    this.lowGain?.gain.setTargetAtTime(clamp(mix.low), now, 0.15)
    this.midGain?.gain.setTargetAtTime(clamp(mix.mid), now, 0.15)
    this.highGain?.gain.setTargetAtTime(clamp(mix.high), now, 0.15)
    document.documentElement.dataset.creatureMix = JSON.stringify({ low: clamp(mix.low), mid: clamp(mix.mid), high: clamp(mix.high) })
  }

  /** Automatic mode: more varied loudness swells, irregular in time. */
  setAutoVolume(enabled: boolean): void {
    this.autoVolumeEnabled = enabled
    if (this.autoVolumeTimer !== null) window.clearTimeout(this.autoVolumeTimer)
    if (this.jumpTimer !== null) window.clearTimeout(this.jumpTimer)
    this.autoVolumeTimer = null
    this.jumpTimer = null
    this.scheduleAutoVolume()
  }

  private scheduleAutoVolume(): void {
    if (!this.playing || !this.context || !this.autoGain) return
    const context = this.context
    const enabled = this.autoVolumeEnabled
    const low = enabled ? 0.35 : 0.78
    const high = enabled ? 1 : 0.98
    const target = low + Math.random() * (high - low)
    this.autoGain.gain.setTargetAtTime(target, context.currentTime, 0.8 + Math.random() * 2.2)
    document.documentElement.dataset.creatureAutoGain = target.toFixed(2)
    const interval = enabled ? 1200 + Math.random() * 2200 : 7000 + Math.random() * 9000
    this.autoVolumeTimer = window.setTimeout(() => this.scheduleAutoVolume(), interval)
  }

  /** Audio stream for session recording (post master gain). */
  getStream(): MediaStream | null {
    return this.recordDest?.stream ?? null
  }

  /**
   * Lossless PCM capture of the audible output (post master gain and
   * compressor) for lossless capture (MP3 encoding). Uses an AudioWorklet when available and
   * falls back to a ScriptProcessor. Returns the sample rate and channel count.
   */
  async startPcmCapture(): Promise<{ sampleRate: number; channels: number } | null> {
    const context = this.context
    const source = this.recordSource
    if (!context || !source) return null
    this.cancelPcmCapture()
    this.captureLeft = []
    this.captureRight = []
    this.captureSampleRate = context.sampleRate
    const sink = context.createGain()
    sink.gain.value = 0
    sink.connect(context.destination)
    this.captureSink = sink
    let node: AudioWorkletNode | ScriptProcessorNode | null = null
    if (context.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      try {
        if (!this.captureWorkletReady) {
          const code = `class CreaturePcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.capacity = 8192
    this.left = new Float32Array(this.capacity)
    this.right = new Float32Array(this.capacity)
    this.offset = 0
    this.port.onmessage = (event) => {
      if (event.data && event.data.flush) this.flush()
    }
  }
  flush() {
    if (this.offset === 0) return
    const left = this.left.slice(0, this.offset)
    const right = this.right.slice(0, this.offset)
    this.port.postMessage({ left, right }, [left.buffer, right.buffer])
    this.offset = 0
  }
  process(inputs) {
    const input = inputs[0]
    const l = input && input[0]
    if (l && l.length > 0) {
      const r = input[1] ?? l
      let written = 0
      while (written < l.length) {
        const space = this.capacity - this.offset
        const take = Math.min(space, l.length - written)
        this.left.set(l.subarray(written, written + take), this.offset)
        this.right.set(r.subarray(written, written + take), this.offset)
        this.offset += take
        written += take
        if (this.offset >= this.capacity) this.flush()
      }
    }
    return true
  }
}
registerProcessor('creature-pcm-capture', CreaturePcmCaptureProcessor);`
          const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }))
          await context.audioWorklet.addModule(url)
          URL.revokeObjectURL(url)
          this.captureWorkletReady = true
        }
        const worklet = new AudioWorkletNode(context, 'creature-pcm-capture', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 2,
          channelCountMode: 'explicit',
          channelInterpretation: 'speakers',
        })
        worklet.port.onmessage = (event: MessageEvent) => {
          const data = event.data as { left?: Float32Array; right?: Float32Array }
          if (data.left && data.left.length > 0) this.captureLeft.push(data.left)
          if (data.right && data.right.length > 0) this.captureRight.push(data.right)
        }
        node = worklet
      } catch {
        node = null
      }
    }
    if (!node) {
      const processor = context.createScriptProcessor(4096, 2, 2)
      processor.onaudioprocess = (event) => {
        const left = event.inputBuffer.getChannelData(0)
        const right = event.inputBuffer.numberOfChannels > 1 ? event.inputBuffer.getChannelData(1) : left
        this.captureLeft.push(new Float32Array(left))
        this.captureRight.push(new Float32Array(right))
      }
      node = processor
    }
    try {
      source.connect(node)
      node.connect(sink)
    } catch {
      this.cancelPcmCapture()
      return null
    }
    this.captureNode = node
    return { sampleRate: context.sampleRate, channels: 2 }
  }

  /** Stop the PCM capture and return planar channels ready for MP3 encoding. */
  async stopPcmCapture(): Promise<{ sampleRate: number; channels: Float32Array[] } | null> {
    if (!this.captureNode) return null
    if (this.captureNode instanceof AudioWorkletNode) {
      try {
        this.captureNode.port.postMessage({ flush: true })
      } catch {
        // flush is best effort
      }
      await new Promise((resolve) => window.setTimeout(resolve, 60))
    }
    try {
      this.recordSource?.disconnect(this.captureNode)
    } catch {
      // already disconnected
    }
    try {
      this.captureNode.disconnect()
    } catch {
      // already disconnected
    }
    if (this.captureNode instanceof AudioWorkletNode) this.captureNode.port.onmessage = null
    this.captureNode = null
    try {
      this.captureSink?.disconnect()
    } catch {
      // already disconnected
    }
    this.captureSink = null
    const totalLeft = this.captureLeft.reduce((sum, chunk) => sum + chunk.length, 0)
    const rightChunks = this.captureRight.length > 0 ? this.captureRight : this.captureLeft
    const totalRight = rightChunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const frames = Math.min(totalLeft, totalRight)
    const leftChunks = this.captureLeft
    this.captureLeft = []
    this.captureRight = []
    if (frames <= 0) return null
    const left = new Float32Array(frames)
    const right = new Float32Array(frames)
    let offset = 0
    for (const chunk of leftChunks) {
      if (offset >= frames) break
      const take = Math.min(chunk.length, frames - offset)
      left.set(chunk.subarray(0, take), offset)
      offset += take
    }
    offset = 0
    for (const chunk of rightChunks) {
      if (offset >= frames) break
      const take = Math.min(chunk.length, frames - offset)
      right.set(chunk.subarray(0, take), offset)
      offset += take
    }
    return { sampleRate: this.captureSampleRate, channels: [left, right] }
  }

  cancelPcmCapture(): void {
    if (this.captureNode) {
      try {
        this.recordSource?.disconnect(this.captureNode)
      } catch {
        // ignore
      }
      try {
        this.captureNode.disconnect()
      } catch {
        // ignore
      }
      if (this.captureNode instanceof AudioWorkletNode) this.captureNode.port.onmessage = null
    }
    this.captureNode = null
    try {
      this.captureSink?.disconnect()
    } catch {
      // ignore
    }
    this.captureSink = null
    this.captureLeft = []
    this.captureRight = []
  }

  async start(mapping: CreatureSoundMapping): Promise<void> {
    if (this.playing) {
      this.update(mapping)
      return
    }
    const context = new AudioContext()
    await context.resume()
    const master = context.createGain()
    master.gain.value = 0
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.knee.value = 10
    compressor.ratio.value = 4
    compressor.attack.value = 0.005
    compressor.release.value = 0.2
    master.connect(compressor)
    compressor.connect(context.destination)
    const autoGain = context.createGain()
    autoGain.gain.value = 1
    autoGain.connect(master)

    // Three-band split for the musical timbres (0 = band fully muted).
    const lowFilter = context.createBiquadFilter()
    lowFilter.type = 'lowpass'
    lowFilter.frequency.value = MIX_BANDS.lowCrossoverHz
    lowFilter.Q.value = 0.7
    const midHigh = context.createBiquadFilter()
    midHigh.type = 'highpass'
    midHigh.frequency.value = MIX_BANDS.lowCrossoverHz
    midHigh.Q.value = 0.7
    const midLow = context.createBiquadFilter()
    midLow.type = 'lowpass'
    midLow.frequency.value = MIX_BANDS.highCrossoverHz
    midLow.Q.value = 0.7
    const highFilter = context.createBiquadFilter()
    highFilter.type = 'highpass'
    highFilter.frequency.value = MIX_BANDS.highCrossoverHz
    highFilter.Q.value = 0.7
    const lowGain = context.createGain()
    lowGain.gain.value = MIX_BANDS.defaultGains.low
    const midGain = context.createGain()
    midGain.gain.value = MIX_BANDS.defaultGains.mid
    const highGain = context.createGain()
    highGain.gain.value = MIX_BANDS.defaultGains.high
    const musicBus = context.createGain()
    musicBus.gain.value = 1
    lowFilter.connect(lowGain).connect(musicBus)
    midHigh.connect(midLow).connect(midGain).connect(musicBus)
    highFilter.connect(highGain).connect(musicBus)
    musicBus.connect(autoGain)

    // The drumming bypasses the mix EQ and sits +3 dB above every other
    // timbre, so it always stays clearly audible.
    const drumBus = context.createGain()
    drumBus.gain.value = DRUM_BOOST_GAIN
    drumBus.connect(autoGain)
    this.drumBus = drumBus
    document.documentElement.dataset.creatureDrumBoost = (20 * Math.log10(drumBus.gain.value)).toFixed(1)
    this.lowGain = lowGain
    this.midGain = midGain
    this.highGain = highGain
    this.autoGain = autoGain

    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 800
    filter.Q.value = 1.1
    const musicGain = context.createGain()
    musicGain.gain.value = 1
    filter.connect(musicGain)
    const pulseGain = context.createGain()
    pulseGain.gain.value = 1
    musicGain.connect(pulseGain)
    pulseGain.connect(lowFilter)
    pulseGain.connect(midHigh)
    pulseGain.connect(highFilter)
    const pulseLfo = context.createOscillator()
    pulseLfo.type = 'sine'
    pulseLfo.frequency.value = 2
    const pulseDepthGain = context.createGain()
    pulseDepthGain.gain.value = 0
    pulseLfo.connect(pulseDepthGain).connect(pulseGain.gain)
    pulseLfo.start()
    this.pulseGain = pulseGain
    this.pulseLfo = pulseLfo
    this.pulseDepthGain = pulseDepthGain
    const patchBus = context.createGain()
    patchBus.gain.value = PATCH_SOLO_GAIN
    patchBus.connect(musicGain)
    this.patchBus = patchBus
    const recordDest = context.createMediaStreamDestination()
    compressor.connect(recordDest)
    this.recordDest = recordDest
    this.recordSource = compressor
    this.captureWorkletReady = false

    for (let index = 0; index < MAX_VOICES; index++) {
      const voice = context.createOscillator()
      voice.type = index % 3 === 0 ? 'triangle' : 'sine'
      const gain = context.createGain()
      gain.gain.value = 0
      voice.connect(gain).connect(filter)
      voice.start()
      this.voices.push(voice)
      this.voiceGains.push(gain)
    }

    const lfo = context.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 1 / Math.max(4, mapping.breathSeconds)
    const depth = context.createGain()
    depth.gain.value = 120
    lfo.connect(depth).connect(filter.frequency)
    lfo.start()
    this.breathLfo = lfo
    this.breathDepth = depth

    this.context = context
    this.master = master
    this.filter = filter
    this.musicGain = musicGain
    this.playing = true
    this.currentTempo = mapping.tempoBpm
    this.apply(mapping)
    if (this.seed) this.startSeedLoop()
    master.gain.linearRampToValueAtTime(0.7, context.currentTime + 1.8)
    // Spectral bank: extra microtonal partials that colour the field and
    // wander continuously, so the spectrum never settles.
    for (let index = 0; index < 6; index++) {
      const osc = context.createOscillator()
      osc.type = index % 2 === 0 ? 'sine' : 'triangle'
      const gain = context.createGain()
      gain.gain.value = 0
      osc.connect(gain).connect(filter)
      osc.start()
      this.spectralOscs.push(osc)
      this.spectralGains.push(gain)
    }
    // Minimal, slow spectral drift: tiny moves every 20–45 s, never a
    // periodic LFO and never a fixed frequency zone.
    const spectralDrift = (): void => {
      if (!this.playing || !this.context) return
      const now = this.context.currentTime
      this.spectralOscs.forEach((osc) => {
        const shift = 2 ** (((Math.random() * 2 - 1) * 30) / 1200)
        osc.frequency.setTargetAtTime(Math.max(20, Math.min(9000, osc.frequency.value * shift)), now, 2.5 + Math.random() * 3)
      })
      if (this.noiseFilter) {
        this.noiseFilter.frequency.setTargetAtTime(Math.max(300, Math.min(6000, this.noiseFilter.frequency.value * (0.9 + Math.random() * 0.2))), now, 3)
      }
      this.spectralTimer = window.setTimeout(spectralDrift, 20000 + Math.random() * 25000)
    }
    spectralDrift()

    // continuous noise layer of the creature
    const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const noiseData = noiseBuffer.getChannelData(0)
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1
    const noise = context.createBufferSource()
    noise.buffer = noiseBuffer
    noise.loop = true
    const noiseFilter = context.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 1200
    noiseFilter.Q.value = 1.2
    const noiseGain = context.createGain()
    noiseGain.gain.value = 0
    noise.connect(noiseFilter).connect(noiseGain).connect(filter)
    noise.start()
    this.noiseSource = noise
    this.noiseFilter = noiseFilter
    this.noiseGain = noiseGain

    // Never settle a frequency zone: random microtonal jumps, no pattern.
    // Slow microtonal drift over minutes; only manual disruption is fast.
    const wander = (): void => {
      if (!this.playing || !this.context) return
      const now = this.context.currentTime
      if (this.voices.length > 0) {
        const voice = this.voices[Math.floor(Math.random() * this.voices.length)]!
        const cents = (Math.random() * 2 - 1) * (Math.random() < 0.1 ? 90 : 22)
        voice.frequency.setTargetAtTime(
          Math.max(25, Math.min(6000, voice.frequency.value * 2 ** (cents / 1200))),
          now,
          1.4 + Math.random() * 2.2,
        )
      }
      this.wanderTimer = window.setTimeout(wander, 15000 + Math.random() * 20000)
    }
    wander()
    this.scheduleGlitch()
    this.scheduleAccent()
    this.scheduleClusters()
    this.scheduleDrums()
    this.scheduleJumps()
  }

  /**
   * A performance gesture: an immediate disruptive burst of microtonal stabs
   * and noise. Called when the performer clicks an organ in the habitat.
   */
  disrupt(level = 1, region?: TouchRegionId): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const context = this.context
    const mapping = this.mapping
    // Two disruptions are never the same: random intensity, count, pitches
    // (microtonal, not on the semitone grid), timing and envelopes.
    const strength = Math.min(1, Math.max(0.3, (0.4 + Math.random() * 0.6) * level))
    const now = context.currentTime
    const pitchScale = region === 'core' ? 0.7 : region === 'membrane' ? 1 : region === 'outgrowth' ? 1.4 : region === 'field' ? 1.7 : 1
    const count = (region === 'core' ? 4 : region === 'outgrowth' ? 7 : 3) + Math.round(Math.random() * 8)
    for (let i = 0; i < count; i++) {
      const cents = Math.random() * 1200
      const octave = 1 + Math.floor(Math.random() * 4)
      const hz = mapping.baseHz * octave * pitchScale * 2 ** (cents / 1200)
      const osc = context.createOscillator()
      const gain = context.createGain()
      const band = context.createBiquadFilter()
      band.type = 'bandpass'
      const start = now + Math.random() * 0.28
      band.frequency.setValueAtTime((900 + Math.random() * 5200) / pitchScale, start)
      band.frequency.exponentialRampToValueAtTime((300 + Math.random() * 2000) * pitchScale, start + 0.06 + Math.random() * 0.16)
      band.Q.value = 2 + Math.random() * 8
      osc.type = Math.random() > 0.5 ? 'square' : Math.random() > 0.5 ? 'triangle' : 'sawtooth'
      osc.frequency.setValueAtTime(hz, start)
      const gainLevel = 0.015 + Math.random() * (0.02 + strength * 0.09)
      const decay = 0.03 + Math.random() * 0.16
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(gainLevel, start + 0.003 + Math.random() * 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.02 + decay)
      osc.connect(band).connect(gain).connect(this.musicGain)
      osc.start(start)
      osc.stop(start + 0.04 + decay + 0.05)
    }
    const noise = context.createBufferSource()
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.18), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
    noise.buffer = buffer
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = (900 + Math.random() * 2600) * pitchScale
    band.Q.value = 2
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.03 + strength * 0.05, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    noise.connect(band).connect(gain).connect(this.musicGain)
    noise.start(now)
    this.filter?.frequency.setTargetAtTime((500 + strength * 1400) / pitchScale, now, 0.05)
  }

  /**
   * A closed drawn shape becomes a recognisable rhythmic pattern layered over
   * the base drumming: a 16-step microtonal loop generated from its seed.
   */
  startPattern(id: number, seed: number, style?: PercussionStyle): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const fallback: PercussionStyle = {
      growth: this.mapping.variation,
      tissue: this.mapping.spectral,
      irritability: this.mapping.stab,
      pulse: this.mapping.drumIntensity,
      metabolism: this.mapping.energy,
      symbiosis: Math.min(1, this.mapping.voiceCount / 8),
    }
    const pattern = generatePercussivePattern(style ?? fallback, seed)
    this.patterns.set(id, pattern)
    document.documentElement.dataset.creaturePatterns = String(this.patterns.size)
    document.documentElement.dataset.creaturePatternDensity = String(pattern.instruments.filter((value) => value > 0).length)
  }

  stopPattern(id: number): void {
    this.patterns.delete(id)
    document.documentElement.dataset.creaturePatterns = String(this.patterns.size)
  }

  restartPattern(id: number, style?: PercussionStyle): void {
    const pattern = this.patterns.get(id)
    if (!pattern) return
    this.patterns.delete(id)
    this.startPattern(id, Date.now(), style)
  }

  spawn(): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const context = this.context
    const now = context.currentTime
    const tuning = this.mapping.tuningCents
    for (let i = 0; i < 2; i++) {
      const cents = tuning[Math.floor(Math.random() * Math.max(1, tuning.length))] ?? 0
      const hz = this.mapping.baseHz * (2 + i) * 2 ** (cents / 1200)
      const osc = context.createOscillator()
      const gain = context.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(hz * 0.8, now + i * 0.05)
      osc.frequency.exponentialRampToValueAtTime(hz * 1.6, now + i * 0.05 + 0.12)
      gain.gain.setValueAtTime(0.0001, now + i * 0.05)
      gain.gain.linearRampToValueAtTime(0.02, now + i * 0.05 + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.16)
      osc.connect(gain).connect(this.musicGain)
      osc.start(now + i * 0.05)
      osc.stop(now + i * 0.05 + 0.2)
    }
  }

  /**
   * A drawn line between two objects becomes a continuous microtonal voice,
   * its pitch drifting randomly and continuously until the line is cleared.
   */
  startPatch(id: number): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    if (this.patches.has(id)) return
    const context = this.context
    const mapping = this.mapping
    const osc = context.createOscillator()
    osc.type = Math.random() > 0.5 ? 'sine' : 'triangle'
    const cents = Math.random() * 1200
    const octave = 1.5 + Math.random() * 3
    osc.frequency.value = mapping.baseHz * octave * 2 ** (cents / 1200)
    const gain = context.createGain()
    gain.gain.value = 0
    osc.connect(gain).connect(this.patchBus ?? this.musicGain)
    osc.start()
    gain.gain.linearRampToValueAtTime(0.018 + Math.random() * 0.035, context.currentTime + 0.5)
    const timer = window.setInterval(() => {
      if (!this.context || !this.patches.has(id)) return
      const t = this.context.currentTime
      const step = 2 ** ((Math.random() * 500 - 250) / 1200)
      osc.frequency.setTargetAtTime(Math.max(20, Math.min(9000, osc.frequency.value * step)), t, 0.12)
    }, 320 + Math.random() * 520)
    this.patches.set(id, { osc, gain, timer })
  }

  stopPatch(id: number): void {
    const patch = this.patches.get(id)
    if (!patch || !this.context) return
    patch.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.12)
    window.clearInterval(patch.timer)
    window.setTimeout(() => {
      try {
        patch.osc.stop()
      } catch {
        // already stopped
      }
    }, 400)
    this.patches.delete(id)
  }

  stopAllPatches(): void {
    for (const id of [...this.patches.keys()]) this.stopPatch(id)
    this.patterns.clear()
    document.documentElement.dataset.creaturePatterns = '0'
  }

  update(mapping: CreatureSoundMapping): void {
    if (!this.playing) return
    this.apply(mapping)
    const context = this.context
    if (context && this.breathLfo && this.breathDepth) {
      this.breathLfo.frequency.setTargetAtTime(1 / Math.max(4, mapping.breathSeconds), context.currentTime, 0.6)
      const stability = mapping.droneStability
      this.breathDepth.gain.setTargetAtTime((80 + mapping.drumIntensity * 160) * (1 - stability * 0.65), context.currentTime, 0.8)
      // The grid must not restart on every mapping update: only reschedule
      // when the tempo really changes.
      if (Math.abs(mapping.tempoBpm - this.currentTempo) >= 1) {
        if (this.drumTimer !== null) {
          window.clearInterval(this.drumTimer)
          this.drumTimer = null
        }
        this.currentTempo = mapping.tempoBpm
        this.scheduleDrums()
      }
      // Accents follow the function character: restart only on a real change.
      if (Math.abs(mapping.accentRate - this.currentAccentRate) >= 0.12) {
        if (this.accentTimer !== null) window.clearTimeout(this.accentTimer)
        this.accentTimer = null
        this.currentAccentRate = mapping.accentRate
        this.scheduleAccent()
      }
      // Mobility clusters: stabs fire in bursts, not as a steady line.
      if (Math.abs(mapping.clusterRate - this.currentClusterRate) >= 0.25) {
        if (this.clusterTimer !== null) window.clearTimeout(this.clusterTimer)
        this.clusterTimer = null
        this.currentClusterRate = mapping.clusterRate
        this.scheduleClusters()
      }
    }
  }

  stop(): void {
    if (!this.context) return
    const context = this.context
    this.cancelPcmCapture()
    this.stopSeedLoop()
    this.playing = false
    if (this.glitchTimer !== null) window.clearTimeout(this.glitchTimer)
    if (this.accentTimer !== null) window.clearTimeout(this.accentTimer)
    if (this.clusterTimer !== null) window.clearTimeout(this.clusterTimer)
    if (this.spectralTimer !== null) window.clearInterval(this.spectralTimer)
    if (this.wanderTimer !== null) window.clearTimeout(this.wanderTimer)
    if (this.autoVolumeTimer !== null) window.clearTimeout(this.autoVolumeTimer)
    if (this.jumpTimer !== null) window.clearTimeout(this.jumpTimer)
    this.autoVolumeTimer = null
    this.jumpTimer = null
    this.spectralTimer = null
    this.wanderTimer = null
    this.stopAllPatches()
    if (this.drumTimer !== null) window.clearInterval(this.drumTimer)
    this.glitchTimer = null
    this.accentTimer = null
    this.clusterTimer = null
    this.drumTimer = null
    this.master?.gain.setTargetAtTime(0, context.currentTime, 0.2)
    const voices = this.voices
    const spectral = this.spectralOscs
    const noise = this.noiseSource
    const lfo = this.breathLfo
    const pulseLfo = this.pulseLfo
    window.setTimeout(() => {
      for (const voice of [...voices, ...spectral]) {
        try {
          voice.stop()
        } catch {
          // already stopped
        }
      }
      try {
        noise?.stop()
      } catch {
        // already stopped
      }
      try {
        pulseLfo?.stop()
      } catch {
        // already stopped
      }
      try {
        lfo?.stop()
      } catch {
        // already stopped
      }
      void context.close()
    }, 500)
    this.context = null
    this.master = null
    this.filter = null
    this.musicGain = null
    this.drumStep = 0
    this.voices = []
    this.voiceGains = []
    this.spectralOscs = []
    this.spectralGains = []
    this.noiseSource = null
    this.noiseGain = null
    this.noiseFilter = null
    this.wave = null
    this.waveKey = ''
    this.lowGain = null
    this.midGain = null
    this.highGain = null
    this.pulseGain = null
    this.pulseLfo = null
    this.pulseDepthGain = null
    this.autoGain = null
    this.patchBus = null
    this.drumBus = null
    this.recordDest = null
    this.recordSource = null
    this.captureWorkletReady = false
    this.breathLfo = null
    this.breathDepth = null
    this.mapping = null
  }

  private apply(mapping: CreatureSoundMapping): void {
    const context = this.context
    if (!context || !this.filter) return
    const now = context.currentTime
    this.mapping = mapping
    const tuning = mapping.tuningCents.length > 0 ? mapping.tuningCents : [0]
    this.voices.forEach((voice, index) => {
      const active = index < mapping.voiceCount
      const cents = tuning[index % tuning.length] ?? 0
      const hz = mapping.baseHz * 2 ** (cents / 1200)
      voice.frequency.setTargetAtTime(hz, now, 0.4)
      voice.detune.setTargetAtTime(0, now, 0.4)
      const gain = this.voiceGains[index]
      // Stable drones (sleeping) fade in and hold; busy bodies move faster.
      const smooth = mapping.droneStability > 0.7 ? 2.4 : 0.6
      gain?.gain.setTargetAtTime(active ? (this.houseActive ? 0.03 : 0.16) / mapping.voiceCount : 0, now, smooth)
    })
    const filterSmooth = mapping.droneStability > 0.7 ? 2.0 : 0.6
    this.filter.frequency.setTargetAtTime(450 + mapping.drumIntensity * 900 + mapping.voiceCount * 60, now, filterSmooth)
    const pulseDepth = Math.max(0, Math.min(1, mapping.pulseDepth))
    this.pulseLfo?.frequency.setTargetAtTime(Math.max(0.5, mapping.tempoBpm / 60), now, 0.2)
    this.pulseDepthGain?.gain.setTargetAtTime(pulseDepth * 0.45, now, 0.2)
    this.pulseGain?.gain.setTargetAtTime(1 - pulseDepth * 0.45, now, 0.2)
    const waveKey = `${mapping.timbre}:${mapping.harmonicProfile.map((value) => value.toFixed(2)).join(',')}`
    if (waveKey !== this.waveKey) {
      const count = Math.max(4, mapping.harmonicProfile.length)
      const real = new Float32Array(count + 1)
      const imag = new Float32Array(count + 1)
      mapping.harmonicProfile.forEach((amp, index) => {
        imag[index + 1] = Math.max(0, amp)
      })
      try {
        this.wave = context.createPeriodicWave(real, imag)
        this.waveKey = waveKey
      } catch {
        this.wave = null
      }
    }
    if (this.wave) {
      this.voices.forEach((voice) => voice.setPeriodicWave(this.wave!))
    }
    this.noiseGain?.gain.setTargetAtTime(0.0005 + mapping.noiseMix * 0.004, now, 0.6)
    // No continuous mid/high spectral filaments: high events are manual.
    const activeSpectral = 0
    this.spectralOscs.forEach((osc, index) => {
      const active = index < activeSpectral
      const cents = tuning[index % tuning.length] ?? 0
      const ratio = 2 + (index % 5) + (index % 2 === 0 ? 0 : 0.5)
      if (active) osc.frequency.setTargetAtTime(mapping.baseHz * ratio * 2 ** (cents / 1200), now, 0.5)
      const gain = this.spectralGains[index]
      gain?.gain.setTargetAtTime(active && !this.houseActive ? (0.003 + mapping.spectral * 0.012) * spectralGainWeight(index) : 0, now, 0.8)
    })
  }

  private scheduleGlitch(): void {
    if (!this.playing || !this.context || !this.filter || !this.mapping) return
    const context = this.context
    const burst = context.createBufferSource()
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.12), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
    burst.buffer = buffer
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 800 + Math.random() * 5200
    band.Q.value = 4 + Math.random() * 8
    const gain = context.createGain()
    const now = context.currentTime
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.02 + Math.random() * 0.04, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1 + Math.random() * 0.08)
    burst.connect(band).connect(gain).connect(this.filter)
    burst.start(now)
    burst.stop(now + 0.24)
    // Automatic glitches are rare; the fast ones are user-drawn.
    const interval = 1000 / Math.max(0.03, this.mapping.glitchRate * 0.15)
    this.glitchTimer = window.setTimeout(() => this.scheduleGlitch(), interval * (0.6 + Math.random() * 0.8))
  }

  private scheduleDrums(): void {
    if (!this.playing || !this.mapping) return
    // 16th-note grid: EDM needs subdivisions, not just beats.
    const interval = 60000 / this.mapping.tempoBpm / 4
    this.drumTimer = window.setInterval(() => this.stepDrums(), interval)
  }

  private stepDrums(): void {
    if (!this.context || !this.mapping || this.houseActive) return
    const mapping = this.mapping
    const step = this.drumStep % 16
    const bar = Math.floor(this.drumStep / 16)
    this.drumStep += 1
    const level = mapping.drumIntensity
    const regularity = mapping.drumRegularity
    this.playPatterns()
    document.documentElement.dataset.creatureDrums = regularity > 0.65 ? 'stable' : regularity < 0.35 ? 'deconstructed' : 'mixed'

    // SLEEPING: micro stillness — only a distant heartbeat and a whisper of hat.
    if (mapping.droneStability > 0.82 && mapping.pulseDepth < 0.1) {
      if (bar % 4 === 0 && step === 0) this.kick(level * 0.25)
      if (bar % 8 === 4 && step === 8) this.hat(level * 0.06)
      return
    }

    // Minimal-techno pauses at high EDM: a whole bar without drums.
    if (regularity > 0.55 && bar % 16 === 15 && Math.random() < mapping.drumBreak) return

    if (regularity < 0.35) {
      // Deconstructed-glitch: no grid, fragmented hits, stutters.
      if (Math.random() < 0.05 + mapping.energy * 0.05) this.kick(level * (0.4 + Math.random() * 0.6))
      if (Math.random() < 0.2 + mapping.energy * 0.15) this.hat(level * (0.25 + Math.random() * 0.5))
      if (Math.random() < 0.06) this.clap(level * 0.4)
      if (Math.random() < 0.05) this.glitchSnare(level * 0.4)
      if (Math.random() < mapping.offbeatBass * 0.4) this.offbeatBass(level * mapping.offbeatBass)
      if (Math.random() < 0.03) {
        // short stutter
        this.hat(level * 0.35)
        window.setTimeout(() => this.hat(level * 0.28), 55)
        window.setTimeout(() => this.hat(level * 0.2), 110)
      }
      return
    }

    if (regularity > 0.65) {
      // EDM-IDM: broken, syncopated kick patterns; no plain four-on-floor.
      const kickPatterns = [
        [0, 3, 8, 11],
        [0, 6, 10],
        [0, 4, 11, 14],
        [0, 7, 10, 13],
        [0, 5, 8, 14],
      ]
      const pattern = kickPatterns[bar % kickPatterns.length]!
      if (pattern.includes(step)) this.kick(level * (step === 0 ? 1 : 0.78))
      else if (step === 15 && Math.random() < 0.12) this.kick(level * 0.4)
      if (bar % 2 === 0) {
        if (step % 2 === 0) this.hat(level * 0.5)
      } else if (step % 4 === 1 || step % 4 === 3) {
        this.hat(level * 0.45)
      }
      if (bar % 4 === 3 && step === 14) this.hat(level * 0.3)
      if (mapping.clap > 0.2 && ((bar % 2 === 0 && (step === 4 || step === 12)) || (bar % 2 === 1 && (step === 3 || step === 11)))) {
        this.clap(level * 0.45)
      }
      if (bar % 8 === 7 && (step === 13 || step === 15) && Math.random() < 0.4) this.glitchSnare(level * 0.25)
      if (mapping.offbeatBass > 0.3 && (step === 2 || step === 6 || step === 10 || step === 14)) {
        this.offbeatBass(level * mapping.offbeatBass)
      }
      return
    }

    // Mixed middle ground: syncopated, IDM-leaning.
    const mixedKicks = [[0, 6, 10], [0, 3, 8, 11], [0, 4, 9, 14]]
    const mixedPattern = mixedKicks[bar % mixedKicks.length]!
    if (mixedPattern.includes(step)) this.kick(level * 0.85)
    else if (Math.random() < 0.08 * (1 - regularity)) this.kick(level * 0.45)
    if (mapping.hatDensity > 0.65) {
      if (step % 2 === 0) this.hat(level * 0.6)
    } else if (step % 4 === 2) {
      this.hat(level * 0.5)
    }
    if (mapping.clap > 0.35 && (step === 4 || step === 12)) this.clap(level * 0.5)
    if (mapping.offbeatBass > 0.45 && (step === 2 || step === 6 || step === 10 || step === 14)) this.offbeatBass(level * mapping.offbeatBass)
    if (step === 14 && Math.random() < mapping.variation * 0.4) this.glitchSnare(level * 0.4)
  }

  private playPatterns(): void {
    if (!this.context || !this.mapping || !this.musicGain || this.houseActive) return
    const context = this.context
    const musicGain = this.drumBus ?? this.musicGain
    const mapping = this.mapping
    const step = this.drumStep % 16
    const growth = mapping.variation
    const ghostChance = 0.04 + mapping.stab * 0.15 + this.patterns.size * 0.03
    this.patterns.forEach((pattern) => {
      const index = (step + pattern.offset) % 16
      const instrument = pattern.instruments[index] ?? 0
      if (instrument === 0) return
      const now = context.currentTime
      const note = pattern.notes[index] ?? 0
      const cents = mapping.tuningCents[Math.floor(note * mapping.tuningCents.length)] ?? 0
      const level = (0.55 + note * 0.25) * (0.7 + growth * 0.5 + mapping.energy * 0.3)
      if (instrument === 1) {
        const osc = context.createOscillator()
        const gain = context.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(110 + note * 40, now)
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.12)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(0.05 * level, now + 0.005)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
        osc.connect(gain).connect(musicGain)
        osc.start(now)
        osc.stop(now + 0.24)
      } else if (instrument === 2) {
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        const source = context.createBufferSource()
        source.buffer = buffer
        const high = context.createBiquadFilter()
        high.type = 'highpass'
        high.frequency.value = 6500 + note * 1500
        const gain = context.createGain()
        gain.gain.setValueAtTime(0.02 * level, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
        source.connect(high).connect(gain).connect(musicGain)
        source.start(now)
      } else if (instrument === 3) {
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.08), context.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        const source = context.createBufferSource()
        source.buffer = buffer
        const band = context.createBiquadFilter()
        band.type = 'bandpass'
        // percussive noise only: no pitched melodic content in closed loops
        band.frequency.value = 1200 + note * 2400
        band.Q.value = 1.8
        const gain = context.createGain()
        gain.gain.setValueAtTime(0.035 * level, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
        source.connect(band).connect(gain).connect(musicGain)
        source.start(now)
      } else {
        // rim / tick: percussive band-passed noise, never a melodic tone
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        const source = context.createBufferSource()
        source.buffer = buffer
        const band = context.createBiquadFilter()
        band.type = 'bandpass'
        band.frequency.value = 1800 + note * 2600
        band.Q.value = 3.2
        const gain = context.createGain()
        gain.gain.setValueAtTime(0.026 * level, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
        source.connect(band).connect(gain).connect(musicGain)
        source.start(now)
      }
      // growth and the dancing creature accelerate extra flams
      if (Math.random() < ghostChance) this.hat(0.3 * mapping.drumIntensity)
      if (Math.random() < 0.08 + mapping.energy * 0.12) {
        window.setTimeout(() => {
          if (this.playing && this.mapping) this.hat(0.22 * this.mapping.drumIntensity)
        }, 45)
      }
    })
  }

  private scheduleAccent(): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const mapping = this.mapping
    const context = this.context
    const tuning = mapping.tuningCents
    const cents = tuning[Math.floor(Math.random() * Math.max(1, tuning.length))] ?? 0
    const hz = mapping.baseHz * 4 * 2 ** (cents / 1200)
    const osc = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    osc.type = Math.random() > 0.5 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(hz * (Math.random() > 0.5 ? 1.07 : 0.93), now + 0.16)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.012 + mapping.drumIntensity * 0.015, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + Math.random() * 0.14)
    osc.connect(gain).connect(this.musicGain)
    osc.start(now)
    osc.stop(now + 0.34)
    this.currentAccentRate = mapping.accentRate
    const interval = 1000 / Math.max(0.02, 0.02 + mapping.accentRate * 0.3)
    this.accentTimer = window.setTimeout(() => this.scheduleAccent(), interval * (0.6 + Math.random() * 0.8))
  }

  private scheduleClusters(): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const mapping = this.mapping
    const context = this.context
    const size = Math.max(2, Math.min(8, mapping.clusterSize))
    const spread = 40 + mapping.stab * 220
    for (let i = 0; i < size; i++) {
      const delay = (i / size) * spread + Math.random() * 18
      window.setTimeout(() => {
        if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
        const tuning = this.mapping.tuningCents
        const cents = tuning[Math.floor(Math.random() * Math.max(1, tuning.length))] ?? 0
        const hz = this.mapping.baseHz * 3 * 2 ** (cents / 1200)
        const now = this.context.currentTime
        const osc = this.context.createOscillator()
        const gain = this.context.createGain()
        const filter = this.context.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(2200 + Math.random() * 3000, now)
        filter.frequency.exponentialRampToValueAtTime(900 + Math.random() * 800, now + 0.07)
        filter.Q.value = 3
        osc.type = Math.random() > 0.5 ? 'triangle' : 'square'
        osc.frequency.setValueAtTime(hz, now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(0.012 + this.mapping.stab * 0.03, now + 0.004)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05 + Math.random() * 0.05)
        osc.connect(filter).connect(gain).connect(this.musicGain!)
        osc.start(now)
        osc.stop(now + 0.12)
      }, delay)
    }
    const interval = 1000 / Math.max(0.03, mapping.clusterRate * 0.12)
    this.clusterTimer = window.setTimeout(() => this.scheduleClusters(), interval * (0.7 + Math.random() * 0.6))
  }

  private clap(level: number): void {
    const context = this.context
    if (!context || level <= 0) return
    const source = context.createBufferSource()
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.06), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
    source.buffer = buffer
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1600
    band.Q.value = 1.8
    const gain = context.createGain()
    const now = context.currentTime
    gain.gain.setValueAtTime(level * 0.2, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
    source.connect(band).connect(gain).connect(this.drumBus ?? this.master ?? context.destination)
    source.start(now)
  }

  /** Microtonal offbeat bass: short pulses on the tuning, no harmonic grid. */
  private offbeatBass(level: number): void {
    const context = this.context
    const mapping = this.mapping
    if (!context || !mapping || level <= 0) return
    const cents = mapping.tuningCents[1] ?? mapping.tuningCents[0] ?? 0
    const hz = (mapping.baseHz / 2) * 2 ** (cents / 1200)
    const osc = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    osc.type = 'square'
    osc.frequency.setValueAtTime(hz, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.06 * level, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)
    osc.connect(gain).connect(this.musicGain ?? this.filter ?? context.destination)
    osc.start(now)
    osc.stop(now + 0.16)
  }

  private kick(level: number): void {
    const context = this.context
    if (!context || level <= 0) return
    const osc = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    osc.type = 'sine'
    osc.frequency.setValueAtTime(120, now)
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.12)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.22 * level, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    osc.connect(gain).connect(this.drumBus ?? this.master ?? context.destination)
    osc.start(now)
    osc.stop(now + 0.26)
    // Sidechain: the harmonic bus ducks under the kick.
    if (this.musicGain && this.mapping) {
      const depth = this.mapping.sidechain
      this.musicGain.gain.setTargetAtTime(1 - depth * 0.6, now, 0.01)
      this.musicGain.gain.setTargetAtTime(1, now + 0.09, 0.08)
    }
  }

  private hat(level: number): void {
    const context = this.context
    if (!context || level <= 0) return
    const source = context.createBufferSource()
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
    source.buffer = buffer
    const high = context.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 6500
    const gain = context.createGain()
    const now = context.currentTime
    gain.gain.setValueAtTime(0.05 * level, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
    source.connect(high).connect(gain).connect(this.drumBus ?? this.master ?? context.destination)
    source.start(now)
  }

  private glitchSnare(level: number): void {
    const context = this.context
    if (!context || level <= 0) return
    const source = context.createBufferSource()
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.08), context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * 0.8
    source.buffer = buffer
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1800 + Math.random() * 1400
    band.Q.value = 2
    const gain = context.createGain()
    const now = context.currentTime
    gain.gain.setValueAtTime(level * 0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
    source.connect(band).connect(gain).connect(this.drumBus ?? this.master ?? context.destination)
    source.start(now)
  }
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
