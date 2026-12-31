// Pure client-side core logic for the Keyboard Ghosting & Rollover (NKRO) Test tool.
// No DOM, network, or persistence dependencies — fully unit-testable in Node.

export interface KeyEventInput {
  code?: unknown
  key?: unknown
  repeat?: unknown
  timestampMs?: unknown
}

export type KeyEventAction =
  | 'pressed'
  | 'released'
  | 'ignored_repeat'
  | 'ignored_invalid'
  | 'ignored_untracked_up'

export type RolloverTier = 'none' | 'basic' | 'limited' | 'six_kro' | 'nkro'

export interface KeyboardEventLogEntry {
  seq: number
  action: 'down' | 'up' | 'blur'
  code: string
  displayName: string
  activeCount: number
  timestampMs: number
}

export interface RolloverTestCombo {
  id: string
  codes: string[]
  labels: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
}

export interface KeyboardGhostingState {
  /** Currently held unique normalized key codes (ordered by press sequence). */
  pressed: string[]
  /** All unique normalized key codes observed since the last reset. */
  tested: string[]
  /** Historical maximum number of simultaneously pressed keys. */
  peakCount: number
  /** Snapshot of the normalized key codes held when peakCount was achieved. */
  peakCombo: string[]
  /** Total non-repeat keydown events recorded. */
  totalKeyDowns: number
  /** Total keyup events that released a pressed key. */
  totalKeyUps: number
  /** Total keydown events ignored due to auto-repeat (event.repeat === true). */
  ignoredRepeats: number
  /** Total events rejected due to invalid/missing/unidentified key code. */
  ignoredInvalid: number
  /** Total keyup events ignored because the key was not currently tracked as pressed. */
  ignoredUntrackedUps: number
  /** IDs of recommended combos that have been held simultaneously at least once. */
  completedComboIds: string[]
  /** Monotonic sequence counter for log entries. */
  seq: number
  /** Bounded recent event log (newest first). */
  recentEvents: KeyboardEventLogEntry[]
}

export interface KeyTransitionResult {
  state: KeyboardGhostingState
  action: KeyEventAction
  normalizedCode: string | null
  displayName: string | null
  newPeak: boolean
}

export interface KeyboardLayoutKey {
  code: string
  label: string
  /** Relative width in standard 1u key units. */
  width?: number
  /** Spacer width after this key in 1u units (for gaps before Nav/Numpad clusters). */
  gapAfter?: number
  /** Marks a decorative empty spacer rather than a real key. */
  spacer?: boolean
}

export const MAX_KEY_CODE_LENGTH = 64
export const MAX_TESTED_KEYS = 256
export const MAX_RECENT_EVENTS = 40

