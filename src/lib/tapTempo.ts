export const DEFAULT_MIN_BPM = 20
export const DEFAULT_MAX_BPM = 300
export const DEFAULT_TIMEOUT_MS = 3000
export const DEFAULT_MIN_INTERVAL_MS = 180
export const DEFAULT_MAX_SAMPLES = 12
export const DEFAULT_OUTLIER_RATIO = 0.35

export type BpmMethod = 'mean' | 'median'

export type TimeSignatureId =
  | '2/4'
  | '3/4'
  | '4/4'
  | '5/4'
  | '6/8'
  | '7/8'
  | '3/8'
  | '12/8'

export type TapStatus =
  | 'idle'
  | 'need_more_taps'
  | 'ok'
  | 'reset_timeout'
  | 'too_fast'
  | 'invalid_input'

export type TempoMarkingId =
  | 'grave'
  | 'largo'
  | 'larghetto'
  | 'adagio'
  | 'andante'
  | 'moderato'
  | 'allegro'
  | 'vivace'
  | 'presto'
  | 'prestissimo'

export type ClickToneId = 'woodblock' | 'click' | 'sine'

export interface TempoMarking {
  id: TempoMarkingId
  label: string
  minBpm: number
  maxBpm: number
  representativeBpm: number
  descZh: string
  descEn: string
  descJa: string
}

export interface TimeSignatureSpec {
  id: TimeSignatureId
  beats: number
  beatUnit: number
  labelZh: string
  labelEn: string
  labelJa: string
}

export interface NoteSubdivision {
  id: string
  symbol: string
  multiplier: number // Relative to a quarter note (1 = quarter note)
  labelZh: string
  labelEn: string
  labelJa: string
  durationMs: number
}

export interface IntervalSample {
  index: number
  fromMs: number
  toMs: number
  intervalMs: number
  instantBpm: number
  isOutlier: boolean
  isTooFast: boolean
}

export interface TapTempoOptions {
  timeoutMs?: number
  minIntervalMs?: number
  maxSamples?: number
  outlierRatio?: number
  filterOutliers?: boolean
  method?: BpmMethod
  minBpm?: number
  maxBpm?: number
}

export interface TapTempoState {
  timestamps: readonly number[]
  totalTapCount: number
  lastStatus: TapStatus
  lastTapMs: number | null
  lastError: string | null
  discardedOutlierCount: number
  ignoredFastCount: number
  resetCount: number
}

export interface TapTempoMetrics {
  tapCount: number
  sampleCount: number
  samples: readonly IntervalSample[]
  validIntervalsMs: readonly number[]
  filteredIntervalsMs: readonly number[]
  outlierCount: number
  tooFastCount: number
  meanIntervalMs: number | null
  medianIntervalMs: number | null
  selectedIntervalMs: number | null
  meanBpmRaw: number | null
  medianBpmRaw: number | null
  selectedBpmRaw: number | null
  bpmRounded: number | null
  bpmExact: number | null
  halfBpm: number | null
  doubleBpm: number | null
  stdDevMs: number | null
  consistencyPct: number | null
  tempoMarking: TempoMarking | null
  wasClamped: boolean
  status: TapStatus
}

export interface MeasureDurationInfo {
  timeSignature: TimeSignatureSpec
  beatDurationMs: number
  measureDurationMs: number
  measureDurationSec: number
  measuresPerMinute: number
}

export interface ClickToneConfig {
  oscillatorType: OscillatorType
  accentFreq: number
  normalFreq: number
  accentDurationSec: number
  normalDurationSec: number
  accentGain: number
  normalGain: number
}

