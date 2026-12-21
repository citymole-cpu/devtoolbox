export type FileSizeUnit = 'KB' | 'MB' | 'GB' | 'TB'
export type SpeedUnit = 'Kbps' | 'Mbps' | 'Gbps' | 'KB/s' | 'MB/s' | 'GB/s'
export type BaseStandard = 1000 | 1024
export type CalculatorMode = 'time' | 'bandwidth'

export type DownloadCalcErrorCode =
  | 'INVALID_FILE_SIZE'
  | 'NON_POSITIVE_FILE_SIZE'
  | 'INVALID_SPEED'
  | 'NON_POSITIVE_SPEED'
  | 'INVALID_DURATION'
  | 'NON_POSITIVE_DURATION'
  | 'INVALID_EFFICIENCY'
  | 'OVERFLOW'

export interface DownloadCalcError {
  code: DownloadCalcErrorCode
  field: 'fileSize' | 'speed' | 'duration' | 'efficiency'
}

export interface DurationBreakdown {
  totalSeconds: number
  days: number
  hours: number
  minutes: number
  seconds: number
  milliseconds: number
}

export interface SpeedConversions {
  bps: number
  bytesPerSecond: number
  kbps: number
  mbps: number
  gbps: number
  kbPerSec: number
  mbPerSec: number
  gbPerSec: number
}

export interface BandwidthComparisonRow {
  id: string
  mbps: number
  label: string
  speedConversions: SpeedConversions
  duration: DurationBreakdown
}

export interface DownloadTimeResult {
  ok: true
  fileSizeBytes: number
  fileSizeBits: number
  base: BaseStandard
  efficiencyPercent: number
  nominalSpeed: SpeedConversions
  effectiveSpeed: SpeedConversions
  duration: DurationBreakdown
  comparisons: BandwidthComparisonRow[]
}

export interface RequiredBandwidthResult {
  ok: true
  fileSizeBytes: number
  fileSizeBits: number
  base: BaseStandard
  efficiencyPercent: number
  targetDuration: DurationBreakdown
  effectiveSpeed: SpeedConversions
  requiredNominalSpeed: SpeedConversions
}

export interface CalcFailure {
  ok: false
  error: DownloadCalcError
}

export type DownloadTimeOutput = DownloadTimeResult | CalcFailure
export type RequiredBandwidthOutput = RequiredBandwidthResult | CalcFailure

export interface BandwidthTier {
  id: string
  mbps: number
  label: string
}

export const COMMON_BANDWIDTH_TIERS: readonly BandwidthTier[] = [
  { id: '10m', mbps: 10, label: '10 Mbps' },
  { id: '25m', mbps: 25, label: '25 Mbps' },
  { id: '50m', mbps: 50, label: '50 Mbps' },
  { id: '100m', mbps: 100, label: '100 Mbps' },
  { id: '200m', mbps: 200, label: '200 Mbps' },
  { id: '300m', mbps: 300, label: '300 Mbps' },
  { id: '500m', mbps: 500, label: '500 Mbps' },
  { id: '1000m', mbps: 1000, label: '1000 Mbps (1 Gbps)' },
  { id: '2500m', mbps: 2500, label: '2500 Mbps (2.5 Gbps)' },
  { id: '10000m', mbps: 10000, label: '10 Gbps' },
]

export const FILE_SIZE_UNITS: readonly FileSizeUnit[] = ['KB', 'MB', 'GB', 'TB']
export const SPEED_UNITS: readonly SpeedUnit[] = ['Kbps', 'Mbps', 'Gbps', 'KB/s', 'MB/s', 'GB/s']

const FILE_UNIT_POWER: Record<FileSizeUnit, number> = {
  KB: 1,
  MB: 2,
  GB: 3,
  TB: 4,
}

/**
 * Parse a numeric input strictly (rejects empty strings, whitespace-only, NaN, Infinity, non-numeric junk).
 */
export function parseStrictNumber(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null
  }
  const trimmed = raw.trim()
  if (!trimmed) return null
  // Reject partial numeric strings like "12abc" or hex like "0x10"
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return null
  }
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

/**
 * Convert file size to bytes using either SI (1000) or IEC (1024) base.
 */
export function fileSizeToBytes(
  value: number,
  unit: FileSizeUnit,
  base: BaseStandard = 1000
): number {
  const power = FILE_UNIT_POWER[unit]
  return value * Math.pow(base, power)
}

