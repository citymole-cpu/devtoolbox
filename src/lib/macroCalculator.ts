export type MacroGoalId = 'cut' | 'maintain' | 'bulk'

export type MacroPresetId =
  | 'balanced'
  | 'high_protein'
  | 'low_carb'
  | 'keto'
  | 'muscle_gain'
  | 'custom'

export type MacroWeightUnit = 'kg' | 'lb'

export type MacroNutrientKey = 'protein' | 'carbs' | 'fat'

export type ProteinRangeStatus = 'low' | 'optimal' | 'high'

export type MacroErrorCode =
  | 'invalid_goal'
  | 'invalid_calories'
  | 'non_positive_calories'
  | 'calories_out_of_range'
  | 'invalid_percent'
  | 'percent_out_of_range'
  | 'percent_sum_not_100'
  | 'invalid_weight'
  | 'weight_out_of_range'
  | 'invalid_weight_unit'

export const MIN_CALORIES = 500
export const MAX_CALORIES = 10000

export const MIN_WEIGHT_KG = 20
export const MAX_WEIGHT_KG = 350
export const MIN_WEIGHT_LB = 44
export const MAX_WEIGHT_LB = 770

export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MACRO_KCAL_PER_GRAM: Record<MacroNutrientKey, number> = {
  protein: 4,
  carbs: 4,
  fat: 9,
} as const

export interface MacroRatioPreset {
  id: Exclude<MacroPresetId, 'custom'>
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
}

export const MACRO_PRESETS: readonly MacroRatioPreset[] = [
  { id: 'balanced', proteinPercent: 30, carbsPercent: 40, fatPercent: 30 },
  { id: 'high_protein', proteinPercent: 40, carbsPercent: 30, fatPercent: 30 },
  { id: 'low_carb', proteinPercent: 35, carbsPercent: 20, fatPercent: 45 },
  { id: 'keto', proteinPercent: 20, carbsPercent: 5, fatPercent: 75 },
  { id: 'muscle_gain', proteinPercent: 30, carbsPercent: 45, fatPercent: 25 },
] as const

export interface GoalRecommendationConfig {
  id: MacroGoalId
  defaultPreset: Exclude<MacroPresetId, 'custom'>
  minProteinPerKg: number
  maxProteinPerKg: number
}

export const GOAL_RECOMMENDATIONS: Record<MacroGoalId, GoalRecommendationConfig> = {
  cut: {
    id: 'cut',
    defaultPreset: 'high_protein',
    minProteinPerKg: 1.6,
    maxProteinPerKg: 2.4,
  },
  maintain: {
    id: 'maintain',
    defaultPreset: 'balanced',
    minProteinPerKg: 1.2,
    maxProteinPerKg: 1.8,
  },
  bulk: {
    id: 'bulk',
    defaultPreset: 'muscle_gain',
    minProteinPerKg: 1.6,
    maxProteinPerKg: 2.2,
  },
}

export interface MacroInput {
  calories: number
  goal?: MacroGoalId
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
  weight?: number | null
  weightUnit?: MacroWeightUnit
}

export interface MacroRawInput {
  calories: string
  goal?: string
  proteinPercent: string
  carbsPercent: string
  fatPercent: string
  weight?: string
  weightUnit?: string
}

export interface MacroNutrientResult {
  key: MacroNutrientKey
  percent: number
  ratio: number
  kcalPerGram: number
  calories: number
  exactCalories: number
  grams: number
  exactGrams: number
}

export interface MealSplitItem {
  mealsPerDay: 3 | 4 | 5
  caloriesPerMeal: number
  proteinGrams: number
  carbsGrams: number
  fatGrams: number
}

export interface MacroData {
  calories: number
  goal: MacroGoalId
  preset: MacroPresetId
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
  percentSum: number
  protein: MacroNutrientResult
  carbs: MacroNutrientResult
  fat: MacroNutrientResult
  items: MacroNutrientResult[]
  reconstructedCalories: number
  weightKg: number | null
  weightLb: number | null
  proteinPerKg: number | null
  carbsPerKg: number | null
  fatPerKg: number | null
  proteinRangeStatus: ProteinRangeStatus | null
  recommendedProteinRange: {
    minPerKg: number
    maxPerKg: number
  }
  mealSplits: MealSplitItem[]
}

