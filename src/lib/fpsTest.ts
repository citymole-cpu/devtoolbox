export type LoadLevel = 'none' | 'light' | 'medium' | 'heavy'

export type ReportLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export interface LoadLevelConfig {
  id: LoadLevel
  particleCount: number
  layers: number
  shadowBlur: number
  orbitRings: number
  strokeComplexity: number
}

export const LOAD_LEVEL_ORDER: readonly LoadLevel[] = ['none', 'light', 'medium', 'heavy'] as const

export const LOAD_LEVEL_CONFIGS: Record<LoadLevel, LoadLevelConfig> = {
  none: {
    id: 'none',
    particleCount: 0,
    layers: 0,
    shadowBlur: 0,
    orbitRings: 0,
    strokeComplexity: 0,
  },
  light: {
    id: 'light',
    particleCount: 48,
    layers: 1,
    shadowBlur: 0,
    orbitRings: 2,
    strokeComplexity: 3,
  },
  medium: {
    id: 'medium',
    particleCount: 180,
    layers: 2,
    shadowBlur: 8,
    orbitRings: 6,
    strokeComplexity: 6,
  },
  heavy: {
    id: 'heavy',
    particleCount: 480,
    layers: 3,
    shadowBlur: 18,
    orbitRings: 12,
    strokeComplexity: 10,
  },
}

export const BUFFER_CAPACITY_OPTIONS = [120, 300, 600, 1200] as const
export const DEFAULT_BUFFER_CAPACITY = 600

export const SLIDING_WINDOW_OPTIONS = [15, 30, 60, 120] as const
export const DEFAULT_SLIDING_WINDOW = 30

export const DROP_THRESHOLD_OPTIONS = [16.7, 25, 33.3, 50] as const
export const DEFAULT_DROP_THRESHOLD_MS = 33.3

export const DEFAULT_MIN_INTERVAL_MS = 0.5
export const DEFAULT_MAX_INTERVAL_MS = 500

export interface FrameTimeBucketDef {
  id: string
  minMs: number
  maxMs: number | null
  label: string
}

export const FRAME_TIME_BUCKETS: readonly FrameTimeBucketDef[] = [
  { id: 'under_8_5', minMs: 0, maxMs: 8.5, label: '< 8.5 ms' },
  { id: '8_5_to_12', minMs: 8.5, maxMs: 12, label: '8.5–12 ms' },
  { id: '12_to_18', minMs: 12, maxMs: 18, label: '12–18 ms' },
  { id: '18_to_25', minMs: 18, maxMs: 25, label: '18–25 ms' },
  { id: '25_to_35', minMs: 25, maxMs: 35, label: '25–35 ms' },
  { id: '35_to_50', minMs: 35, maxMs: 50, label: '35–50 ms' },
  { id: 'over_50', minMs: 50, maxMs: null, label: '≥ 50 ms' },
] as const

export interface FrameTimeBucketStat extends FrameTimeBucketDef {
  count: number
  ratio: number
}

export interface IntervalExtractOptions {
  minIntervalMs?: number
  maxIntervalMs?: number
  filterOutliers?: boolean
}

export interface TimestampExtractResult {
  intervals: number[]
  invalidCount: number
  outOfOrderCount: number
  zeroDeltaCount: number
  outlierCount: number
}

export interface FpsStatsOptions extends IntervalExtractOptions {
  slidingWindow?: number
  dropThresholdMs?: number
  maxCapacity?: number
}

export interface FpsReportStats {
  sampleCount: number
  invalidCount: number
  outOfOrderCount: number
  zeroDeltaCount: number
  outlierCount: number
  instantFps: number
  avgFps: number
  slidingAvgFps: number
  medianFps: number
  onePercentLowFps: number
  minFps: number
  maxFps: number
  avgFrameTimeMs: number
  medianFrameTimeMs: number
  minFrameTimeMs: number
  maxFrameTimeMs: number
  p95FrameTimeMs: number
  jitterStdDevMs: number
  dropCount: number
  dropRatePercent: number
  dropThresholdMs: number
  smoothnessScore: number
  histogram: FrameTimeBucketStat[]
}

export interface FpsReportMeta {
  language: ReportLanguage
  loadLevel: LoadLevel
  loadLabel: string
  bufferCapacity: number
  slidingWindow: number
  timestampIso?: string
}

