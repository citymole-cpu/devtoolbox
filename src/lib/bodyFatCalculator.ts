import {
  CM_PER_INCH,
  KG_PER_LB,
  LB_PER_KG,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  classifyBmiChina,
  classifyBmiWho,
  convertHeightValue,
  convertWeightValue,
  type BmiClassification,
} from './bmiCalculator'

export type BodyFatUnitSystem = 'metric' | 'imperial'

export type BodyFatGender = 'male' | 'female'

export type BodyFatCategory =
  | 'essential'
  | 'athletes'
  | 'fitness'
  | 'acceptable'
  | 'obese'

export type BodyFatErrorCode =
  | 'invalid_unit'
  | 'invalid_gender'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_neck'
  | 'invalid_waist'
  | 'invalid_hip'
  | 'waist_must_exceed_neck'
  | 'waist_hip_must_exceed_neck'
  | 'out_of_formula_range'

export {
  CM_PER_INCH,
  KG_PER_LB,
  LB_PER_KG,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  convertHeightValue,
  convertWeightValue,
}

export const MIN_NECK_CM = 20
export const MAX_NECK_CM = 80
export const MIN_WAIST_CM = 35
export const MAX_WAIST_CM = 250
export const MIN_HIP_CM = 45
export const MAX_HIP_CM = 250

export const MIN_NECK_IN = 8
export const MAX_NECK_IN = 32
export const MIN_WAIST_IN = 14
export const MAX_WAIST_IN = 100
export const MIN_HIP_IN = 18
export const MAX_HIP_IN = 100

export interface BodyFatThresholds {
  essentialMin: number
  athletesMin: number
  fitnessMin: number
  acceptableMin: number
  obeseMin: number
}

/**
 * ACE (American Council on Exercise) Body Fat Percentage Categories.
 */
export const BODY_FAT_THRESHOLDS: Record<BodyFatGender, BodyFatThresholds> = {
  male: {
    essentialMin: 2,
    athletesMin: 6,
    fitnessMin: 14,
    acceptableMin: 18,
    obeseMin: 25,
  },
  female: {
    essentialMin: 10,
    athletesMin: 14,
    fitnessMin: 21,
    acceptableMin: 25,
    obeseMin: 32,
  },
}

export interface BodyFatInput {
  unit: BodyFatUnitSystem
  gender: BodyFatGender
  height: number
  weight: number
  neck: number
  waist: number
  hip?: number | null
}

export interface BodyFatRawInput {
  unit: string
  gender: string
  height: string
  weight: string
  neck: string
  waist: string
  hip?: string
}

export type BmiComparisonInsight =
  | 'muscular_high_bmi'
  | 'hidden_fat_normal_bmi'
  | 'both_elevated'
  | 'both_low'
  | 'aligned_healthy'

export interface BodyFatCalculationData {
  unit: BodyFatUnitSystem
  gender: BodyFatGender
  heightCm: number
  heightIn: number
  weightKg: number
  weightLb: number
  neckCm: number
  neckIn: number
  waistCm: number
  waistIn: number
  hipCm: number | null
  hipIn: number | null
  rawBodyFatPct: number
  bodyFatPct: number
  bodyFatPct2: number
  category: BodyFatCategory
  isBelowEssential: boolean
  thresholds: BodyFatThresholds
  fatMassKg: number
  fatMassLb: number
  leanBodyMassKg: number
  leanBodyMassLb: number
  leanMassPct: number
  rawBmi: number
  bmi: number
  bmi2: number
  bmiChina: BmiClassification
  bmiWho: BmiClassification
  waistToHeightRatio: number
  bmiComparisonInsight: BmiComparisonInsight
  fitnessTargetWeightMinKg: number
  fitnessTargetWeightMaxKg: number
  fitnessTargetWeightMinLb: number
  fitnessTargetWeightMaxLb: number
}

