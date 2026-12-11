export type BmrUnitSystem = 'metric' | 'imperial'

export type BmrFormulaId = 'mifflin' | 'harris_benedict'

export type BmrGender = 'male' | 'female'

export type BmrActivityLevelId =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active'

export type BmrGoalId = 'lose' | 'maintain' | 'gain'

export type BmrErrorCode =
  | 'invalid_unit'
  | 'invalid_formula'
  | 'invalid_gender'
  | 'invalid_age'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_activity'

export const CM_PER_INCH = 2.54
export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MIN_AGE = 10
export const MAX_AGE = 120

export const MIN_HEIGHT_CM = 50
export const MAX_HEIGHT_CM = 260
export const MIN_WEIGHT_KG = 10
export const MAX_WEIGHT_KG = 350

export const MIN_HEIGHT_IN = 20
export const MAX_HEIGHT_IN = 105
export const MIN_WEIGHT_LB = 22
export const MAX_WEIGHT_LB = 770

export const LOSE_DELTA_RATIO = -0.15
export const GAIN_DELTA_RATIO = 0.1

export interface BmrActivityOption {
  id: BmrActivityLevelId
  factor: number
}

export const BMR_ACTIVITY_LEVELS: readonly BmrActivityOption[] = [
  { id: 'sedentary', factor: 1.2 },
  { id: 'light', factor: 1.375 },
  { id: 'moderate', factor: 1.55 },
  { id: 'active', factor: 1.725 },
  { id: 'very_active', factor: 1.9 },
] as const

export interface BmrInput {
  unit: BmrUnitSystem
  formula?: BmrFormulaId
  gender: BmrGender
  age: number
  height: number
  weight: number
  activityLevel: BmrActivityLevelId
}

export interface BmrRawInput {
  unit: string
  formula?: string
  gender: string
  age: string
  height: string
  weight: string
  activityLevel: string
}

export interface BmrGoalRecommendation {
  id: BmrGoalId
  /** Percentage adjustment relative to TDEE, e.g. -15, 0, +10 */
  deltaPercent: number
  /** Absolute calorie difference relative to rounded TDEE */
  deltaKcal: number
  rawCalories: number
  calories: number
}

export interface BmrActivityComparisonItem {
  id: BmrActivityLevelId
  factor: number
  tdee: number
  loseCalories: number
  gainCalories: number
  isSelected: boolean
}

export interface BmrData {
  unit: BmrUnitSystem
  formula: BmrFormulaId
  gender: BmrGender
  age: number
  inputHeight: number
  inputWeight: number
  heightCm: number
  heightIn: number
  weightKg: number
  weightLb: number
  activityLevel: BmrActivityLevelId
  activityFactor: number
  rawBmr: number
  rawTdee: number
  bmr: number
  tdee: number
  activityBurn: number
  bmrSharePercent: number
  activitySharePercent: number
  hourlyBmr: number
  /** BMR from both formulas for side-by-side comparison */
  mifflinRawBmr: number
  mifflinBmr: number
  harrisBenedictRawBmr: number
  harrisBenedictBmr: number
  formulaDiffKcal: number
  goals: {
    lose: BmrGoalRecommendation
    maintain: BmrGoalRecommendation
    gain: BmrGoalRecommendation
  }
  goalList: BmrGoalRecommendation[]
  activityComparisons: BmrActivityComparisonItem[]
}

export type BmrCalculationResult =
  | { ok: true; data: BmrData }
  | { ok: false; error: BmrErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function convertHeightValue(
  value: number,
  from: BmrUnitSystem,
  to: BmrUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value / CM_PER_INCH, 1)
    : roundTo(value * CM_PER_INCH, 1)
}

