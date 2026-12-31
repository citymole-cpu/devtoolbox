export type BatteryTier = 'unknown' | 'critical' | 'low' | 'medium' | 'high' | 'full'

export type BatteryPowerState = 'unknown' | 'full' | 'charging' | 'discharging'

export type BatteryChangeKind =
  | 'initial'
  | 'levelchange'
  | 'chargingchange'
  | 'chargingtimechange'
  | 'dischargingtimechange'
  | 'refresh'

export type BatteryLocaleCode = 'zh-CN' | 'en-US' | 'ja-JP'

export interface BatteryManagerLike {
  readonly charging: boolean
  readonly chargingTime: number
  readonly dischargingTime: number
  readonly level: number
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
}

export interface NavigatorWithBattery {
  getBattery?: () => Promise<BatteryManagerLike>
}

export interface RawBatteryInput {
  level?: unknown
  charging?: unknown
  chargingTime?: unknown
  dischargingTime?: unknown
}

export interface BatterySnapshot {
  /** Normalized level in [0, 1], or null if invalid. */
  level: number | null
  /** Normalized percentage in [0, 100], or null if invalid. */
  percent: number | null
  /** Whether device is charging, or null if invalid. */
  charging: boolean | null
  /** Remaining charging time in seconds (>= 0 and finite), or null if unknown/Infinity/invalid. */
  chargingTimeSec: number | null
  /** Raw charging time was Infinity (meaning unknown or not charging). */
  chargingTimeIsInfinity: boolean
  /** Remaining discharging time in seconds (>= 0 and finite), or null if unknown/Infinity/invalid. */
  dischargingTimeSec: number | null
  /** Raw discharging time was Infinity (meaning unknown or currently charging). */
  dischargingTimeIsInfinity: boolean
  /** Tier based on normalized battery level. */
  tier: BatteryTier
  /** Overall power state combining charging flag and level. */
  powerState: BatteryPowerState
}

export interface BatteryEventRecord {
  seq: number
  timestampMs: number
  kind: BatteryChangeKind
  percent: number | null
  charging: boolean | null
  powerState: BatteryPowerState
  chargingTimeSec: number | null
  dischargingTimeSec: number | null
}

export interface RemainingTimeParts {
  status: 'known' | 'infinite' | 'invalid'
  totalSeconds: number | null
  days: number
  hours: number
  minutes: number
  seconds: number
}

export const MAX_BATTERY_EVENT_LOG = 50

export const BATTERY_TIER_THRESHOLDS = {
  criticalMaxExclusive: 0.1, // 0% - <10%
  lowMaxExclusive: 0.2,      // 10% - <20%
  mediumMaxExclusive: 0.5,   // 20% - <50%
  highMaxExclusive: 0.95,    // 50% - <95%
} as const

/**
 * Check whether the current navigator object exposes the Battery Status API.
 */
export function isBatteryApiSupported(nav: unknown): nav is NavigatorWithBattery & { getBattery: () => Promise<BatteryManagerLike> } {
  return (
    typeof nav === 'object' &&
    nav !== null &&
    typeof (nav as NavigatorWithBattery).getBattery === 'function'
  )
}

/**
 * Normalize a raw battery level expected in [0, 1].
 * Rejects NaN, Infinity, negative values, values > 1, and non-numbers.
 */
export function normalizeBatteryLevel(rawLevel: unknown): number | null {
  if (typeof rawLevel !== 'number' || !Number.isFinite(rawLevel)) {
    return null
  }
  if (rawLevel < 0 || rawLevel > 1) {
    return null
  }
  return rawLevel
}

/**
 * Convert a normalized battery level [0, 1] into percentage [0, 100].
 * Returns null for invalid input.
 */
export function levelToPercent(rawLevel: unknown, decimals = 0): number | null {
  const level = normalizeBatteryLevel(rawLevel)
  if (level === null) return null
  const safeDecimals =
    typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0 && decimals <= 2
      ? decimals
      : 0
  const factor = Math.pow(10, safeDecimals)
  return Math.round(level * 100 * factor) / factor
}

/**
 * Format a battery level in [0, 1] as a percentage string (e.g. 0.85 -> "85%").
 * Returns placeholder "—" for invalid input.
 */
export function formatBatteryPercent(rawLevel: unknown, decimals = 0): string {
  const percent = levelToPercent(rawLevel, decimals)
  if (percent === null) return '—'
  const safeDecimals =
    typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0 && decimals <= 2
      ? decimals
      : 0
  return `${safeDecimals > 0 ? percent.toFixed(safeDecimals) : String(percent)}%`
}

/**
 * Determine battery level tier from a raw level in [0, 1].
 * - invalid / out of range -> 'unknown'
 * - [0, 0.1)               -> 'critical'
 * - [0.1, 0.2)             -> 'low'
 * - [0.2, 0.5)             -> 'medium'
 * - [0.5, 0.95)            -> 'high'
 * - [0.95, 1]              -> 'full'
 */
