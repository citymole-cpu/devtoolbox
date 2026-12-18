export type DiscordTimestampStyle = 't' | 'T' | 'd' | 'D' | 'f' | 'F' | 'R'

export type DiscordTimestampLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type UnixInputUnit = 'auto' | 's' | 'ms'

export type DiscordTimestampErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_DATETIME_FORMAT'
  | 'INVALID_CALENDAR_DATE'
  | 'INVALID_UNIX_TIMESTAMP'
  | 'OUT_OF_RANGE'

export interface DiscordTimestampEntry {
  style: DiscordTimestampStyle
  code: string
  preview: string
}

export interface ParsedTimestampSuccess {
  ok: true
  unixSeconds: number
  unixMilliseconds: number
  date: Date
  detectedUnit?: 's' | 'ms'
}

export interface ParsedTimestampFailure {
  ok: false
  errorCode: DiscordTimestampErrorCode
}

export type ParsedTimestampResult = ParsedTimestampSuccess | ParsedTimestampFailure

export interface GenerateTimestampsOptions {
  locale?: DiscordTimestampLocale
  nowMs?: number
  timeZone?: string
}

export interface GenerateTimestampsSuccess {
  ok: true
  unixSeconds: number
  unixMilliseconds: number
  isoString: string
  entries: DiscordTimestampEntry[]
}

export type GenerateTimestampsResult = GenerateTimestampsSuccess | ParsedTimestampFailure

export const DISCORD_TIMESTAMP_STYLES: readonly DiscordTimestampStyle[] = [
  't',
  'T',
  'd',
  'D',
  'f',
  'F',
  'R',
] as const

// JS Date valid range in milliseconds is ±8.64e15 (±100,000,000 days around epoch)
export const MAX_UNIX_MS = 8_640_000_000_000_000
export const MAX_UNIX_SECONDS = 8_640_000_000_000

const pad2 = (n: number): string => String(n).padStart(2, '0')