export const TEMPO_MARKINGS: readonly TempoMarking[] = [
  {
    id: 'grave',
    label: 'Grave',
    minBpm: 20,
    maxBpm: 39,
    representativeBpm: 32,
    descZh: '庄板 · 极慢而庄严',
    descEn: 'Slow and solemn',
    descJa: '荘重に、極めて遅く',
  },
  {
    id: 'largo',
    label: 'Largo',
    minBpm: 40,
    maxBpm: 59,
    representativeBpm: 50,
    descZh: '广板 · 宽广缓慢',
    descEn: 'Broadly and slowly',
    descJa: '広く、ゆるやかに',
  },
  {
    id: 'larghetto',
    label: 'Larghetto',
    minBpm: 60,
    maxBpm: 65,
    representativeBpm: 62,
    descZh: '小广板 · 稍快于广板',
    descEn: 'Rather broadly',
    descJa: 'ラルゴよりやや速く',
  },
  {
    id: 'adagio',
    label: 'Adagio',
    minBpm: 66,
    maxBpm: 75,
    representativeBpm: 70,
    descZh: '柔板 · 从容舒缓',
    descEn: 'Slow and stately',
    descJa: 'ゆるやかに、静かに',
  },
  {
    id: 'andante',
    label: 'Andante',
    minBpm: 76,
    maxBpm: 107,
    representativeBpm: 92,
    descZh: '行板 · 如步行般自然',
    descEn: 'At a walking pace',
    descJa: '歩くような速さで',
  },
  {
    id: 'moderato',
    label: 'Moderato',
    minBpm: 108,
    maxBpm: 119,
    representativeBpm: 114,
    descZh: '中板 · 速度适中',
    descEn: 'At a moderate speed',
    descJa: '中くらいの速さで',
  },
  {
    id: 'allegro',
    label: 'Allegro',
    minBpm: 120,
    maxBpm: 155,
    representativeBpm: 132,
    descZh: '快板 · 轻快活泼',
    descEn: 'Fast, quick, and bright',
    descJa: '速く、活発に',
  },
  {
    id: 'vivace',
    label: 'Vivace',
    minBpm: 156,
    maxBpm: 167,
    representativeBpm: 160,
    descZh: '急快板 · 活泼有力',
    descEn: 'Lively and fast',
    descJa: '活発に、速く',
  },
  {
    id: 'presto',
    label: 'Presto',
    minBpm: 168,
    maxBpm: 199,
    representativeBpm: 180,
    descZh: '急板 · 非常快速',
    descEn: 'Very fast',
    descJa: '急速に、非常に速く',
  },
  {
    id: 'prestissimo',
    label: 'Prestissimo',
    minBpm: 200,
    maxBpm: 300,
    representativeBpm: 220,
    descZh: '最急板 · 极速',
    descEn: 'Extremely fast',
    descJa: '極めて急速に',
  },
] as const

export const TIME_SIGNATURES: readonly TimeSignatureSpec[] = [
  { id: '2/4', beats: 2, beatUnit: 4, labelZh: '二拍子（进行曲）', labelEn: 'Duple (march)', labelJa: '2拍子（行進曲）' },
  { id: '3/4', beats: 3, beatUnit: 4, labelZh: '三拍子（圆舞曲）', labelEn: 'Triple (waltz)', labelJa: '3拍子（ワルツ）' },
  { id: '4/4', beats: 4, beatUnit: 4, labelZh: '四拍子（通用）', labelEn: 'Common time', labelJa: '4拍子（標準）' },
  { id: '5/4', beats: 5, beatUnit: 4, labelZh: '五拍子（3+2）', labelEn: 'Quintuple (3+2)', labelJa: '5拍子（3+2）' },
  { id: '6/8', beats: 6, beatUnit: 8, labelZh: '六八拍（复二拍）', labelEn: 'Compound duple', labelJa: '6/8拍子（複合2拍）' },
  { id: '7/8', beats: 7, beatUnit: 8, labelZh: '七八拍（3+2+2）', labelEn: 'Asymmetric (3+2+2)', labelJa: '7/8拍子（3+2+2）' },
  { id: '3/8', beats: 3, beatUnit: 8, labelZh: '三八拍', labelEn: 'Quick triple', labelJa: '3/8拍子' },
  { id: '12/8', beats: 12, beatUnit: 8, labelZh: '十二八拍（蓝调/慢摇）', labelEn: 'Compound quadruple', labelJa: '12/8拍子（複合4拍）' },
] as const

