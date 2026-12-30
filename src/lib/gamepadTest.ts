/**
 * Pure frontend core module for Gamepad Test.
 * Zero external dependencies, zero network requests, zero persistence.
 */

export type StandardButtonKey =
  | 'face-bottom'
  | 'face-right'
  | 'face-left'
  | 'face-top'
  | 'left-bumper'
  | 'right-bumper'
  | 'left-trigger'
  | 'right-trigger'
  | 'select'
  | 'start'
  | 'left-stick-press'
  | 'right-stick-press'
  | 'dpad-up'
  | 'dpad-down'
  | 'dpad-left'
  | 'dpad-right'
  | 'home'

export type StandardButtonGroup = 'face' | 'shoulder' | 'trigger' | 'center' | 'stick' | 'dpad'

export interface StandardButtonInfo {
  index: number
  key: StandardButtonKey
  code: string
  group: StandardButtonGroup
}

export interface NormalizedButton {
  index: number
  pressed: boolean
  touched: boolean
  value: number
}

export interface DeadzoneResult {
  x: number
  y: number
  rawX: number
  rawY: number
  magnitude: number
  rawMagnitude: number
  inDeadzone: boolean
}

export interface PolarCoordinates {
  x: number
  y: number
  magnitude: number
  angleRad: number
  angleDeg: number
}

export interface NormalizedStick {
  x: number
  y: number
  rawX: number
  rawY: number
  magnitude: number
  rawMagnitude: number
  angleRad: number
  angleDeg: number
  inDeadzone: boolean
}

export interface NormalizedTrigger {
  index: number
  label: 'LT' | 'RT'
  value: number
  pressed: boolean
  percent: number
}

export interface NormalizedGamepadState {
  index: number
  id: string
  mapping: string
  connected: boolean
  timestamp: number
  buttons: NormalizedButton[]
  axes: number[]
  extraAxes: number[]
  leftStick: NormalizedStick
  rightStick: NormalizedStick
  leftTrigger: NormalizedTrigger
  rightTrigger: NormalizedTrigger
  pressedCount: number
  hasVibration: boolean
}

export interface NormalizeGamepadOptions {
  deadzone?: number
}

export const DEFAULT_DEADZONE = 0.08
export const MIN_DEADZONE = 0
export const MAX_DEADZONE = 0.5
export const DEADZONE_PRESETS: ReadonlyArray<number> = [0, 0.05, 0.08, 0.12, 0.2]

/**
 * Neutral W3C Gamepad API "standard" layout mapping (no third-party trademarks).
 * https://w3c.github.io/gamepad/#remapping
 */
export const STANDARD_BUTTON_MAP: ReadonlyArray<StandardButtonInfo> = [
  { index: 0, key: 'face-bottom', code: 'B0', group: 'face' },
  { index: 1, key: 'face-right', code: 'B1', group: 'face' },
  { index: 2, key: 'face-left', code: 'B2', group: 'face' },
  { index: 3, key: 'face-top', code: 'B3', group: 'face' },
  { index: 4, key: 'left-bumper', code: 'LB', group: 'shoulder' },
  { index: 5, key: 'right-bumper', code: 'RB', group: 'shoulder' },
  { index: 6, key: 'left-trigger', code: 'LT', group: 'trigger' },
  { index: 7, key: 'right-trigger', code: 'RT', group: 'trigger' },
  { index: 8, key: 'select', code: 'B8', group: 'center' },
  { index: 9, key: 'start', code: 'B9', group: 'center' },
  { index: 10, key: 'left-stick-press', code: 'L3', group: 'stick' },
  { index: 11, key: 'right-stick-press', code: 'R3', group: 'stick' },
  { index: 12, key: 'dpad-up', code: 'D↑', group: 'dpad' },
  { index: 13, key: 'dpad-down', code: 'D↓', group: 'dpad' },
  { index: 14, key: 'dpad-left', code: 'D←', group: 'dpad' },
  { index: 15, key: 'dpad-right', code: 'D→', group: 'dpad' },
  { index: 16, key: 'home', code: 'HOME', group: 'center' },
]

