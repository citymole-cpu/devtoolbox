export type MouseButtonKey =
  | 'left'
  | 'middle'
  | 'right'
  | 'back'
  | 'forward'
  | 'unknown'

export const MOUSE_BUTTON_KEYS: readonly MouseButtonKey[] = [
  'left',
  'middle',
  'right',
  'back',
  'forward',
  'unknown',
] as const

export const KNOWN_MOUSE_BUTTON_KEYS: readonly Exclude<MouseButtonKey, 'unknown'>[] = [
  'left',
  'middle',
  'right',
  'back',
  'forward',
] as const

export type MouseEventKind = 'mousedown' | 'mouseup' | 'wheel'
export type WheelPrimaryDirection = 'up' | 'down' | 'left' | 'right' | 'none'
export type WheelDeltaModeName = 'pixel' | 'line' | 'page' | 'unknown'

export const DOUBLE_CLICK_WINDOW_OPTIONS = [200, 300, 400, 500] as const
export const DEFAULT_DOUBLE_CLICK_WINDOW_MS = 300
export const MIN_DOUBLE_CLICK_WINDOW_MS = 50
export const MAX_DOUBLE_CLICK_WINDOW_MS = 1000
export const BOUNCE_THRESHOLD_MS = 80
export const MAX_EVENT_LOG_LENGTH = 12

export interface MouseButtonStats {
  down: number
  up: number
  doubleClick: number
  bounce: number
  lastIntervalMs: number | null
  minIntervalMs: number | null
  lastDownAtMs: number | null
}

export interface WheelStats {
  events: number
  up: number
  down: number
  left: number
  right: number
  totalDeltaY: number
  totalDeltaX: number
  absTotalDeltaY: number
  absTotalDeltaX: number
  lastDirection: WheelPrimaryDirection
  lastVertical: 'up' | 'down' | 'none'
  lastHorizontal: 'left' | 'right' | 'none'
  lastDeltaX: number
  lastDeltaY: number
  lastDeltaMode: WheelDeltaModeName
}

export interface NormalizedMouseEvent {
  seq: number
  type: MouseEventKind
  button: MouseButtonKey
  rawButton: number | null
  buttonsMask: number
  pressedFromMask: MouseButtonKey[]
  x: number
  y: number
  deltaX: number
  deltaY: number
  deltaMode: WheelDeltaModeName
  wheelDirection: WheelPrimaryDirection
  wheelVertical: 'up' | 'down' | 'none'
  wheelHorizontal: 'left' | 'right' | 'none'
  isDoubleClick: boolean
  isBounce: boolean
  intervalMs: number | null
  timestampMs: number
}

export interface MouseTestState {
  seq: number
  doubleClickWindowMs: number
  pressed: Record<MouseButtonKey, boolean>
  activeMask: number
  buttons: Record<MouseButtonKey, MouseButtonStats>
  wheel: WheelStats
  totalDown: number
  totalUp: number
  totalDoubleClicks: number
  totalBounces: number
  lastEvent: NormalizedMouseEvent | null
  recentEvents: NormalizedMouseEvent[]
}

export interface MouseButtonEventInput {
  button: unknown
  buttons?: unknown
  x?: unknown
  y?: unknown
  timestampMs: unknown
}

export interface MouseWheelEventInput {
  deltaX?: unknown
  deltaY?: unknown
  deltaZ?: unknown
  deltaMode?: unknown
  buttons?: unknown
  x?: unknown
  y?: unknown
  timestampMs: unknown
}

export interface DoubleClickEvaluation {
  isDoubleClick: boolean
  isBounce: boolean
  intervalMs: number | null
}

export interface MouseTestSummaryLabels {
  title: string
  totalDownLabel: string
  totalUpLabel: string
  doubleClicksLabel: string
  bounceLabel: string
  windowLabel: string
  buttonNames: Record<MouseButtonKey, string>
  wheelLabel: string
  wheelUpLabel: string
  wheelDownLabel: string
  wheelLeftLabel: string
  wheelRightLabel: string
  disclaimer: string
}

const BUTTON_CODE_MAP: Readonly<Record<number, MouseButtonKey>> = {
  0: 'left',
  1: 'middle',
  2: 'right',
  3: 'back',
  4: 'forward',
}

