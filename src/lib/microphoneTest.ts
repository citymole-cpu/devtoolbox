/**
 * Pure frontend core module for Microphone Test.
 * Zero external dependencies, zero network requests, zero persistence.
 */

export type MicLevelGrade = 'silent' | 'normal' | 'overload'

export type MicErrorCode =
  | 'permission-denied'
  | 'not-found'
  | 'insecure-context'
  | 'unsupported'
  | 'busy'
  | 'generic'

export interface MicLevelMetrics {
  rms: number
  peak: number
  rmsDb: number
  peakDb: number
  level: MicLevelGrade
  isClipping: boolean
  meterPercent: number
  peakPercent: number
  validSampleCount: number
  invalidSampleCount: number
}

export interface MicLevelOptions {
  minDb?: number
  silentDbThreshold?: number
  overloadPeakThreshold?: number
  overloadDbThreshold?: number
}

export interface PeakHoldState {
  peak: number
  holdUntilMs: number
  peakDb: number
  peakPercent: number
}

export interface RawMicTrackInfo {
  sampleRate?: number | null
  channelCount?: number | null
  latency?: number | null
  echoCancellation?: boolean | null
  noiseSuppression?: boolean | null
  autoGainControl?: boolean | null
  label?: string | null
  deviceId?: string | null
  readyState?: string | null
}

export interface FormattedMicTrackInfo {
  sampleRateHz: number | null
  sampleRateLabel: string
  channelCount: number | null
  channelMode: 'mono' | 'stereo' | 'multichannel' | 'unknown'
  latencyMs: number | null
  echoCancellation: boolean | null
  noiseSuppression: boolean | null
  autoGainControl: boolean | null
  deviceLabel: string
  deviceIdMasked: string
  hasRawLabel: boolean
  isLive: boolean
}

export interface SecureContextInput {
  isSecureContext?: boolean
  protocol?: string
  hostname?: string
}

export const DEFAULT_MIN_DB = -60
export const DEFAULT_SILENT_DB_THRESHOLD = -42
export const DEFAULT_OVERLOAD_PEAK_THRESHOLD = 0.95
export const DEFAULT_OVERLOAD_DB_THRESHOLD = -1
export const WAV_HEADER_SIZE = 44

function normalizeMinDb(minDb?: number): number {
  if (typeof minDb !== 'number' || !Number.isFinite(minDb) || minDb >= 0) {
    return DEFAULT_MIN_DB
  }
  return minDb
}

/**
 * Clamp a value to [0, 1] while safely replacing NaN/Infinity/negative inputs with 0.
 */
export function normalizeAmplitude(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0
  }
  return value > 1 ? 1 : value
}

/**
 * Convert a linear amplitude [0, 1] into dBFS in [minDb, 0].
 * Non-finite, zero, and negative inputs safely return minDb.
 */
export function amplitudeToDb(amplitude: number, minDb: number = DEFAULT_MIN_DB): number {
  const floorDb = normalizeMinDb(minDb)
  const safeAmp = normalizeAmplitude(amplitude)
  if (safeAmp <= 0) return floorDb

  const floorAmp = Math.pow(10, floorDb / 20)
  if (safeAmp <= floorAmp) return floorDb

  const db = 20 * Math.log10(safeAmp)
  if (!Number.isFinite(db)) return floorDb
  return Math.max(floorDb, Math.min(0, db))
}

/**
 * Map a dBFS value in [minDb, 0] to a meter percentage [0, 100].
 * Non-finite inputs safely return 0.
 */
export function dbToMeterPercent(db: number, minDb: number = DEFAULT_MIN_DB): number {
  const floorDb = normalizeMinDb(minDb)
  if (typeof db !== 'number' || !Number.isFinite(db)) return 0
  if (db <= floorDb) return 0
  if (db >= 0) return 100
  const pct = ((db - floorDb) / (0 - floorDb)) * 100
  return Math.max(0, Math.min(100, pct))
}

/**
 * Classify microphone signal level into 'silent' | 'normal' | 'overload'.
 * Invalid numeric inputs (NaN / Infinity / negative) are safely normalized first.
 */
