export const SPACEBAR_DURATION_OPTIONS = [5, 10, 30, 60] as const
export type SpacebarDurationSec = (typeof SPACEBAR_DURATION_OPTIONS)[number]

export const DEFAULT_SPACEBAR_DURATION_SEC: SpacebarDurationSec = 10

export type SpacebarMode = 'timed' | 'free'
export type SpacebarPhase = 'idle' | 'running' | 'finished'

export type SpacebarRatingKey =
  | 'calm'
  | 'steady'
  | 'brisk'
  | 'rapid'
  | 'turbo'
  | 'legendary'

export interface SpacebarSessionState {
  mode: SpacebarMode
  phase: SpacebarPhase
  durationSec: SpacebarDurationSec
  startedAtMs: number | null
  finishedAtMs: number | null
  pressTimestamps: number[]
  ignoredRepeats: number
}

export interface SpacebarIntervalMetrics {
  intervals: number[]
  averageMs: number | null
  fastestMs: number | null
  slowestMs: number | null
}

export interface SpacebarStats {
  mode: SpacebarMode
  phase: SpacebarPhase
  durationSec: number | null
  totalPresses: number
  ignoredRepeats: number
  elapsedMs: number
  remainingMs: number | null
  progress: number
  cps: number
  averageIntervalMs: number | null
  fastestIntervalMs: number | null
  slowestIntervalMs: number | null
  peakCps1s: number | null
  rating: SpacebarRatingKey | null
}

export interface SpacebarKeyEventLike {
  code?: unknown
  key?: unknown
  repeat?: unknown
  ctrlKey?: unknown
  altKey?: unknown
  metaKey?: unknown
}

export interface SpacebarSummaryLabels {
  title: string
  modeLabel: string
  modeText: string
  durationLabel: string
  elapsedLabel: string
  totalPressesLabel: string
  ignoredRepeatsLabel: string
  cpsLabel: string
  peakCpsLabel: string
  averageIntervalLabel: string
  fastestIntervalLabel: string
  ratingLabel: string
  ratingText: string
  disclaimer: string
}

const VALID_DURATION_SET: ReadonlySet<number> = new Set(SPACEBAR_DURATION_OPTIONS)

export function isValidSpacebarMode(value: unknown): value is SpacebarMode {
  return value === 'timed' || value === 'free'
}

export function isValidSpacebarDuration(value: unknown): value is SpacebarDurationSec {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    VALID_DURATION_SET.has(value)
  )
}

export function sanitizeSpacebarDuration(value: unknown): SpacebarDurationSec {
  return isValidSpacebarDuration(value) ? value : DEFAULT_SPACEBAR_DURATION_SEC
}

export function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function isSpacebarKey(event: SpacebarKeyEventLike | null | undefined): boolean {
  if (!event || typeof event !== 'object') return false
  return event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar'
}

export function classifySpacebarKeyEvent(
  event: SpacebarKeyEventLike | null | undefined
): 'press' | 'repeat' | 'ignore' {
  if (!isSpacebarKey(event)) return 'ignore'
  if (event?.ctrlKey || event?.altKey || event?.metaKey) return 'ignore'
  if (event?.repeat === true) return 'repeat'
  return 'press'
}

export function createInitialSpacebarState(
  mode: SpacebarMode = 'timed',
  durationSec: unknown = DEFAULT_SPACEBAR_DURATION_SEC
): SpacebarSessionState {
  return {
    mode: isValidSpacebarMode(mode) ? mode : 'timed',
    phase: 'idle',
    durationSec: sanitizeSpacebarDuration(durationSec),
    startedAtMs: null,
    finishedAtMs: null,
    pressTimestamps: [],
    ignoredRepeats: 0,
  }
}

export function resetSpacebarSession(
  stateOrMode: SpacebarSessionState | SpacebarMode = 'timed',
  durationSec?: unknown
): SpacebarSessionState {
  if (typeof stateOrMode === 'string') {
    return createInitialSpacebarState(stateOrMode, durationSec)
  }
  return createInitialSpacebarState(
    stateOrMode?.mode ?? 'timed',
    durationSec ?? stateOrMode?.durationSec ?? DEFAULT_SPACEBAR_DURATION_SEC
  )
}