export function convertWeightValue(
  value: number,
  from: BmrUnitSystem,
  to: BmrUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function getBmrActivityFactor(level: BmrActivityLevelId): number | null {
  const found = BMR_ACTIVITY_LEVELS.find(item => item.id === level)
  return found ? found.factor : null
}

/**
 * Mifflin-St Jeor (1990):
 * Male:   10 * W(kg) + 6.25 * H(cm) - 5 * Age + 5
 * Female: 10 * W(kg) + 6.25 * H(cm) - 5 * Age - 161
 */
export function computeMifflinStJeorBmr(
  gender: BmrGender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const offset = gender === 'male' ? 5 : -161
  return 10 * weightKg + 6.25 * heightCm - 5 * age + offset
}

/**
 * Revised Harris-Benedict (Roza & Shizgal, 1984):
 * Male:   88.362 + 13.397 * W(kg) + 4.799 * H(cm) - 5.677 * Age
 * Female: 447.593 + 9.247 * W(kg) + 3.098 * H(cm) - 4.330 * Age
 */
export function computeRevisedHarrisBenedictBmr(
  gender: BmrGender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  if (gender === 'male') {
    return 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age
  }
  return 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * age
}

/**
 * Pure client-side BMR & TDEE calculation supporting:
 * - Metric (cm/kg) & Imperial (in/lb)
 * - Mifflin-St Jeor (default) & Revised Harris-Benedict
 * - 5 activity tiers & cut (-15%) / maintain / bulk (+10%) recommendations
 */
export function calculateBmr(input: BmrInput): BmrCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }

  const formula: BmrFormulaId = input.formula ?? 'mifflin'
  if (formula !== 'mifflin' && formula !== 'harris_benedict') {
    return { ok: false, error: 'invalid_formula' }
  }

  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  if (
    !Number.isFinite(input.age) ||
    input.age <= 0 ||
    input.age < MIN_AGE ||
    input.age > MAX_AGE
  ) {
    return { ok: false, error: 'invalid_age' }
  }

  if (input.unit === 'metric') {
    if (
      !Number.isFinite(input.height) ||
      input.height <= 0 ||
      input.height < MIN_HEIGHT_CM ||
      input.height > MAX_HEIGHT_CM
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight <= 0 ||
      input.weight < MIN_WEIGHT_KG ||
      input.weight > MAX_WEIGHT_KG
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  } else {
    if (
      !Number.isFinite(input.height) ||
      input.height <= 0 ||
      input.height < MIN_HEIGHT_IN ||
      input.height > MAX_HEIGHT_IN
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight <= 0 ||
      input.weight < MIN_WEIGHT_LB ||
      input.weight > MAX_WEIGHT_LB
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  }

  const activityFactor = getBmrActivityFactor(input.activityLevel)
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

  const mifflinRawBmr = computeMifflinStJeorBmr(
    input.gender,
    weightKgExact,
    heightCmExact,
    input.age
  )
  const harrisBenedictRawBmr = computeRevisedHarrisBenedictBmr(
    input.gender,
    weightKgExact,
    heightCmExact,
    input.age
  )

  const rawBmr = formula === 'mifflin' ? mifflinRawBmr : harrisBenedictRawBmr
  const rawTdee = rawBmr * activityFactor

  const bmr = Math.round(rawBmr)
  const tdee = Math.round(rawTdee)
  const activityBurn = Math.max(0, tdee - bmr)
  const bmrSharePercent = tdee > 0 ? roundTo((bmr / tdee) * 100, 1) : 0
  const activitySharePercent =
    tdee > 0 ? roundTo(100 - bmrSharePercent, 1) : 0
  const hourlyBmr = roundTo(rawBmr / 24, 1)

  const mifflinBmr = Math.round(mifflinRawBmr)
  const harrisBenedictBmr = Math.round(harrisBenedictRawBmr)

  const rawLose = rawTdee * (1 + LOSE_DELTA_RATIO)
  const rawMaintain = rawTdee
  const rawGain = rawTdee * (1 + GAIN_DELTA_RATIO)

  const loseCalories = Math.round(rawLose)
  const maintainCalories = tdee
  const gainCalories = Math.round(rawGain)

  const lose: BmrGoalRecommendation = {
    id: 'lose',
    deltaPercent: Math.round(LOSE_DELTA_RATIO * 100),
    deltaKcal: loseCalories - maintainCalories,
    rawCalories: rawLose,
    calories: loseCalories,
  }
  const maintain: BmrGoalRecommendation = {
    id: 'maintain',
    deltaPercent: 0,
    deltaKcal: 0,
    rawCalories: rawMaintain,
    calories: maintainCalories,
  }
  const gain: BmrGoalRecommendation = {
    id: 'gain',
    deltaPercent: Math.round(GAIN_DELTA_RATIO * 100),
    deltaKcal: gainCalories - maintainCalories,
    rawCalories: rawGain,
    calories: gainCalories,
  }

  const activityComparisons: BmrActivityComparisonItem[] = BMR_ACTIVITY_LEVELS.map(
    level => {
      const levelRawTdee = rawBmr * level.factor
      return {
        id: level.id,
        factor: level.factor,
        tdee: Math.round(levelRawTdee),
        loseCalories: Math.round(levelRawTdee * (1 + LOSE_DELTA_RATIO)),
        gainCalories: Math.round(levelRawTdee * (1 + GAIN_DELTA_RATIO)),
        isSelected: level.id === input.activityLevel,
      }
    }
  )

  return {
    ok: true,
    data: {
      unit: input.unit,
      formula,
      gender: input.gender,
      age: input.age,
      inputHeight: input.height,
      inputWeight: input.weight,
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
      activityBurn,
      bmrSharePercent,
      activitySharePercent,
      hourlyBmr,
      mifflinRawBmr,
      mifflinBmr,
      harrisBenedictRawBmr,
      harrisBenedictBmr,
      formulaDiffKcal: Math.abs(mifflinBmr - harrisBenedictBmr),
      goals: { lose, maintain, gain },
      goalList: [lose, maintain, gain],
      activityComparisons,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateBmr(raw: BmrRawInput): BmrCalculationResult {
  const unit = raw.unit as BmrUnitSystem
  const formula = (raw.formula || 'mifflin') as BmrFormulaId
  const gender = raw.gender as BmrGender
  const age = parseStrictNumber(raw.age)
  const height = parseStrictNumber(raw.height)
  const weight = parseStrictNumber(raw.weight)
  const activityLevel = raw.activityLevel as BmrActivityLevelId

  return calculateBmr({
    unit,
    formula,
    gender,
    age,
    height,
    weight,
    activityLevel,
  })
}
