export type WorldClockLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export type CityRegion = 'asia' | 'europe' | 'americas' | 'oceania' | 'africa' | 'other'

export interface WorldClockCity {
  id: string
  iana: string
  names: Record<WorldClockLanguage, string>
  country: Record<WorldClockLanguage, string>
  region: CityRegion
  keywords: string[]
  isBuiltin?: boolean
}

export const BUILTIN_WORLD_CLOCK_CITIES: WorldClockCity[] = [
  {
    id: 'beijing',
    iana: 'Asia/Shanghai',
    names: { 'zh-CN': '北京', 'en-US': 'Beijing', 'ja-JP': '北京' },
    country: { 'zh-CN': '中国', 'en-US': 'China', 'ja-JP': '中国' },
    region: 'asia',
    keywords: ['beijing', 'shanghai', 'china', 'cst', 'asia/shanghai', '北京', '上海', '中国'],
    isBuiltin: true,
  },
  {
    id: 'hong-kong',
    iana: 'Asia/Hong_Kong',
    names: { 'zh-CN': '香港', 'en-US': 'Hong Kong', 'ja-JP': '香港' },
    country: { 'zh-CN': '中国香港', 'en-US': 'Hong Kong', 'ja-JP': '香港' },
    region: 'asia',
    keywords: ['hong kong', 'hk', 'hkt', 'asia/hong_kong', '香港'],
    isBuiltin: true,
  },
  {
    id: 'taipei',
    iana: 'Asia/Taipei',
    names: { 'zh-CN': '台北', 'en-US': 'Taipei', 'ja-JP': '台北' },
    country: { 'zh-CN': '中国台湾', 'en-US': 'Taiwan', 'ja-JP': '台湾' },
    region: 'asia',
    keywords: ['taipei', 'taiwan', 'tw', 'asia/taipei', '台北', '台湾'],
    isBuiltin: true,
  },
  {
    id: 'tokyo',
    iana: 'Asia/Tokyo',
    names: { 'zh-CN': '东京', 'en-US': 'Tokyo', 'ja-JP': '東京' },
    country: { 'zh-CN': '日本', 'en-US': 'Japan', 'ja-JP': '日本' },
    region: 'asia',
    keywords: ['tokyo', 'japan', 'jst', 'asia/tokyo', '东京', '東京', '日本'],
    isBuiltin: true,
  },
  {
    id: 'seoul',
    iana: 'Asia/Seoul',
    names: { 'zh-CN': '首尔', 'en-US': 'Seoul', 'ja-JP': 'ソウル' },
    country: { 'zh-CN': '韩国', 'en-US': 'South Korea', 'ja-JP': '韓国' },
    region: 'asia',
    keywords: ['seoul', 'korea', 'kst', 'asia/seoul', '首尔', '韩国', 'ソウル'],
    isBuiltin: true,
  },
  {
    id: 'singapore',
    iana: 'Asia/Singapore',
    names: { 'zh-CN': '新加坡', 'en-US': 'Singapore', 'ja-JP': 'シンガポール' },
    country: { 'zh-CN': '新加坡', 'en-US': 'Singapore', 'ja-JP': 'シンガポール' },
    region: 'asia',
    keywords: ['singapore', 'sg', 'sgt', 'asia/singapore', '新加坡', 'シンガポール'],
    isBuiltin: true,
  },
  {
    id: 'bangkok',
    iana: 'Asia/Bangkok',
    names: { 'zh-CN': '曼谷', 'en-US': 'Bangkok', 'ja-JP': 'バンコク' },
    country: { 'zh-CN': '泰国', 'en-US': 'Thailand', 'ja-JP': 'タイ' },
    region: 'asia',
    keywords: ['bangkok', 'thailand', 'ict', 'asia/bangkok', '曼谷', '泰国', 'バンコク'],
    isBuiltin: true,
  },
  {
    id: 'new-delhi',
    iana: 'Asia/Kolkata',
    names: { 'zh-CN': '新德里', 'en-US': 'New Delhi', 'ja-JP': 'ニューデリー' },
    country: { 'zh-CN': '印度', 'en-US': 'India', 'ja-JP': 'インド' },
    region: 'asia',
    keywords: ['new delhi', 'mumbai', 'kolkata', 'india', 'ist', 'asia/kolkata', '新德里', '孟买', '印度'],
    isBuiltin: true,
  },
  {
    id: 'dubai',
    iana: 'Asia/Dubai',
    names: { 'zh-CN': '迪拜', 'en-US': 'Dubai', 'ja-JP': 'ドバイ' },
    country: { 'zh-CN': '阿联酋', 'en-US': 'UAE', 'ja-JP': 'アラブ首長国連邦' },
    region: 'asia',
    keywords: ['dubai', 'uae', 'gst', 'asia/dubai', '迪拜', '阿联酋', 'ドバイ'],
    isBuiltin: true,
  },
  {
    id: 'london',
    iana: 'Europe/London',
    names: { 'zh-CN': '伦敦', 'en-US': 'London', 'ja-JP': 'ロンドン' },
    country: { 'zh-CN': '英国', 'en-US': 'United Kingdom', 'ja-JP': 'イギリス' },
    region: 'europe',
    keywords: ['london', 'uk', 'gmt', 'bst', 'europe/london', '伦敦', '英国', 'ロンドン'],
    isBuiltin: true,
  },
  {
    id: 'paris',
    iana: 'Europe/Paris',
    names: { 'zh-CN': '巴黎', 'en-US': 'Paris', 'ja-JP': 'パリ' },
    country: { 'zh-CN': '法国', 'en-US': 'France', 'ja-JP': 'フランス' },
    region: 'europe',
    keywords: ['paris', 'france', 'cet', 'cest', 'europe/paris', '巴黎', '法国', 'パリ'],
    isBuiltin: true,
  },
  {
    id: 'berlin',
    iana: 'Europe/Berlin',
    names: { 'zh-CN': '柏林', 'en-US': 'Berlin', 'ja-JP': 'ベルリン' },
    country: { 'zh-CN': '德国', 'en-US': 'Germany', 'ja-JP': 'ドイツ' },
    region: 'europe',
    keywords: ['berlin', 'germany', 'cet', 'cest', 'europe/berlin', '柏林', '德国', 'ベルリン'],
    isBuiltin: true,
  },
  {
    id: 'moscow',
    iana: 'Europe/Moscow',
    names: { 'zh-CN': '莫斯科', 'en-US': 'Moscow', 'ja-JP': 'モスクワ' },
    country: { 'zh-CN': '俄罗斯', 'en-US': 'Russia', 'ja-JP': 'ロシア' },
    region: 'europe',
    keywords: ['moscow', 'russia', 'msk', 'europe/moscow', '莫斯科', '俄罗斯', 'モスクワ'],
    isBuiltin: true,
  },
  {
    id: 'cairo',
    iana: 'Africa/Cairo',
    names: { 'zh-CN': '开罗', 'en-US': 'Cairo', 'ja-JP': 'カイロ' },
    country: { 'zh-CN': '埃及', 'en-US': 'Egypt', 'ja-JP': 'エジプト' },
    region: 'africa',
    keywords: ['cairo', 'egypt', 'eet', 'africa/cairo', '开罗', '埃及', 'カイロ'],
    isBuiltin: true,
  },
  {
    id: 'johannesburg',
    iana: 'Africa/Johannesburg',
    names: { 'zh-CN': '约翰内斯堡', 'en-US': 'Johannesburg', 'ja-JP': 'ヨハネスブルグ' },
    country: { 'zh-CN': '南非', 'en-US': 'South Africa', 'ja-JP': '南アフリカ' },
    region: 'africa',
    keywords: ['johannesburg', 'south africa', 'sast', 'africa/johannesburg', '约翰内斯堡', '南非'],
    isBuiltin: true,
  },
  {
    id: 'new-york',
    iana: 'America/New_York',
    names: { 'zh-CN': '纽约', 'en-US': 'New York', 'ja-JP': 'ニューヨーク' },
    country: { 'zh-CN': '美国', 'en-US': 'United States', 'ja-JP': 'アメリカ' },
    region: 'americas',
    keywords: ['new york', 'nyc', 'est', 'edt', 'us east', 'america/new_york', '纽约', '美东', 'ニューヨーク'],
    isBuiltin: true,
  },
  {
    id: 'chicago',
    iana: 'America/Chicago',
    names: { 'zh-CN': '芝加哥', 'en-US': 'Chicago', 'ja-JP': 'シカゴ' },
    country: { 'zh-CN': '美国', 'en-US': 'United States', 'ja-JP': 'アメリカ' },
    region: 'americas',
    keywords: ['chicago', 'cst', 'cdt', 'us central', 'america/chicago', '芝加哥', '美中', 'シカゴ'],
    isBuiltin: true,
  },
  {
    id: 'los-angeles',
    iana: 'America/Los_Angeles',
    names: { 'zh-CN': '洛杉矶', 'en-US': 'Los Angeles', 'ja-JP': 'ロサンゼルス' },
    country: { 'zh-CN': '美国', 'en-US': 'United States', 'ja-JP': 'アメリカ' },
    region: 'americas',
    keywords: ['los angeles', 'la', 'pst', 'pdt', 'us west', 'america/los_angeles', '洛杉矶', '美西', '硅谷', 'ロサンゼルス'],
    isBuiltin: true,
  },
  {
    id: 'toronto',
    iana: 'America/Toronto',
    names: { 'zh-CN': '多伦多', 'en-US': 'Toronto', 'ja-JP': 'トロント' },
    country: { 'zh-CN': '加拿大', 'en-US': 'Canada', 'ja-JP': 'カナダ' },
    region: 'americas',
    keywords: ['toronto', 'canada', 'est', 'edt', 'america/toronto', '多伦多', '加拿大', 'トロント'],
    isBuiltin: true,
  },
  {
    id: 'vancouver',
    iana: 'America/Vancouver',
    names: { 'zh-CN': '温哥华', 'en-US': 'Vancouver', 'ja-JP': 'バンクーバー' },
    country: { 'zh-CN': '加拿大', 'en-US': 'Canada', 'ja-JP': 'カナダ' },
    region: 'americas',
    keywords: ['vancouver', 'canada', 'pst', 'pdt', 'america/vancouver', '温哥华', '加拿大', 'バンクーバー'],
    isBuiltin: true,
  },
  {
    id: 'sao-paulo',
    iana: 'America/Sao_Paulo',
    names: { 'zh-CN': '圣保罗', 'en-US': 'São Paulo', 'ja-JP': 'サンパウロ' },
    country: { 'zh-CN': '巴西', 'en-US': 'Brazil', 'ja-JP': 'ブラジル' },
    region: 'americas',
    keywords: ['sao paulo', 'brazil', 'brt', 'america/sao_paulo', '圣保罗', '巴西', 'サンパウロ'],
    isBuiltin: true,
  },
  {
    id: 'sydney',
    iana: 'Australia/Sydney',
    names: { 'zh-CN': '悉尼', 'en-US': 'Sydney', 'ja-JP': 'シドニー' },
    country: { 'zh-CN': '澳大利亚', 'en-US': 'Australia', 'ja-JP': 'オーストラリア' },
    region: 'oceania',
    keywords: ['sydney', 'australia', 'aest', 'aedt', 'australia/sydney', '悉尼', '澳洲', '澳大利亚', 'シドニー'],
    isBuiltin: true,
  },
  {
    id: 'auckland',
    iana: 'Pacific/Auckland',
    names: { 'zh-CN': '奥克兰', 'en-US': 'Auckland', 'ja-JP': 'オークランド' },
    country: { 'zh-CN': '新西兰', 'en-US': 'New Zealand', 'ja-JP': 'ニュージーランド' },
    region: 'oceania',
    keywords: ['auckland', 'new zealand', 'nzst', 'nzdt', 'pacific/auckland', '奥克兰', '新西兰', 'オークランド'],
    isBuiltin: true,
  },
  {
    id: 'honolulu',
    iana: 'Pacific/Honolulu',
    names: { 'zh-CN': '檀香山', 'en-US': 'Honolulu', 'ja-JP': 'ホノルル' },
    country: { 'zh-CN': '美国夏威夷', 'en-US': 'Hawaii, US', 'ja-JP': 'ハワイ（アメリカ）' },
    region: 'oceania',
    keywords: ['honolulu', 'hawaii', 'hst', 'pacific/honolulu', '檀香山', '夏威夷', 'ホノルル'],
    isBuiltin: true,
  },
]

