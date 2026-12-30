/**
 * Pure frontend core module for Online Voice Recorder.
 * Zero external dependencies, zero network requests, zero persistence.
 */

export type RecorderState = 'idle' | 'recording' | 'paused' | 'stopped'

export type RecorderAction = 'start' | 'pause' | 'resume' | 'stop' | 'reset'

export interface TransitionResult {
  state: RecorderState
  changed: boolean
  error?: string
}

const VALID_STATES = new Set<RecorderState>(['idle', 'recording', 'paused', 'stopped'])
const VALID_ACTIONS = new Set<RecorderAction>(['start', 'pause', 'resume', 'stop', 'reset'])

const TRANSITION_TABLE: Record<RecorderState, Partial<Record<RecorderAction, RecorderState>>> = {
  idle: {
    start: 'recording',
    reset: 'idle',
  },
  recording: {
    pause: 'paused',
    stop: 'stopped',
  },
  paused: {
    resume: 'recording',
    stop: 'stopped',
  },
  stopped: {
    start: 'recording',
    reset: 'idle',
  },
}

/**
 * Pure state machine transition for the voice recorder.
 * Safely rejects invalid states, invalid actions, and disallowed transitions without throwing.
 */
export function transitionRecorderState(
  currentState: RecorderState,
  action: RecorderAction
): TransitionResult {
  if (!VALID_STATES.has(currentState)) {
    return {
      state: 'idle',
      changed: false,
      error: `invalid_state:${String(currentState)}`,
    }
  }
  if (!VALID_ACTIONS.has(action)) {
    return {
      state: currentState,
      changed: false,
      error: `invalid_action:${String(action)}`,
    }
  }

  const nextState = TRANSITION_TABLE[currentState][action]
  if (!nextState) {
    return {
      state: currentState,
      changed: false,
      error: `invalid_transition:${currentState}->${action}`,
    }
  }

  return {
    state: nextState,
    changed: nextState !== currentState,
  }
}

export function canPerformAction(state: RecorderState, action: RecorderAction): boolean {
  if (!VALID_STATES.has(state) || !VALID_ACTIONS.has(action)) return false
  return Boolean(TRANSITION_TABLE[state][action])
}

/**
 * Format duration in milliseconds to mm:ss or hh:mm:ss (optionally with tenths .d).
 * Non-finite or negative inputs safely clamp to 0.
 */
export function formatDuration(ms: number, options?: { showTenths?: boolean }): string {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0
  const showTenths = Boolean(options?.showTenths)

  const totalTenths = Math.floor(safeMs / 100)
  const tenths = totalTenths % 10
  const totalSeconds = Math.floor(safeMs / 1000)
  const seconds = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const minutes = totalMinutes % 60
  const hours = Math.floor(totalMinutes / 60)

  const pad2 = (n: number) => String(n).padStart(2, '0')
  const core =
    hours > 0
      ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
      : `${pad2(minutes)}:${pad2(seconds)}`

  return showTenths ? `${core}.${tenths}` : core
}

function sanitizeSlug(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || fallback
}

function sanitizeExtension(raw: string | undefined, fallback = 'wav'): string {
  if (!raw) return fallback
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^\.+/, '')
    .replace(/[^a-z0-9]+/g, '')
  return cleaned || fallback
}

/**
 * Build a deterministic, filesystem-safe timestamped recording file name.
 * Example: voice-recording-20261230-140509.wav
 */
