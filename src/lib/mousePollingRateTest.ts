/**
 * Pure frontend mouse polling rate calculation helpers.
 *
 * Note: Browser pointer event coalescing, OS input scheduling, and display
 * compositor batching can alter observed timestamps. Measured Hz values and
 * matched polling tiers should always be treated as estimates.
 */

export const STANDARD_POLLING_RATES = [125, 250, 500, 1000, 2000, 4000, 8000] as const

export const DEFAULT_MAX_IDLE_GAP_MS = 250
export const DEFAULT_RECENT_WINDOW_SIZE = 120
export const DEFAULT_MAX_HISTORY_SIZE = 5000
export const DEFAULT_SMOOTHING_SAMPLES = 8
export const DEFAULT_MIN_SAMPLES_FOR_TIER = 10

export type PollingRejectReason =
  | 'invalid_timestamp'
  | 'backwards_timestamp'
  | 'zero_interval'
  | 'idle_gap'

export type TierConfidence = 'low' | 'medium' | 'high'

export type PointerInputType = 'mouse' | 'pen' | 'touch' | 'unknown'

export type DistributionBucketId =
  | 'lt_0_375'
  | '0_375_to_0_75'
  | '0_75_to_1_5'
  | '1_5_to_3'
  | '3_to_6'
  | '6_to_12'
  | 'gte_12'

export interface DistributionBucketDef {
  id: DistributionBucketId
  minMs: number
  maxMs: number | null
  approxTierLabel: string
  rangeLabel: string
}

export const DISTRIBUTION_BUCKET_DEFS: readonly DistributionBucketDef[] = [
  {
    id: 'lt_0_375',
    minMs: 0,
    maxMs: 0.375,
    approxTierLabel: '4000–8000+ Hz',
    rangeLabel: '< 0.375 ms',
  },
  {
    id: '0_375_to_0_75',
    minMs: 0.375,
    maxMs: 0.75,
    approxTierLabel: '~2000 Hz',
    rangeLabel: '0.375–0.75 ms',
  },
  {
    id: '0_75_to_1_5',
    minMs: 0.75,
    maxMs: 1.5,
    approxTierLabel: '~1000 Hz',
    rangeLabel: '0.75–1.5 ms',
  },
  {
    id: '1_5_to_3',
    minMs: 1.5,
    maxMs: 3,
    approxTierLabel: '~500 Hz',
    rangeLabel: '1.5–3 ms',
  },
  {
    id: '3_to_6',
    minMs: 3,
    maxMs: 6,
    approxTierLabel: '~250 Hz',
    rangeLabel: '3–6 ms',
  },
  {
    id: '6_to_12',
    minMs: 6,
    maxMs: 12,
    approxTierLabel: '~125 Hz',
    rangeLabel: '6–12 ms',
  },
  {
    id: 'gte_12',
    minMs: 12,
    maxMs: null,
    approxTierLabel: '< 83 Hz',
    rangeLabel: '≥ 12 ms',
  },
] as const

export interface IntervalDistributionBucket extends DistributionBucketDef {
  count: number
  ratio: number
  percent: number
}

export interface PollingTierEstimate {
  tierHz: number
  measuredHz: number
  deltaHz: number
  deltaPercent: number
  confidence: TierConfidence
}

export interface IntervalSample {
  seq: number
  intervalMs: number
  hz: number
  timestampMs: number
  bucketId: DistributionBucketId
}

export interface ComputePollingStatsOptions {
  tiers?: readonly number[]
  minSamplesForTier?: number
  smoothingSamples?: number
}

export interface PollingStats {
  sampleCount: number
  currentIntervalMs: number | null
  currentHz: number
  smoothedHz: number
  avgIntervalMs: number | null
  avgHz: number
  peakHz: number
  minHz: number
  medianIntervalMs: number | null
  medianHz: number
  minIntervalMs: number | null
  maxIntervalMs: number | null
  p95IntervalMs: number | null
  stdDevIntervalMs: number | null
  stabilityScore: number
  estimatedTier: PollingTierEstimate | null
  distribution: IntervalDistributionBucket[]
}

export interface PollingSessionOptions {
  maxGapMs?: unknown
  recentWindowSize?: unknown
  maxHistorySize?: unknown
  minSamplesForTier?: unknown
  smoothingSamples?: unknown
}