export interface LoadComparisonEntry {
  loadLevel: LoadLevel
  sampleCount: number
  avgFps: number
  onePercentLowFps: number
  p95FrameTimeMs: number
  dropCount: number
  dropRatePercent: number
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function resolveCapacity(maxCapacity?: number): number {
  if (isFiniteNumber(maxCapacity) && maxCapacity >= 1) {
    return Math.floor(maxCapacity)
  }
  return DEFAULT_BUFFER_CAPACITY
}

function resolveBounds(options?: IntervalExtractOptions): {
  filterOutliers: boolean
  minMs: number
  maxMs: number
} {
  const filterOutliers = options?.filterOutliers ?? true
  const minMs =
    isFiniteNumber(options?.minIntervalMs) && options.minIntervalMs >= 0
      ? options.minIntervalMs
      : DEFAULT_MIN_INTERVAL_MS
  const maxMs =
    isFiniteNumber(options?.maxIntervalMs) && options.maxIntervalMs > minMs
      ? options.maxIntervalMs
      : DEFAULT_MAX_INTERVAL_MS
  return { filterOutliers, minMs, maxMs }
}

/**
 * Safely return load level configuration, falling back to 'none' for unknown inputs.
 */
export function getLoadLevelConfig(level: string | null | undefined): LoadLevelConfig {
  if (level === 'light' || level === 'medium' || level === 'heavy' || level === 'none') {
    return LOAD_LEVEL_CONFIGS[level]
  }
  return LOAD_LEVEL_CONFIGS.none
}

/**
 * Convert frame time in milliseconds to frames per second.
 * Returns 0 for invalid, NaN, Infinity, or non-positive inputs.
 */
export function fpsFromInterval(intervalMs: number): number {
  if (!isFinitePositive(intervalMs)) {
    return 0
  }
  return 1000 / intervalMs
}

/**
 * Convert FPS to expected frame time in milliseconds.
 * Returns 0 for invalid or non-positive inputs.
 */
export function intervalFromFps(fps: number): number {
  if (!isFinitePositive(fps)) {
    return 0
  }
  return 1000 / fps
}

/**
 * Append a value to a bounded array buffer without mutating the source array.
 */
export function pushBoundedValue<T>(
  buffer: readonly T[],
  value: T,
  maxCapacity: number = DEFAULT_BUFFER_CAPACITY,
): T[] {
  const cap = resolveCapacity(maxCapacity)
  const base = Array.isArray(buffer) ? buffer : []
  const next = [...base, value]
  return next.length > cap ? next.slice(-cap) : next
}

/**
 * Append a valid positive frame interval to a bounded buffer.
 * Invalid, NaN, Infinity, zero, and negative values are ignored.
 */
export function pushFrameInterval(
  buffer: readonly number[],
  intervalMs: number,
  maxCapacity: number = DEFAULT_BUFFER_CAPACITY,
): number[] {
  const cap = resolveCapacity(maxCapacity)
  const base = Array.isArray(buffer) ? buffer : []
  if (!isFinitePositive(intervalMs)) {
    return base.length > cap ? base.slice(-cap) : [...base]
  }
  const next = [...base, intervalMs]
  return next.length > cap ? next.slice(-cap) : next
}

/**
 * Extract valid frame intervals from a sequence of timestamps.
 * Rejects non-finite values, out-of-order (decreasing) timestamps, zero-delta duplicates,
 * and optional extreme outliers. Never mutates input.
 */
export function extractIntervalsFromTimestamps(
  timestamps: readonly number[],
  options: IntervalExtractOptions = {},
): TimestampExtractResult {
  if (!Array.isArray(timestamps) || timestamps.length === 0) {
    return {
      intervals: [],
      invalidCount: 0,
      outOfOrderCount: 0,
      zeroDeltaCount: 0,
      outlierCount: 0,
    }
  }

  const { filterOutliers, minMs, maxMs } = resolveBounds(options)
  const intervals: number[] = []
  let invalidCount = 0
  let outOfOrderCount = 0
  let zeroDeltaCount = 0
  let outlierCount = 0
  let lastValidTs: number | null = null

  for (const ts of timestamps) {
    if (!isFiniteNumber(ts)) {
      invalidCount += 1
      continue
    }
    if (lastValidTs === null) {
      lastValidTs = ts
      continue
    }
    const delta = ts - lastValidTs
    if (!Number.isFinite(delta)) {
      invalidCount += 1
      continue
    }
    if (delta < 0) {
      outOfOrderCount += 1
      continue
    }
    if (delta === 0) {
      zeroDeltaCount += 1
      continue
    }

    lastValidTs = ts
    if (filterOutliers && (delta < minMs || delta > maxMs)) {
      outlierCount += 1
      continue
    }
    intervals.push(delta)
  }

  return {
    intervals,
    invalidCount,
    outOfOrderCount,
    zeroDeltaCount,
    outlierCount,
  }
}

/**
 * Filter invalid values and optional timing outliers from a frame-interval array.
 */
export function filterValidIntervals(
  intervals: readonly number[],
  options: IntervalExtractOptions = {},
): { valid: number[]; invalidCount: number; outlierCount: number } {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return { valid: [], invalidCount: 0, outlierCount: 0 }
  }
  const { filterOutliers, minMs, maxMs } = resolveBounds(options)
  const valid: number[] = []
  let invalidCount = 0
  let outlierCount = 0

