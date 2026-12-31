/**
 * Pure frontend scroll wheel event normalization, direction, notch estimation,
 * and suspected reverse-jump (encoder skip) detection helpers.
 *
 * Important: Wheel delta units vary widely across operating systems, browsers,
 * mice, and trackpads. Estimated notch counts and suspected reverse-jump flags
 * are strictly heuristic estimates derived from browser WheelEvent values.
 */

export const WHEEL_DELTA_MODE_PIXEL = 0
export const WHEEL_DELTA_MODE_LINE = 1
export const WHEEL_DELTA_MODE_PAGE = 2

export type WheelDeltaMode =
  | typeof WHEEL_DELTA_MODE_PIXEL
  | typeof WHEEL_DELTA_MODE_LINE
  | typeof WHEEL_DELTA_MODE_PAGE

export type WheelDeltaModeName = 'pixel' | 'line' | 'page'

export type WheelDirection = 'up' | 'down' | 'left' | 'right' | 'none'
export type VerticalDirection = 'up' | 'down' | 'none'
export type HorizontalDirection = 'left' | 'right' | 'none'

export type WheelRejectReason =
  | 'invalid_input'
  | 'invalid_mode'
  | 'zero_delta'
  | 'invalid_timestamp'
  | 'backwards_timestamp'

export const DEFAULT_LINE_HEIGHT_PX = 16
export const DEFAULT_PAGE_HEIGHT_PX = 800
export const DEFAULT_PIXELS_PER_NOTCH = 100
export const DEFAULT_LINES_PER_NOTCH = 3
export const DEFAULT_PAGES_PER_NOTCH = 1

export const DEFAULT_REVERSE_JUMP_WINDOW_MS = 150
export const MIN_REVERSE_JUMP_WINDOW_MS = 50
export const MAX_REVERSE_JUMP_WINDOW_MS = 500
export const REVERSE_JUMP_WINDOW_PRESETS = [80, 120, 150, 250, 400] as const

export const PIXELS_PER_NOTCH_PRESETS = [48, 100, 120] as const
export const DEFAULT_MAX_RECENT_EVENTS = 120
export const DEFAULT_MAX_STORED_EVENTS = 2000

export interface WheelNormalizationOptions {
  /** Pixels used to convert DOM_DELTA_LINE (1) to pixels. Default: 16 */
  lineHeightPx?: number
  /** Pixels used to convert DOM_DELTA_PAGE (2) to pixels. Default: 800 */
  pageHeightPx?: number
  /** Estimated pixels per mechanical wheel notch in pixel mode. Default: 100 */
  pixelsPerNotch?: number
  /** Estimated lines per mechanical wheel notch in line mode. Default: 3 */
  linesPerNotch?: number
  /** Estimated pages per mechanical wheel notch in page mode. Default: 1 */
  pagesPerNotch?: number
  /** Time window (ms) within which an opposite vertical scroll is flagged as a suspected reverse jump. Default: 150 */
  reverseJumpWindowMs?: number
  /** Maximum number of recent events stored for threshold recalculation and display. Default: 2000 */
  maxStoredEvents?: number
}

export interface NormalizedWheelOptions {
  lineHeightPx: number
  pageHeightPx: number
  pixelsPerNotch: number
  linesPerNotch: number
  pagesPerNotch: number
  reverseJumpWindowMs: number
  maxStoredEvents: number
}

export interface RawWheelEventInput {
  deltaX?: number
  deltaY: number
  deltaMode?: number
  timestampMs: number
}

export interface NormalizedWheelSample {
  seq: number
  timestampMs: number
  intervalMs: number | null
  verticalIntervalMs: number | null
  deltaMode: WheelDeltaMode
  deltaModeName: WheelDeltaModeName
  rawDeltaX: number
  rawDeltaY: number
  normalizedX: number
  normalizedY: number
  estimatedNotchesY: number
  direction: WheelDirection
  verticalDirection: VerticalDirection
  horizontalDirection: HorizontalDirection
  isSuspectedReverseJump: boolean
}

export interface WheelIgnoredBreakdown {
  invalid_input: number
  invalid_mode: number
  zero_delta: number
  invalid_timestamp: number
  backwards_timestamp: number
}

