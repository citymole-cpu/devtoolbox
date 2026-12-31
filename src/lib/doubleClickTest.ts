export type DoubleClickMouseButton =
  | 'left'
  | 'middle'
  | 'right'
  | 'back'
  | 'forward'
  | 'unknown'

export type DoubleClickButtonFilter = 'left' | 'right' | 'middle' | 'all'

export type IntervalStatus = 'fault' | 'fast' | 'normal' | 'invalid'

export type RecordClickRejectReason =
  | 'invalid_timestamp'
  | 'backwards_timestamp'
  | 'filtered_button'

export const DEFAULT_THRESHOLD_MS = 80
export const MIN_THRESHOLD_MS = 10
export const MAX_THRESHOLD_MS = 500
export const THRESHOLD_PRESETS_MS = [50, 80, 100, 120, 150, 200] as const

export const DEFAULT_MAX_RECENT_INTERVALS = 30
export const MIN_MAX_RECENT_INTERVALS = 1
export const MAX_MAX_RECENT_INTERVALS = 200
export const MAX_HISTORY_FOR_RECALC = 2000

const BUTTON_CODE_MAP: Readonly<Record<number, DoubleClickMouseButton>> = {
  0: 'left',
  1: 'middle',
  2: 'right',
  3: 'back',
  4: 'forward',
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function sanitizeThresholdMs(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_THRESHOLD_MS
  }
  const rounded = Math.round(value)
  if (rounded < MIN_THRESHOLD_MS) return MIN_THRESHOLD_MS
  if (rounded > MAX_THRESHOLD_MS) return MAX_THRESHOLD_MS
  return rounded
}

export function sanitizeMaxRecent(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_MAX_RECENT_INTERVALS
  }
  const rounded = Math.round(value)
  if (rounded < MIN_MAX_RECENT_INTERVALS) return MIN_MAX_RECENT_INTERVALS
  if (rounded > MAX_MAX_RECENT_INTERVALS) return MAX_MAX_RECENT_INTERVALS
  return rounded
}

export function normalizeButtonFilter(value: unknown): DoubleClickButtonFilter {
  if (value === 'left' || value === 'right' || value === 'middle' || value === 'all') {
    return value
  }
  return 'left'
}

export function normalizeMouseButton(rawButton: unknown): DoubleClickMouseButton {
  if (typeof rawButton !== 'number' || !Number.isInteger(rawButton)) {
    return 'unknown'
  }
  return BUTTON_CODE_MAP[rawButton] ?? 'unknown'
}

export function computeIntervalMs(
  previousTimestampMs: unknown,
  currentTimestampMs: unknown
): number | null {
  if (!isValidTimestamp(previousTimestampMs) || !isValidTimestamp(currentTimestampMs)) {
    return null
  }
  if (currentTimestampMs < previousTimestampMs) {
    return null
  }
  return roundTo(currentTimestampMs - previousTimestampMs, 1)
}

export function isSuspectedDoubleClick(
  intervalMs: unknown,
  thresholdMs: unknown = DEFAULT_THRESHOLD_MS
): boolean {
  if (typeof intervalMs !== 'number' || !Number.isFinite(intervalMs) || intervalMs < 0) {
    return false
  }
  return intervalMs < sanitizeThresholdMs(thresholdMs)
}

export function getCautionUpperMs(thresholdMs: unknown = DEFAULT_THRESHOLD_MS): number {
  const safeThreshold = sanitizeThresholdMs(thresholdMs)
  return Math.max(safeThreshold + 40, Math.round(safeThreshold * 1.5))
}

export function classifyInterval(
  intervalMs: unknown,
  thresholdMs: unknown = DEFAULT_THRESHOLD_MS
): IntervalStatus {
  if (typeof intervalMs !== 'number' || !Number.isFinite(intervalMs) || intervalMs < 0) {
    return 'invalid'
  }
  const safeThreshold = sanitizeThresholdMs(thresholdMs)
  if (intervalMs < safeThreshold) return 'fault'
  if (intervalMs < getCautionUpperMs(safeThreshold)) return 'fast'
  return 'normal'
}