export function classifyMicLevel(
  rms: number,
  peak: number,
  options?: MicLevelOptions
): MicLevelGrade {
  const minDb = normalizeMinDb(options?.minDb)
  const silentDb =
    typeof options?.silentDbThreshold === 'number' && Number.isFinite(options.silentDbThreshold)
      ? Math.max(minDb, Math.min(0, options.silentDbThreshold))
      : DEFAULT_SILENT_DB_THRESHOLD
  const overloadPeak =
    typeof options?.overloadPeakThreshold === 'number' &&
    Number.isFinite(options.overloadPeakThreshold) &&
    options.overloadPeakThreshold > 0
      ? Math.min(1, options.overloadPeakThreshold)
      : DEFAULT_OVERLOAD_PEAK_THRESHOLD
  const overloadDb =
    typeof options?.overloadDbThreshold === 'number' && Number.isFinite(options.overloadDbThreshold)
      ? Math.max(minDb, Math.min(0, options.overloadDbThreshold))
      : DEFAULT_OVERLOAD_DB_THRESHOLD

  const safeRms = normalizeAmplitude(rms)
  const safePeak = normalizeAmplitude(peak)
  const rmsDb = amplitudeToDb(safeRms, minDb)
  const peakDb = amplitudeToDb(safePeak, minDb)

  if (safePeak >= overloadPeak || rmsDb >= overloadDb || peakDb >= overloadDb) {
    return 'overload'
  }
  if (rmsDb <= silentDb && peakDb <= silentDb + 6) {
    return 'silent'
  }
  return 'normal'
}

/**
 * Compute RMS, peak, dBFS values, level grade, clipping state, and meter percentages
 * for a frame of normalized PCM samples in [-1, 1].
 * Invalid samples (NaN / Infinity / -Infinity / non-numeric) are ignored safely.
 */
export function computeMicLevels(
  samples: ArrayLike<number> | null | undefined,
  options?: MicLevelOptions
): MicLevelMetrics {
  const minDb = normalizeMinDb(options?.minDb)
  const rawLen = samples ? Number(samples.length) : 0
  const len = Number.isFinite(rawLen) && rawLen > 0 ? Math.floor(rawLen) : 0

  if (!samples || len === 0) {
    return {
      rms: 0,
      peak: 0,
      rmsDb: minDb,
      peakDb: minDb,
      level: 'silent',
      isClipping: false,
      meterPercent: 0,
      peakPercent: 0,
      validSampleCount: 0,
      invalidSampleCount: 0,
    }
  }

  let sumSq = 0
  let peak = 0
  let validCount = 0
  let invalidCount = 0

  for (let i = 0; i < len; i += 1) {
    const raw = samples[i]
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      invalidCount += 1
      continue
    }
    const clamped = raw > 1 ? 1 : raw < -1 ? -1 : raw
    const abs = Math.abs(clamped)
    if (abs > peak) peak = abs
    sumSq += clamped * clamped
    validCount += 1
  }

  if (validCount === 0) {
    return {
      rms: 0,
      peak: 0,
      rmsDb: minDb,
      peakDb: minDb,
      level: 'silent',
      isClipping: false,
      meterPercent: 0,
      peakPercent: 0,
      validSampleCount: 0,
      invalidSampleCount: invalidCount,
    }
  }

  const rms = Math.sqrt(sumSq / validCount)
  const rmsDb = amplitudeToDb(rms, minDb)
  const peakDb = amplitudeToDb(peak, minDb)
  const level = classifyMicLevel(rms, peak, options)

  return {
    rms,
    peak,
    rmsDb,
    peakDb,
    level,
    isClipping: level === 'overload',
    meterPercent: dbToMeterPercent(rmsDb, minDb),
    peakPercent: dbToMeterPercent(peakDb, minDb),
    validSampleCount: validCount,
    invalidSampleCount: invalidCount,
  }
}

/**
 * Advance peak-hold state with configurable hold duration and linear decay rate.
 * All non-finite or negative inputs are handled safely.
 */
