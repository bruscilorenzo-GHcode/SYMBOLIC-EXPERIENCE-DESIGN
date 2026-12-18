import { Mp3Encoder } from '@breezystack/lamejs'

export interface PcmRecording {
  sampleRate: number
  /** Planar channels: channels[0] = left, channels[1] = right. */
  channels: Float32Array[]
}

export const MP3_HIGH_QUALITY_KBPS = 320

const MP3_SAMPLE_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000]

export interface EncodedMp3 {
  bytes: Uint8Array
  kbps: number
  sampleRate: number
  channels: number
  frames: number
}

export function targetMp3SampleRate(sampleRate: number): number {
  if (sampleRate === 44100 || sampleRate === 48000) return sampleRate
  if (MP3_SAMPLE_RATES.includes(sampleRate)) return sampleRate
  return 48000
}

function resampleChannel(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || fromRate <= 0) return input
  const ratio = toRate / fromRate
  const outputLength = Math.max(1, Math.round(input.length * ratio))
  const output = new Float32Array(outputLength)
  const last = input.length - 1
  for (let i = 0; i < outputLength; i++) {
    const pos = i / ratio
    const index = Math.floor(pos)
    const fraction = pos - index
    const a = input[Math.min(last, index)] ?? 0
    const b = input[Math.min(last, index + 1)] ?? a
    output[i] = a + (b - a) * fraction
  }
  return output
}

function floatToInt16(sample: number): number {
  const clamped = Math.max(-1, Math.min(1, sample))
  return clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
}

/**
 * High-quality MP3 encoding (320 kbps CBR by default) of the captured PCM.
 * MP3 frames are produced by the pure-JS LAME port; stereo is preserved and
 * non-MP3 sample rates are linearly resampled to 48 kHz.
 */
export function encodeMp3(recording: PcmRecording, kbps = MP3_HIGH_QUALITY_KBPS): EncodedMp3 {
  if (recording.channels.length === 0) throw new Error('no audio channels')
  const channelCount = Math.max(1, Math.min(2, recording.channels.length))
  const sourceChannels = recording.channels.slice(0, channelCount)
  const inputFrames = sourceChannels.reduce((min, channel) => Math.min(min, channel.length), sourceChannels[0]!.length)
  if (inputFrames <= 0) throw new Error('no audio frames')
  const inputRate = Math.max(1, Math.round(recording.sampleRate))
  const sampleRate = targetMp3SampleRate(inputRate)
  const channels = sourceChannels.map((channel) => resampleChannel(channel.subarray(0, inputFrames), inputRate, sampleRate))
  const encoder = new Mp3Encoder(channelCount, sampleRate, kbps)
  const blockSize = 1152
  const left = new Int16Array(blockSize)
  const right = new Int16Array(blockSize)
  const parts: Uint8Array[] = []
  const frames = channels[0]!.length
  for (let offset = 0; offset < frames; offset += blockSize) {
    const size = Math.min(blockSize, frames - offset)
    const leftChannel = channels[0]!
    const rightChannel = channels[1] ?? leftChannel
    for (let i = 0; i < size; i++) {
      left[i] = floatToInt16(leftChannel[offset + i]!)
      right[i] = floatToInt16(rightChannel[offset + i]!)
    }
    const leftBlock = size === blockSize ? left : left.subarray(0, size)
    const part =
      channelCount === 2
        ? encoder.encodeBuffer(leftBlock, size === blockSize ? right : right.subarray(0, size))
        : encoder.encodeBuffer(leftBlock)
    if (part.length > 0) parts.push(part)
  }
  const tail = encoder.flush()
  if (tail.length > 0) parts.push(tail)
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.length
  }
  return { bytes, kbps, sampleRate, channels: channelCount, frames }
}