// MouseEvent.buttons bitmask per W3C UI Events spec:
// 1 = primary (left), 2 = secondary (right), 4 = auxiliary (middle), 8 = back, 16 = forward
const BUTTONS_MASK_ENTRIES: ReadonlyArray<readonly [number, Exclude<MouseButtonKey, 'unknown'>]> = [
  [1, 'left'],
  [4, 'middle'],
  [2, 'right'],
  [8, 'back'],
  [16, 'forward'],
]

const KNOWN_MASK_BITS = 1 | 2 | 4 | 8 | 16

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function toSafeTimestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function sanitizeDoubleClickWindow(windowMs: unknown): number {
  if (typeof windowMs !== 'number' || !Number.isFinite(windowMs)) {
    return DEFAULT_DOUBLE_CLICK_WINDOW_MS
  }
  const rounded = Math.round(windowMs)
  if (rounded < MIN_DOUBLE_CLICK_WINDOW_MS) return MIN_DOUBLE_CLICK_WINDOW_MS
  if (rounded > MAX_DOUBLE_CLICK_WINDOW_MS) return MAX_DOUBLE_CLICK_WINDOW_MS
  return rounded
}

export function normalizeMouseButton(rawButton: unknown): MouseButtonKey {
  if (typeof rawButton !== 'number' || !Number.isInteger(rawButton)) {
    return 'unknown'
  }
  return BUTTON_CODE_MAP[rawButton] ?? 'unknown'
}

export function sanitizeButtonsMask(rawMask: unknown): number {
  if (typeof rawMask !== 'number' || !Number.isFinite(rawMask) || rawMask < 0) {
    return 0
  }
  return Math.trunc(rawMask)
}

export function decodeButtonsMask(rawMask: unknown): MouseButtonKey[] {
  const mask = sanitizeButtonsMask(rawMask)
  const pressed: MouseButtonKey[] = []
  for (const [bit, key] of BUTTONS_MASK_ENTRIES) {
    if ((mask & bit) !== 0) {
      pressed.push(key)
    }
  }
  if ((mask & ~KNOWN_MASK_BITS) !== 0) {
    pressed.push('unknown')
  }
  return pressed
}

export function normalizeDeltaMode(rawMode: unknown): WheelDeltaModeName {
  if (rawMode === 0) return 'pixel'
  if (rawMode === 1) return 'line'
  if (rawMode === 2) return 'page'
  return 'unknown'
}

export function normalizeWheelDelta(input: {
  deltaX?: unknown
  deltaY?: unknown
  deltaMode?: unknown
}): {
  deltaX: number
  deltaY: number
  deltaMode: WheelDeltaModeName
  vertical: 'up' | 'down' | 'none'
  horizontal: 'left' | 'right' | 'none'
  primaryDirection: WheelPrimaryDirection
} {
  const deltaX = roundTo(toFiniteNumber(input.deltaX, 0), 2)
  const deltaY = roundTo(toFiniteNumber(input.deltaY, 0), 2)
  const deltaMode = normalizeDeltaMode(input.deltaMode)

  const vertical: 'up' | 'down' | 'none' = deltaY < 0 ? 'up' : deltaY > 0 ? 'down' : 'none'
  const horizontal: 'left' | 'right' | 'none' = deltaX < 0 ? 'left' : deltaX > 0 ? 'right' : 'none'

  let primaryDirection: WheelPrimaryDirection = 'none'
  if (Math.abs(deltaY) > 0 && Math.abs(deltaY) >= Math.abs(deltaX)) {
    primaryDirection = vertical
  } else if (Math.abs(deltaX) > 0) {
    primaryDirection = horizontal
  }

  return {
    deltaX,
    deltaY,
    deltaMode,
    vertical,
    horizontal,
    primaryDirection,
  }
}