export interface ScrollWheelSessionState {
  started: boolean
  lastTimestampMs: number | null
  lastVerticalTimestampMs: number | null
  lastVerticalDirection: VerticalDirection
  lastDirection: WheelDirection
  lastDeltaMode: WheelDeltaMode | null
  lastDeltaModeName: WheelDeltaModeName | null
  lastRawDeltaX: number | null
  lastRawDeltaY: number | null
  lastNormalizedX: number | null
  lastNormalizedY: number | null
  lastIntervalMs: number | null
  lastEventWasReverseJump: boolean
  totalEvents: number
  verticalEvents: number
  upCount: number
  downCount: number
  leftCount: number
  rightCount: number
  totalPixelsY: number
  netPixelsY: number
  upPixels: number
  downPixels: number
  totalPixelsX: number
  netPixelsX: number
  leftPixels: number
  rightPixels: number
  maxAbsNormalizedY: number
  estimatedNotchesUp: number
  estimatedNotchesDown: number
  estimatedNotchesTotal: number
  estimatedNotchesNet: number
  suspectedReverseJumpCount: number
  reverseJumpWindowMs: number
  ignoredBreakdown: WheelIgnoredBreakdown
  /** Stored events (oldest first), capped at maxStoredEvents. */
  events: NormalizedWheelSample[]
  truncated: boolean
}

export interface RecordWheelEventResult {
  state: ScrollWheelSessionState
  accepted: boolean
  reason?: WheelRejectReason
  sample?: NormalizedWheelSample
}

export function isValidDeltaMode(mode: unknown): mode is WheelDeltaMode {
  return (
    mode === WHEEL_DELTA_MODE_PIXEL ||
    mode === WHEEL_DELTA_MODE_LINE ||
    mode === WHEEL_DELTA_MODE_PAGE
  )
}

export function getDeltaModeName(mode: WheelDeltaMode): WheelDeltaModeName {
  if (mode === WHEEL_DELTA_MODE_LINE) return 'line'
  if (mode === WHEEL_DELTA_MODE_PAGE) return 'page'
  return 'pixel'
}

export function clampReverseJumpWindow(ms: number): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    return DEFAULT_REVERSE_JUMP_WINDOW_MS
  }
  return Math.min(MAX_REVERSE_JUMP_WINDOW_MS, Math.max(MIN_REVERSE_JUMP_WINDOW_MS, Math.round(ms)))
}

function positiveOrDefault(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return fallback
  }
  return value
}

export function resolveWheelOptions(
  options: WheelNormalizationOptions = {},
): NormalizedWheelOptions {
  const maxStored =
    typeof options.maxStoredEvents === 'number' &&
    Number.isFinite(options.maxStoredEvents) &&
    options.maxStoredEvents >= 1
      ? Math.floor(options.maxStoredEvents)
      : DEFAULT_MAX_STORED_EVENTS

  return {
    lineHeightPx: positiveOrDefault(options.lineHeightPx, DEFAULT_LINE_HEIGHT_PX),
    pageHeightPx: positiveOrDefault(options.pageHeightPx, DEFAULT_PAGE_HEIGHT_PX),
    pixelsPerNotch: positiveOrDefault(options.pixelsPerNotch, DEFAULT_PIXELS_PER_NOTCH),
    linesPerNotch: positiveOrDefault(options.linesPerNotch, DEFAULT_LINES_PER_NOTCH),
    pagesPerNotch: positiveOrDefault(options.pagesPerNotch, DEFAULT_PAGES_PER_NOTCH),
    reverseJumpWindowMs: clampReverseJumpWindow(
      options.reverseJumpWindowMs ?? DEFAULT_REVERSE_JUMP_WINDOW_MS,
    ),
    maxStoredEvents: maxStored,
  }
}

export function normalizeDeltaToPixels(
  delta: number,
  deltaMode: WheelDeltaMode,
  options: WheelNormalizationOptions = {},
): number {
  if (typeof delta !== 'number' || !Number.isFinite(delta)) {
    return Number.NaN
  }
  const opts = resolveWheelOptions(options)
  if (deltaMode === WHEEL_DELTA_MODE_LINE) {
    return delta * opts.lineHeightPx
  }
  if (deltaMode === WHEEL_DELTA_MODE_PAGE) {
    return delta * opts.pageHeightPx
  }
  return delta
}

