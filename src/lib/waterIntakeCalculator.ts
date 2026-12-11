export type WeightUnit = 'metric' | 'imperial'

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense'

export type ClimateCondition = 'temperate' | 'hot_dry'

export type SpecialCondition = 'none' | 'pregnant' | 'lactating'

export type ScheduleSlotId =
  | 'wake_up'
  | 'morning'
  | 'lunch'
  | 'afternoon'
  | 'dinner'
  | 'bedtime'

export type WaterIntakeErrorCode =
  | 'invalid_unit'
  | 'empty_weight'
  | 'invalid_weight'
  | 'non_positive_weight'
  | 'weight_out_of_range'
  | 'invalid_exercise_minutes'
  | 'exercise_minutes_out_of_range'
  | 'invalid_activity_level'
  | 'invalid_climate'
  | 'invalid_special_condition'

export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MIN_WEIGHT_KG = 10
export const MAX_WEIGHT_KG = 350
export const MIN_WEIGHT_LB = 20
export const MAX_WEIGHT_LB = 800

export const MIN_EXERCISE_MINUTES = 0
export const MAX_EXERCISE_MINUTES = 480

export const BASE_ML_PER_KG_MIN = 30
export const BASE_ML_PER_KG_RECOMMENDED = 32.5
export const BASE_ML_PER_KG_MAX = 35
export const CUP_VOLUME_ML = 250

export interface ActivityLevelConfig {
  id: ActivityLevel
  baseExtraMl: number
  mlPerMinute: number
  defaultMinutes: number
}

export const ACTIVITY_LEVEL_CONFIGS: Record<ActivityLevel, ActivityLevelConfig> = {
  sedentary: {
    id: 'sedentary',
    baseExtraMl: 0,
    mlPerMinute: 6,
    defaultMinutes: 0,
  },
  light: {
    id: 'light',
    baseExtraMl: 150,
    mlPerMinute: 8,
    defaultMinutes: 30,
  },
  moderate: {
    id: 'moderate',
    baseExtraMl: 300,
    mlPerMinute: 12,
    defaultMinutes: 45,
  },
  intense: {
    id: 'intense',
    baseExtraMl: 450,
    mlPerMinute: 16,
    defaultMinutes: 60,
  },
} as const

export const CLIMATE_EXTRA_ML: Record<ClimateCondition, number> = {
  temperate: 0,
  hot_dry: 500,
} as const

export const SPECIAL_CONDITION_EXTRA_ML: Record<SpecialCondition, number> = {
  none: 0,
  pregnant: 300,
  lactating: 700,
} as const

export interface ScheduleSlotDefinition {
  id: ScheduleSlotId
  percentage: number
  timeWindow: string
}

export const SCHEDULE_SLOT_DEFINITIONS: readonly ScheduleSlotDefinition[] = [
  { id: 'wake_up', percentage: 12, timeWindow: '07:00' },
  { id: 'morning', percentage: 23, timeWindow: '09:30–11:30' },
  { id: 'lunch', percentage: 15, timeWindow: '12:00–13:30' },
  { id: 'afternoon', percentage: 25, timeWindow: '14:30–17:30' },
  { id: 'dinner', percentage: 17, timeWindow: '18:00–19:30' },
  { id: 'bedtime', percentage: 8, timeWindow: '20:30–21:30' },
] as const

export interface WaterIntakeInput {
  unit: WeightUnit | string
  weight: number | string | null | undefined
  activityLevel: ActivityLevel | string
  exerciseMinutes?: number | string | null
  climate: ClimateCondition | string
  specialCondition?: SpecialCondition | string
}

export interface HydrationScheduleItem {
  id: ScheduleSlotId
  timeWindow: string
  percentage: number
  ml: number
  liters: number
  cups: number
}

export interface WaterIntakeData {
  unit: WeightUnit
  inputWeight: number
  weightKg: number
  weightLb: number
  activityLevel: ActivityLevel
  exerciseMinutes: number
  climate: ClimateCondition
  specialCondition: SpecialCondition
  baseMinMl: number
  baseMaxMl: number
  baseRecommendedMl: number
  activityBaseExtraMl: number
  exerciseDurationExtraMl: number
  activityExtraMl: number
  climateExtraMl: number
  specialConditionExtraMl: number
  totalExtraMl: number
  totalMinMl: number
  totalMaxMl: number
  totalRecommendedMl: number
  totalMinLiters: number
  totalMaxLiters: number
  totalRecommendedLiters: number
  cupsExact: number
  cupsRounded: number
  cupsMin: number
  cupsMax: number
  schedule: HydrationScheduleItem[]
}

export type WaterIntakeResult =
  | { ok: true; data: WaterIntakeData }
  | { ok: false; error: WaterIntakeErrorCode }

const VALID_UNITS = new Set<string>(['metric', 'imperial'])
const VALID_ACTIVITIES = new Set<string>(['sedentary', 'light', 'moderate', 'intense'])
const VALID_CLIMATES = new Set<string>(['temperate', 'hot_dry'])
const VALID_SPECIALS = new Set<string>(['none', 'pregnant', 'lactating'])

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function convertWeightValue(
  value: number,
  from: WeightUnit,
  to: WeightUnit,
  decimals: number | null = 1
): number {
  if (!Number.isFinite(value) || from === to) return value
  const converted = from === 'metric' ? value * LB_PER_KG : value * KG_PER_LB
  return decimals === null ? converted : roundTo(converted, decimals)
}