export const CLICK_TONES: Record<ClickToneId, ClickToneConfig> = {
  woodblock: {
    oscillatorType: 'triangle',
    accentFreq: 1320,
    normalFreq: 880,
    accentDurationSec: 0.055,
    normalDurationSec: 0.04,
    accentGain: 0.85,
    normalGain: 0.5,
  },
  click: {
    oscillatorType: 'square',
    accentFreq: 1650,
    normalFreq: 1020,
    accentDurationSec: 0.03,
    normalDurationSec: 0.022,
    accentGain: 0.42,
    normalGain: 0.25,
  },
  sine: {
    oscillatorType: 'sine',
    accentFreq: 1046.5,
    normalFreq: 659.25,
    accentDurationSec: 0.085,
    normalDurationSec: 0.06,
    accentGain: 0.8,
    normalGain: 0.45,
  },
}

const SUBDIVISION_DEFS: readonly Omit<NoteSubdivision, 'durationMs'>[] = [
  { id: '1/1', symbol: '𝅝', multiplier: 4, labelZh: '全音符', labelEn: 'Whole (1/1)', labelJa: '全音符 (1/1)' },
  { id: '1/2', symbol: '𝅗𝅥', multiplier: 2, labelZh: '二分音符', labelEn: 'Half (1/2)', labelJa: '2分音符 (1/2)' },
  { id: '1/4d', symbol: '♩.', multiplier: 1.5, labelZh: '附点四分音符', labelEn: 'Dotted 1/4', labelJa: '付点4分音符' },
  { id: '1/4', symbol: '♩', multiplier: 1, labelZh: '四分音符', labelEn: 'Quarter (1/4)', labelJa: '4分音符 (1/4)' },
  { id: '1/4t', symbol: '♩³', multiplier: 2 / 3, labelZh: '四分三连音', labelEn: '1/4 Triplet', labelJa: '4分3連符' },
  { id: '1/8', symbol: '♪', multiplier: 0.5, labelZh: '八分音符', labelEn: 'Eighth (1/8)', labelJa: '8分音符 (1/8)' },
  { id: '1/8t', symbol: '♪³', multiplier: 1 / 3, labelZh: '八分三连音', labelEn: '1/8 Triplet', labelJa: '8分3連符' },
  { id: '1/16', symbol: '♬', multiplier: 0.25, labelZh: '十六分音符', labelEn: '16th (1/16)', labelJa: '16分音符 (1/16)' },
] as const

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function resolveOptions(options?: TapTempoOptions) {
  const timeoutMs =
    options && isFinitePositive(options.timeoutMs) ? options.timeoutMs : DEFAULT_TIMEOUT_MS
  const minIntervalMs =
    options && isFinitePositive(options.minIntervalMs)
      ? options.minIntervalMs
      : DEFAULT_MIN_INTERVAL_MS
  const maxSamples =
    options &&
    typeof options.maxSamples === 'number' &&
    Number.isInteger(options.maxSamples) &&
    options.maxSamples >= 2 &&
    options.maxSamples <= 64
      ? options.maxSamples
      : DEFAULT_MAX_SAMPLES
  const outlierRatio =
    options &&
    typeof options.outlierRatio === 'number' &&
    Number.isFinite(options.outlierRatio) &&
    options.outlierRatio > 0 &&
    options.outlierRatio < 1
      ? options.outlierRatio
      : DEFAULT_OUTLIER_RATIO
  const filterOutliers = options?.filterOutliers !== false
  const method: BpmMethod = options?.method === 'median' ? 'median' : 'mean'
  const minBpm =
    options && isFinitePositive(options.minBpm) ? options.minBpm : DEFAULT_MIN_BPM
  const maxBpm =
    options && isFinitePositive(options.maxBpm) && options.maxBpm >= minBpm
      ? options.maxBpm
      : Math.max(DEFAULT_MAX_BPM, minBpm)

  return {
    timeoutMs,
    minIntervalMs,
    maxSamples,
    outlierRatio,
    filterOutliers,
    method,
    minBpm,
    maxBpm,
  }
}

export function createTapTempoState(): TapTempoState {
  return {
    timestamps: [],
    totalTapCount: 0,
    lastStatus: 'idle',
    lastTapMs: null,
    lastError: null,
    discardedOutlierCount: 0,
    ignoredFastCount: 0,
    resetCount: 0,
  }
}