export function estimateNotchesFromDelta(
  deltaY: number,
  deltaMode: WheelDeltaMode,
  options: WheelNormalizationOptions = {},
): number {
  if (typeof deltaY !== 'number' || !Number.isFinite(deltaY) || deltaY === 0) {
    return 0
  }
  const opts = resolveWheelOptions(options)
  const absDelta = Math.abs(deltaY)
  if (deltaMode === WHEEL_DELTA_MODE_LINE) {
    return absDelta / opts.linesPerNotch
  }
  if (deltaMode === WHEEL_DELTA_MODE_PAGE) {
    return absDelta / opts.pagesPerNotch
  }
  return absDelta / opts.pixelsPerNotch
}

export function detectWheelDirections(
  deltaX: number,
  deltaY: number,
): {
  direction: WheelDirection
  verticalDirection: VerticalDirection
  horizontalDirection: HorizontalDirection
} {
  const verticalDirection: VerticalDirection =
    deltaY < 0 ? 'up' : deltaY > 0 ? 'down' : 'none'
  const horizontalDirection: HorizontalDirection =
    deltaX < 0 ? 'left' : deltaX > 0 ? 'right' : 'none'

  let direction: WheelDirection = 'none'
  if (verticalDirection !== 'none' && horizontalDirection === 'none') {
    direction = verticalDirection
  } else if (verticalDirection === 'none' && horizontalDirection !== 'none') {
    direction = horizontalDirection
  } else if (verticalDirection !== 'none' && horizontalDirection !== 'none') {
    direction = Math.abs(deltaY) >= Math.abs(deltaX) ? verticalDirection : horizontalDirection
  }

  return { direction, verticalDirection, horizontalDirection }
}

export function isReverseJump(
  prevDirection: VerticalDirection,
  nextDirection: VerticalDirection,
  verticalIntervalMs: number | null,
  windowMs: number = DEFAULT_REVERSE_JUMP_WINDOW_MS,
): boolean {
  if (prevDirection === 'none' || nextDirection === 'none') return false
  if (prevDirection === nextDirection) return false
  if (verticalIntervalMs === null || !Number.isFinite(verticalIntervalMs)) return false
  if (verticalIntervalMs < 0) return false
  const clamped = clampReverseJumpWindow(windowMs)
  return verticalIntervalMs <= clamped
}

export function createScrollWheelSessionState(
  reverseJumpWindowMs: number = DEFAULT_REVERSE_JUMP_WINDOW_MS,
): ScrollWheelSessionState {
  return {
    started: false,
    lastTimestampMs: null,
    lastVerticalTimestampMs: null,
    lastVerticalDirection: 'none',
    lastDirection: 'none',
    lastDeltaMode: null,
    lastDeltaModeName: null,
    lastRawDeltaX: null,
    lastRawDeltaY: null,
    lastNormalizedX: null,
    lastNormalizedY: null,
    lastIntervalMs: null,
    lastEventWasReverseJump: false,
    totalEvents: 0,
    verticalEvents: 0,
    upCount: 0,
    downCount: 0,
    leftCount: 0,
    rightCount: 0,
    totalPixelsY: 0,
    netPixelsY: 0,
    upPixels: 0,
    downPixels: 0,
    totalPixelsX: 0,
    netPixelsX: 0,
    leftPixels: 0,
    rightPixels: 0,
    maxAbsNormalizedY: 0,
    estimatedNotchesUp: 0,
    estimatedNotchesDown: 0,
    estimatedNotchesTotal: 0,
    estimatedNotchesNet: 0,
    suspectedReverseJumpCount: 0,
    reverseJumpWindowMs: clampReverseJumpWindow(reverseJumpWindowMs),
    ignoredBreakdown: {
      invalid_input: 0,
      invalid_mode: 0,
      zero_delta: 0,
      invalid_timestamp: 0,
      backwards_timestamp: 0,
    },
    events: [],
    truncated: false,
  }
}

export function getTotalIgnoredWheelEvents(state: ScrollWheelSessionState): number {
  const b = state.ignoredBreakdown
  return (
    b.invalid_input +
    b.invalid_mode +
    b.zero_delta +
    b.invalid_timestamp +
    b.backwards_timestamp
  )
}

