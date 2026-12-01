export type BiologicalGender = 'male' | 'female'

export type ActivityLevelId =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active'

export type CalorieGoalId = 'lose' | 'maintain' | 'gain'

export type DailyCalorieErrorCode =
  | 'invalid_gender'
  | 'invalid_age'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_activity'

export const MIN_AGE = 15
export const MAX_AGE = 80
export const MIN_HEIGHT_CM = 120
export const MAX_HEIGHT_CM = 220
export const MIN_WEIGHT_KG = 30
export const MAX_WEIGHT_KG = 200

export const GOAL_CALORIE_DELTA = 500

export const MACRO_RATIOS = {
  carbs: 0.5,
  protein: 0.25,
  fat: 0.25,
} as const

export const MACRO_KCAL_PER_GRAM = {
  carbs: 4,
  protein: 4,
  fat: 9,
} as const

export interface ActivityLevelOption {
  id: ActivityLevelId
  factor: number
}

export const ACTIVITY_LEVELS: readonly ActivityLevelOption[] = [
  { id: 'sedentary', factor: 1.2 },
  { id: 'light', factor: 1.375 },
  { id: 'moderate', factor: 1.55 },
  { id: 'active', factor: 1.725 },
  { id: 'very_active', factor: 1.9 },
] as const

export interface DailyCalorieInput {
  gender: BiologicalGender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevelId
}

export interface DailyCalorieRawInput {
  gender: string
  age: string
  heightCm: string
  weightKg: string
  activityLevel: string
}

export interface MacroBreakdownItem {
  key: 'carbs' | 'protein' | 'fat'
  ratio: number
  percent: number
  kcalPerGram: number
  calories: number
  grams: number
  exactGrams: number
}

export interface MacroBreakdown {
  targetCalories: number
  carbs: MacroBreakdownItem
  protein: MacroBreakdownItem
  fat: MacroBreakdownItem
  items: MacroBreakdownItem[]
}

export interface CalorieGoalPlan {
  id: CalorieGoalId
  deltaKcal: number
  calories: number
  macros: MacroBreakdown
}

export interface ActivityComparisonItem {
  id: ActivityLevelId
  factor: number
  tdee: number
  isSelected: boolean
}

export interface DailyCalorieData {
  gender: BiologicalGender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevelId
  activityFactor: number
  rawBmr: number
  rawTdee: number
  bmr: number
  tdee: number
  activityBurn: number
  bmrSharePercent: number
  activitySharePercent: number
  goals: {
    lose: CalorieGoalPlan
    maintain: CalorieGoalPlan
    gain: CalorieGoalPlan
  }
  goalList: CalorieGoalPlan[]
  activityComparisons: ActivityComparisonItem[]
}

export type DailyCalorieResult =
  | { ok: true; data: DailyCalorieData }
  | { ok: false; error: DailyCalorieErrorCode }

export function getActivityFactor(level: ActivityLevelId): number | null {
  const found = ACTIVITY_LEVELS.find(item => item.id === level)
  return found ? found.factor : null
}

/**
 * Calculate macronutrient grams from target daily calories using 50% carbs / 25% protein / 25% fat.
 */
export function calculateMacrosForCalories(targetCalories: number): MacroBreakdown {
  const safeCalories = Math.max(0, Math.round(targetCalories))

  const buildItem = (
    key: 'carbs' | 'protein' | 'fat',
    ratio: number,
    kcalPerGram: number
  ): MacroBreakdownItem => {
    const calories = Math.round(safeCalories * ratio)
    const exactGrams = Number(((safeCalories * ratio) / kcalPerGram).toFixed(1))
    const grams = Math.round((safeCalories * ratio) / kcalPerGram)
    return {
      key,
      ratio,
      percent: ratio * 100,
      kcalPerGram,
      calories,
      grams,
      exactGrams,
    }
  }

  const carbs = buildItem('carbs', MACRO_RATIOS.carbs, MACRO_KCAL_PER_GRAM.carbs)
  const protein = buildItem('protein', MACRO_RATIOS.protein, MACRO_KCAL_PER_GRAM.protein)
  const fat = buildItem('fat', MACRO_RATIOS.fat, MACRO_KCAL_PER_GRAM.fat)

  return {
    targetCalories: safeCalories,
    carbs,
    protein,
    fat,
    items: [carbs, protein, fat],
  }
}

/**
 * Calculate BMR (Mifflin-St Jeor), TDEE, 3 calorie goals, and macronutrient splits.
 */
export function calculateDailyCalories(input: DailyCalorieInput): DailyCalorieResult {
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
    !Number.isFinite(input.weightKg) ||
    input.weightKg < MIN_WEIGHT_KG ||
    input.weightKg > MAX_WEIGHT_KG
  ) {
    return { ok: false, error: 'invalid_weight' }
  }

  const activityFactor = getActivityFactor(input.activityLevel)
  if (activityFactor === null) {
    return { ok: false, error: 'invalid_activity' }
  }

  const genderOffset = input.gender === 'male' ? 5 : -161
  const rawBmr =
    10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + genderOffset
  const rawTdee = rawBmr * activityFactor

  const bmr = Math.round(rawBmr)
  const tdee = Math.round(rawTdee)
  const activityBurn = Math.max(0, tdee - bmr)
  const bmrSharePercent = tdee > 0 ? Number(((bmr / tdee) * 100).toFixed(1)) : 0
  const activitySharePercent =
    tdee > 0 ? Number((100 - bmrSharePercent).toFixed(1)) : 0

  const loseCalories = tdee - GOAL_CALORIE_DELTA
  const maintainCalories = tdee
  const gainCalories = tdee + GOAL_CALORIE_DELTA

  const lose: CalorieGoalPlan = {
    id: 'lose',
    deltaKcal: -GOAL_CALORIE_DELTA,
    calories: loseCalories,
    macros: calculateMacrosForCalories(loseCalories),
  }
  const maintain: CalorieGoalPlan = {
    id: 'maintain',
    deltaKcal: 0,
    calories: maintainCalories,
    macros: calculateMacrosForCalories(maintainCalories),
  }
  const gain: CalorieGoalPlan = {
    id: 'gain',
    deltaKcal: GOAL_CALORIE_DELTA,
    calories: gainCalories,
    macros: calculateMacrosForCalories(gainCalories),
  }

  const activityComparisons: ActivityComparisonItem[] = ACTIVITY_LEVELS.map(level => ({
    id: level.id,
    factor: level.factor,
    tdee: Math.round(rawBmr * level.factor),
    isSelected: level.id === input.activityLevel,
  }))

  return {
    ok: true,
    data: {
      gender: input.gender,
      age: input.age,
      heightCm: input.heightCm,
      weightKg: input.weightKg,
      activityLevel: input.activityLevel,
      activityFactor,
      rawBmr,
      rawTdee,
      bmr,
      tdee,
      activityBurn,
      bmrSharePercent,
      activitySharePercent,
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

export function parseAndCalculateDailyCalories(
  raw: DailyCalorieRawInput
): DailyCalorieResult {
  const gender = raw.gender as BiologicalGender
  const age = parseStrictNumber(raw.age)
  const heightCm = parseStrictNumber(raw.heightCm)
  const weightKg = parseStrictNumber(raw.weightKg)
  const activityLevel = raw.activityLevel as ActivityLevelId

  return calculateDailyCalories({
    gender,
    age,
    heightCm,
    weightKg,
    activityLevel,
  })
}