export const DEFAULT_CITY_TIMEZONES: string[] = [
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
]

export interface WallTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export interface WallTimeInput {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second?: number
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night'

export interface CityClockSnapshot {
  timeZone: string
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  dateStr: string
  timeStr: string
  timeShort: string
  iso: string
  weekday: string
  weekdayIndex: number
  offsetMinutes: number
  offsetLabel: string
  diffFromLocalMinutes: number
  diffLabel: string
  dayDiff: number
  isDst: boolean
  tzAbbr: string
  isDay: boolean
  isWorking: boolean
  period: DayPeriod
}

export type WorldClockErrorCode = 'invalid_timezone' | 'invalid_date' | 'empty_timezones'

export type CityClockSnapshotResult =
  | { ok: true; data: CityClockSnapshot }
  | { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }

export type ZonedDateResult =
  | { ok: true; date: Date; isDstGap: boolean }
  | { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }

export type ConvertBetweenZonesResult =
  | {
      ok: true
      date: Date
      isDstGap: boolean
      from: CityClockSnapshot
      to: CityClockSnapshot
    }
  | { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }

export type SlotWorkStatus = 'working' | 'extended' | 'night'

export interface MeetingParticipantSlot {
  timeZone: string
  dateStr: string
  startTime: string
  endTime: string
  startHour: number
  startMinute: number
  status: SlotWorkStatus
  isDay: boolean
}

export interface MeetingSlot {
  startUtcMs: number
  endUtcMs: number
  referenceDateStr: string
  referenceStartTime: string
  referenceEndTime: string
  referenceHour: number
  referenceMinute: number
  participants: MeetingParticipantSlot[]
  workingCount: number
  extendedCount: number
  nightCount: number
  allWorking: boolean
  score: number
}

export interface MergedMeetingWindow {
  startUtcMs: number
  endUtcMs: number
  referenceDateStr: string
  referenceStartTime: string
  referenceEndTime: string
  durationMinutes: number
  allWorking: boolean
  workingCount: number
  nightCount: number
  participants: Array<{
    timeZone: string
    dateStr: string
    startTime: string
    endTime: string
    status: SlotWorkStatus
  }>
}

export interface MeetingSearchOptions {
  baseDate?: Date
  referenceTimeZone?: string
  workStartHour?: number
  workEndHour?: number
  stepMinutes?: number
  durationMinutes?: number
}

export type MeetingSearchResult =
  | {
      ok: true
      referenceTimeZone: string
      timeZones: string[]
      workStartHour: number
      workEndHour: number
      hasPerfectOverlap: boolean
      perfectWindows: MergedMeetingWindow[]
      recommendedWindows: MergedMeetingWindow[]
      slots: MeetingSlot[]
    }
  | {
      ok: false
      errorCode: WorldClockErrorCode
      invalidTimeZones?: string[]
    }

const pad2 = (n: number): string => String(n).padStart(2, '0')

export function detectLocalTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && isValidTimeZone(tz)) return tz
  } catch {
    // ignore
  }
  return 'Asia/Shanghai'
}