function rejectWheelEvent(
  state: ScrollWheelSessionState,
  reason: WheelRejectReason,
): RecordWheelEventResult {
  return {
    accepted: false,
    reason,
    state: {
      ...state,
      ignoredBreakdown: {
        ...state.ignoredBreakdown,
        [reason]: state.ignoredBreakdown[reason] + 1,
      },
    },
  }
}

export function recordWheelEvent(
  state: ScrollWheelSessionState,
  input: RawWheelEventInput,
  options: WheelNormalizationOptions = {},
): RecordWheelEventResult {
  if (!input || typeof input !== 'object') {
    return rejectWheelEvent(state, 'invalid_input')
  }

  const rawDeltaY = input.deltaY
  const rawDeltaX = input.deltaX === undefined ? 0 : input.deltaX
  const mode = input.deltaMode === undefined ? WHEEL_DELTA_MODE_PIXEL : input.deltaMode
  const timestampMs = input.timestampMs

  if (
    typeof rawDeltaY !== 'number' ||
    !Number.isFinite(rawDeltaY) ||
    typeof rawDeltaX !== 'number' ||
    !Number.isFinite(rawDeltaX)
  ) {
    return rejectWheelEvent(state, 'invalid_input')
  }

  if (!isValidDeltaMode(mode)) {
    return rejectWheelEvent(state, 'invalid_mode')
  }

  if (typeof timestampMs !== 'number' || !Number.isFinite(timestampMs) || timestampMs < 0) {
    return rejectWheelEvent(state, 'invalid_timestamp')
  }

  if (state.lastTimestampMs !== null && timestampMs < state.lastTimestampMs) {
    return rejectWheelEvent(state, 'backwards_timestamp')
  }

  if (rawDeltaX === 0 && rawDeltaY === 0) {
    return rejectWheelEvent(state, 'zero_delta')
  }

  const opts = resolveWheelOptions({
    ...options,
    reverseJumpWindowMs: options.reverseJumpWindowMs ?? state.reverseJumpWindowMs,
  })

  const normalizedX = normalizeDeltaToPixels(rawDeltaX, mode, opts)
  const normalizedY = normalizeDeltaToPixels(rawDeltaY, mode, opts)
  const estimatedNotchesY = estimateNotchesFromDelta(rawDeltaY, mode, opts)
  const { direction, verticalDirection, horizontalDirection } = detectWheelDirections(
    rawDeltaX,
    rawDeltaY,
  )

  const intervalMs = state.lastTimestampMs === null ? null : timestampMs - state.lastTimestampMs
  const verticalIntervalMs =
    verticalDirection === 'none' || state.lastVerticalTimestampMs === null
      ? null
      : timestampMs - state.lastVerticalTimestampMs

  const suspectedReverse = isReverseJump(
    state.lastVerticalDirection,
    verticalDirection,
    verticalIntervalMs,
    opts.reverseJumpWindowMs,
  )

  const seq = state.totalEvents + 1
  const sample: NormalizedWheelSample = {
    seq,
    timestampMs,
    intervalMs,
    verticalIntervalMs,
    deltaMode: mode,
    deltaModeName: getDeltaModeName(mode),
    rawDeltaX,
    rawDeltaY,
    normalizedX,
    normalizedY,
    estimatedNotchesY,
    direction,
    verticalDirection,
    horizontalDirection,
    isSuspectedReverseJump: suspectedReverse,
  }

  const nextEvents =
    state.events.length >= opts.maxStoredEvents
      ? [...state.events.slice(state.events.length - opts.maxStoredEvents + 1), sample]
      : [...state.events, sample]

  const isUp = verticalDirection === 'up'
  const isDown = verticalDirection === 'down'
  const isLeft = horizontalDirection === 'left'
  const isRight = horizontalDirection === 'right'

  const absNormY = Math.abs(normalizedY)
  const absNormX = Math.abs(normalizedX)

  const nextState: ScrollWheelSessionState = {
    ...state,
    started: true,
    lastTimestampMs: timestampMs,
    lastVerticalTimestampMs:
      verticalDirection !== 'none' ? timestampMs : state.lastVerticalTimestampMs,
    lastVerticalDirection:
      verticalDirection !== 'none' ? verticalDirection : state.lastVerticalDirection,
    lastDirection: direction,
    lastDeltaMode: mode,
    lastDeltaModeName: sample.deltaModeName,
    lastRawDeltaX: rawDeltaX,
    lastRawDeltaY: rawDeltaY,
    lastNormalizedX: normalizedX,
    lastNormalizedY: normalizedY,
    lastIntervalMs: intervalMs,
    lastEventWasReverseJump: suspectedReverse,
    totalEvents: seq,
    verticalEvents: state.verticalEvents + (verticalDirection !== 'none' ? 1 : 0),
    upCount: state.upCount + (isUp ? 1 : 0),
    downCount: state.downCount + (isDown ? 1 : 0),
    leftCount: state.leftCount + (isLeft ? 1 : 0),
    rightCount: state.rightCount + (isRight ? 1 : 0),
    totalPixelsY: state.totalPixelsY + absNormY,
    netPixelsY: state.netPixelsY + normalizedY,
    upPixels: state.upPixels + (isUp ? absNormY : 0),
    downPixels: state.downPixels + (isDown ? absNormY : 0),
    totalPixelsX: state.totalPixelsX + absNormX,
    netPixelsX: state.netPixelsX + normalizedX,
    leftPixels: state.leftPixels + (isLeft ? absNormX : 0),
    rightPixels: state.rightPixels + (isRight ? absNormX : 0),
    maxAbsNormalizedY: Math.max(state.maxAbsNormalizedY, absNormY),
    estimatedNotchesUp: state.estimatedNotchesUp + (isUp ? estimatedNotchesY : 0),
    estimatedNotchesDown: state.estimatedNotchesDown + (isDown ? estimatedNotchesY : 0),
    estimatedNotchesTotal: state.estimatedNotchesTotal + estimatedNotchesY,
    estimatedNotchesNet:
      state.estimatedNotchesNet + (isDown ? estimatedNotchesY : isUp ? -estimatedNotchesY : 0),
    suspectedReverseJumpCount: state.suspectedReverseJumpCount + (suspectedReverse ? 1 : 0),
    reverseJumpWindowMs: opts.reverseJumpWindowMs,
    events: nextEvents,
    truncated: state.truncated || state.events.length >= opts.maxStoredEvents,
  }

  return {
    accepted: true,
    state: nextState,
    sample,
  }
}