export function evaluateDoubleClick(
  previousDownAtMs: number | null | undefined,
  currentDownAtMs: unknown,
  windowMs: unknown = DEFAULT_DOUBLE_CLICK_WINDOW_MS
): DoubleClickEvaluation {
  const safeWindow = sanitizeDoubleClickWindow(windowMs)
  if (
    typeof previousDownAtMs !== 'number' ||
    !Number.isFinite(previousDownAtMs) ||
    previousDownAtMs < 0
  ) {
    return { isDoubleClick: false, isBounce: false, intervalMs: null }
  }
  if (
    typeof currentDownAtMs !== 'number' ||
    !Number.isFinite(currentDownAtMs) ||
    currentDownAtMs < 0
  ) {
    return { isDoubleClick: false, isBounce: false, intervalMs: null }
  }

  const intervalMs = roundTo(currentDownAtMs - previousDownAtMs, 1)
  if (intervalMs < 0) {
    return { isDoubleClick: false, isBounce: false, intervalMs: null }
  }

  const isDoubleClick = intervalMs <= safeWindow
  const isBounce = isDoubleClick && intervalMs < BOUNCE_THRESHOLD_MS

  return {
    isDoubleClick,
    isBounce,
    intervalMs,
  }
}

function createEmptyButtonStats(): MouseButtonStats {
  return {
    down: 0,
    up: 0,
    doubleClick: 0,
    bounce: 0,
    lastIntervalMs: null,
    minIntervalMs: null,
    lastDownAtMs: null,
  }
}

export function createInitialMouseTestState(
  doubleClickWindowMs: unknown = DEFAULT_DOUBLE_CLICK_WINDOW_MS
): MouseTestState {
  return {
    seq: 0,
    doubleClickWindowMs: sanitizeDoubleClickWindow(doubleClickWindowMs),
    pressed: {
      left: false,
      middle: false,
      right: false,
      back: false,
      forward: false,
      unknown: false,
    },
    activeMask: 0,
    buttons: {
      left: createEmptyButtonStats(),
      middle: createEmptyButtonStats(),
      right: createEmptyButtonStats(),
      back: createEmptyButtonStats(),
      forward: createEmptyButtonStats(),
      unknown: createEmptyButtonStats(),
    },
    wheel: {
      events: 0,
      up: 0,
      down: 0,
      left: 0,
      right: 0,
      totalDeltaY: 0,
      totalDeltaX: 0,
      absTotalDeltaY: 0,
      absTotalDeltaX: 0,
      lastDirection: 'none',
      lastVertical: 'none',
      lastHorizontal: 'none',
      lastDeltaX: 0,
      lastDeltaY: 0,
      lastDeltaMode: 'unknown',
    },
    totalDown: 0,
    totalUp: 0,
    totalDoubleClicks: 0,
    totalBounces: 0,
    lastEvent: null,
    recentEvents: [],
  }
}

export function resetMouseTestState(
  doubleClickWindowMs: unknown = DEFAULT_DOUBLE_CLICK_WINDOW_MS
): MouseTestState {
  return createInitialMouseTestState(doubleClickWindowMs)
}

export function setDoubleClickWindow(
  state: MouseTestState,
  windowMs: unknown
): MouseTestState {
  const nextWindow = sanitizeDoubleClickWindow(windowMs)
  if (nextWindow === state.doubleClickWindowMs) return state
  return {
    ...state,
    doubleClickWindowMs: nextWindow,
  }
}

function appendEventLog(
  recentEvents: NormalizedMouseEvent[],
  event: NormalizedMouseEvent
): NormalizedMouseEvent[] {
  return [event, ...recentEvents].slice(0, MAX_EVENT_LOG_LENGTH)
}

