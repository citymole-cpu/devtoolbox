/**
 * Pure frontend core module for Webcam Test.
 * Zero external dependencies, zero network requests, zero persistence.
 */

export type WebcamErrorCode =
  | 'permission-denied'
  | 'not-found'
  | 'insecure-context'
  | 'unsupported'
  | 'busy'
  | 'generic'

export type BrightnessGrade =
  | 'very-dark'
  | 'dark'
  | 'balanced'
  | 'bright'
  | 'overexposed'

export type ResolutionTier = 'unknown' | 'sd' | 'hd' | 'fhd' | 'qhd' | 'uhd'

export interface WebcamResolutionPreset {
  id: 'auto' | '480p' | '720p' | '1080p' | '4k'
  width: number | null
  height: number | null
  shortLabel: string
}

export interface FormattedResolution {
  width: number | null
  height: number | null
  megapixels: number | null
  megapixelsLabel: string
  aspectRatio: string
  rawRatio: number | null
  label: string
  tier: ResolutionTier
}

export interface FpsStats {
  fps: number | null
  avgDeltaMs: number | null
  minDeltaMs: number | null
  maxDeltaMs: number | null
  jitterMs: number | null
  validIntervals: number
  invalidIntervals: number
}

export interface BrightnessMetrics {
  luma: number | null
  percent: number
  grade: BrightnessGrade | 'unknown'
  validSamples: number
  invalidSamples: number
}

export interface RawWebcamTrackInfo {
  width?: number | null
  height?: number | null
  frameRate?: number | null
  aspectRatio?: number | null
  facingMode?: string | null
  resizeMode?: string | null
  label?: string | null
  deviceId?: string | null
  readyState?: string | null
}

export interface FormattedWebcamTrackInfo {
  resolution: FormattedResolution
  reportedFps: number | null
  facingMode: 'user' | 'environment' | 'left' | 'right' | 'unknown'
  resizeMode: string | null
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

export const DEFAULT_MIN_FRAME_DELTA_MS = 1
export const DEFAULT_MAX_FRAME_DELTA_MS = 5000

export const RESOLUTION_PRESETS: readonly WebcamResolutionPreset[] = [
  { id: 'auto', width: null, height: null, shortLabel: 'Auto' },
  { id: '480p', width: 640, height: 480, shortLabel: '480p' },
  { id: '720p', width: 1280, height: 720, shortLabel: '720p' },
  { id: '1080p', width: 1920, height: 1080, shortLabel: '1080p' },
  { id: '4k', width: 3840, height: 2160, shortLabel: '4K' },
]

const COMMON_ASPECT_RATIOS: ReadonlyArray<{ w: number; h: number; ratio: number }> = [
  { w: 16, h: 9, ratio: 16 / 9 },
  { w: 4, h: 3, ratio: 4 / 3 },
  { w: 16, h: 10, ratio: 16 / 10 },
  { w: 3, h: 2, ratio: 3 / 2 },
  { w: 21, h: 9, ratio: 21 / 9 },
  { w: 1, h: 1, ratio: 1 },
  { w: 9, h: 16, ratio: 9 / 16 },
  { w: 3, h: 4, ratio: 3 / 4 },
  { w: 2, h: 3, ratio: 2 / 3 },
  { w: 4, h: 5, ratio: 4 / 5 },
  { w: 5, h: 4, ratio: 5 / 4 },
]

const ASPECT_MATCH_TOLERANCE = 0.025

/**
 * Greatest common divisor for positive finite integers.
 * Safely returns 1 for non-positive or non-finite inputs.
 */
export function gcd(a: number, b: number): number {
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    return 1
  }
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  if (x === 0 || y === 0) return 1
  while (y !== 0) {
    const tmp = x % y
    x = y
    y = tmp
  }
  return x > 0 ? x : 1
}

function normalizePositiveInt(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  const rounded = Math.round(value)
  return rounded > 0 ? rounded : null
}

/**
 * Classify a resolution by its longer edge (supporting both landscape and portrait).
 */
export function classifyResolutionTier(
  width: number | null | undefined,
  height: number | null | undefined
): ResolutionTier {
  const w = normalizePositiveInt(width)
  const h = normalizePositiveInt(height)
  if (w === null || h === null) return 'unknown'
  const longEdge = Math.max(w, h)
  const shortEdge = Math.min(w, h)
  if (longEdge >= 3800 || shortEdge >= 2100) return 'uhd'
  if (longEdge >= 2500 || shortEdge >= 1400) return 'qhd'
  if (longEdge >= 1900 || shortEdge >= 1050) return 'fhd'
  if (longEdge >= 1200 || shortEdge >= 700) return 'hd'
  return 'sd'
}

