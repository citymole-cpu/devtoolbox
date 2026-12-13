export const MIN_AGE = 0
export const MAX_AGE = 120
export const DEFAULT_AGE = 30

export const MONTHS_PER_YEAR = 12
export const DAYS_PER_YEAR = 365.25
export const DAYS_PER_WEEK = 7
export const HOURS_PER_DAY = 24
export const MINUTES_PER_HOUR = 60
export const ASSUMED_HEARTBEAT_BPM = 70

export type BiologicalSex = 'female' | 'male' | 'other'
export type SmokingStatus = 'never' | 'former' | 'light' | 'heavy'
export type ExerciseFrequency = 'sedentary' | 'light' | 'moderate' | 'active'
export type AlcoholIntake = 'none' | 'moderate' | 'heavy'
export type SleepDuration = 'short' | 'optimal' | 'long'
export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese'
export type DietQuality = 'poor' | 'balanced' | 'mediterranean'
export type StressLevel = 'high' | 'moderate' | 'low'

export type LifestyleFactorId =
  | 'smoking'
  | 'exercise'
  | 'alcohol'
  | 'sleep'
  | 'bmi'
  | 'diet'
  | 'stress'

export type LifeExpectancyErrorCode =
  | 'invalid_age'
  | 'invalid_sex'
  | 'invalid_smoking'
  | 'invalid_exercise'
  | 'invalid_alcohol'
  | 'invalid_sleep'
  | 'invalid_bmi'
  | 'invalid_diet'
  | 'invalid_stress'

export type LifeExpectancyPresetId =
  | 'healthy_30'
  | 'desk_worker_35'
  | 'smoker_45'
  | 'active_senior_65'

export interface LifeExpectancyInput {
  age: number
  sex: BiologicalSex
  smoking: SmokingStatus
  exercise: ExerciseFrequency
  alcohol: AlcoholIntake
  sleep: SleepDuration
  bmi: BmiCategory
  diet?: DietQuality
  stress?: StressLevel
}

export interface FactorBreakdown {
  id: LifestyleFactorId
  choice: string
  deltaYears: number
  maxDeltaYears: number
  potentialGainYears: number
}

export interface LifeExpectancyResult {
  ok: true
  age: number
  sex: BiologicalSex
  baseLifeExpectancy: number
  totalLifestyleDelta: number
  rawEstimatedLifespan: number
  estimatedLifespan: number
  survivalFloorApplied: boolean
  remainingYears: number
  remainingMonths: number
  remainingWeeks: number
  remainingDays: number
  remainingWeekends: number
  remainingHours: number
  remainingHeartbeats: number
  lifeProgressPercent: number
  potentialGainYears: number
  factors: FactorBreakdown[]
}

export interface LifeExpectancyError {
  ok: false
  error: LifeExpectancyErrorCode
}

export interface LifeExpectancyPreset {
  id: LifeExpectancyPresetId
  input: Required<LifeExpectancyInput>
}

export const BASE_LIFE_EXPECTANCY: Record<BiologicalSex, number> = {
  female: 81.0,
  male: 76.0,
  other: 78.5,
}

export const SMOKING_DELTAS: Record<SmokingStatus, number> = {
  never: 1.5,
  former: 0,
  light: -4.0,
  heavy: -8.5,
}

export const EXERCISE_DELTAS: Record<ExerciseFrequency, number> = {
  sedentary: -2.5,
  light: 0,
  moderate: 2.5,
  active: 4.0,
}

export const ALCOHOL_DELTAS: Record<AlcoholIntake, number> = {
  none: 0.5,
  moderate: 0,
  heavy: -3.5,
}

export const SLEEP_DELTAS: Record<SleepDuration, number> = {
  short: -2.0,
  optimal: 1.0,
  long: -1.0,
}

export const BMI_DELTAS: Record<BmiCategory, number> = {
  underweight: -1.5,
  normal: 1.0,
  overweight: -1.0,
  obese: -3.5,
}

export const DIET_DELTAS: Record<DietQuality, number> = {
  poor: -1.5,
  balanced: 0,
  mediterranean: 2.0,
}