export function buildRecordingFileName(
  timestamp: Date | number,
  options?: { prefix?: string; extension?: string; utc?: boolean }
): string {
  const prefix = sanitizeSlug(options?.prefix, 'voice-recording')
  const extension = sanitizeExtension(options?.extension, 'wav')
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp)
  const ms = date.getTime()

  if (!Number.isFinite(ms)) {
    return `${prefix}-unknown.${extension}`
  }

  const useUtc = Boolean(options?.utc)
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const year = useUtc ? date.getUTCFullYear() : date.getFullYear()
  const month = pad2((useUtc ? date.getUTCMonth() : date.getMonth()) + 1)
  const day = pad2(useUtc ? date.getUTCDate() : date.getDate())
  const hours = pad2(useUtc ? date.getUTCHours() : date.getHours())
  const minutes = pad2(useUtc ? date.getUTCMinutes() : date.getMinutes())
  const seconds = pad2(useUtc ? date.getUTCSeconds() : date.getSeconds())

  return `${prefix}-${year}${month}${day}-${hours}${minutes}${seconds}.${extension}`
}

/**
 * Map a MIME type string to a truthful file extension.
 */
export function getExtensionForMimeType(mimeType: string): string {
  const normalized = (mimeType || '').split(';')[0].trim().toLowerCase()
  if (normalized === 'audio/wav' || normalized === 'audio/x-wav' || normalized === 'audio/wave') {
    return 'wav'
  }
  if (normalized === 'audio/webm') return 'webm'
  if (normalized === 'audio/ogg' || normalized === 'application/ogg') return 'ogg'
  if (normalized === 'audio/mp4' || normalized === 'audio/x-m4a' || normalized === 'audio/aac') {
    return 'm4a'
  }
  if (normalized === 'audio/mpeg' || normalized === 'audio/mp3') return 'mp3'
  if (normalized === 'audio/flac') return 'flac'
  return 'wav'
}

/**
 * Format byte count into human-readable B / KB / MB string.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(mb >= 100 ? 1 : 2)} MB`
}

/**
 * Convert a normalized float sample [-1, 1] into a signed 16-bit PCM integer [-32768, 32767].
 * Non-finite inputs safely become 0.
 */
export function floatToInt16Sample(sample: number): number {
  if (!Number.isFinite(sample)) return 0
  const clamped = Math.max(-1, Math.min(1, sample))
  return clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
}

/**
 * Concatenate an array of Float32Array chunks into one contiguous Float32Array.
 */
export function mergeFloat32Chunks(chunks: readonly Float32Array[]): Float32Array {
  let totalLength = 0
  for (let i = 0; i < chunks.length; i += 1) {
    totalLength += chunks[i].length
  }
  const merged = new Float32Array(totalLength)
  let offset = 0
  for (let i = 0; i < chunks.length; i += 1) {
    merged.set(chunks[i], offset)
    offset += chunks[i].length
  }
  return merged
}

/**
 * Interleave per-channel Float32Array buffers into [L0, R0, L1, R1, ...].
 * Shorter channels are zero-padded to the longest channel length.
 */
export function interleaveChannels(channels: readonly Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0)
  if (channels.length === 1) return new Float32Array(channels[0])

  let frameCount = 0
  for (let c = 0; c < channels.length; c += 1) {
    if (channels[c].length > frameCount) {
      frameCount = channels[c].length
    }
  }

  const numChannels = channels.length
  const interleaved = new Float32Array(frameCount * numChannels)
  for (let i = 0; i < frameCount; i += 1) {
    const base = i * numChannels
    for (let c = 0; c < numChannels; c += 1) {
      const ch = channels[c]
      interleaved[base + c] = i < ch.length ? ch[i] : 0
    }
  }
  return interleaved
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

export const WAV_HEADER_SIZE = 44

/**
 * Encode raw per-channel Float32 audio buffers into a standard RIFF/WAVE 16-bit PCM Uint8Array.
 */