export type BodyFatCalculationResult =
  | { ok: true; data: BodyFatCalculationData }
  | { ok: false; error: BodyFatErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function convertCircumferenceValue(
  value: number,
  from: BodyFatUnitSystem,
  to: BodyFatUnitSystem
): number {
  return convertHeightValue(value, from, to)
}

export function classifyBodyFat(
  bodyFatPct: number,
  gender: BodyFatGender
): BodyFatCategory {
  const bf = normalizeFloat(bodyFatPct)
  const t = BODY_FAT_THRESHOLDS[gender]
  if (bf < t.athletesMin) return 'essential'
  if (bf < t.fitnessMin) return 'athletes'
  if (bf < t.acceptableMin) return 'fitness'
  if (bf < t.obeseMin) return 'acceptable'
  return 'obese'
}

function determineBmiComparisonInsight(
  bodyFatCategory: BodyFatCategory,
  bmiCategory: BmiClassification['category']
): BmiComparisonInsight {
  const bfLowOrFit =
    bodyFatCategory === 'essential' ||
    bodyFatCategory === 'athletes' ||
    bodyFatCategory === 'fitness'
  const bfHigh = bodyFatCategory === 'obese'
  const bmiElevated = bmiCategory === 'overweight' || bmiCategory === 'obese'

  if (bmiElevated && bfLowOrFit) return 'muscular_high_bmi'
  if ((bmiCategory === 'normal' || bmiCategory === 'underweight') && bfHigh) {
    return 'hidden_fat_normal_bmi'
  }
  if (bmiElevated && (bfHigh || bodyFatCategory === 'acceptable')) {
    return 'both_elevated'
  }
  if (bmiCategory === 'underweight' && bodyFatCategory === 'essential') {
    return 'both_low'
  }
  return 'aligned_healthy'
}

/**
 * Pure client-side US Navy body fat calculator supporting metric (cm/kg) and
 * imperial (in/lb), ACE gender-specific classification, BMI, and lean body mass.
 */
export function calculateBodyFat(
  input: BodyFatInput
): BodyFatCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }
  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  const isMetric = input.unit === 'metric'

  if (
    !Number.isFinite(input.height) ||
    input.height < (isMetric ? MIN_HEIGHT_CM : MIN_HEIGHT_IN) ||
    input.height > (isMetric ? MAX_HEIGHT_CM : MAX_HEIGHT_IN)
  ) {
    return { ok: false, error: 'invalid_height' }
  }

  if (
    !Number.isFinite(input.weight) ||
    input.weight < (isMetric ? MIN_WEIGHT_KG : MIN_WEIGHT_LB) ||
    input.weight > (isMetric ? MAX_WEIGHT_KG : MAX_WEIGHT_LB)
  ) {
    return { ok: false, error: 'invalid_weight' }
  }

  if (
    !Number.isFinite(input.neck) ||
    input.neck < (isMetric ? MIN_NECK_CM : MIN_NECK_IN) ||
    input.neck > (isMetric ? MAX_NECK_CM : MAX_NECK_IN)
  ) {
    return { ok: false, error: 'invalid_neck' }
  }

  if (
    !Number.isFinite(input.waist) ||
    input.waist < (isMetric ? MIN_WAIST_CM : MIN_WAIST_IN) ||
    input.waist > (isMetric ? MAX_WAIST_CM : MAX_WAIST_IN)
  ) {
    return { ok: false, error: 'invalid_waist' }
  }

  if (input.gender === 'female') {
    if (
      input.hip === undefined ||
      input.hip === null ||
      !Number.isFinite(input.hip) ||
      input.hip < (isMetric ? MIN_HIP_CM : MIN_HIP_IN) ||
      input.hip > (isMetric ? MAX_HIP_CM : MAX_HIP_IN)
    ) {
      return { ok: false, error: 'invalid_hip' }
    }
  }

  const heightCm = isMetric ? input.height : input.height * CM_PER_INCH
  const heightIn = isMetric ? input.height / CM_PER_INCH : input.height
  const weightKg = isMetric ? input.weight : input.weight * KG_PER_LB
  const weightLb = isMetric ? input.weight * LB_PER_KG : input.weight
  const neckCm = isMetric ? input.neck : input.neck * CM_PER_INCH
  const neckIn = isMetric ? input.neck / CM_PER_INCH : input.neck
  const waistCm = isMetric ? input.waist : input.waist * CM_PER_INCH
  const waistIn = isMetric ? input.waist / CM_PER_INCH : input.waist

  const hipCm =
    input.gender === 'female'
      ? isMetric
        ? (input.hip as number)
        : (input.hip as number) * CM_PER_INCH
      : null
  const hipIn =
    input.gender === 'female'
      ? isMetric
        ? (input.hip as number) / CM_PER_INCH
        : (input.hip as number)
      : null

  if (waistCm <= neckCm) {
    return { ok: false, error: 'waist_must_exceed_neck' }
  }

  if (input.gender === 'female' && hipCm !== null && waistCm + hipCm <= neckCm) {
    return { ok: false, error: 'waist_hip_must_exceed_neck' }
  }

  // US Navy Body Fat Formula (Hodgdon & Beckett metric Siri equation)
  let denominator: number
  if (input.gender === 'male') {
    denominator =
      1.0324 -
      0.19077 * Math.log10(waistCm - neckCm) +
      0.15456 * Math.log10(heightCm)
  } else {
    denominator =
      1.29579 -
      0.35004 * Math.log10(waistCm + (hipCm as number) - neckCm) +
      0.221 * Math.log10(heightCm)
  }

  if (!Number.isFinite(denominator) || denominator <= 0) {
    return { ok: false, error: 'out_of_formula_range' }
  }

  const rawBodyFatPct = normalizeFloat(495 / denominator - 450)
  if (!Number.isFinite(rawBodyFatPct) || rawBodyFatPct <= 0 || rawBodyFatPct >= 75) {
    return { ok: false, error: 'out_of_formula_range' }
  }

  const bodyFatPct = roundTo(rawBodyFatPct, 1)
  const bodyFatPct2 = roundTo(rawBodyFatPct, 2)
  const thresholds = BODY_FAT_THRESHOLDS[input.gender]
  const category = classifyBodyFat(rawBodyFatPct, input.gender)
  const isBelowEssential = rawBodyFatPct < thresholds.essentialMin

  const fatFraction = rawBodyFatPct / 100
  const fatMassKgRaw = weightKg * fatFraction
  const leanMassKgRaw = weightKg - fatMassKgRaw

  const heightM = heightCm / 100
  const rawBmi = normalizeFloat(weightKg / (heightM * heightM))
  const bmi = roundTo(rawBmi, 1)
  const bmi2 = roundTo(rawBmi, 2)
  const bmiChina = classifyBmiChina(rawBmi)
  const bmiWho = classifyBmiWho(rawBmi)

  const fitnessMinPct = thresholds.fitnessMin
  const fitnessMaxPct = thresholds.acceptableMin - 1
  const fitnessTargetMinKgRaw = leanMassKgRaw / (1 - fitnessMinPct / 100)
  const fitnessTargetMaxKgRaw = leanMassKgRaw / (1 - fitnessMaxPct / 100)

  return {
    ok: true,
    data: {
      unit: input.unit,
      gender: input.gender,
      heightCm: roundTo(heightCm, 1),
      heightIn: roundTo(heightIn, 1),
      weightKg: roundTo(weightKg, 1),
      weightLb: roundTo(weightLb, 1),
      neckCm: roundTo(neckCm, 1),
      neckIn: roundTo(neckIn, 1),
      waistCm: roundTo(waistCm, 1),
      waistIn: roundTo(waistIn, 1),
      hipCm: hipCm !== null ? roundTo(hipCm, 1) : null,
      hipIn: hipIn !== null ? roundTo(hipIn, 1) : null,
      rawBodyFatPct,
      bodyFatPct,
      bodyFatPct2,
      category,
      isBelowEssential,
      thresholds,
      fatMassKg: roundTo(fatMassKgRaw, 1),
      fatMassLb: roundTo(fatMassKgRaw * LB_PER_KG, 1),
      leanBodyMassKg: roundTo(leanMassKgRaw, 1),
      leanBodyMassLb: roundTo(leanMassKgRaw * LB_PER_KG, 1),
      leanMassPct: roundTo(100 - rawBodyFatPct, 1),
      rawBmi,
      bmi,
      bmi2,
      bmiChina,
      bmiWho,
      waistToHeightRatio: roundTo(waistCm / heightCm, 2),
      bmiComparisonInsight: determineBmiComparisonInsight(category, bmiChina.category),
      fitnessTargetWeightMinKg: roundTo(fitnessTargetMinKgRaw, 1),
      fitnessTargetWeightMaxKg: roundTo(fitnessTargetMaxKgRaw, 1),
      fitnessTargetWeightMinLb: roundTo(fitnessTargetMinKgRaw * LB_PER_KG, 1),
      fitnessTargetWeightMaxLb: roundTo(fitnessTargetMaxKgRaw * LB_PER_KG, 1),
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateBodyFat(
  raw: BodyFatRawInput
): BodyFatCalculationResult {
  const unit = raw.unit as BodyFatUnitSystem
  const gender = raw.gender as BodyFatGender
  const height = parseStrictNumber(raw.height)
  const weight = parseStrictNumber(raw.weight)
  const neck = parseStrictNumber(raw.neck)
  const waist = parseStrictNumber(raw.waist)
  const hip =
    gender === 'female'
      ? parseStrictNumber(raw.hip ?? '')
      : null

  return calculateBodyFat({
    unit,
    gender,
    height,
    weight,
    neck,
    waist,
    hip,
  })
}