export interface PollingSessionConfig {
  maxGapMs: number
  recentWindowSize: number
  maxHistorySize: number
  minSamplesForTier: number
  smoothingSamples: number
}

export interface PollingSessionState {
  config: PollingSessionConfig
  lastTimestampMs: number | null
  pointerType: PointerInputType
  seq: number
  rawEventCount: number
  intervalCount: number
  invalidCount: number
  zeroIntervalCount: number
  backwardsCount: number
  idleGapCount: number
  sumIntervalMs: number
  minIntervalMs: number | null
  maxIntervalMs: number | null
  peakHz: number
  currentIntervalMs: number | null
  currentHz: number
  historyTruncated: boolean
  intervalHistory: number[]
  recentSamples: IntervalSample[]
  bucketCounts: Record<DistributionBucketId, number>
}

export interface RecordTimestampResult {
  accepted: boolean
  intervalRecorded: boolean
  reason?: PollingRejectReason
  sample?: IntervalSample
}

export interface RecordBatchResult {
  acceptedCount: number
  intervalCount: number
  rejectedCount: number
  reasons: Partial<Record<PollingRejectReason, number>>
}

export interface PollingReportLabels {
  title: string
  estimateNote: string
  pointerTypeLabel: string
  pointerTypeValue: string
  eventCountLabel: string
  sampleCountLabel: string
  estimatedTierLabel: string
  currentHzLabel: string
  avgHzLabel: string
  medianHzLabel: string
  peakHzLabel: string
  avgIntervalLabel: string
  minMaxIntervalLabel: string
  p95IntervalLabel: string
  jitterLabel: string
  ignoredLabel: string
  coalescedLabel: string
  coalescedValue: string
  distributionLabel: string
  notEnoughData: string
}

function roundTo(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const rounded = Math.round(value)
  if (rounded < min) return min
  if (rounded > max) return max
  return rounded
}

function sanitizePositiveNumber(value: unknown, fallback: number, min = 0.01): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min) return fallback
  return value
}

export function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function normalizePointerType(raw: unknown): PointerInputType {
  if (raw === 'mouse' || raw === 'pen' || raw === 'touch') return raw
  return 'unknown'
}

export function intervalToHz(intervalMs: unknown): number {
  if (typeof intervalMs !== 'number' || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    return 0
  }
  const hz = 1000 / intervalMs
  return Number.isFinite(hz) ? hz : 0
}

export function hzToIntervalMs(hz: unknown): number {
  if (typeof hz !== 'number' || !Number.isFinite(hz) || hz <= 0) {
    return 0
  }
  const ms = 1000 / hz
  return Number.isFinite(ms) ? ms : 0
}

export function computeIntervalDelta(
  previousTimestampMs: unknown,
  currentTimestampMs: unknown,
  maxGapMs: unknown = DEFAULT_MAX_IDLE_GAP_MS,
): { ok: true; intervalMs: number } | { ok: false; reason: PollingRejectReason } {
  if (!isValidTimestamp(previousTimestampMs) || !isValidTimestamp(currentTimestampMs)) {
    return { ok: false, reason: 'invalid_timestamp' }
  }
  if (currentTimestampMs < previousTimestampMs) {
    return { ok: false, reason: 'backwards_timestamp' }
  }
  const delta = currentTimestampMs - previousTimestampMs
  if (!Number.isFinite(delta)) {
    return { ok: false, reason: 'invalid_timestamp' }
  }
  if (delta === 0) {
    return { ok: false, reason: 'zero_interval' }
  }
  const safeMaxGap = sanitizePositiveNumber(maxGapMs, DEFAULT_MAX_IDLE_GAP_MS, 1)
  if (delta > safeMaxGap) {
    return { ok: false, reason: 'idle_gap' }
  }
  return { ok: true, intervalMs: delta }
}

export function classifyIntervalBucket(intervalMs: unknown): DistributionBucketId {
  if (typeof intervalMs !== 'number' || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    return 'gte_12'
  }
  for (const def of DISTRIBUTION_BUCKET_DEFS) {
    if (def.maxMs === null || intervalMs < def.maxMs) {
      return def.id
    }
  }
  return 'gte_12'
}