export function selectSpacebarMode(
  state: SpacebarSessionState,
  nextMode: unknown
): SpacebarSessionState {
  if (!isValidSpacebarMode(nextMode)) return state
  if (state.mode === nextMode) return state
  return createInitialSpacebarState(nextMode, state.durationSec)
}

export function selectSpacebarDuration(
  state: SpacebarSessionState,
  nextDuration: unknown
): SpacebarSessionState {
  if (!isValidSpacebarDuration(nextDuration)) return state
  if (state.mode === 'timed' && state.phase === 'running') return state
  return createInitialSpacebarState(state.mode, nextDuration)
}

export function recordIgnoredRepeat(
  state: SpacebarSessionState
): SpacebarSessionState {
  if (state.phase === 'finished') return state
  const current =
    typeof state.ignoredRepeats === 'number' &&
    Number.isFinite(state.ignoredRepeats) &&
    state.ignoredRepeats >= 0
      ? Math.floor(state.ignoredRepeats)
      : 0
  return {
    ...state,
    ignoredRepeats: current + 1,
  }
}

export function startSpacebarSession(
  state: SpacebarSessionState,
  nowMs: number,
  countFirstPress: boolean = true
): SpacebarSessionState {
  if (state.phase !== 'idle') return state
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidSpacebarMode(state.mode)) return state
  if (state.mode === 'timed' && !isValidSpacebarDuration(state.durationSec)) {
    return state
  }

  return {
    mode: state.mode,
    phase: 'running',
    durationSec: state.durationSec,
    startedAtMs: nowMs,
    finishedAtMs: null,
    pressTimestamps: countFirstPress ? [nowMs] : [],
    ignoredRepeats:
      typeof state.ignoredRepeats === 'number' &&
      Number.isFinite(state.ignoredRepeats) &&
      state.ignoredRepeats >= 0
        ? Math.floor(state.ignoredRepeats)
        : 0,
  }
}

export function finishSpacebarSession(
  state: SpacebarSessionState,
  nowMs?: number
): SpacebarSessionState {
  if (state.phase !== 'running') return state
  const start = isValidTimestamp(state.startedAtMs) ? state.startedAtMs : 0

  if (state.mode === 'free') {
    const candidate = isValidTimestamp(nowMs) ? nowMs : start
    return {
      ...state,
      phase: 'finished',
      finishedAtMs: Math.max(start, candidate),
    }
  }

  if (!isValidSpacebarDuration(state.durationSec)) {
    return {
      ...state,
      phase: 'finished',
      finishedAtMs: start,
    }
  }
  const endLimit = start + state.durationSec * 1000
  const candidate = isValidTimestamp(nowMs) ? nowMs : endLimit
  const finishedAtMs = Math.min(endLimit, Math.max(start, candidate))

  return {
    ...state,
    phase: 'finished',
    finishedAtMs,
  }
}

export function syncSpacebarClock(
  state: SpacebarSessionState,
  nowMs: number
): SpacebarSessionState {
  if (state.phase !== 'running') return state
  if (state.mode !== 'timed') return state
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidSpacebarDuration(state.durationSec)) return state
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

export function recordSpacebarPress(
  state: SpacebarSessionState,
  nowMs: number
): SpacebarSessionState {
  if (!isValidTimestamp(nowMs)) return state
  if (!isValidSpacebarMode(state.mode)) return state
  if (state.mode === 'timed' && !isValidSpacebarDuration(state.durationSec)) {
    return state
  }

  if (state.phase === 'idle') {
    return startSpacebarSession(state, nowMs, true)
  }

  if (state.phase === 'finished') {
    return state
  }

  if (!isValidTimestamp(state.startedAtMs)) {
    return state
  }

  if (nowMs < state.startedAtMs) {
    return state
  }

  if (state.mode === 'timed') {
    const endMs = state.startedAtMs + state.durationSec * 1000
    if (nowMs >= endMs) {
      return {
        ...state,
        phase: 'finished',
        finishedAtMs: endMs,
      }
    }
  }

  const timestamps = Array.isArray(state.pressTimestamps)
    ? state.pressTimestamps
    : []
  const last = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null
  if (last !== null && isValidTimestamp(last) && nowMs < last) {
    return state
  }

  return {
    ...state,
    pressTimestamps: [...timestamps, nowMs],
  }
}