/**
 * Format an aspect ratio string from positive width and height.
 * Matches standard ratios within a small tolerance (e.g. 1366x768 -> 16:9),
 * otherwise reduces by GCD.
 */
export function formatAspectRatio(
  width: number | null | undefined,
  height: number | null | undefined
): string {
  const w = normalizePositiveInt(width)
  const h = normalizePositiveInt(height)
  if (w === null || h === null) return '—'

  const rawRatio = w / h
  const divisor = gcd(w, h)
  const reducedW = w / divisor
  const reducedH = h / divisor

  // Exact match or compact reduced ratio wins immediately.
  if (reducedW <= 32 && reducedH <= 32) {
    return `${reducedW}:${reducedH}`
  }

  for (const preset of COMMON_ASPECT_RATIOS) {
    if (Math.abs(rawRatio - preset.ratio) / preset.ratio <= ASPECT_MATCH_TOLERANCE) {
      return `${preset.w}:${preset.h}`
    }
  }

  return `${reducedW}:${reducedH}`
}

/**
 * Normalize and format webcam resolution metadata.
 */
export function formatResolution(
  width: number | null | undefined,
  height: number | null | undefined
): FormattedResolution {
  const w = normalizePositiveInt(width)
  const h = normalizePositiveInt(height)
  if (w === null || h === null) {
    return {
      width: null,
      height: null,
      megapixels: null,
      megapixelsLabel: '—',
      aspectRatio: '—',
      rawRatio: null,
      label: '—',
      tier: 'unknown',
    }
  }

  const mp = Math.round(((w * h) / 1_000_000) * 100) / 100
  const mpLabel = mp >= 1 ? `${mp.toFixed(2)} MP` : `${(w * h / 1000).toFixed(0)} KP`

  return {
    width: w,
    height: h,
    megapixels: mp,
    megapixelsLabel: mpLabel,
    aspectRatio: formatAspectRatio(w, h),
    rawRatio: w / h,
    label: `${w} × ${h}`,
    tier: classifyResolutionTier(w, h),
  }
}

/**
 * Estimate frame rate and timing statistics from a sequence of frame intervals in milliseconds.
 * Non-finite, non-positive, or abnormally large (> 5000ms) intervals are discarded safely.
 */
export function estimateFpsFromIntervals(
  intervalsMs: ArrayLike<number> | null | undefined,
  minDeltaMs: number = DEFAULT_MIN_FRAME_DELTA_MS,
  maxDeltaMs: number = DEFAULT_MAX_FRAME_DELTA_MS
): FpsStats {
  const empty: FpsStats = {
    fps: null,
    avgDeltaMs: null,
    minDeltaMs: null,
    maxDeltaMs: null,
    jitterMs: null,
    validIntervals: 0,
    invalidIntervals: 0,
  }
  if (!intervalsMs) return empty
  const rawLen = Number(intervalsMs.length)
  if (!Number.isFinite(rawLen) || rawLen <= 0) return empty

  const minBound =
    typeof minDeltaMs === 'number' && Number.isFinite(minDeltaMs) && minDeltaMs > 0
      ? minDeltaMs
      : DEFAULT_MIN_FRAME_DELTA_MS
  const maxBound =
    typeof maxDeltaMs === 'number' && Number.isFinite(maxDeltaMs) && maxDeltaMs > minBound
      ? maxDeltaMs
      : DEFAULT_MAX_FRAME_DELTA_MS

  const len = Math.floor(rawLen)
  const valid: number[] = []
  let invalid = 0

  for (let i = 0; i < len; i += 1) {
    const val = intervalsMs[i]
    if (typeof val !== 'number' || !Number.isFinite(val) || val < minBound || val > maxBound) {
      invalid += 1
      continue
    }
    valid.push(val)
  }

  if (valid.length === 0) {
    return { ...empty, invalidIntervals: invalid }
  }

  let sum = 0
  let minVal = valid[0]
  let maxVal = valid[0]
  for (let i = 0; i < valid.length; i += 1) {
    const d = valid[i]
    sum += d
    if (d < minVal) minVal = d
    if (d > maxVal) maxVal = d
  }

  const avg = sum / valid.length
  let varianceSum = 0
  for (let i = 0; i < valid.length; i += 1) {
    const diff = valid[i] - avg
    varianceSum += diff * diff
  }
  const jitter = Math.sqrt(varianceSum / valid.length)
  const fps = 1000 / avg

  return {
    fps: Math.round(fps * 10) / 10,
    avgDeltaMs: Math.round(avg * 10) / 10,
    minDeltaMs: Math.round(minVal * 10) / 10,
    maxDeltaMs: Math.round(maxVal * 10) / 10,
    jitterMs: Math.round(jitter * 10) / 10,
    validIntervals: valid.length,
    invalidIntervals: invalid,
  }
}

