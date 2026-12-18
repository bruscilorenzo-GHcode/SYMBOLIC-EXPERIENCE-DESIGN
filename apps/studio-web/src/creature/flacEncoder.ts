/**
 * Minimal lossless FLAC encoder for the Living Creature recording.
 *
 * The audio graph is captured as 32-bit float PCM; the encoder writes
 * canonical FLAC streams (fixed block size, verbatim or constant subframes,
 * 16- or 24-bit samples, 1–8 channels, CRC-8 / CRC-16 and MD5 signature).
 * Verbatim subframes keep the recording bit-exact at full 24-bit resolution
 * without any lossy codec in the path.
 */

export interface PcmRecording {
  sampleRate: number
  /** Planar channels: channels[0] = left, channels[1] = right. */
  channels: Float32Array[]
}

export const FLAC_BLOCK_SIZE = 4096

function makeCrc8Table(): Uint8Array {
  const table = new Uint8Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let bit = 0; bit < 8; bit++) {
      c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff
    }
    table[i] = c
  }
  return table
}

const CRC8_TABLE = makeCrc8Table()

export function crc8(bytes: ArrayLike<number>): number {
  let crc = 0
  for (let i = 0; i < bytes.length; i++) crc = CRC8_TABLE[(crc ^ bytes[i]!) & 0xff]!
  return crc & 0xff
}

export function crc16(bytes: ArrayLike<number>): number {
  let crc = 0
  for (let i = 0; i < bytes.length; i++) {
    crc ^= (bytes[i]! & 0xff) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x8005) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc & 0xffff
}

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]

const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)

export function md5(input: Uint8Array): Uint8Array {
  const bitLength = input.length * 8
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64
  const data = new Uint8Array(paddedLength)
  data.set(input)
  data[input.length] = 0x80
  const view = new DataView(data.buffer)
  view.setUint32(paddedLength - 8, bitLength >>> 0, true)
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 2 ** 32) >>> 0, true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476
  const words = new Uint32Array(16)

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, true)
    let a = a0
    let b = b0
    let c = c0
    let d = d0
    for (let i = 0; i < 64; i++) {
      let f: number
      let g: number
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }
      const tmp = d
      d = c
      c = b
      const sum = (a + f + MD5_K[i]! + words[g]!) >>> 0
      const s = MD5_S[i]!
      b = (b + (((sum << s) | (sum >>> (32 - s))) >>> 0)) >>> 0
      a = tmp
    }
    a0 = (a0 + a) >>> 0
    b0 = (b0 + b) >>> 0
    c0 = (c0 + c) >>> 0
    d0 = (d0 + d) >>> 0
  }

  const out = new Uint8Array(16)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, a0, true)
  outView.setUint32(4, b0, true)
  outView.setUint32(8, c0, true)
  outView.setUint32(12, d0, true)
  return out
}

