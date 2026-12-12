export type ProteinWeightUnit = 'kg' | 'lb'

export type ProteinGoalId =
  | 'sedentary'
  | 'general_fitness'
  | 'endurance'
  | 'muscle_gain'
  | 'fat_loss'

export type FoodProteinId =
  | 'egg'
  | 'chicken_breast'
  | 'milk'
  | 'firm_tofu'
  | 'greek_yogurt'
  | 'whey_scoop'

export type ProteinIntakeErrorCode =
  | 'invalid_unit'
  | 'invalid_goal'
  | 'empty_weight'
  | 'invalid_weight'
  | 'non_positive_weight'
  | 'weight_out_of_range'

export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB
export const PROTEIN_KCAL_PER_GRAM = 4

export const MIN_WEIGHT_KG = 20
export const MAX_WEIGHT_KG = 350
export const MIN_WEIGHT_LB = 44
export const MAX_WEIGHT_LB = 770

export interface ProteinGoalTier {
  id: ProteinGoalId
  minPerKg: number
  maxPerKg: number
  midPerKg: number
}

export const PROTEIN_GOAL_TIERS: readonly ProteinGoalTier[] = [
  {
    id: 'sedentary',
    minPerKg: 0.8,
    maxPerKg: 0.8,
    midPerKg: 0.8,
  },
  {
    id: 'general_fitness',
    minPerKg: 1.2,
    maxPerKg: 1.6,
    midPerKg: 1.4,
  },
  {
    id: 'endurance',
    minPerKg: 1.2,
    maxPerKg: 1.4,
    midPerKg: 1.3,
  },
  {
    id: 'muscle_gain',
    minPerKg: 1.6,
    maxPerKg: 2.2,
    midPerKg: 1.9,
  },
  {
    id: 'fat_loss',
    minPerKg: 1.8,
    maxPerKg: 2.4,
    midPerKg: 2.1,
  },
] as const

export interface FoodProteinReference {
  id: FoodProteinId
  servingGramsOrMl: number
  servingUnit: 'g' | 'ml'
  proteinPerServing: number
  proteinPer100: number
}

/**
 * Approximate protein reference values for common foods (for general estimation only).
 */
export const FOOD_PROTEIN_REFERENCES: readonly FoodProteinReference[] = [
  {
    id: 'egg',
    servingGramsOrMl: 50,
    servingUnit: 'g',
    proteinPerServing: 6.3,
    proteinPer100: 12.6,
  },
  {
    id: 'chicken_breast',
    servingGramsOrMl: 100,
    servingUnit: 'g',
    proteinPerServing: 23,
    proteinPer100: 23,
  },
  {
    id: 'milk',
    servingGramsOrMl: 250,
    servingUnit: 'ml',
    proteinPerServing: 8,
    proteinPer100: 3.2,
  },
  {
    id: 'firm_tofu',
    servingGramsOrMl: 150,
    servingUnit: 'g',
    proteinPerServing: 12,
    proteinPer100: 8,
  },
  {
    id: 'greek_yogurt',
    servingGramsOrMl: 150,
    servingUnit: 'g',
    proteinPerServing: 15,
    proteinPer100: 10,
  },
  {
    id: 'whey_scoop',
    servingGramsOrMl: 30,
    servingUnit: 'g',
    proteinPerServing: 24,
    proteinPer100: 80,
  },
] as const

export const MEAL_COUNTS: readonly (3 | 4 | 5)[] = [3, 4, 5] as const

export interface ProteinIntakeInput {
  unit: ProteinWeightUnit | string
  weight: number | string | null | undefined
  goal: ProteinGoalId | string
}

export interface ProteinMealSplitItem {
  mealsPerDay: 3 | 4 | 5
  minGramsPerMeal: number
  maxGramsPerMeal: number
  midGramsPerMeal: number
}

export interface FoodProteinEquivalentItem {
  id: FoodProteinId
  servingGramsOrMl: number
  servingUnit: 'g' | 'ml'
  proteinPerServing: number
  proteinPer100: number
  servingsForDailyMid: number
  amountForDailyMid: number
}

export interface ProteinTierComparisonItem {
  id: ProteinGoalId
  minPerKg: number
  maxPerKg: number
  midPerKg: number
  minGrams: number
  maxGrams: number
  midGrams: number
}

export interface ProteinIntakeData {
  unit: ProteinWeightUnit
  inputWeight: number
  weightKg: number
  weightLb: number
  goal: ProteinGoalId
  minPerKg: number
  maxPerKg: number
  midPerKg: number
  minPerLb: number
  maxPerLb: number
  midPerLb: number
  minGrams: number
  maxGrams: number
  midGrams: number
  exactMinGrams: number
  exactMaxGrams: number
  exactMidGrams: number
  minCalories: number
  maxCalories: number
  midCalories: number
  mealSplits: ProteinMealSplitItem[]
  foodEquivalents: FoodProteinEquivalentItem[]
  tierComparisons: ProteinTierComparisonItem[]
}

export type ProteinIntakeResult =
  | { ok: true; data: ProteinIntakeData }
  | { ok: false; error: ProteinIntakeErrorCode }

