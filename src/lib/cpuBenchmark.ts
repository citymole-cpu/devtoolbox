/**
 * Pure frontend core module for CPU Benchmark (single-core JS relative performance estimate).
 * Zero external dependencies, zero persistence, safe in Node and browser environments.
 *
 * NOTE: Results represent relative single-core JavaScript engine performance inside the
 * current browser tab. They are affected by browser engine, JIT warmup, background load,
 * thermal throttling, and power-saving mode, and are NOT equivalent to native or
 * professional hardware benchmarks.
 */

export type BenchmarkTaskId = 'integer' | 'float' | 'string' | 'sorting' | 'json'

export type ScoringMode = 'log' | 'linear'

export type BenchmarkTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'unknown'

export type StabilityLevel = 'high' | 'medium' | 'low' | 'single' | 'unknown'

export type ReportLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export interface BenchmarkTaskSpec {
  id: BenchmarkTaskId
  weight: number
  refMs: number
  defaultIterations: number
}

export interface LogScoreOptions {
  baseScore?: number
  slope?: number
  minScore?: number
  maxScore?: number
}

export interface LinearScoreOptions {
  baseScore?: number
  minScore?: number
  maxScore?: number
}

export interface RoundStats {
  validCount: number
  invalidCount: number
  min: number | null
  max: number | null
  mean: number | null
  median: number | null
  stdDev: number | null
  cvPercent: number | null
  stability: StabilityLevel
}

export interface TaskBenchmarkResult {
  id: BenchmarkTaskId
  weight: number
  refMs: number
  roundsMs: number[]
  stats: RoundStats
  logScore: number | null
  linearScore: number | null
  checksum: number
}

export interface WeightedScoreResult {
  score: number | null
  tier: BenchmarkTier
  coverageWeight: number
  isComplete: boolean
  validTaskCount: number
  totalTaskCount: number
}

export interface BenchmarkWorkloadOutput {
  durationMs: number
  checksum: number
}

export const DEFAULT_ROUNDS = 3
export const MIN_ROUNDS = 1
export const MAX_ROUNDS = 10
export const ROUND_OPTIONS = [1, 3, 5] as const

export const DEFAULT_LOG_SCORE_CONFIG: Required<LogScoreOptions> = {
  baseScore: 1000,
  slope: 500,
  minScore: 50,
  maxScore: 5000,
}

export const DEFAULT_LINEAR_SCORE_CONFIG: Required<LinearScoreOptions> = {
  baseScore: 1000,
  minScore: 10,
  maxScore: 10000,
}

/**
 * Deterministic task registry. Weights sum to exactly 1.0.
 * Reference durations (refMs) anchor a 1000-point baseline.
 */
export const CPU_BENCHMARK_TASKS: readonly BenchmarkTaskSpec[] = [
  { id: 'integer', weight: 0.25, refMs: 110, defaultIterations: 1 },
  { id: 'float', weight: 0.25, refMs: 130, defaultIterations: 1 },
  { id: 'string', weight: 0.20, refMs: 100, defaultIterations: 1 },
  { id: 'sorting', weight: 0.20, refMs: 105, defaultIterations: 1 },
  { id: 'json', weight: 0.10, refMs: 100, defaultIterations: 1 },
] as const

export const TOTAL_TASK_WEIGHT = CPU_BENCHMARK_TASKS.reduce((sum, task) => sum + task.weight, 0)

export function getTaskSpec(id: BenchmarkTaskId): BenchmarkTaskSpec {
  const found = CPU_BENCHMARK_TASKS.find(task => task.id === id)
  if (!found) {
    throw new Error(`Unknown benchmark task id: ${String(id)}`)
  }
  return found
}

export function isValidDurationMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function isValidPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function clamp(value: number, min: number, max: number): number {
  const lo = Math.min(min, max)
  const hi = Math.max(min, max)
  if (!Number.isFinite(value)) {
    if (value === Infinity) return hi
    return lo
  }
  if (value < lo) return lo
  if (value > hi) return hi
  return value
}

export function normalizeRounds(value: unknown, fallback: number = DEFAULT_ROUNDS): number {
  const safeFallback = clamp(Math.round(fallback), MIN_ROUNDS, MAX_ROUNDS)
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return safeFallback
  }
  return clamp(Math.round(value), MIN_ROUNDS, MAX_ROUNDS)
}

