import type { Language } from './i18n'

export type TimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year'

export const TIME_UNITS: readonly TimeUnit[] = [
  'second',
  'minute',
  'hour',
  'day',
  'week',
  'month',
  'year',
]

export const HOURS_PER_STANDARD_DAY = 24
export const HOURS_PER_WORKDAY = 8
export const DAYS_PER_WEEK = 7
export const DAYS_PER_MONTH = 30
export const DAYS_PER_YEAR = 365
export const MAX_TOTAL_SECONDS = 1e15

export type TimeConverterErrorCode = 'empty' | 'invalid_number' | 'negative' | 'too_large'

export interface TimeConversionOptions {
  workdayMode?: boolean
}

export interface TimeUnitEntry {
  unit: TimeUnit
  value: number
  formatted: string
  secondsPerUnit: number
}

export interface SmartDurationPart {
  unit: TimeUnit
  value: number
  formatted: string
}

export interface SmartDurationResult {
  bestUnit: TimeUnit
  bestValue: number
  bestFormatted: string
  bestText: string
  compoundParts: SmartDurationPart[]
  compoundText: string
}

export interface TimeConversionSuccess {
  ok: true
  inputValue: number
  fromUnit: TimeUnit
  workdayMode: boolean
  totalSeconds: number
  units: Record<TimeUnit, TimeUnitEntry>
  entries: TimeUnitEntry[]
  smart: SmartDurationResult
}

export interface TimeConversionError {
  ok: false
  error: TimeConverterErrorCode
}

export type TimeConversionResult = TimeConversionSuccess | TimeConversionError

export interface TimePreset {
  id: string
  value: string
  unit: TimeUnit
}

export const TIME_PRESETS: readonly TimePreset[] = [
  { id: '15m', value: '15', unit: 'minute' },
  { id: '90m', value: '90', unit: 'minute' },
  { id: '8h', value: '8', unit: 'hour' },
  { id: '24h', value: '24', unit: 'hour' },
  { id: '40h', value: '40', unit: 'hour' },
  { id: '1w', value: '1', unit: 'week' },
  { id: '30d', value: '30', unit: 'day' },
  { id: '365d', value: '365', unit: 'day' },
]

const STRICT_NUMERIC_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/

const UNIT_LABELS: Record<Language, Record<TimeUnit, { singular: string; plural: string; short: string }>> = {
  'zh-CN': {
    second: { singular: '秒', plural: '秒', short: 's' },
    minute: { singular: '分钟', plural: '分钟', short: 'min' },
    hour: { singular: '小时', plural: '小时', short: 'h' },
    day: { singular: '天', plural: '天', short: 'd' },
    week: { singular: '周', plural: '周', short: 'wk' },
    month: { singular: '个月', plural: '个月', short: 'mo' },
    year: { singular: '年', plural: '年', short: 'yr' },
  },
  'en-US': {
    second: { singular: 'second', plural: 'seconds', short: 's' },
    minute: { singular: 'minute', plural: 'minutes', short: 'min' },
    hour: { singular: 'hour', plural: 'hours', short: 'h' },
    day: { singular: 'day', plural: 'days', short: 'd' },
    week: { singular: 'week', plural: 'weeks', short: 'wk' },
    month: { singular: 'month', plural: 'months', short: 'mo' },
    year: { singular: 'year', plural: 'years', short: 'yr' },
  },
  'ja-JP': {
    second: { singular: '秒', plural: '秒', short: 's' },
    minute: { singular: '分', plural: '分', short: 'min' },
    hour: { singular: '時間', plural: '時間', short: 'h' },
    day: { singular: '日', plural: '日', short: 'd' },
    week: { singular: '週間', plural: '週間', short: 'wk' },
    month: { singular: 'ヶ月', plural: 'ヶ月', short: 'mo' },
    year: { singular: '年', plural: '年', short: 'yr' },
  },
}

export function getUnitSeconds(unit: TimeUnit, workdayMode = false): number {
  const hoursPerDay = workdayMode ? HOURS_PER_WORKDAY : HOURS_PER_STANDARD_DAY
  const secondsPerDay = hoursPerDay * 3600

  switch (unit) {
    case 'second':
      return 1
    case 'minute':
      return 60
    case 'hour':
      return 3600
    case 'day':
      return secondsPerDay
    case 'week':
      return DAYS_PER_WEEK * secondsPerDay
    case 'month':
      return DAYS_PER_MONTH * secondsPerDay
    case 'year':
      return DAYS_PER_YEAR * secondsPerDay
  }
}

export function formatTimeNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  if (Math.abs(value) < 1e-12) return '0'

  const rounded = Number(value.toPrecision(12))
  const abs = Math.abs(rounded)

  // Render normal decimal range without scientific notation or trailing zeroes
  if (abs >= 1e-7 && abs < 1e12) {
    const fixed = Number(rounded.toPrecision(10))
    const str = fixed.toString()
    if (!str.includes('e') && !str.includes('E')) {
      return str
    }
    // Convert small scientific notation like 1.157407407e-5 into fixed decimal
    if (abs < 1) {
      const decimals = Math.min(12, Math.max(1, Math.ceil(-Math.log10(abs)) + 6))
      return fixed.toFixed(decimals).replace(/\.?0+$/, '')
    }
  }

  return Number(rounded.toPrecision(8)).toString()
}

export function getUnitLabel(unit: TimeUnit, value: number, language: Language = 'zh-CN'): string {
  const dict = UNIT_LABELS[language] ?? UNIT_LABELS['zh-CN']
  const item = dict[unit]
  return Math.abs(value) === 1 ? item.singular : item.plural
}

