export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const

export type DiceSides = (typeof DICE_SIDES)[number]

export const MIN_DICE_COUNT = 1
export const MAX_DICE_COUNT = 10
export const MIN_MODIFIER = -999
export const MAX_MODIFIER = 999
export const MAX_HISTORY_ITEMS = 200

export const D6_UNICODE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'] as const

export type CoinFace = 'heads' | 'tails'
export type RollMode = 'dice' | 'coin'

export type DiceValidationError =
  | 'invalidSides'
  | 'countInvalid'
  | 'countTooLow'
  | 'countTooHigh'
  | 'modifierInvalid'
  | 'modifierTooLow'
  | 'modifierTooHigh'

export interface DiceRollConfig {
  sides: DiceSides
  count: number
  modifier: number
}

export interface DiceValidationResult {
  valid: boolean
  errors: DiceValidationError[]
  clamped: DiceRollConfig
}

export interface RollRecord {
  id: string
  type: RollMode
  sides: DiceSides | 2
  count: number
  modifier: number
  rolls: number[]
  coinFace?: CoinFace
  rawSum: number
  total: number
  timestamp: number
  notation: string
}

export interface RollStats {
  totalRolls: number
  totalDiceRolled: number
  averageTotal: number | null
  averageDie: number | null
  maxTotal: number | null
  minTotal: number | null
  coinFlips: number
  headsCount: number
  tailsCount: number
}

export interface RandomOptions {
  now?: number
  id?: string
  getRandomValues?: (array: Uint32Array) => Uint32Array
}

export interface CopyFormatLabels {
  coinLabel: string
  headsLabel: string
  tailsLabel: string
  totalLabel: string
  rollsLabel: string
  modifierLabel: string
  timeLabel: string
}

/**
 * Generates a cryptographically secure, unbiased integer in [min, max] inclusive
 * using Web Crypto API rejection sampling.
 */
export function secureRandomInt(
  min: number,
  max: number,
  getRandomValues?: (array: Uint32Array) => Uint32Array
): number {
  const low = Math.ceil(min)
  const high = Math.floor(max)
  if (!Number.isFinite(low) || !Number.isFinite(high) || high < low) {
    throw new RangeError(`Invalid random range: [${min}, ${max}]`)
  }
  const range = high - low + 1
  if (range === 1) {
    return low
  }
  if (range > 0x100000000) {
    throw new RangeError(`Range too large for 32-bit uniform sampling: ${range}`)
  }

  const cryptoFn =
    getRandomValues ??
    (typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
      ? (arr: Uint32Array) => globalThis.crypto.getRandomValues(arr)
      : null)

  if (!cryptoFn) {
    throw new Error('Cryptographically secure random generator (crypto.getRandomValues) is unavailable')
  }

  // Rejection sampling threshold prevents modulo bias
  const maxValid = Math.floor(0x100000000 / range) * range
  const buf = new Uint32Array(1)
  while (true) {
    cryptoFn(buf)
    const value = buf[0]
    if (value < maxValid) {
      return low + (value % range)
    }
  }
}

export function isValidDiceSides(sides: number): sides is DiceSides {
  return (DICE_SIDES as readonly number[]).includes(sides)
}

export function sanitizeDiceSides(sides: number): DiceSides {
  return isValidDiceSides(sides) ? sides : 6
}

export function sanitizeDiceCount(count: number): number {
  if (!Number.isFinite(count)) {
    return MIN_DICE_COUNT
  }
  const intCount = Math.trunc(count)
  return Math.min(MAX_DICE_COUNT, Math.max(MIN_DICE_COUNT, intCount))
}

export function sanitizeModifier(modifier: number): number {
  if (!Number.isFinite(modifier)) {
    return 0
  }
  const intMod = Math.trunc(modifier)
  return Math.min(MAX_MODIFIER, Math.max(MIN_MODIFIER, intMod))
}