/**
 * Logarithmic score normalization:
 *   score = clamp(round(baseScore + slope * log2(refMs / durationMs)), minScore, maxScore)
 *
 * - durationMs === refMs      -> 1000
 * - durationMs === refMs / 2  -> 1500
 * - durationMs === refMs * 2  -> 500
 * Returns null for invalid inputs (NaN, Infinity, 0, negative, non-number).
 */
export function durationToLogScore(
  durationMs: unknown,
  refMs: unknown,
  options: LogScoreOptions = {},
): number | null {
  if (!isValidDurationMs(durationMs) || !isValidPositiveNumber(refMs)) {
    return null
  }
  const baseScore =
    typeof options.baseScore === 'number' && Number.isFinite(options.baseScore)
      ? options.baseScore
      : DEFAULT_LOG_SCORE_CONFIG.baseScore
  const slope =
    typeof options.slope === 'number' && Number.isFinite(options.slope) && options.slope > 0
      ? options.slope
      : DEFAULT_LOG_SCORE_CONFIG.slope
  const minScore =
    typeof options.minScore === 'number' && Number.isFinite(options.minScore)
      ? options.minScore
      : DEFAULT_LOG_SCORE_CONFIG.minScore
  const maxScore =
    typeof options.maxScore === 'number' && Number.isFinite(options.maxScore)
      ? options.maxScore
      : DEFAULT_LOG_SCORE_CONFIG.maxScore

  const raw = baseScore + slope * Math.log2(refMs / durationMs)
  if (!Number.isFinite(raw)) {
    return raw === Infinity ? maxScore : minScore
  }
  return clamp(Math.round(raw), minScore, maxScore)
}

/**
 * Linear throughput score normalization:
 *   score = clamp(round(baseScore * (refMs / durationMs)), minScore, maxScore)
 *
 * - durationMs === refMs      -> 1000
 * - durationMs === refMs / 2  -> 2000
 * - durationMs === refMs * 2  -> 500
 * Returns null for invalid inputs (NaN, Infinity, 0, negative, non-number).
 */
export function durationToLinearScore(
  durationMs: unknown,
  refMs: unknown,
  options: LinearScoreOptions = {},
): number | null {
  if (!isValidDurationMs(durationMs) || !isValidPositiveNumber(refMs)) {
    return null
  }
  const baseScore =
    typeof options.baseScore === 'number' && Number.isFinite(options.baseScore) && options.baseScore > 0
      ? options.baseScore
      : DEFAULT_LINEAR_SCORE_CONFIG.baseScore
  const minScore =
    typeof options.minScore === 'number' && Number.isFinite(options.minScore)
      ? options.minScore
      : DEFAULT_LINEAR_SCORE_CONFIG.minScore
  const maxScore =
    typeof options.maxScore === 'number' && Number.isFinite(options.maxScore)
      ? options.maxScore
      : DEFAULT_LINEAR_SCORE_CONFIG.maxScore

  const raw = baseScore * (refMs / durationMs)
  if (!Number.isFinite(raw)) {
    return raw === Infinity ? maxScore : minScore
  }
  return clamp(Math.round(raw), minScore, maxScore)
}

export function durationToScore(
  durationMs: unknown,
  refMs: unknown,
  mode: ScoringMode = 'log',
): number | null {
  return mode === 'linear'
    ? durationToLinearScore(durationMs, refMs)
    : durationToLogScore(durationMs, refMs)
}

/**
 * Classify stability from coefficient of variation (CV%).
 */
export function classifyStability(cvPercent: unknown, validCount: number = 2): StabilityLevel {
  if (!Number.isFinite(validCount) || validCount <= 0) return 'unknown'
  if (validCount === 1) return 'single'
  if (typeof cvPercent !== 'number' || !Number.isFinite(cvPercent) || cvPercent < 0) {
    return 'unknown'
  }
  if (cvPercent < 5) return 'high'
  if (cvPercent < 15) return 'medium'
  return 'low'
}

/**
 * Compute multi-round statistics from raw duration samples (ms).
 * Invalid entries (NaN, Infinity, <= 0, non-number) are filtered and counted.
 * Standard deviation uses population variance (divide by N).
 */