/**
 * Estimate frame rate from a sequence of monotonic frame timestamps in milliseconds.
 */
export function estimateFpsFromTimestamps(
  timestampsMs: ArrayLike<number> | null | undefined,
  minDeltaMs: number = DEFAULT_MIN_FRAME_DELTA_MS,
  maxDeltaMs: number = DEFAULT_MAX_FRAME_DELTA_MS
): FpsStats {
  if (!timestampsMs) {
    return estimateFpsFromIntervals(null, minDeltaMs, maxDeltaMs)
  }
  const rawLen = Number(timestampsMs.length)
  if (!Number.isFinite(rawLen) || rawLen < 2) {
    return estimateFpsFromIntervals([], minDeltaMs, maxDeltaMs)
  }

  const len = Math.floor(rawLen)
  const intervals: number[] = []
  for (let i = 1; i < len; i += 1) {
    const prev = timestampsMs[i - 1]
    const curr = timestampsMs[i]
    if (typeof prev !== 'number' || typeof curr !== 'number' || !Number.isFinite(prev) || !Number.isFinite(curr)) {
      intervals.push(Number.NaN)
      continue
    }
    intervals.push(curr - prev)
  }
  return estimateFpsFromIntervals(intervals, minDeltaMs, maxDeltaMs)
}

/**
 * Classify a 0–255 luminance value into a human-friendly brightness grade.
 */
export function classifyBrightness(luma: number): BrightnessGrade | 'unknown' {
  if (typeof luma !== 'number' || !Number.isFinite(luma)) {
    return 'unknown'
  }
  const clamped = Math.max(0, Math.min(255, luma))
  if (clamped < 40) return 'very-dark'
  if (clamped < 85) return 'dark'
  if (clamped < 175) return 'balanced'
  if (clamped < 220) return 'bright'
  return 'overexposed'
}

/**
 * Compute mean Rec.709 luminance (0–255) and brightness grade from RGBA pixel data.
 * Non-finite channel values are skipped safely.
 */
export function computeFrameBrightness(
  rgbaPixels: ArrayLike<number> | null | undefined,
  sampleStride: number = 1
): BrightnessMetrics {
  const empty: BrightnessMetrics = {
    luma: null,
    percent: 0,
    grade: 'unknown',
    validSamples: 0,
    invalidSamples: 0,
  }
  if (!rgbaPixels) return empty
  const rawLen = Number(rgbaPixels.length)
  if (!Number.isFinite(rawLen) || rawLen < 4) return empty

  const stride =
    typeof sampleStride === 'number' && Number.isFinite(sampleStride) && sampleStride >= 1
      ? Math.floor(sampleStride)
      : 1
  const pixelCount = Math.floor(rawLen / 4)

  let sum = 0
  let validSamples = 0
  let invalidSamples = 0

  for (let p = 0; p < pixelCount; p += stride) {
    const idx = p * 4
    const r = rgbaPixels[idx]
    const g = rgbaPixels[idx + 1]
    const b = rgbaPixels[idx + 2]
    if (
      typeof r !== 'number' ||
      typeof g !== 'number' ||
      typeof b !== 'number' ||
      !Number.isFinite(r) ||
      !Number.isFinite(g) ||
      !Number.isFinite(b)
    ) {
      invalidSamples += 1
      continue
    }
    const cr = Math.max(0, Math.min(255, r))
    const cg = Math.max(0, Math.min(255, g))
    const cb = Math.max(0, Math.min(255, b))
    sum += 0.2126 * cr + 0.7152 * cg + 0.0722 * cb
    validSamples += 1
  }

  if (validSamples === 0) {
    return { ...empty, invalidSamples }
  }

  const luma = Math.round((sum / validSamples) * 10) / 10
  const percent = Math.round((luma / 255) * 1000) / 10

  return {
    luma,
    percent,
    grade: classifyBrightness(luma),
    validSamples,
    invalidSamples,
  }
}

/**
 * Mask potentially identifying hardware/serial tokens in a camera device label
 * while keeping the human-readable device name recognizable.
 */