export function resetTapTempoState(): TapTempoState {
  return createTapTempoState()
}

export function computeMean(values: readonly number[]): number | null {
  if (!Array.isArray(values) || values.length === 0) return null
  let sum = 0
  for (const v of values) {
    if (!isFinitePositive(v)) return null
    sum += v
  }
  return sum / values.length
}

export function computeMedian(values: readonly number[]): number | null {
  if (!Array.isArray(values) || values.length === 0) return null
  for (const v of values) {
    if (!isFinitePositive(v)) return null
  }
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2
  }
  return sorted[mid]
}

export function computeStdDev(values: readonly number[]): number | null {
  if (!Array.isArray(values) || values.length < 2) return null
  const mean = computeMean(values)
  if (mean === null) return null
  let sumSq = 0
  for (const v of values) {
    const diff = v - mean
    sumSq += diff * diff
  }
  return Math.sqrt(sumSq / values.length)
}

/**
 * Convert a positive finite interval in milliseconds to BPM.
 * E.g. 500 ms -> 120 BPM, 1000 ms -> 60 BPM.
 * Returns null for invalid input (<= 0, NaN, Infinity).
 */
export function intervalMsToBpm(intervalMs: number): number | null {
  if (!isFinitePositive(intervalMs)) return null
  const bpm = 60000 / intervalMs
  return Number.isFinite(bpm) ? bpm : null
}

/**
 * Convert a positive finite BPM to milliseconds per beat.
 * E.g. 120 BPM -> 500 ms.
 * Returns null for invalid input.
 */
export function bpmToIntervalMs(bpm: number): number | null {
  if (!isFinitePositive(bpm)) return null
  const ms = 60000 / bpm
  return Number.isFinite(ms) ? ms : null
}

export function clampBpmRange(
  bpm: number,
  minBpm = DEFAULT_MIN_BPM,
  maxBpm = DEFAULT_MAX_BPM
): { value: number; wasClamped: boolean } | null {
  if (!isFinitePositive(bpm) || !isFinitePositive(minBpm) || !isFinitePositive(maxBpm) || maxBpm < minBpm) {
    return null
  }
  if (bpm < minBpm) return { value: minBpm, wasClamped: true }
  if (bpm > maxBpm) return { value: maxBpm, wasClamped: true }
  return { value: bpm, wasClamped: false }
}

/**
 * Match a BPM value against the classic Italian tempo markings table.
 * Returns null for invalid/non-positive BPM.
 */
export function getTempoMarking(bpm: number): TempoMarking | null {
  if (!isFinitePositive(bpm)) return null
  const rounded = Math.round(bpm)
  if (rounded < TEMPO_MARKINGS[0].minBpm) return TEMPO_MARKINGS[0]
  const last = TEMPO_MARKINGS[TEMPO_MARKINGS.length - 1]
  if (rounded > last.maxBpm) return last
  return TEMPO_MARKINGS.find(m => rounded >= m.minBpm && rounded <= m.maxBpm) ?? null
}

export function getTimeSignatureSpec(id: string): TimeSignatureSpec | null {
  return TIME_SIGNATURES.find(ts => ts.id === id) ?? null
}

/**
 * Calculate beat duration and full measure duration for a given BPM and time signature.
 * Note: BPM is treated as the displayed beat unit (standard metronome convention where 1 beat = 60000/BPM ms).
 * Returns null for invalid BPM or unknown time signature.
 */
export function calculateMeasureDuration(
  bpm: number,
  timeSignatureId: TimeSignatureId
): MeasureDurationInfo | null {
  if (!isFinitePositive(bpm)) return null
  const spec = getTimeSignatureSpec(timeSignatureId)
  if (!spec) return null
  const beatDurationMs = 60000 / bpm
  const measureDurationMs = beatDurationMs * spec.beats
  return {
    timeSignature: spec,
    beatDurationMs,
    measureDurationMs,
    measureDurationSec: measureDurationMs / 1000,
    measuresPerMinute: bpm / spec.beats,
  }
}