export function isValidTimeZone(timeZone: string): boolean {
  if (typeof timeZone !== 'string') return false
  const trimmed = timeZone.trim()
  if (!trimmed) return false
  // Reject non-IANA offset-like strings such as "UTC+8" or plain numbers if Intl accepts weird aliases
  if (/^[+-]?\d+$/.test(trimmed)) return false
  try {
    const resolved = new Intl.DateTimeFormat('en-US', { timeZone: trimmed }).resolvedOptions().timeZone
    return Boolean(resolved)
  } catch {
    return false
  }
}

export function getCityByTimeZone(iana: string): WorldClockCity | undefined {
  return BUILTIN_WORLD_CLOCK_CITIES.find(c => c.iana === iana)
}

export function getCityDisplayName(iana: string, language: WorldClockLanguage): string {
  const builtin = getCityByTimeZone(iana)
  if (builtin) return builtin.names[language]
  if (iana === 'UTC') {
    if (language === 'zh-CN') return '协调世界时 (UTC)'
    if (language === 'ja-JP') return '協定世界時 (UTC)'
    return 'Coordinated Universal Time (UTC)'
  }
  const parts = iana.split('/')
  return (parts[parts.length - 1] || iana).replace(/_/g, ' ')
}

export function getCityCountryName(iana: string, language: WorldClockLanguage): string {
  const builtin = getCityByTimeZone(iana)
  if (builtin) return builtin.country[language]
  const parts = iana.split('/')
  return parts.length > 1 ? parts[0].replace(/_/g, ' ') : 'IANA'
}