export interface ClickIntervalRecord {
  seq: number
  button: DoubleClickMouseButton
  timestampMs: number
  intervalMs: number | null
  isFault: boolean
  status: IntervalStatus
}

export interface DoubleClickStats {
  intervalCount: number
  faultCount: number
  fastCount: number
  normalCount: number
  faultRate: number
  minIntervalMs: number | null
  maxIntervalMs: number | null
  avgIntervalMs: number | null
  lastIntervalMs: number | null
}

export interface DoubleClickState {
  seq: number
  thresholdMs: number
  buttonFilter: DoubleClickButtonFilter
  maxRecent: number
  totalClicks: number
  lastTimestampByButton: Partial<Record<DoubleClickMouseButton, number>>
  // Complete bounded history of valid intervals for accurate re-evaluation on threshold change.
  intervalHistory: number[]
  // Running aggregate counters over all recorded valid intervals (never truncated).
  allIntervalCount: number
  allIntervalSumMs: number
  allMinIntervalMs: number | null
  allMaxIntervalMs: number | null
  lastIntervalMs: number | null
  historyTruncated: boolean
  stats: DoubleClickStats
  recentEvents: ClickIntervalRecord[]
  lastEvent: ClickIntervalRecord | null
}

export interface DoubleClickInitOptions {
  thresholdMs?: unknown
  buttonFilter?: unknown
  maxRecent?: unknown
}

export interface RecordClickInput {
  timestampMs: unknown
  button?: unknown
}

export interface RecordClickResult {
  state: DoubleClickState
  accepted: boolean
  reason?: RecordClickRejectReason
  record?: ClickIntervalRecord
}

export function computeIntervalStats(
  intervals: readonly number[],
  thresholdMs: unknown = DEFAULT_THRESHOLD_MS
): DoubleClickStats {
  const safeThreshold = sanitizeThresholdMs(thresholdMs)
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return {
      intervalCount: 0,
      faultCount: 0,
      fastCount: 0,
      normalCount: 0,
      faultRate: 0,
      minIntervalMs: null,
      maxIntervalMs: null,
      avgIntervalMs: null,
      lastIntervalMs: null,
    }
  }

  let intervalCount = 0
  let faultCount = 0
  let fastCount = 0
  let normalCount = 0
  let sumMs = 0
  let minMs: number | null = null
  let maxMs: number | null = null
  let lastMs: number | null = null

  for (const raw of intervals) {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
      continue
    }
    const value = roundTo(raw, 1)
    intervalCount += 1
    sumMs += value
    if (minMs === null || value < minMs) minMs = value
    if (maxMs === null || value > maxMs) maxMs = value
    lastMs = value

    const status = classifyInterval(value, safeThreshold)
    if (status === 'fault') faultCount += 1
    else if (status === 'fast') fastCount += 1
    else if (status === 'normal') normalCount += 1
  }

  if (intervalCount === 0) {
    return {
      intervalCount: 0,
      faultCount: 0,
      fastCount: 0,
      normalCount: 0,
      faultRate: 0,
      minIntervalMs: null,
      maxIntervalMs: null,
      avgIntervalMs: null,
      lastIntervalMs: null,
    }
  }

  return {
    intervalCount,
    faultCount,
    fastCount,
    normalCount,
    faultRate: roundTo((faultCount / intervalCount) * 100, 1),
    minIntervalMs: minMs,
    maxIntervalMs: maxMs,
    avgIntervalMs: roundTo(sumMs / intervalCount, 1),
    lastIntervalMs: lastMs,
  }
}