function allocateSchedule(totalMl: number): HydrationScheduleItem[] {
  const rawShares = SCHEDULE_SLOT_DEFINITIONS.map(slot => (totalMl * slot.percentage) / 100)
  const floors = rawShares.map(val => Math.floor(val))
  const remainder = totalMl - floors.reduce((sum, val) => sum + val, 0)

  // Largest-remainder apportionment guarantees sum(slot.ml) === totalMl exactly
  const order = rawShares
    .map((val, index) => ({ index, frac: val - floors[index] }))
    .sort((a, b) => b.frac - a.frac)

  const allocated = [...floors]
  for (let i = 0; i < remainder; i++) {
    allocated[order[i].index] += 1
  }

  return SCHEDULE_SLOT_DEFINITIONS.map((slot, index) => {
    const ml = allocated[index]
    return {
      id: slot.id,
      timeWindow: slot.timeWindow,
      percentage: slot.percentage,
      ml,
      liters: roundTo(ml / 1000, 2),
      cups: roundTo(ml / CUP_VOLUME_ML, 1),
    }
  })
}

export function calculateWaterIntake(input: WaterIntakeInput): WaterIntakeResult {
  if (!VALID_UNITS.has(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  const unit = input.unit as WeightUnit

  if (!VALID_ACTIVITIES.has(input.activityLevel)) {
    return { ok: false, error: 'invalid_activity_level' }
  }
  const activityLevel = input.activityLevel as ActivityLevel

  if (!VALID_CLIMATES.has(input.climate)) {
    return { ok: false, error: 'invalid_climate' }
  }
  const climate = input.climate as ClimateCondition

  const rawSpecial = input.specialCondition ?? 'none'
  if (!VALID_SPECIALS.has(rawSpecial)) {
    return { ok: false, error: 'invalid_special_condition' }
  }
  const specialCondition = rawSpecial as SpecialCondition

  // Validate weight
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

  const minWeight = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const maxWeight = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  if (parsedWeight < minWeight || parsedWeight > maxWeight) {
    return { ok: false, error: 'weight_out_of_range' }
  }

  // Validate exercise minutes (empty/null/undefined defaults to 0)
  let exerciseMinutes = 0
  if (input.exerciseMinutes !== null && input.exerciseMinutes !== undefined) {
    if (typeof input.exerciseMinutes === 'string') {
      const trimmed = input.exerciseMinutes.trim()
      if (trimmed.length > 0) {
        exerciseMinutes = Number(trimmed)
      }
    } else {
      exerciseMinutes = input.exerciseMinutes
    }
  }

  if (!Number.isFinite(exerciseMinutes)) {
    return { ok: false, error: 'invalid_exercise_minutes' }
  }
  if (exerciseMinutes < MIN_EXERCISE_MINUTES || exerciseMinutes > MAX_EXERCISE_MINUTES) {
    return { ok: false, error: 'exercise_minutes_out_of_range' }
  }

  const weightKg = unit === 'metric' ? parsedWeight : parsedWeight * KG_PER_LB
  const weightLb = unit === 'imperial' ? parsedWeight : parsedWeight * LB_PER_KG

  const baseMinMl = Math.round(weightKg * BASE_ML_PER_KG_MIN)
  const baseMaxMl = Math.round(weightKg * BASE_ML_PER_KG_MAX)
  const baseRecommendedMl = Math.round(weightKg * BASE_ML_PER_KG_RECOMMENDED)

  const activityCfg = ACTIVITY_LEVEL_CONFIGS[activityLevel]
  const activityBaseExtraMl = activityCfg.baseExtraMl
  const exerciseDurationExtraMl = Math.round(exerciseMinutes * activityCfg.mlPerMinute)
  const activityExtraMl = activityBaseExtraMl + exerciseDurationExtraMl

  const climateExtraMl = CLIMATE_EXTRA_ML[climate]
  const specialConditionExtraMl = SPECIAL_CONDITION_EXTRA_ML[specialCondition]
  const totalExtraMl = activityExtraMl + climateExtraMl + specialConditionExtraMl

  const totalMinMl = baseMinMl + totalExtraMl
  const totalMaxMl = baseMaxMl + totalExtraMl
  const totalRecommendedMl = baseRecommendedMl + totalExtraMl

  const schedule = allocateSchedule(totalRecommendedMl)

  return {
    ok: true,
    data: {
      unit,
      inputWeight: parsedWeight,
      weightKg: roundTo(weightKg, 2),
      weightLb: roundTo(weightLb, 2),
      activityLevel,
      exerciseMinutes: roundTo(exerciseMinutes, 1),
      climate,
      specialCondition,
      baseMinMl,
      baseMaxMl,
      baseRecommendedMl,
      activityBaseExtraMl,
      exerciseDurationExtraMl,
      activityExtraMl,
      climateExtraMl,
      specialConditionExtraMl,
      totalExtraMl,
      totalMinMl,
      totalMaxMl,
      totalRecommendedMl,
      totalMinLiters: roundTo(totalMinMl / 1000, 2),
      totalMaxLiters: roundTo(totalMaxMl / 1000, 2),
      totalRecommendedLiters: roundTo(totalRecommendedMl / 1000, 2),
      cupsExact: roundTo(totalRecommendedMl / CUP_VOLUME_ML, 1),
      cupsRounded: Math.round(totalRecommendedMl / CUP_VOLUME_ML),
      cupsMin: roundTo(totalMinMl / CUP_VOLUME_ML, 1),
      cupsMax: roundTo(totalMaxMl / CUP_VOLUME_ML, 1),
      schedule,
    },
  }
}