function noNegZero(value: number): number {
  return Object.is(value, -0) ? 0 : value
}

export function clampValue(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return noNegZero(Math.min(max, Math.max(min, fallback)))
  }
  return noNegZero(Math.min(max, Math.max(min, value)))
}

export function clampDeadzone(value: unknown, fallback = DEFAULT_DEADZONE): number {
  const safeFallback = clampValue(fallback, MIN_DEADZONE, MAX_DEADZONE, DEFAULT_DEADZONE)
  return clampValue(value, MIN_DEADZONE, MAX_DEADZONE, safeFallback)
}

export function normalizeButtonValue(value: unknown): number {
  return clampValue(value, 0, 1, 0)
}

export function normalizeAxisValue(value: unknown): number {
  return clampValue(value, -1, 1, 0)
}

export function getButtonInfo(index: number): StandardButtonInfo | null {
  if (!Number.isInteger(index) || index < 0 || index >= STANDARD_BUTTON_MAP.length) {
    return null
  }
  return STANDARD_BUTTON_MAP[index]
}

export function sanitizeGamepadId(id: unknown, maxLength = 120): string {
  if (typeof id !== 'string') return ''
  // Remove ASCII control characters (0x00-0x1F, 0x7F) and collapse excess whitespace.
  let cleaned = ''
  for (let i = 0; i < id.length; i += 1) {
    const code = id.charCodeAt(i)
    cleaned += code <= 0x1f || code === 0x7f ? ' ' : id[i]
  }
  const normalized = cleaned.replace(/\s+/g, ' ').trim()
  const safeMax = Number.isInteger(maxLength) && maxLength > 0 ? maxLength : 120
  return normalized.length > safeMax ? `${normalized.slice(0, safeMax - 1)}…` : normalized
}

export function normalizeButton(input: unknown, index: number): NormalizedButton {
  const safeIndex = Number.isInteger(index) && index >= 0 ? index : 0

  if (typeof input === 'boolean') {
    return {
      index: safeIndex,
      pressed: input,
      touched: input,
      value: input ? 1 : 0,
    }
  }

  if (typeof input === 'number') {
    const value = normalizeButtonValue(input)
    return {
      index: safeIndex,
      pressed: value >= 0.5,
      touched: value > 0,
      value,
    }
  }

  if (input && typeof input === 'object') {
    const record = input as { pressed?: unknown; touched?: unknown; value?: unknown }
    const pressed = record.pressed === true
    const hasNumericValue = typeof record.value === 'number' && Number.isFinite(record.value)
    const value = hasNumericValue ? normalizeButtonValue(record.value) : pressed ? 1 : 0
    const touched = typeof record.touched === 'boolean' ? record.touched : pressed || value > 0
    return {
      index: safeIndex,
      pressed,
      touched,
      value,
    }
  }

  return {
    index: safeIndex,
    pressed: false,
    touched: false,
    value: 0,
  }
}

/**
 * Applies a smooth radial deadzone to raw stick axes clamped to [-1, 1].
 * Inside deadzone -> (0, 0). Outside deadzone -> rescaled radially from [deadzone, 1] to [0, 1].
 */
export function applyRadialDeadzone(
  rawX: unknown,
  rawY: unknown,
  deadzone: unknown = DEFAULT_DEADZONE
): DeadzoneResult {
  const cx = normalizeAxisValue(rawX)
  const cy = normalizeAxisValue(rawY)
  const dz = clampDeadzone(deadzone)
  const unclampedMag = Math.hypot(cx, cy)
  const rawMagnitude = Math.min(1, unclampedMag)

  if (unclampedMag === 0 || rawMagnitude <= dz) {
    return {
      x: 0,
      y: 0,
      rawX: cx,
      rawY: cy,
      magnitude: 0,
      rawMagnitude,
      inDeadzone: true,
    }
  }

  const denom = 1 - dz
  const scaledMagnitude = denom > 0 ? Math.min(1, (rawMagnitude - dz) / denom) : 1
  const unitX = cx / unclampedMag
  const unitY = cy / unclampedMag

  return {
    x: noNegZero(clampValue(unitX * scaledMagnitude, -1, 1, 0)),
    y: noNegZero(clampValue(unitY * scaledMagnitude, -1, 1, 0)),
    rawX: cx,
    rawY: cy,
    magnitude: noNegZero(scaledMagnitude),
    rawMagnitude: noNegZero(rawMagnitude),
    inDeadzone: false,
  }
}