export function createDoubleClickState(options: DoubleClickInitOptions = {}): DoubleClickState {
  return {
    seq: 0,
    thresholdMs: sanitizeThresholdMs(options.thresholdMs),
    buttonFilter: normalizeButtonFilter(options.buttonFilter),
    maxRecent: sanitizeMaxRecent(options.maxRecent),
    totalClicks: 0,
    lastTimestampByButton: {},
    intervalHistory: [],
    allIntervalCount: 0,
    allIntervalSumMs: 0,
    allMinIntervalMs: null,
    allMaxIntervalMs: null,
    lastIntervalMs: null,
    historyTruncated: false,
    stats: computeIntervalStats([], options.thresholdMs),
    recentEvents: [],
    lastEvent: null,
  }
}

export function resetDoubleClickState(state: DoubleClickState): DoubleClickState {
  return createDoubleClickState({
    thresholdMs: state.thresholdMs,
    buttonFilter: state.buttonFilter,
    maxRecent: state.maxRecent,
  })
}

export function recordClick(
  state: DoubleClickState,
  input: RecordClickInput
): RecordClickResult {
  if (!isValidTimestamp(input.timestampMs)) {
    return { state, accepted: false, reason: 'invalid_timestamp' }
  }

  const button = input.button === undefined ? 'left' : normalizeMouseButton(input.button)
  if (state.buttonFilter !== 'all' && button !== state.buttonFilter) {
    return { state, accepted: false, reason: 'filtered_button' }
  }

  const timestampMs = input.timestampMs
  const previousTs = state.lastTimestampByButton[button]

  let intervalMs: number | null = null
  if (previousTs !== undefined) {
    if (timestampMs < previousTs) {
      return { state, accepted: false, reason: 'backwards_timestamp' }
    }
    intervalMs = computeIntervalMs(previousTs, timestampMs)
  }

  const nextSeq = state.seq + 1
  const status: IntervalStatus =
    intervalMs === null ? 'normal' : classifyInterval(intervalMs, state.thresholdMs)
  const isFault = intervalMs !== null && status === 'fault'

  const record: ClickIntervalRecord = {
    seq: nextSeq,
    button,
    timestampMs: roundTo(timestampMs, 2),
    intervalMs,
    isFault,
    status,
  }

  let intervalHistory = state.intervalHistory
  let historyTruncated = state.historyTruncated
  let allIntervalCount = state.allIntervalCount
  let allIntervalSumMs = state.allIntervalSumMs
  let allMinIntervalMs = state.allMinIntervalMs
  let allMaxIntervalMs = state.allMaxIntervalMs
  let lastIntervalMs = state.lastIntervalMs
  let stats = state.stats

  if (intervalMs !== null) {
    allIntervalCount += 1
    allIntervalSumMs += intervalMs
    allMinIntervalMs = allMinIntervalMs === null ? intervalMs : Math.min(allMinIntervalMs, intervalMs)
    allMaxIntervalMs = allMaxIntervalMs === null ? intervalMs : Math.max(allMaxIntervalMs, intervalMs)
    lastIntervalMs = intervalMs

    if (intervalHistory.length >= MAX_HISTORY_FOR_RECALC) {
      intervalHistory = [...intervalHistory.slice(-(MAX_HISTORY_FOR_RECALC - 1)), intervalMs]
      historyTruncated = true
    } else {
      intervalHistory = [...intervalHistory, intervalMs]
    }

    const faultCount = state.stats.faultCount + (isFault ? 1 : 0)
    const fastCount = state.stats.fastCount + (status === 'fast' ? 1 : 0)
    const normalCount = state.stats.normalCount + (status === 'normal' ? 1 : 0)

    stats = {
      intervalCount: allIntervalCount,
      faultCount,
      fastCount,
      normalCount,
      faultRate: allIntervalCount > 0 ? roundTo((faultCount / allIntervalCount) * 100, 1) : 0,
      minIntervalMs: allMinIntervalMs,
      maxIntervalMs: allMaxIntervalMs,
      avgIntervalMs: roundTo(allIntervalSumMs / allIntervalCount, 1),
      lastIntervalMs,
    }
  }

  const recentEvents = [record, ...state.recentEvents].slice(0, state.maxRecent)

  const nextState: DoubleClickState = {
    ...state,
    seq: nextSeq,
    totalClicks: state.totalClicks + 1,
    lastTimestampByButton: {
      ...state.lastTimestampByButton,
      [button]: timestampMs,
    },
    intervalHistory,
    allIntervalCount,
    allIntervalSumMs,
    allMinIntervalMs,
    allMaxIntervalMs,
    lastIntervalMs,
    historyTruncated,
    stats,
    recentEvents,
    lastEvent: record,
  }

  return { state: nextState, accepted: true, record }
}