  for (const val of intervals) {
    if (!isFinitePositive(val)) {
      invalidCount += 1
      continue
    }
    if (filterOutliers && (val < minMs || val > maxMs)) {
      outlierCount += 1
      continue
    }
    valid.push(val)
  }

  return { valid, invalidCount, outlierCount }
}

/**
 * Linear-interpolated percentile over an ascending-sorted numeric array.
 */
export function computePercentile(sortedValues: readonly number[], p: number): number {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) {
    return 0
  }
  const safeP = isFiniteNumber(p) ? Math.max(0, Math.min(1, p)) : 0
  if (sortedValues.length === 1) {
    return isFiniteNumber(sortedValues[0]) ? sortedValues[0] : 0
  }
  const idx = (sortedValues.length - 1) * safeP
  const low = Math.floor(idx)
  const high = Math.ceil(idx)
  const lowVal = sortedValues[low]
  const highVal = sortedValues[high]
  if (!isFiniteNumber(lowVal) || !isFiniteNumber(highVal)) {
    return 0
  }
  if (low === high) {
    return lowVal
  }
  const weight = idx - low
  return lowVal * (1 - weight) + highVal * weight
}

/**
 * Compute instantaneous FPS from the latest valid frame interval.
 */
export function computeInstantFps(intervals: readonly number[]): number {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return 0
  }
  for (let i = intervals.length - 1; i >= 0; i -= 1) {
    const val = intervals[i]
    if (isFinitePositive(val)) {
      return 1000 / val
    }
  }
  return 0
}

/**
 * Compute true average FPS over the trailing `windowSize` valid frame intervals:
 * FPS = frameCount / (totalElapsedMs / 1000).
 */
export function computeSlidingAverageFps(
  intervals: readonly number[],
  windowSize: number = DEFAULT_SLIDING_WINDOW,
): number {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return 0
  }
  const safeWindow =
    isFiniteNumber(windowSize) && windowSize >= 1 ? Math.floor(windowSize) : DEFAULT_SLIDING_WINDOW
  const valid = intervals.filter(isFinitePositive)
  if (valid.length === 0) {
    return 0
  }
  const slice = valid.length > safeWindow ? valid.slice(-safeWindow) : valid
  let sum = 0
  for (const ms of slice) {
    sum += ms
  }
  return sum > 0 ? (slice.length * 1000) / sum : 0
}

/**
 * Estimate 1% low FPS from valid frame intervals.
 * Averages the slowest 1% of frames (at least 1 frame) and converts to FPS.
 */
export function computeOnePercentLowFps(intervals: readonly number[]): number {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return 0
  }
  const valid = intervals.filter(isFinitePositive)
  if (valid.length === 0) {
    return 0
  }
  const sortedDesc = [...valid].sort((a, b) => b - a)
  const slowCount = Math.max(1, Math.ceil(sortedDesc.length * 0.01))
  let sum = 0
  for (let i = 0; i < slowCount; i += 1) {
    sum += sortedDesc[i]
  }
  const avgSlowMs = sum / slowCount
  return avgSlowMs > 0 ? 1000 / avgSlowMs : 0
}

/**
 * Count how many valid intervals strictly exceed the given drop threshold (ms).
 */