export function md5Hex(value: string | Uint8Array): string {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value
  return Array.from(md5(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function utf8EncodeNumber(value: number): number[] {
  if (value < 0x80) return [value]
  if (value < 0x800) return [0xc0 | (value >> 6), 0x80 | (value & 0x3f)]
  if (value < 0x10000) return [0xe0 | (value >> 12), 0x80 | ((value >> 6) & 0x3f), 0x80 | (value & 0x3f)]
  if (value < 0x200000) {
    return [
      0xf0 | (value >> 18),
      0x80 | ((value >> 12) & 0x3f),
      0x80 | ((value >> 6) & 0x3f),
      0x80 | (value & 0x3f),
    ]
  }
  return [
    0xf8 | (value >> 24),
    0x80 | ((value >> 18) & 0x3f),
    0x80 | ((value >> 12) & 0x3f),
    0x80 | ((value >> 6) & 0x3f),
    0x80 | (value & 0x3f),
  ]
}

function buildStreamInfo(
  sampleRate: number,
  channels: number,
  bitsPerSample: number,
  totalSamples: number,
  minBlockSize: number,
  maxBlockSize: number,
  signature: Uint8Array,
): Uint8Array {
  const out = new Uint8Array(4 + 4 + 34)
  out[0] = 0x66 // f
  out[1] = 0x4c // L
  out[2] = 0x61 // a
  out[3] = 0x43 // C
  out[4] = 0x80 // last metadata block, STREAMINFO
  out[5] = 0x00
  out[6] = 0x00
  out[7] = 34
  const view = new DataView(out.buffer)
  view.setUint16(8, minBlockSize, false)
  view.setUint16(10, maxBlockSize, false)
  out[12] = 0
  out[13] = 0
  out[14] = 0 // min frame size unknown
  out[15] = 0
  out[16] = 0
  out[17] = 0 // max frame size unknown
  const packed =
    (BigInt(sampleRate) << 44n) |
    (BigInt(channels - 1) << 41n) |
    (BigInt(bitsPerSample - 1) << 36n) |
    BigInt(totalSamples)
  for (let i = 0; i < 8; i++) {
    out[18 + i] = Number((packed >> BigInt(56 - i * 8)) & 0xffn)
  }
  out.set(signature, 26)
  return out
}

function buildFrameHeader(
  blockSize: number,
  frameNumber: number,
  channels: number,
  bitsPerSample: number,
): Uint8Array {
  const header: number[] = [0xff, 0xf8]
  // block size code 7 = 16-bit (blockSize - 1); sample rate code 0 = STREAMINFO
  header.push((7 << 4) | 0)
  const channelAssignment = channels - 1
  const sampleSizeCode = bitsPerSample === 16 ? 4 : bitsPerSample === 20 ? 5 : bitsPerSample === 24 ? 6 : 0
  header.push((channelAssignment << 4) | (sampleSizeCode << 1))
  header.push(...utf8EncodeNumber(frameNumber))
  const size = blockSize - 1
  header.push((size >> 8) & 0xff, size & 0xff)
  header.push(crc8(header))
  return Uint8Array.from(header)
}

function floatToInt(sample: number, bits: number): number {
  const max = 2 ** (bits - 1) - 1
  const min = -(2 ** (bits - 1) - 1)
  const value = Math.round(Math.max(-1, Math.min(1, sample)) * max)
  return Math.max(min, Math.min(max, value))
}

export function encodeFlac(recording: PcmRecording, bitsPerSample: 16 | 24 = 24): Uint8Array {
  const channels = recording.channels
  if (channels.length === 0) throw new Error('no audio channels')
  if (channels.length > 8) throw new Error('FLAC supports at most 8 channels')
  const sampleRate = Math.round(recording.sampleRate)
  if (sampleRate < 1 || sampleRate > 1048575) throw new Error('invalid sample rate')
  const totalSamples = channels.reduce((min, channel) => Math.min(min, channel.length), channels[0]!.length)
  const frames = Math.ceil(totalSamples / FLAC_BLOCK_SIZE)
  const bytesPerSample = bitsPerSample / 8
  const pcmBytes = new Uint8Array(totalSamples * channels.length * bytesPerSample)
  const pcmView = new DataView(pcmBytes.buffer)
  const frameParts: Uint8Array[] = []

  const intBuffers = channels.map(() => new Int32Array(FLAC_BLOCK_SIZE))

  for (let frame = 0; frame < frames; frame++) {
    const start = frame * FLAC_BLOCK_SIZE
    const blockSize = Math.min(FLAC_BLOCK_SIZE, totalSamples - start)
    for (let c = 0; c < channels.length; c++) {
      const source = channels[c]!
      const target = intBuffers[c]!
      for (let i = 0; i < blockSize; i++) target[i] = floatToInt(source[start + i]!, bitsPerSample)
    }
    // MD5 input: interleaved little-endian signed PCM bytes
    let pcmOffset = start * channels.length * bytesPerSample
    for (let i = 0; i < blockSize; i++) {
      for (let c = 0; c < channels.length; c++) {
        const value = intBuffers[c]![i]!
        if (bitsPerSample === 24) {
          const u = value < 0 ? value + 0x1000000 : value
          pcmBytes[pcmOffset++] = u & 0xff
          pcmBytes[pcmOffset++] = (u >> 8) & 0xff
          pcmBytes[pcmOffset++] = (u >> 16) & 0xff
        } else {
          const u = value < 0 ? value + 0x10000 : value
          pcmView.setUint16(pcmOffset, u, true)
          pcmOffset += 2
        }
      }
    }

    const header = buildFrameHeader(blockSize, frame, channels.length, bitsPerSample)
    const frameBytes: number[] = Array.from(header)

    for (let c = 0; c < channels.length; c++) {
      const ints = intBuffers[c]!
      let constant = true
      for (let i = 1; i < blockSize; i++) {
        if (ints[i] !== ints[0]) {
          constant = false
          break
        }
      }
      // Subframe header is one byte, and 16/24-bit samples are byte aligned.
      frameBytes.push(constant ? 0x00 : 0x02)
      const limit = constant ? 1 : blockSize
      for (let i = 0; i < limit; i++) {
        const value = ints[i]!
        if (bitsPerSample === 24) {
          const u = value < 0 ? value + 0x1000000 : value
          frameBytes.push((u >> 16) & 0xff, (u >> 8) & 0xff, u & 0xff)
        } else {
          const u = value < 0 ? value + 0x10000 : value
          frameBytes.push((u >> 8) & 0xff, u & 0xff)
        }
      }
    }

    const footer = crc16(frameBytes)
    frameBytes.push((footer >> 8) & 0xff, footer & 0xff)
    frameParts.push(Uint8Array.from(frameBytes))
  }

  const lastBlockSize = totalSamples > 0 ? totalSamples % FLAC_BLOCK_SIZE || FLAC_BLOCK_SIZE : FLAC_BLOCK_SIZE
  const minBlockSize = Math.max(16, Math.min(FLAC_BLOCK_SIZE, frames <= 1 ? totalSamples || FLAC_BLOCK_SIZE : lastBlockSize))
  const maxBlockSize = Math.min(FLAC_BLOCK_SIZE, totalSamples || FLAC_BLOCK_SIZE)
  const streamInfo = buildStreamInfo(
    sampleRate,
    channels.length,
    bitsPerSample,
    totalSamples,
    Math.min(minBlockSize, maxBlockSize),
    maxBlockSize,
    md5(pcmBytes),
  )
  const totalLength = streamInfo.length + frameParts.reduce((sum, part) => sum + part.length, 0)
  const output = new Uint8Array(totalLength)
  output.set(streamInfo, 0)
  let offset = streamInfo.length
  for (const part of frameParts) {
    output.set(part, offset)
    offset += part.length
  }
  return output
}
