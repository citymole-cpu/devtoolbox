import {
  MINUTES_PER_DAY,
  formatMinutesAsHHMM,
  getCurrentTimeHHMM,
  parseTimeHHMM,
  type ParsedTime,
} from './sleepCycleCalculator'

export type DrinkPresetId =
  | 'espresso'
  | 'americano'
  | 'latte'
  | 'black_tea'
  | 'green_tea'
  | 'cola'
  | 'energy_drink'

export type DrinkId = DrinkPresetId | 'custom'

export type DayOffset = 0 | -1

export type DailyLimitLevel = 'low' | 'moderate' | 'exceeded'

export type BodyCaffeineLevel = 'sleep_friendly' | 'mild' | 'elevated' | 'high'

export type CaffeineErrorCode =
  | 'no_drinks_selected'
  | 'invalid_current_time'
  | 'invalid_half_life'
  | 'invalid_drink_type'
  | 'invalid_servings'
  | 'invalid_custom_mg'
  | 'invalid_intake_time'
  | 'invalid_day_offset'
  | 'intake_in_future'

export interface DrinkPresetInfo {
  id: DrinkPresetId
  caffeineMg: number
  servingMl: number
}

export const DEFAULT_HALF_LIFE_HOURS = 5
export const MIN_HALF_LIFE_HOURS = 3
export const MAX_HALF_LIFE_HOURS = 7

export const ADULT_DAILY_LIMIT_MG = 400
export const SENSITIVE_DAILY_LIMIT_MG = 200
export const SLEEP_THRESHOLD_MG = 50

export const MIN_SERVINGS = 0.25
export const MAX_SERVINGS = 50
export const MIN_CUSTOM_MG = 1
export const MAX_CUSTOM_MG = 1000

export const CAFFEINE_PRESET_DRINKS: readonly DrinkPresetInfo[] = [
  { id: 'espresso', caffeineMg: 63, servingMl: 30 },
  { id: 'americano', caffeineMg: 150, servingMl: 355 },
  { id: 'latte', caffeineMg: 75, servingMl: 355 },
  { id: 'black_tea', caffeineMg: 47, servingMl: 240 },
  { id: 'green_tea', caffeineMg: 28, servingMl: 240 },
  { id: 'cola', caffeineMg: 34, servingMl: 355 },
  { id: 'energy_drink', caffeineMg: 80, servingMl: 250 },
] as const

export const CAFFEINE_PRESET_MAP: Record<DrinkPresetId, DrinkPresetInfo> = {
  espresso: CAFFEINE_PRESET_DRINKS[0],
  americano: CAFFEINE_PRESET_DRINKS[1],
  latte: CAFFEINE_PRESET_DRINKS[2],
  black_tea: CAFFEINE_PRESET_DRINKS[3],
  green_tea: CAFFEINE_PRESET_DRINKS[4],
  cola: CAFFEINE_PRESET_DRINKS[5],
  energy_drink: CAFFEINE_PRESET_DRINKS[6],
}

export interface CaffeineIntakeEntry {
  id?: string
  drinkId: DrinkId
  servings: number
  intakeTime: string
  dayOffset?: DayOffset
  customMgPerServing?: number
}

export interface CaffeineCalculationInput {
  entries: CaffeineIntakeEntry[]
  currentTime: string
  halfLifeHours?: number
}

export interface CaffeineEntryBreakdown {
  id: string
  drinkId: DrinkId
  servings: number
  mgPerServing: number
  intakeMg: number
  intakeTime: ParsedTime
  dayOffset: DayOffset
  elapsedHours: number
  remainingMg: number
  metabolizedMg: number
  percentRemaining: number
}

export interface CaffeineTimelinePoint {
  offsetHours: number
  time: ParsedTime
  dayOffset: number
  remainingMg: number
  bodyLevel: BodyCaffeineLevel
  isBelowThreshold: boolean
}

export interface CaffeineCurvePoint {
  relativeMinutesFromNow: number
  time: ParsedTime
  dayOffset: number
  remainingMg: number
}