/** Standard ANSI 104-key main block + nav/arrow cluster for visual rollover highlighting. */
export const ANSI_MAIN_ROWS: KeyboardLayoutKey[][] = [
  // Function row (16u total with gaps)
  [
    { code: 'Escape', label: 'Esc', width: 1, gapAfter: 0.5 },
    { code: 'F1', label: 'F1' },
    { code: 'F2', label: 'F2' },
    { code: 'F3', label: 'F3' },
    { code: 'F4', label: 'F4', gapAfter: 0.5 },
    { code: 'F5', label: 'F5' },
    { code: 'F6', label: 'F6' },
    { code: 'F7', label: 'F7' },
    { code: 'F8', label: 'F8', gapAfter: 0.5 },
    { code: 'F9', label: 'F9' },
    { code: 'F10', label: 'F10' },
    { code: 'F11', label: 'F11' },
    { code: 'F12', label: 'F12', gapAfter: 0.5 },
    { code: 'PrintScreen', label: 'Prt' },
    { code: 'ScrollLock', label: 'Scr' },
    { code: 'Pause', label: 'Pau' },
  ],
  // Number row
  [
    { code: 'Backquote', label: '`' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
    { code: 'Minus', label: '-' },
    { code: 'Equal', label: '=' },
    { code: 'Backspace', label: 'Bksp', width: 2, gapAfter: 0.5 },
    { code: 'Insert', label: 'Ins' },
    { code: 'Home', label: 'Hom' },
    { code: 'PageUp', label: 'PgU' },
  ],
  // QWERTY row
  [
    { code: 'Tab', label: 'Tab', width: 1.5 },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
    { code: 'BracketLeft', label: '[' },
    { code: 'BracketRight', label: ']' },
    { code: 'Backslash', label: '\\', width: 1.5, gapAfter: 0.5 },
    { code: 'Delete', label: 'Del' },
    { code: 'End', label: 'End' },
    { code: 'PageDown', label: 'PgD' },
  ],
  // Home row
  [
    { code: 'CapsLock', label: 'Caps', width: 1.75 },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F' },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J' },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
    { code: 'Semicolon', label: ';' },
    { code: 'Quote', label: "'" },
    { code: 'Enter', label: 'Enter', width: 2.25, gapAfter: 3.5 },
  ],
  // Bottom alpha row
  [
    { code: 'ShiftLeft', label: 'L-Shift', width: 2.25 },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
    { code: 'Comma', label: ',' },
    { code: 'Period', label: '.' },
    { code: 'Slash', label: '/' },
    { code: 'ShiftRight', label: 'R-Shift', width: 2.75, gapAfter: 1.5 },
    { code: 'ArrowUp', label: '↑', gapAfter: 1 },
  ],
  // Modifier / Space row
  [
    { code: 'ControlLeft', label: 'Ctrl', width: 1.25 },
    { code: 'MetaLeft', label: 'Meta', width: 1.25 },
    { code: 'AltLeft', label: 'Alt', width: 1.25 },
    { code: 'Space', label: 'Space', width: 6.25 },
    { code: 'AltRight', label: 'Alt', width: 1.25 },
    { code: 'MetaRight', label: 'Meta', width: 1.25 },
    { code: 'ContextMenu', label: 'Menu', width: 1.25 },
    { code: 'ControlRight', label: 'Ctrl', width: 1.25, gapAfter: 0.5 },
    { code: 'ArrowLeft', label: '←' },
    { code: 'ArrowDown', label: '↓' },
    { code: 'ArrowRight', label: '→' },
  ],
]

/** Compact Numpad cluster rendered beside ANSI_MAIN_ROWS on wide screens. */
export const ANSI_NUMPAD_ROWS: KeyboardLayoutKey[][] = [
  [
    { code: 'NumLock', label: 'Num' },
    { code: 'NumpadDivide', label: '/' },
    { code: 'NumpadMultiply', label: '*' },
    { code: 'NumpadSubtract', label: '-' },
  ],
  [
    { code: 'Numpad7', label: '7' },
    { code: 'Numpad8', label: '8' },
    { code: 'Numpad9', label: '9' },
    { code: 'NumpadAdd', label: '+' },
  ],
  [
    { code: 'Numpad4', label: '4' },
    { code: 'Numpad5', label: '5' },
    { code: 'Numpad6', label: '6' },
    { code: '_pad_plus', label: '', spacer: true },
  ],
  [
    { code: 'Numpad1', label: '1' },
    { code: 'Numpad2', label: '2' },
    { code: 'Numpad3', label: '3' },
    { code: 'NumpadEnter', label: 'Ent' },
  ],
  [
    { code: 'Numpad0', label: '0', width: 2 },
    { code: 'NumpadDecimal', label: '.' },
    { code: '_pad_ent', label: '', spacer: true },
  ],
]

export const ANSI_KEY_CODES: ReadonlySet<string> = new Set(
  [...ANSI_MAIN_ROWS, ...ANSI_NUMPAD_ROWS]
    .flat()
    .filter(k => !k.spacer)
    .map(k => k.code),
)

export const ANSI_TOTAL_KEYS = ANSI_KEY_CODES.size