export type MacroCalculationResult =
  | { ok: true; data: MacroData }
  | { ok: false; error: MacroErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function convertWeight(
  value: number,
  from: MacroWeightUnit,
  to: MacroWeightUnit
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'kg'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function getMacroPreset(
  id: Exclude<MacroPresetId, 'custom'>
): MacroRatioPreset {
  const found = MACRO_PRESETS.find(item => item.id === id)
  return found ?? MACRO_PRESETS[0]
}

export function detectMacroPreset(
  proteinPercent: number,
  carbsPercent: number,
  fatPercent: number
): MacroPresetId {
  const matched = MACRO_PRESETS.find(
    p =>
      Math.abs(p.proteinPercent - proteinPercent) < 1e-6 &&
      Math.abs(p.carbsPercent - carbsPercent) < 1e-6 &&
      Math.abs(p.fatPercent - fatPercent) < 1e-6
  )
  return matched ? matched.id : 'custom'
}

/**
 * Pure client-side macronutrient split calculator.
 * - Protein: 4 kcal/g
 * - Carbohydrates: 4 kcal/g
 * - Fat: 9 kcal/g
 */
export function calculateMacros(input: MacroInput): MacroCalculationResult {
  const goal: MacroGoalId = input.goal ?? 'maintain'
  if (goal !== 'cut' && goal !== 'maintain' && goal !== 'bulk') {
    return { ok: false, error: 'invalid_goal' }
  }

  if (!Number.isFinite(input.calories)) {
    return { ok: false, error: 'invalid_calories' }
  }
  if (input.calories <= 0) {
    return { ok: false, error: 'non_positive_calories' }
  }
  if (input.calories < MIN_CALORIES || input.calories > MAX_CALORIES) {
    return { ok: false, error: 'calories_out_of_range' }
  }

  const percents = [input.proteinPercent, input.carbsPercent, input.fatPercent]
  for (const pct of percents) {
    if (!Number.isFinite(pct)) {
      return { ok: false, error: 'invalid_percent' }
    }
    if (pct < 0 || pct > 100) {
      return { ok: false, error: 'percent_out_of_range' }
    }
  }

  const percentSum = roundTo(
    input.proteinPercent + input.carbsPercent + input.fatPercent,
    2
  )
  if (Math.abs(percentSum - 100) > 0.01) {
    return { ok: false, error: 'percent_sum_not_100' }
  }

  const weightUnit: MacroWeightUnit = input.weightUnit ?? 'kg'
  if (weightUnit !== 'kg' && weightUnit !== 'lb') {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  let weightKgExact: number | null = null
  let weightLbExact: number | null = null

  if (input.weight !== undefined && input.weight !== null) {
    if (!Number.isFinite(input.weight) || input.weight <= 0) {
      return { ok: false, error: 'invalid_weight' }
    }
    if (weightUnit === 'kg') {
      if (input.weight < MIN_WEIGHT_KG || input.weight > MAX_WEIGHT_KG) {
        return { ok: false, error: 'weight_out_of_range' }
      }
      weightKgExact = input.weight
      weightLbExact = input.weight * LB_PER_KG
    } else {
      if (input.weight < MIN_WEIGHT_LB || input.weight > MAX_WEIGHT_LB) {
        return { ok: false, error: 'weight_out_of_range' }
      }
      weightLbExact = input.weight
      weightKgExact = input.weight * KG_PER_LB
    }
  }

  const targetCalories = Math.round(input.calories)

  const buildNutrient = (
    key: MacroNutrientKey,
    percent: number
  ): MacroNutrientResult => {
    const ratio = percent / 100
    const kcalPerGram = MACRO_KCAL_PER_GRAM[key]
    const exactCalories = targetCalories * ratio
    const exactGrams = exactCalories / kcalPerGram
    return {
      key,
      percent: roundTo(percent, 1),
      ratio,
      kcalPerGram,
      calories: Math.round(exactCalories),
      exactCalories: roundTo(exactCalories, 1),
      grams: Math.round(exactGrams),
      exactGrams: roundTo(exactGrams, 1),
    }
  }

  const protein = buildNutrient('protein', input.proteinPercent)
  const carbs = buildNutrient('carbs', input.carbsPercent)
  const fat = buildNutrient('fat', input.fatPercent)

  const reconstructedCalories =
    protein.grams * MACRO_KCAL_PER_GRAM.protein +
    carbs.grams * MACRO_KCAL_PER_GRAM.carbs +
    fat.grams * MACRO_KCAL_PER_GRAM.fat

  const goalConfig = GOAL_RECOMMENDATIONS[goal]
  const recommendedProteinRange = {
    minPerKg: goalConfig.minProteinPerKg,
    maxPerKg: goalConfig.maxProteinPerKg,
  }

  let proteinPerKg: number | null = null
  let carbsPerKg: number | null = null
  let fatPerKg: number | null = null
  let proteinRangeStatus: ProteinRangeStatus | null = null

  if (weightKgExact !== null) {
    proteinPerKg = roundTo(protein.exactGrams / weightKgExact, 2)
    carbsPerKg = roundTo(carbs.exactGrams / weightKgExact, 2)
    fatPerKg = roundTo(fat.exactGrams / weightKgExact, 2)

    if (proteinPerKg < recommendedProteinRange.minPerKg) {
      proteinRangeStatus = 'low'
    } else if (proteinPerKg > recommendedProteinRange.maxPerKg) {
      proteinRangeStatus = 'high'
    } else {
      proteinRangeStatus = 'optimal'
    }
  }

  const mealSplits: MealSplitItem[] = ([3, 4, 5] as const).map(mealsPerDay => ({
    mealsPerDay,
    caloriesPerMeal: Math.round(targetCalories / mealsPerDay),
    proteinGrams: roundTo(protein.exactGrams / mealsPerDay, 1),
    carbsGrams: roundTo(carbs.exactGrams / mealsPerDay, 1),
    fatGrams: roundTo(fat.exactGrams / mealsPerDay, 1),
  }))

  return {
    ok: true,
    data: {
      calories: targetCalories,
      goal,
      preset: detectMacroPreset(
        input.proteinPercent,
        input.carbsPercent,
        input.fatPercent
      ),
      proteinPercent: roundTo(input.proteinPercent, 1),
      carbsPercent: roundTo(input.carbsPercent, 1),
      fatPercent: roundTo(input.fatPercent, 1),
      percentSum,
      protein,
      carbs,
      fat,
      items: [protein, carbs, fat],
      reconstructedCalories,
      weightKg: weightKgExact !== null ? roundTo(weightKgExact, 1) : null,
      weightLb: weightLbExact !== null ? roundTo(weightLbExact, 1) : null,
      proteinPerKg,
      carbsPerKg,
      fatPerKg,
      proteinRangeStatus,
      recommendedProteinRange,
      mealSplits,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateMacros(
  raw: MacroRawInput
): MacroCalculationResult {
  const calories = parseStrictNumber(raw.calories)
  const goal = (raw.goal || 'maintain') as MacroGoalId
  const proteinPercent = parseStrictNumber(raw.proteinPercent)
  const carbsPercent = parseStrictNumber(raw.carbsPercent)
  const fatPercent = parseStrictNumber(raw.fatPercent)
  const weightUnit = (raw.weightUnit || 'kg') as MacroWeightUnit

  let weight: number | null = null
  if (raw.weight !== undefined && raw.weight.trim() !== '') {
    const parsedWeight = parseStrictNumber(raw.weight)
    if (!Number.isFinite(parsedWeight)) {
      return { ok: false, error: 'invalid_weight' }
    }
    weight = parsedWeight
  }

  return calculateMacros({
    calories,
    goal,
    proteinPercent,
    carbsPercent,
    fatPercent,
    weight,
    weightUnit,
  })
}