export function maskDeviceLabel(
  rawLabel: string | null | undefined,
  fallback: string = 'Camera'
): string {
  if (typeof rawLabel !== 'string') return fallback
  const trimmed = rawLabel.trim()
  if (!trimmed) return fallback

  let sanitized = trimmed
    // Mask USB VID:PID tags such as (046d:0825) or [0c45:6713]
    .replace(/\(\s*[0-9a-f]{4}\s*:\s*[0-9a-f]{4}\s*\)/gi, '(****:****)')
    .replace(/\[\s*[0-9a-f]{4}\s*:\s*[0-9a-f]{4}\s*\]/gi, '[****:****]')
    // Mask explicit serial numbers like SN: ABC123456
    .replace(/\b(s\/?n|serial)\s*[:=#]?\s*[a-z0-9-]{4,}/gi, '$1: ****')
    // Mask long hex/alphanumeric UUID-like identifiers
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{12,}\b/gi, '****')
    // Mask long standalone digit/hex tokens (>= 6 chars containing digits)
    .replace(/\b(?=[a-z0-9]*\d)[a-z0-9]{6,}\b/gi, token =>
      token.length <= 4 ? token : `${token.slice(0, 2)}***${token.slice(-1)}`
    )
    .replace(/\s{2,}/g, ' ')
    .trim()

  if (!sanitized) return fallback
  if (sanitized.length > 64) {
    sanitized = `${sanitized.slice(0, 61)}...`
  }
  return sanitized
}

/**
 * Mask a raw MediaDeviceInfo.deviceId for safe local diagnostics display.
 */
export function maskDeviceId(rawId: string | null | undefined): string {
  if (typeof rawId !== 'string') return '—'
  const trimmed = rawId.trim()
  if (!trimmed) return '—'
  if (trimmed === 'default' || trimmed === 'communications') return trimmed
  if (trimmed.length <= 8) return '****'
  return `${trimmed.slice(0, 4)}…${trimmed.slice(-4)}`
}

/**
 * Normalize and sanitize a video MediaStreamTrack's settings for UI display.
 */
export function formatWebcamTrackInfo(
  raw: RawWebcamTrackInfo | null | undefined,
  fallbackLabel: string = 'Camera'
): FormattedWebcamTrackInfo {
  const safeRaw = raw ?? {}
  const resolution = formatResolution(safeRaw.width, safeRaw.height)

  const reportedFps =
    typeof safeRaw.frameRate === 'number' &&
    Number.isFinite(safeRaw.frameRate) &&
    safeRaw.frameRate > 0 &&
    safeRaw.frameRate <= 1000
      ? Math.round(safeRaw.frameRate * 10) / 10
      : null

  const facingRaw = typeof safeRaw.facingMode === 'string' ? safeRaw.facingMode : ''
  const facingMode: FormattedWebcamTrackInfo['facingMode'] =
    facingRaw === 'user' ||
    facingRaw === 'environment' ||
    facingRaw === 'left' ||
    facingRaw === 'right'
      ? facingRaw
      : 'unknown'

  const resizeMode =
    typeof safeRaw.resizeMode === 'string' && safeRaw.resizeMode.trim().length > 0
      ? safeRaw.resizeMode.trim()
      : null

  const hasRawLabel = typeof safeRaw.label === 'string' && safeRaw.label.trim().length > 0

  return {
    resolution,
    reportedFps,
    facingMode,
    resizeMode,
    deviceLabel: maskDeviceLabel(safeRaw.label, fallbackLabel),
    deviceIdMasked: maskDeviceId(safeRaw.deviceId),
    hasRawLabel,
    isLive: safeRaw.readyState === 'live',
  }
}

/**
 * Determine whether the current page context permits webcam capture (HTTPS or localhost).
 */
export function isSecureWebcamContext(ctx: SecureContextInput | null | undefined): boolean {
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
export function classifyWebcamError(
  error: unknown,
  context?: SecureContextInput | null
): WebcamErrorCode {
  if (context && !isSecureWebcamContext(context)) {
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
 * Build a safe, deterministic local PNG filename for a user-initiated webcam snapshot.
 */
export function buildSnapshotFilename(
  now: Date = new Date(),
  width?: number | null,
  height?: number | null
): string {
  const safeDate =
    now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date(0)
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const stamp =
    `${safeDate.getFullYear()}${pad2(safeDate.getMonth() + 1)}${pad2(safeDate.getDate())}` +
    `-${pad2(safeDate.getHours())}${pad2(safeDate.getMinutes())}${pad2(safeDate.getSeconds())}`
  const w = normalizePositiveInt(width)
  const h = normalizePositiveInt(height)
  const sizePart = w && h ? `-${w}x${h}` : ''
  return `webcam-snapshot-${stamp}${sizePart}.png`
}