/** Common gaming & typing combos known to expose matrix ghosting on membrane keyboards. */
export const ROLLOVER_TEST_COMBOS: RolloverTestCombo[] = [
  {
    id: 'wasd-space-shift',
    codes: ['ShiftLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'],
    labels: {
      'zh-CN': '游戏常用（Shift + WASD + Space）',
      'en-US': 'Gaming cluster (Shift + WASD + Space)',
      'ja-JP': 'ゲーム定番（Shift + WASD + Space）',
    },
  },
  {
    id: 'arrows-4way',
    codes: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
    labels: {
      'zh-CN': '四向方向键同按',
      'en-US': 'All four arrow keys',
      'ja-JP': '矢印キー 4 つ同時押し',
    },
  },
  {
    id: 'asdf-jkl',
    codes: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
    labels: {
      'zh-CN': '基准行八键（ASDF + JKL;）',
      'en-US': 'Home row 8-key (ASDF + JKL;)',
      'ja-JP': 'ホームポジション 8 キー（ASDF + JKL;）',
    },
  },
  {
    id: 'both-shifts-the',
    codes: ['ShiftLeft', 'ShiftRight', 'KeyT', 'KeyH', 'KeyE'],
    labels: {
      'zh-CN': '双 Shift 冲突检测（L/R Shift + THE）',
      'en-US': 'Dual-Shift check (L/R Shift + THE)',
      'ja-JP': '左右 Shift 干渉チェック（L/R Shift + THE）',
    },
  },
  {
    id: 'qwer-asdf',
    codes: ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF'],
    labels: {
      'zh-CN': '左侧双排八键（QWER + ASDF）',
      'en-US': 'Left-hand 8-key (QWER + ASDF)',
      'ja-JP': '左手 8 キー（QWER + ASDF）',
    },
  },
]

const CODE_ALIAS_MAP: Record<string, string> = {
  OSLeft: 'MetaLeft',
  OSRight: 'MetaRight',
  WinLeft: 'MetaLeft',
  WinRight: 'MetaRight',
}

const CANONICAL_CODE_BY_LOWER: Record<string, string> = {
  escape: 'Escape',
  esc: 'Escape',
  enter: 'Enter',
  return: 'Enter',
  space: 'Space',
  spacebar: 'Space',
  tab: 'Tab',
  backspace: 'Backspace',
  capslock: 'CapsLock',
  numlock: 'NumLock',
  scrolllock: 'ScrollLock',
  pause: 'Pause',
  printscreen: 'PrintScreen',
  insert: 'Insert',
  delete: 'Delete',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
  shiftleft: 'ShiftLeft',
  shiftright: 'ShiftRight',
  controlleft: 'ControlLeft',
  controlright: 'ControlRight',
  altleft: 'AltLeft',
  altright: 'AltRight',
  metaleft: 'MetaLeft',
  metaright: 'MetaRight',
  osleft: 'MetaLeft',
  osright: 'MetaRight',
  contextmenu: 'ContextMenu',
  backquote: 'Backquote',
  minus: 'Minus',
  equal: 'Equal',
  bracketleft: 'BracketLeft',
  bracketright: 'BracketRight',
  backslash: 'Backslash',
  semicolon: 'Semicolon',
  quote: 'Quote',
  comma: 'Comma',
  period: 'Period',
  slash: 'Slash',
  numpaddivide: 'NumpadDivide',
  numpadmultiply: 'NumpadMultiply',
  numpadsubtract: 'NumpadSubtract',
  numpadadd: 'NumpadAdd',
  numpadenter: 'NumpadEnter',
  numpaddecimal: 'NumpadDecimal',
  numpadequal: 'NumpadEqual',
}

// Pre-register ANSI codes for exact-case lookup without altering unknown codes unnecessarily.
for (const code of ANSI_KEY_CODES) {
  CANONICAL_CODE_BY_LOWER[code.toLowerCase()] = code
}