export function updatePeakHold(
  previous: PeakHoldState | null | undefined,
  currentPeak: number,
  nowMs: number,
  elapsedMs: number,
  options?: { holdDurationMs?: number; decayPerSec?: number; minDb?: number }
): PeakHoldState {
  const minDb = normalizeMinDb(options?.minDb)
  const holdDurationMs =
    typeof options?.holdDurationMs === 'number' &&
    Number.isFinite(options.holdDurationMs) &&
    options.holdDurationMs >= 0
      ? options.holdDurationMs
      : 1500
  const decayPerSec =
    typeof options?.decayPerSec === 'number' &&
    Number.isFinite(options.decayPerSec) &&
    options.decayPerSec >= 0
      ? options.decayPerSec
      : 0.45

  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0
  const safeElapsed =
    typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0
  const safeCurrent = normalizeAmplitude(currentPeak)
  const prevPeak = previous ? normalizeAmplitude(previous.peak) : 0
  const prevHoldUntil =
    previous && typeof previous.holdUntilMs === 'number' && Number.isFinite(previous.holdUntilMs)
      ? Math.max(0, previous.holdUntilMs)
      : 0

  let nextPeak: number
  let nextHoldUntil: number

  if (safeCurrent >= prevPeak) {
    nextPeak = safeCurrent
    nextHoldUntil = safeNow + holdDurationMs
  } else if (safeNow <= prevHoldUntil) {
    nextPeak = prevPeak
    nextHoldUntil = prevHoldUntil
  } else {
    const decayed = prevPeak - (decayPerSec * safeElapsed) / 1000
    nextPeak = Math.max(safeCurrent, normalizeAmplitude(decayed))
    nextHoldUntil = safeCurrent >= nextPeak ? safeNow + holdDurationMs : prevHoldUntil
  }

  const peakDb = amplitudeToDb(nextPeak, minDb)
  return {
    peak: nextPeak,
    holdUntilMs: nextHoldUntil,
    peakDb,
    peakPercent: dbToMeterPercent(peakDb, minDb),
  }
}

/**
 * Mask personal/identifying details in a microphone device label for privacy-safe display.
 * Strips USB VID:PID tags, MAC addresses, UUIDs, long hex/serial tokens, email addresses,
 * and partially masks possessive owner prefixes (e.g., "Alice's Mic" -> "A***'s Mic").
 */