/**
 * Converts Gamepad API stick coordinates (x right +, y down +) to polar coordinates.
 * Angle convention: 0° = right (1, 0), 90° = down (0, 1), 180° = left (-1, 0), 270° = up (0, -1).
 */
export function cartesianToPolar(x: unknown, y: unknown): PolarCoordinates {
  const nx = normalizeAxisValue(x)
  const ny = normalizeAxisValue(y)
  const magnitude = Math.min(1, Math.hypot(nx, ny))

  if (magnitude === 0) {
    return {
      x: 0,
      y: 0,
      magnitude: 0,
      angleRad: 0,
      angleDeg: 0,
    }
  }

  const angleRad = noNegZero(Math.atan2(ny, nx))
  const rawDeg = (angleRad * 180) / Math.PI
  const wrappedDeg = ((rawDeg % 360) + 360) % 360
  const angleDeg = wrappedDeg >= 360 ? 0 : noNegZero(wrappedDeg)

  return {
    x: nx,
    y: ny,
    magnitude: noNegZero(magnitude),
    angleRad,
    angleDeg,
  }
}

export function normalizeStick(
  rawX: unknown,
  rawY: unknown,
  deadzone: unknown = DEFAULT_DEADZONE
): NormalizedStick {
  const dz = applyRadialDeadzone(rawX, rawY, deadzone)
  const polar = cartesianToPolar(dz.x, dz.y)
  return {
    x: dz.x,
    y: dz.y,
    rawX: dz.rawX,
    rawY: dz.rawY,
    magnitude: dz.magnitude,
    rawMagnitude: dz.rawMagnitude,
    angleRad: polar.angleRad,
    angleDeg: polar.angleDeg,
    inDeadzone: dz.inDeadzone,
  }
}

export function normalizeTrigger(
  buttonInput: unknown,
  index: number,
  label: 'LT' | 'RT',
  axisFallback?: unknown
): NormalizedTrigger {
  let value = 0
  let pressed = false

  if (buttonInput !== null && buttonInput !== undefined) {
    const normalized = normalizeButton(buttonInput, index)
    value = normalized.value
    pressed = normalized.pressed || value > 0.02
  } else if (typeof axisFallback === 'number' && Number.isFinite(axisFallback)) {
    value = normalizeButtonValue((normalizeAxisValue(axisFallback) + 1) / 2)
    pressed = value > 0.02
  }

  return {
    index,
    label,
    value: noNegZero(value),
    pressed,
    percent: Math.round(value * 100),
  }
}

export function detectVibrationSupport(gamepad: unknown): boolean {
  if (!gamepad || typeof gamepad !== 'object') return false
  const record = gamepad as {
    vibrationActuator?: { playEffect?: unknown } | null
    hapticActuators?: ArrayLike<{ pulse?: unknown }> | null
  }
  if (record.vibrationActuator && typeof record.vibrationActuator.playEffect === 'function') {
    return true
  }
  if (
    record.hapticActuators &&
    typeof record.hapticActuators.length === 'number' &&
    record.hapticActuators.length > 0 &&
    typeof record.hapticActuators[0]?.pulse === 'function'
  ) {
    return true
  }
  return false
}