export function classifySpacebarSpeed(cps: number): SpacebarRatingKey | null {
  if (typeof cps !== 'number' || !Number.isFinite(cps) || cps < 0) {
    return null
  }
  if (cps < 3) return 'calm'
  if (cps < 5) return 'steady'
  if (cps < 7) return 'brisk'
  if (cps < 9) return 'rapid'
  if (cps < 12) return 'turbo'
  return 'legendary'
}

export function computeSpacebarIntervals(
  pressTimestamps: unknown
): SpacebarIntervalMetrics {
  if (!Array.isArray(pressTimestamps)) {
    return {
      intervals: [],
      averageMs: null,
      fastestMs: null,
      slowestMs: null,
    }
  }

  const valid = pressTimestamps.filter(isValidTimestamp)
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

export function computePeakRolling1sPresses(
  pressTimestamps: unknown
): number | null {
  if (!Array.isArray(pressTimestamps)) return null
  const valid = pressTimestamps.filter(isValidTimestamp)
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

export function countPressesInWindow(
  pressTimestamps: unknown,
  windowStartMs: number,
  windowDurationSec: number
): number {
  if (
    !Array.isArray(pressTimestamps) ||
    !isValidTimestamp(windowStartMs) ||
    typeof windowDurationSec !== 'number' ||
    !Number.isFinite(windowDurationSec) ||
    windowDurationSec <= 0
  ) {
    return 0
  }
  const windowEndMs = windowStartMs + windowDurationSec * 1000
  let count = 0
  for (const ts of pressTimestamps) {
    if (!isValidTimestamp(ts)) continue
    if (ts >= windowStartMs && ts < windowEndMs) {
      count++
    }
  }
  return count
}

export function calculateSpacebarStats(
  state: SpacebarSessionState,
  nowMs?: number
): SpacebarStats {
  const mode: SpacebarMode = isValidSpacebarMode(state?.mode) ? state.mode : 'timed'
  const ignoredRepeats =
    typeof state?.ignoredRepeats === 'number' &&
    Number.isFinite(state.ignoredRepeats) &&
    state.ignoredRepeats >= 0
      ? Math.floor(state.ignoredRepeats)
      : 0

  const isTimed = mode === 'timed'
  const safeDurationSec = isTimed
    ? isValidSpacebarDuration(state?.durationSec)
      ? state.durationSec
      : 0
    : null
  const durationMs = isTimed && safeDurationSec !== null ? safeDurationSec * 1000 : null

  const rawTimestamps = Array.isArray(state?.pressTimestamps)
    ? state.pressTimestamps
    : []
  const validTimestamps = rawTimestamps.filter(isValidTimestamp)
  const totalPresses = validTimestamps.length
  const intervals = computeSpacebarIntervals(validTimestamps)
  const peakCps1s = computePeakRolling1sPresses(validTimestamps)

  if (!state || (isTimed && safeDurationSec === 0) || state.phase === 'idle') {
    return {
      mode,
      phase: state?.phase ?? 'idle',
      durationSec: isTimed ? safeDurationSec : null,
      totalPresses: state?.phase === 'idle' ? 0 : totalPresses,
      ignoredRepeats,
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

  const start = isValidTimestamp(state.startedAtMs) ? state.startedAtMs : 0

  if (state.phase === 'finished') {
    if (isTimed && safeDurationSec !== null && durationMs !== null) {
      const rawCps = totalPresses / safeDurationSec
      return {
        mode,
        phase: 'finished',
        durationSec: safeDurationSec,
        totalPresses,
        ignoredRepeats,
        elapsedMs: durationMs,
        remainingMs: 0,
        progress: 1,
        cps: roundTo(rawCps, 2),
        averageIntervalMs: intervals.averageMs,
        fastestIntervalMs: intervals.fastestMs,
        slowestIntervalMs: intervals.slowestMs,
        peakCps1s,
        rating: classifySpacebarSpeed(rawCps),
      }
    }

    const end = isValidTimestamp(state.finishedAtMs)
      ? Math.max(start, state.finishedAtMs)
      : validTimestamps.length > 0
        ? Math.max(...validTimestamps)
        : start
    const elapsedMs = Math.max(0, end - start)
    const rawCps = elapsedMs > 0 ? totalPresses / (elapsedMs / 1000) : 0
    return {
      mode,
      phase: 'finished',
      durationSec: null,
      totalPresses,
      ignoredRepeats,
      elapsedMs,
      remainingMs: null,
      progress: 0,
      cps: roundTo(rawCps, 2),
      averageIntervalMs: intervals.averageMs,
      fastestIntervalMs: intervals.fastestMs,
      slowestIntervalMs: intervals.slowestMs,
      peakCps1s,
      rating: elapsedMs > 0 && totalPresses > 0 ? classifySpacebarSpeed(rawCps) : null,
    }
  }

  // running
  const current = isValidTimestamp(nowMs)
    ? nowMs
    : validTimestamps.length > 0
      ? Math.max(...validTimestamps)
      : start
  const rawElapsed = Math.max(0, current - start)
  const elapsedMs =
    isTimed && durationMs !== null ? Math.min(durationMs, rawElapsed) : rawElapsed
  const remainingMs =
    isTimed && durationMs !== null ? Math.max(0, durationMs - elapsedMs) : null
  const progress =
    isTimed && durationMs !== null && durationMs > 0 ? elapsedMs / durationMs : 0
  const rawCps = elapsedMs > 0 ? totalPresses / (elapsedMs / 1000) : 0

  return {
    mode,
    phase: 'running',
    durationSec: isTimed ? safeDurationSec : null,
    totalPresses,
    ignoredRepeats,
    elapsedMs,
    remainingMs,
    progress,
    cps: roundTo(rawCps, 2),
    averageIntervalMs: intervals.averageMs,
    fastestIntervalMs: intervals.fastestMs,
    slowestIntervalMs: intervals.slowestMs,
    peakCps1s,
    rating: elapsedMs > 0 && totalPresses > 0 ? classifySpacebarSpeed(rawCps) : null,
  }
}

export function buildSpacebarTimelineBuckets(
  pressTimestamps: unknown,
  startedAtMs: number | null,
  durationSec: number,
  bucketCount: number = 10
): number[] {
  const safeCount =
    Number.isInteger(bucketCount) && bucketCount > 0 ? Math.min(bucketCount, 60) : 10
  const result = new Array<number>(safeCount).fill(0)
  if (
    !Array.isArray(pressTimestamps) ||
    !isValidTimestamp(startedAtMs) ||
    typeof durationSec !== 'number' ||
    !Number.isFinite(durationSec) ||
    durationSec <= 0
  ) {
    return result
  }
  const durationMs = durationSec * 1000
  const bucketMs = durationMs / safeCount
  for (const ts of pressTimestamps) {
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

export function formatSeconds(ms: number | null, decimals: number = 2): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '0.00'
  return (ms / 1000).toFixed(decimals)
}

export function formatIntervalMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '—'
  return `${ms.toFixed(1)} ms`
}

export function formatSpacebarSummary(
  stats: SpacebarStats,
  labels: SpacebarSummaryLabels
): string {
  const lines = [
    labels.title,
    `${labels.modeLabel}: ${labels.modeText}`,
  ]
  if (stats.mode === 'timed' && stats.durationSec !== null) {
    lines.push(`${labels.durationLabel}: ${stats.durationSec} s`)
  } else {
    lines.push(`${labels.elapsedLabel}: ${formatSeconds(stats.elapsedMs, 2)} s`)
  }
  lines.push(`${labels.totalPressesLabel}: ${stats.totalPresses}`)
  lines.push(`${labels.cpsLabel}: ${formatCps(stats.cps, 2)} CPS`)
  if (stats.rating !== null) {
    lines.push(`${labels.ratingLabel}: ${labels.ratingText}`)
  }
  if (stats.peakCps1s !== null) {
    lines.push(`${labels.peakCpsLabel}: ${stats.peakCps1s} CPS`)
  }
  if (stats.averageIntervalMs !== null) {
    lines.push(`${labels.averageIntervalLabel}: ${formatIntervalMs(stats.averageIntervalMs)}`)
  }
  if (stats.fastestIntervalMs !== null) {
    lines.push(`${labels.fastestIntervalLabel}: ${formatIntervalMs(stats.fastestIntervalMs)}`)
  }
  if (stats.ignoredRepeats > 0) {
    lines.push(`${labels.ignoredRepeatsLabel}: ${stats.ignoredRepeats}`)
  }
  lines.push(labels.disclaimer)
  return lines.join('\n')
}