export function maskDeviceLabel(
  rawLabel: unknown,
  fallbackLabel = 'Default Microphone',
  maxLength = 48
): string {
  const safeFallback =
    typeof fallbackLabel === 'string' && fallbackLabel.trim() ? fallbackLabel.trim() : 'Microphone'
  if (typeof rawLabel !== 'string') return safeFallback

  let cleaned = rawLabel.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!cleaned) return safeFallback

  // Strip USB/PCI vendor:product IDs such as "(046d:0825)" or "(0d8c:0014)"
  cleaned = cleaned.replace(/\(\s*[0-9a-f]{4}\s*:\s*[0-9a-f]{4}\s*\)/gi, '')

  // Redact email addresses if present
  cleaned = cleaned.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted]')

  // Redact MAC addresses (AA:BB:CC:DD:EE:FF or AA-BB-CC-DD-EE-FF)
  cleaned = cleaned.replace(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, '**-**-**')

  // Redact UUIDs
  cleaned = cleaned.replace(
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
    '****'
  )

  // Redact standalone serial/hex tokens (8+ hex/digit chars containing at least one digit)
  cleaned = cleaned.replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{8,}\b/gi, '****')

  // Mask possessive personal prefixes like "Alice's AirPods" / "张三的麦克风"
  cleaned = cleaned.replace(
    /(^|[\s([\-])([A-Za-z0-9\u4e00-\u9fa5\u3040-\u30ff]{2,})('s|’s|的)/g,
    (_match, prefix: string, owner: string, suffix: string) =>
      `${prefix}${owner.slice(0, 1)}***${suffix}`
  )

  // Remove empty parentheses left behind after stripping IDs
  cleaned = cleaned.replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim()
  if (!cleaned) return safeFallback

  const limit =
    typeof maxLength === 'number' && Number.isFinite(maxLength) && maxLength >= 8
      ? Math.floor(maxLength)
      : 48
  if (cleaned.length > limit) {
    return `${cleaned.slice(0, limit - 1).trimEnd()}…`
  }

  return cleaned
}

/**
 * Mask a browser MediaDeviceInfo.deviceId string while keeping standard aliases readable.
 */
export function maskDeviceId(rawId: unknown): string {
  if (typeof rawId !== 'string') return '--'
  const trimmed = rawId.trim()
  if (!trimmed) return '--'
  if (trimmed === 'default' || trimmed === 'communications') return trimmed
  if (trimmed.length <= 8) return `${trimmed.slice(0, 2)}****`
  return `${trimmed.slice(0, 4)}…${trimmed.slice(-4)}`
}

/**
 * Format sample rate in Hz into a concise human-readable label (e.g., "48 kHz (48000 Hz)").
 */
export function formatSampleRate(sampleRate: unknown): string {
  if (typeof sampleRate !== 'number' || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return '--'
  }
  const hz = Math.round(sampleRate)
  if (hz <= 0) return '--'
  const khz = hz / 1000
  const khzText = Number.isInteger(khz) ? String(khz) : khz.toFixed(1).replace(/\.0$/, '')
  return `${khzText} kHz (${hz} Hz)`
}

/**
 * Normalize and format microphone track settings and metadata safely.
 */
export function formatMicTrackInfo(
  raw: RawMicTrackInfo | null | undefined,
  fallbackLabel = 'Default Microphone'
): FormattedMicTrackInfo {
  const safeRaw = raw ?? {}
  const sampleRateHz =
    typeof safeRaw.sampleRate === 'number' &&
    Number.isFinite(safeRaw.sampleRate) &&
    safeRaw.sampleRate > 0
      ? Math.round(safeRaw.sampleRate)
      : null

  const channelCount =
    typeof safeRaw.channelCount === 'number' &&
    Number.isFinite(safeRaw.channelCount) &&
    safeRaw.channelCount >= 1
      ? Math.round(safeRaw.channelCount)
      : null

  const channelMode: FormattedMicTrackInfo['channelMode'] =
    channelCount === null
      ? 'unknown'
      : channelCount === 1
        ? 'mono'
        : channelCount === 2
          ? 'stereo'
          : 'multichannel'

  const latencyMs =
    typeof safeRaw.latency === 'number' &&
    Number.isFinite(safeRaw.latency) &&
    safeRaw.latency >= 0
      ? Math.round(safeRaw.latency * 10000) / 10
      : null

  const hasRawLabel = typeof safeRaw.label === 'string' && safeRaw.label.trim().length > 0

  return {
    sampleRateHz,
    sampleRateLabel: formatSampleRate(sampleRateHz),
    channelCount,
    channelMode,
    latencyMs,
    echoCancellation:
      typeof safeRaw.echoCancellation === 'boolean' ? safeRaw.echoCancellation : null,
    noiseSuppression:
      typeof safeRaw.noiseSuppression === 'boolean' ? safeRaw.noiseSuppression : null,
    autoGainControl:
      typeof safeRaw.autoGainControl === 'boolean' ? safeRaw.autoGainControl : null,
    deviceLabel: maskDeviceLabel(safeRaw.label, fallbackLabel),
    deviceIdMasked: maskDeviceId(safeRaw.deviceId),
    hasRawLabel,
    isLive: safeRaw.readyState === 'live',
  }
}

/**
 * Determine whether the current page context permits microphone capture (HTTPS or localhost).
 */
export function isSecureMicrophoneContext(ctx: SecureContextInput | null | undefined): boolean {
  if (!ctx) return false
  if (ctx.isSecureContext === true) return true
  const protocol = typeof ctx.protocol === 'string' ? ctx.protocol.toLowerCase() : ''
  if (protocol === 'https:') return true
  const hostname = typeof ctx.hostname === 'string' ? ctx.hostname.toLowerCase() : ''
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
}

/**
 * Map a browser getUserMedia error into a structured, translatable error code.
 */
export function classifyMicError(
  error: unknown,
  context?: SecureContextInput | null
): MicErrorCode {
  if (context && !isSecureMicrophoneContext(context)) {
    return 'insecure-context'
  }
  const name =
    error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
      ? error.name
      : ''

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'permission-denied'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return 'not-found'
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'busy'
    case 'NotSupportedError':
    case 'TypeError':
      return 'unsupported'
    default:
      return 'generic'
  }
}

/**
 * Format duration in milliseconds to mm:ss.d (non-finite / negative values clamp to 00:00.0).
 */
export function formatDuration(ms: number, showTenths = true): string {
  const safeMs = typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? ms : 0
  const totalTenths = Math.floor(safeMs / 100)
  const tenths = totalTenths % 10
  const totalSeconds = Math.floor(safeMs / 1000)
  const seconds = totalSeconds % 60
  const minutes = Math.floor(totalSeconds / 60)
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const base = `${pad2(minutes)}:${pad2(seconds)}`
  return showTenths ? `${base}.${tenths}` : base
}

/**
 * Downsample Float32 PCM audio into normalized peak amplitude bins [0, 1] for waveform preview.
 */
export function downsampleWaveform(samples: ArrayLike<number> | null | undefined, bins: number): number[] {
  const safeBins = Number.isFinite(bins) ? Math.max(0, Math.floor(bins)) : 0
  if (safeBins === 0) return []
  const rawLen = samples ? Number(samples.length) : 0
  const len = Number.isFinite(rawLen) && rawLen > 0 ? Math.floor(rawLen) : 0
  if (!samples || len === 0) return new Array<number>(safeBins).fill(0)

  const result = new Array<number>(safeBins)
  for (let b = 0; b < safeBins; b += 1) {
    const start = Math.floor((b * len) / safeBins)
    const end = Math.max(start + 1, Math.floor(((b + 1) * len) / safeBins))
    let maxAbs = 0
    for (let i = start; i < end && i < len; i += 1) {
      const val = samples[i]
      if (typeof val !== 'number' || !Number.isFinite(val)) continue
      const abs = Math.min(1, Math.abs(val))
      if (abs > maxAbs) maxAbs = abs
    }
    result[b] = maxAbs
  }
  return result
}

/**
 * Concatenate Float32Array chunks into one contiguous Float32Array.
 */
export function mergeFloat32Chunks(chunks: readonly Float32Array[]): Float32Array {
  let total = 0
  for (let i = 0; i < chunks.length; i += 1) {
    total += chunks[i].length
  }
  const out = new Float32Array(total)
  let offset = 0
  for (let i = 0; i < chunks.length; i += 1) {
    out.set(chunks[i], offset)
    offset += chunks[i].length
  }
  return out
}

/**
 * Convert normalized float sample [-1, 1] to signed 16-bit PCM integer [-32768, 32767].
 */
export function floatToInt16Sample(sample: number): number {
  if (typeof sample !== 'number' || !Number.isFinite(sample)) return 0
  const clamped = sample > 1 ? 1 : sample < -1 ? -1 : sample
  return clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

/**
 * Encode mono Float32 PCM samples into a standard RIFF/WAVE 16-bit PCM Uint8Array.
 */
export function encodeMonoWavPcm16(samples: ArrayLike<number>, sampleRate: number): Uint8Array {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new RangeError('Sample rate must be a positive finite number.')
  }
  const normalizedRate = Math.round(sampleRate)
  if (normalizedRate <= 0) {
    throw new RangeError('Sample rate must round to a positive integer.')
  }

  const rawLen = samples ? Number(samples.length) : 0
  const len = Number.isFinite(rawLen) && rawLen > 0 ? Math.floor(rawLen) : 0
  const dataSize = len * 2
  const buffer = new ArrayBuffer(WAV_HEADER_SIZE + dataSize)
  const view = new DataView(buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(view, 8, 'WAVE')
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // Mono
  view.setUint32(24, normalizedRate, true)
  view.setUint32(28, normalizedRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeAscii(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = WAV_HEADER_SIZE
  for (let i = 0; i < len; i += 1) {
    view.setInt16(offset, floatToInt16Sample(samples[i]), true)
    offset += 2
  }
  return new Uint8Array(buffer)
}

/**
 * Convenience wrapper returning an in-memory audio/wav Blob.
 */
export function buildMonoWavBlob(samples: ArrayLike<number>, sampleRate: number): Blob {
  const bytes = encodeMonoWavPcm16(samples, sampleRate)
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' })
}
