export const MINUTES_PER_HOUR = 60
export const HOURS_PER_DAY = 24
export const MINUTES_PER_DAY = MINUTES_PER_HOUR * HOURS_PER_DAY
export const MS_PER_DAY = MINUTES_PER_DAY * 60 * 1000

export const DAYS_PER_WEEK = 7
export const DAYS_PER_MONTH = 30
export const DAYS_PER_YEAR = 365

export const MIN_CIGARETTES_PER_DAY = 0.1
export const MAX_CIGARETTES_PER_DAY = 200
export const MIN_PRICE_PER_PACK = 0.01
export const MAX_PRICE_PER_PACK = 100000
export const MIN_CIGARETTES_PER_PACK = 1
export const MAX_CIGARETTES_PER_PACK = 100
export const MIN_QUIT_DAYS = 0
export const MAX_QUIT_DAYS = 36500
export const MAX_PLANNED_FUTURE_DAYS = 3650

export const DEFAULT_CIGARETTES_PER_DAY = 20
export const DEFAULT_PRICE_PER_PACK = 25
export const DEFAULT_CIGARETTES_PER_PACK = 20
export const DEFAULT_QUIT_DAYS = 30
export const ESTIMATED_MINUTES_PER_CIGARETTE = 5

export type QuitInputMode = 'days' | 'date'

export type QuitProgressStatus = 'planned' | 'starting_today' | 'quit'

export type SmokingCessationErrorCode =
  | 'invalid_cigarettes_per_day'
  | 'invalid_price_per_pack'
  | 'invalid_cigarettes_per_pack'
  | 'invalid_input_mode'
  | 'invalid_quit_days'
  | 'invalid_quit_date'
  | 'invalid_reference_date'

export type HealthMilestoneId =
  | '20_min'
  | '12_hours'
  | '24_hours'
  | '48_hours'
  | '72_hours'
  | '2_weeks'
  | '1_month'
  | '1_year'
  | '5_years'
  | '10_years'
  | '15_years'

export type ProjectionPeriodId =
  | '1_week'
  | '1_month'
  | '3_months'
  | '6_months'
  | '1_year'
  | '5_years'
  | '10_years'

export type SmokingPresetId =
  | 'light'
  | 'moderate'
  | 'heavy'
  | 'fresh_start'
  | 'one_year'

export interface SmokingCessationInput {
  cigarettesPerDay: number
  pricePerPack: number
  cigarettesPerPack: number
  inputMode?: QuitInputMode
  quitDays?: number
  quitDate?: string
  referenceDate?: string
}

export interface HealthMilestoneDefinition {
  id: HealthMilestoneId
  thresholdMinutes: number
  thresholdDays: number
}

export interface HealthMilestoneStatus {
  id: HealthMilestoneId
  thresholdMinutes: number
  thresholdDays: number
  achieved: boolean
  progressPercent: number
  remainingMinutes: number
  remainingDays: number
  estimatedDate: string | null
}

export interface SavingsProjection {
  id: ProjectionPeriodId
  days: number
  cigarettesAvoided: number
  packsAvoided: number
  moneySaved: number
  estimatedDate: string | null
}

export interface SmokingCessationSummary {
  ok: true
  inputMode: QuitInputMode
  status: QuitProgressStatus
  cigarettesPerDay: number
  pricePerPack: number
  cigarettesPerPack: number
  pricePerCigarette: number
  packsPerDay: number
  dailyCost: number
  weeklyCost: number
  monthlyCost: number
  yearlySavings: number
  fiveYearSavings: number
  tenYearSavings: number
  quitDays: number
  quitMinutes: number
  daysUntilQuit: number
  quitDate: string | null
  referenceDate: string | null
  savedSoFar: number
  cigarettesAvoided: number
  packsAvoided: number
  timeReclaimedMinutes: number
  timeReclaimedHours: number
  projections: SavingsProjection[]
  milestones: HealthMilestoneStatus[]
  achievedMilestoneCount: number
  totalMilestones: number
  nextMilestone: HealthMilestoneStatus | null
}

export interface SmokingCessationError {
  ok: false
  error: SmokingCessationErrorCode
}