export function formatDateTimeLocalInput(date: Date): string {
  const year = date.getFullYear()
  if (year < 0 || year > 9999) {
    return ''
  }
  const yyyy = String(year).padStart(4, '0')
  return `${yyyy}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

export function getLocalUtcOffsetLabel(date: Date): string {
  const offsetMin = -date.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  return `UTC${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`
}

/**
 * Parse a `datetime-local` string (`YYYY-MM-DDTHH:mm` or `YYYY-MM-DDTHH:mm:ss`)
 * in the local timezone, validating strict calendar bounds (e.g. rejects 2026-02-30).
 */
export function parseDateTimeLocal(input: string): ParsedTimestampResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) {
    return { ok: false, errorCode: 'INVALID_DATETIME_FORMAT' }
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = match[6] ? Number(match[6]) : 0

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return { ok: false, errorCode: 'INVALID_CALENDAR_DATE' }
  }

  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(hour, minute, second, 0)

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute ||
    date.getSeconds() !== second
  ) {
    return { ok: false, errorCode: 'INVALID_CALENDAR_DATE' }
  }

  const ms = date.getTime()
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_UNIX_MS) {
    return { ok: false, errorCode: 'OUT_OF_RANGE' }
  }

  return {
    ok: true,
    unixSeconds: Math.floor(ms / 1000),
    unixMilliseconds: ms,
    date,
  }
}

/**
 * Parse a Unix timestamp string in seconds or milliseconds (supports optional
 * leading +/- sign; in `auto` mode, |value| >= 1e11 is treated as milliseconds).
 */
export function parseUnixTimestamp(
  input: string,
  unitMode: UnixInputUnit = 'auto',
): ParsedTimestampResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  if (!/^[+-]?\d+$/.test(trimmed)) {
    return { ok: false, errorCode: 'INVALID_UNIX_TIMESTAMP' }
  }

  const numeric = Number(trimmed)
  if (!Number.isFinite(numeric) || !Number.isSafeInteger(numeric)) {
    return { ok: false, errorCode: 'OUT_OF_RANGE' }
  }

  const detectedUnit: 's' | 'ms' =
    unitMode === 'auto' ? (Math.abs(numeric) >= 1e11 ? 'ms' : 's') : unitMode

  let unixMilliseconds: number
  let unixSeconds: number

  if (detectedUnit === 'ms') {
    if (Math.abs(numeric) > MAX_UNIX_MS) {
      return { ok: false, errorCode: 'OUT_OF_RANGE' }
    }
    unixMilliseconds = numeric
    unixSeconds = Math.floor(numeric / 1000)
  } else {
    if (Math.abs(numeric) > MAX_UNIX_SECONDS) {
      return { ok: false, errorCode: 'OUT_OF_RANGE' }
    }
    unixSeconds = numeric
    unixMilliseconds = numeric * 1000
  }

  const date = new Date(unixMilliseconds)
  if (Number.isNaN(date.getTime())) {
    return { ok: false, errorCode: 'OUT_OF_RANGE' }
  }

  return {
    ok: true,
    unixSeconds,
    unixMilliseconds,
    date,
    detectedUnit,
  }
}

export function formatDiscordRelativeTime(
  targetUnixSeconds: number,
  nowMs: number,
  locale: DiscordTimestampLocale = 'zh-CN',
): string {
  const diffSec = Math.round(targetUnixSeconds - nowMs / 1000)
  const absSec = Math.abs(diffSec)

  const formatWithUnit = (value: number, unit: Intl.RelativeTimeFormatUnit): string => {
    if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
      return rtf.format(value, unit)
    }
    if (value === 0) return 'now'
    return value > 0 ? `in ${value} ${unit}` : `${Math.abs(value)} ${unit} ago`
  }

  if (absSec === 0) {
    return formatWithUnit(0, 'second')
  }
  if (absSec < 60) {
    return formatWithUnit(diffSec, 'second')
  }
  if (absSec < 3600) {
    return formatWithUnit(Math.round(diffSec / 60), 'minute')
  }
  if (absSec < 86400) {
    return formatWithUnit(Math.round(diffSec / 3600), 'hour')
  }
  if (absSec < 2_592_000) {
    return formatWithUnit(Math.round(diffSec / 86400), 'day')
  }
  if (absSec < 31_536_000) {
    return formatWithUnit(Math.round(diffSec / 2_592_000), 'month')
  }
  return formatWithUnit(Math.round(diffSec / 31_536_000), 'year')
}

export function formatDiscordPreview(
  unixSeconds: number,
  style: DiscordTimestampStyle,
  options: GenerateTimestampsOptions = {},
): string {
  const locale = options.locale ?? 'zh-CN'
  const nowMs = options.nowMs ?? Date.now()
  const timeZone = options.timeZone

  if (style === 'R') {
    return formatDiscordRelativeTime(unixSeconds, nowMs, locale)
  }

  const date = new Date(unixSeconds * 1000)
  const base: Intl.DateTimeFormatOptions = timeZone ? { timeZone } : {}

  switch (style) {
    case 't':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        timeStyle: 'short',
      }).format(date)
    case 'T':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        timeStyle: 'medium',
      }).format(date)
    case 'd':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        dateStyle: 'short',
      }).format(date)
    case 'D':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        dateStyle: 'long',
      }).format(date)
    case 'f':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        dateStyle: 'long',
        timeStyle: 'short',
      }).format(date)
    case 'F':
      return new Intl.DateTimeFormat(locale, {
        ...base,
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(date)
  }
}

export function generateDiscordTimestamps(
  unixSeconds: number,
  options: GenerateTimestampsOptions = {},
): GenerateTimestampsResult {
  if (!Number.isFinite(unixSeconds) || !Number.isInteger(unixSeconds)) {
    return { ok: false, errorCode: 'INVALID_UNIX_TIMESTAMP' }
  }
  if (Math.abs(unixSeconds) > MAX_UNIX_SECONDS) {
    return { ok: false, errorCode: 'OUT_OF_RANGE' }
  }

  const unixMilliseconds = unixSeconds * 1000
  const date = new Date(unixMilliseconds)
  if (Number.isNaN(date.getTime())) {
    return { ok: false, errorCode: 'OUT_OF_RANGE' }
  }

  const entries: DiscordTimestampEntry[] = DISCORD_TIMESTAMP_STYLES.map((style) => ({
    style,
    code: `<t:${unixSeconds}:${style}>`,
    preview: formatDiscordPreview(unixSeconds, style, options),
  }))

  return {
    ok: true,
    unixSeconds,
    unixMilliseconds,
    isoString: date.toISOString(),
    entries,
  }
}
