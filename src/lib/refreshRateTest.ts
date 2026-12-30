export const STANDARD_REFRESH_RATES = [
  24, 30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 200, 240, 300, 360, 480,
] as const

export const SAMPLE_WINDOW_OPTIONS = [60, 120, 240, 360] as const
export const DEFAULT_SAMPLE_WINDOW_SIZE = 120
export const DEFAULT_MIN_INTERVAL_MS = 1
export const DEFAULT_MAX_INTERVAL_MS = 250
export const DEFAULT_MIN_SAMPLES_FOR_TIER = 15

export type TierConfidence = 'low' | 'medium' | 'high'

export interface RefreshRateTierEstimate {
  tierHz: number
  measuredFps: number
  deltaHz: number
  deltaPercent: number
  confidence: TierConfidence
}

export interface SanitizeOptions {
  minIntervalMs?: number
  maxIntervalMs?: number
  filterOutliers?: boolean
}

export interface SanitizeResult {
  validIntervals: number[]
  invalidCount: number
  outlierCount: number
  filteredCount: number
}

export interface FrameStatsOptions extends SanitizeOptions {
  windowSize?: number
  minSamplesForTier?: number
  tiers?: readonly number[]
  dropMultiplier?: number
}

export interface FrameStats {
  rawCount: number
  sampleCount: number
  invalidCount: number
  outlierCount: number
  filteredCount: number
  avgIntervalMs: number
  medianIntervalMs: number
  minIntervalMs: number
  maxIntervalMs: number
  p95IntervalMs: number
  stdDevIntervalMs: number
  currentIntervalMs: number
  avgFps: number
  medianFps: number
  minFps: number
  maxFps: number
  currentFps: number
  stabilityScore: number
  dropCount: number
  estimatedTier: RefreshRateTierEstimate | null
}

/**
 * Compute elapsed milliseconds between two consecutive timestamps.
 * Returns null if either value is invalid or the delta is non-positive.
 */
export function computeIntervalDelta(
  prevTimestamp: number,
  currTimestamp: number,
): number | null {
  if (
    typeof prevTimestamp !== 'number' ||
    typeof currTimestamp !== 'number' ||
    !Number.isFinite(prevTimestamp) ||
    !Number.isFinite(currTimestamp)
  ) {
    return null
  }
  const delta = currTimestamp - prevTimestamp
  if (!Number.isFinite(delta) || delta <= 0) {
    return null
  }
  return delta
}

/**
 * Convert a frame interval in milliseconds to frames per second.
 * Returns 0 for invalid or non-positive inputs.
 */
export function intervalToFps(intervalMs: number): number {
  if (typeof intervalMs !== 'number' || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    return 0
  }
  return 1000 / intervalMs
}

/**
 * Convert frames per second to a frame interval in milliseconds.
 * Returns 0 for invalid or non-positive inputs.
 */
export function fpsToInterval(fps: number): number {
  if (typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0) {
    return 0
  }
  return 1000 / fps
}

/**
 * Filter invalid values and optional timing outliers from a list of frame intervals.
 * Preserves input order without mutating the source array.
 */
export function sanitizeIntervals(
  rawIntervals: readonly number[],
  options: SanitizeOptions = {},
): SanitizeResult {
  if (!Array.isArray(rawIntervals) || rawIntervals.length === 0) {
    return {
      validIntervals: [],
      invalidCount: 0,
      outlierCount: 0,
      filteredCount: 0,
    }
  }

  const filterOutliers = options.filterOutliers ?? true
  const minMs =
    typeof options.minIntervalMs === 'number' && Number.isFinite(options.minIntervalMs) && options.minIntervalMs >= 0
      ? options.minIntervalMs
      : DEFAULT_MIN_INTERVAL_MS
  const maxMs =
    typeof options.maxIntervalMs === 'number' && Number.isFinite(options.maxIntervalMs) && options.maxIntervalMs > minMs
      ? options.maxIntervalMs
      : DEFAULT_MAX_INTERVAL_MS

  const validIntervals: number[] = []
  let invalidCount = 0
  let outlierCount = 0

  for (const val of rawIntervals) {
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
      invalidCount += 1
      continue
    }
    if (filterOutliers && (val < minMs || val > maxMs)) {
      outlierCount += 1
      continue
    }
    validIntervals.push(val)
  }

  return {
    validIntervals,
    invalidCount,
    outlierCount,
    filteredCount: invalidCount + outlierCount,
  }
}