/**
 * Convert a speed value to bits per second (bps).
 * - Network bit-based units (Kbps, Mbps, Gbps) always use SI decimal prefixes (1000).
 * - Byte-based units (KB/s, MB/s, GB/s) use the selected base (1000 or 1024) and 1 Byte = 8 bits.
 */
export function speedToBps(
  value: number,
  unit: SpeedUnit,
  base: BaseStandard = 1000
): number {
  switch (unit) {
    case 'Kbps':
      return value * 1e3
    case 'Mbps':
      return value * 1e6
    case 'Gbps':
      return value * 1e9
    case 'KB/s':
      return value * base * 8
    case 'MB/s':
      return value * Math.pow(base, 2) * 8
    case 'GB/s':
      return value * Math.pow(base, 3) * 8
  }
}

/**
 * Build a complete speed conversion table from bits per second (bps).
 */
export function bpsToSpeedConversions(
  bps: number,
  base: BaseStandard = 1000
): SpeedConversions {
  const bytesPerSecond = bps / 8
  return {
    bps,
    bytesPerSecond,
    kbps: bps / 1e3,
    mbps: bps / 1e6,
    gbps: bps / 1e9,
    kbPerSec: bytesPerSecond / base,
    mbPerSec: bytesPerSecond / Math.pow(base, 2),
    gbPerSec: bytesPerSecond / Math.pow(base, 3),
  }
}

/**
 * Break total seconds into days, hours, minutes, seconds, milliseconds.
 */
export function breakdownDuration(totalSeconds: number): DurationBreakdown {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return {
      totalSeconds: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      milliseconds: 0,
    }
  }

  if (totalSeconds < 1) {
    return {
      totalSeconds,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      milliseconds: Math.round(totalSeconds * 1000),
    }
  }

  // Round to nearest 0.1s for display stability when >= 1s and < 60s, or nearest second when >= 60s
  const wholeTotal = Math.floor(totalSeconds)
  const remainderMs = Math.round((totalSeconds - wholeTotal) * 1000)

  let carrySeconds = wholeTotal
  let milliseconds = remainderMs
  if (milliseconds >= 1000) {
    carrySeconds += 1
    milliseconds = 0
  }

  const days = Math.floor(carrySeconds / 86400)
  const remAfterDays = carrySeconds % 86400
  const hours = Math.floor(remAfterDays / 3600)
  const remAfterHours = remAfterDays % 3600
  const minutes = Math.floor(remAfterHours / 60)
  const seconds = remAfterHours % 60

  return {
    totalSeconds,
    days,
    hours,
    minutes,
    seconds,
    milliseconds,
  }
}

/**
 * Human-readable duration formatter for zh-CN, en-US, ja-JP.
 */
export function formatDuration(
  duration: DurationBreakdown,
  lang: 'zh-CN' | 'en-US' | 'ja-JP' = 'zh-CN'
): string {
  const { totalSeconds, days, hours, minutes, seconds, milliseconds } = duration
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return lang === 'en-US' ? '0 s' : lang === 'ja-JP' ? '0 秒' : '0 秒'
  }

  if (totalSeconds < 0.001) {
    return lang === 'en-US' ? '< 1 ms' : lang === 'ja-JP' ? '1 ms 未満' : '< 1 毫秒'
  }

  if (totalSeconds < 1) {
    const ms = Math.max(1, Math.round(totalSeconds * 1000))
    if (lang === 'en-US') return `${ms} ms`
    if (lang === 'ja-JP') return `${ms} ミリ秒`
    return `${ms} 毫秒`
  }

  if (totalSeconds < 60) {
    const secStr = Number.isInteger(totalSeconds)
      ? String(totalSeconds)
      : totalSeconds.toFixed(2).replace(/\.?0+$/, '')
    if (lang === 'en-US') return `${secStr} s`
    if (lang === 'ja-JP') return `${secStr} 秒`
    return `${secStr} 秒`
  }

  const parts: string[] = []
  const displaySec =
    days === 0 && hours === 0 && milliseconds > 0
      ? Number((seconds + milliseconds / 1000).toFixed(1))
      : seconds + (milliseconds >= 500 && days === 0 && hours === 0 ? 1 : 0)

  // Handle rounding 59.9 -> 60 cleanly when no days/hours
  let adjDays = days
  let adjHours = hours
  let adjMinutes = minutes
  let adjSeconds = displaySec
  if (adjSeconds >= 60) {
    adjSeconds = 0
    adjMinutes += 1
    if (adjMinutes >= 60) {
      adjMinutes = 0
      adjHours += 1
      if (adjHours >= 24) {
        adjHours = 0
        adjDays += 1
      }
    }
  }

  if (lang === 'en-US') {
    if (adjDays > 0) parts.push(`${adjDays}d`)
    if (adjHours > 0) parts.push(`${adjHours}h`)
    if (adjMinutes > 0) parts.push(`${adjMinutes}m`)
    if (adjSeconds > 0 || parts.length === 0) parts.push(`${adjSeconds}s`)
    return parts.join(' ')
  }

  if (lang === 'ja-JP') {
    if (adjDays > 0) parts.push(`${adjDays}日`)
    if (adjHours > 0) parts.push(`${adjHours}時間`)
    if (adjMinutes > 0) parts.push(`${adjMinutes}分`)
    if (adjSeconds > 0 || parts.length === 0) parts.push(`${adjSeconds}秒`)
    return parts.join(' ')
  }

  if (adjDays > 0) parts.push(`${adjDays} 天`)
  if (adjHours > 0) parts.push(`${adjHours} 小时`)
  if (adjMinutes > 0) parts.push(`${adjMinutes} 分`)
  if (adjSeconds > 0 || parts.length === 0) parts.push(`${adjSeconds} 秒`)
  return parts.join(' ')
}

