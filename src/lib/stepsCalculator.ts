export type StepsCalculationMode =
  | 'steps_to_metrics'
  | 'target_distance'
  | 'target_calories'

export type HeightUnit = 'cm' | 'in'
export type WeightUnit = 'kg' | 'lb'
export type DistanceUnit = 'km' | 'mi'
export type PaceTierId = 'slow' | 'normal' | 'brisk' | 'running'

export type StepsErrorCode =
  | 'invalid_mode'
  | 'invalid_pace_tier'
  | 'invalid_height_unit'
  | 'invalid_weight_unit'
  | 'invalid_distance_unit'
  | 'invalid_steps'
  | 'steps_out_of_range'
  | 'invalid_height'
  | 'height_out_of_range'
  | 'invalid_weight'
  | 'weight_out_of_range'
  | 'invalid_distance'
  | 'distance_out_of_range'
  | 'invalid_calories'
  | 'calories_out_of_range'

/**
 * Average walking/running stride factor relative to height (step length ≈ height × 0.415).
 * Note: Individual stride length varies with leg length, sex, terrain, and cadence.
 */
export const STRIDE_FACTOR = 0.415

export const CM_PER_INCH = 2.54
export const KM_PER_MILE = 1.609344
export const LB_PER_KG = 2.20462262185

export const MIN_STEPS = 0
export const MAX_STEPS = 500_000

export const MIN_HEIGHT_CM = 80
export const MAX_HEIGHT_CM = 250
export const MIN_HEIGHT_IN = 31.5
export const MAX_HEIGHT_IN = 98.4

export const MIN_WEIGHT_KG = 20
export const MAX_WEIGHT_KG = 300
export const MIN_WEIGHT_LB = 44
export const MAX_WEIGHT_LB = 662
export const DEFAULT_WEIGHT_KG = 65

export const MIN_DISTANCE_KM = 0.01
export const MAX_DISTANCE_KM = 500
export const MIN_DISTANCE_MI = 0.01
export const MAX_DISTANCE_MI = 311

export const MIN_CALORIES_KCAL = 1
export const MAX_CALORIES_KCAL = 20_000

export const DAILY_STEP_GOALS = [8000, 10000] as const
export type DailyStepGoalTarget = (typeof DAILY_STEP_GOALS)[number]

export interface PaceTierDefinition {
  id: PaceTierId
  speedKmh: number
  met: number
}

/**
 * Four representative walking/running speed tiers and Compendium MET estimates.
 */
export const PACE_TIERS: readonly PaceTierDefinition[] = [
  { id: 'slow', speedKmh: 3.5, met: 2.8 },
  { id: 'normal', speedKmh: 5.0, met: 3.5 },
  { id: 'brisk', speedKmh: 6.2, met: 4.3 },
  { id: 'running', speedKmh: 9.0, met: 8.3 },
] as const

const PACE_TIER_MAP: Record<PaceTierId, PaceTierDefinition> = PACE_TIERS.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<PaceTierId, PaceTierDefinition>
)

export interface StepsCalculatorInput {
  mode: StepsCalculationMode
  paceTier: PaceTierId
  height: number
  heightUnit: HeightUnit
  weight?: number | null
  weightUnit: WeightUnit
  steps?: number
  targetDistance?: number
  distanceUnit?: DistanceUnit
  targetCalories?: number
}

export interface StepsCalculatorRawInput {
  mode: string
  paceTier: string
  height: string
  heightUnit: string
  weight: string
  weightUnit: string
  steps: string
  targetDistance: string
  distanceUnit: string
  targetCalories: string
}

export interface DailyGoalProgress {
  targetSteps: DailyStepGoalTarget
  percent: number
  clampedPercent: number
  remainingSteps: number
  extraSteps: number
  achieved: boolean
  goalDistanceKm: number
  goalDistanceMi: number
  goalDurationMinutes: number
  goalCaloriesKcal: number
}

export interface PaceTierComparison {
  tierId: PaceTierId
  speedKmh: number
  met: number
  steps: number
  distanceKm: number
  distanceMi: number
  durationMinutes: number
  formattedDuration: string
  caloriesKcal: number
  cadenceStepsPerMin: number
  isSelected: boolean
}