export function recordMouseDown(
  state: MouseTestState,
  input: MouseButtonEventInput
): MouseTestState {
  const button = normalizeMouseButton(input.button)
  const rawButton =
    typeof input.button === 'number' && Number.isFinite(input.button)
      ? input.button
      : null
  const buttonsMask = sanitizeButtonsMask(input.buttons)
  const pressedFromMask = decodeButtonsMask(buttonsMask)
  const timestampMs = toSafeTimestamp(input.timestampMs)
  const x = Math.round(toFiniteNumber(input.x, 0))
  const y = Math.round(toFiniteNumber(input.y, 0))

  const prevBtn = state.buttons[button]
  const evalResult = evaluateDoubleClick(
    prevBtn.lastDownAtMs,
    timestampMs,
    state.doubleClickWindowMs
  )

  const nextMinInterval =
    evalResult.intervalMs === null
      ? prevBtn.minIntervalMs
      : prevBtn.minIntervalMs === null
        ? evalResult.intervalMs
        : Math.min(prevBtn.minIntervalMs, evalResult.intervalMs)

  // Pair semantics: after a confirmed double-click, clear lastDownAtMs so
  // a triple click counts as 1 double-click instead of 2 overlapping ones.
  const nextLastDownAtMs = evalResult.isDoubleClick ? null : timestampMs

  const nextBtn: MouseButtonStats = {
    down: prevBtn.down + 1,
    up: prevBtn.up,
    doubleClick: prevBtn.doubleClick + (evalResult.isDoubleClick ? 1 : 0),
    bounce: prevBtn.bounce + (evalResult.isBounce ? 1 : 0),
    lastIntervalMs: evalResult.intervalMs ?? prevBtn.lastIntervalMs,
    minIntervalMs: nextMinInterval,
    lastDownAtMs: nextLastDownAtMs,
  }

  const nextSeq = state.seq + 1
  const normalizedEvent: NormalizedMouseEvent = {
    seq: nextSeq,
    type: 'mousedown',
    button,
    rawButton,
    buttonsMask,
    pressedFromMask,
    x,
    y,
    deltaX: 0,
    deltaY: 0,
    deltaMode: 'unknown',
    wheelDirection: 'none',
    wheelVertical: 'none',
    wheelHorizontal: 'none',
    isDoubleClick: evalResult.isDoubleClick,
    isBounce: evalResult.isBounce,
    intervalMs: evalResult.intervalMs,
    timestampMs,
  }

  return {
    ...state,
    seq: nextSeq,
    pressed: {
      ...state.pressed,
      [button]: true,
    },
    activeMask: buttonsMask,
    buttons: {
      ...state.buttons,
      [button]: nextBtn,
    },
    totalDown: state.totalDown + 1,
    totalDoubleClicks: state.totalDoubleClicks + (evalResult.isDoubleClick ? 1 : 0),
    totalBounces: state.totalBounces + (evalResult.isBounce ? 1 : 0),
    lastEvent: normalizedEvent,
    recentEvents: appendEventLog(state.recentEvents, normalizedEvent),
  }
}

export function recordMouseUp(
  state: MouseTestState,
  input: MouseButtonEventInput
): MouseTestState {
  const button = normalizeMouseButton(input.button)
  const rawButton =
    typeof input.button === 'number' && Number.isFinite(input.button)
      ? input.button
      : null
  const buttonsMask = sanitizeButtonsMask(input.buttons)
  const pressedFromMask = decodeButtonsMask(buttonsMask)
  const timestampMs = toSafeTimestamp(input.timestampMs)
  const x = Math.round(toFiniteNumber(input.x, 0))
  const y = Math.round(toFiniteNumber(input.y, 0))

  const prevBtn = state.buttons[button]
  const nextBtn: MouseButtonStats = {
    ...prevBtn,
    up: prevBtn.up + 1,
  }

  const nextSeq = state.seq + 1
  const normalizedEvent: NormalizedMouseEvent = {
    seq: nextSeq,
    type: 'mouseup',
    button,
    rawButton,
    buttonsMask,
    pressedFromMask,
    x,
    y,
    deltaX: 0,
    deltaY: 0,
    deltaMode: 'unknown',
    wheelDirection: 'none',
    wheelVertical: 'none',
    wheelHorizontal: 'none',
    isDoubleClick: false,
    isBounce: false,
    intervalMs: null,
    timestampMs,
  }

  return {
    ...state,
    seq: nextSeq,
    pressed: {
      ...state.pressed,
      [button]: false,
    },
    activeMask: buttonsMask,
    buttons: {
      ...state.buttons,
      [button]: nextBtn,
    },
    totalUp: state.totalUp + 1,
    lastEvent: normalizedEvent,
    recentEvents: appendEventLog(state.recentEvents, normalizedEvent),
  }
}

