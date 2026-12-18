import { describe, expect, it } from 'vitest'
import { crc8, crc16, encodeFlac, md5Hex } from '../src/creature/flacEncoder'

function readPacked(data: Uint8Array): { sampleRate: number; channels: number; bits: number; totalSamples: number } {
  let value = 0n
  for (let i = 0; i < 8; i++) value = (value << 8n) | BigInt(data[18 + i]!)
  return {
    sampleRate: Number((value >> 44n) & 0xfffffn),
    channels: Number(((value >> 41n) & 0x7n) + 1n),
    bits: Number(((value >> 36n) & 0x1fn) + 1n),
    totalSamples: Number(value & 0xfffffffffn),
  }
}

describe('FLAC encoder', () => {
  it('computes the standard MD5 vectors', () => {
    expect(md5Hex('')).toBe('d41d8cd98f00b204e9800998ecf8427e')
    expect(md5Hex('abc')).toBe('900150983cd24fb0d6963f7d28e17f72')
  })

  it('writes a canonical STREAMINFO header with sample rate, channels, bits and samples', () => {
    const frames = 3000
    const left = new Float32Array(frames)
    const right = new Float32Array(frames)
    for (let i = 0; i < frames; i++) {
      left[i] = Math.sin((i / 48) * Math.PI * 2) * 0.5
      right[i] = Math.cos((i / 48) * Math.PI * 2) * 0.25
    }
    const bytes = encodeFlac({ sampleRate: 48000, channels: [left, right] }, 24)
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('fLaC')
    expect(bytes[4]).toBe(0x80)
    expect(bytes[7]).toBe(34)
    const info = readPacked(bytes)
    expect(info).toEqual({ sampleRate: 48000, channels: 2, bits: 24, totalSamples: frames })
    // MD5 signature is present and not zero
    expect(Array.from(bytes.slice(26, 42)).some((byte) => byte !== 0)).toBe(true)
    // first frame starts right after the metadata block
    expect(bytes[42]).toBe(0xff)
    expect(bytes[43]).toBe(0xf8)
    // stereo independent, 24-bit
    expect(bytes[45]).toBe(0x1c)
  })

  it('encodes verbatim subframes with CRC-8 header and CRC-16 footer', () => {
    const frames = 3000
    const left = new Float32Array(frames)
    const right = new Float32Array(frames)
    for (let i = 0; i < frames; i++) {
      left[i] = i === 0 ? 0.5 : Math.sin(i / 30) * 0.4
      right[i] = i === 0 ? -0.5 : Math.cos(i / 30) * 0.3
    }
    const bytes = encodeFlac({ sampleRate: 48000, channels: [left, right] }, 24)
    const frameStart = 42
    const headerLength = 8 // sync(2) + flags(2) + frameNumber(1) + blockSize(2) + crc8(1)
    expect(crc8(bytes.slice(frameStart, frameStart + headerLength - 1))).toBe(bytes[frameStart + headerLength - 1])
    const blockSize = (bytes[frameStart + 5]! << 8) + bytes[frameStart + 6]! + 1
    expect(blockSize).toBe(frames)
    // subframe header = verbatim (0x02), then 24-bit samples big-endian
    const leftHeader = frameStart + headerLength
    expect(bytes[leftHeader]).toBe(0x02)
    const firstSample = (bytes[leftHeader + 1]! << 16) | (bytes[leftHeader + 2]! << 8) | bytes[leftHeader + 3]!
    expect(firstSample).toBe(Math.round(0.5 * (2 ** 23 - 1)))
    const frameLength = headerLength + 2 * (1 + frames * 3) + 2
    const frame = bytes.slice(frameStart, frameStart + frameLength)
    expect(crc16(frame.slice(0, frameLength - 2))).toBe((frame[frameLength - 2]! << 8) | frame[frameLength - 1]!)
  })

  it('uses constant subframes for silent audio and supports 16-bit', () => {
    const silent = encodeFlac(
      { sampleRate: 44100, channels: [new Float32Array(128), new Float32Array(128)] },
      16,
    )
    expect(readPacked(silent)).toEqual({ sampleRate: 44100, channels: 2, bits: 16, totalSamples: 128 })
    const leftHeader = 42 + 8
    expect(silent[leftHeader]).toBe(0x00)
    expect(silent[leftHeader + 1]).toBe(0)
    expect(silent[leftHeader + 2]).toBe(0)
  })
})