export function countDroppedFrames(
  intervals: readonly number[],
  thresholdMs: number = DEFAULT_DROP_THRESHOLD_MS,
): number {
  if (!Array.isArray(intervals) || intervals.length === 0 || !isFinitePositive(thresholdMs)) {
    return 0
  }
  let drops = 0
  for (const ms of intervals) {
    if (isFinitePositive(ms) && ms > thresholdMs) {
      drops += 1
    }
  }
  return drops
}

/**
 * Bucket valid frame intervals into a fixed distribution histogram.
 */
export function buildFrameTimeHistogram(
  intervals: readonly number[],
  buckets: readonly FrameTimeBucketDef[] = FRAME_TIME_BUCKETS,
): FrameTimeBucketStat[] {
  const valid = Array.isArray(intervals) ? intervals.filter(isFinitePositive) : []
  const counts = new Array<number>(buckets.length).fill(0)

  for (const ms of valid) {
    for (let i = 0; i < buckets.length; i += 1) {
      const b = buckets[i]
      const aboveMin = ms >= b.minMs
      const belowMax = b.maxMs === null || ms < b.maxMs
      if (aboveMin && belowMax) {
        counts[i] += 1
        break
      }
    }
  }

  const total = valid.length
  return buckets.map((b, i) => ({
    ...b,
    count: counts[i],
    ratio: total > 0 ? counts[i] / total : 0,
  }))
}

/**
 * Compute full FPS and frame-time statistics from pre-extracted intervals and filter counters.
 */
export function computeFpsReportStats(
  input: {
    intervals: readonly number[]
    invalidCount?: number
    outOfOrderCount?: number
    zeroDeltaCount?: number
    outlierCount?: number
  },
  options: FpsStatsOptions = {},
): FpsReportStats {
  const dropThresholdMs = isFinitePositive(options.dropThresholdMs)
    ? options.dropThresholdMs
    : DEFAULT_DROP_THRESHOLD_MS
  const slidingWindow =
    isFiniteNumber(options.slidingWindow) && options.slidingWindow >= 1
      ? Math.floor(options.slidingWindow)
      : DEFAULT_SLIDING_WINDOW

  const filtered = filterValidIntervals(input?.intervals ?? [], options)
  const cap = options.maxCapacity ? resolveCapacity(options.maxCapacity) : null
  const valid =
    cap !== null && filtered.valid.length > cap ? filtered.valid.slice(-cap) : filtered.valid

  const invalidCount = (input?.invalidCount ?? 0) + filtered.invalidCount
  const outOfOrderCount = input?.outOfOrderCount ?? 0
  const zeroDeltaCount = input?.zeroDeltaCount ?? 0
  const outlierCount = (input?.outlierCount ?? 0) + filtered.outlierCount

  if (valid.length === 0) {
    return {
      sampleCount: 0,
      invalidCount,
      outOfOrderCount,
      zeroDeltaCount,
      outlierCount,
      instantFps: 0,
      avgFps: 0,
      slidingAvgFps: 0,
      medianFps: 0,
      onePercentLowFps: 0,
      minFps: 0,
      maxFps: 0,
      avgFrameTimeMs: 0,
      medianFrameTimeMs: 0,
      minFrameTimeMs: 0,
      maxFrameTimeMs: 0,
      p95FrameTimeMs: 0,
      jitterStdDevMs: 0,
      dropCount: 0,
      dropRatePercent: 0,
      dropThresholdMs,
      smoothnessScore: 0,
      histogram: buildFrameTimeHistogram([], FRAME_TIME_BUCKETS),
    }
  }

  let sum = 0
  for (const ms of valid) {
    sum += ms
  }
  const avgFrameTimeMs = sum / valid.length

  const sortedAsc = [...valid].sort((a, b) => a - b)
  const minFrameTimeMs = sortedAsc[0]
  const maxFrameTimeMs = sortedAsc[sortedAsc.length - 1]
  const medianFrameTimeMs = computePercentile(sortedAsc, 0.5)
  const p95FrameTimeMs = computePercentile(sortedAsc, 0.95)

  let varSum = 0
  for (const ms of valid) {
    const diff = ms - avgFrameTimeMs
    varSum += diff * diff
  }
  const jitterStdDevMs = Math.sqrt(varSum / valid.length)

  const instantFps = computeInstantFps(valid)
  const avgFps = fpsFromInterval(avgFrameTimeMs)
  const slidingAvgFps = computeSlidingAverageFps(valid, slidingWindow)
  const medianFps = fpsFromInterval(medianFrameTimeMs)
  const onePercentLowFps = computeOnePercentLowFps(valid)
  const minFps = fpsFromInterval(maxFrameTimeMs)
  const maxFps = fpsFromInterval(minFrameTimeMs)

  const dropCount = countDroppedFrames(valid, dropThresholdMs)
  const dropRatePercent = (dropCount / valid.length) * 100

  const cv = avgFrameTimeMs > 0 ? jitterStdDevMs / avgFrameTimeMs : 1
  const stabilityPenalty = cv * 100 * 0.7
  const dropPenalty = dropRatePercent * 0.6
  const smoothnessScore = Math.max(0, Math.min(100, Math.round(100 - stabilityPenalty - dropPenalty)))

  return {
    sampleCount: valid.length,
    invalidCount,
    outOfOrderCount,
    zeroDeltaCount,
    outlierCount,
    instantFps,
    avgFps,
    slidingAvgFps,
    medianFps,
    onePercentLowFps,
    minFps,
    maxFps,
    avgFrameTimeMs,
    medianFrameTimeMs,
    minFrameTimeMs,
    maxFrameTimeMs,
    p95FrameTimeMs,
    jitterStdDevMs,
    dropCount,
    dropRatePercent,
    dropThresholdMs,
    smoothnessScore,
    histogram: buildFrameTimeHistogram(valid, FRAME_TIME_BUCKETS),
  }
}