export interface SmokingPreset {
  id: SmokingPresetId
  cigarettesPerDay: number
  pricePerPack: number
  cigarettesPerPack: number
  quitDays: number
}

export const HEALTH_MILESTONE_DEFINITIONS: readonly HealthMilestoneDefinition[] = [
  { id: '20_min', thresholdMinutes: 20, thresholdDays: 20 / MINUTES_PER_DAY },
  { id: '12_hours', thresholdMinutes: 12 * MINUTES_PER_HOUR, thresholdDays: 0.5 },
  { id: '24_hours', thresholdMinutes: MINUTES_PER_DAY, thresholdDays: 1 },
  { id: '48_hours', thresholdMinutes: 2 * MINUTES_PER_DAY, thresholdDays: 2 },
  { id: '72_hours', thresholdMinutes: 3 * MINUTES_PER_DAY, thresholdDays: 3 },
  { id: '2_weeks', thresholdMinutes: 14 * MINUTES_PER_DAY, thresholdDays: 14 },
  { id: '1_month', thresholdMinutes: 30 * MINUTES_PER_DAY, thresholdDays: 30 },
  { id: '1_year', thresholdMinutes: DAYS_PER_YEAR * MINUTES_PER_DAY, thresholdDays: DAYS_PER_YEAR },
  { id: '5_years', thresholdMinutes: 5 * DAYS_PER_YEAR * MINUTES_PER_DAY, thresholdDays: 5 * DAYS_PER_YEAR },
  { id: '10_years', thresholdMinutes: 10 * DAYS_PER_YEAR * MINUTES_PER_DAY, thresholdDays: 10 * DAYS_PER_YEAR },
  { id: '15_years', thresholdMinutes: 15 * DAYS_PER_YEAR * MINUTES_PER_DAY, thresholdDays: 15 * DAYS_PER_YEAR },
] as const

export const PROJECTION_PERIODS: readonly { id: ProjectionPeriodId; days: number }[] = [
  { id: '1_week', days: DAYS_PER_WEEK },
  { id: '1_month', days: DAYS_PER_MONTH },
  { id: '3_months', days: 90 },
  { id: '6_months', days: 180 },
  { id: '1_year', days: DAYS_PER_YEAR },
  { id: '5_years', days: 5 * DAYS_PER_YEAR },
  { id: '10_years', days: 10 * DAYS_PER_YEAR },
] as const

export const SMOKING_PRESETS: readonly SmokingPreset[] = [
  {
    id: 'light',
    cigarettesPerDay: 5,
    pricePerPack: 25,
    cigarettesPerPack: 20,
    quitDays: 30,
  },
  {
    id: 'moderate',
    cigarettesPerDay: 20,
    pricePerPack: 25,
    cigarettesPerPack: 20,
    quitDays: 30,
  },
  {
    id: 'heavy',
    cigarettesPerDay: 40,
    pricePerPack: 30,
    cigarettesPerPack: 20,
    quitDays: 90,
  },
  {
    id: 'fresh_start',
    cigarettesPerDay: 15,
    pricePerPack: 25,
    cigarettesPerPack: 20,
    quitDays: 1,
  },
  {
    id: 'one_year',
    cigarettesPerDay: 20,
    pricePerPack: 25,
    cigarettesPerPack: 20,
    quitDays: 365,
  },
] as const

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function formatLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseIsoDate(
  dateStr: string
): { year: number; month: number; day: number; utcMs: number } | null {
  if (typeof dateStr !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }
  const utcMs = Date.UTC(year, month - 1, day)
  const check = new Date(utcMs)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day, utcMs }
}