let cachedAllZones: WorldClockCity[] | null = null

export function getAllAvailableTimeZones(): WorldClockCity[] {
  if (cachedAllZones) return cachedAllZones
  const seen = new Set<string>(BUILTIN_WORLD_CLOCK_CITIES.map(c => c.iana))
  const extras: WorldClockCity[] = []

  const addExtra = (iana: string) => {
    if (seen.has(iana)) return
    seen.add(iana)
    const parts = iana.split('/')
    const cityLabel = (parts[parts.length - 1] || iana).replace(/_/g, ' ')
    const regionLabel = parts.length > 1 ? parts[0].replace(/_/g, ' ') : 'UTC'
    const lowerPrefix = (parts[0] || '').toLowerCase()
    let region: CityRegion = 'other'
    if (lowerPrefix === 'asia') region = 'asia'
    else if (lowerPrefix === 'europe') region = 'europe'
    else if (lowerPrefix === 'america') region = 'americas'
    else if (lowerPrefix === 'australia' || lowerPrefix === 'pacific') region = 'oceania'
    else if (lowerPrefix === 'africa') region = 'africa'

    extras.push({
      id: iana.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      iana,
      names: {
        'zh-CN': iana === 'UTC' ? '协调世界时 (UTC)' : cityLabel,
        'en-US': iana === 'UTC' ? 'UTC' : cityLabel,
        'ja-JP': iana === 'UTC' ? '協定世界時 (UTC)' : cityLabel,
      },
      country: {
        'zh-CN': regionLabel,
        'en-US': regionLabel,
        'ja-JP': regionLabel,
      },
      region,
      keywords: [iana.toLowerCase(), cityLabel.toLowerCase(), regionLabel.toLowerCase()],
      isBuiltin: false,
    })
  }

  addExtra('UTC')

  try {
    const supportedValuesOf = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf
    if (typeof supportedValuesOf === 'function') {
      for (const iana of supportedValuesOf('timeZone')) {
        addExtra(iana)
      }
    }
  } catch {
    // ignore
  }

  cachedAllZones = [...BUILTIN_WORLD_CLOCK_CITIES, ...extras]
  return cachedAllZones
}