export function createEmptyBucketCounts(): Record<DistributionBucketId, number> {
  return {
    lt_0_375: 0,
    '0_375_to_0_75': 0,
    '0_75_to_1_5': 0,
    '1_5_to_3': 0,
    '3_to_6': 0,
    '6_to_12': 0,
    gte_12: 0,
  }
}

export function buildDistributionFromCounts(
  counts: Readonly<Record<DistributionBucketId, number>>,
): IntervalDistributionBucket[] {
  let total = 0
  for (const def of DISTRIBUTION_BUCKET_DEFS) {
    const c = counts[def.id]
    if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
      total += c
    }
  }

  return DISTRIBUTION_BUCKET_DEFS.map(def => {
    const rawCount = counts[def.id]
    const count = typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount > 0 ? rawCount : 0
    const ratio = total > 0 ? count / total : 0
    return {
      ...def,
      count,
      ratio,
      percent: roundTo(ratio * 100, 1),
    }
  })
}

export function computeIntervalDistribution(
  intervals: readonly unknown[],
): IntervalDistributionBucket[] {
  const counts = createEmptyBucketCounts()
  if (Array.isArray(intervals)) {
    for (const raw of intervals) {
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
        continue
      }
      counts[classifyIntervalBucket(raw)] += 1
    }
  }
  return buildDistributionFromCounts(counts)
}

function percentileSorted(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  if (sorted.length === 1) return sorted[0]
  const clamped = Math.max(0, Math.min(1, p))
  const idx = (sorted.length - 1) * clamped
  const lower = Math.floor(idx)
  const upper = Math.ceil(idx)
  if (lower === upper) return sorted[lower]
  const weight = idx - lower
  return sorted[lower] + (sorted[upper] - sorted[lower]) * weight
}

/**
 * Snap a measured polling rate (Hz) to the nearest standard mouse polling rate tier.
 * Uses relative distance in Hz so lower tiers (125 vs 250) and higher tiers (1000 vs 2000)
 * behave intuitively. Always treat the returned tier as an estimate.
 */
export function estimatePollingTier(
  measuredHz: unknown,
  sampleCount = DEFAULT_MIN_SAMPLES_FOR_TIER,
  options: { tiers?: readonly number[]; minSamples?: number } = {},
): PollingTierEstimate | null {
  if (typeof measuredHz !== 'number' || !Number.isFinite(measuredHz) || measuredHz <= 0) {
    return null
  }
  const minSamples = clampInt(options.minSamples, DEFAULT_MIN_SAMPLES_FOR_TIER, 1, 10000)
  const safeCount = typeof sampleCount === 'number' && Number.isFinite(sampleCount) ? Math.floor(sampleCount) : 0
  if (safeCount < minSamples) {
    return null
  }

  const rawTiers = options.tiers ?? STANDARD_POLLING_RATES
  const tiers = rawTiers
    .filter(t => typeof t === 'number' && Number.isFinite(t) && t > 0)
    .slice()
    .sort((a, b) => a - b)

  if (tiers.length === 0) return null

  let bestTier = tiers[0]
  let bestLogDist = Math.abs(Math.log2(measuredHz / bestTier))

  for (let i = 1; i < tiers.length; i += 1) {
    const tier = tiers[i]
    const logDist = Math.abs(Math.log2(measuredHz / tier))
    if (logDist < bestLogDist) {
      bestLogDist = logDist
      bestTier = tier
    }
  }

  const deltaHz = measuredHz - bestTier
  const deltaPercent = (Math.abs(deltaHz) / bestTier) * 100

  let confidence: TierConfidence = 'low'
  if (deltaPercent <= 8 && safeCount >= Math.max(minSamples * 2, 20)) {
    confidence = 'high'
  } else if (deltaPercent <= 18 && safeCount >= minSamples) {
    confidence = 'medium'
  }

  return {
    tierHz: bestTier,
    measuredHz: roundTo(measuredHz, 1),
    deltaHz: roundTo(deltaHz, 1),
    deltaPercent: roundTo(deltaPercent, 1),
    confidence,
  }
}

