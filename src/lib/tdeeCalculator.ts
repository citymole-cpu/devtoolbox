export type TdeeUnitSystem = 'metric' | 'imperial'

export type TdeeGender = 'male' | 'female'

export type TdeeActivityLevelId =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'athlete'

export type TdeeGoalId = 'mild_loss' | 'maintain' | 'mild_gain'

export type TdeeErrorCode =
  | 'invalid_unit'
  | 'invalid_gender'
  | 'invalid_age'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_activity'

export const CM_PER_INCH = 2.54
export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

/** Approximate energy density of body mass change: ~7,700 kcal/kg (~3,500 kcal/lb) */
export const KCAL_PER_KG_BODY_WEIGHT = 7700
export const KCAL_PER_LB_BODY_WEIGHT = 3500

export const MILD_LOSS_DELTA_KCAL = -500
export const MILD_GAIN_DELTA_KCAL = 300
export const MIN_RECOMMENDED_DAILY_KCAL = 1200

export const MIN_AGE = 15
export const MAX_AGE = 100

export const MIN_HEIGHT_CM = 100
export const MAX_HEIGHT_CM = 250
export const MIN_WEIGHT_KG = 25
export const MAX_WEIGHT_KG = 300

export const MIN_HEIGHT_IN = 39
export const MAX_HEIGHT_IN = 99
export const MIN_WEIGHT_LB = 55
export const MAX_WEIGHT_LB = 662

export interface TdeeActivityOption {
  id: TdeeActivityLevelId
  factor: number
}

export const TDEE_ACTIVITY_LEVELS: readonly TdeeActivityOption[] = [
  { id: 'sedentary', factor: 1.2 },
  { id: 'light', factor: 1.375 },
  { id: 'moderate', factor: 1.55 },
  { id: 'active', factor: 1.725 },
  { id: 'athlete', factor: 1.9 },
] as const

export interface TdeeInput {
  unit: TdeeUnitSystem
  gender: TdeeGender
  age: number
  height: number
  weight: number
  activityLevel: TdeeActivityLevelId
}

export interface TdeeRawInput {
  unit: string
  gender: string
  age: string
  height: string
  weight: string
  activityLevel: string
}

export interface TdeeGoalPlan {
  id: TdeeGoalId
  /** Daily calorie adjustment vs TDEE: -500, 0, or +300 */
  deltaKcal: number
  rawCalories: number
  calories: number
  /** Weekly calorie delta (deltaKcal * 7) */
  weeklyDeltaKcal: number
  /** Estimated weekly weight change in kg (positive = gain, negative = loss) */
  weeklyWeightChangeKg: number
  /** Estimated weekly weight change in lb */
  weeklyWeightChangeLb: number
  /** Estimated 4-week weight change in kg */
  fourWeekChangeKg: number
  /** Estimated 4-week weight change in lb */
  fourWeekChangeLb: number
  /** True if daily target falls below BMR */
  belowBmr: boolean
  /** True if daily target falls below 1,200 kcal */
  belowSafeFloor: boolean
}

export interface TdeeActivityComparisonItem {
  id: TdeeActivityLevelId
  factor: number
  tdee: number
  mildLossCalories: number
  mildGainCalories: number
  isSelected: boolean
}

export interface TdeeData {
  unit: TdeeUnitSystem
  gender: TdeeGender
  age: number
  inputHeight: number
  inputWeight: number
  heightCm: number
  heightIn: number
  weightKg: number
  weightLb: number
  activityLevel: TdeeActivityLevelId
  activityFactor: number
  rawBmr: number
  rawTdee: number
  bmr: number
  tdee: number
  weeklyTdee: number
  hourlyTdee: number
  activityBurn: number
  bmrSharePercent: number
  activitySharePercent: number
  goals: {
    mildLoss: TdeeGoalPlan
    maintain: TdeeGoalPlan
    mildGain: TdeeGoalPlan
  }
  goalList: TdeeGoalPlan[]
  activityComparisons: TdeeActivityComparisonItem[]
}

