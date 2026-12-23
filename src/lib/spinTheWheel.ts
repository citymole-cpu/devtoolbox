export const MIN_WHEEL_ITEMS = 2
export const MAX_WHEEL_ITEMS = 100
export const MAX_HISTORY_ITEMS = 200
export const DEFAULT_MIN_TURNS = 5
export const DEFAULT_MAX_TURNS = 7
export const DEFAULT_SPIN_DURATION_MS = 4200

export type WheelErrorCode = 'empty' | 'too_few' | 'too_many'

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export interface ParseWheelOptionsConfig {
  deduplicate?: boolean
  minItems?: number
  maxItems?: number
}

export interface ParseWheelOptionsResult {
  ok: boolean
  items: string[]
  rawCount: number
  removedEmpty: number
  removedDuplicates: number
  minItems: number
  maxItems: number
  error: WheelErrorCode | null
}

export interface WheelSector {
  index: number
  label: string
  startAngle: number
  endAngle: number
  midAngle: number
  sweepAngle: number
  color: string
}

export interface SpinPlanOptions {
  /** Random source for choosing the winning sector, must return a number in [0, 1). */
  rng?: () => number
  /** Random source for landing offset within the winning sector, must return a number in [0, 1). */
  landingRng?: () => number
  /** Random source for extra full turns, must return a number in [0, 1). */
  turnsRng?: () => number
  minTurns?: number
  maxTurns?: number
  durationMs?: number
}

export interface SpinPlan {
  winnerIndex: number
  winnerLabel: string
  startRotation: number
  targetRotation: number
  deltaAngle: number
  pointerAngleOnWheel: number
  fullTurns: number
  durationMs: number
}

export interface WheelHistoryEntry {
  id: string
  label: string
  index: number
  round: number
  timestamp: number
  remainingCountAfter: number
  removedAfterPick: boolean
}

export interface WheelPreset {
  id: string
  label: Record<SupportedLocale, string>
  items: Record<SupportedLocale, string[]>
}

export const WHEEL_COLORS: readonly string[] = [
  '#2563eb', // blue-600
  '#e11d48', // rose-600
  '#059669', // emerald-600
  '#d97706', // amber-600
  '#7c3aed', // violet-600
  '#0891b2', // cyan-600
  '#ea580c', // orange-600
  '#db2777', // pink-600
  '#4f46e5', // indigo-600
  '#65a30d', // lime-600
  '#0d9488', // teal-600
  '#c026d3', // fuchsia-600
  '#dc2626', // red-600
  '#0284c7', // sky-600
  '#9333ea', // purple-600
  '#ca8a04', // yellow-600
]

export const WHEEL_PRESETS: readonly WheelPreset[] = [
  {
    id: 'lunch',
    label: {
      'zh-CN': '今天吃什么',
      'en-US': 'What to Eat',
      'ja-JP': '今日のランチ',
    },
    items: {
      'zh-CN': ['火锅', '拉面', '寿司', '麻辣烫', '炒饭', '烤肉', '汉堡', '轻食沙拉'],
      'en-US': ['Ramen', 'Sushi', 'Tacos', 'Pizza', 'Burger', 'Salad Bowl', 'Curry', 'Pasta'],
      'ja-JP': ['ラーメン', '寿司', 'カレー', '定食', 'パスタ', 'ハンバーガー', 'うどん', '焼肉'],
    },
  },
  {
    id: 'who-does-it',
    label: {
      'zh-CN': '谁来做',
      'en-US': 'Who Does It',
      'ja-JP': '担当決め',
    },
    items: {
      'zh-CN': ['张三', '李四', '王五', '赵六', '钱七', '孙八'],
      'en-US': ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank'],
      'ja-JP': ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺'],
    },
  },
  {
    id: 'team-activity',
    label: {
      'zh-CN': '团建活动',
      'en-US': 'Team Activity',
      'ja-JP': 'チーム企画',
    },
    items: {
      'zh-CN': ['剧本杀', '密室逃脱', '桌游', '露营', '羽毛球', 'KTV'],
      'en-US': ['Board Games', 'Bowling', 'Escape Room', 'Karaoke', 'Hiking', 'Trivia Night'],
      'ja-JP': ['ボードゲーム', 'ボウリング', '謎解き', 'カラオケ', 'BBQ', 'クイズ大会'],
    },
  },
  {
    id: 'yes-no',
    label: {
      'zh-CN': '做不做',
      'en-US': 'Yes or No',
      'ja-JP': 'やる・やらない',
    },
    items: {
      'zh-CN': ['做！立刻开始', '再等等', '不做', '换个方案'],
      'en-US': ['Yes! Do It', 'Wait a Bit', 'No', 'Try Another Plan'],
      'ja-JP': ['やる！今すぐ', 'もう少し待つ', 'やらない', '別の案にする'],
    },
  },
]

/**
 * Normalize any finite angle in degrees into [0, 360).
 */