export function computeRoundStats(samples: readonly unknown[]): RoundStats {
  const valid: number[] = []
  let invalidCount = 0

  for (const item of samples) {
    if (isValidDurationMs(item)) {
      valid.push(item)
    } else {
      invalidCount += 1
    }
  }

  const validCount = valid.length
  if (validCount === 0) {
    return {
      validCount: 0,
      invalidCount,
      min: null,
      max: null,
      mean: null,
      median: null,
      stdDev: null,
      cvPercent: null,
      stability: 'unknown',
    }
  }

  const sorted = [...valid].sort((a, b) => a - b)
  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  const sum = sorted.reduce((acc, v) => acc + v, 0)
  const mean = sum / validCount

  const mid = Math.floor(validCount / 2)
  const median = validCount % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2

  let stdDev = 0
  if (validCount >= 2) {
    const variance = sorted.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / validCount
    stdDev = Math.sqrt(variance)
  }

  const cvPercent = mean > 0 ? (stdDev / mean) * 100 : 0
  const stability = classifyStability(cvPercent, validCount)

  return {
    validCount,
    invalidCount,
    min,
    max,
    mean,
    median,
    stdDev,
    cvPercent,
    stability,
  }
}

/**
 * Classify relative performance tier from normalized score.
 * Returns 'unknown' for invalid / non-positive / non-finite scores.
 */
export function classifyBenchmarkTier(score: unknown, mode: ScoringMode = 'log'): BenchmarkTier {
  if (typeof score !== 'number' || !Number.isFinite(score) || score <= 0) {
    return 'unknown'
  }
  if (mode === 'linear') {
    if (score >= 2000) return 'S'
    if (score >= 1400) return 'A'
    if (score >= 1000) return 'B'
    if (score >= 600) return 'C'
    return 'D'
  }
  // log mode (baseline = 1000, +500 per 2x speedup)
  if (score >= 1600) return 'S'
  if (score >= 1300) return 'A'
  if (score >= 1000) return 'B'
  if (score >= 700) return 'C'
  return 'D'
}

/**
 * Compute weighted overall score across tasks.
 * Renormalizes over valid tasks so partial runs still produce a finite result
 * with coverageWeight < 1 and isComplete === false.
 */
export function computeWeightedTotalScore(
  taskScores: Partial<Record<BenchmarkTaskId, unknown>>,
  tasks: readonly BenchmarkTaskSpec[] = CPU_BENCHMARK_TASKS,
  mode: ScoringMode = 'log',
): WeightedScoreResult {
  const totalTaskCount = tasks.length
  const totalWeight = tasks.reduce((sum, task) => sum + (isValidPositiveNumber(task.weight) ? task.weight : 0), 0)

  let weightedSum = 0
  let validWeight = 0
  let validTaskCount = 0

  for (const task of tasks) {
    if (!isValidPositiveNumber(task.weight)) continue
    const rawScore = taskScores[task.id]
    if (typeof rawScore === 'number' && Number.isFinite(rawScore) && rawScore > 0) {
      weightedSum += rawScore * task.weight
      validWeight += task.weight
      validTaskCount += 1
    }
  }

  if (validWeight <= 0 || totalWeight <= 0) {
    return {
      score: null,
      tier: 'unknown',
      coverageWeight: 0,
      isComplete: false,
      validTaskCount: 0,
      totalTaskCount,
    }
  }

  const score = Math.round(weightedSum / validWeight)
  const coverageWeight = clamp(validWeight / totalWeight, 0, 1)
  return {
    score,
    tier: classifyBenchmarkTier(score, mode),
    coverageWeight,
    isComplete: validTaskCount === totalTaskCount,
    validTaskCount,
    totalTaskCount,
  }
}

export function computeProgressPercent(completed: unknown, total: unknown): number {
  if (
    typeof completed !== 'number' ||
    typeof total !== 'number' ||
    !Number.isFinite(completed) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return 0
  }
  return clamp(Math.round((completed / total) * 100), 0, 100)
}

export function formatNumber(value: unknown, decimals: number = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return value.toFixed(clamp(Math.round(decimals), 0, 6))
}

export function formatDurationMs(value: unknown): string {
  if (!isValidDurationMs(value)) return '—'
  return `${value.toFixed(value >= 100 ? 1 : 2)} ms`
}

