import { describe, expect, it } from 'vitest'
import { MP3_HIGH_QUALITY_KBPS, encodeMp3, targetMp3SampleRate } from '../src/creature/mp3Encoder'

function sine(rate: number, seconds: number, hz: number, gain = 0.5): Float32Array {
  const frames = Math.round(rate * seconds)
  const out = new Float32Array(frames)
  for (let i = 0; i < frames; i++) out[i] = Math.sin((i / rate) * hz * Math.PI * 2) * gain
  return out
}

describe('MP3 high-quality encoder', () => {
  it('encodes 48 kHz stereo at 320 kbps with valid MPEG frame sync', () => {
    const left = sine(48000, 1, 440)
    const right = sine(48000, 1, 660, 0.25)
    const result = encodeMp3({ sampleRate: 48000, channels: [left, right] })
    expect(result.kbps).toBe(MP3_HIGH_QUALITY_KBPS)
    expect(result.kbps).toBe(320)
    expect(result.sampleRate).toBe(48000)
    expect(result.channels).toBe(2)
    expect(result.frames).toBe(48000)
    expect(result.bytes.length).toBeGreaterThan(32_000)
    expect(result.bytes.length).toBeLessThan(60_000)
    expect(result.bytes[0]).toBe(0xff)
    expect(result.bytes[1]! & 0xe0).toBe(0xe0)
  }, 30000)

  it('encodes mono and keeps 44.1 kHz', () => {
    const result = encodeMp3({ sampleRate: 44100, channels: [sine(44100, 0.5, 220)] })
    expect(result.sampleRate).toBe(44100)
    expect(result.channels).toBe(1)
    expect(result.frames).toBe(22050)
    expect(result.bytes.length).toBeGreaterThan(10_000)
  }, 30000)

  it('resamples unsupported rates to 48 kHz', () => {
    expect(targetMp3SampleRate(96000)).toBe(48000)
    expect(targetMp3SampleRate(22050)).toBe(22050)
    const result = encodeMp3({ sampleRate: 96000, channels: [sine(96000, 0.25, 440), sine(96000, 0.25, 660)] })
    expect(result.sampleRate).toBe(48000)
    expect(result.frames).toBe(12000)
  })
})