export function normalizeAngle(angleDeg: number): number {
  if (!Number.isFinite(angleDeg)) {
    throw new RangeError('Angle must be a finite number')
  }
  const mod = angleDeg % 360
  return mod < 0 ? mod + 360 : mod === 0 ? 0 : mod
}

/**
 * Parse newline-delimited wheel options, trimming whitespace, removing blank lines,
 * optionally deduplicating, and validating count bounds.
 */
export function parseWheelOptions(
  input: string,
  config: ParseWheelOptionsConfig = {}
): ParseWheelOptionsResult {
  const deduplicate = config.deduplicate ?? false
  const minItems = config.minItems ?? MIN_WHEEL_ITEMS
  const maxItems = config.maxItems ?? MAX_WHEEL_ITEMS

  if (typeof input !== 'string') {
    throw new TypeError('Input must be a string')
  }
  if (!Number.isInteger(minItems) || minItems < 1) {
    throw new RangeError('minItems must be a positive integer')
  }
  if (!Number.isInteger(maxItems) || maxItems < minItems) {
    throw new RangeError('maxItems must be an integer >= minItems')
  }

  const lines = input.split(/\r?\n/)
  let removedEmpty = 0
  let removedDuplicates = 0
  const trimmed: string[] = []

  for (const line of lines) {
    const clean = line.trim()
    if (!clean) {
      removedEmpty += 1
      continue
    }
    trimmed.push(clean)
  }

  let items: string[]
  if (deduplicate) {
    const seen = new Set<string>()
    items = []
    for (const item of trimmed) {
      if (seen.has(item)) {
        removedDuplicates += 1
        continue
      }
      seen.add(item)
      items.push(item)
    }
  } else {
    items = trimmed
  }

  let error: WheelErrorCode | null = null
  if (items.length === 0) {
    error = 'empty'
  } else if (items.length < minItems) {
    error = 'too_few'
  } else if (items.length > maxItems) {
    error = 'too_many'
  }

  return {
    ok: error === null,
    items,
    rawCount: trimmed.length,
    removedEmpty,
    removedDuplicates,
    minItems,
    maxItems,
    error,
  }
}

/**
 * Assign a high-contrast sector color, preventing adjacent wrap-around collision
 * between the last sector and the first sector.
 */
export function getSectorColor(index: number, total: number): string {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError('index must be a non-negative integer')
  }
  if (!Number.isInteger(total) || total < 1) {
    throw new RangeError('total must be a positive integer')
  }
  const paletteSize = WHEEL_COLORS.length
  const colorIdx = index % paletteSize
  // If the last sector would wrap onto the same color as sector 0, shift it.
  if (total > 1 && index === total - 1 && colorIdx === 0) {
    return WHEEL_COLORS[Math.min(5, paletteSize - 1)]
  }
  return WHEEL_COLORS[colorIdx]
}

/**
 * Build equal-angle wheel sectors.
 * Coordinate convention: 0° is 12 o'clock (top pointer), increasing clockwise.
 */
export function buildWheelSectors(items: readonly string[]): WheelSector[] {
  const n = items.length
  if (n < 1) {
    throw new RangeError('Cannot build sectors for an empty list')
  }
  const sweepAngle = 360 / n
  return items.map((label, index) => {
    const startAngle = index * sweepAngle
    const endAngle = (index + 1) * sweepAngle
    const midAngle = startAngle + sweepAngle / 2
    return {
      index,
      label,
      startAngle,
      endAngle,
      midAngle,
      sweepAngle,
      color: getSectorColor(index, n),
    }
  })
}

/**
 * Determine which sector index covers a local wheel angle in [0, 360).
 * Sector i covers [i * sweep, (i + 1) * sweep).
 */
export function getWinnerIndexAtLocalAngle(localAngleDeg: number, count: number): number {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('count must be a positive integer')
  }
  const normalized = normalizeAngle(localAngleDeg)
  const sweep = 360 / count
  const index = Math.floor(normalized / sweep)
  return index >= count ? 0 : index
}

/**
 * Determine which sector index sits beneath the fixed 12 o'clock pointer
 * when the wheel has been rotated clockwise by rotationDeg degrees.
 */
export function getWinnerIndexAtRotation(rotationDeg: number, count: number): number {
  const localAngle = normalizeAngle(-rotationDeg)
  return getWinnerIndexAtLocalAngle(localAngle, count)
}

function validateUnitRandom(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`${label} must return a finite number in [0, 1)`)
  }
  return value
}

/**
 * Plan a spin animation that lands strictly inside the chosen winning sector.
 * Guarantees: getWinnerIndexAtRotation(plan.targetRotation, items.length) === plan.winnerIndex.
 */