/**
 * Calculate common note value durations in milliseconds for a given BPM (quarter-note reference).
 * Returns empty array for invalid BPM.
 */
export function calculateSubdivisions(bpm: number): NoteSubdivision[] {
  if (!isFinitePositive(bpm)) return []
  const quarterMs = 60000 / bpm
  return SUBDIVISION_DEFS.map(def => ({
    ...def,
    durationMs: quarterMs * def.multiplier,
  }))
}

/**
 * Determine whether the tap sequence has timed out relative to an injectable clock value.
 * Never mutates state.
 */
export function isTimedOut(
  state: TapTempoState,
  nowMs: number,
  timeoutMs = DEFAULT_TIMEOUT_MS
): boolean {
  if (
    !state ||
    !isFiniteNonNegative(nowMs) ||
    !isFinitePositive(timeoutMs) ||
    state.lastTapMs === null ||
    !isFiniteNonNegative(state.lastTapMs)
  ) {
    return false
  }
  return nowMs - state.lastTapMs > timeoutMs
}

/**
 * Validate a timestamp array: must be an array of finite non-negative numbers in strictly increasing order.
 */
export function validateTimestamps(timestamps: readonly number[]): {
  ok: boolean
  reason: string | null
} {
  if (!Array.isArray(timestamps)) {
    return { ok: false, reason: 'timestamps_not_array' }
  }
  for (let i = 0; i < timestamps.length; i++) {
    const ts = timestamps[i]
    if (!isFiniteNonNegative(ts)) {
      return { ok: false, reason: 'non_finite_or_negative' }
    }
    if (i > 0) {
      const prev = timestamps[i - 1]
      if (ts < prev) {
        return { ok: false, reason: 'out_of_order' }
      }
      if (ts === prev) {
        return { ok: false, reason: 'zero_interval' }
      }
    }
  }
  return { ok: true, reason: null }
}

/**
 * Pure transition: record a new tap at `nowMs` (injectable clock).
 * On invalid input (NaN, Infinity, negative, out-of-order, zero interval),
 * returns a safe state copy preserving previous timestamps without mutating `state`.
 */
export function addTap(
  state: TapTempoState,
  nowMs: number,
  options?: TapTempoOptions
): TapTempoState {
  const opts = resolveOptions(options)

  // Guard against malformed state object
  const baseTimestamps = Array.isArray(state?.timestamps) ? state.timestamps : []
  const safeBase: TapTempoState = {
    timestamps: [...baseTimestamps],
    totalTapCount: typeof state?.totalTapCount === 'number' && Number.isFinite(state.totalTapCount) ? state.totalTapCount : baseTimestamps.length,
    lastStatus: state?.lastStatus ?? 'idle',
    lastTapMs: state?.lastTapMs ?? (baseTimestamps.length > 0 ? baseTimestamps[baseTimestamps.length - 1] : null),
    lastError: null,
    discardedOutlierCount: typeof state?.discardedOutlierCount === 'number' && Number.isFinite(state.discardedOutlierCount) ? state.discardedOutlierCount : 0,
    ignoredFastCount: typeof state?.ignoredFastCount === 'number' && Number.isFinite(state.ignoredFastCount) ? state.ignoredFastCount : 0,
    resetCount: typeof state?.resetCount === 'number' && Number.isFinite(state.resetCount) ? state.resetCount : 0,
  }

  if (!isFiniteNonNegative(nowMs)) {
    return {
      ...safeBase,
      lastStatus: 'invalid_input',
      lastError: 'non_finite_or_negative',
    }
  }

  const prevCheck = validateTimestamps(safeBase.timestamps)
  if (!prevCheck.ok) {
    return {
      ...safeBase,
      lastStatus: 'invalid_input',
      lastError: prevCheck.reason,
    }
  }

  if (safeBase.timestamps.length === 0) {
    return {
      ...safeBase,
      timestamps: [nowMs],
      totalTapCount: safeBase.totalTapCount + 1,
      lastStatus: 'need_more_taps',
      lastTapMs: nowMs,
      lastError: null,
    }
  }

  const last = safeBase.timestamps[safeBase.timestamps.length - 1]
  if (nowMs < last) {
    return {
      ...safeBase,
      lastStatus: 'invalid_input',
      lastError: 'out_of_order',
    }
  }

  const delta = nowMs - last
  if (delta === 0) {
    return {
      ...safeBase,
      lastStatus: 'invalid_input',
      lastError: 'zero_interval',
    }
  }

  // Timeout auto-reset
  if (delta > opts.timeoutMs) {
    return {
      ...safeBase,
      timestamps: [nowMs],
      totalTapCount: 1,
      lastStatus: 'reset_timeout',
      lastTapMs: nowMs,
      lastError: null,
      discardedOutlierCount: 0,
      ignoredFastCount: 0,
      resetCount: safeBase.resetCount + 1,
    }
  }

  // Accidental double-bounce rejection
  if (delta < opts.minIntervalMs) {
    return {
      ...safeBase,
      lastStatus: 'too_fast',
      lastError: null,
      ignoredFastCount: safeBase.ignoredFastCount + 1,
    }
  }

  const nextTimestamps = [...safeBase.timestamps, nowMs].slice(-opts.maxSamples)
  return {
    ...safeBase,
    timestamps: nextTimestamps,
    totalTapCount: safeBase.totalTapCount + 1,
    lastStatus: nextTimestamps.length >= 2 ? 'ok' : 'need_more_taps',
    lastTapMs: nowMs,
    lastError: null,
  }
}