const DISPLAY_NAME_MAP: Record<string, string> = {
  Escape: 'Esc',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  Backspace: 'Backspace',
  Tab: 'Tab',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  CapsLock: 'Caps Lock',
  Semicolon: ';',
  Quote: "'",
  Enter: 'Enter',
  ShiftLeft: 'L-Shift',
  ShiftRight: 'R-Shift',
  Comma: ',',
  Period: '.',
  Slash: '/',
  ControlLeft: 'L-Ctrl',
  ControlRight: 'R-Ctrl',
  MetaLeft: 'L-Meta',
  MetaRight: 'R-Meta',
  AltLeft: 'L-Alt',
  AltRight: 'R-Alt',
  ContextMenu: 'Menu',
  Space: 'Space',
  Insert: 'Insert',
  Delete: 'Delete',
  Home: 'Home',
  End: 'End',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  PrintScreen: 'Print Scr',
  ScrollLock: 'Scroll Lock',
  Pause: 'Pause',
  ArrowUp: '↑ Up',
  ArrowDown: '↓ Down',
  ArrowLeft: '← Left',
  ArrowRight: '→ Right',
  NumLock: 'Num Lock',
  NumpadDivide: 'Num /',
  NumpadMultiply: 'Num *',
  NumpadSubtract: 'Num -',
  NumpadAdd: 'Num +',
  NumpadEnter: 'Num Enter',
  NumpadDecimal: 'Num .',
  NumpadEqual: 'Num =',
  IntlBackslash: 'Intl \\',
  IntlRo: 'Ro',
  IntlYen: '¥',
  KanaMode: 'Kana',
  Lang1: 'Lang1',
  Lang2: 'Lang2',
  Convert: 'Convert',
  NonConvert: 'NonConvert',
}

/** Reject control characters (ASCII 0x00–0x1F, 0x7F) and overly long/empty strings. */
function isSafeToken(value: string): boolean {
  if (!value || value.length > MAX_KEY_CODE_LENGTH) return false
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i)
    if (ch <= 0x1f || ch === 0x7f) return false
  }
  return true
}

/**
 * Normalize a KeyboardEvent `code` (with safe fallback to `key` when `code` is missing).
 * Returns `null` for invalid, empty, control-char, or `Unidentified` inputs.
 */
export function normalizeKeyCode(rawCode: unknown, rawKey?: unknown): string | null {
  const hasCode = typeof rawCode === 'string' && rawCode.trim().length > 0
  if (!hasCode && rawKey === ' ') return 'Space'

  const candidate = hasCode
    ? (rawCode as string).trim()
    : typeof rawKey === 'string' && rawKey.trim().length > 0
      ? rawKey.trim()
      : null

  if (!candidate) return null
  if (!isSafeToken(candidate)) return null

  const lower = candidate.toLowerCase()
  if (lower === 'unidentified' || lower === 'dead' || lower === 'unknown' || lower === 'null' || lower === 'undefined') {
    return null
  }

  // Handle single letter/digit fallback when `code` is missing
  if (!hasCode) {
    if (/^[a-z]$/i.test(candidate)) return `Key${candidate.toUpperCase()}`
    if (/^[0-9]$/.test(candidate)) return `Digit${candidate}`
  }

  const aliased = CODE_ALIAS_MAP[candidate] ?? candidate
  const canonical = CANONICAL_CODE_BY_LOWER[aliased.toLowerCase()]
  if (canonical) return canonical

  // Normalize lowercase "keya" / "digit5" / "numpad3" / "f12" patterns if supplied directly.
  const keyMatch = /^key([a-z])$/i.exec(aliased)
  if (keyMatch) return `Key${keyMatch[1].toUpperCase()}`

  const digitMatch = /^digit([0-9])$/i.exec(aliased)
  if (digitMatch) return `Digit${digitMatch[1]}`

  const numpadDigitMatch = /^numpad([0-9])$/i.exec(aliased)
  if (numpadDigitMatch) return `Numpad${numpadDigitMatch[1]}`

  const fnMatch = /^f([1-9]|1[0-9]|2[0-4])$/i.exec(aliased)
  if (fnMatch) return `F${fnMatch[1]}`

  // Only allow safe identifier-like codes (letters, digits, underscore, hyphen).
  if (!/^[A-Za-z0-9_-]+$/.test(aliased)) return null

  return aliased
}

/** Map a normalized key code to a concise, human-readable display name. */
export function getKeyDisplayName(code: string | null | undefined): string {
  if (typeof code !== 'string') return ''
  const trimmed = code.trim()
  if (!trimmed) return ''

  if (DISPLAY_NAME_MAP[trimmed]) return DISPLAY_NAME_MAP[trimmed]

  const keyMatch = /^Key([A-Z])$/.exec(trimmed)
  if (keyMatch) return keyMatch[1]

  const digitMatch = /^Digit([0-9])$/.exec(trimmed)
  if (digitMatch) return digitMatch[1]

  const numpadMatch = /^Numpad([0-9])$/.exec(trimmed)
  if (numpadMatch) return `Num ${numpadMatch[1]}`

  const fnMatch = /^F([1-9]|1[0-9]|2[0-4])$/.exec(trimmed)
  if (fnMatch) return `F${fnMatch[1]}`

  return trimmed
}