export const STRESS_DELTAS: Record<StressLevel, number> = {
  high: -1.5,
  moderate: 0,
  low: 1.0,
}

export const DEFAULT_INPUT: Required<LifeExpectancyInput> = {
  age: DEFAULT_AGE,
  sex: 'male',
  smoking: 'never',
  exercise: 'moderate',
  alcohol: 'moderate',
  sleep: 'optimal',
  bmi: 'normal',
  diet: 'balanced',
  stress: 'moderate',
}

export const LIFE_EXPECTANCY_PRESETS: readonly LifeExpectancyPreset[] = [
  {
    id: 'healthy_30',
    input: {
      age: 30,
      sex: 'female',
      smoking: 'never',
      exercise: 'active',
      alcohol: 'none',
      sleep: 'optimal',
      bmi: 'normal',
      diet: 'mediterranean',
      stress: 'low',
    },
  },
  {
    id: 'desk_worker_35',
    input: {
      age: 35,
      sex: 'male',
      smoking: 'never',
      exercise: 'sedentary',
      alcohol: 'moderate',
      sleep: 'short',
      bmi: 'overweight',
      diet: 'balanced',
      stress: 'high',
    },
  },
  {
    id: 'smoker_45',
    input: {
      age: 45,
      sex: 'male',
      smoking: 'heavy',
      exercise: 'light',
      alcohol: 'heavy',
      sleep: 'short',
      bmi: 'obese',
      diet: 'poor',
      stress: 'high',
    },
  },
  {
    id: 'active_senior_65',
    input: {
      age: 65,
      sex: 'female',
      smoking: 'former',
      exercise: 'moderate',
      alcohol: 'none',
      sleep: 'optimal',
      bmi: 'normal',
      diet: 'mediterranean',
      stress: 'low',
    },
  },
]

const MIN_RAW_LIFESPAN = 45
const MAX_RAW_LIFESPAN = 110

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function isOneOf<T extends string>(value: unknown, map: Record<T, number>): value is T {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(map, value)
}

/**
 * Estimate statistical life expectancy and remaining time conversions
 * using a simplified additive lifestyle-factor model (for entertainment/reference only).
 */
