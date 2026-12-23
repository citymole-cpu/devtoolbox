export const DURATION_OPTIONS = [1, 5, 10, 30, 60] as const
export type CpsDurationSec = (typeof DURATION_OPTIONS)[number]

export const DEFAULT_DURATION_SEC: CpsDurationSec = 5

export type CpsPhase = 'idle' | 'running' | 'finished'

export type CpsRatingKey =
  | 'turtle'
  | 'average'
  | 'fast'
  | 'pro'
  | 'cheetah'
  | 'godlike'

export interface CpsSessionState {
  phase: CpsPhase
  durationSec: CpsDurationSec
  startedAtMs: number | null
  finishedAtMs: number | null
  clickTimestamps: number[]
}

export interface CpsIntervalMetrics {
  intervals: number[]
  averageMs: number | null
  fastestMs: number | null
  slowestMs: number | null
}

export interface CpsStats {
  phase: CpsPhase
  durationSec: number
  totalClicks: number
  elapsedMs: number
  remainingMs: number
  progress: number
  cps: number
  averageIntervalMs: number | null
  fastestIntervalMs: number | null
  slowestIntervalMs: number | null
  peakCps1s: number | null
  rating: CpsRatingKey | null
}

export interface CpsSummaryLabels {
  title: string
  durationLabel: string
  totalClicksLabel: string
  cpsLabel: string
  ratingLabel: string
  ratingText: string
  averageIntervalLabel: string
  fastestIntervalLabel: string
  peakCpsLabel: string
  disclaimer: string
}

const VALID_DURATION_SET: ReadonlySet<number> = new Set(DURATION_OPTIONS)

export function isValidDuration(value: unknown): value is CpsDurationSec {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    VALID_DURATION_SET.has(value)
  )
}

export function sanitizeDuration(value: unknown): CpsDurationSec {
  return isValidDuration(value) ? value : DEFAULT_DURATION_SEC
}

export function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function createInitialCpsState(
  durationSec: unknown = DEFAULT_DURATION_SEC
): CpsSessionState {
  return {
    phase: 'idle',
    durationSec: sanitizeDuration(durationSec),
    startedAtMs: null,
    finishedAtMs: null,
    clickTimestamps: [],
  }
}

export function resetCpsSession(
  durationSec: unknown = DEFAULT_DURATION_SEC
): CpsSessionState {
  return createInitialCpsState(durationSec)
}

export function selectDuration(
  state: CpsSessionState,
  nextDuration: unknown
): CpsSessionState {
  if (!isValidDuration(nextDuration)) return state
  if (state.phase === 'running') return state
  return createInitialCpsState(nextDuration)
}

export function startCpsSession(
  state: CpsSessionState,
  nowMs: number,
  countFirstClick: boolean = true
): CpsSessionState {
  if (state.phase !== 'idle') return state
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidDuration(state.durationSec)) return state

  return {
    phase: 'running',
    durationSec: state.durationSec,
    startedAtMs: nowMs,
    finishedAtMs: null,
    clickTimestamps: countFirstClick ? [nowMs] : [],
  }
}

export function finishCpsSession(
  state: CpsSessionState,
  nowMs?: number
): CpsSessionState {
  if (state.phase !== 'running') return state
  if (!isValidDuration(state.durationSec)) {
    return {
      ...state,
      phase: 'finished',
      finishedAtMs: state.startedAtMs ?? 0,
    }
  }
  const durationMs = state.durationSec * 1000
  const start = isValidTimestamp(state.startedAtMs) ? state.startedAtMs : 0
  const endLimit = start + durationMs
  const candidate = isValidTimestamp(nowMs) ? nowMs : endLimit
  const finishedAtMs = Math.min(endLimit, Math.max(start, candidate))

  return {
    ...state,
    phase: 'finished',
    finishedAtMs,
  }
}

export function syncCpsClock(
  state: CpsSessionState,
  nowMs: number
): CpsSessionState {
  if (state.phase !== 'running') return state
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidDuration(state.durationSec)) return state
  if (!isValidTimestamp(state.startedAtMs)) return state

  const endMs = state.startedAtMs + state.durationSec * 1000
  if (nowMs >= endMs) {
    return {
      ...state,
      phase: 'finished',
      finishedAtMs: endMs,
    }
  }
  return state
}