export function normalizeGamepad(
  gamepad: unknown,
  options: NormalizeGamepadOptions = {}
): NormalizedGamepadState | null {
  if (!gamepad || typeof gamepad !== 'object') return null

  const record = gamepad as {
    index?: unknown
    id?: unknown
    mapping?: unknown
    connected?: unknown
    timestamp?: unknown
    buttons?: ArrayLike<unknown> | null
    axes?: ArrayLike<unknown> | null
  }

  if (record.connected === false) return null

  const deadzone = clampDeadzone(options.deadzone, DEFAULT_DEADZONE)
  const index =
    typeof record.index === 'number' && Number.isInteger(record.index) && record.index >= 0
      ? record.index
      : 0
  const id = sanitizeGamepadId(record.id)
  const mapping =
    typeof record.mapping === 'string' && record.mapping.trim().length > 0
      ? sanitizeGamepadId(record.mapping, 32)
      : 'unknown'
  const timestamp =
    typeof record.timestamp === 'number' && Number.isFinite(record.timestamp) && record.timestamp >= 0
      ? record.timestamp
      : 0

  const rawButtons = record.buttons
  const buttonLength =
    rawButtons && typeof rawButtons.length === 'number' && Number.isFinite(rawButtons.length)
      ? Math.max(0, Math.min(64, Math.floor(rawButtons.length)))
      : 0
  const buttons: NormalizedButton[] = []
  for (let i = 0; i < buttonLength; i += 1) {
    buttons.push(normalizeButton(rawButtons ? rawButtons[i] : undefined, i))
  }

  const rawAxes = record.axes
  const axisLength =
    rawAxes && typeof rawAxes.length === 'number' && Number.isFinite(rawAxes.length)
      ? Math.max(0, Math.min(32, Math.floor(rawAxes.length)))
      : 0
  const axes: number[] = []
  for (let i = 0; i < axisLength; i += 1) {
    axes.push(normalizeAxisValue(rawAxes ? rawAxes[i] : undefined))
  }

  const leftStick = normalizeStick(axes[0], axes[1], deadzone)
  const rightStick = normalizeStick(axes[2], axes[3], deadzone)
  const leftTrigger = normalizeTrigger(
    rawButtons && buttonLength > 6 ? rawButtons[6] : undefined,
    6,
    'LT'
  )
  const rightTrigger = normalizeTrigger(
    rawButtons && buttonLength > 7 ? rawButtons[7] : undefined,
    7,
    'RT'
  )

  const extraAxes = axes.slice(4)
  const pressedCount = buttons.reduce((count, btn) => count + (btn.pressed ? 1 : 0), 0)

  return {
    index,
    id,
    mapping,
    connected: true,
    timestamp,
    buttons,
    axes,
    extraAxes,
    leftStick,
    rightStick,
    leftTrigger,
    rightTrigger,
    pressedCount,
    hasVibration: detectVibrationSupport(gamepad),
  }
}

export function isGamepadApiSupported(nav?: { getGamepads?: unknown } | null): boolean {
  const target =
    nav !== undefined ? nav : typeof navigator !== 'undefined' ? (navigator as { getGamepads?: unknown }) : null
  return Boolean(target && typeof target.getGamepads === 'function')
}

export function getConnectedGamepads(
  nav?: { getGamepads?: () => ArrayLike<unknown> | null } | null,
  options: NormalizeGamepadOptions = {}
): NormalizedGamepadState[] {
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as { getGamepads?: () => ArrayLike<unknown> | null })
        : null

  if (!target || typeof target.getGamepads !== 'function') {
    return []
  }

  let rawList: ArrayLike<unknown> | null = null
  try {
    rawList = target.getGamepads()
  } catch {
    return []
  }

  if (!rawList || typeof rawList.length !== 'number') {
    return []
  }

  const results: NormalizedGamepadState[] = []
  const maxSlots = Math.min(16, Math.max(0, Math.floor(rawList.length)))
  for (let i = 0; i < maxSlots; i += 1) {
    const normalized = normalizeGamepad(rawList[i], options)
    if (normalized) {
      results.push(normalized)
    }
  }
  return results
}

export function formatAxisValue(value: unknown, digits = 3): string {
  const safeDigits = Number.isInteger(digits) && digits >= 0 && digits <= 6 ? digits : 3
  const num = normalizeAxisValue(value)
  const fixed = num.toFixed(safeDigits)
  return num > 0 ? `+${fixed}` : fixed
}

export function formatPercent(value: unknown): string {
  return `${Math.round(normalizeButtonValue(value) * 100)}%`
}

export function formatAngleDeg(deg: unknown): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return '0°'
  const wrapped = ((deg % 360) + 360) % 360
  return `${Math.round(wrapped) % 360}°`
}