export function formatScore(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—'
  return Math.round(value).toString()
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

/**
 * Deterministic xorshift32 PRNG for reproducible benchmark data.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
}

/**
 * Workload 1: Integer arithmetic, bitwise mixing, and prime sieve.
 */
export function runIntegerWorkload(scale: number = 1): number {
  const s = clamp(scale, 0.05, 5)
  const sieveLimit = Math.max(5000, Math.round(360000 * s))
  const sieve = new Uint8Array(sieveLimit + 1)
  let primeCount = 0
  let primeHash = 0x811c9dc5

  for (let i = 2; i * i <= sieveLimit; i += 1) {
    if (sieve[i] === 0) {
      for (let j = i * i; j <= sieveLimit; j += i) {
        sieve[j] = 1
      }
    }
  }
  for (let i = 2; i <= sieveLimit; i += 1) {
    if (sieve[i] === 0) {
      primeCount += 1
      primeHash = Math.imul(primeHash ^ i, 0x01000193) >>> 0
    }
  }

  const loops = Math.max(20000, Math.round(14000000 * s))
  let x = 0x12345678 ^ primeHash
  for (let i = 1; i <= loops; i += 1) {
    x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0
    x = (x + ((i * 2654435761) >>> 0)) >>> 0
    x = ((x << 13) | (x >>> 19)) >>> 0
  }

  return (x ^ primeCount ^ primeHash) >>> 0
}

/**
 * Workload 2: Double-precision floating-point math and vector accumulation.
 */
export function runFloatWorkload(scale: number = 1): number {
  const s = clamp(scale, 0.05, 5)
  const loops = Math.max(10000, Math.round(550000 * s))
  let a = 1.000123
  let b = 0.789456
  let acc = 0

  for (let i = 1; i <= loops; i += 1) {
    const t = i * 0.00017
    const sv = Math.sin(t + a * 0.001)
    const cv = Math.cos(t - b * 0.001)
    const r = Math.sqrt(Math.abs(sv * sv + cv * cv + t * 0.25))
    a = (a * 0.99991 + sv * cv * 0.0137 + r * 0.0003) % 100
    b = (b + Math.atan2(sv, cv + 1.5) * 0.0021) % 100
    acc += (a - b) * r * 0.00001
  }

  return Number((acc + a * 0.01 + b * 0.01).toFixed(6))
}

/**
 * Workload 3: String construction, regex transform, split/reverse/join, and checksum.
 */
export function runStringWorkload(scale: number = 1): number {
  const s = clamp(scale, 0.05, 5)
  const batches = Math.max(100, Math.round(13000 * s))
  const tokenRe = /[aeiouAEIOU]+/g
  const numRe = /\d+/g
  let checksum = 0

  for (let i = 0; i < batches; i += 1) {
    const base = `BenchToken_${i}_alpha_beta_gamma_delta_${(i * 97) % 1000}`
    const repeated = `${base}|${base.split('_').reverse().join('-')}|${i * 13}`
    const transformed = repeated.replace(tokenRe, '#').replace(numRe, m => String(Number(m) + 1))
    const lower = transformed.toLowerCase()
    const idx = lower.indexOf('gamma')
    checksum = (checksum + lower.length + idx + lower.charCodeAt(i % lower.length)) >>> 0
  }

  return checksum
}

/**
 * Workload 4: Deterministic array sorting (JS Array + Int32Array) and binary search.
 */
export function runSortingWorkload(scale: number = 1): number {
  const s = clamp(scale, 0.05, 5)
  const size = Math.max(2000, Math.round(120000 * s))
  const rng = createRng(0x5a17c3d1)
  const typed = new Int32Array(size)
  const boxed: number[] = new Array(size)

  for (let i = 0; i < size; i += 1) {
    const v = (rng() & 0x7fffffff) - 0x3fffffff
    typed[i] = v
    boxed[i] = v
  }

  typed.sort()
  boxed.sort((x, y) => x - y)

  let checksum = 0
  const queries = Math.min(2000, Math.max(100, Math.round(1200 * s)))
  for (let q = 0; q < queries; q += 1) {
    const target = boxed[(q * 31) % size]
    let lo = 0
    let hi = size - 1
    let found = -1
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1
      const val = typed[mid]
      if (val === target) {
        found = mid
        break
      }
      if (val < target) lo = mid + 1
      else hi = mid - 1
    }
    checksum = (checksum + found + (boxed[q % size] & 0xff)) >>> 0
  }

  return checksum
}

/**
 * Workload 5: Deterministic nested JSON stringify, parse, and traversal.
 */