export function computePollingStats(
  rawIntervals: readonly unknown[],
  options: ComputePollingStatsOptions = {},
): PollingStats {
  const distributionCounts = createEmptyBucketCounts()
  const valid: number[] = []

  if (Array.isArray(rawIntervals)) {
    for (const raw of rawIntervals) {
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
        continue
      }
      valid.push(raw)
      distributionCounts[classifyIntervalBucket(raw)] += 1
    }
  }

  if (valid.length === 0) {
    return {
      sampleCount: 0,
      currentIntervalMs: null,
      currentHz: 0,
      smoothedHz: 0,
      avgIntervalMs: null,
      avgHz: 0,
      peakHz: 0,
      minHz: 0,
      medianIntervalMs: null,
      medianHz: 0,
      minIntervalMs: null,
      maxIntervalMs: null,
      p95IntervalMs: null,
      stdDevIntervalMs: null,
      stabilityScore: 0,
      estimatedTier: null,
      distribution: buildDistributionFromCounts(distributionCounts),
    }
  }

  let sum = 0
  let minMs = valid[0]
  let maxMs = valid[0]
  for (const v of valid) {
    sum += v
    if (v < minMs) minMs = v
    if (v > maxMs) maxMs = v
  }

  const avgMs = sum / valid.length
  const sorted = valid.slice().sort((a, b) => a - b)
  const medianMs = percentileSorted(sorted, 0.5)
  const p95Ms = percentileSorted(sorted, 0.95)

  let varianceSum = 0
  for (const v of valid) {
    const diff = v - avgMs
    varianceSum += diff * diff
  }
  const stdDevMs = Math.sqrt(varianceSum / valid.length)

  const cv = avgMs > 0 ? stdDevMs / avgMs : 1
  const stabilityScore = Math.max(0, Math.min(100, Math.round((1 - Math.min(cv, 1)) * 100)))

  const currentIntervalMs = valid[valid.length - 1]
  const currentHz = intervalToHz(currentIntervalMs)

  const smoothN = clampInt(options.smoothingSamples, DEFAULT_SMOOTHING_SAMPLES, 1, 200)
  const tail = valid.slice(-smoothN)
  const tailAvgMs = tail.reduce((acc, v) => acc + v, 0) / tail.length
  const smoothedHz = intervalToHz(tailAvgMs)

  const avgHz = intervalToHz(avgMs)
  const medianHz = intervalToHz(medianMs)
  const peakHz = intervalToHz(minMs)
  const minHz = intervalToHz(maxMs)

  const estimatedTier = estimatePollingTier(medianHz, valid.length, {
    tiers: options.tiers,
    minSamples: options.minSamplesForTier,
  })

  return {
    sampleCount: valid.length,
    currentIntervalMs: roundTo(currentIntervalMs, 3),
    currentHz: roundTo(currentHz, 1),
    smoothedHz: roundTo(smoothedHz, 1),
    avgIntervalMs: roundTo(avgMs, 3),
    avgHz: roundTo(avgHz, 1),
    peakHz: roundTo(peakHz, 1),
    minHz: roundTo(minHz, 1),
    medianIntervalMs: roundTo(medianMs, 3),
    medianHz: roundTo(medianHz, 1),
    minIntervalMs: roundTo(minMs, 3),
    maxIntervalMs: roundTo(maxMs, 3),
    p95IntervalMs: roundTo(p95Ms, 3),
    stdDevIntervalMs: roundTo(stdDevMs, 3),
    stabilityScore,
    estimatedTier,
    distribution: buildDistributionFromCounts(distributionCounts),
  }
}

