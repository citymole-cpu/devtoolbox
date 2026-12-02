import {
  ACTIVITY_LEVELS,
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  getActivityFactor,
  type ActivityLevelId,
  type BiologicalGender,
} from './dailyCalorieCalculator'

export {
  ACTIVITY_LEVELS,
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  type ActivityLevelId,
  type BiologicalGender,
}

export const KCAL_PER_KG_FAT = 7700
export const MIN_WEEKLY_LOSS_KG = 0.25
export const MAX_WEEKLY_LOSS_KG = 1.0
export const MIN_DAILY_DEFICIT_KCAL = 100
export const MAX_DAILY_DEFICIT_KCAL = 1100 // 1.0 kg/week * 7700 / 7
export const FALLBACK_WEEKLY_LOSS_KG = 0.5
export const FALLBACK_DAILY_DEFICIT_KCAL = 550 // 0.5 kg/week * 7700 / 7
export const FAST_LOSS_WARNING_WEEKLY_KG = 0.75
export const UNDERWEIGHT_BMI_THRESHOLD = 18.5

export const SAFE_MIN_CALORIES: Record<BiologicalGender, number> = {
  female: 1200,
  male: 1500,
}

export type WeightLossPlanMode = 'deficit' | 'pace'

export type WeightLossErrorCode =
  | 'invalid_gender'
  | 'invalid_age'
  | 'invalid_height'
  | 'invalid_current_weight'
  | 'invalid_target_weight'
  | 'invalid_activity'
  | 'invalid_daily_deficit'
  | 'invalid_weekly_loss'
  | 'target_above_current'
  | 'target_equals_current'

export type SafetyFloorAdjustment =
  | 'none'
  | 'recalculated_half_kg'
  | 'clamped_to_floor'
  | 'tdee_at_or_below_floor'

export interface WeightLossPlanInput {
  gender: BiologicalGender
  age: number
  heightCm: number
  currentWeightKg: number
  targetWeightKg: number
  activityLevel: ActivityLevelId
  planMode: WeightLossPlanMode
  dailyDeficitKcal: number
  weeklyLossKg: number
  startDate?: Date
}

export interface WeightLossPlanRawInput {
  gender: string
  age: string
  heightCm: string
  currentWeightKg: string
  targetWeightKg: string
  activityLevel: string
  planMode: WeightLossPlanMode
  dailyDeficitKcal: string
  weeklyLossKg: string
  startDate?: Date
}

export interface WeeklyWeightPoint {
  week: number
  day: number
  date: string
  weightKg: number
  lostKg: number
}

export interface WeightLossPlanData {
  gender: BiologicalGender
  age: number
  heightCm: number
  currentWeightKg: number
  targetWeightKg: number
  weightToLoseKg: number
  activityLevel: ActivityLevelId
  activityFactor: number
  planMode: WeightLossPlanMode
  rawBmr: number
  rawTdee: number
  bmr: number
  tdee: number
  minSafeCalories: number
  requestedDailyDeficit: number
  requestedWeeklyLossKg: number
  requestedDailyCalories: number
  hitSafetyFloor: boolean
  safetyAdjustment: SafetyFloorAdjustment
  halfKgFallbackIntake: number
  recommendedDailyCalories: number
  effectiveDailyDeficit: number
  effectiveWeeklyLossKg: number
  totalDeficitKcal: number
  estimatedDays: number | null
  estimatedWeeks: number | null
  startDate: string
  estimatedTargetDate: string | null
  isFastLoss: boolean
  currentBmi: number
  targetBmi: number
  isTargetBmiUnderweight: boolean
  weeklyCurve: WeeklyWeightPoint[]
}

export type WeightLossPlanResult =
  | { ok: true; data: WeightLossPlanData }
  | { ok: false; error: WeightLossErrorCode }

function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addLocalDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days)
}

function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100
  return Number((weightKg / (heightM * heightM)).toFixed(1))
}

/**
 * Calculate weight loss timeline, safe daily calorie intake, and weekly curve
 * using Mifflin-St Jeor BMR/TDEE and 7,700 kcal per kg body fat.
 */