export function recordCpsClick(
  state: CpsSessionState,
  nowMs: number
): CpsSessionState {
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidDuration(state.durationSec)) return state

  if (state.phase === 'idle') {
    return startCpsSession(state, nowMs, true)
  }

  if (state.phase === 'finished') {
    return state
  }

  if (!isValidTimestamp(state.startedAtMs)) {
    return state
  }

  const endMs = state.startedAtMs + state.durationSec * 1000
  if (nowMs < state.startedAtMs) {
    return state
  }
  if (nowMs >= endMs) {
    return {
      ...state,
      phase: 'finished',
      finishedAtMs: endMs,
    }
  }

  const timestamps = Array.isArray(state.clickTimestamps)
    ? state.clickTimestamps
    : []
  const last = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null
  if (last !== null && isValidTimestamp(last) && nowMs < last) {
    return state
  }

  return {
    ...state,
    clickTimestamps: [...timestamps, nowMs],
  }
}

export function classifyCps(cps: number): CpsRatingKey | null {
  if (typeof cps !== 'number' || !Number.isFinite(cps) || cps < 0) {
    return null
  }
  if (cps < 4) return 'turtle'
  if (cps < 6) return 'average'
  if (cps < 8) return 'fast'
  if (cps < 10) return 'pro'
  if (cps < 13) return 'cheetah'
  return 'godlike'
}

export function computeClickIntervals(
  clickTimestamps: unknown
): CpsIntervalMetrics {
  if (!Array.isArray(clickTimestamps)) {
    return {
      intervals: [],
      averageMs: null,
      fastestMs: null,
      slowestMs: null,
    }
  }

  const valid = clickTimestamps.filter(isValidTimestamp)
  if (valid.length < 2) {
    return {
      intervals: [],
      averageMs: null,
      fastestMs: null,
      slowestMs: null,
    }
  }

  const sorted = [...valid].sort((a, b) => a - b)
  const intervals: number[] = []
  let sum = 0
  let fastest = Infinity
  let slowest = -Infinity

  for (let i = 1; i < sorted.length; i++) {
    const delta = sorted[i] - sorted[i - 1]
    if (!Number.isFinite(delta) || delta < 0) continue
    intervals.push(delta)
    sum += delta
    if (delta < fastest) fastest = delta
    if (delta > slowest) slowest = delta
  }

  if (intervals.length === 0) {
    return {
      intervals: [],
      averageMs: null,
      fastestMs: null,
      slowestMs: null,
    }
  }

  return {
    intervals,
    averageMs: roundTo(sum / intervals.length, 1),
    fastestMs: roundTo(fastest, 1),
    slowestMs: roundTo(slowest, 1),
  }
}

export function computePeakRolling1sCps(clickTimestamps: unknown): number | null {
  if (!Array.isArray(clickTimestamps)) return null
  const valid = clickTimestamps.filter(isValidTimestamp)
  if (valid.length === 0) return null

  const sorted = [...valid].sort((a, b) => a - b)
  let left = 0
  let maxCount = 0

  for (let right = 0; right < sorted.length; right++) {
    while (sorted[right] - sorted[left] >= 1000) {
      left++
    }
    const count = right - left + 1
    if (count > maxCount) maxCount = count
  }

  return maxCount
}

