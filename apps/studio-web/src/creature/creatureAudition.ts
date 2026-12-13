import type { CreatureSoundMapping } from '@aura-spec/creature'
import { MIX_BALANCE, PATCH_SOLO_GAIN, spectralGainWeight } from './mixBalance'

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
  private patterns = new Map<number, { steps: Uint8Array; notes: Float32Array; offset: number }>()
  private spectralOscs: OscillatorNode[] = []
  private spectralGains: GainNode[] = []
  private spectralTimer: number | null = null
  private wanderTimer: number | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private noiseGain: GainNode | null = null
  private noiseFilter: BiquadFilterNode | null = null
  private wave: PeriodicWave | null = null
  private waveKey = ''
  private lowShelf: BiquadFilterNode | null = null
  private midPeak: BiquadFilterNode | null = null
  private highShelf: BiquadFilterNode | null = null
  private autoGain: GainNode | null = null
  private patchBus: GainNode | null = null
  private autoVolumeTimer: number | null = null
  private autoVolumeEnabled = false
  private recordDest: MediaStreamAudioDestinationNode | null = null
  private drumTimer: number | null = null
  private drumStep = 0
  private mapping: CreatureSoundMapping | null = null
  private currentTempo = 0
  private playing = false

  get isPlaying(): boolean {
    return this.playing
  }

  /** User-controlled spectral mix, in dB (LOW / MID / HIGH). */
  setMix(mix: { low: number; mid: number; high: number }): void {
    if (!this.context) return
    const now = this.context.currentTime
    this.lowShelf?.gain.setTargetAtTime(mix.low, now, 0.15)
    this.midPeak?.gain.setTargetAtTime(mix.mid, now, 0.15)
    this.highShelf?.gain.setTargetAtTime(mix.high, now, 0.15)
  }

  /** Automatic mode: more varied loudness swells, irregular in time. */
  setAutoVolume(enabled: boolean): void {
    this.autoVolumeEnabled = enabled
    if (this.autoVolumeTimer !== null) window.clearTimeout(this.autoVolumeTimer)
    this.autoVolumeTimer = null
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
    const lowShelf = context.createBiquadFilter()
    lowShelf.type = 'lowshelf'
    lowShelf.frequency.value = MIX_BALANCE.lowShelfHz
    lowShelf.gain.value = MIX_BALANCE.lowShelfDb
    const midPeak = context.createBiquadFilter()
    midPeak.type = 'peaking'
    midPeak.frequency.value = 1000
    midPeak.Q.value = 0.9
    midPeak.gain.value = 0
    const highShelf = context.createBiquadFilter()
    highShelf.type = 'highshelf'
    highShelf.frequency.value = MIX_BALANCE.highShelfHz
    highShelf.gain.value = MIX_BALANCE.highShelfDb
    const autoGain = context.createGain()
    autoGain.gain.value = 1
    master.connect(lowShelf).connect(midPeak).connect(highShelf).connect(autoGain).connect(compressor)
    compressor.connect(context.destination)
    this.lowShelf = lowShelf
    this.midPeak = midPeak
    this.highShelf = highShelf
    this.autoGain = autoGain

    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 800
    filter.Q.value = 1.1
    const musicGain = context.createGain()
    musicGain.gain.value = 1
    filter.connect(musicGain).connect(master)
    const patchBus = context.createGain()
    patchBus.gain.value = PATCH_SOLO_GAIN
    patchBus.connect(musicGain)
    this.patchBus = patchBus
    const recordDest = context.createMediaStreamDestination()
    compressor.connect(recordDest)
    this.recordDest = recordDest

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
  }

  /**
   * A performance gesture: an immediate disruptive burst of microtonal stabs
   * and noise. Called when the performer clicks an organ in the habitat.
   */
  disrupt(level = 1): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const context = this.context
    const mapping = this.mapping
    // Two disruptions are never the same: random intensity, count, pitches
    // (microtonal, not on the semitone grid), timing and envelopes.
    const strength = Math.min(1, Math.max(0.3, (0.4 + Math.random() * 0.6) * level))
    const now = context.currentTime
    const count = 3 + Math.round(Math.random() * 8)
    for (let i = 0; i < count; i++) {
      const cents = Math.random() * 1200
      const octave = 1 + Math.floor(Math.random() * 4)
      const hz = mapping.baseHz * octave * 2 ** (cents / 1200)
      const osc = context.createOscillator()
      const gain = context.createGain()
      const band = context.createBiquadFilter()
      band.type = 'bandpass'
      const start = now + Math.random() * 0.28
      band.frequency.setValueAtTime(900 + Math.random() * 5200, start)
      band.frequency.exponentialRampToValueAtTime(300 + Math.random() * 2000, start + 0.06 + Math.random() * 0.16)
      band.Q.value = 2 + Math.random() * 8
      osc.type = Math.random() > 0.5 ? 'square' : Math.random() > 0.5 ? 'triangle' : 'sawtooth'
      osc.frequency.setValueAtTime(hz, start)
      const level = 0.015 + Math.random() * (0.02 + strength * 0.09)
      const decay = 0.03 + Math.random() * 0.16
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(level, start + 0.003 + Math.random() * 0.01)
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
    band.frequency.value = 900 + Math.random() * 2600
    band.Q.value = 2
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.03 + strength * 0.05, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    noise.connect(band).connect(gain).connect(this.musicGain)
    noise.start(now)
    this.filter?.frequency.setTargetAtTime(500 + strength * 1400, now, 0.05)
  }

  /**
   * A closed drawn shape becomes a recognisable rhythmic pattern layered over
   * the base drumming: a 16-step microtonal loop generated from its seed.
   */
  startPattern(id: number, seed: number): void {
    if (!this.playing || !this.context || !this.musicGain || !this.mapping) return
    const rng = mulberry32(seed)
    const steps = new Uint8Array(16)
    const notes = new Float32Array(16)
    for (let i = 0; i < 16; i++) {
      const roll = rng()
      steps[i] = roll < 0.5 ? 1 + Math.floor(rng() * 3) : 0
      notes[i] = rng()
    }
    this.patterns.set(id, { steps, notes, offset: Math.floor(rng() * 16) })
    document.documentElement.dataset.creaturePatterns = String(this.patterns.size)
  }

  stopPattern(id: number): void {
    this.patterns.delete(id)
    document.documentElement.dataset.creaturePatterns = String(this.patterns.size)
  }

  restartPattern(id: number): void {
    const pattern = this.patterns.get(id)
    if (!pattern) return
    this.patterns.delete(id)
    this.startPattern(id, Date.now())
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
    this.playing = false
    if (this.glitchTimer !== null) window.clearTimeout(this.glitchTimer)
    if (this.accentTimer !== null) window.clearTimeout(this.accentTimer)
    if (this.clusterTimer !== null) window.clearTimeout(this.clusterTimer)
    if (this.spectralTimer !== null) window.clearInterval(this.spectralTimer)
    if (this.wanderTimer !== null) window.clearTimeout(this.wanderTimer)
    if (this.autoVolumeTimer !== null) window.clearTimeout(this.autoVolumeTimer)
    this.autoVolumeTimer = null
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
    this.lowShelf = null
    this.midPeak = null
    this.highShelf = null
    this.autoGain = null
    this.patchBus = null
    this.recordDest = null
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
      gain?.gain.setTargetAtTime(active ? 0.16 / mapping.voiceCount : 0, now, smooth)
    })
    const filterSmooth = mapping.droneStability > 0.7 ? 2.0 : 0.6
    this.filter.frequency.setTargetAtTime(450 + mapping.drumIntensity * 900 + mapping.voiceCount * 60, now, filterSmooth)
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
      gain?.gain.setTargetAtTime(active ? (0.003 + mapping.spectral * 0.012) * spectralGainWeight(index) : 0, now, 0.8)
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
    if (!this.context || !this.mapping) return
    const mapping = this.mapping
    const step = this.drumStep % 16
    const bar = Math.floor(this.drumStep / 16)
    this.drumStep += 1
    const level = mapping.drumIntensity
    const regularity = mapping.drumRegularity
    this.playPatterns()
    document.documentElement.dataset.creatureDrums = regularity > 0.65 ? 'stable' : regularity < 0.35 ? 'deconstructed' : 'mixed'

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
      // Stable minimal techno: steady kick, evolving hats, rare breaks.
      if (step % 4 === 0) this.kick(level)
      else if (step === 8 && bar % 8 === 7) this.kick(level * 0.6)
      if (step % 2 === 0) this.hat(level * (bar % 4 < 2 ? 0.55 : 0.4))
      if ((step === 4 || step === 12) && mapping.clap > 0.25) this.clap(level * 0.5)
      if (step === 14 && bar % 8 === 7 && Math.random() < 0.5) this.glitchSnare(level * 0.25)
      if (mapping.offbeatBass > 0.4 && (step === 2 || step === 6 || step === 10 || step === 14)) this.offbeatBass(level * mapping.offbeatBass)
      return
    }

    // Mixed middle ground.
    if (mapping.fourOnFloor && step % 4 === 0) this.kick(level)
    else if (!mapping.fourOnFloor && (step === 0 || step === 8)) this.kick(level * 0.85)
    else if (Math.random() < 0.08 * (1 - regularity)) this.kick(level * 0.5)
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
    if (!this.context || !this.mapping || !this.musicGain) return
    const context = this.context
    const musicGain = this.musicGain
    const step = this.drumStep % 16
    this.patterns.forEach((pattern) => {
      const index = (step + pattern.offset) % 16
      const strength = pattern.steps[index] ?? 0
      if (strength === 0) return
      const now = context.currentTime
      const tuning = this.mapping!.tuningCents
      const cents = tuning[Math.floor(pattern.notes[index]! * tuning.length)] ?? 0
      const octave = 2 + Math.floor(pattern.notes[index]! * 3)
      const hz = this.mapping!.baseHz * octave * 2 ** (cents / 1200)
      const osc = context.createOscillator()
      const gain = context.createGain()
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 1800 + pattern.notes[index]! * 2600
      filter.Q.value = 2.5
      osc.type = 'triangle'
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.008 + strength * 0.006, now + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05 + strength * 0.03)
      osc.connect(filter).connect(gain).connect(musicGain)
      osc.start(now)
      osc.stop(now + 0.12)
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
    source.connect(band).connect(gain).connect(this.master ?? context.destination)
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
    osc.connect(gain).connect(this.master ?? context.destination)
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
    source.connect(high).connect(gain).connect(this.master ?? context.destination)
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
    source.connect(band).connect(gain).connect(this.master ?? context.destination)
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