export function formatUtcIsoDate(utcMs: number): string {
  const date = new Date(utcMs)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDaysToIsoDate(dateStr: string, days: number): string | null {
  const parsed = parseIsoDate(dateStr)
  if (!parsed || !Number.isFinite(days)) return null
  return formatUtcIsoDate(parsed.utcMs + Math.round(days) * MS_PER_DAY)
}

export function diffIsoDateDays(fromDateStr: string, toDateStr: string): number | null {
  const from = parseIsoDate(fromDateStr)
  const to = parseIsoDate(toDateStr)
  if (!from || !to) return null
  return Math.round((to.utcMs - from.utcMs) / MS_PER_DAY)
}

export function calculateSmokingCessationSavings(
  input: SmokingCessationInput
): SmokingCessationSummary | SmokingCessationError {
  const { cigarettesPerDay, pricePerPack, cigarettesPerPack } = input
  const inputMode: QuitInputMode = input.inputMode ?? 'days'

  if (
    !Number.isFinite(cigarettesPerDay) ||
    cigarettesPerDay < MIN_CIGARETTES_PER_DAY ||
    cigarettesPerDay > MAX_CIGARETTES_PER_DAY
  ) {
    return { ok: false, error: 'invalid_cigarettes_per_day' }
  }

  if (
    !Number.isFinite(pricePerPack) ||
    pricePerPack < MIN_PRICE_PER_PACK ||
    pricePerPack > MAX_PRICE_PER_PACK
  ) {
    return { ok: false, error: 'invalid_price_per_pack' }
  }

  if (
    !Number.isFinite(cigarettesPerPack) ||
    !Number.isInteger(cigarettesPerPack) ||
    cigarettesPerPack < MIN_CIGARETTES_PER_PACK ||
    cigarettesPerPack > MAX_CIGARETTES_PER_PACK
  ) {
    return { ok: false, error: 'invalid_cigarettes_per_pack' }
  }

  if (inputMode !== 'days' && inputMode !== 'date') {
    return { ok: false, error: 'invalid_input_mode' }
  }

  let quitDays = 0
  let daysUntilQuit = 0
  let quitDateNormalized: string | null = null
  let referenceDateNormalized: string | null = null
  let status: QuitProgressStatus = 'starting_today'

  if (input.referenceDate !== undefined) {
    const parsedRef = parseIsoDate(input.referenceDate)
    if (!parsedRef) {
      return { ok: false, error: 'invalid_reference_date' }
    }
    referenceDateNormalized = formatUtcIsoDate(parsedRef.utcMs)
  }

  if (inputMode === 'days') {
    const rawDays = input.quitDays
    if (
      rawDays === undefined ||
      !Number.isFinite(rawDays) ||
      rawDays < MIN_QUIT_DAYS ||
      rawDays > MAX_QUIT_DAYS
    ) {
      return { ok: false, error: 'invalid_quit_days' }
    }
    quitDays = rawDays
    daysUntilQuit = 0
    status = quitDays > 0 ? 'quit' : 'starting_today'
    if (referenceDateNormalized) {
      quitDateNormalized = addDaysToIsoDate(referenceDateNormalized, -Math.floor(quitDays))
    }
  } else {
    if (!input.quitDate) {
      return { ok: false, error: 'invalid_quit_date' }
    }
    const parsedQuit = parseIsoDate(input.quitDate)
    if (!parsedQuit) {
      return { ok: false, error: 'invalid_quit_date' }
    }
    quitDateNormalized = formatUtcIsoDate(parsedQuit.utcMs)
    const effectiveRef = referenceDateNormalized ?? formatLocalIsoDate()
    const parsedRef = parseIsoDate(effectiveRef)
    if (!parsedRef) {
      return { ok: false, error: 'invalid_reference_date' }
    }
    referenceDateNormalized = formatUtcIsoDate(parsedRef.utcMs)

    const diffDays = Math.round((parsedRef.utcMs - parsedQuit.utcMs) / MS_PER_DAY)
    if (diffDays > MAX_QUIT_DAYS || -diffDays > MAX_PLANNED_FUTURE_DAYS) {
      return { ok: false, error: 'invalid_quit_date' }
    }
    if (diffDays < 0) {
      status = 'planned'
      quitDays = 0
      daysUntilQuit = -diffDays
    } else if (diffDays === 0) {
      status = 'starting_today'
      quitDays = 0
      daysUntilQuit = 0
    } else {
      status = 'quit'
      quitDays = diffDays
      daysUntilQuit = 0
    }
  }

  const pricePerCigaretteExact = pricePerPack / cigarettesPerPack
  const packsPerDayExact = cigarettesPerDay / cigarettesPerPack
  const dailyCostExact = packsPerDayExact * pricePerPack

  const weeklyCostExact = dailyCostExact * DAYS_PER_WEEK
  const monthlyCostExact = dailyCostExact * DAYS_PER_MONTH
  const yearlySavingsExact = dailyCostExact * DAYS_PER_YEAR
  const fiveYearSavingsExact = yearlySavingsExact * 5
  const tenYearSavingsExact = yearlySavingsExact * 10

  const quitMinutes = roundTo(quitDays * MINUTES_PER_DAY, 2)
  const cigarettesAvoidedExact = quitDays * cigarettesPerDay
  const packsAvoidedExact = quitDays * packsPerDayExact
  const savedSoFarExact = quitDays * dailyCostExact
  const timeReclaimedMinutesExact = cigarettesAvoidedExact * ESTIMATED_MINUTES_PER_CIGARETTE

  const anchorIsoDate = quitDateNormalized ?? referenceDateNormalized

  const projections: SavingsProjection[] = PROJECTION_PERIODS.map(period => ({
    id: period.id,
    days: period.days,
    cigarettesAvoided: roundTo(period.days * cigarettesPerDay, 1),
    packsAvoided: roundTo(period.days * packsPerDayExact, 2),
    moneySaved: roundTo(period.days * dailyCostExact, 2),
    estimatedDate: anchorIsoDate ? addDaysToIsoDate(anchorIsoDate, period.days) : null,
  }))

  const milestones: HealthMilestoneStatus[] = HEALTH_MILESTONE_DEFINITIONS.map(def => {
    const achieved = status !== 'planned' && quitMinutes >= def.thresholdMinutes
    const progressPercent =
      status === 'planned'
        ? 0
        : Math.min(100, roundTo((quitMinutes / def.thresholdMinutes) * 100, 1))
    const remainingMinutes =
      status === 'planned'
        ? roundTo(daysUntilQuit * MINUTES_PER_DAY + def.thresholdMinutes, 2)
        : Math.max(0, roundTo(def.thresholdMinutes - quitMinutes, 2))
    const remainingDays = roundTo(remainingMinutes / MINUTES_PER_DAY, 2)
    const estimatedDate = anchorIsoDate
      ? addDaysToIsoDate(anchorIsoDate, Math.ceil(def.thresholdDays))
      : null

    return {
      id: def.id,
      thresholdMinutes: def.thresholdMinutes,
      thresholdDays: def.thresholdDays,
      achieved,
      progressPercent,
      remainingMinutes,
      remainingDays,
      estimatedDate,
    }
  })

  const achievedMilestoneCount = milestones.filter(m => m.achieved).length
  const nextMilestone = milestones.find(m => !m.achieved) ?? null

  return {
    ok: true,
    inputMode,
    status,
    cigarettesPerDay,
    pricePerPack,
    cigarettesPerPack,
    pricePerCigarette: roundTo(pricePerCigaretteExact, 4),
    packsPerDay: roundTo(packsPerDayExact, 3),
    dailyCost: roundTo(dailyCostExact, 2),
    weeklyCost: roundTo(weeklyCostExact, 2),
    monthlyCost: roundTo(monthlyCostExact, 2),
    yearlySavings: roundTo(yearlySavingsExact, 2),
    fiveYearSavings: roundTo(fiveYearSavingsExact, 2),
    tenYearSavings: roundTo(tenYearSavingsExact, 2),
    quitDays: roundTo(quitDays, 4),
    quitMinutes,
    daysUntilQuit,
    quitDate: quitDateNormalized,
    referenceDate: referenceDateNormalized,
    savedSoFar: roundTo(savedSoFarExact, 2),
    cigarettesAvoided: roundTo(cigarettesAvoidedExact, 1),
    packsAvoided: roundTo(packsAvoidedExact, 2),
    timeReclaimedMinutes: roundTo(timeReclaimedMinutesExact, 1),
    timeReclaimedHours: roundTo(timeReclaimedMinutesExact / MINUTES_PER_HOUR, 2),
    projections,
    milestones,
    achievedMilestoneCount,
    totalMilestones: milestones.length,
    nextMilestone,
  }
}