export function parseTimeInput(
  raw: string | number
): { ok: true; value: number } | { ok: false; error: TimeConverterErrorCode } {
  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) return { ok: false, error: 'invalid_number' }
    if (!Number.isFinite(raw)) return { ok: false, error: 'too_large' }
    if (raw < 0) return { ok: false, error: 'negative' }
    return { ok: true, value: raw }
  }

  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, error: 'empty' }

  if (!STRICT_NUMERIC_RE.test(trimmed)) {
    return { ok: false, error: 'invalid_number' }
  }

  const num = Number(trimmed)
  if (Number.isNaN(num)) return { ok: false, error: 'invalid_number' }
  if (!Number.isFinite(num)) return { ok: false, error: 'too_large' }
  if (num < 0) return { ok: false, error: 'negative' }

  return { ok: true, value: num === 0 ? 0 : num }
}

export function formatSmartDuration(
  totalSeconds: number,
  options?: TimeConversionOptions & { language?: Language }
): SmartDurationResult {
  const workdayMode = Boolean(options?.workdayMode)
  const language: Language = options?.language ?? 'zh-CN'

  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    const label = getUnitLabel('second', 0, language)
    const zeroText = `0 ${label}`
    return {
      bestUnit: 'second',
      bestValue: 0,
      bestFormatted: '0',
      bestText: zeroText,
      compoundParts: [{ unit: 'second', value: 0, formatted: '0' }],
      compoundText: zeroText,
    }
  }

  // Pick largest unit whose converted value >= 1 (fallback to seconds for sub-second durations)
  let bestUnit: TimeUnit = 'second'
  for (let i = TIME_UNITS.length - 1; i >= 0; i--) {
    const candidate = TIME_UNITS[i]
    const unitSec = getUnitSeconds(candidate, workdayMode)
    if (totalSeconds / unitSec >= 1 - 1e-12) {
      bestUnit = candidate
      break
    }
  }

  const bestValue = totalSeconds / getUnitSeconds(bestUnit, workdayMode)
  const bestFormatted = formatTimeNumber(bestValue)
  const bestLabel = getUnitLabel(bestUnit, Number(bestFormatted), language)
  const bestText = `${bestFormatted} ${bestLabel}`

  // Decompose into compound units from largest to smallest
  const compoundParts: SmartDurationPart[] = []
  let remaining = totalSeconds

  for (let i = TIME_UNITS.length - 1; i >= 1; i--) {
    const u = TIME_UNITS[i]
    const unitSec = getUnitSeconds(u, workdayMode)
    const count = Math.floor((remaining + 1e-9) / unitSec)
    if (count > 0) {
      compoundParts.push({
        unit: u,
        value: count,
        formatted: String(count),
      })
      remaining = Math.max(0, remaining - count * unitSec)
    }
  }

  // Handle remainder in seconds (including fractional seconds)
  const cleanRem = Number(remaining.toPrecision(10))
  if (cleanRem >= 1e-9 || compoundParts.length === 0) {
    const secFormatted = formatTimeNumber(cleanRem)
    compoundParts.push({
      unit: 'second',
      value: Number(secFormatted),
      formatted: secFormatted,
    })
  }

  const sep = language === 'ja-JP' ? ' ' : ' '
  const compoundText = compoundParts
    .map(p => `${p.formatted} ${getUnitLabel(p.unit, p.value, language)}`)
    .join(sep)

  return {
    bestUnit,
    bestValue,
    bestFormatted,
    bestText,
    compoundParts,
    compoundText,
  }
}

export function convertToAllTimeUnits(
  rawValue: string | number,
  fromUnit: TimeUnit,
  options?: TimeConversionOptions & { language?: Language }
): TimeConversionResult {
  const workdayMode = Boolean(options?.workdayMode)
  const language: Language = options?.language ?? 'zh-CN'

  const parsed = parseTimeInput(rawValue)
  if ('error' in parsed) return { ok: false, error: parsed.error }

  const fromSec = getUnitSeconds(fromUnit, workdayMode)
  const totalSeconds = parsed.value * fromSec

  if (!Number.isFinite(totalSeconds) || totalSeconds > MAX_TOTAL_SECONDS) {
    return { ok: false, error: 'too_large' }
  }

  const entries: TimeUnitEntry[] = TIME_UNITS.map(unit => {
    const secondsPerUnit = getUnitSeconds(unit, workdayMode)
    const val = totalSeconds / secondsPerUnit
    return {
      unit,
      value: val,
      formatted: formatTimeNumber(val),
      secondsPerUnit,
    }
  })

  const units = entries.reduce((acc, entry) => {
    acc[entry.unit] = entry
    return acc
  }, {} as Record<TimeUnit, TimeUnitEntry>)

  const smart = formatSmartDuration(totalSeconds, { workdayMode, language })

  return {
    ok: true,
    inputValue: parsed.value,
    fromUnit,
    workdayMode,
    totalSeconds,
    units,
    entries,
    smart,
  }
}

export function convertTimeUnit(
  rawValue: string | number,
  fromUnit: TimeUnit,
  toUnit: TimeUnit,
  options?: TimeConversionOptions
): { ok: true; value: number; formatted: string } | TimeConversionError {
  const res = convertToAllTimeUnits(rawValue, fromUnit, options)
  if ('error' in res) return { ok: false, error: res.error }
  const target = res.units[toUnit]
  return {
    ok: true,
    value: target.value,
    formatted: target.formatted,
  }
}