/**
 * Recompute suspected reverse-jump flags on stored events when the user adjusts
 * the detection time window.
 */
export function recomputeReverseJumps(
  state: ScrollWheelSessionState,
  reverseJumpWindowMs: number,
): ScrollWheelSessionState {
  const windowMs = clampReverseJumpWindow(reverseJumpWindowMs)
  let prevDir: VerticalDirection = 'none'
  let count = 0
  const nextEvents = state.events.map((ev) => {
    const flagged = isReverseJump(prevDir, ev.verticalDirection, ev.verticalIntervalMs, windowMs)
    if (flagged) count += 1
    if (ev.verticalDirection !== 'none') {
      prevDir = ev.verticalDirection
    }
    return ev.isSuspectedReverseJump === flagged ? ev : { ...ev, isSuspectedReverseJump: flagged }
  })

  return {
    ...state,
    reverseJumpWindowMs: windowMs,
    suspectedReverseJumpCount: count,
    lastEventWasReverseJump:
      nextEvents.length > 0 ? nextEvents[nextEvents.length - 1].isSuspectedReverseJump : false,
    events: nextEvents,
  }
}

/**
 * Recompute normalized pixel totals and estimated notch counts for stored events
 * when calibration options (lineHeightPx / pageHeightPx / pixelsPerNotch) change.
 */