/**
 * End-to-end analysis from a raw array of frame timestamps.
 */
export function analyzeTimestamps(
  timestamps: readonly number[],
  options: FpsStatsOptions = {},
): FpsReportStats {
  const extracted = extractIntervalsFromTimestamps(timestamps, options)
  return computeFpsReportStats(extracted, options)
}

/**
 * Safely format a numeric metric, returning "--" for invalid or non-positive values (unless allowZero).
 */
export function formatNumberSafe(
  value: number,
  decimals: number = 1,
  allowZero: boolean = false,
): string {
  if (!isFiniteNumber(value)) {
    return '--'
  }
  if (!allowZero && value <= 0) {
    return '--'
  }
  const safeDecimals = isFiniteNumber(decimals) && decimals >= 0 ? Math.min(6, Math.floor(decimals)) : 1
  return value.toFixed(safeDecimals)
}

/**
 * Generate a plain-text summary report suitable for clipboard copying.
 */
export function formatFpsReport(stats: FpsReportStats, meta: FpsReportMeta): string {
  const timeStr = meta.timestampIso ?? new Date().toISOString()
  if (meta.language === 'en-US') {
    return [
      'DevToolBox FPS Test Report',
      `Time: ${timeStr}`,
      `Load Level: ${meta.loadLabel} (${getLoadLevelConfig(meta.loadLevel).particleCount} elements)`,
      `Samples: ${stats.sampleCount} (buffer ${meta.bufferCapacity}, sliding window ${meta.slidingWindow})`,
      `Current FPS: ${formatNumberSafe(stats.instantFps, 1)} | Sliding Avg FPS: ${formatNumberSafe(stats.slidingAvgFps, 1)} | Overall Avg FPS: ${formatNumberSafe(stats.avgFps, 1)}`,
      `1% Low FPS: ${formatNumberSafe(stats.onePercentLowFps, 1)} | Range: ${formatNumberSafe(stats.minFps, 1)}–${formatNumberSafe(stats.maxFps, 1)} FPS`,
      `Frame Time (ms): Avg ${formatNumberSafe(stats.avgFrameTimeMs, 2)} | Median ${formatNumberSafe(stats.medianFrameTimeMs, 2)} | P95 ${formatNumberSafe(stats.p95FrameTimeMs, 2)} | Max ${formatNumberSafe(stats.maxFrameTimeMs, 2)} | Jitter ${formatNumberSafe(stats.jitterStdDevMs, 2, true)}`,
      `Dropped Frames (>${formatNumberSafe(stats.dropThresholdMs, 1)} ms): ${stats.dropCount} (${formatNumberSafe(stats.dropRatePercent, 1, true)}%)`,
      `Filtered: invalid ${stats.invalidCount}, out-of-order ${stats.outOfOrderCount}, zero-delta ${stats.zeroDeltaCount}, outliers ${stats.outlierCount}`,
      'Note: Local browser rendering FPS only; capped by display refresh rate / VSync.',
    ].join('\n')
  }
  if (meta.language === 'ja-JP') {
    return [
      'DevToolBox FPS テストレポート',
      `計測時刻: ${timeStr}`,
      `負荷レベル: ${meta.loadLabel} (${getLoadLevelConfig(meta.loadLevel).particleCount} 要素)`,
      `サンプル数: ${stats.sampleCount}（上限 ${meta.bufferCapacity} / 移動平均窓 ${meta.slidingWindow}）`,
      `現在 FPS: ${formatNumberSafe(stats.instantFps, 1)} | 移動平均 FPS: ${formatNumberSafe(stats.slidingAvgFps, 1)} | 全体平均 FPS: ${formatNumberSafe(stats.avgFps, 1)}`,
      `1% Low FPS: ${formatNumberSafe(stats.onePercentLowFps, 1)} | 範囲: ${formatNumberSafe(stats.minFps, 1)}–${formatNumberSafe(stats.maxFps, 1)} FPS`,
      `フレーム時間 (ms): 平均 ${formatNumberSafe(stats.avgFrameTimeMs, 2)} | 中央値 ${formatNumberSafe(stats.medianFrameTimeMs, 2)} | P95 ${formatNumberSafe(stats.p95FrameTimeMs, 2)} | 最大 ${formatNumberSafe(stats.maxFrameTimeMs, 2)} | ジッター ${formatNumberSafe(stats.jitterStdDevMs, 2, true)}`,
      `フレーム落ち (>${formatNumberSafe(stats.dropThresholdMs, 1)} ms): ${stats.dropCount}（${formatNumberSafe(stats.dropRatePercent, 1, true)}%）`,
      `除外件数: 無効 ${stats.invalidCount} / 逆順 ${stats.outOfOrderCount} / 0間隔 ${stats.zeroDeltaCount} / 外れ値 ${stats.outlierCount}`,
      '※ ブラウザのローカル描画 FPS 計測値であり、モニターのリフレッシュレート上限の影響を受けます。',
    ].join('\n')
  }
  return [
    'DevToolBox 帧率测试报告 (FPS Test)',
    `时间: ${timeStr}`,
    `负载档位: ${meta.loadLabel}（${getLoadLevelConfig(meta.loadLevel).particleCount} 个动画元素）`,
    `有效样本: ${stats.sampleCount}（缓冲上限 ${meta.bufferCapacity} / 滑动窗口 ${meta.slidingWindow}）`,
    `当前 FPS: ${formatNumberSafe(stats.instantFps, 1)} | 滑动平均 FPS: ${formatNumberSafe(stats.slidingAvgFps, 1)} | 整体平均 FPS: ${formatNumberSafe(stats.avgFps, 1)}`,
    `1% Low FPS: ${formatNumberSafe(stats.onePercentLowFps, 1)} | 范围: ${formatNumberSafe(stats.minFps, 1)}–${formatNumberSafe(stats.maxFps, 1)} FPS`,
    `帧时间 (ms): 均值 ${formatNumberSafe(stats.avgFrameTimeMs, 2)} | 中位 ${formatNumberSafe(stats.medianFrameTimeMs, 2)} | P95 ${formatNumberSafe(stats.p95FrameTimeMs, 2)} | 最大 ${formatNumberSafe(stats.maxFrameTimeMs, 2)} | 抖动 ${formatNumberSafe(stats.jitterStdDevMs, 2, true)}`,
    `掉帧计数 (>${formatNumberSafe(stats.dropThresholdMs, 1)} ms): ${stats.dropCount}（${formatNumberSafe(stats.dropRatePercent, 1, true)}%）`,
    `已过滤: 非法 ${stats.invalidCount} / 倒序 ${stats.outOfOrderCount} / 零间隔 ${stats.zeroDeltaCount} / 异常值 ${stats.outlierCount}`,
    '注：本结果仅为本机浏览器实际渲染帧率，受显示器刷新率上限与 VSync 限制。',
  ].join('\n')
}

/**
 * Check whether requestAnimationFrame and cancelAnimationFrame are available.
 */
export function isRafAvailable(
  globalObj: { requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown } | undefined =
    typeof window !== 'undefined' ? window : undefined,
): boolean {
  return Boolean(
    globalObj &&
      typeof globalObj.requestAnimationFrame === 'function' &&
      typeof globalObj.cancelAnimationFrame === 'function',
  )
}