export function getTimeZoneParts(date: Date, timeZone: string): WallTimeParts {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Invalid date')
  }
  if (!isValidTimeZone(timeZone)) {
    throw new Error(`Invalid time zone: ${timeZone}`)
  }

  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = dtf.formatToParts(date)
  const map: Record<string, number> = {}
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value)
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  }
}

export function getUtcOffsetMinutes(date: Date, timeZone: string): number {
  const p = getTimeZoneParts(date, timeZone)
  const asUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  const realSecMs = Math.floor(date.getTime() / 1000) * 1000
  return Math.round((asUtcMs - realSecMs) / 60000)
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMinutes)
  const hh = pad2(Math.floor(abs / 60))
  const mm = pad2(abs % 60)
  return `UTC${sign}${hh}:${mm}`
}

export function formatIsoOffset(offsetMinutes: number): string {
  if (offsetMinutes === 0) return 'Z'
  const sign = offsetMinutes > 0 ? '+' : '-'
  const abs = Math.abs(offsetMinutes)
  return `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`
}

export function isDaylightSavingTime(date: Date, timeZone: string): boolean {
  if (!isValidTimeZone(timeZone) || Number.isNaN(date.getTime())) return false
  const year = date.getUTCFullYear()
  const janOffset = getUtcOffsetMinutes(new Date(Date.UTC(year, 0, 1, 12, 0, 0)), timeZone)
  const julOffset = getUtcOffsetMinutes(new Date(Date.UTC(year, 6, 1, 12, 0, 0)), timeZone)
  if (janOffset === julOffset) return false
  const standardOffset = Math.min(janOffset, julOffset)
  return getUtcOffsetMinutes(date, timeZone) > standardOffset
}

export function getTimeZoneAbbreviation(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date)
    return parts.find(p => p.type === 'timeZoneName')?.value ?? ''
  } catch {
    return ''
  }
}

export function isDaytimeHour(hour: number): boolean {
  return hour >= 6 && hour < 18
}

export function isWorkingHour(
  hour: number,
  minute = 0,
  workStartHour = 9,
  workEndHour = 18
): boolean {
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return false
  const totalMinutes = hour * 60 + minute
  return totalMinutes >= workStartHour * 60 && totalMinutes < workEndHour * 60
}

export function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 6 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  if (hour >= 18 && hour < 22) return 'evening'
  return 'night'
}

export function formatRelativeDiff(diffMinutes: number, language: WorldClockLanguage): string {
  if (diffMinutes === 0) {
    if (language === 'en-US') return 'Same as local'
    if (language === 'ja-JP') return '現地と同じ'
    return '与本地相同'
  }
  const sign = diffMinutes > 0 ? '+' : '-'
  const abs = Math.abs(diffMinutes)
  const hours = Math.floor(abs / 60)
  const mins = abs % 60
  if (language === 'en-US') {
    return mins === 0 ? `${sign}${hours}h` : `${sign}${hours}h ${mins}m`
  }
  if (language === 'ja-JP') {
    return mins === 0 ? `${sign}${hours}時間` : `${sign}${hours}時間${mins}分`
  }
  return mins === 0 ? `${sign}${hours} 小时` : `${sign}${hours} 小时 ${mins} 分`
}