export function validateDiceConfig(config: {
  sides: number
  count: number
  modifier: number
}): DiceValidationResult {
  const errors: DiceValidationError[] = []

  if (!isValidDiceSides(config.sides)) {
    errors.push('invalidSides')
  }

  if (!Number.isFinite(config.count)) {
    errors.push('countInvalid')
  } else {
    const intCount = Math.trunc(config.count)
    if (intCount < MIN_DICE_COUNT) {
      errors.push('countTooLow')
    } else if (intCount > MAX_DICE_COUNT) {
      errors.push('countTooHigh')
    }
  }

  if (!Number.isFinite(config.modifier)) {
    errors.push('modifierInvalid')
  } else {
    const intMod = Math.trunc(config.modifier)
    if (intMod < MIN_MODIFIER) {
      errors.push('modifierTooLow')
    } else if (intMod > MAX_MODIFIER) {
      errors.push('modifierTooHigh')
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    clamped: {
      sides: sanitizeDiceSides(config.sides),
      count: sanitizeDiceCount(config.count),
      modifier: sanitizeModifier(config.modifier),
    },
  }
}

export function formatDiceNotation(sides: DiceSides, count: number, modifier: number): string {
  const safeCount = sanitizeDiceCount(count)
  const safeMod = sanitizeModifier(modifier)
  const modPart = safeMod > 0 ? `+${safeMod}` : safeMod < 0 ? `${safeMod}` : ''
  return `${safeCount}D${sides}${modPart}`
}

function createRecordId(now: number, getRandomValues?: (array: Uint32Array) => Uint32Array): string {
  const suffix = secureRandomInt(0, 0xffffff, getRandomValues).toString(16).padStart(6, '0')
  return `${now}-${suffix}`
}

export function rollDice(
  config: { sides: number; count: number; modifier: number },
  options: RandomOptions = {}
): RollRecord {
  const sides = sanitizeDiceSides(config.sides)
  const count = sanitizeDiceCount(config.count)
  const modifier = sanitizeModifier(config.modifier)

  const rolls: number[] = []
  let rawSum = 0
  for (let i = 0; i < count; i++) {
    const value = secureRandomInt(1, sides, options.getRandomValues)
    rolls.push(value)
    rawSum += value
  }

  const timestamp = options.now ?? Date.now()
  const id = options.id ?? createRecordId(timestamp, options.getRandomValues)

  return {
    id,
    type: 'dice',
    sides,
    count,
    modifier,
    rolls,
    rawSum,
    total: rawSum + modifier,
    timestamp,
    notation: formatDiceNotation(sides, count, modifier),
  }
}

export function flipCoin(options: RandomOptions = {}): RollRecord {
  const bit = secureRandomInt(0, 1, options.getRandomValues)
  const coinFace: CoinFace = bit === 1 ? 'heads' : 'tails'
  const timestamp = options.now ?? Date.now()
  const id = options.id ?? createRecordId(timestamp, options.getRandomValues)

  return {
    id,
    type: 'coin',
    sides: 2,
    count: 1,
    modifier: 0,
    rolls: [bit],
    coinFace,
    rawSum: bit,
    total: bit,
    timestamp,
    notation: 'COIN',
  }
}

export function appendRollHistory(
  history: RollRecord[],
  record: RollRecord,
  maxItems: number = MAX_HISTORY_ITEMS
): RollRecord[] {
  const cap = Number.isFinite(maxItems) && maxItems > 0 ? Math.trunc(maxItems) : MAX_HISTORY_ITEMS
  return [record, ...history].slice(0, cap)
}

export function clearRollHistory(): RollRecord[] {
  return []
}

export function computeRollStats(history: RollRecord[]): RollStats {
  let totalRolls = 0
  let totalDiceRolled = 0
  let sumOfTotals = 0
  let sumOfAllDice = 0
  let maxTotal: number | null = null
  let minTotal: number | null = null

  let coinFlips = 0
  let headsCount = 0
  let tailsCount = 0

  for (const item of history) {
    if (item.type === 'coin') {
      coinFlips += 1
      if (item.coinFace === 'heads') {
        headsCount += 1
      } else {
        tailsCount += 1
      }
      continue
    }

    totalRolls += 1
    sumOfTotals += item.total
    if (maxTotal === null || item.total > maxTotal) {
      maxTotal = item.total
    }
    if (minTotal === null || item.total < minTotal) {
      minTotal = item.total
    }

    for (const r of item.rolls) {
      totalDiceRolled += 1
      sumOfAllDice += r
    }
  }

  return {
    totalRolls,
    totalDiceRolled,
    averageTotal: totalRolls > 0 ? sumOfTotals / totalRolls : null,
    averageDie: totalDiceRolled > 0 ? sumOfAllDice / totalDiceRolled : null,
    maxTotal,
    minTotal,
    coinFlips,
    headsCount,
    tailsCount,
  }
}

export function getD6Unicode(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    return ''
  }
  return D6_UNICODE[value - 1]
}

export function formatTimestamp(timestamp: number): string {
  const d = new Date(timestamp)
  if (Number.isNaN(d.getTime())) return ''
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

export function formatRecordCopyText(record: RollRecord, labels: CopyFormatLabels): string {
  const timeStr = formatTimestamp(record.timestamp)
  if (record.type === 'coin') {
    const faceText = record.coinFace === 'heads' ? labels.headsLabel : labels.tailsLabel
    return `[${timeStr}] ${labels.coinLabel}: ${faceText}`
  }

  const rollsStr =
    record.sides === 6
      ? record.rolls.map(v => `${getD6Unicode(v)}${v}`).join(', ')
      : record.rolls.join(', ')

  const modStr =
    record.modifier === 0
      ? ''
      : ` (${labels.modifierLabel} ${record.modifier > 0 ? `+${record.modifier}` : record.modifier})`

  return `[${timeStr}] ${record.notation} => ${labels.totalLabel}: ${record.total} | ${labels.rollsLabel}: [${rollsStr}]${modStr}`
}

export function formatHistoryCopyText(history: RollRecord[], labels: CopyFormatLabels): string {
  return history.map(item => formatRecordCopyText(item, labels)).join('\n')
}