export function updateThreshold(
  state: DoubleClickState,
  thresholdMs: unknown
): DoubleClickState {
  const nextThreshold = sanitizeThresholdMs(thresholdMs)
  if (nextThreshold === state.thresholdMs) return state

  const historyStats = computeIntervalStats(state.intervalHistory, nextThreshold)
  const mergedStats: DoubleClickStats = state.historyTruncated
    ? {
        ...historyStats,
        minIntervalMs: state.allMinIntervalMs,
        maxIntervalMs: state.allMaxIntervalMs,
        avgIntervalMs:
          state.allIntervalCount > 0
            ? roundTo(state.allIntervalSumMs / state.allIntervalCount, 1)
            : null,
        lastIntervalMs: state.lastIntervalMs,
      }
    : historyStats

  const recentEvents = state.recentEvents.map(event => {
    if (event.intervalMs === null) return event
    const status = classifyInterval(event.intervalMs, nextThreshold)
    return {
      ...event,
      status,
      isFault: status === 'fault',
    }
  })

  const lastEvent = recentEvents.length > 0 ? recentEvents[0] : null

  return {
    ...state,
    thresholdMs: nextThreshold,
    stats: mergedStats,
    recentEvents,
    lastEvent,
  }
}

export function updateButtonFilter(
  state: DoubleClickState,
  buttonFilter: unknown
): DoubleClickState {
  const nextFilter = normalizeButtonFilter(buttonFilter)
  if (nextFilter === state.buttonFilter) return state
  return createDoubleClickState({
    thresholdMs: state.thresholdMs,
    buttonFilter: nextFilter,
    maxRecent: state.maxRecent,
  })
}

export function formatIntervalMs(value: number | null | undefined, digits = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return '—'
  }
  const safeDigits = Math.max(0, Math.min(3, Math.trunc(digits)))
  return `${value.toFixed(safeDigits)} ms`
}

export function formatFaultRate(rate: number | null | undefined): string {
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0) {
    return '0.0%'
  }
  return `${rate.toFixed(1)}%`
}

export interface DoubleClickReportLabels {
  title: string
  buttonFilterLabel: string
  buttonFilterText: string
  thresholdLabel: string
  totalClicksLabel: string
  intervalCountLabel: string
  suspectedFaultsLabel: string
  minIntervalLabel: string
  avgIntervalLabel: string
  maxIntervalLabel: string
  lastIntervalLabel: string
  disclaimer: string
}

export function formatDoubleClickReport(
  state: DoubleClickState,
  labels: DoubleClickReportLabels
): string {
  const lines = [
    labels.title,
    `${labels.buttonFilterLabel}: ${labels.buttonFilterText}`,
    `${labels.thresholdLabel}: < ${state.thresholdMs} ms`,
    `${labels.totalClicksLabel}: ${state.totalClicks}`,
    `${labels.intervalCountLabel}: ${state.stats.intervalCount}`,
    `${labels.suspectedFaultsLabel}: ${state.stats.faultCount} (${formatFaultRate(state.stats.faultRate)})`,
    `${labels.minIntervalLabel}: ${formatIntervalMs(state.stats.minIntervalMs)}`,
    `${labels.avgIntervalLabel}: ${formatIntervalMs(state.stats.avgIntervalMs)}`,
    `${labels.maxIntervalLabel}: ${formatIntervalMs(state.stats.maxIntervalMs)}`,
    `${labels.lastIntervalLabel}: ${formatIntervalMs(state.stats.lastIntervalMs)}`,
    '',
    labels.disclaimer,
  ]
  return lines.join('\n')
}