export function getCityClockSnapshot(
  date: Date,
  timeZone: string,
  localTimeZone: string = detectLocalTimeZone(),
  language: WorldClockLanguage = 'zh-CN'
): CityClockSnapshotResult {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return { ok: false, errorCode: 'invalid_date' }
  }
  if (!isValidTimeZone(timeZone)) {
    return { ok: false, errorCode: 'invalid_timezone', invalidTimeZone: timeZone }
  }
  if (!isValidTimeZone(localTimeZone)) {
    return { ok: false, errorCode: 'invalid_timezone', invalidTimeZone: localTimeZone }
  }

  const parts = getTimeZoneParts(date, timeZone)
  const localParts = getTimeZoneParts(date, localTimeZone)

  const dateStr = `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`
  const timeShort = `${pad2(parts.hour)}:${pad2(parts.minute)}`
  const timeStr = `${timeShort}:${pad2(parts.second)}`

  const offsetMinutes = getUtcOffsetMinutes(date, timeZone)
  const localOffsetMinutes = getUtcOffsetMinutes(date, localTimeZone)
  const diffFromLocalMinutes = offsetMinutes - localOffsetMinutes
  const offsetLabel = formatUtcOffset(offsetMinutes)
  const iso = `${dateStr}T${timeStr}${formatIsoOffset(offsetMinutes)}`

  const weekdayIndex = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
  const weekday = new Intl.DateTimeFormat(language, {
    timeZone,
    weekday: 'short',
  }).format(date)

  const targetDayUtc = Date.UTC(parts.year, parts.month - 1, parts.day)
  const localDayUtc = Date.UTC(localParts.year, localParts.month - 1, localParts.day)
  const dayDiff = Math.round((targetDayUtc - localDayUtc) / 86400000)

  const isDst = isDaylightSavingTime(date, timeZone)
  const tzAbbr = getTimeZoneAbbreviation(date, timeZone)
  const isDay = isDaytimeHour(parts.hour)
  const isWorking = isWorkingHour(parts.hour, parts.minute)
  const period = getDayPeriod(parts.hour)

  return {
    ok: true,
    data: {
      timeZone,
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      second: parts.second,
      dateStr,
      timeStr,
      timeShort,
      iso,
      weekday,
      weekdayIndex,
      offsetMinutes,
      offsetLabel,
      diffFromLocalMinutes,
      diffLabel: formatRelativeDiff(diffFromLocalMinutes, language),
      dayDiff,
      isDst,
      tzAbbr,
      isDay,
      isWorking,
      period,
    },
  }
}

function isValidWallTimeInput(parts: WallTimeInput): boolean {
  const second = parts.second ?? 0
  if (
    !Number.isInteger(parts.year) ||
    !Number.isInteger(parts.month) ||
    !Number.isInteger(parts.day) ||
    !Number.isInteger(parts.hour) ||
    !Number.isInteger(parts.minute) ||
    !Number.isInteger(second)
  ) {
    return false
  }
  if (parts.year < 1900 || parts.year > 2100) return false
  if (parts.month < 1 || parts.month > 12) return false
  if (parts.hour < 0 || parts.hour > 23) return false
  if (parts.minute < 0 || parts.minute > 59) return false
  if (second < 0 || second > 59) return false
  const maxDay = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate()
  return parts.day >= 1 && parts.day <= maxDay
}

export function zonedWallTimeToDate(parts: WallTimeInput, timeZone: string): ZonedDateResult {
  if (!isValidTimeZone(timeZone)) {
    return { ok: false, errorCode: 'invalid_timezone', invalidTimeZone: timeZone }
  }
  if (!isValidWallTimeInput(parts)) {
    return { ok: false, errorCode: 'invalid_date' }
  }

  const second = parts.second ?? 0
  const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, second, 0)
  const offset1 = getUtcOffsetMinutes(new Date(utcGuess), timeZone)
  const candidate1 = utcGuess - offset1 * 60000
  const offset2 = getUtcOffsetMinutes(new Date(candidate1), timeZone)
  const candidate2 = utcGuess - offset2 * 60000
  const finalDate = new Date(candidate2)

  const roundTrip = getTimeZoneParts(finalDate, timeZone)
  const isDstGap =
    roundTrip.year !== parts.year ||
    roundTrip.month !== parts.month ||
    roundTrip.day !== parts.day ||
    roundTrip.hour !== parts.hour ||
    roundTrip.minute !== parts.minute

  return { ok: true, date: finalDate, isDstGap }
}

export function convertWallTimeBetweenZones(
  parts: WallTimeInput,
  fromTimeZone: string,
  toTimeZone: string,
  language: WorldClockLanguage = 'zh-CN'
): ConvertBetweenZonesResult {
  if (!isValidTimeZone(fromTimeZone)) {
    return { ok: false, errorCode: 'invalid_timezone', invalidTimeZone: fromTimeZone }
  }
  if (!isValidTimeZone(toTimeZone)) {
    return { ok: false, errorCode: 'invalid_timezone', invalidTimeZone: toTimeZone }
  }

  const resolved = zonedWallTimeToDate(parts, fromTimeZone)
  if (!resolved.ok) {
    const err = resolved as { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }
    return { ok: false, errorCode: err.errorCode, invalidTimeZone: err.invalidTimeZone }
  }

  const fromSnap = getCityClockSnapshot(resolved.date, fromTimeZone, fromTimeZone, language)
  if (!fromSnap.ok) {
    const err = fromSnap as { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }
    return { ok: false, errorCode: err.errorCode, invalidTimeZone: err.invalidTimeZone }
  }

  const toSnap = getCityClockSnapshot(resolved.date, toTimeZone, fromTimeZone, language)
  if (!toSnap.ok) {
    const err = toSnap as { ok: false; errorCode: WorldClockErrorCode; invalidTimeZone?: string }
    return { ok: false, errorCode: err.errorCode, invalidTimeZone: err.invalidTimeZone }
  }

  return {
    ok: true,
    date: resolved.date,
    isDstGap: resolved.isDstGap,
    from: fromSnap.data,
    to: toSnap.data,
  }
}