export interface CaffeineCalculationData {
  currentTime: ParsedTime
  halfLifeHours: number
  entries: CaffeineEntryBreakdown[]
  totalIntakeMg: number
  currentRemainingMg: number
  rawCurrentRemainingMg: number
  metabolizedMg: number
  dailyLimitMg: number
  dailyLimitPercent: number
  remainingAllowanceMg: number
  excessOverLimitMg: number
  dailyLimitLevel: DailyLimitLevel
  bodyLevel: BodyCaffeineLevel
  thresholdMg: number
  alreadyBelowThreshold: boolean
  isAtOrBelowThreshold: boolean
  hoursToBelowThreshold: number
  minutesToBelowThreshold: number
  belowThresholdTime: ParsedTime
  belowThresholdDayOffset: number
  timelinePoints: CaffeineTimelinePoint[]
  curvePoints: CaffeineCurvePoint[]
}

export type CaffeineCalculationResult =
  | { ok: true; data: CaffeineCalculationData }
  | { ok: false; error: CaffeineErrorCode }

export { getCurrentTimeHHMM, formatMinutesAsHHMM, parseTimeHHMM }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Exponential first-order elimination model:
 * C(t) = C0 * (0.5)^(elapsedHours / halfLifeHours)
 */
export function remainingAtElapsedHours(
  initialMg: number,
  elapsedHours: number,
  halfLifeHours: number = DEFAULT_HALF_LIFE_HOURS
): number {
  if (elapsedHours <= 0) return initialMg
  return initialMg * Math.pow(0.5, elapsedHours / halfLifeHours)
}

/**
 * Computes hours required for caffeine level `currentMg` to decay to `thresholdMg`.
 * Returns 0 when already at or below threshold.
 */
export function hoursUntilThreshold(
  currentMg: number,
  thresholdMg: number = SLEEP_THRESHOLD_MG,
  halfLifeHours: number = DEFAULT_HALF_LIFE_HOURS
): number {
  if (currentMg <= thresholdMg || currentMg <= 0) return 0
  return halfLifeHours * Math.log2(currentMg / thresholdMg)
}

export function classifyDailyLimit(totalIntakeMg: number): DailyLimitLevel {
  if (totalIntakeMg <= SENSITIVE_DAILY_LIMIT_MG) return 'low'
  if (totalIntakeMg <= ADULT_DAILY_LIMIT_MG) return 'moderate'
  return 'exceeded'
}

export function classifyBodyCaffeineLevel(remainingMg: number): BodyCaffeineLevel {
  if (remainingMg < SLEEP_THRESHOLD_MG) return 'sleep_friendly'
  if (remainingMg < 100) return 'mild'
  if (remainingMg < 200) return 'elevated'
  return 'high'
}

function isValidPresetDrink(drinkId: string): drinkId is DrinkPresetId {
  return Object.prototype.hasOwnProperty.call(CAFFEINE_PRESET_MAP, drinkId)
}