export type TdeeCalculationResult =
  | { ok: true; data: TdeeData }
  | { ok: false; error: TdeeErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Convert height between metric (cm) and imperial (in), rounded to 1 decimal place for UI display.
 */
export function convertHeightValue(
  value: number,
  from: TdeeUnitSystem,
  to: TdeeUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value / CM_PER_INCH, 1)
    : roundTo(value * CM_PER_INCH, 1)
}

/**
 * Convert weight between metric (kg) and imperial (lb), rounded to 1 decimal place for UI display.
 */
export function convertWeightValue(
  value: number,
  from: TdeeUnitSystem,
  to: TdeeUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function getTdeeActivityFactor(level: TdeeActivityLevelId): number | null {
  const found = TDEE_ACTIVITY_LEVELS.find(item => item.id === level)
  return found ? found.factor : null
}

/**
 * Mifflin-St Jeor equation (1990):
 * Male:   10 * W(kg) + 6.25 * H(cm) - 5 * Age + 5
 * Female: 10 * W(kg) + 6.25 * H(cm) - 5 * Age - 161
 */
export function computeMifflinBmr(
  gender: TdeeGender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const offset = gender === 'male' ? 5 : -161
  return 10 * weightKg + 6.25 * heightCm - 5 * age + offset
}

function buildGoalPlan(
  id: TdeeGoalId,
  deltaKcal: number,
  rawTdee: number,
  roundedTdee: number,
  roundedBmr: number
): TdeeGoalPlan {
  const rawCalories = rawTdee + deltaKcal
  const calories = Math.max(0, roundedTdee + deltaKcal)
  const weeklyDeltaKcal = deltaKcal * 7
  const weeklyWeightChangeKg = roundTo(weeklyDeltaKcal / KCAL_PER_KG_BODY_WEIGHT, 2)
  const weeklyWeightChangeLb = roundTo(weeklyDeltaKcal / KCAL_PER_LB_BODY_WEIGHT, 2)
  const fourWeekChangeKg = roundTo((weeklyDeltaKcal * 4) / KCAL_PER_KG_BODY_WEIGHT, 2)
  const fourWeekChangeLb = roundTo((weeklyDeltaKcal * 4) / KCAL_PER_LB_BODY_WEIGHT, 2)

  return {
    id,
    deltaKcal,
    rawCalories,
    calories,
    weeklyDeltaKcal,
    weeklyWeightChangeKg,
    weeklyWeightChangeLb,
    fourWeekChangeKg,
    fourWeekChangeLb,
    belowBmr: calories < roundedBmr,
    belowSafeFloor: calories < MIN_RECOMMENDED_DAILY_KCAL,
  }
}

/**
 * Pure client-side TDEE calculation using Mifflin-St Jeor + 5 activity tiers.
 * Supports metric (cm/kg) and imperial (in/lb) units and returns explicit error codes
 * for out-of-range or invalid inputs.
 */
export function calculateTdee(input: TdeeInput): TdeeCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }

  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  if (
    !Number.isFinite(input.age) ||
    input.age < MIN_AGE ||
    input.age > MAX_AGE
  ) {
    return { ok: false, error: 'invalid_age' }
  }

  if (input.unit === 'metric') {
    if (
      !Number.isFinite(input.height) ||
      input.height < MIN_HEIGHT_CM ||
      input.height > MAX_HEIGHT_CM
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight < MIN_WEIGHT_KG ||
      input.weight > MAX_WEIGHT_KG
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  } else {
    if (
      !Number.isFinite(input.height) ||
      input.height < MIN_HEIGHT_IN ||
      input.height > MAX_HEIGHT_IN
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight < MIN_WEIGHT_LB ||
      input.weight > MAX_WEIGHT_LB
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  }

  const activityFactor = getTdeeActivityFactor(input.activityLevel)
  if (activityFactor === null) {
    return { ok: false, error: 'invalid_activity' }
  }

  const heightCmExact =
    input.unit === 'metric' ? input.height : input.height * CM_PER_INCH
  const heightInExact =
    input.unit === 'imperial' ? input.height : input.height / CM_PER_INCH
  const weightKgExact =
    input.unit === 'metric' ? input.weight : input.weight * KG_PER_LB
  const weightLbExact =
    input.unit === 'imperial' ? input.weight : input.weight * LB_PER_KG

  const rawBmr = computeMifflinBmr(
    input.gender,
    weightKgExact,
    heightCmExact,
    input.age
  )
  const rawTdee = rawBmr * activityFactor

  const bmr = Math.round(rawBmr)
  const tdee = Math.round(rawTdee)
  const weeklyTdee = Math.round(rawTdee * 7)
  const hourlyTdee = roundTo(rawTdee / 24, 1)
  const activityBurn = Math.max(0, tdee - bmr)
  const bmrSharePercent = tdee > 0 ? roundTo((bmr / tdee) * 100, 1) : 0
  const activitySharePercent =
    tdee > 0 ? roundTo(100 - bmrSharePercent, 1) : 0

  const mildLoss = buildGoalPlan(
    'mild_loss',
    MILD_LOSS_DELTA_KCAL,
    rawTdee,
    tdee,
    bmr
  )
  const maintain = buildGoalPlan('maintain', 0, rawTdee, tdee, bmr)
  const mildGain = buildGoalPlan(
    'mild_gain',
    MILD_GAIN_DELTA_KCAL,
    rawTdee,
    tdee,
    bmr
  )

  const activityComparisons: TdeeActivityComparisonItem[] =
    TDEE_ACTIVITY_LEVELS.map(level => {
      const levelTdee = Math.round(rawBmr * level.factor)
      return {
        id: level.id,
        factor: level.factor,
        tdee: levelTdee,
        mildLossCalories: Math.max(0, levelTdee + MILD_LOSS_DELTA_KCAL),
        mildGainCalories: levelTdee + MILD_GAIN_DELTA_KCAL,
        isSelected: level.id === input.activityLevel,
      }
    })

  return {
    ok: true,
    data: {
      unit: input.unit,
      gender: input.gender,
      age: roundTo(input.age, 1),
      inputHeight: roundTo(input.height, 1),
      inputWeight: roundTo(input.weight, 1),
      heightCm: roundTo(heightCmExact, 1),
      heightIn: roundTo(heightInExact, 1),
      weightKg: roundTo(weightKgExact, 1),
      weightLb: roundTo(weightLbExact, 1),
      activityLevel: input.activityLevel,
      activityFactor,
      rawBmr,
      rawTdee,
      bmr,
      tdee,
      weeklyTdee,
      hourlyTdee,
      activityBurn,
      bmrSharePercent,
      activitySharePercent,
      goals: {
        mildLoss,
        maintain,
        mildGain,
      },
      goalList: [mildLoss, maintain, mildGain],
      activityComparisons,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

/**
 * Parse raw string inputs from UI controls and evaluate TDEE.
 */
export function parseAndCalculateTdee(raw: TdeeRawInput): TdeeCalculationResult {
  if (raw.unit !== 'metric' && raw.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }
  if (raw.gender !== 'male' && raw.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }
  const age = parseStrictNumber(raw.age)
  if (!Number.isFinite(age)) {
    return { ok: false, error: 'invalid_age' }
  }
  const height = parseStrictNumber(raw.height)
  if (!Number.isFinite(height)) {
    return { ok: false, error: 'invalid_height' }
  }
  const weight = parseStrictNumber(raw.weight)
  if (!Number.isFinite(weight)) {
    return { ok: false, error: 'invalid_weight' }
  }

  return calculateTdee({
    unit: raw.unit,
    gender: raw.gender,
    age,
    height,
    weight,
    activityLevel: raw.activityLevel as TdeeActivityLevelId,
  })
}