const VALID_UNITS = new Set<string>(['kg', 'lb'])
const TIER_MAP = new Map<string, ProteinGoalTier>(
  PROTEIN_GOAL_TIERS.map(tier => [tier.id, tier])
)

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function convertWeight(
  value: number,
  from: ProteinWeightUnit,
  to: ProteinWeightUnit,
  decimals: number | null = 1
): number {
  if (!Number.isFinite(value) || from === to) return value
  const converted = from === 'kg' ? value * LB_PER_KG : value * KG_PER_LB
  return decimals === null ? converted : roundTo(converted, decimals)
}

/**
 * Pure client-side daily protein intake calculator.
 * Values represent general reference ranges by activity/goal tier.
 */
export function calculateProteinIntake(
  input: ProteinIntakeInput
): ProteinIntakeResult {
  if (!VALID_UNITS.has(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  const unit = input.unit as ProteinWeightUnit

  const tier = TIER_MAP.get(input.goal)
  if (!tier) {
    return { ok: false, error: 'invalid_goal' }
  }

  if (input.weight === null || input.weight === undefined) {
    return { ok: false, error: 'empty_weight' }
  }

  let parsedWeight: number
  if (typeof input.weight === 'string') {
    const trimmed = input.weight.trim()
    if (!trimmed) {
      return { ok: false, error: 'empty_weight' }
    }
    parsedWeight = Number(trimmed)
  } else {
    parsedWeight = input.weight
  }

  if (!Number.isFinite(parsedWeight)) {
    return { ok: false, error: 'invalid_weight' }
  }
  if (parsedWeight <= 0) {
    return { ok: false, error: 'non_positive_weight' }
  }

  const minAllowed = unit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const maxAllowed = unit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  if (parsedWeight < minAllowed || parsedWeight > maxAllowed) {
    return { ok: false, error: 'weight_out_of_range' }
  }

  const weightKgExact = unit === 'kg' ? parsedWeight : parsedWeight * KG_PER_LB
  const weightLbExact = unit === 'lb' ? parsedWeight : parsedWeight * LB_PER_KG

  const exactMinGrams = roundTo(weightKgExact * tier.minPerKg, 1)
  const exactMaxGrams = roundTo(weightKgExact * tier.maxPerKg, 1)
  const exactMidGrams = roundTo(weightKgExact * tier.midPerKg, 1)

  const minGrams = Math.round(weightKgExact * tier.minPerKg)
  const maxGrams = Math.round(weightKgExact * tier.maxPerKg)
  const midGrams = Math.round(weightKgExact * tier.midPerKg)

  const mealSplits: ProteinMealSplitItem[] = MEAL_COUNTS.map(mealsPerDay => ({
    mealsPerDay,
    minGramsPerMeal: roundTo(minGrams / mealsPerDay, 1),
    maxGramsPerMeal: roundTo(maxGrams / mealsPerDay, 1),
    midGramsPerMeal: roundTo(midGrams / mealsPerDay, 1),
  }))

  const foodEquivalents: FoodProteinEquivalentItem[] = FOOD_PROTEIN_REFERENCES.map(
    food => ({
      id: food.id,
      servingGramsOrMl: food.servingGramsOrMl,
      servingUnit: food.servingUnit,
      proteinPerServing: food.proteinPerServing,
      proteinPer100: food.proteinPer100,
      servingsForDailyMid: roundTo(midGrams / food.proteinPerServing, 1),
      amountForDailyMid: Math.round((midGrams / food.proteinPer100) * 100),
    })
  )

  const tierComparisons: ProteinTierComparisonItem[] = PROTEIN_GOAL_TIERS.map(
    item => ({
      id: item.id,
      minPerKg: item.minPerKg,
      maxPerKg: item.maxPerKg,
      midPerKg: item.midPerKg,
      minGrams: Math.round(weightKgExact * item.minPerKg),
      maxGrams: Math.round(weightKgExact * item.maxPerKg),
      midGrams: Math.round(weightKgExact * item.midPerKg),
    })
  )

  return {
    ok: true,
    data: {
      unit,
      inputWeight: parsedWeight,
      weightKg: roundTo(weightKgExact, 1),
      weightLb: roundTo(weightLbExact, 1),
      goal: tier.id,
      minPerKg: tier.minPerKg,
      maxPerKg: tier.maxPerKg,
      midPerKg: tier.midPerKg,
      minPerLb: roundTo(tier.minPerKg * KG_PER_LB, 2),
      maxPerLb: roundTo(tier.maxPerKg * KG_PER_LB, 2),
      midPerLb: roundTo(tier.midPerKg * KG_PER_LB, 2),
      minGrams,
      maxGrams,
      midGrams,
      exactMinGrams,
      exactMaxGrams,
      exactMidGrams,
      minCalories: minGrams * PROTEIN_KCAL_PER_GRAM,
      maxCalories: maxGrams * PROTEIN_KCAL_PER_GRAM,
      midCalories: midGrams * PROTEIN_KCAL_PER_GRAM,
      mealSplits,
      foodEquivalents,
      tierComparisons,
    },
  }
}