/**
 * Append a new interval sample to a rolling window buffer without mutating the source array.
 * Invalid/non-finite/non-positive samples are ignored.
 */
export function pushSampleWindow(
  window: readonly number[],
  sample: number,
  maxSize: number = DEFAULT_SAMPLE_WINDOW_SIZE,
): number[] {
  const safeMax =
    typeof maxSize === 'number' && Number.isFinite(maxSize) && maxSize >= 1
      ? Math.floor(maxSize)
      : DEFAULT_SAMPLE_WINDOW_SIZE

  const base = Array.isArray(window) ? window : []
  if (typeof sample !== 'number' || !Number.isFinite(sample) || sample <= 0) {
    return base.length > safeMax ? base.slice(-safeMax) : [...base]
  }

  const next = [...base, sample]
  return next.length > safeMax ? next.slice(-safeMax) : next
}

/**
 * Return the latest `windowSize` items from an array without mutating it.
 */
export function takeWindow<T>(items: readonly T[], windowSize: number): T[] {
  if (!Array.isArray(items) || items.length === 0) {
    return []
  }
  if (typeof windowSize !== 'number' || !Number.isFinite(windowSize) || windowSize < 1) {
    return [...items]
  }
  const safeSize = Math.floor(windowSize)
  return items.length > safeSize ? items.slice(-safeSize) : [...items]
}

/**
 * Compute linear-interpolated percentile on an already-sorted non-empty numeric array.
 */
function percentileSorted(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  if (sorted.length === 1) return sorted[0]
  const clampedP = Math.max(0, Math.min(1, p))
  const idx = (sorted.length - 1) * clampedP
  const low = Math.floor(idx)
  const high = Math.ceil(idx)
  if (low === high) return sorted[low]
  const weight = idx - low
  return sorted[low] * (1 - weight) + sorted[high] * weight
}

/**
 * Estimate the nearest standard display refresh rate tier from a measured FPS value.
 * This is strictly a heuristic estimate based on requestAnimationFrame cadence.
 */
export function estimateRefreshRateTier(
  fps: number,
  sampleCount: number = 0,
  tiers: readonly number[] = STANDARD_REFRESH_RATES,
): RefreshRateTierEstimate | null {
  if (typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0) {
    return null
  }
  const validTiers = tiers.filter(t => typeof t === 'number' && Number.isFinite(t) && t > 0)
  if (validTiers.length === 0) {
    return null
  }

  let nearest = validTiers[0]
  let smallestDiff = Math.abs(fps - nearest)
  for (let i = 1; i < validTiers.length; i += 1) {
    const diff = Math.abs(fps - validTiers[i])
    if (diff < smallestDiff) {
      smallestDiff = diff
      nearest = validTiers[i]
    }
  }

  const deltaHz = fps - nearest
  const deltaPercent = (deltaHz / nearest) * 100
  const absPct = Math.abs(deltaPercent)
  const safeSamples =
    typeof sampleCount === 'number' && Number.isFinite(sampleCount) && sampleCount > 0
      ? Math.floor(sampleCount)
      : 0

  let confidence: TierConfidence = 'low'
  if (safeSamples >= 45 && absPct <= 3) {
    confidence = 'high'
  } else if (safeSamples >= DEFAULT_MIN_SAMPLES_FOR_TIER && absPct <= 8) {
    confidence = 'medium'
  }

  return {
    tierHz: nearest,
    measuredFps: fps,
    deltaHz,
    deltaPercent,
    confidence,
  }
}

/**
 * Determine whether a frame interval exceeds the expected frame budget by a multiplier.
 */
export function isFrameDrop(
  intervalMs: number,
  targetFps: number,
  multiplier: number = 1.5,
): boolean {
  if (
    typeof intervalMs !== 'number' ||
    !Number.isFinite(intervalMs) ||
    intervalMs <= 0 ||
    typeof targetFps !== 'number' ||
    !Number.isFinite(targetFps) ||
    targetFps <= 0
  ) {
    return false
  }
  const safeMultiplier =
    typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 1
      ? multiplier
      : 1.5
  const budgetMs = fpsToInterval(targetFps)
  return intervalMs > budgetMs * safeMultiplier
}

/**
 * Count how many intervals in a list qualify as dropped/stuttered frames.
 */
export function countFrameDrops(
  intervals: readonly number[],
  targetFps: number,
  multiplier: number = 1.5,
): number {
  if (!Array.isArray(intervals) || intervals.length === 0) return 0
  let count = 0
  for (const val of intervals) {
    if (isFrameDrop(val, targetFps, multiplier)) {
      count += 1
    }
  }
  return count
}