export function recomputeWheelMetrics(
  state: ScrollWheelSessionState,
  options: WheelNormalizationOptions,
): ScrollWheelSessionState {
  const opts = resolveWheelOptions({
    ...options,
    reverseJumpWindowMs: options.reverseJumpWindowMs ?? state.reverseJumpWindowMs,
  })

  let totalPixelsY = 0
  let netPixelsY = 0
  let upPixels = 0
  let downPixels = 0
  let totalPixelsX = 0
  let netPixelsX = 0
  let leftPixels = 0
  let rightPixels = 0
  let maxAbsNormalizedY = 0
  let estimatedNotchesUp = 0
  let estimatedNotchesDown = 0
  let estimatedNotchesTotal = 0
  let estimatedNotchesNet = 0

  const nextEvents = state.events.map((ev) => {
    const normalizedX = normalizeDeltaToPixels(ev.rawDeltaX, ev.deltaMode, opts)
    const normalizedY = normalizeDeltaToPixels(ev.rawDeltaY, ev.deltaMode, opts)
    const estimatedNotchesY = estimateNotchesFromDelta(ev.rawDeltaY, ev.deltaMode, opts)
    const absY = Math.abs(normalizedY)
    const absX = Math.abs(normalizedX)

    totalPixelsY += absY
    netPixelsY += normalizedY
    if (ev.verticalDirection === 'up') {
      upPixels += absY
      estimatedNotchesUp += estimatedNotchesY
      estimatedNotchesNet -= estimatedNotchesY
    } else if (ev.verticalDirection === 'down') {
      downPixels += absY
      estimatedNotchesDown += estimatedNotchesY
      estimatedNotchesNet += estimatedNotchesY
    }
    estimatedNotchesTotal += estimatedNotchesY

    totalPixelsX += absX
    netPixelsX += normalizedX
    if (ev.horizontalDirection === 'left') leftPixels += absX
    if (ev.horizontalDirection === 'right') rightPixels += absX
    if (absY > maxAbsNormalizedY) maxAbsNormalizedY = absY

    return {
      ...ev,
      normalizedX,
      normalizedY,
      estimatedNotchesY,
    }
  })

  const last = nextEvents.length > 0 ? nextEvents[nextEvents.length - 1] : null

  return {
    ...state,
    events: nextEvents,
    totalPixelsY,
    netPixelsY,
    upPixels,
    downPixels,
    totalPixelsX,
    netPixelsX,
    leftPixels,
    rightPixels,
    maxAbsNormalizedY,
    estimatedNotchesUp,
    estimatedNotchesDown,
    estimatedNotchesTotal,
    estimatedNotchesNet,
    lastNormalizedX: last ? last.normalizedX : null,
    lastNormalizedY: last ? last.normalizedY : null,
  }
}

export function getReverseJumpRatePercent(state: ScrollWheelSessionState): number {
  if (state.verticalEvents < 2) return 0
  return (state.suspectedReverseJumpCount / (state.verticalEvents - 1)) * 100
}

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '—'
  const fixed = value.toFixed(decimals)
  return fixed === '-0.0' || fixed === '-0' ? (0).toFixed(decimals) : fixed
}

export function formatSignedPx(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.round(value)
  if (rounded > 0) return `+${rounded} px`
  if (rounded < 0) return `${rounded} px`
  return '0 px'
}

export function formatNotches(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return value.toFixed(value % 1 === 0 ? 0 : 1)
}

export interface ScrollReportLabels {
  title: string
  totalEvents: string
  verticalCounts: string
  horizontalCounts: string
  cumulativeY: string
  estimatedNotches: string
  reverseJumps: string
  reverseWindow: string
  pixelsPerNotch: string
  lastMode: string
  ignored: string
  estimateNote: string
}

export function formatScrollReport(
  state: ScrollWheelSessionState,
  pixelsPerNotch: number,
  labels: ScrollReportLabels,
): string {
  const rate = getReverseJumpRatePercent(state)
  const lines = [
    labels.title,
    `${labels.totalEvents}: ${state.totalEvents}`,
    `${labels.verticalCounts}: ↑ ${state.upCount} / ↓ ${state.downCount}`,
    `${labels.horizontalCounts}: ← ${state.leftCount} / → ${state.rightCount}`,
    `${labels.cumulativeY}: ${Math.round(state.totalPixelsY)} px (net ${formatSignedPx(state.netPixelsY)})`,
    `${labels.estimatedNotches}: ${formatNotches(state.estimatedNotchesTotal)} (↑ ${formatNotches(state.estimatedNotchesUp)} / ↓ ${formatNotches(state.estimatedNotchesDown)}, net ${formatNotches(state.estimatedNotchesNet)})`,
    `${labels.reverseJumps}: ${state.suspectedReverseJumpCount} (${formatNumber(rate, 1)}%)`,
    `${labels.reverseWindow}: ${state.reverseJumpWindowMs} ms`,
    `${labels.pixelsPerNotch}: ${pixelsPerNotch} px`,
    `${labels.lastMode}: ${state.lastDeltaModeName ?? '—'}`,
    `${labels.ignored}: ${getTotalIgnoredWheelEvents(state)}`,
    labels.estimateNote,
  ]
  return lines.join('\n')
}
