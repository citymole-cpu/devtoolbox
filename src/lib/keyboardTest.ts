export type KeyCategory =
  | 'letter'
  | 'digit'
  | 'function'
  | 'modifier'
  | 'navigation'
  | 'editing'
  | 'numpad'
  | 'punctuation'
  | 'lock'
  | 'system'
  | 'unknown'

export type KeySection = 'main' | 'nav' | 'numpad'

export interface KeyDefinition {
  id: string
  label: string
  subLabel?: string
  category: KeyCategory
  section: KeySection
  /** Relative width in standard 1u key units (default 1) */
  width?: number
  /** Grid placement hint for numpad/nav rows (row span) */
  rowSpan?: number
  /** Grid column start (1-indexed) for clusters with gaps */
  colStart?: number
  /** Grid row start (1-indexed) for clusters with gaps */
  rowStart?: number
  /** Whether this key is a modifier key */
  isModifier?: boolean
}

export interface ModifierState {
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  metaKey: boolean
}

export interface RawKeyboardEventLike {
  key?: unknown
  code?: unknown
  keyCode?: unknown
  which?: unknown
  location?: unknown
  repeat?: unknown
  ctrlKey?: unknown
  shiftKey?: unknown
  altKey?: unknown
  metaKey?: unknown
  isComposing?: unknown
}

export interface NormalizedKeyEvent {
  /** Canonical ANSI 104 layout key id, or 'unknown' if not in layout */
  keyId: string
  /** Whether the code maps to a known key in the layout */
  isKnown: boolean
  category: KeyCategory
  key: string
  displayKey: string
  code: string
  keyCode: number
  hexCode: string
  which: number
  location: number
  repeat: boolean
  modifiers: ModifierState
  isModifier: boolean
  isComposing: boolean
}

export interface KeyboardHistoryEntry {
  keyId: string
  isKnown: boolean
  code: string
  displayKey: string
  keyCode: number
  category: KeyCategory
  repeat: boolean
}

export interface KeyboardTestState {
  pressedKeys: string[]
  testedKeys: string[]
  pressedUnknownCodes: string[]
  unknownCodes: string[]
  lastEvent: NormalizedKeyEvent | null
  lastEventType: 'keydown' | 'keyup' | null
  history: KeyboardHistoryEntry[]
  totalKeyDowns: number
  totalKeyUps: number
  unknownCount: number
  maxSimultaneous: number
  totalLayoutKeys: number
}

export interface KeyboardStats {
  testedCount: number
  totalKeys: number
  progressPercent: number
  activeCount: number
  totalKeyDowns: number
  totalKeyUps: number
  unknownCount: number
  maxSimultaneous: number
  isComplete: boolean
}

export interface KeyCodeReferenceItem {
  name: string
  enName: string
  jaName: string
  code: string
  keyCode: number
  category: KeyCategory
}

const DEFAULT_MAX_HISTORY = 20