/**
 * Compute full frame interval and FPS statistics from raw frame intervals.
 */
export function computeFrameStats(
  rawIntervals: readonly number[],
  options: FrameStatsOptions = {},
): FrameStats {
  const rawCount = Array.isArray(rawIntervals) ? rawIntervals.length : 0
  const sanitized = sanitizeIntervals(rawIntervals, options)

  const windowed =
    typeof options.windowSize === 'number' && Number.isFinite(options.windowSize) && options.windowSize >= 1
      ? takeWindow(sanitized.validIntervals, options.windowSize)
      : sanitized.validIntervals

  if (windowed.length === 0) {
    return {
      rawCount,
      sampleCount: 0,
      invalidCount: sanitized.invalidCount,
      outlierCount: sanitized.outlierCount,
      filteredCount: sanitized.filteredCount,
      avgIntervalMs: 0,
      medianIntervalMs: 0,
      minIntervalMs: 0,
      maxIntervalMs: 0,
      p95IntervalMs: 0,
      stdDevIntervalMs: 0,
      currentIntervalMs: 0,
      avgFps: 0,
      medianFps: 0,
      minFps: 0,
      maxFps: 0,
      currentFps: 0,
      stabilityScore: 0,
      dropCount: 0,
      estimatedTier: null,
    }
  }

  let sum = 0
  for (const v of windowed) {
    sum += v
  }
  const avgIntervalMs = sum / windowed.length

  const sorted = [...windowed].sort((a, b) => a - b)
  const minIntervalMs = sorted[0]
  const maxIntervalMs = sorted[sorted.length - 1]
  const medianIntervalMs = percentileSorted(sorted, 0.5)
  const p95IntervalMs = percentileSorted(sorted, 0.95)

  let varianceSum = 0
  for (const v of windowed) {
    const diff = v - avgIntervalMs
    varianceSum += diff * diff
  }
  const stdDevIntervalMs = Math.sqrt(varianceSum / windowed.length)

  const currentIntervalMs = windowed[windowed.length - 1]
  const avgFps = intervalToFps(avgIntervalMs)
  const medianFps = intervalToFps(medianIntervalMs)
  const minFps = intervalToFps(maxIntervalMs)
  const maxFps = intervalToFps(minIntervalMs)
  const currentFps = intervalToFps(currentIntervalMs)

  const cv = avgIntervalMs > 0 ? stdDevIntervalMs / avgIntervalMs : 1
  const stabilityScore = Math.max(0, Math.min(100, Math.round((1 - cv) * 100)))

  const minSamplesForTier =
    typeof options.minSamplesForTier === 'number' &&
    Number.isFinite(options.minSamplesForTier) &&
    options.minSamplesForTier >= 1
      ? Math.floor(options.minSamplesForTier)
      : 1

  const estimatedTier =
    windowed.length >= minSamplesForTier
      ? estimateRefreshRateTier(medianFps, windowed.length, options.tiers)
      : null

  const referenceFps = estimatedTier ? estimatedTier.tierHz : medianFps
  const dropCount = countFrameDrops(windowed, referenceFps, options.dropMultiplier)

  return {
    rawCount,
    sampleCount: windowed.length,
    invalidCount: sanitized.invalidCount,
    outlierCount: sanitized.outlierCount,
    filteredCount: sanitized.filteredCount,
    avgIntervalMs,
    medianIntervalMs,
    minIntervalMs,
    maxIntervalMs,
    p95IntervalMs,
    stdDevIntervalMs,
    currentIntervalMs,
    avgFps,
    medianFps,
    minFps,
    maxFps,
    currentFps,
    stabilityScore,
    dropCount,
    estimatedTier,
  }
}

/**
 * Format a numeric metric safely, returning "--" for non-finite or non-positive values when required.
 */
export function formatMetric(
  value: number,
  decimals: number = 1,
  allowZero: boolean = false,
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--'
  if (!allowZero && value <= 0) return '--'
  return value.toFixed(decimals)
}

/**
 * Check whether the runtime supports requestAnimationFrame.
 */
export function isRafSupported(
  globalObj: { requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown } | undefined =
    typeof window !== 'undefined' ? window : undefined,
): boolean {
  return Boolean(
    globalObj &&
      typeof globalObj.requestAnimationFrame === 'function' &&
      typeof globalObj.cancelAnimationFrame === 'function',
  )
}