export function computeSpinPlan(
  items: readonly string[],
  currentRotationDeg: number,
  options: SpinPlanOptions = {}
): SpinPlan {
  const n = items.length
  if (n < MIN_WHEEL_ITEMS) {
    throw new RangeError(`At least ${MIN_WHEEL_ITEMS} options are required to spin`)
  }
  if (n > MAX_WHEEL_ITEMS) {
    throw new RangeError(`At most ${MAX_WHEEL_ITEMS} options are allowed`)
  }
  if (!Number.isFinite(currentRotationDeg)) {
    throw new RangeError('currentRotationDeg must be a finite number')
  }

  const rng = options.rng ?? Math.random
  const landingRng = options.landingRng ?? rng
  const turnsRng = options.turnsRng ?? rng
  const minTurns = options.minTurns ?? DEFAULT_MIN_TURNS
  const maxTurns = options.maxTurns ?? DEFAULT_MAX_TURNS
  const durationMs = options.durationMs ?? DEFAULT_SPIN_DURATION_MS

  if (!Number.isInteger(minTurns) || minTurns < 0) {
    throw new RangeError('minTurns must be a non-negative integer')
  }
  if (!Number.isInteger(maxTurns) || maxTurns < minTurns) {
    throw new RangeError('maxTurns must be an integer >= minTurns')
  }
  if (!Number.isFinite(durationMs) || durationMs < 0) {
    throw new RangeError('durationMs must be a non-negative finite number')
  }

  const pickRand = validateUnitRandom(rng(), 'rng')
  const landingRand = validateUnitRandom(landingRng(), 'landingRng')
  const turnsRand = validateUnitRandom(turnsRng(), 'turnsRng')

  const winnerIndex = Math.min(n - 1, Math.floor(pickRand * n))
  const sweep = 360 / n

  // Land strictly inside [12%, 88%] of the sector so pointer never rests ambiguously on a divider.
  const margin = 0.12
  const fraction = margin + landingRand * (1 - 2 * margin)
  const pointerAngleOnWheel = (winnerIndex + fraction) * sweep

  const currentMod = normalizeAngle(currentRotationDeg)
  const desiredMod = normalizeAngle(-pointerAngleOnWheel)
  const extraForward = normalizeAngle(desiredMod - currentMod)

  const fullTurns = minTurns + Math.floor(turnsRand * (maxTurns - minTurns + 1))
  const deltaAngle = fullTurns * 360 + extraForward
  const targetRotation = currentRotationDeg + deltaAngle

  return {
    winnerIndex,
    winnerLabel: items[winnerIndex],
    startRotation: currentRotationDeg,
    targetRotation,
    deltaAngle,
    pointerAngleOnWheel,
    fullTurns,
    durationMs,
  }
}

/**
 * Return a new options array with the item at index removed.
 */
export function removeItemAtIndex(items: readonly string[], index: number): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) {
    throw new RangeError('index out of bounds')
  }
  return [...items.slice(0, index), ...items.slice(index + 1)]
}

/**
 * Create a structured spin history record.
 */
export function createHistoryEntry(params: {
  label: string
  index: number
  round: number
  remainingCountAfter: number
  removedAfterPick: boolean
  timestamp?: number
}): WheelHistoryEntry {
  const { label, index, round, remainingCountAfter, removedAfterPick } = params
  if (!Number.isInteger(round) || round < 1) {
    throw new RangeError('round must be a positive integer')
  }
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError('index must be a non-negative integer')
  }
  const timestamp = params.timestamp ?? Date.now()
  return {
    id: `${round}-${timestamp}-${index}`,
    label,
    index,
    round,
    timestamp,
    remainingCountAfter,
    removedAfterPick,
  }
}

/**
 * Smooth ease-out quartic curve for natural wheel deceleration.
 */
export function easeOutQuart(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - clamped, 4)
}

/**
 * Convert clock-angle degrees (0° = top, CW) to SVG Cartesian point.
 */
export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  }
}

/**
 * Generate SVG path data for a pie sector spanning [startAngle, endAngle] clockwise.
 */
export function describeSectorPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const sweep = endAngle - startAngle
  if (sweep >= 359.999) {
    return [
      `M ${cx} ${cy - radius}`,
      `A ${radius} ${radius} 0 1 1 ${cx} ${cy + radius}`,
      `A ${radius} ${radius} 0 1 1 ${cx} ${cy - radius}`,
      'Z',
    ].join(' ')
  }
  const start = polarToCartesian(cx, cy, radius, startAngle)
  const end = polarToCartesian(cx, cy, radius, endAngle)
  const largeArc = sweep > 180 ? 1 : 0
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(4)} ${start.y.toFixed(4)}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(4)} ${end.y.toFixed(4)}`,
    'Z',
  ].join(' ')
}

export function formatItemsToText(items: readonly string[]): string {
  return items.join('\n')
}

export function truncateSectorLabel(label: string, maxLength: number): string {
  if (maxLength <= 1) return label.slice(0, 1)
  if (label.length <= maxLength) return label
  return `${label.slice(0, maxLength - 1)}…`
}

export function formatHistoryForCopy(entries: readonly WheelHistoryEntry[]): string {
  return entries.map(entry => `#${entry.round} ${entry.label}`).join('\n')
}