export function convertCityTimeToLocal(
  parts: WallTimeInput,
  cityTimeZone: string,
  localTimeZone: string = detectLocalTimeZone(),
  language: WorldClockLanguage = 'zh-CN'
): ConvertBetweenZonesResult {
  return convertWallTimeBetweenZones(parts, cityTimeZone, localTimeZone, language)
}

export function convertLocalTimeToCity(
  parts: WallTimeInput,
  cityTimeZone: string,
  localTimeZone: string = detectLocalTimeZone(),
  language: WorldClockLanguage = 'zh-CN'
): ConvertBetweenZonesResult {
  return convertWallTimeBetweenZones(parts, localTimeZone, cityTimeZone, language)
}

function classifyIntervalStatus(
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number,
  sameDay: boolean,
  workStartHour: number,
  workEndHour: number
): SlotWorkStatus {
  const startTotal = startHour * 60 + startMinute
  const endTotal = endHour * 60 + endMinute
  if (sameDay && startTotal >= workStartHour * 60 && endTotal <= workEndHour * 60) {
    return 'working'
  }
  if (sameDay && startTotal >= 7 * 60 && endTotal <= 22 * 60) {
    return 'extended'
  }
  return 'night'
}

export function findBestMeetingWindows(
  timeZones: string[],
  options: MeetingSearchOptions = {}
): MeetingSearchResult {
  const uniqueZones = [...new Set(timeZones.map(z => z.trim()).filter(Boolean))]
  if (uniqueZones.length === 0) {
    return { ok: false, errorCode: 'empty_timezones' }
  }

  const invalidZones = uniqueZones.filter(z => !isValidTimeZone(z))
  const referenceTimeZone = options.referenceTimeZone ?? uniqueZones[0]
  if (!isValidTimeZone(referenceTimeZone)) {
    invalidZones.push(referenceTimeZone)
  }
  if (invalidZones.length > 0) {
    return {
      ok: false,
      errorCode: 'invalid_timezone',
      invalidTimeZones: [...new Set(invalidZones)],
    }
  }

  const baseDate = options.baseDate ?? new Date()
  if (Number.isNaN(baseDate.getTime())) {
    return { ok: false, errorCode: 'invalid_date' }
  }

  const workStartHour = options.workStartHour ?? 9
  const workEndHour = options.workEndHour ?? 18
  const stepMinutes = options.stepMinutes ?? 30
  const durationMinutes = options.durationMinutes ?? 60

  const refDayParts = getTimeZoneParts(baseDate, referenceTimeZone)
  const dayStartResolved = zonedWallTimeToDate(
    {
      year: refDayParts.year,
      month: refDayParts.month,
      day: refDayParts.day,
      hour: 0,
      minute: 0,
      second: 0,
    },
    referenceTimeZone
  )
  if (!dayStartResolved.ok) {
    const err = dayStartResolved as { ok: false; errorCode: WorldClockErrorCode }
    return { ok: false, errorCode: err.errorCode }
  }

  const startBaseMs = dayStartResolved.date.getTime()
  const slots: MeetingSlot[] = []

  for (let offsetMin = 0; offsetMin < 24 * 60; offsetMin += stepMinutes) {
    const startUtcMs = startBaseMs + offsetMin * 60000
    const endUtcMs = startUtcMs + durationMinutes * 60000
    const startDate = new Date(startUtcMs)
    const endDate = new Date(endUtcMs)

    const refStart = getTimeZoneParts(startDate, referenceTimeZone)
    const refEnd = getTimeZoneParts(endDate, referenceTimeZone)

    let workingCount = 0
    let extendedCount = 0
    let nightCount = 0

    const participants: MeetingParticipantSlot[] = uniqueZones.map(tz => {
      const pStart = getTimeZoneParts(startDate, tz)
      const pEnd = getTimeZoneParts(endDate, tz)
      const sameDay = pStart.year === pEnd.year && pStart.month === pEnd.month && pStart.day === pEnd.day
      const status = classifyIntervalStatus(
        pStart.hour,
        pStart.minute,
        pEnd.hour,
        pEnd.minute,
        sameDay,
        workStartHour,
        workEndHour
      )
      if (status === 'working') workingCount += 1
      else if (status === 'extended') extendedCount += 1
      else nightCount += 1

      return {
        timeZone: tz,
        dateStr: `${pStart.year}-${pad2(pStart.month)}-${pad2(pStart.day)}`,
        startTime: `${pad2(pStart.hour)}:${pad2(pStart.minute)}`,
        endTime: `${pad2(pEnd.hour)}:${pad2(pEnd.minute)}`,
        startHour: pStart.hour,
        startMinute: pStart.minute,
        status,
        isDay: isDaytimeHour(pStart.hour),
      }
    })

    const allWorking = workingCount === uniqueZones.length
    const score = workingCount * 100 + extendedCount * 30 - nightCount * 120

    slots.push({
      startUtcMs,
      endUtcMs,
      referenceDateStr: `${refStart.year}-${pad2(refStart.month)}-${pad2(refStart.day)}`,
      referenceStartTime: `${pad2(refStart.hour)}:${pad2(refStart.minute)}`,
      referenceEndTime: `${pad2(refEnd.hour)}:${pad2(refEnd.minute)}`,
      referenceHour: refStart.hour,
      referenceMinute: refStart.minute,
      participants,
      workingCount,
      extendedCount,
      nightCount,
      allWorking,
      score,
    })
  }

  const mergeSlotIndices = (indices: number[]): MergedMeetingWindow[] => {
    if (indices.length === 0) return []
    const groups: number[][] = []
    let currentGroup: number[] = [indices[0]]
    for (let i = 1; i < indices.length; i += 1) {
      if (indices[i] === indices[i - 1] + 1) {
        currentGroup.push(indices[i])
      } else {
        groups.push(currentGroup)
        currentGroup = [indices[i]]
      }
    }
    groups.push(currentGroup)

    return groups.map(group => {
      const first = slots[group[0]]
      const last = slots[group[group.length - 1]]
      const startDate = new Date(first.startUtcMs)
      const endDate = new Date(last.endUtcMs)
      const refEnd = getTimeZoneParts(endDate, referenceTimeZone)
      return {
        startUtcMs: first.startUtcMs,
        endUtcMs: last.endUtcMs,
        referenceDateStr: first.referenceDateStr,
        referenceStartTime: first.referenceStartTime,
        referenceEndTime: `${pad2(refEnd.hour)}:${pad2(refEnd.minute)}`,
        durationMinutes: Math.round((last.endUtcMs - first.startUtcMs) / 60000),
        allWorking: group.every(idx => slots[idx].allWorking),
        workingCount: Math.min(...group.map(idx => slots[idx].workingCount)),
        nightCount: Math.max(...group.map(idx => slots[idx].nightCount)),
        participants: uniqueZones.map((tz, tzIdx) => {
          const pStart = first.participants[tzIdx]
          const pEndParts = getTimeZoneParts(endDate, tz)
          const worstStatus: SlotWorkStatus = group.some(idx => slots[idx].participants[tzIdx].status === 'night')
            ? 'night'
            : group.some(idx => slots[idx].participants[tzIdx].status === 'extended')
              ? 'extended'
              : 'working'
          return {
            timeZone: tz,
            dateStr: pStart.dateStr,
            startTime: pStart.startTime,
            endTime: `${pad2(pEndParts.hour)}:${pad2(pEndParts.minute)}`,
            status: worstStatus,
          }
        }),
      }
    })
  }

  const perfectIndices = slots
    .map((slot, idx) => (slot.allWorking ? idx : -1))
    .filter(idx => idx !== -1)

  const perfectWindows = mergeSlotIndices(perfectIndices)
  const hasPerfectOverlap = perfectWindows.length > 0

  let recommendedWindows: MergedMeetingWindow[] = []
  if (hasPerfectOverlap) {
    recommendedWindows = perfectWindows
  } else {
    const maxScore = Math.max(...slots.map(s => s.score))
    const bestIndices = slots
      .map((slot, idx) => (slot.score === maxScore ? idx : -1))
      .filter(idx => idx !== -1)
    recommendedWindows = mergeSlotIndices(bestIndices).slice(0, 3)
  }

  return {
    ok: true,
    referenceTimeZone,
    timeZones: uniqueZones,
    workStartHour,
    workEndHour,
    hasPerfectOverlap,
    perfectWindows,
    recommendedWindows,
    slots,
  }
}