export function calculateCpsStats(
  state: CpsSessionState,
  nowMs?: number
): CpsStats {
  const safeDurationSec = isValidDuration(state?.durationSec)
    ? state.durationSec
    : 0
  const durationMs = safeDurationSec * 1000
  const rawTimestamps = Array.isArray(state?.clickTimestamps)
    ? state.clickTimestamps
    : []
  const validTimestamps = rawTimestamps.filter(isValidTimestamp)
  const totalClicks = validTimestamps.length
  const intervals = computeClickIntervals(validTimestamps)
  const peakCps1s = computePeakRolling1sCps(validTimestamps)

  if (!state || safeDurationSec === 0 || state.phase === 'idle') {
    return {
      phase: state?.phase ?? 'idle',
      durationSec: safeDurationSec,
      totalClicks: state?.phase === 'idle' ? 0 : totalClicks,
      elapsedMs: 0,
      remainingMs: durationMs,
      progress: 0,
      cps: 0,
      averageIntervalMs: state?.phase === 'idle' ? null : intervals.averageMs,
      fastestIntervalMs: state?.phase === 'idle' ? null : intervals.fastestMs,
      slowestIntervalMs: state?.phase === 'idle' ? null : intervals.slowestMs,
      peakCps1s: state?.phase === 'idle' ? null : peakCps1s,
      rating: null,
    }
  }

  if (state.phase === 'finished') {
    const rawCps = totalClicks / safeDurationSec
    const cps = roundTo(rawCps, 2)
    return {
      phase: 'finished',
      durationSec: safeDurationSec,
      totalClicks,
      elapsedMs: durationMs,
      remainingMs: 0,
      progress: 1,
      cps,
      averageIntervalMs: intervals.averageMs,
      fastestIntervalMs: intervals.fastestMs,
      slowestIntervalMs: intervals.slowestMs,
      peakCps1s,
      rating: classifyCps(rawCps),
    }
  }

  // running
  const start = isValidTimestamp(state.startedAtMs) ? state.startedAtMs : 0
  const current = isValidTimestamp(nowMs)
    ? nowMs
    : validTimestamps.length > 0
      ? Math.max(...validTimestamps)
      : start
  const elapsedMs = Math.min(durationMs, Math.max(0, current - start))
  const remainingMs = Math.max(0, durationMs - elapsedMs)
  const progress = durationMs > 0 ? elapsedMs / durationMs : 0
  const rawCps = elapsedMs > 0 ? totalClicks / (elapsedMs / 1000) : 0
  const cps = roundTo(rawCps, 2)

  return {
    phase: 'running',
    durationSec: safeDurationSec,
    totalClicks,
    elapsedMs,
    remainingMs,
    progress,
    cps,
    averageIntervalMs: intervals.averageMs,
    fastestIntervalMs: intervals.fastestMs,
    slowestIntervalMs: intervals.slowestMs,
    peakCps1s,
    rating: elapsedMs > 0 && totalClicks > 0 ? classifyCps(rawCps) : null,
  }
}

export function buildClickTimelineBuckets(
  clickTimestamps: unknown,
  startedAtMs: number | null,
  durationSec: number,
  bucketCount: number = 10
): number[] {
  const safeCount =
    Number.isInteger(bucketCount) && bucketCount > 0 ? Math.min(bucketCount, 60) : 10
  const result = new Array<number>(safeCount).fill(0)
  if (
    !Array.isArray(clickTimestamps) ||
    !isValidTimestamp(startedAtMs) ||
    !isValidDuration(durationSec)
  ) {
    return result
  }
  const durationMs = durationSec * 1000
  const bucketMs = durationMs / safeCount
  for (const ts of clickTimestamps) {
    if (!isValidTimestamp(ts)) continue
    const rel = ts - startedAtMs
    if (rel < 0 || rel >= durationMs) continue
    const idx = Math.min(safeCount - 1, Math.floor(rel / bucketMs))
    result[idx]++
  }
  return result
}

export function formatCps(value: number | null, decimals: number = 2): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return value.toFixed(decimals)
}

export function formatSeconds(ms: number, decimals: number = 2): string {
  if (!Number.isFinite(ms) || ms < 0) return '0.00'
  return (ms / 1000).toFixed(decimals)
}

export function formatIntervalMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '—'
  return `${ms.toFixed(1)} ms`
}

export function formatCpsSummary(
  stats: CpsStats,
  labels: CpsSummaryLabels
): string {
  const lines = [
    labels.title,
    `${labels.durationLabel}: ${stats.durationSec} s`,
    `${labels.totalClicksLabel}: ${stats.totalClicks}`,
    `${labels.cpsLabel}: ${formatCps(stats.cps)} CPS`,
    `${labels.ratingLabel}: ${labels.ratingText}`,
  ]
  if (stats.averageIntervalMs !== null) {
    lines.push(`${labels.averageIntervalLabel}: ${formatIntervalMs(stats.averageIntervalMs)}`)
  }
  if (stats.fastestIntervalMs !== null) {
    lines.push(`${labels.fastestIntervalLabel}: ${formatIntervalMs(stats.fastestIntervalMs)}`)
  }
  if (stats.peakCps1s !== null) {
    lines.push(`${labels.peakCpsLabel}: ${stats.peakCps1s} CPS`)
  }
  lines.push(labels.disclaimer)
  return lines.join('\n')
}
