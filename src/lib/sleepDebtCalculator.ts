export const MINUTES_PER_HOUR = 60
export const DEFAULT_TARGET_SLEEP_HOURS = 8
export const MIN_TARGET_SLEEP_HOURS = 1
export const MAX_TARGET_SLEEP_HOURS = 16
export const MIN_DAILY_SLEEP_HOURS = 0
export const MAX_DAILY_SLEEP_HOURS = 24

export const DEFAULT_WEEKDAY_SLEEP_HOURS = 6.5
export const DEFAULT_WEEKEND_SLEEP_HOURS = 8.5

export const RECOVERY_EXTRA_MINUTES_30 = 30
export const RECOVERY_EXTRA_MINUTES_60 = 60

export type SleepDebtWindowDays = 7 | 14

export type SleepDebtSeverity = 'none' | 'mild' | 'moderate' | 'severe'

export type DailySleepStatus = 'surplus' | 'met' | 'mild_deficit' | 'severe_deficit'

export type SleepDebtErrorCode =
  | 'invalid_window_days'
  | 'invalid_target_sleep'
  | 'invalid_entries_length'
  | 'invalid_daily_sleep'
  | 'invalid_weekday_weekend_fill'

export interface SleepDebtInput {
  targetHours: number
  dailyHours: number[]
  windowDays?: SleepDebtWindowDays
}

export interface DailySleepAnalysis {
  dayIndex: number
  dayNumber: number
  isWeekend: boolean
  actualHours: number
  actualMinutes: number
  targetHours: number
  targetMinutes: number
  deltaMinutes: number
  deltaHours: number
  deficitMinutes: number
  deficitHours: number
  surplusMinutes: number
  surplusHours: number
  status: DailySleepStatus
}

export interface RecoveryPlanOption {
  extraMinutesPerNight: number
  extraHoursPerNight: number
  nightlySleepHours: number
  nightlySleepMinutes: number
  exactDays: number
  daysRequired: number
  feasible: boolean
}

export interface SleepDebtSummary {
  ok: true
  windowDays: SleepDebtWindowDays
  targetHours: number
  targetMinutes: number
  totalTargetMinutes: number
  totalTargetHours: number
  totalActualMinutes: number
  totalActualHours: number
  averageSleepMinutes: number
  averageSleepHours: number
  averageDeltaMinutes: number
  averageDeltaHours: number
  netBalanceMinutes: number
  netBalanceHours: number
  cumulativeDebtMinutes: number
  cumulativeDebtHours: number
  netSurplusMinutes: number
  netSurplusHours: number
  grossDeficitMinutes: number
  grossDeficitHours: number
  totalSurplusOffsetMinutes: number
  totalSurplusOffsetHours: number
  targetMetDays: number
  targetMetRatio: number
  targetMetPercent: number
  severity: SleepDebtSeverity
  daily: DailySleepAnalysis[]
  recovery30Min: RecoveryPlanOption
  recovery60Min: RecoveryPlanOption
}

export interface SleepDebtError {
  ok: false
  error: SleepDebtErrorCode
  invalidDayIndex?: number
}

export interface SleepDebtPreset {
  id: 'workaholic' | 'mild_debt' | 'severe_debt' | 'balanced'
  windowDays: SleepDebtWindowDays
  targetHours: number
  weekdayHours: number
  weekendHours: number
}

export const SLEEP_DEBT_PRESETS: readonly SleepDebtPreset[] = [
  {
    id: 'workaholic',
    windowDays: 7,
    targetHours: 8,
    weekdayHours: 6,
    weekendHours: 9,
  },
  {
    id: 'mild_debt',
    windowDays: 7,
    targetHours: 8,
    weekdayHours: 7,
    weekendHours: 8,
  },
  {
    id: 'severe_debt',
    windowDays: 7,
    targetHours: 8,
    weekdayHours: 5.5,
    weekendHours: 7.5,
  },
  {
    id: 'balanced',
    windowDays: 7,
    targetHours: 8,
    weekdayHours: 8,
    weekendHours: 8,
  },
] as const

export function hoursToMinutes(hours: number): number {
  return Math.round(hours * MINUTES_PER_HOUR)
}

export function minutesToHours(minutes: number): number {
  return Number((minutes / MINUTES_PER_HOUR).toFixed(2))
}