/**
 * Format numeric values cleanly without trailing zeros or scientific noise for normal ranges.
 */
export function formatMetric(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e9 || abs < 1e-4) {
    return value.toExponential(2)
  }
  const decimals = abs >= 100 ? Math.min(maxDecimals, 1) : abs >= 1 ? maxDecimals : Math.max(maxDecimals, 3)
  return Number(value.toFixed(decimals)).toLocaleString('en-US', {
    maximumFractionDigits: decimals,
  })
}

/**
 * Format file size unit label respecting SI (MB/GB/TB) vs IEC (MiB/GiB/TiB) clarity.
 */
export function getFileSizeUnitLabel(unit: FileSizeUnit, base: BaseStandard): string {
  if (base === 1000) return unit
  const iecMap: Record<FileSizeUnit, string> = {
    KB: 'KiB',
    MB: 'MiB',
    GB: 'GiB',
    TB: 'TiB',
  }
  return `${unit} (${iecMap[unit]})`
}

/**
 * Forward mode: Calculate download/upload time from file size & network speed.
 */
export function calculateDownloadTime(params: {
  fileSize: string | number
  fileSizeUnit: FileSizeUnit
  speed: string | number
  speedUnit: SpeedUnit
  base?: BaseStandard
  efficiencyPercent?: string | number
}): DownloadTimeOutput {
  const base: BaseStandard = params.base ?? 1000

  const parsedSize = parseStrictNumber(params.fileSize)
  if (parsedSize === null) {
    return { ok: false, error: { code: 'INVALID_FILE_SIZE', field: 'fileSize' } }
  }
  if (parsedSize <= 0) {
    return { ok: false, error: { code: 'NON_POSITIVE_FILE_SIZE', field: 'fileSize' } }
  }

  const parsedSpeed = parseStrictNumber(params.speed)
  if (parsedSpeed === null) {
    return { ok: false, error: { code: 'INVALID_SPEED', field: 'speed' } }
  }
  if (parsedSpeed <= 0) {
    return { ok: false, error: { code: 'NON_POSITIVE_SPEED', field: 'speed' } }
  }

  const efficiency =
    params.efficiencyPercent === undefined ? 100 : parseStrictNumber(params.efficiencyPercent)
  if (efficiency === null || efficiency <= 0 || efficiency > 100) {
    return { ok: false, error: { code: 'INVALID_EFFICIENCY', field: 'efficiency' } }
  }

  const fileSizeBytes = fileSizeToBytes(parsedSize, params.fileSizeUnit, base)
  const fileSizeBits = fileSizeBytes * 8
  const nominalBps = speedToBps(parsedSpeed, params.speedUnit, base)
  const effectiveBps = nominalBps * (efficiency / 100)

  if (
    !Number.isFinite(fileSizeBytes) ||
    !Number.isFinite(fileSizeBits) ||
    !Number.isFinite(nominalBps) ||
    !Number.isFinite(effectiveBps) ||
    effectiveBps <= 0
  ) {
    return { ok: false, error: { code: 'OVERFLOW', field: 'fileSize' } }
  }

  const totalSeconds = fileSizeBits / effectiveBps
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return { ok: false, error: { code: 'OVERFLOW', field: 'fileSize' } }
  }

  const nominalSpeed = bpsToSpeedConversions(nominalBps, base)
  const effectiveSpeed = bpsToSpeedConversions(effectiveBps, base)
  const duration = breakdownDuration(totalSeconds)

  const comparisons: BandwidthComparisonRow[] = COMMON_BANDWIDTH_TIERS.map(tier => {
    const tierNominalBps = tier.mbps * 1e6
    const tierEffectiveBps = tierNominalBps * (efficiency / 100)
    const tierSeconds = fileSizeBits / tierEffectiveBps
    return {
      id: tier.id,
      mbps: tier.mbps,
      label: tier.label,
      speedConversions: bpsToSpeedConversions(tierEffectiveBps, base),
      duration: breakdownDuration(tierSeconds),
    }
  })

  return {
    ok: true,
    fileSizeBytes,
    fileSizeBits,
    base,
    efficiencyPercent: efficiency,
    nominalSpeed,
    effectiveSpeed,
    duration,
    comparisons,
  }
}