export function getBatteryTier(rawLevel: unknown): BatteryTier {
  const level = normalizeBatteryLevel(rawLevel)
  if (level === null) return 'unknown'
  if (level < BATTERY_TIER_THRESHOLDS.criticalMaxExclusive) return 'critical'
  if (level < BATTERY_TIER_THRESHOLDS.lowMaxExclusive) return 'low'
  if (level < BATTERY_TIER_THRESHOLDS.mediumMaxExclusive) return 'medium'
  if (level < BATTERY_TIER_THRESHOLDS.highMaxExclusive) return 'high'
  return 'full'
}

/**
 * Determine high-level power state from charging flag and battery level.
 */
export function getBatteryPowerState(rawCharging: unknown, rawLevel: unknown): BatteryPowerState {
  if (typeof rawCharging !== 'boolean') {
    return 'unknown'
  }
  const level = normalizeBatteryLevel(rawLevel)
  if (rawCharging && level !== null && level >= 1) {
    return 'full'
  }
  return rawCharging ? 'charging' : 'discharging'
}

/**
 * Normalize a charging/discharging remaining time value in seconds.
 */
export function parseRemainingTimeSeconds(rawSeconds: unknown): RemainingTimeParts {
  if (typeof rawSeconds !== 'number') {
    return { status: 'invalid', totalSeconds: null, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  if (rawSeconds === Infinity) {
    return { status: 'infinite', totalSeconds: null, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  if (!Number.isFinite(rawSeconds) || rawSeconds < 0) {
    return { status: 'invalid', totalSeconds: null, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const totalSeconds = Math.floor(rawSeconds)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { status: 'known', totalSeconds, days, hours, minutes, seconds }
}

/**
 * Format charging or discharging remaining time (in seconds) into a localized string.
 * Handles Infinity, NaN, negative, non-number, and 0 cleanly.
 */
export function formatRemainingTime(
  rawSeconds: unknown,
  locale: BatteryLocaleCode = 'en-US',
  options?: {
    zeroLabel?: string
    unknownLabel?: string
    invalidLabel?: string
  },
): string {
  const parsed = parseRemainingTimeSeconds(rawSeconds)

  const defaultUnknown: Record<BatteryLocaleCode, string> = {
    'zh-CN': '未知 / 计算中',
    'en-US': 'Unknown / Calculating',
    'ja-JP': '不明 / 計算中',
  }
  const defaultZero: Record<BatteryLocaleCode, string> = {
    'zh-CN': '0 分钟（已完成）',
    'en-US': '0 min (Complete)',
    'ja-JP': '0 分（完了）',
  }

  if (parsed.status === 'infinite') {
    return options?.unknownLabel ?? defaultUnknown[locale]
  }
  if (parsed.status === 'invalid' || parsed.totalSeconds === null) {
    return options?.invalidLabel ?? options?.unknownLabel ?? defaultUnknown[locale]
  }
  if (parsed.totalSeconds === 0) {
    return options?.zeroLabel ?? defaultZero[locale]
  }

  const parts: string[] = []
  if (locale === 'zh-CN') {
    if (parsed.days > 0) parts.push(`${parsed.days} 天`)
    if (parsed.hours > 0) parts.push(`${parsed.hours} 小时`)
    if (parsed.minutes > 0) parts.push(`${parsed.minutes} 分钟`)
    if (parts.length === 0 && parsed.seconds > 0) parts.push(`${parsed.seconds} 秒`)
    return parts.join(' ')
  }
  if (locale === 'ja-JP') {
    if (parsed.days > 0) parts.push(`${parsed.days}日`)
    if (parsed.hours > 0) parts.push(`${parsed.hours}時間`)
    if (parsed.minutes > 0) parts.push(`${parsed.minutes}分`)
    if (parts.length === 0 && parsed.seconds > 0) parts.push(`${parsed.seconds}秒`)
    return parts.join('')
  }
  if (parsed.days > 0) parts.push(`${parsed.days}d`)
  if (parsed.hours > 0) parts.push(`${parsed.hours}h`)
  if (parsed.minutes > 0) parts.push(`${parsed.minutes}m`)
  if (parts.length === 0 && parsed.seconds > 0) parts.push(`${parsed.seconds}s`)
  return parts.join(' ')
}

/**
 * Normalize a raw BatteryManager-like object into a safe BatterySnapshot.
 */
export function normalizeBatterySnapshot(raw: RawBatteryInput | null | undefined): BatterySnapshot {
  const safeRaw = raw && typeof raw === 'object' ? raw : {}
  const level = normalizeBatteryLevel(safeRaw.level)
  const percent = level === null ? null : Math.round(level * 100)
  const charging = typeof safeRaw.charging === 'boolean' ? safeRaw.charging : null
  const chargingParsed = parseRemainingTimeSeconds(safeRaw.chargingTime)
  const dischargingParsed = parseRemainingTimeSeconds(safeRaw.dischargingTime)

  return {
    level,
    percent,
    charging,
    chargingTimeSec: chargingParsed.status === 'known' ? chargingParsed.totalSeconds : null,
    chargingTimeIsInfinity: chargingParsed.status === 'infinite',
    dischargingTimeSec: dischargingParsed.status === 'known' ? dischargingParsed.totalSeconds : null,
    dischargingTimeIsInfinity: dischargingParsed.status === 'infinite',
    tier: getBatteryTier(level),
    powerState: getBatteryPowerState(charging, level),
  }
}

/**
 * Append a new event record to an in-memory log (newest first, capped at MAX_BATTERY_EVENT_LOG).
 */
export function appendBatteryEventLog(
  existing: BatteryEventRecord[],
  snapshot: BatterySnapshot,
  kind: BatteryChangeKind,
  seq: number,
  timestampMs: number,
): BatteryEventRecord[] {
  const record: BatteryEventRecord = {
    seq,
    timestampMs,
    kind,
    percent: snapshot.percent,
    charging: snapshot.charging,
    powerState: snapshot.powerState,
    chargingTimeSec: snapshot.chargingTimeSec,
    dischargingTimeSec: snapshot.dischargingTimeSec,
  }
  return [record, ...existing].slice(0, MAX_BATTERY_EVENT_LOG)
}

/**
 * Build a plain-text status report suitable for clipboard copy.
 */
export function formatBatteryReport(
  snapshot: BatterySnapshot,
  locale: BatteryLocaleCode,
  capturedAtText: string,
): string {
  const labels: Record<
    BatteryLocaleCode,
    {
      title: string
      time: string
      level: string
      state: string
      tier: string
      chargingTime: string
      dischargingTime: string
      na: string
      states: Record<BatteryPowerState, string>
      tiers: Record<BatteryTier, string>
      note: string
    }
  > = {
    'zh-CN': {
      title: 'DevToolBox 电池状态测试报告',
      time: '读取时间',
      level: '当前电量',
      state: '充电状态',
      tier: '电量等级',
      chargingTime: '预计充满时间',
      dischargingTime: '预计可用时间',
      na: '不适用',
      states: {
        full: '已充满（连接电源）',
        charging: '正在充电',
        discharging: '放电中（使用电池）',
        unknown: '未知',
      },
      tiers: {
        full: '充足（95%–100%）',
        high: '较高（50%–94%）',
        medium: '中等（20%–49%）',
        low: '偏低（10%–19%）',
        critical: '极低（<10%）',
        unknown: '未知',
      },
      note: '数据仅在浏览器本地读取，未上传、未保存至 localStorage。',
    },
    'en-US': {
      title: 'DevToolBox Battery Status Report',
      time: 'Captured at',
      level: 'Battery level',
      state: 'Power state',
      tier: 'Level tier',
      chargingTime: 'Est. time to full',
      dischargingTime: 'Est. time to empty',
      na: 'N/A',
      states: {
        full: 'Fully charged (Plugged in)',
        charging: 'Charging',
        discharging: 'Discharging (On battery)',
        unknown: 'Unknown',
      },
      tiers: {
        full: 'Full (95%–100%)',
        high: 'High (50%–94%)',
        medium: 'Medium (20%–49%)',
        low: 'Low (10%–19%)',
        critical: 'Critical (<10%)',
        unknown: 'Unknown',
      },
      note: 'Read locally in the browser only. Zero uploads and zero localStorage persistence.',
    },
    'ja-JP': {
      title: 'DevToolBox バッテリー状態レポート',
      time: '取得時刻',
      level: 'バッテリー残量',
      state: '充電状態',
      tier: '残量レベル',
      chargingTime: '満充電までの推定時間',
      dischargingTime: '放電までの推定時間',
      na: '対象外',
      states: {
        full: '満充電（電源接続中）',
        charging: '充電中',
        discharging: '放電中（バッテリー駆動）',
        unknown: '不明',
      },
      tiers: {
        full: '十分（95%〜100%）',
        high: '高め（50%〜94%）',
        medium: '中程度（20%〜49%）',
        low: '少なめ（10%〜19%）',
        critical: '極めて少ない（10%未満）',
        unknown: '不明',
      },
      note: 'ブラウザ内でローカル取得した値です。送信・localStorage 保存はありません。',
    },
  }

  const t = labels[locale]
  const chargingTimeText =
    snapshot.charging === false
      ? t.na
      : snapshot.powerState === 'full' && snapshot.chargingTimeSec === 0
        ? formatRemainingTime(0, locale)
        : snapshot.chargingTimeIsInfinity
          ? formatRemainingTime(Infinity, locale)
          : formatRemainingTime(snapshot.chargingTimeSec, locale)

  const dischargingTimeText =
    snapshot.charging === true
      ? t.na
      : snapshot.dischargingTimeIsInfinity
        ? formatRemainingTime(Infinity, locale)
        : formatRemainingTime(snapshot.dischargingTimeSec, locale)

  return [
    t.title,
    `${t.time}: ${capturedAtText}`,
    `${t.level}: ${formatBatteryPercent(snapshot.level)}`,
    `${t.state}: ${t.states[snapshot.powerState]}`,
    `${t.tier}: ${t.tiers[snapshot.tier]}`,
    `${t.chargingTime}: ${chargingTimeText}`,
    `${t.dischargingTime}: ${dischargingTimeText}`,
    t.note,
  ].join('\n')
}