export function runJsonWorkload(scale: number = 1): number {
  const s = clamp(scale, 0.05, 5)
  const iterations = Math.max(15, Math.round(300 * s))
  const rng = createRng(0x2468ace0)

  const dataset = Array.from({ length: 120 }, (_, i) => ({
    id: i + 1,
    code: `ITEM-${String(i).padStart(4, '0')}`,
    active: i % 3 !== 0,
    score: (rng() % 10000) / 100,
    tags: ['cpu', 'js', `t${i % 7}`],
    meta: {
      group: i % 5,
      weight: ((i + 1) * 17) % 100,
      label: `Node-${i}-val-${(i * 19) % 97}`,
    },
  }))

  let checksum = 0
  for (let r = 0; r < iterations; r += 1) {
    const encoded = JSON.stringify(dataset)
    const decoded = JSON.parse(encoded) as typeof dataset
    let localSum = 0
    for (let i = 0; i < decoded.length; i += 1) {
      localSum += decoded[i].meta.weight + (decoded[i].active ? 1 : 0)
    }
    checksum = (checksum + localSum + encoded.length) >>> 0
  }

  return checksum
}

export function runBenchmarkTask(taskId: BenchmarkTaskId, scale: number = 1): BenchmarkWorkloadOutput {
  const start = nowMs()
  let checksum = 0
  switch (taskId) {
    case 'integer':
      checksum = runIntegerWorkload(scale)
      break
    case 'float':
      checksum = runFloatWorkload(scale)
      break
    case 'string':
      checksum = runStringWorkload(scale)
      break
    case 'sorting':
      checksum = runSortingWorkload(scale)
      break
    case 'json':
      checksum = runJsonWorkload(scale)
      break
  }
  const end = nowMs()
  const durationMs = Math.max(0.01, end - start)
  return { durationMs, checksum }
}

export interface ReportTextLabels {
  title: string
  disclaimer: string
  modeLabel: string
  modeLog: string
  modeLinear: string
  roundsLabel: string
  overallScoreLabel: string
  tierLabel: string
  totalMedianMsLabel: string
  avgCvLabel: string
  taskHeader: string
  taskNames: Record<BenchmarkTaskId, string>
  medianLabel: string
  minLabel: string
  cvLabel: string
  scoreLabel: string
  weightLabel: string
  privacyNote: string
}