/** Main 60% + Function row block (74 keys across 6 rows) */
export const MAIN_KEYBOARD_ROWS: KeyDefinition[][] = [
  // Row 0: Function row (13 keys)
  [
    { id: 'Escape', label: 'Esc', category: 'system', section: 'main', width: 1 },
    { id: 'F1', label: 'F1', category: 'function', section: 'main', width: 1 },
    { id: 'F2', label: 'F2', category: 'function', section: 'main', width: 1 },
    { id: 'F3', label: 'F3', category: 'function', section: 'main', width: 1 },
    { id: 'F4', label: 'F4', category: 'function', section: 'main', width: 1 },
    { id: 'F5', label: 'F5', category: 'function', section: 'main', width: 1 },
    { id: 'F6', label: 'F6', category: 'function', section: 'main', width: 1 },
    { id: 'F7', label: 'F7', category: 'function', section: 'main', width: 1 },
    { id: 'F8', label: 'F8', category: 'function', section: 'main', width: 1 },
    { id: 'F9', label: 'F9', category: 'function', section: 'main', width: 1 },
    { id: 'F10', label: 'F10', category: 'function', section: 'main', width: 1 },
    { id: 'F11', label: 'F11', category: 'function', section: 'main', width: 1 },
    { id: 'F12', label: 'F12', category: 'function', section: 'main', width: 1 },
  ],
  // Row 1: Number row (14 keys, total 15u)
  [
    { id: 'Backquote', label: '`', subLabel: '~', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Digit1', label: '1', subLabel: '!', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit2', label: '2', subLabel: '@', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit3', label: '3', subLabel: '#', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit4', label: '4', subLabel: '$', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit5', label: '5', subLabel: '%', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit6', label: '6', subLabel: '^', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit7', label: '7', subLabel: '&', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit8', label: '8', subLabel: '*', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit9', label: '9', subLabel: '(', category: 'digit', section: 'main', width: 1 },
    { id: 'Digit0', label: '0', subLabel: ')', category: 'digit', section: 'main', width: 1 },
    { id: 'Minus', label: '-', subLabel: '_', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Equal', label: '=', subLabel: '+', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Backspace', label: 'Backspace', category: 'editing', section: 'main', width: 2 },
  ],
  // Row 2: Tab + QWERTY row (14 keys, total 15u)
  [
    { id: 'Tab', label: 'Tab', category: 'editing', section: 'main', width: 1.5 },
    { id: 'KeyQ', label: 'Q', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyW', label: 'W', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyE', label: 'E', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyR', label: 'R', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyT', label: 'T', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyY', label: 'Y', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyU', label: 'U', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyI', label: 'I', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyO', label: 'O', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyP', label: 'P', category: 'letter', section: 'main', width: 1 },
    { id: 'BracketLeft', label: '[', subLabel: '{', category: 'punctuation', section: 'main', width: 1 },
    { id: 'BracketRight', label: ']', subLabel: '}', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Backslash', label: '\\', subLabel: '|', category: 'punctuation', section: 'main', width: 1.5 },
  ],
  // Row 3: Caps + ASDF row (13 keys, total 15u)
  [
    { id: 'CapsLock', label: 'Caps', category: 'lock', section: 'main', width: 1.75 },
    { id: 'KeyA', label: 'A', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyS', label: 'S', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyD', label: 'D', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyF', label: 'F', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyG', label: 'G', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyH', label: 'H', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyJ', label: 'J', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyK', label: 'K', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyL', label: 'L', category: 'letter', section: 'main', width: 1 },
    { id: 'Semicolon', label: ';', subLabel: ':', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Quote', label: "'", subLabel: '"', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Enter', label: 'Enter', category: 'editing', section: 'main', width: 2.25 },
  ],
  // Row 4: Shift + ZXCV row (12 keys, total 15u)
  [
    { id: 'ShiftLeft', label: 'Shift', category: 'modifier', section: 'main', width: 2.25, isModifier: true },
    { id: 'KeyZ', label: 'Z', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyX', label: 'X', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyC', label: 'C', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyV', label: 'V', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyB', label: 'B', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyN', label: 'N', category: 'letter', section: 'main', width: 1 },
    { id: 'KeyM', label: 'M', category: 'letter', section: 'main', width: 1 },
    { id: 'Comma', label: ',', subLabel: '<', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Period', label: '.', subLabel: '>', category: 'punctuation', section: 'main', width: 1 },
    { id: 'Slash', label: '/', subLabel: '?', category: 'punctuation', section: 'main', width: 1 },
    { id: 'ShiftRight', label: 'Shift', category: 'modifier', section: 'main', width: 2.75, isModifier: true },
  ],
  // Row 5: Bottom modifier + Space row (8 keys, total 15u)
  [
    { id: 'ControlLeft', label: 'Ctrl', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
    { id: 'MetaLeft', label: 'Win', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
    { id: 'AltLeft', label: 'Alt', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
    { id: 'Space', label: 'Space', category: 'editing', section: 'main', width: 6.25 },
    { id: 'AltRight', label: 'Alt', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
    { id: 'MetaRight', label: 'Win', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
    { id: 'ContextMenu', label: 'Menu', category: 'system', section: 'main', width: 1.25 },
    { id: 'ControlRight', label: 'Ctrl', category: 'modifier', section: 'main', width: 1.25, isModifier: true },
  ],
]

/** Navigation + Arrow cluster (13 keys) */
export const NAV_SYSTEM_KEYS: KeyDefinition[] = [
  { id: 'PrintScreen', label: 'PrtSc', category: 'system', section: 'nav', colStart: 1, rowStart: 1 },
  { id: 'ScrollLock', label: 'ScrLk', category: 'lock', section: 'nav', colStart: 2, rowStart: 1 },
  { id: 'Pause', label: 'Pause', category: 'system', section: 'nav', colStart: 3, rowStart: 1 },
]

export const NAV_EDITING_KEYS: KeyDefinition[] = [
  { id: 'Insert', label: 'Ins', category: 'navigation', section: 'nav', colStart: 1, rowStart: 1 },
  { id: 'Home', label: 'Home', category: 'navigation', section: 'nav', colStart: 2, rowStart: 1 },
  { id: 'PageUp', label: 'PgUp', category: 'navigation', section: 'nav', colStart: 3, rowStart: 1 },
  { id: 'Delete', label: 'Del', category: 'editing', section: 'nav', colStart: 1, rowStart: 2 },
  { id: 'End', label: 'End', category: 'navigation', section: 'nav', colStart: 2, rowStart: 2 },
  { id: 'PageDown', label: 'PgDn', category: 'navigation', section: 'nav', colStart: 3, rowStart: 2 },
]

export const ARROW_KEYS: KeyDefinition[] = [
  { id: 'ArrowUp', label: '↑', category: 'navigation', section: 'nav', colStart: 2, rowStart: 1 },
  { id: 'ArrowLeft', label: '←', category: 'navigation', section: 'nav', colStart: 1, rowStart: 2 },
  { id: 'ArrowDown', label: '↓', category: 'navigation', section: 'nav', colStart: 2, rowStart: 2 },
  { id: 'ArrowRight', label: '→', category: 'navigation', section: 'nav', colStart: 3, rowStart: 2 },
]

/** Numpad cluster (17 keys, 4 cols x 5 rows) */
export const NUMPAD_KEYS: KeyDefinition[] = [
  { id: 'NumLock', label: 'Num', category: 'lock', section: 'numpad', colStart: 1, rowStart: 1 },
  { id: 'NumpadDivide', label: '/', category: 'numpad', section: 'numpad', colStart: 2, rowStart: 1 },
  { id: 'NumpadMultiply', label: '*', category: 'numpad', section: 'numpad', colStart: 3, rowStart: 1 },
  { id: 'NumpadSubtract', label: '-', category: 'numpad', section: 'numpad', colStart: 4, rowStart: 1 },
  { id: 'Numpad7', label: '7', category: 'numpad', section: 'numpad', colStart: 1, rowStart: 2 },
  { id: 'Numpad8', label: '8', category: 'numpad', section: 'numpad', colStart: 2, rowStart: 2 },
  { id: 'Numpad9', label: '9', category: 'numpad', section: 'numpad', colStart: 3, rowStart: 2 },
  { id: 'NumpadAdd', label: '+', category: 'numpad', section: 'numpad', colStart: 4, rowStart: 2, rowSpan: 2 },
  { id: 'Numpad4', label: '4', category: 'numpad', section: 'numpad', colStart: 1, rowStart: 3 },
  { id: 'Numpad5', label: '5', category: 'numpad', section: 'numpad', colStart: 2, rowStart: 3 },
  { id: 'Numpad6', label: '6', category: 'numpad', section: 'numpad', colStart: 3, rowStart: 3 },
  { id: 'Numpad1', label: '1', category: 'numpad', section: 'numpad', colStart: 1, rowStart: 4 },
  { id: 'Numpad2', label: '2', category: 'numpad', section: 'numpad', colStart: 2, rowStart: 4 },
  { id: 'Numpad3', label: '3', category: 'numpad', section: 'numpad', colStart: 3, rowStart: 4 },
  { id: 'NumpadEnter', label: 'Ent', category: 'numpad', section: 'numpad', colStart: 4, rowStart: 4, rowSpan: 2 },
  { id: 'Numpad0', label: '0', category: 'numpad', section: 'numpad', colStart: 1, rowStart: 5, width: 2 },
  { id: 'NumpadDecimal', label: '.', category: 'numpad', section: 'numpad', colStart: 3, rowStart: 5 },
]

export const ALL_KEY_DEFINITIONS: KeyDefinition[] = [
  ...MAIN_KEYBOARD_ROWS.flat(),
  ...NAV_SYSTEM_KEYS,
  ...NAV_EDITING_KEYS,
  ...ARROW_KEYS,
  ...NUMPAD_KEYS,
]

export const KEY_DEFINITION_MAP: Map<string, KeyDefinition> = new Map(
  ALL_KEY_DEFINITIONS.map((def) => [def.id, def])
)

export const TOTAL_LAYOUT_KEYS = ALL_KEY_DEFINITIONS.length

/** Browser/OS alias codes normalized to canonical ANSI 104 ids */
const CODE_ALIASES: Record<string, string> = {
  OSLeft: 'MetaLeft',
  OSRight: 'MetaRight',
  Apps: 'ContextMenu',
  NumpadComma: 'NumpadDecimal',
  Print: 'PrintScreen',
}

/** Keys that scroll or trigger disruptive browser defaults when testing */
const PREVENT_DEFAULT_CODES = new Set<string>([
  'Space',
  'Tab',
  'Backspace',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'F1',
  'F3',
  'F5',
  'F6',
  'F7',
  'F10',
  'AltLeft',
  'AltRight',
  'ContextMenu',
  'Slash',
  'Quote',
])

const MODIFIER_CODE_SET = new Set<string>([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
])

export function formatDisplayKey(key: string): string {
  if (key === ' ') return 'Space'
  if (key === '') return '(empty)'
  return key
}

export function formatHexKeyCode(keyCode: number): string {
  if (!Number.isFinite(keyCode) || keyCode < 0) return '0x00'
  const hex = Math.trunc(keyCode).toString(16).toUpperCase()
  return `0x${hex.length < 2 ? `0${hex}` : hex}`
}

function toSafeString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function toSafeNonNegInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0
  return Math.trunc(value)
}

function fallbackKeyIdFromKey(key: string, location: number): string | null {
  if (!key) return null
  if (key === ' ') return 'Space'
  if (key === 'Enter') return location === 3 ? 'NumpadEnter' : 'Enter'
  if (key === 'Escape') return 'Escape'
  if (key === 'Tab') return 'Tab'
  if (key === 'Backspace') return 'Backspace'
  if (key === 'Delete') return 'Delete'
  if (key === 'Insert') return 'Insert'
  if (key === 'Home') return 'Home'
  if (key === 'End') return 'End'
  if (key === 'PageUp') return 'PageUp'
  if (key === 'PageDown') return 'PageDown'
  if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
    return key
  }
  if (key === 'Shift') return location === 2 ? 'ShiftRight' : 'ShiftLeft'
  if (key === 'Control') return location === 2 ? 'ControlRight' : 'ControlLeft'
  if (key === 'Alt') return location === 2 ? 'AltRight' : 'AltLeft'
  if (key === 'Meta' || key === 'OS') return location === 2 ? 'MetaRight' : 'MetaLeft'
  if (key === 'CapsLock' || key === 'NumLock' || key === 'ScrollLock' || key === 'Pause') {
    return key
  }
  if (/^[a-zA-Z]$/.test(key)) return `Key${key.toUpperCase()}`
  if (/^[0-9]$/.test(key)) return location === 3 ? `Numpad${key}` : `Digit${key}`
  if (/^F([1-9]|1[0-2])$/.test(key)) return key
  return null
}

/**
 * Resolve raw KeyboardEvent.code / key / location to a canonical layout key id
 * and category. Never throws on unknown or malformed input.
 */
export function resolveKeyMapping(input: RawKeyboardEventLike | null | undefined): {
  keyId: string
  isKnown: boolean
  category: KeyCategory
  isModifier: boolean
} {
  const safe = input && typeof input === 'object' ? input : {}
  const rawCode = toSafeString(safe.code).trim()
  const rawKey = toSafeString(safe.key)
  const location = toSafeNonNegInt(safe.location)

  const aliasedCode = rawCode ? (CODE_ALIASES[rawCode] ?? rawCode) : ''
  if (aliasedCode) {
    const def = KEY_DEFINITION_MAP.get(aliasedCode)
    if (def) {
      return {
        keyId: def.id,
        isKnown: true,
        category: def.category,
        isModifier: Boolean(def.isModifier || MODIFIER_CODE_SET.has(def.id)),
      }
    }
    return {
      keyId: 'unknown',
      isKnown: false,
      category: 'unknown',
      isModifier: false,
    }
  }

  // Only fall back to e.key when e.code is absent (e.g., older browsers or synthetic events)
  const fallbackId = fallbackKeyIdFromKey(rawKey, location)
  if (fallbackId) {
    const def = KEY_DEFINITION_MAP.get(fallbackId)
    if (def) {
      return {
        keyId: def.id,
        isKnown: true,
        category: def.category,
        isModifier: Boolean(def.isModifier || MODIFIER_CODE_SET.has(def.id)),
      }
    }
  }

  return {
    keyId: 'unknown',
    isKnown: false,
    category: 'unknown',
    isModifier: false,
  }
}

export function getModifierFlags(
  input: RawKeyboardEventLike | null | undefined,
  canonicalId?: string,
  eventType: 'keydown' | 'keyup' = 'keydown'
): ModifierState {
  const safe = input && typeof input === 'object' ? input : {}
  let ctrlKey = Boolean(safe.ctrlKey)
  let shiftKey = Boolean(safe.shiftKey)
  let altKey = Boolean(safe.altKey)
  let metaKey = Boolean(safe.metaKey)

  if (eventType === 'keydown' && canonicalId) {
    if (canonicalId === 'ControlLeft' || canonicalId === 'ControlRight') ctrlKey = true
    if (canonicalId === 'ShiftLeft' || canonicalId === 'ShiftRight') shiftKey = true
    if (canonicalId === 'AltLeft' || canonicalId === 'AltRight') altKey = true
    if (canonicalId === 'MetaLeft' || canonicalId === 'MetaRight') metaKey = true
  }

  return { ctrlKey, shiftKey, altKey, metaKey }
}

export function normalizeKeyboardEvent(
  input: RawKeyboardEventLike | null | undefined,
  eventType: 'keydown' | 'keyup' = 'keydown'
): NormalizedKeyEvent {
  const safe = input && typeof input === 'object' ? input : {}
  const key = toSafeString(safe.key)
  const code = toSafeString(safe.code).trim()
  const keyCode = toSafeNonNegInt(safe.keyCode)
  const which = safe.which === undefined ? keyCode : toSafeNonNegInt(safe.which)
  const location = toSafeNonNegInt(safe.location)
  const mapping = resolveKeyMapping(safe)
  const modifiers = getModifierFlags(safe, mapping.isKnown ? mapping.keyId : undefined, eventType)

  return {
    keyId: mapping.keyId,
    isKnown: mapping.isKnown,
    category: mapping.category,
    key,
    displayKey: formatDisplayKey(key),
    code,
    keyCode,
    hexCode: formatHexKeyCode(keyCode),
    which,
    location,
    repeat: Boolean(safe.repeat),
    modifiers,
    isModifier: mapping.isModifier,
    isComposing: Boolean(safe.isComposing),
  }
}

export function shouldPreventDefault(input: RawKeyboardEventLike | null | undefined): boolean {
  const safe = input && typeof input === 'object' ? input : {}
  const normalized = normalizeKeyboardEvent(safe, 'keydown')

  // Allow browser reload/close/tab/devtools shortcuts when Ctrl/Meta is held
  const hasSystemMod = Boolean(safe.ctrlKey || safe.metaKey)
  if (hasSystemMod && normalized.keyId !== 'Space') {
    return false
  }

  if (normalized.isKnown && PREVENT_DEFAULT_CODES.has(normalized.keyId)) {
    return true
  }

  return false
}

export function createInitialKeyboardState(
  totalLayoutKeys: number = TOTAL_LAYOUT_KEYS
): KeyboardTestState {
  const safeTotal =
    typeof totalLayoutKeys === 'number' && Number.isFinite(totalLayoutKeys) && totalLayoutKeys > 0
      ? Math.trunc(totalLayoutKeys)
      : TOTAL_LAYOUT_KEYS
  return {
    pressedKeys: [],
    testedKeys: [],
    pressedUnknownCodes: [],
    unknownCodes: [],
    lastEvent: null,
    lastEventType: null,
    history: [],
    totalKeyDowns: 0,
    totalKeyUps: 0,
    unknownCount: 0,
    maxSimultaneous: 0,
    totalLayoutKeys: safeTotal,
  }
}

export function resetKeyboardState(
  totalLayoutKeys: number = TOTAL_LAYOUT_KEYS
): KeyboardTestState {
  return createInitialKeyboardState(totalLayoutKeys)
}

export function applyKeyDown(
  state: KeyboardTestState,
  input: RawKeyboardEventLike | null | undefined,
  options?: { maxHistory?: number }
): KeyboardTestState {
  const maxHistory =
    options?.maxHistory && Number.isFinite(options.maxHistory) && options.maxHistory > 0
      ? Math.trunc(options.maxHistory)
      : DEFAULT_MAX_HISTORY

  const normalized = normalizeKeyboardEvent(input, 'keydown')
  const pressedKeys = state.pressedKeys.slice()
  const testedKeys = state.testedKeys.slice()
  const pressedUnknownCodes = state.pressedUnknownCodes.slice()
  const unknownCodes = state.unknownCodes.slice()
  let unknownCount = state.unknownCount

  if (normalized.isKnown) {
    if (!pressedKeys.includes(normalized.keyId)) {
      pressedKeys.push(normalized.keyId)
    }
    if (!testedKeys.includes(normalized.keyId)) {
      testedKeys.push(normalized.keyId)
    }
  } else {
    const unknownLabel = normalized.code || '(no-code)'
    if (!pressedUnknownCodes.includes(unknownLabel)) {
      pressedUnknownCodes.push(unknownLabel)
    }
    if (!unknownCodes.includes(unknownLabel)) {
      unknownCodes.push(unknownLabel)
    }
    if (!normalized.repeat) {
      unknownCount += 1
    }
  }

  const activeCount = pressedKeys.length + pressedUnknownCodes.length
  const maxSimultaneous = Math.max(state.maxSimultaneous, activeCount)

  const entry: KeyboardHistoryEntry = {
    keyId: normalized.keyId,
    isKnown: normalized.isKnown,
    code: normalized.code || '(no-code)',
    displayKey: normalized.displayKey,
    keyCode: normalized.keyCode,
    category: normalized.category,
    repeat: normalized.repeat,
  }
  const history = [entry, ...state.history].slice(0, maxHistory)

  return {
    ...state,
    pressedKeys,
    testedKeys,
    pressedUnknownCodes,
    unknownCodes,
    lastEvent: normalized,
    lastEventType: 'keydown',
    history,
    totalKeyDowns: state.totalKeyDowns + 1,
    unknownCount,
    maxSimultaneous,
  }
}

export function applyKeyUp(
  state: KeyboardTestState,
  input: RawKeyboardEventLike | null | undefined
): KeyboardTestState {
  const normalized = normalizeKeyboardEvent(input, 'keyup')
  const pressedKeys = normalized.isKnown
    ? state.pressedKeys.filter((id) => id !== normalized.keyId)
    : state.pressedKeys
  const unknownLabel = normalized.code || '(no-code)'
  const pressedUnknownCodes = normalized.isKnown
    ? state.pressedUnknownCodes
    : state.pressedUnknownCodes.filter((c) => c !== unknownLabel)

  return {
    ...state,
    pressedKeys,
    pressedUnknownCodes,
    lastEvent: normalized,
    lastEventType: 'keyup',
    totalKeyUps: state.totalKeyUps + 1,
  }
}

export function releaseAllPressedKeys(state: KeyboardTestState): KeyboardTestState {
  if (state.pressedKeys.length === 0 && state.pressedUnknownCodes.length === 0) {
    return state
  }
  return {
    ...state,
    pressedKeys: [],
    pressedUnknownCodes: [],
  }
}

export function getKeyboardStats(state: KeyboardTestState): KeyboardStats {
  const totalKeys = state.totalLayoutKeys > 0 ? state.totalLayoutKeys : TOTAL_LAYOUT_KEYS
  const testedCount = Math.min(state.testedKeys.length, totalKeys)
  const rawPercent = (testedCount / totalKeys) * 100
  const progressPercent = Math.round(rawPercent * 10) / 10
  return {
    testedCount,
    totalKeys,
    progressPercent,
    activeCount: state.pressedKeys.length + state.pressedUnknownCodes.length,
    totalKeyDowns: state.totalKeyDowns,
    totalKeyUps: state.totalKeyUps,
    unknownCount: state.unknownCount,
    maxSimultaneous: state.maxSimultaneous,
    isComplete: testedCount >= totalKeys,
  }
}

export function formatLastEventSummary(event: NormalizedKeyEvent | null): string {
  if (!event) return ''
  const mods: string[] = []
  if (event.modifiers.ctrlKey) mods.push('Ctrl')
  if (event.modifiers.shiftKey) mods.push('Shift')
  if (event.modifiers.altKey) mods.push('Alt')
  if (event.modifiers.metaKey) mods.push('Meta')
  return [
    `key: ${event.displayKey}`,
    `code: ${event.code || '(empty)'}`,
    `keyCode: ${event.keyCode} (${event.hexCode})`,
    `which: ${event.which}`,
    `location: ${event.location}`,
    `category: ${event.category}`,
    `modifiers: ${mods.length ? mods.join('+') : 'None'}`,
  ].join(' | ')
}

export const KEYCODE_REFERENCE: KeyCodeReferenceItem[] = [
  { name: '退格 Backspace', enName: 'Backspace', jaName: 'バックスペース', code: 'Backspace', keyCode: 8, category: 'editing' },
  { name: '制表键 Tab', enName: 'Tab', jaName: 'タブ', code: 'Tab', keyCode: 9, category: 'editing' },
  { name: '回车 Enter', enName: 'Enter', jaName: 'エンター', code: 'Enter', keyCode: 13, category: 'editing' },
  { name: '左 Shift', enName: 'Left Shift', jaName: '左 Shift', code: 'ShiftLeft', keyCode: 16, category: 'modifier' },
  { name: '左 Ctrl', enName: 'Left Control', jaName: '左 Ctrl', code: 'ControlLeft', keyCode: 17, category: 'modifier' },
  { name: '左 Alt', enName: 'Left Alt', jaName: '左 Alt', code: 'AltLeft', keyCode: 18, category: 'modifier' },
  { name: '暂停 Pause', enName: 'Pause / Break', jaName: 'ポーズ', code: 'Pause', keyCode: 19, category: 'system' },
  { name: '大写锁定 CapsLock', enName: 'Caps Lock', jaName: 'Caps Lock', code: 'CapsLock', keyCode: 20, category: 'lock' },
  { name: '退出 Escape', enName: 'Escape', jaName: 'エスケープ', code: 'Escape', keyCode: 27, category: 'system' },
  { name: '空格 Space', enName: 'Space', jaName: 'スペース', code: 'Space', keyCode: 32, category: 'editing' },
  { name: '上翻页 PageUp', enName: 'Page Up', jaName: 'Page Up', code: 'PageUp', keyCode: 33, category: 'navigation' },
  { name: '下翻页 PageDown', enName: 'Page Down', jaName: 'Page Down', code: 'PageDown', keyCode: 34, category: 'navigation' },
  { name: '行尾 End', enName: 'End', jaName: 'End', code: 'End', keyCode: 35, category: 'navigation' },
  { name: '行首 Home', enName: 'Home', jaName: 'Home', code: 'Home', keyCode: 36, category: 'navigation' },
  { name: '左方向键 ←', enName: 'Arrow Left', jaName: '左矢印', code: 'ArrowLeft', keyCode: 37, category: 'navigation' },
  { name: '上方向键 ↑', enName: 'Arrow Up', jaName: '上矢印', code: 'ArrowUp', keyCode: 38, category: 'navigation' },
  { name: '右方向键 →', enName: 'Arrow Right', jaName: '右矢印', code: 'ArrowRight', keyCode: 39, category: 'navigation' },
  { name: '下方向键 ↓', enName: 'Arrow Down', jaName: '下矢印', code: 'ArrowDown', keyCode: 40, category: 'navigation' },
  { name: '插入 Insert', enName: 'Insert', jaName: 'Insert', code: 'Insert', keyCode: 45, category: 'navigation' },
  { name: '删除 Delete', enName: 'Delete', jaName: 'Delete', code: 'Delete', keyCode: 46, category: 'editing' },
  { name: '数字 0', enName: 'Digit 0', jaName: '数字 0', code: 'Digit0', keyCode: 48, category: 'digit' },
  { name: '数字 9', enName: 'Digit 9', jaName: '数字 9', code: 'Digit9', keyCode: 57, category: 'digit' },
  { name: '字母 A', enName: 'Letter A', jaName: '文字 A', code: 'KeyA', keyCode: 65, category: 'letter' },
  { name: '字母 Z', enName: 'Letter Z', jaName: '文字 Z', code: 'KeyZ', keyCode: 90, category: 'letter' },
  { name: '左 Meta (Win/Cmd)', enName: 'Left Meta (Win/Cmd)', jaName: '左 Meta (Win/Cmd)', code: 'MetaLeft', keyCode: 91, category: 'modifier' },
  { name: '菜单键 ContextMenu', enName: 'Context Menu', jaName: 'コンテキストメニュー', code: 'ContextMenu', keyCode: 93, category: 'system' },
  { name: '小键盘 0', enName: 'Numpad 0', jaName: 'テンキー 0', code: 'Numpad0', keyCode: 96, category: 'numpad' },
  { name: '功能键 F1', enName: 'Function F1', jaName: 'ファンクション F1', code: 'F1', keyCode: 112, category: 'function' },
  { name: '功能键 F5', enName: 'Function F5', jaName: 'ファンクション F5', code: 'F5', keyCode: 116, category: 'function' },
  { name: '功能键 F12', enName: 'Function F12', jaName: 'ファンクション F12', code: 'F12', keyCode: 123, category: 'function' },
  { name: '小键盘锁定 NumLock', enName: 'Num Lock', jaName: 'Num Lock', code: 'NumLock', keyCode: 144, category: 'lock' },
  { name: '滚动锁定 ScrollLock', enName: 'Scroll Lock', jaName: 'Scroll Lock', code: 'ScrollLock', keyCode: 145, category: 'lock' },
]