export function calculateWeightLossPlan(
  input: WeightLossPlanInput
): WeightLossPlanResult {
  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }
  if (!Number.isFinite(input.age) || input.age < MIN_AGE || input.age > MAX_AGE) {
    return { ok: false, error: 'invalid_age' }
  }
  if (
    !Number.isFinite(input.heightCm) ||
    input.heightCm < MIN_HEIGHT_CM ||
    input.heightCm > MAX_HEIGHT_CM
  ) {
    return { ok: false, error: 'invalid_height' }
  }
  if (
    !Number.isFinite(input.currentWeightKg) ||
    input.currentWeightKg < MIN_WEIGHT_KG ||
    input.currentWeightKg > MAX_WEIGHT_KG
  ) {
    return { ok: false, error: 'invalid_current_weight' }
  }
  if (
    !Number.isFinite(input.targetWeightKg) ||
    input.targetWeightKg < MIN_WEIGHT_KG ||
    input.targetWeightKg > MAX_WEIGHT_KG
  ) {
    return { ok: false, error: 'invalid_target_weight' }
  }

  const activityFactor = getActivityFactor(input.activityLevel)
  if (activityFactor === null) {
    return { ok: false, error: 'invalid_activity' }
  }

  let requestedDailyDeficit: number
  let requestedWeeklyLossKg: number

  if (input.planMode === 'pace') {
    if (
      !Number.isFinite(input.weeklyLossKg) ||
      input.weeklyLossKg < MIN_WEEKLY_LOSS_KG ||
      input.weeklyLossKg > MAX_WEEKLY_LOSS_KG
    ) {
      return { ok: false, error: 'invalid_weekly_loss' }
    }
    requestedWeeklyLossKg = Number(input.weeklyLossKg.toFixed(2))
    requestedDailyDeficit = Math.round((input.weeklyLossKg * KCAL_PER_KG_FAT) / 7)
  } else {
    if (
      !Number.isFinite(input.dailyDeficitKcal) ||
      input.dailyDeficitKcal < MIN_DAILY_DEFICIT_KCAL ||
      input.dailyDeficitKcal > MAX_DAILY_DEFICIT_KCAL
    ) {
      return { ok: false, error: 'invalid_daily_deficit' }
    }
    requestedDailyDeficit = Math.round(input.dailyDeficitKcal)
    requestedWeeklyLossKg = Number(
      ((requestedDailyDeficit * 7) / KCAL_PER_KG_FAT).toFixed(2)
    )
  }

  if (input.targetWeightKg > input.currentWeightKg) {
    return { ok: false, error: 'target_above_current' }
  }
  if (input.targetWeightKg === input.currentWeightKg) {
    return { ok: false, error: 'target_equals_current' }
  }

  const genderOffset = input.gender === 'male' ? 5 : -161
  const rawBmr =
    10 * input.currentWeightKg + 6.25 * input.heightCm - 5 * input.age + genderOffset
  const rawTdee = rawBmr * activityFactor
  const bmr = Math.round(rawBmr)
  const tdee = Math.round(rawTdee)

  const minSafeCalories = SAFE_MIN_CALORIES[input.gender]
  const requestedDailyCalories = tdee - requestedDailyDeficit
  const halfKgFallbackIntake = tdee - FALLBACK_DAILY_DEFICIT_KCAL

  let hitSafetyFloor = false
  let safetyAdjustment: SafetyFloorAdjustment = 'none'
  let recommendedDailyCalories = requestedDailyCalories
  let effectiveDailyDeficit = requestedDailyDeficit

  if (requestedDailyCalories < minSafeCalories) {
    hitSafetyFloor = true
    if (halfKgFallbackIntake >= minSafeCalories) {
      safetyAdjustment = 'recalculated_half_kg'
      recommendedDailyCalories = halfKgFallbackIntake
      effectiveDailyDeficit = FALLBACK_DAILY_DEFICIT_KCAL
    } else if (tdee > minSafeCalories) {
      safetyAdjustment = 'clamped_to_floor'
      recommendedDailyCalories = minSafeCalories
      effectiveDailyDeficit = tdee - minSafeCalories
    } else {
      safetyAdjustment = 'tdee_at_or_below_floor'
      recommendedDailyCalories = minSafeCalories
      effectiveDailyDeficit = 0
    }
  }

  const effectiveWeeklyLossKg = Number(
    ((effectiveDailyDeficit * 7) / KCAL_PER_KG_FAT).toFixed(2)
  )

  const weightToLoseKg = Number(
    (input.currentWeightKg - input.targetWeightKg).toFixed(2)
  )
  const totalDeficitKcal = Math.round(weightToLoseKg * KCAL_PER_KG_FAT)

  const baseDate = input.startDate ? new Date(input.startDate) : new Date()
  const startDate = formatLocalDate(baseDate)

  let estimatedDays: number | null = null
  let estimatedWeeks: number | null = null
  let estimatedTargetDate: string | null = null
  const weeklyCurve: WeeklyWeightPoint[] = []

  if (effectiveDailyDeficit > 0) {
    estimatedDays = Math.ceil(totalDeficitKcal / effectiveDailyDeficit)
    estimatedWeeks = Number((estimatedDays / 7).toFixed(1))
    estimatedTargetDate = formatLocalDate(addLocalDays(baseDate, estimatedDays))

    const totalWeeks = Math.ceil(estimatedDays / 7)
    for (let week = 0; week <= totalWeeks; week += 1) {
      const day = Math.min(week * 7, estimatedDays)
      const lostKgRaw = (day * effectiveDailyDeficit) / KCAL_PER_KG_FAT
      const weightKg = Math.max(
        input.targetWeightKg,
        Number((input.currentWeightKg - lostKgRaw).toFixed(2))
      )
      const lostKg = Number((input.currentWeightKg - weightKg).toFixed(2))
      weeklyCurve.push({
        week,
        day,
        date: formatLocalDate(addLocalDays(baseDate, day)),
        weightKg,
        lostKg,
      })
    }
  }

  const currentBmi = calculateBmi(input.currentWeightKg, input.heightCm)
  const targetBmi = calculateBmi(input.targetWeightKg, input.heightCm)

  return {
    ok: true,
    data: {
      gender: input.gender,
      age: input.age,
      heightCm: input.heightCm,
      currentWeightKg: input.currentWeightKg,
      targetWeightKg: input.targetWeightKg,
      weightToLoseKg,
      activityLevel: input.activityLevel,
      activityFactor,
      planMode: input.planMode,
      rawBmr,
      rawTdee,
      bmr,
      tdee,
      minSafeCalories,
      requestedDailyDeficit,
      requestedWeeklyLossKg,
      requestedDailyCalories,
      hitSafetyFloor,
      safetyAdjustment,
      halfKgFallbackIntake,
      recommendedDailyCalories,
      effectiveDailyDeficit,
      effectiveWeeklyLossKg,
      totalDeficitKcal,
      estimatedDays,
      estimatedWeeks,
      startDate,
      estimatedTargetDate,
      isFastLoss: effectiveWeeklyLossKg >= FAST_LOSS_WARNING_WEEKLY_KG,
      currentBmi,
      targetBmi,
      isTargetBmiUnderweight: targetBmi < UNDERWEIGHT_BMI_THRESHOLD,
      weeklyCurve,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateWeightLossPlan(
  raw: WeightLossPlanRawInput
): WeightLossPlanResult {
  return calculateWeightLossPlan({
    gender: raw.gender as BiologicalGender,
    age: parseStrictNumber(raw.age),
    heightCm: parseStrictNumber(raw.heightCm),
    currentWeightKg: parseStrictNumber(raw.currentWeightKg),
    targetWeightKg: parseStrictNumber(raw.targetWeightKg),
    activityLevel: raw.activityLevel as ActivityLevelId,
    planMode: raw.planMode,
    dailyDeficitKcal: parseStrictNumber(raw.dailyDeficitKcal),
    weeklyLossKg: parseStrictNumber(raw.weeklyLossKg),
    startDate: raw.startDate,
  })
}