/** Create a fresh, empty session state (memory-only, zero persistence). */
export function createGhostingState(): KeyboardGhostingState {
  return {
    pressed: [],
    tested: [],
    peakCount: 0,
    peakCombo: [],
    totalKeyDowns: 0,
    totalKeyUps: 0,
    ignoredRepeats: 0,
    ignoredInvalid: 0,
    ignoredUntrackedUps: 0,
    completedComboIds: [],
    seq: 0,
    recentEvents: [],
  }
}

function normalizeTimestamp(ts: unknown): number {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts >= 0) return ts
  return Date.now()
}

function pushLog(
  events: KeyboardEventLogEntry[],
  entry: KeyboardEventLogEntry,
): KeyboardEventLogEntry[] {
  const next = [entry, ...events]
  return next.length > MAX_RECENT_EVENTS ? next.slice(0, MAX_RECENT_EVENTS) : next
}

function updateCompletedCombos(
  existing: string[],
  pressedSet: ReadonlySet<string>,
): string[] {
  let updated = existing
  for (const combo of ROLLOVER_TEST_COMBOS) {
    if (updated.includes(combo.id)) continue
    if (combo.codes.every(c => pressedSet.has(c))) {
      if (updated === existing) updated = [...existing]
      updated.push(combo.id)
    }
  }
  return updated
}

/** Process a `keydown` event immutably. Filters `repeat === true` and invalid codes. */
export function handleKeyDown(
  state: KeyboardGhostingState,
  input: KeyEventInput | null | undefined,
): KeyTransitionResult {
  if (!input || typeof input !== 'object') {
    return {
      state: { ...state, ignoredInvalid: state.ignoredInvalid + 1 },
      action: 'ignored_invalid',
      normalizedCode: null,
      displayName: null,
      newPeak: false,
    }
  }

  // Handle raw spacebar where `key === ' '` and `code` is omitted/empty.
  const normalizedCode = normalizeKeyCode(input.code, input.key)
  if (!normalizedCode) {
    return {
      state: { ...state, ignoredInvalid: state.ignoredInvalid + 1 },
      action: 'ignored_invalid',
      normalizedCode: null,
      displayName: null,
      newPeak: false,
    }
  }

  // Filter browser auto-repeat events AND duplicate keydowns for already-held keys.
  if (input.repeat === true || state.pressed.includes(normalizedCode)) {
    return {
      state: { ...state, ignoredRepeats: state.ignoredRepeats + 1 },
      action: 'ignored_repeat',
      normalizedCode,
      displayName: getKeyDisplayName(normalizedCode),
      newPeak: false,
    }
  }

  const nextPressed = [...state.pressed, normalizedCode]
  const pressedSet = new Set(nextPressed)
  const nextTested =
    state.tested.includes(normalizedCode) || state.tested.length >= MAX_TESTED_KEYS
      ? state.tested
      : [...state.tested, normalizedCode]

  const isNewPeak = nextPressed.length > state.peakCount
  const nextPeakCount = isNewPeak ? nextPressed.length : state.peakCount
  const nextPeakCombo = isNewPeak ? [...nextPressed] : state.peakCombo
  const nextCompleted = updateCompletedCombos(state.completedComboIds, pressedSet)
  const nextSeq = state.seq + 1
  const displayName = getKeyDisplayName(normalizedCode)
  const timestampMs = normalizeTimestamp(input.timestampMs)

  const nextState: KeyboardGhostingState = {
    ...state,
    pressed: nextPressed,
    tested: nextTested,
    peakCount: nextPeakCount,
    peakCombo: nextPeakCombo,
    totalKeyDowns: state.totalKeyDowns + 1,
    completedComboIds: nextCompleted,
    seq: nextSeq,
    recentEvents: pushLog(state.recentEvents, {
      seq: nextSeq,
      action: 'down',
      code: normalizedCode,
      displayName,
      activeCount: nextPressed.length,
      timestampMs,
    }),
  }

  return {
    state: nextState,
    action: 'pressed',
    normalizedCode,
    displayName,
    newPeak: isNewPeak,
  }
}