const REPORT_LABELS: Record<ReportLocale, ReportTextLabels> = {
  'zh-CN': {
    title: 'DevToolBox CPU 基准测试报告（单核 JS 相对估算）',
    disclaimer: '说明：仅代表本机当前浏览器标签页的 JS 单核相对性能，受浏览器引擎、后台负载与省电模式影响，非专业跑分。',
    modeLabel: '计分模式',
    modeLog: '对数归一化（基准 1000，速度翻倍 +500）',
    modeLinear: '线性吞吐率（基准 1000，速度翻倍 ×2）',
    roundsLabel: '每项轮数',
    overallScoreLabel: '综合相对分',
    tierLabel: '参考等级',
    totalMedianMsLabel: '分项中位耗时之和',
    avgCvLabel: '平均变异系数（CV%）',
    taskHeader: '分项明细',
    taskNames: {
      integer: '整数与位运算',
      float: '浮点数学',
      string: '字符串与正则',
      sorting: '数组排序与二分',
      json: 'JSON 序列化/解析',
    },
    medianLabel: '中位',
    minLabel: '最快',
    cvLabel: 'CV',
    scoreLabel: '分数',
    weightLabel: '权重',
    privacyNote: '隐私声明：全程浏览器本地计算，零上传、零持久化（不写入 localStorage）。',
  },
  'en-US': {
    title: 'DevToolBox CPU Benchmark Report (Single-Core JS Relative Estimate)',
    disclaimer:
      'Note: Measures local browser tab single-core JS performance only. Affected by engine, background load, and power-saving mode; not a professional benchmark.',
    modeLabel: 'Scoring Mode',
    modeLog: 'Logarithmic (baseline 1000, +500 per 2x speed)',
    modeLinear: 'Linear throughput (baseline 1000, 2x per 2x speed)',
    roundsLabel: 'Rounds per task',
    overallScoreLabel: 'Overall Relative Score',
    tierLabel: 'Reference Tier',
    totalMedianMsLabel: 'Sum of Task Medians',
    avgCvLabel: 'Average CV%',
    taskHeader: 'Task Breakdown',
    taskNames: {
      integer: 'Integer & Bitwise',
      float: 'Floating-Point Math',
      string: 'String & Regex',
      sorting: 'Sorting & Binary Search',
      json: 'JSON Stringify/Parse',
    },
    medianLabel: 'Median',
    minLabel: 'Best',
    cvLabel: 'CV',
    scoreLabel: 'Score',
    weightLabel: 'Weight',
    privacyNote: 'Privacy: 100% local browser execution, zero uploads, zero persistence (no localStorage).',
  },
  'ja-JP': {
    title: 'DevToolBox CPU ベンチマークレポート（シングルスレッド JS 相対推定）',
    disclaimer:
      '注意：現在のブラウザタブにおける JS シングルスレッド相対性能の推定値です。エンジン・バックグラウンド負荷・省電力モードの影響を受け、専門ベンチマークではありません。',
    modeLabel: 'スコア方式',
    modeLog: '対数正規化（基準 1000、速度 2 倍で +500）',
    modeLinear: '線形スループット（基準 1000、速度 2 倍で ×2）',
    roundsLabel: '各項目ラウンド数',
    overallScoreLabel: '総合相対スコア',
    tierLabel: '参考ランク',
    totalMedianMsLabel: '各項目中央値の合計',
    avgCvLabel: '平均変動係数（CV%）',
    taskHeader: '項目別結果',
    taskNames: {
      integer: '整数・ビット演算',
      float: '浮動小数点演算',
      string: '文字列・正規表現',
      sorting: '配列ソート・二分探索',
      json: 'JSON シリアライズ/パース',
    },
    medianLabel: '中央値',
    minLabel: '最速',
    cvLabel: 'CV',
    scoreLabel: 'スコア',
    weightLabel: '重み',
    privacyNote: 'プライバシー：すべてブラウザ内でローカル実行され、送信・保存（localStorage）は一切行いません。',
  },
}

export interface BenchmarkReportInput {
  locale: ReportLocale
  scoringMode: ScoringMode
  rounds: number
  overall: WeightedScoreResult
  totalMedianMs: number | null
  avgCvPercent: number | null
  results: readonly TaskBenchmarkResult[]
  timestampIso?: string
  userAgent?: string
}

export function buildBenchmarkReport(input: BenchmarkReportInput): string {
  const labels = REPORT_LABELS[input.locale] ?? REPORT_LABELS['en-US']
  const lines: string[] = [
    labels.title,
    '='.repeat(48),
    ...(input.timestampIso ? [`Timestamp: ${input.timestampIso}`] : []),
    `${labels.modeLabel}: ${input.scoringMode === 'linear' ? labels.modeLinear : labels.modeLog}`,
    `${labels.roundsLabel}: ${input.rounds}`,
    `${labels.overallScoreLabel}: ${formatScore(input.overall.score)}`,
    `${labels.tierLabel}: ${input.overall.tier === 'unknown' ? '—' : input.overall.tier}`,
    `${labels.totalMedianMsLabel}: ${formatDurationMs(input.totalMedianMs)}`,
    `${labels.avgCvLabel}: ${input.avgCvPercent !== null ? `${formatNumber(input.avgCvPercent, 1)}%` : '—'}`,
    '',
    labels.taskHeader,
    '-'.repeat(48),
  ]

  for (const r of input.results) {
    const scoreVal = input.scoringMode === 'linear' ? r.linearScore : r.logScore
    const weightPct = Math.round(r.weight * 100)
    lines.push(
      `- ${labels.taskNames[r.id]} (${labels.weightLabel} ${weightPct}%): ` +
        `${labels.scoreLabel} ${formatScore(scoreVal)} | ` +
        `${labels.medianLabel} ${formatDurationMs(r.stats.median)} | ` +
        `${labels.minLabel} ${formatDurationMs(r.stats.min)} | ` +
        `${labels.cvLabel} ${r.stats.cvPercent !== null ? `${formatNumber(r.stats.cvPercent, 1)}%` : '—'}`,
    )
  }

  lines.push('')
  lines.push(labels.disclaimer)
  lines.push(labels.privacyNote)
  if (input.userAgent) {
    lines.push(`UA: ${input.userAgent}`)
  }
  return lines.join('\n')
}