export function calculateCaffeine(
  input: CaffeineCalculationInput
): CaffeineCalculationResult {
  const parsedCurrent = parseTimeHHMM(input.currentTime)
  if (!parsedCurrent) {
    return { ok: false, error: 'invalid_current_time' }
  }

  const halfLifeHours =
    input.halfLifeHours === undefined ? DEFAULT_HALF_LIFE_HOURS : input.halfLifeHours
  if (
    !Number.isFinite(halfLifeHours) ||
    halfLifeHours < MIN_HALF_LIFE_HOURS ||
    halfLifeHours > MAX_HALF_LIFE_HOURS
  ) {
    return { ok: false, error: 'invalid_half_life' }
  }

  if (!Array.isArray(input.entries) || input.entries.length === 0) {
    return { ok: false, error: 'no_drinks_selected' }
  }

  const currentAbsMinutes = parsedCurrent.totalMinutes
  const normalizedEntries: Array<{
    id: string
    drinkId: DrinkId
    servings: number
    mgPerServing: number
    intakeMg: number
    intakeTime: ParsedTime
    dayOffset: DayOffset
    intakeAbsMinutes: number
  }> = []

  for (let i = 0; i < input.entries.length; i++) {
    const raw = input.entries[i]
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'invalid_drink_type' }
    }

    let mgPerServing: number
    if (raw.drinkId === 'custom') {
      const customMg = raw.customMgPerServing
      if (
        customMg === undefined ||
        !Number.isFinite(customMg) ||
        customMg < MIN_CUSTOM_MG ||
        customMg > MAX_CUSTOM_MG
      ) {
        return { ok: false, error: 'invalid_custom_mg' }
      }
      mgPerServing = customMg
    } else if (typeof raw.drinkId === 'string' && isValidPresetDrink(raw.drinkId)) {
      mgPerServing = CAFFEINE_PRESET_MAP[raw.drinkId].caffeineMg
    } else {
      return { ok: false, error: 'invalid_drink_type' }
    }

    if (
      !Number.isFinite(raw.servings) ||
      raw.servings <= 0 ||
      raw.servings < MIN_SERVINGS ||
      raw.servings > MAX_SERVINGS
    ) {
      return { ok: false, error: 'invalid_servings' }
    }

    const dayOffset = raw.dayOffset === undefined ? 0 : raw.dayOffset
    if (dayOffset !== 0 && dayOffset !== -1) {
      return { ok: false, error: 'invalid_day_offset' }
    }

    const parsedIntake = parseTimeHHMM(raw.intakeTime)
    if (!parsedIntake) {
      return { ok: false, error: 'invalid_intake_time' }
    }

    const intakeAbsMinutes = dayOffset * MINUTES_PER_DAY + parsedIntake.totalMinutes
    if (intakeAbsMinutes > currentAbsMinutes) {
      return { ok: false, error: 'intake_in_future' }
    }

    const intakeMg = raw.servings * mgPerServing
    normalizedEntries.push({
      id: raw.id ?? `${raw.drinkId}-${i}`,
      drinkId: raw.drinkId,
      servings: roundTo(raw.servings, 2),
      mgPerServing: roundTo(mgPerServing, 1),
      intakeMg,
      intakeTime: parsedIntake,
      dayOffset,
      intakeAbsMinutes,
    })
  }

  const breakdowns: CaffeineEntryBreakdown[] = normalizedEntries.map(entry => {
    const elapsedHours = (currentAbsMinutes - entry.intakeAbsMinutes) / 60
    const rawRem = remainingAtElapsedHours(entry.intakeMg, elapsedHours, halfLifeHours)
    const remainingMg = roundTo(rawRem, 1)
    const intakeRounded = roundTo(entry.intakeMg, 1)
    const metabolizedMg = roundTo(Math.max(0, entry.intakeMg - rawRem), 1)
    const percentRemaining =
      entry.intakeMg > 0 ? roundTo((rawRem / entry.intakeMg) * 100, 1) : 0

    return {
      id: entry.id,
      drinkId: entry.drinkId,
      servings: entry.servings,
      mgPerServing: entry.mgPerServing,
      intakeMg: intakeRounded,
      intakeTime: entry.intakeTime,
      dayOffset: entry.dayOffset,
      elapsedHours: roundTo(elapsedHours, 2),
      remainingMg,
      metabolizedMg,
      percentRemaining,
    }
  })

  const rawTotalIntake = normalizedEntries.reduce((sum, e) => sum + e.intakeMg, 0)
  const rawCurrentRemaining = normalizedEntries.reduce((sum, e) => {
    const elapsedHours = (currentAbsMinutes - e.intakeAbsMinutes) / 60
    return sum + remainingAtElapsedHours(e.intakeMg, elapsedHours, halfLifeHours)
  }, 0)

  const totalIntakeMg = roundTo(rawTotalIntake, 1)
  const currentRemainingMg = roundTo(rawCurrentRemaining, 1)
  const metabolizedMg = roundTo(Math.max(0, rawTotalIntake - rawCurrentRemaining), 1)

  const dailyLimitPercent = roundTo((rawTotalIntake / ADULT_DAILY_LIMIT_MG) * 100, 1)
  const remainingAllowanceMg = roundTo(
    Math.max(0, ADULT_DAILY_LIMIT_MG - rawTotalIntake),
    1
  )
  const excessOverLimitMg = roundTo(
    Math.max(0, rawTotalIntake - ADULT_DAILY_LIMIT_MG),
    1
  )

  const alreadyBelowThreshold = rawCurrentRemaining < SLEEP_THRESHOLD_MG
  const isAtOrBelowThreshold = rawCurrentRemaining <= SLEEP_THRESHOLD_MG
  const rawHoursTo50 = hoursUntilThreshold(
    rawCurrentRemaining,
    SLEEP_THRESHOLD_MG,
    halfLifeHours
  )
  const hoursToBelowThreshold = roundTo(rawHoursTo50, 2)
  const minutesToBelowThreshold = Math.round(rawHoursTo50 * 60)
  const targetTotalMinutes = currentAbsMinutes + minutesToBelowThreshold
  const belowThresholdTime = formatMinutesAsHHMM(targetTotalMinutes)
  const belowThresholdDayOffset = Math.floor(targetTotalMinutes / MINUTES_PER_DAY)

  const timelineOffsets = [0, 2, 4, 6, 8, 10, 12, 14, 16]
  const timelinePoints: CaffeineTimelinePoint[] = timelineOffsets.map(offsetHours => {
    const pointTotalMinutes = currentAbsMinutes + offsetHours * 60
    const rawPointRem = remainingAtElapsedHours(
      rawCurrentRemaining,
      offsetHours,
      halfLifeHours
    )
    const rem = roundTo(rawPointRem, 1)
    return {
      offsetHours,
      time: formatMinutesAsHHMM(pointTotalMinutes),
      dayOffset: Math.floor(pointTotalMinutes / MINUTES_PER_DAY),
      remainingMg: rem,
      bodyLevel: classifyBodyCaffeineLevel(rawPointRem),
      isBelowThreshold: rawPointRem < SLEEP_THRESHOLD_MG,
    }
  })

  // Build curve from earliest intake (capped at 16h prior) to +16h after now
  const earliestIntakeAbs = Math.min(
    ...normalizedEntries.map(e => e.intakeAbsMinutes)
  )
  const minRelMinutes = Math.max(-16 * 60, earliestIntakeAbs - currentAbsMinutes)
  const maxRelMinutes = 16 * 60

  const sampleSet = new Set<number>()
  for (let m = Math.ceil(minRelMinutes / 30) * 30; m <= maxRelMinutes; m += 30) {
    sampleSet.add(m)
  }
  sampleSet.add(minRelMinutes)
  sampleSet.add(0)
  sampleSet.add(maxRelMinutes)
  if (!isAtOrBelowThreshold && minutesToBelowThreshold <= maxRelMinutes) {
    sampleSet.add(minutesToBelowThreshold)
  }
  for (const e of normalizedEntries) {
    const rel = e.intakeAbsMinutes - currentAbsMinutes
    if (rel >= minRelMinutes && rel <= maxRelMinutes) {
      if (rel > minRelMinutes) sampleSet.add(rel - 1)
      sampleSet.add(rel)
    }
  }

  const sortedRelMinutes = [...sampleSet].sort((a, b) => a - b)
  const curvePoints: CaffeineCurvePoint[] = sortedRelMinutes.map(relMin => {
    const absMin = currentAbsMinutes + relMin
    const rawRem = normalizedEntries.reduce((sum, entry) => {
      if (entry.intakeAbsMinutes > absMin) return sum
      const elapsedHours = (absMin - entry.intakeAbsMinutes) / 60
      return sum + remainingAtElapsedHours(entry.intakeMg, elapsedHours, halfLifeHours)
    }, 0)
    return {
      relativeMinutesFromNow: relMin,
      time: formatMinutesAsHHMM(absMin),
      dayOffset: Math.floor(absMin / MINUTES_PER_DAY),
      remainingMg: roundTo(rawRem, 1),
    }
  })

  return {
    ok: true,
    data: {
      currentTime: parsedCurrent,
      halfLifeHours,
      entries: breakdowns,
      totalIntakeMg,
      currentRemainingMg,
      rawCurrentRemainingMg: rawCurrentRemaining,
      metabolizedMg,
      dailyLimitMg: ADULT_DAILY_LIMIT_MG,
      dailyLimitPercent,
      remainingAllowanceMg,
      excessOverLimitMg,
      dailyLimitLevel: classifyDailyLimit(rawTotalIntake),
      bodyLevel: classifyBodyCaffeineLevel(rawCurrentRemaining),
      thresholdMg: SLEEP_THRESHOLD_MG,
      alreadyBelowThreshold,
      isAtOrBelowThreshold,
      hoursToBelowThreshold,
      minutesToBelowThreshold,
      belowThresholdTime,
      belowThresholdDayOffset,
      timelinePoints,
      curvePoints,
    },
  }
}