export interface StepsCalculatorData {
  mode: StepsCalculationMode
  paceTier: PaceTierId
  speedKmh: number
  speedMph: number
  met: number
  heightUnit: HeightUnit
  inputHeight: number
  heightCm: number
  heightIn: number
  stepLengthCm: number
  stepLengthM: number
  stepLengthIn: number
  weightUnit: WeightUnit
  inputWeightKg: number | null
  effectiveWeightKg: number
  effectiveWeightLb: number
  weightUsedDefault: boolean
  steps: number
  exactSteps: number
  distanceKm: number
  distanceMi: number
  durationMinutes: number
  durationSeconds: number
  formattedDuration: string
  caloriesKcal: number
  cadenceStepsPerMin: number
  goalProgress: DailyGoalProgress[]
  tierComparisons: PaceTierComparison[]
}

export type StepsCalculatorResult =
  | { ok: true; data: StepsCalculatorData }
  | { ok: false; error: StepsErrorCode }

export function convertHeight(
  value: number,
  from: HeightUnit,
  to: HeightUnit
): number {
  if (from === to) return value
  const converted = from === 'in' ? value * CM_PER_INCH : value / CM_PER_INCH
  return Number(converted.toFixed(1))
}

export function convertWeight(
  value: number,
  from: WeightUnit,
  to: WeightUnit
): number {
  if (from === to) return value
  const converted = from === 'lb' ? value / LB_PER_KG : value * LB_PER_KG
  return Number(converted.toFixed(1))
}

export function convertDistance(
  value: number,
  from: DistanceUnit,
  to: DistanceUnit
): number {
  if (from === to) return value
  const converted = from === 'mi' ? value * KM_PER_MILE : value / KM_PER_MILE
  return Number(converted.toFixed(2))
}

export function formatDurationHMS(totalSeconds: number): string {
  const rounded = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.floor((rounded % 3600) / 60)
  const seconds = rounded % 60
  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':')
}