export function splitMinutesToHm(totalMinutes: number): {
  sign: -1 | 0 | 1
  hours: number
  minutes: number
} {
  if (totalMinutes === 0) return { sign: 0, hours: 0, minutes: 0 }
  const sign: -1 | 1 = totalMinutes < 0 ? -1 : 1
  const abs = Math.abs(Math.round(totalMinutes))
  return {
    sign,
    hours: Math.floor(abs / MINUTES_PER_HOUR),
    minutes: abs % MINUTES_PER_HOUR,
  }
}

export function isWeekendDayIndex(dayIndex: number): boolean {
  const dayOfWeek = dayIndex % 7
  return dayOfWeek === 5 || dayOfWeek === 6
}

export function buildWeekdayWeekendHours(
  windowDays: SleepDebtWindowDays,
  weekdayHours: number,
  weekendHours: number
): number[] {
  return Array.from({ length: windowDays }, (_, idx) =>
    isWeekendDayIndex(idx) ? weekendHours : weekdayHours
  )
}

export function resizeDailyHours(
  current: number[],
  nextWindowDays: SleepDebtWindowDays,
  fallbackHours: number = DEFAULT_TARGET_SLEEP_HOURS
): number[] {
  if (current.length === nextWindowDays) return [...current]
  if (current.length > nextWindowDays) return current.slice(0, nextWindowDays)
  // When expanding from 7 to 14 days, duplicate the 7-day pattern so weekday/weekend rhythm stays intact
  if (current.length === 7 && nextWindowDays === 14) {
    return [...current, ...current]
  }
  const result = [...current]
  while (result.length < nextWindowDays) {
    result.push(fallbackHours)
  }
  return result
}

export function getSleepDebtSeverity(debtMinutes: number): SleepDebtSeverity {
  if (debtMinutes <= 0) return 'none'
  const debtHours = debtMinutes / MINUTES_PER_HOUR
  if (debtHours < 4) return 'mild'
  if (debtHours < 10) return 'moderate'
  return 'severe'
}

export function getDailySleepStatus(
  actualMinutes: number,
  targetMinutes: number
): DailySleepStatus {
  const delta = actualMinutes - targetMinutes
  if (delta > 0) return 'surplus'
  if (delta === 0) return 'met'
  if (delta >= -90) return 'mild_deficit'
  return 'severe_deficit'
}

export function calculateRecoveryOption(
  debtMinutes: number,
  targetMinutes: number,
  extraMinutesPerNight: number
): RecoveryPlanOption {
  const nightlySleepMinutes = targetMinutes + extraMinutesPerNight
  const feasible = nightlySleepMinutes <= MAX_DAILY_SLEEP_HOURS * MINUTES_PER_HOUR
  if (debtMinutes <= 0) {
    return {
      extraMinutesPerNight,
      extraHoursPerNight: minutesToHours(extraMinutesPerNight),
      nightlySleepHours: minutesToHours(nightlySleepMinutes),
      nightlySleepMinutes,
      exactDays: 0,
      daysRequired: 0,
      feasible,
    }
  }
  const exactDays = Number((debtMinutes / extraMinutesPerNight).toFixed(2))
  const daysRequired = Math.ceil(debtMinutes / extraMinutesPerNight)
  return {
    extraMinutesPerNight,
    extraHoursPerNight: minutesToHours(extraMinutesPerNight),
    nightlySleepHours: minutesToHours(nightlySleepMinutes),
    nightlySleepMinutes,
    exactDays,
    daysRequired,
    feasible,
  }
}

export function validateWeekdayWeekendInputs(
  weekdayHours: number,
  weekendHours: number
): boolean {
  return (
    Number.isFinite(weekdayHours) &&
    Number.isFinite(weekendHours) &&
    weekdayHours >= MIN_DAILY_SLEEP_HOURS &&
    weekdayHours <= MAX_DAILY_SLEEP_HOURS &&
    weekendHours >= MIN_DAILY_SLEEP_HOURS &&
    weekendHours <= MAX_DAILY_SLEEP_HOURS
  )
}