/** Process a `keyup` event immutably. Safely ignores invalid or untracked releases. */
export function handleKeyUp(
  state: KeyboardGhostingState,
  input: KeyEventInput | null | undefined,
): KeyTransitionResult {
  if (!input || typeof input !== 'object') {
    return {
      state: { ...state, ignoredInvalid: state.ignoredInvalid + 1 },
      action: 'ignored_invalid',
      normalizedCode: null,
      displayName: null,
      newPeak: false,
    }
  }

  const normalizedCode = normalizeKeyCode(input.code, input.key)
  if (!normalizedCode) {
    return {
      state: { ...state, ignoredInvalid: state.ignoredInvalid + 1 },
      action: 'ignored_invalid',
      normalizedCode: null,
      displayName: null,
      newPeak: false,
    }
  }

  if (!state.pressed.includes(normalizedCode)) {
    return {
      state: { ...state, ignoredUntrackedUps: state.ignoredUntrackedUps + 1 },
      action: 'ignored_untracked_up',
      normalizedCode,
      displayName: getKeyDisplayName(normalizedCode),
      newPeak: false,
    }
  }

  const nextPressed = state.pressed.filter(c => c !== normalizedCode)
  const nextSeq = state.seq + 1
  const displayName = getKeyDisplayName(normalizedCode)
  const timestampMs = normalizeTimestamp(input.timestampMs)

  const nextState: KeyboardGhostingState = {
    ...state,
    pressed: nextPressed,
    totalKeyUps: state.totalKeyUps + 1,
    seq: nextSeq,
    recentEvents: pushLog(state.recentEvents, {
      seq: nextSeq,
      action: 'up',
      code: normalizedCode,
      displayName,
      activeCount: nextPressed.length,
      timestampMs,
    }),
  }

  return {
    state: nextState,
    action: 'released',
    normalizedCode,
    displayName,
    newPeak: false,
  }
}

/** Release all currently pressed keys (e.g., on window blur) while preserving peak/tested stats. */
export function releaseAllPressedKeys(
  state: KeyboardGhostingState,
  timestampMs?: unknown,
): KeyboardGhostingState {
  if (state.pressed.length === 0) return state
  const nextSeq = state.seq + 1
  return {
    ...state,
    pressed: [],
    seq: nextSeq,
    recentEvents: pushLog(state.recentEvents, {
      seq: nextSeq,
      action: 'blur',
      code: 'BLUR',
      displayName: `${state.pressed.length}`,
      activeCount: 0,
      timestampMs: normalizeTimestamp(timestampMs),
    }),
  }
}

/** Classify observed browser-side rollover count into a descriptive tier. */
export function classifyRollover(peakCount: number): RolloverTier {
  if (!Number.isFinite(peakCount) || peakCount <= 0) return 'none'
  const count = Math.floor(peakCount)
  if (count <= 2) return 'basic'
  if (count <= 5) return 'limited'
  if (count <= 9) return 'six_kro'
  return 'nkro'
}

/** Compute ANSI 104-key tested coverage percentage (0–100). */
export function getAnsiCoverage(tested: readonly string[]): {
  testedAnsiCount: number
  totalAnsiCount: number
  extraCount: number
  percent: number
} {
  let testedAnsiCount = 0
  let extraCount = 0
  const seen = new Set<string>()
  for (const code of tested) {
    if (seen.has(code)) continue
    seen.add(code)
    if (ANSI_KEY_CODES.has(code)) testedAnsiCount++
    else extraCount++
  }
  const percent =
    ANSI_TOTAL_KEYS > 0 ? Math.round((testedAnsiCount / ANSI_TOTAL_KEYS) * 1000) / 10 : 0
  return { testedAnsiCount, totalAnsiCount: ANSI_TOTAL_KEYS, extraCount, percent }
}