export function estimateLifeExpectancy(
  input: LifeExpectancyInput
): LifeExpectancyResult | LifeExpectancyError {
  if (typeof input.age !== 'number' || !Number.isFinite(input.age) || input.age < MIN_AGE || input.age > MAX_AGE) {
    return { ok: false, error: 'invalid_age' }
  }
  if (!isOneOf(input.sex, BASE_LIFE_EXPECTANCY)) {
    return { ok: false, error: 'invalid_sex' }
  }
  if (!isOneOf(input.smoking, SMOKING_DELTAS)) {
    return { ok: false, error: 'invalid_smoking' }
  }
  if (!isOneOf(input.exercise, EXERCISE_DELTAS)) {
    return { ok: false, error: 'invalid_exercise' }
  }
  if (!isOneOf(input.alcohol, ALCOHOL_DELTAS)) {
    return { ok: false, error: 'invalid_alcohol' }
  }
  if (!isOneOf(input.sleep, SLEEP_DELTAS)) {
    return { ok: false, error: 'invalid_sleep' }
  }
  if (!isOneOf(input.bmi, BMI_DELTAS)) {
    return { ok: false, error: 'invalid_bmi' }
  }

  const diet: DietQuality = input.diet ?? 'balanced'
  if (!isOneOf(diet, DIET_DELTAS)) {
    return { ok: false, error: 'invalid_diet' }
  }

  const stress: StressLevel = input.stress ?? 'moderate'
  if (!isOneOf(stress, STRESS_DELTAS)) {
    return { ok: false, error: 'invalid_stress' }
  }

  const baseLifeExpectancy = BASE_LIFE_EXPECTANCY[input.sex]

  const factorSpecs: Array<{
    id: LifestyleFactorId
    choice: string
    delta: number
    maxDelta: number
  }> = [
    {
      id: 'smoking',
      choice: input.smoking,
      delta: SMOKING_DELTAS[input.smoking],
      // For former smokers, never-smoking is past, so achievable improvement is 0;
      // for current smokers, quitting removes the smoking penalty (0) rather than gaining +1.5.
      maxDelta: input.smoking === 'never' ? SMOKING_DELTAS.never : 0,
    },
    {
      id: 'exercise',
      choice: input.exercise,
      delta: EXERCISE_DELTAS[input.exercise],
      maxDelta: Math.max(...Object.values(EXERCISE_DELTAS)),
    },
    {
      id: 'alcohol',
      choice: input.alcohol,
      delta: ALCOHOL_DELTAS[input.alcohol],
      maxDelta: Math.max(...Object.values(ALCOHOL_DELTAS)),
    },
    {
      id: 'sleep',
      choice: input.sleep,
      delta: SLEEP_DELTAS[input.sleep],
      maxDelta: Math.max(...Object.values(SLEEP_DELTAS)),
    },
    {
      id: 'bmi',
      choice: input.bmi,
      delta: BMI_DELTAS[input.bmi],
      maxDelta: Math.max(...Object.values(BMI_DELTAS)),
    },
    {
      id: 'diet',
      choice: diet,
      delta: DIET_DELTAS[diet],
      maxDelta: Math.max(...Object.values(DIET_DELTAS)),
    },
    {
      id: 'stress',
      choice: stress,
      delta: STRESS_DELTAS[stress],
      maxDelta: Math.max(...Object.values(STRESS_DELTAS)),
    },
  ]

  const factors: FactorBreakdown[] = factorSpecs.map(item => ({
    id: item.id,
    choice: item.choice,
    deltaYears: item.delta,
    maxDeltaYears: item.maxDelta,
    potentialGainYears: roundTo(Math.max(0, item.maxDelta - item.delta), 1),
  }))

  const totalLifestyleDelta = roundTo(
    factors.reduce((sum, f) => sum + f.deltaYears, 0),
    1
  )
  const potentialGainYears = roundTo(
    factors.reduce((sum, f) => sum + f.potentialGainYears, 0),
    1
  )

  const rawEstimatedLifespan = roundTo(
    clamp(baseLifeExpectancy + totalLifestyleDelta, MIN_RAW_LIFESPAN, MAX_RAW_LIFESPAN),
    1
  )

  let estimatedLifespan = rawEstimatedLifespan
  let survivalFloorApplied = false
  if (input.age >= rawEstimatedLifespan) {
    survivalFloorApplied = true
    const conditionalRemaining =
      input.age >= MAX_AGE
        ? 0
        : roundTo(Math.max(0.5, Math.min(5, (MAX_AGE - input.age) * 0.25)), 1)
    estimatedLifespan = roundTo(Math.min(MAX_AGE, input.age + conditionalRemaining), 1)
  }

  const remainingYears = roundTo(Math.max(0, estimatedLifespan - input.age), 1)
  const remainingMonths = Math.round(remainingYears * MONTHS_PER_YEAR)
  const remainingDays = Math.round(remainingYears * DAYS_PER_YEAR)
  const remainingWeeks = roundTo(remainingDays / DAYS_PER_WEEK, 1)
  const remainingWeekends = Math.floor(remainingDays / DAYS_PER_WEEK)
  const remainingHours = Math.round(remainingDays * HOURS_PER_DAY)
  const remainingHeartbeats = Math.round(
    remainingDays * HOURS_PER_DAY * MINUTES_PER_HOUR * ASSUMED_HEARTBEAT_BPM
  )
  const lifeProgressPercent =
    estimatedLifespan > 0 ? roundTo(clamp((input.age / estimatedLifespan) * 100, 0, 100), 1) : 100

  return {
    ok: true,
    age: roundTo(input.age, 1),
    sex: input.sex,
    baseLifeExpectancy,
    totalLifestyleDelta,
    rawEstimatedLifespan,
    estimatedLifespan,
    survivalFloorApplied,
    remainingYears,
    remainingMonths,
    remainingWeeks,
    remainingDays,
    remainingWeekends,
    remainingHours,
    remainingHeartbeats,
    lifeProgressPercent,
    potentialGainYears,
    factors,
  }
}