/**
 * Analyze a tap sequence (raw timestamps) and compute BPM metrics using both mean and median,
 * outlier filtering, stability stats, and tempo marking.
 * Pure & safe: never mutates inputs, returns status 'invalid_input' for malformed sequences.
 */
export function analyzeTapTimestamps(
  timestamps: readonly number[],
  options?: TapTempoOptions
): TapTempoMetrics {
  const opts = resolveOptions(options)

  const empty = (status: TapStatus): TapTempoMetrics => ({
    tapCount: 0,
    sampleCount: 0,
    samples: [],
    validIntervalsMs: [],
    filteredIntervalsMs: [],
    outlierCount: 0,
    tooFastCount: 0,
    meanIntervalMs: null,
    medianIntervalMs: null,
    selectedIntervalMs: null,
    meanBpmRaw: null,
    medianBpmRaw: null,
    selectedBpmRaw: null,
    bpmRounded: null,
    bpmExact: null,
    halfBpm: null,
    doubleBpm: null,
    stdDevMs: null,
    consistencyPct: null,
    tempoMarking: null,
    wasClamped: false,
    status,
  })

  if (!Array.isArray(timestamps)) {
    return empty('invalid_input')
  }
  if (timestamps.length === 0) {
    return empty('idle')
  }

  const check = validateTimestamps(timestamps)
  if (!check.ok) {
    return empty('invalid_input')
  }

  // Keep only the latest contiguous session after any timeout gap
  let startIdx = 0
  let didReset = false
  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] - timestamps[i - 1] > opts.timeoutMs) {
      startIdx = i
      didReset = true
    }
  }

  const sessionTaps = timestamps.slice(startIdx).slice(-opts.maxSamples)
  if (sessionTaps.length < 2) {
    return {
      ...empty(didReset ? 'reset_timeout' : 'need_more_taps'),
      tapCount: sessionTaps.length,
    }
  }

  const rawSamples: IntervalSample[] = []
  const validIntervals: number[] = []
  let tooFastCount = 0

  for (let i = 1; i < sessionTaps.length; i++) {
    const fromMs = sessionTaps[i - 1]
    const toMs = sessionTaps[i]
    const intervalMs = toMs - fromMs
    const isTooFast = intervalMs < opts.minIntervalMs
    const instantBpm = intervalMsToBpm(intervalMs) ?? 0
    rawSamples.push({
      index: i - 1,
      fromMs,
      toMs,
      intervalMs,
      instantBpm,
      isOutlier: false,
      isTooFast,
    })
    if (isTooFast) {
      tooFastCount++
    } else {
      validIntervals.push(intervalMs)
    }
  }

  if (validIntervals.length === 0) {
    return {
      ...empty('too_fast'),
      tapCount: sessionTaps.length,
      samples: rawSamples,
      tooFastCount,
    }
  }

  // Outlier filtering relative to median when >= 3 valid intervals exist
  let outlierCount = 0
  let filteredIntervals: number[] = [...validIntervals]
  const refMedian = computeMedian(validIntervals)

  const samples: IntervalSample[] = rawSamples.map(s => ({ ...s }))

  if (opts.filterOutliers && validIntervals.length >= 3 && refMedian !== null) {
    const lowBound = refMedian * (1 - opts.outlierRatio)
    const highBound = refMedian * (1 + opts.outlierRatio)
    const kept: number[] = []
    for (const s of samples) {
      if (s.isTooFast) continue
      if (s.intervalMs < lowBound || s.intervalMs > highBound) {
        s.isOutlier = true
        outlierCount++
      } else {
        kept.push(s.intervalMs)
      }
    }
    if (kept.length > 0) {
      filteredIntervals = kept
    } else {
      // Fallback: never drop every single valid interval
      for (const s of samples) s.isOutlier = false
      outlierCount = 0
    }
  }

  const meanIntervalMs = computeMean(filteredIntervals)
  const medianIntervalMs = computeMedian(filteredIntervals)
  const selectedIntervalMs = opts.method === 'median' ? medianIntervalMs : meanIntervalMs

  const meanBpmRaw = meanIntervalMs !== null ? intervalMsToBpm(meanIntervalMs) : null
  const medianBpmRaw = medianIntervalMs !== null ? intervalMsToBpm(medianIntervalMs) : null
  const selectedBpmRaw = selectedIntervalMs !== null ? intervalMsToBpm(selectedIntervalMs) : null

  let bpmExact: number | null = null
  let bpmRounded: number | null = null
  let wasClamped = false

  if (selectedBpmRaw !== null) {
    const clamped = clampBpmRange(selectedBpmRaw, opts.minBpm, opts.maxBpm)
    if (clamped) {
      bpmExact = Math.round(clamped.value * 10) / 10
      bpmRounded = Math.round(clamped.value)
      wasClamped = clamped.wasClamped
    }
  }

  const stdDevMs = computeStdDev(filteredIntervals)
  let consistencyPct: number | null = null
  if (stdDevMs !== null && meanIntervalMs !== null && meanIntervalMs > 0) {
    const cv = stdDevMs / meanIntervalMs
    consistencyPct = Math.max(0, Math.min(100, Math.round((1 - cv * 2) * 100)))
  } else if (filteredIntervals.length === 1) {
    consistencyPct = 100
  }

  const tempoMarking = bpmExact !== null ? getTempoMarking(bpmExact) : null

  return {
    tapCount: sessionTaps.length,
    sampleCount: validIntervals.length,
    samples,
    validIntervalsMs: validIntervals,
    filteredIntervalsMs: filteredIntervals,
    outlierCount,
    tooFastCount,
    meanIntervalMs,
    medianIntervalMs,
    selectedIntervalMs,
    meanBpmRaw,
    medianBpmRaw,
    selectedBpmRaw,
    bpmRounded,
    bpmExact,
    halfBpm: bpmExact !== null ? Math.round((bpmExact / 2) * 10) / 10 : null,
    doubleBpm: bpmExact !== null ? Math.round(bpmExact * 2 * 10) / 10 : null,
    stdDevMs,
    consistencyPct,
    tempoMarking,
    wasClamped,
    status: didReset ? 'reset_timeout' : 'ok',
  }
}

export function analyzeTapState(
  state: TapTempoState,
  options?: TapTempoOptions
): TapTempoMetrics {
  if (!state || !Array.isArray(state.timestamps)) {
    return analyzeTapTimestamps([], options)
  }
  const metrics = analyzeTapTimestamps(state.timestamps, options)
  if (state.lastStatus === 'invalid_input' || state.lastStatus === 'too_fast' || state.lastStatus === 'reset_timeout') {
    return {
      ...metrics,
      tooFastCount: Math.max(metrics.tooFastCount, state.ignoredFastCount),
      status: state.lastStatus,
    }
  }
  return metrics
}