/**
 * Reverse mode: Calculate required bandwidth given file size and target duration.
 */
export function calculateRequiredBandwidth(params: {
  fileSize: string | number
  fileSizeUnit: FileSizeUnit
  days?: string | number
  hours?: string | number
  minutes?: string | number
  seconds?: string | number
  base?: BaseStandard
  efficiencyPercent?: string | number
}): RequiredBandwidthOutput {
  const base: BaseStandard = params.base ?? 1000

  const parsedSize = parseStrictNumber(params.fileSize)
  if (parsedSize === null) {
    return { ok: false, error: { code: 'INVALID_FILE_SIZE', field: 'fileSize' } }
  }
  if (parsedSize <= 0) {
    return { ok: false, error: { code: 'NON_POSITIVE_FILE_SIZE', field: 'fileSize' } }
  }

  const parsePart = (v: string | number | undefined): number | null => {
    if (v === undefined) return 0
    if (typeof v === 'string' && v.trim() === '') return 0
    const n = parseStrictNumber(v)
    if (n === null || n < 0) return null
    return n
  }

  const d = parsePart(params.days)
  const h = parsePart(params.hours)
  const m = parsePart(params.minutes)
  const s = parsePart(params.seconds)

  if (d === null || h === null || m === null || s === null) {
    return { ok: false, error: { code: 'INVALID_DURATION', field: 'duration' } }
  }

  const totalSeconds = d * 86400 + h * 3600 + m * 60 + s
  if (!Number.isFinite(totalSeconds)) {
    return { ok: false, error: { code: 'OVERFLOW', field: 'duration' } }
  }
  if (totalSeconds <= 0) {
    return { ok: false, error: { code: 'NON_POSITIVE_DURATION', field: 'duration' } }
  }

  const efficiency =
    params.efficiencyPercent === undefined ? 100 : parseStrictNumber(params.efficiencyPercent)
  if (efficiency === null || efficiency <= 0 || efficiency > 100) {
    return { ok: false, error: { code: 'INVALID_EFFICIENCY', field: 'efficiency' } }
  }

  const fileSizeBytes = fileSizeToBytes(parsedSize, params.fileSizeUnit, base)
  const fileSizeBits = fileSizeBytes * 8
  const effectiveBps = fileSizeBits / totalSeconds
  const nominalBps = effectiveBps / (efficiency / 100)

  if (
    !Number.isFinite(fileSizeBytes) ||
    !Number.isFinite(fileSizeBits) ||
    !Number.isFinite(effectiveBps) ||
    !Number.isFinite(nominalBps)
  ) {
    return { ok: false, error: { code: 'OVERFLOW', field: 'fileSize' } }
  }

  return {
    ok: true,
    fileSizeBytes,
    fileSizeBits,
    base,
    efficiencyPercent: efficiency,
    targetDuration: breakdownDuration(totalSeconds),
    effectiveSpeed: bpsToSpeedConversions(effectiveBps, base),
    requiredNominalSpeed: bpsToSpeedConversions(nominalBps, base),
  }
}