export function createPollingSessionState(
  options: PollingSessionOptions = {},
): PollingSessionState {
  const config: PollingSessionConfig = {
    maxGapMs: sanitizePositiveNumber(options.maxGapMs, DEFAULT_MAX_IDLE_GAP_MS, 1),
    recentWindowSize: clampInt(options.recentWindowSize, DEFAULT_RECENT_WINDOW_SIZE, 10, 500),
    maxHistorySize: clampInt(options.maxHistorySize, DEFAULT_MAX_HISTORY_SIZE, 50, 20000),
    minSamplesForTier: clampInt(options.minSamplesForTier, DEFAULT_MIN_SAMPLES_FOR_TIER, 1, 1000),
    smoothingSamples: clampInt(options.smoothingSamples, DEFAULT_SMOOTHING_SAMPLES, 1, 200),
  }

  return {
    config,
    lastTimestampMs: null,
    pointerType: 'unknown',
    seq: 0,
    rawEventCount: 0,
    intervalCount: 0,
    invalidCount: 0,
    zeroIntervalCount: 0,
    backwardsCount: 0,
    idleGapCount: 0,
    sumIntervalMs: 0,
    minIntervalMs: null,
    maxIntervalMs: null,
    peakHz: 0,
    currentIntervalMs: null,
    currentHz: 0,
    historyTruncated: false,
    intervalHistory: [],
    recentSamples: [],
    bucketCounts: createEmptyBucketCounts(),
  }
}

/**
 * Mutates `state` in place for zero-allocation high-frequency event ingestion.
 */
export function recordPointerTimestamp(
  state: PollingSessionState,
  timestampMs: unknown,
  pointerType?: unknown,
): RecordTimestampResult {
  if (!isValidTimestamp(timestampMs)) {
    state.invalidCount += 1
    return { accepted: false, intervalRecorded: false, reason: 'invalid_timestamp' }
  }

  if (pointerType !== undefined) {
    state.pointerType = normalizePointerType(pointerType)
  }

  state.rawEventCount += 1

  if (state.lastTimestampMs === null) {
    state.lastTimestampMs = timestampMs
    return { accepted: true, intervalRecorded: false }
  }

  const deltaResult = computeIntervalDelta(
    state.lastTimestampMs,
    timestampMs,
    state.config.maxGapMs,
  )

  if ('reason' in deltaResult) {
    const { reason } = deltaResult
    if (reason === 'zero_interval') {
      state.zeroIntervalCount += 1
    } else if (reason === 'backwards_timestamp') {
      state.backwardsCount += 1
    } else if (reason === 'idle_gap') {
      state.idleGapCount += 1
      state.lastTimestampMs = timestampMs
    } else {
      state.invalidCount += 1
    }
    return { accepted: false, intervalRecorded: false, reason }
  }

  const intervalMs = (deltaResult as { ok: true; intervalMs: number }).intervalMs
  const hz = intervalToHz(intervalMs)
  const bucketId = classifyIntervalBucket(intervalMs)

  state.lastTimestampMs = timestampMs
  state.seq += 1
  state.intervalCount += 1
  state.sumIntervalMs += intervalMs
  state.currentIntervalMs = intervalMs
  state.currentHz = hz
  if (state.minIntervalMs === null || intervalMs < state.minIntervalMs) {
    state.minIntervalMs = intervalMs
  }
  if (state.maxIntervalMs === null || intervalMs > state.maxIntervalMs) {
    state.maxIntervalMs = intervalMs
  }
  if (hz > state.peakHz) {
    state.peakHz = hz
  }

  state.bucketCounts[bucketId] += 1

  state.intervalHistory.push(intervalMs)
  if (state.intervalHistory.length > state.config.maxHistorySize) {
    state.intervalHistory.shift()
    state.historyTruncated = true
  }

  const sample: IntervalSample = {
    seq: state.seq,
    intervalMs,
    hz,
    timestampMs,
    bucketId,
  }
  state.recentSamples.push(sample)
  if (state.recentSamples.length > state.config.recentWindowSize) {
    state.recentSamples.shift()
  }

  return { accepted: true, intervalRecorded: true, sample }
}

export function recordPointerBatch(
  state: PollingSessionState,
  timestamps: readonly unknown[],
  pointerType?: unknown,
): RecordBatchResult {
  const result: RecordBatchResult = {
    acceptedCount: 0,
    intervalCount: 0,
    rejectedCount: 0,
    reasons: {},
  }
  if (!Array.isArray(timestamps)) {
    return result
  }
  for (const ts of timestamps) {
    const r = recordPointerTimestamp(state, ts, pointerType)
    if (r.accepted) {
      result.acceptedCount += 1
      if (r.intervalRecorded) {
        result.intervalCount += 1
      }
    } else {
      result.rejectedCount += 1
      if (r.reason) {
        result.reasons[r.reason] = (result.reasons[r.reason] ?? 0) + 1
      }
    }
  }
  return result
}