export function calculateSleepDebt(
  input: SleepDebtInput
): SleepDebtSummary | SleepDebtError {
  const windowDays: SleepDebtWindowDays = input.windowDays ?? (input.dailyHours.length === 14 ? 14 : 7)
  if (windowDays !== 7 && windowDays !== 14) {
    return { ok: false, error: 'invalid_window_days' }
  }

  if (
    !Number.isFinite(input.targetHours) ||
    input.targetHours < MIN_TARGET_SLEEP_HOURS ||
    input.targetHours > MAX_TARGET_SLEEP_HOURS
  ) {
    return { ok: false, error: 'invalid_target_sleep' }
  }

  if (!Array.isArray(input.dailyHours) || input.dailyHours.length !== windowDays) {
    return { ok: false, error: 'invalid_entries_length' }
  }

  for (let i = 0; i < input.dailyHours.length; i++) {
    const h = input.dailyHours[i]
    if (!Number.isFinite(h) || h < MIN_DAILY_SLEEP_HOURS || h > MAX_DAILY_SLEEP_HOURS) {
      return { ok: false, error: 'invalid_daily_sleep', invalidDayIndex: i }
    }
  }

  const targetMinutes = hoursToMinutes(input.targetHours)
  const targetHours = minutesToHours(targetMinutes)
  const totalTargetMinutes = targetMinutes * windowDays

  let totalActualMinutes = 0
  let grossDeficitMinutes = 0
  let totalSurplusOffsetMinutes = 0
  let targetMetDays = 0

  const daily: DailySleepAnalysis[] = input.dailyHours.map((rawHours, dayIndex) => {
    const actualMinutes = hoursToMinutes(rawHours)
    const actualHours = minutesToHours(actualMinutes)
    const deltaMinutes = actualMinutes - targetMinutes
    const deficitMinutes = Math.max(0, -deltaMinutes)
    const surplusMinutes = Math.max(0, deltaMinutes)

    totalActualMinutes += actualMinutes
    grossDeficitMinutes += deficitMinutes
    totalSurplusOffsetMinutes += surplusMinutes
    if (actualMinutes >= targetMinutes) {
      targetMetDays += 1
    }

    return {
      dayIndex,
      dayNumber: dayIndex + 1,
      isWeekend: isWeekendDayIndex(dayIndex),
      actualHours,
      actualMinutes,
      targetHours,
      targetMinutes,
      deltaMinutes,
      deltaHours: minutesToHours(deltaMinutes),
      deficitMinutes,
      deficitHours: minutesToHours(deficitMinutes),
      surplusMinutes,
      surplusHours: minutesToHours(surplusMinutes),
      status: getDailySleepStatus(actualMinutes, targetMinutes),
    }
  })

  const netBalanceMinutes = totalActualMinutes - totalTargetMinutes
  const cumulativeDebtMinutes = Math.max(0, totalTargetMinutes - totalActualMinutes)
  const netSurplusMinutes = Math.max(0, netBalanceMinutes)
  const averageSleepMinutes = Math.round(totalActualMinutes / windowDays)
  const averageDeltaMinutes = averageSleepMinutes - targetMinutes
  const targetMetRatio = targetMetDays / windowDays
  const targetMetPercent = Number((targetMetRatio * 100).toFixed(1))

  return {
    ok: true,
    windowDays,
    targetHours,
    targetMinutes,
    totalTargetMinutes,
    totalTargetHours: minutesToHours(totalTargetMinutes),
    totalActualMinutes,
    totalActualHours: minutesToHours(totalActualMinutes),
    averageSleepMinutes,
    averageSleepHours: minutesToHours(averageSleepMinutes),
    averageDeltaMinutes,
    averageDeltaHours: minutesToHours(averageDeltaMinutes),
    netBalanceMinutes,
    netBalanceHours: minutesToHours(netBalanceMinutes),
    cumulativeDebtMinutes,
    cumulativeDebtHours: minutesToHours(cumulativeDebtMinutes),
    netSurplusMinutes,
    netSurplusHours: minutesToHours(netSurplusMinutes),
    grossDeficitMinutes,
    grossDeficitHours: minutesToHours(grossDeficitMinutes),
    totalSurplusOffsetMinutes,
    totalSurplusOffsetHours: minutesToHours(totalSurplusOffsetMinutes),
    targetMetDays,
    targetMetRatio,
    targetMetPercent,
    severity: getSleepDebtSeverity(cumulativeDebtMinutes),
    daily,
    recovery30Min: calculateRecoveryOption(
      cumulativeDebtMinutes,
      targetMinutes,
      RECOVERY_EXTRA_MINUTES_30
    ),
    recovery60Min: calculateRecoveryOption(
      cumulativeDebtMinutes,
      targetMinutes,
      RECOVERY_EXTRA_MINUTES_60
    ),
  }
}