export function getPaceTier(id: string): PaceTierDefinition | null {
  return Object.prototype.hasOwnProperty.call(PACE_TIER_MAP, id)
    ? PACE_TIER_MAP[id as PaceTierId]
    : null
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return (
    Math.round((value + 1e-12 * Math.max(1, Math.abs(value))) * factor) /
    factor
  )
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function buildGoalProgress(
  steps: number,
  stepLengthM: number,
  tier: PaceTierDefinition,
  effectiveWeightKg: number
): DailyGoalProgress[] {
  return DAILY_STEP_GOALS.map(targetSteps => {
    const rawPercent = (steps / targetSteps) * 100
    const percent = Number(rawPercent.toFixed(1))
    const clampedPercent = Math.min(100, Math.max(0, percent))
    const goalDistanceKm = (targetSteps * stepLengthM) / 1000
    const goalDistanceMi = goalDistanceKm / KM_PER_MILE
    const goalDurationHours = goalDistanceKm / tier.speedKmh
    const goalDurationMinutes = goalDurationHours * 60
    const goalCaloriesKcal = tier.met * effectiveWeightKg * goalDurationHours

    return {
      targetSteps,
      percent,
      clampedPercent,
      remainingSteps: Math.max(0, targetSteps - steps),
      extraSteps: Math.max(0, steps - targetSteps),
      achieved: steps >= targetSteps,
      goalDistanceKm: roundTo(goalDistanceKm, 2),
      goalDistanceMi: roundTo(goalDistanceMi, 2),
      goalDurationMinutes: roundTo(goalDurationMinutes, 1),
      goalCaloriesKcal: Math.round(goalCaloriesKcal),
    }
  })
}

function buildTierComparisons(
  mode: StepsCalculationMode,
  selectedTierId: PaceTierId,
  stepLengthM: number,
  effectiveWeightKg: number,
  resolvedDistanceKm: number,
  resolvedCaloriesKcal: number
): PaceTierComparison[] {
  return PACE_TIERS.map(tier => {
    let distanceKm: number
    let durationHours: number
    let caloriesKcal: number
    let exactSteps: number

    if (mode === 'target_calories') {
      caloriesKcal = resolvedCaloriesKcal
      durationHours = caloriesKcal / (tier.met * effectiveWeightKg)
      distanceKm = tier.speedKmh * durationHours
      exactSteps = (distanceKm * 1000) / stepLengthM
    } else {
      distanceKm = resolvedDistanceKm
      exactSteps = (distanceKm * 1000) / stepLengthM
      durationHours = distanceKm / tier.speedKmh
      caloriesKcal = tier.met * effectiveWeightKg * durationHours
    }

    const durationMinutes = durationHours * 60
    const durationSeconds = durationHours * 3600
    const cadenceStepsPerMin =
      durationMinutes > 0 ? exactSteps / durationMinutes : 0

    return {
      tierId: tier.id,
      speedKmh: tier.speedKmh,
      met: tier.met,
      steps: Math.round(exactSteps),
      distanceKm: roundTo(distanceKm, 2),
      distanceMi: roundTo(distanceKm / KM_PER_MILE, 2),
      durationMinutes: roundTo(durationMinutes, 1),
      formattedDuration: formatDurationHMS(durationSeconds),
      caloriesKcal: Math.round(caloriesKcal),
      cadenceStepsPerMin: Math.round(cadenceStepsPerMin),
      isSelected: tier.id === selectedTierId,
    }
  })
}

/**
 * Calculate steps, distance (km/mi), duration, calories, and 8k/10k goal progress.
 * Supports forward (steps -> metrics) and reverse (target distance or target calories -> steps) modes.
 */
export function calculateSteps(
  input: StepsCalculatorInput
): StepsCalculatorResult {
  if (
    input.mode !== 'steps_to_metrics' &&
    input.mode !== 'target_distance' &&
    input.mode !== 'target_calories'
  ) {
    return { ok: false, error: 'invalid_mode' }
  }

  const tier = getPaceTier(input.paceTier)
  if (!tier) {
    return { ok: false, error: 'invalid_pace_tier' }
  }

  if (input.heightUnit !== 'cm' && input.heightUnit !== 'in') {
    return { ok: false, error: 'invalid_height_unit' }
  }

  if (input.weightUnit !== 'kg' && input.weightUnit !== 'lb') {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  if (!Number.isFinite(input.height) || input.height <= 0) {
    return { ok: false, error: 'invalid_height' }
  }

  const heightCmExact =
    input.heightUnit === 'in' ? input.height * CM_PER_INCH : input.height
  const heightInExact =
    input.heightUnit === 'in' ? input.height : input.height / CM_PER_INCH

  if (
    input.heightUnit === 'cm' &&
    (input.height < MIN_HEIGHT_CM || input.height > MAX_HEIGHT_CM)
  ) {
    return { ok: false, error: 'height_out_of_range' }
  }
  if (
    input.heightUnit === 'in' &&
    (input.height < MIN_HEIGHT_IN || input.height > MAX_HEIGHT_IN)
  ) {
    return { ok: false, error: 'height_out_of_range' }
  }

  let inputWeightKg: number | null = null
  let effectiveWeightKg = DEFAULT_WEIGHT_KG
  let weightUsedDefault = true

  if (input.weight !== undefined && input.weight !== null) {
    if (!Number.isFinite(input.weight) || input.weight <= 0) {
      return { ok: false, error: 'invalid_weight' }
    }
    if (
      input.weightUnit === 'kg' &&
      (input.weight < MIN_WEIGHT_KG || input.weight > MAX_WEIGHT_KG)
    ) {
      return { ok: false, error: 'weight_out_of_range' }
    }
    if (
      input.weightUnit === 'lb' &&
      (input.weight < MIN_WEIGHT_LB || input.weight > MAX_WEIGHT_LB)
    ) {
      return { ok: false, error: 'weight_out_of_range' }
    }
    inputWeightKg =
      input.weightUnit === 'lb' ? input.weight / LB_PER_KG : input.weight
    effectiveWeightKg = inputWeightKg
    weightUsedDefault = false
  }

  const stepLengthCm = heightCmExact * STRIDE_FACTOR
  const stepLengthM = stepLengthCm / 100
  const stepLengthIn = stepLengthCm / CM_PER_INCH

  let exactSteps = 0
  let steps = 0
  let distanceKm = 0
  let distanceMi = 0
  let durationHours = 0
  let caloriesKcal = 0

  if (input.mode === 'steps_to_metrics') {
    const rawSteps = input.steps
    if (
      rawSteps === undefined ||
      !Number.isFinite(rawSteps) ||
      !Number.isInteger(rawSteps) ||
      rawSteps < 0
    ) {
      return { ok: false, error: 'invalid_steps' }
    }
    if (rawSteps > MAX_STEPS) {
      return { ok: false, error: 'steps_out_of_range' }
    }

    steps = rawSteps
    exactSteps = rawSteps
    distanceKm = (steps * stepLengthM) / 1000
    distanceMi = distanceKm / KM_PER_MILE
    durationHours = distanceKm / tier.speedKmh
    caloriesKcal = tier.met * effectiveWeightKg * durationHours
  } else if (input.mode === 'target_distance') {
    const dUnit = input.distanceUnit ?? 'km'
    if (dUnit !== 'km' && dUnit !== 'mi') {
      return { ok: false, error: 'invalid_distance_unit' }
    }
    const rawDist = input.targetDistance
    if (rawDist === undefined || !Number.isFinite(rawDist) || rawDist <= 0) {
      return { ok: false, error: 'invalid_distance' }
    }
    if (
      dUnit === 'km' &&
      (rawDist < MIN_DISTANCE_KM || rawDist > MAX_DISTANCE_KM)
    ) {
      return { ok: false, error: 'distance_out_of_range' }
    }
    if (
      dUnit === 'mi' &&
      (rawDist < MIN_DISTANCE_MI || rawDist > MAX_DISTANCE_MI)
    ) {
      return { ok: false, error: 'distance_out_of_range' }
    }

    distanceKm = dUnit === 'mi' ? rawDist * KM_PER_MILE : rawDist
    distanceMi = dUnit === 'mi' ? rawDist : rawDist / KM_PER_MILE
    exactSteps = (distanceKm * 1000) / stepLengthM
    steps = Math.round(exactSteps)
    durationHours = distanceKm / tier.speedKmh
    caloriesKcal = tier.met * effectiveWeightKg * durationHours
  } else {
    const rawCal = input.targetCalories
    if (rawCal === undefined || !Number.isFinite(rawCal) || rawCal <= 0) {
      return { ok: false, error: 'invalid_calories' }
    }
    if (rawCal < MIN_CALORIES_KCAL || rawCal > MAX_CALORIES_KCAL) {
      return { ok: false, error: 'calories_out_of_range' }
    }

    caloriesKcal = rawCal
    durationHours = caloriesKcal / (tier.met * effectiveWeightKg)
    distanceKm = tier.speedKmh * durationHours
    distanceMi = distanceKm / KM_PER_MILE
    exactSteps = (distanceKm * 1000) / stepLengthM
    steps = Math.round(exactSteps)
  }

  const durationMinutes = durationHours * 60
  const durationSeconds = durationHours * 3600
  const cadenceStepsPerMin =
    durationMinutes > 0 ? exactSteps / durationMinutes : 0

  return {
    ok: true,
    data: {
      mode: input.mode,
      paceTier: tier.id,
      speedKmh: tier.speedKmh,
      speedMph: Number((tier.speedKmh / KM_PER_MILE).toFixed(2)),
      met: tier.met,
      heightUnit: input.heightUnit,
      inputHeight: Number(input.height.toFixed(2)),
      heightCm: roundTo(heightCmExact, 1),
      heightIn: roundTo(heightInExact, 1),
      stepLengthCm: roundTo(stepLengthCm, 1),
      stepLengthM: roundTo(stepLengthM, 3),
      stepLengthIn: roundTo(stepLengthIn, 1),
      weightUnit: input.weightUnit,
      inputWeightKg:
        inputWeightKg !== null ? roundTo(inputWeightKg, 1) : null,
      effectiveWeightKg: roundTo(effectiveWeightKg, 1),
      effectiveWeightLb: roundTo(effectiveWeightKg * LB_PER_KG, 1),
      weightUsedDefault,
      steps,
      exactSteps: roundTo(exactSteps, 1),
      distanceKm: roundTo(distanceKm, 2),
      distanceMi: roundTo(distanceMi, 2),
      durationMinutes: roundTo(durationMinutes, 1),
      durationSeconds: Math.round(durationSeconds),
      formattedDuration: formatDurationHMS(durationSeconds),
      caloriesKcal: Math.round(caloriesKcal),
      cadenceStepsPerMin: Math.round(cadenceStepsPerMin),
      goalProgress: buildGoalProgress(
        steps,
        stepLengthM,
        tier,
        effectiveWeightKg
      ),
      tierComparisons: buildTierComparisons(
        input.mode,
        tier.id,
        stepLengthM,
        effectiveWeightKg,
        distanceKm,
        caloriesKcal
      ),
    },
  }
}

export function calculateStepsFromRaw(
  raw: StepsCalculatorRawInput
): StepsCalculatorResult {
  const height = parseStrictNumber(raw.height)
  const weightTrimmed = raw.weight.trim()
  const weight = weightTrimmed === '' ? null : parseStrictNumber(raw.weight)

  return calculateSteps({
    mode: raw.mode as StepsCalculationMode,
    paceTier: raw.paceTier as PaceTierId,
    height,
    heightUnit: raw.heightUnit as HeightUnit,
    weight,
    weightUnit: raw.weightUnit as WeightUnit,
    steps:
      raw.mode === 'steps_to_metrics' ? parseStrictNumber(raw.steps) : undefined,
    targetDistance:
      raw.mode === 'target_distance'
        ? parseStrictNumber(raw.targetDistance)
        : undefined,
    distanceUnit: raw.distanceUnit as DistanceUnit,
    targetCalories:
      raw.mode === 'target_calories'
        ? parseStrictNumber(raw.targetCalories)
        : undefined,
  })
}