export function getSessionStats(state: PollingSessionState): PollingStats {
  const base = computePollingStats(state.intervalHistory, {
    minSamplesForTier: state.config.minSamplesForTier,
    smoothingSamples: state.config.smoothingSamples,
  })

  if (state.intervalCount === 0) {
    return base
  }

  const overallAvgMs = state.sumIntervalMs / state.intervalCount
  const overallAvgHz = intervalToHz(overallAvgMs)

  return {
    ...base,
    sampleCount: state.intervalCount,
    currentIntervalMs: state.currentIntervalMs !== null ? roundTo(state.currentIntervalMs, 3) : null,
    currentHz: roundTo(state.currentHz, 1),
    avgIntervalMs: roundTo(overallAvgMs, 3),
    avgHz: roundTo(overallAvgHz, 1),
    peakHz: roundTo(state.peakHz, 1),
    minHz: state.maxIntervalMs !== null ? roundTo(intervalToHz(state.maxIntervalMs), 1) : 0,
    minIntervalMs: state.minIntervalMs !== null ? roundTo(state.minIntervalMs, 3) : null,
    maxIntervalMs: state.maxIntervalMs !== null ? roundTo(state.maxIntervalMs, 3) : null,
    distribution: buildDistributionFromCounts(state.bucketCounts),
  }
}

export function resetPollingSessionState(state: PollingSessionState): PollingSessionState {
  return createPollingSessionState(state.config)
}

export function getTotalIgnoredCount(state: PollingSessionState): number {
  return (
    state.invalidCount +
    state.zeroIntervalCount +
    state.backwardsCount +
    state.idleGapCount
  )
}

export function formatHz(hz: number, decimals = 0): string {
  if (!Number.isFinite(hz) || hz <= 0) return '—'
  if (decimals <= 0) return `${Math.round(hz)} Hz`
  return `${roundTo(hz, decimals).toFixed(decimals)} Hz`
}

export function formatIntervalMs(ms: number | null, decimals = 2): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '—'
  return `${roundTo(ms, decimals).toFixed(decimals)} ms`
}

export function formatPollingReport(
  state: PollingSessionState,
  labels: PollingReportLabels,
): string {
  const stats = getSessionStats(state)
  const ignored = getTotalIgnoredCount(state)
  const lines = [
    labels.title,
    `${labels.pointerTypeLabel}: ${labels.pointerTypeValue}`,
    `${labels.coalescedLabel}: ${labels.coalescedValue}`,
    `${labels.eventCountLabel}: ${state.rawEventCount}`,
    `${labels.sampleCountLabel}: ${stats.sampleCount}`,
    `${labels.estimatedTierLabel}: ${
      stats.estimatedTier ? `~${stats.estimatedTier.tierHz} Hz` : labels.notEnoughData
    }`,
    `${labels.currentHzLabel}: ${formatHz(stats.smoothedHz, 1)}`,
    `${labels.avgHzLabel}: ${formatHz(stats.avgHz, 1)}`,
    `${labels.medianHzLabel}: ${formatHz(stats.medianHz, 1)}`,
    `${labels.peakHzLabel}: ${formatHz(stats.peakHz, 1)}`,
    `${labels.avgIntervalLabel}: ${formatIntervalMs(stats.avgIntervalMs)}`,
    `${labels.minMaxIntervalLabel}: ${formatIntervalMs(stats.minIntervalMs)} / ${formatIntervalMs(stats.maxIntervalMs)}`,
    `${labels.p95IntervalLabel}: ${formatIntervalMs(stats.p95IntervalMs)}`,
    `${labels.jitterLabel}: ${formatIntervalMs(stats.stdDevIntervalMs)}`,
    `${labels.ignoredLabel}: ${ignored} (0ms: ${state.zeroIntervalCount}, <0: ${state.backwardsCount}, invalid: ${state.invalidCount}, idle: ${state.idleGapCount})`,
    '',
    `${labels.distributionLabel}:`,
    ...stats.distribution.map(
      b => `- ${b.rangeLabel} (${b.approxTierLabel}): ${b.count} (${b.percent.toFixed(1)}%)`,
    ),
    '',
    labels.estimateNote,
  ]
  return lines.join('\n')
}