export function encodeWavPcm16(
  channels: readonly Float32Array[],
  sampleRate: number
): Uint8Array {
  if (!Array.isArray(channels) || channels.length === 0) {
    throw new RangeError('At least one audio channel is required to encode WAV.')
  }
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new RangeError('Sample rate must be a positive finite number.')
  }

  const normalizedRate = Math.round(sampleRate)
  if (normalizedRate <= 0) {
    throw new RangeError('Sample rate must round to a positive integer.')
  }

  const numChannels = channels.length
  const interleaved = interleaveChannels(channels)
  const bitsPerSample = 16
  const bytesPerSample = bitsPerSample / 8
  const blockAlign = numChannels * bytesPerSample
  const byteRate = normalizedRate * blockAlign
  const dataSize = interleaved.length * bytesPerSample
  const buffer = new ArrayBuffer(WAV_HEADER_SIZE + dataSize)
  const view = new DataView(buffer)

  // RIFF chunk descriptor
  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(view, 8, 'WAVE')

  // fmt sub-chunk
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // PCM sub-chunk size
  view.setUint16(20, 1, true) // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, normalizedRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitsPerSample, true)

  // data sub-chunk
  writeAscii(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  // Interleaved 16-bit PCM payload
  let offset = WAV_HEADER_SIZE
  for (let i = 0; i < interleaved.length; i += 1) {
    view.setInt16(offset, floatToInt16Sample(interleaved[i]), true)
    offset += 2
  }

  return new Uint8Array(buffer)
}

/**
 * Convenience helper producing an audio/wav Blob from Float32 channel arrays.
 */
export function buildWavBlob(channels: readonly Float32Array[], sampleRate: number): Blob {
  const bytes = encodeWavPcm16(channels, sampleRate)
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' })
}

export interface AudioLevelMetrics {
  rms: number
  peak: number
  db: number
}

/**
 * Compute RMS, peak amplitude [0, 1], and decibels [-60, 0] for a frame of Float32 samples.
 */
export function computeRmsLevel(samples: ArrayLike<number>): AudioLevelMetrics {
  const len = samples.length
  if (len === 0) {
    return { rms: 0, peak: 0, db: -60 }
  }

  let sumSq = 0
  let peak = 0
  for (let i = 0; i < len; i += 1) {
    const raw = samples[i]
    const val = Number.isFinite(raw) ? Math.max(-1, Math.min(1, raw)) : 0
    const abs = Math.abs(val)
    if (abs > peak) peak = abs
    sumSq += val * val
  }

  const rms = Math.sqrt(sumSq / len)
  const db = rms <= 1e-6 ? -60 : Math.max(-60, Math.min(0, 20 * Math.log10(rms)))
  return { rms, peak, db }
}

/**
 * Downsample a Float32 buffer into normalized peak amplitude bins [0, 1] for waveform preview.
 */
export function downsampleWaveform(samples: ArrayLike<number>, bins: number): number[] {
  const safeBins = Number.isFinite(bins) ? Math.max(0, Math.floor(bins)) : 0
  if (safeBins === 0) return []
  const len = samples.length
  if (len === 0) return new Array<number>(safeBins).fill(0)

  const result = new Array<number>(safeBins)
  for (let b = 0; b < safeBins; b += 1) {
    const start = Math.floor((b * len) / safeBins)
    const end = Math.max(start + 1, Math.floor(((b + 1) * len) / safeBins))
    let maxAbs = 0
    for (let i = start; i < end && i < len; i += 1) {
      const val = samples[i]
      if (!Number.isFinite(val)) continue
      const abs = Math.min(1, Math.abs(val))
      if (abs > maxAbs) maxAbs = abs
    }
    result[b] = maxAbs
  }
  return result
}

/**
 * Estimate raw WAV (16-bit PCM) byte size for duration, sample rate, and channel count.
 */
export function estimateWavByteSize(
  durationMs: number,
  sampleRate: number,
  numChannels: number
): number {
  if (
    !Number.isFinite(durationMs) ||
    durationMs <= 0 ||
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    !Number.isFinite(numChannels) ||
    numChannels <= 0
  ) {
    return WAV_HEADER_SIZE
  }
  const frames = Math.round((durationMs / 1000) * Math.round(sampleRate))
  return WAV_HEADER_SIZE + frames * Math.round(numChannels) * 2
}