/** Build a clean, copyable plain-text report for the current session. */
export function formatGhostingReport(
  state: KeyboardGhostingState,
  lang: 'zh-CN' | 'en-US' | 'ja-JP',
): string {
  const coverage = getAnsiCoverage(state.tested)
  const tier = classifyRollover(state.peakCount)
  const peakNames = state.peakCombo.map(getKeyDisplayName).join(' + ') || '-'
  const testedNames = state.tested.map(getKeyDisplayName).join(', ') || '-'

  const tierText: Record<'zh-CN' | 'en-US' | 'ja-JP', Record<RolloverTier, string>> = {
    'zh-CN': {
      none: '尚未开始测试',
      basic: '基础（1–2 键）',
      limited: '常见薄膜/受限无冲（3–5 键）',
      six_kro: '约 6KRO 级别（6–9 键）',
      nkro: '10+ 键无冲（疑似 NKRO）',
    },
    'en-US': {
      none: 'Not tested yet',
      basic: 'Basic (1–2 keys)',
      limited: 'Limited / typical membrane (3–5 keys)',
      six_kro: 'Around 6KRO (6–9 keys)',
      nkro: '10+ key rollover (likely NKRO)',
    },
    'ja-JP': {
      none: '未テスト',
      basic: '基本（1〜2 キー）',
      limited: '制限あり／一般的なメンブレン（3〜5 キー）',
      six_kro: '6KRO 相当（6〜9 キー）',
      nkro: '10+ キーロールオーバー（NKRO の可能性）',
    },
  }

  if (lang === 'zh-CN') {
    return [
      'Keyboard Ghosting Test 报告（DevToolBox）',
      `峰值同时按键数：${state.peakCount}（${tierText[lang][tier]}）`,
      `峰值组合：${peakNames}`,
      `已测唯一按键：${state.tested.length}（ANSI 覆盖 ${coverage.testedAnsiCount}/${coverage.totalAnsiCount}，${coverage.percent}%）`,
      `已测按键列表：${testedNames}`,
      `事件统计：按下 ${state.totalKeyDowns} / 松开 ${state.totalKeyUps} / 过滤重复 ${state.ignoredRepeats} / 忽略无效 ${state.ignoredInvalid}`,
      '说明：结果为浏览器端观测值，系统或浏览器快捷键可能拦截部分按键组合。数据仅在内存中计算，未保存或上传。',
    ].join('\n')
  }

  if (lang === 'ja-JP') {
    return [
      'Keyboard Ghosting Test レポート（DevToolBox）',
      `最大同時押し数：${state.peakCount}（${tierText[lang][tier]}）`,
      `最大同時押し組み合わせ：${peakNames}`,
      `テスト済みユニークキー：${state.tested.length}（ANSI カバー率 ${coverage.testedAnsiCount}/${coverage.totalAnsiCount}、${coverage.percent}%）`,
      `テスト済みキー一覧：${testedNames}`,
      `イベント統計：押下 ${state.totalKeyDowns} / 解放 ${state.totalKeyUps} / リピート除外 ${state.ignoredRepeats} / 無効除外 ${state.ignoredInvalid}`,
      '注記：ブラウザ側で観測された値であり、OS やブラウザのショートカットが一部キーを横取りする場合があります。データはメモリ上のみで処理され、保存・送信されません。',
    ].join('\n')
  }

  return [
    'Keyboard Ghosting Test Report (DevToolBox)',
    `Peak Simultaneous Keys: ${state.peakCount} (${tierText[lang][tier]})`,
    `Peak Combination: ${peakNames}`,
    `Tested Unique Keys: ${state.tested.length} (ANSI coverage ${coverage.testedAnsiCount}/${coverage.totalAnsiCount}, ${coverage.percent}%)`,
    `Tested Keys List: ${testedNames}`,
    `Event Counts: down ${state.totalKeyDowns} / up ${state.totalKeyUps} / repeats filtered ${state.ignoredRepeats} / invalid ignored ${state.ignoredInvalid}`,
    'Note: Values are browser-side observations; OS/browser shortcuts may intercept certain combinations. Data stays in memory only (not saved or uploaded).',
  ].join('\n')
}