export function recordWheelEvent(
  state: MouseTestState,
  input: MouseWheelEventInput
): MouseTestState {
  const wheelNorm = normalizeWheelDelta({
    deltaX: input.deltaX,
    deltaY: input.deltaY,
    deltaMode: input.deltaMode,
  })
  const buttonsMask = sanitizeButtonsMask(input.buttons)
  const pressedFromMask = decodeButtonsMask(buttonsMask)
  const timestampMs = toSafeTimestamp(input.timestampMs)
  const x = Math.round(toFiniteNumber(input.x, 0))
  const y = Math.round(toFiniteNumber(input.y, 0))

  const prevWheel = state.wheel
  const nextWheel: WheelStats = {
    events: prevWheel.events + 1,
    up: prevWheel.up + (wheelNorm.vertical === 'up' ? 1 : 0),
    down: prevWheel.down + (wheelNorm.vertical === 'down' ? 1 : 0),
    left: prevWheel.left + (wheelNorm.horizontal === 'left' ? 1 : 0),
    right: prevWheel.right + (wheelNorm.horizontal === 'right' ? 1 : 0),
    totalDeltaY: roundTo(prevWheel.totalDeltaY + wheelNorm.deltaY, 2),
    totalDeltaX: roundTo(prevWheel.totalDeltaX + wheelNorm.deltaX, 2),
    absTotalDeltaY: roundTo(prevWheel.absTotalDeltaY + Math.abs(wheelNorm.deltaY), 2),
    absTotalDeltaX: roundTo(prevWheel.absTotalDeltaX + Math.abs(wheelNorm.deltaX), 2),
    lastDirection: wheelNorm.primaryDirection,
    lastVertical: wheelNorm.vertical,
    lastHorizontal: wheelNorm.horizontal,
    lastDeltaX: wheelNorm.deltaX,
    lastDeltaY: wheelNorm.deltaY,
    lastDeltaMode: wheelNorm.deltaMode,
  }

  const nextSeq = state.seq + 1
  const normalizedEvent: NormalizedMouseEvent = {
    seq: nextSeq,
    type: 'wheel',
    button: 'middle',
    rawButton: null,
    buttonsMask,
    pressedFromMask,
    x,
    y,
    deltaX: wheelNorm.deltaX,
    deltaY: wheelNorm.deltaY,
    deltaMode: wheelNorm.deltaMode,
    wheelDirection: wheelNorm.primaryDirection,
    wheelVertical: wheelNorm.vertical,
    wheelHorizontal: wheelNorm.horizontal,
    isDoubleClick: false,
    isBounce: false,
    intervalMs: null,
    timestampMs,
  }

  return {
    ...state,
    seq: nextSeq,
    wheel: nextWheel,
    lastEvent: normalizedEvent,
    recentEvents: appendEventLog(state.recentEvents, normalizedEvent),
  }
}

export function releaseAllButtons(state: MouseTestState): MouseTestState {
  const anyPressed = MOUSE_BUTTON_KEYS.some(key => state.pressed[key])
  if (!anyPressed && state.activeMask === 0) return state
  return {
    ...state,
    pressed: {
      left: false,
      middle: false,
      right: false,
      back: false,
      forward: false,
      unknown: false,
    },
    activeMask: 0,
  }
}

export function formatMouseTestSummary(
  state: MouseTestState,
  labels: MouseTestSummaryLabels
): string {
  const buttonLines = MOUSE_BUTTON_KEYS.filter(
    key => key !== 'unknown' || state.buttons.unknown.down > 0 || state.buttons.unknown.up > 0
  ).map(key => {
    const s = state.buttons[key]
    const minStr = s.minIntervalMs === null ? '-' : `${s.minIntervalMs}ms`
    return `- ${labels.buttonNames[key]}: down=${s.down}, up=${s.up}, dbl=${s.doubleClick}, bounce=${s.bounce}, minInterval=${minStr}`
  })

  return [
    labels.title,
    `${labels.totalDownLabel}: ${state.totalDown} | ${labels.totalUpLabel}: ${state.totalUp}`,
    `${labels.doubleClicksLabel}: ${state.totalDoubleClicks} | ${labels.bounceLabel}: ${state.totalBounces} (${labels.windowLabel}: ${state.doubleClickWindowMs}ms)`,
    ...buttonLines,
    `${labels.wheelLabel}: ${labels.wheelUpLabel}=${state.wheel.up}, ${labels.wheelDownLabel}=${state.wheel.down}, ${labels.wheelLeftLabel}=${state.wheel.left}, ${labels.wheelRightLabel}=${state.wheel.right}, totalDeltaY=${state.wheel.totalDeltaY}`,
    labels.disclaimer,
  ].join('\n')
}
