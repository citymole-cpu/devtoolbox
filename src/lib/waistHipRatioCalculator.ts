import {
  CM_PER_INCH,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  convertHeightValue,
} from './bmiCalculator'

export type WhrUnitSystem = 'metric' | 'imperial'

export type WhrGender = 'male' | 'female'

export type WhrRiskCategory = 'low' | 'moderate' | 'high'

export type WhtrCategory = 'lean' | 'healthy' | 'increased' | 'high'

export type WhrWarningCode =
  | 'waist_exceeds_hip'
  | 'waist_exceeds_height'
  | 'extreme_whr_low'
  | 'extreme_whr_high'

export type WhrErrorCode =
  | 'invalid_unit'
  | 'invalid_gender'
  | 'invalid_waist'
  | 'invalid_hip'
  | 'invalid_height'

export {
  CM_PER_INCH,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
}

export const MIN_WAIST_CM = 35
export const MAX_WAIST_CM = 250
export const MIN_HIP_CM = 45
export const MAX_HIP_CM = 250

export const MIN_WAIST_IN = 14
export const MAX_WAIST_IN = 100
export const MIN_HIP_IN = 18
export const MAX_HIP_IN = 100

/**
 * WHO (2008) Waist-to-Hip Ratio thresholds for metabolic complication risk.
 * Men < 0.90 and women < 0.85 are classified as lower risk.
 */
export const WHR_THRESHOLDS: Record<
  WhrGender,
  { lowMax: number; moderateMax: number }
> = {
  male: {
    lowMax: 0.9,
    moderateMax: 1.0,
  },
  female: {
    lowMax: 0.85,
    moderateMax: 0.9,
  },
}

/**
 * Waist-to-Height Ratio (WHtR) common boundary thresholds (Ashwell / NICE).
 * WHtR < 0.50 is the widely used healthy boundary ("waist less than half height").
 */
export const WHTR_HEALTHY_THRESHOLD = 0.5
export const WHTR_THRESHOLDS = {
  leanMax: 0.4,
  healthyMax: 0.5,
  increasedMax: 0.6,
} as const

export interface WhrInput {
  unit: WhrUnitSystem
  gender: WhrGender
  waist: number
  hip: number
  height?: number | null
}

export interface WhrRawInput {
  unit: string
  gender: string
  waist: string
  hip: string
  height?: string
}

export interface WhrDeltaInfo {
  threshold: number
  /** Positive means above threshold; negative means below threshold; 0 if exact. */
  signedDiff: number
  /** Absolute distance to threshold rounded to 2 decimal places. */
  absDiff: number
  status: 'below' | 'at_or_above'
}

export interface WhrCalculationData {
  unit: WhrUnitSystem
  gender: WhrGender
  waistCm: number
  waistIn: number
  hipCm: number
  hipIn: number
  heightCm: number | null
  heightIn: number | null
  rawWhr: number
  whr: number
  whr3: number
  whrCategory: WhrRiskCategory
  whrThresholds: { lowMax: number; moderateMax: number }
  whrDelta: WhrDeltaInfo
  /** Waist measurement corresponding to the WHO low-risk upper bound (lowMax * hip). */
  targetMaxWaistForWhrCm: number
  targetMaxWaistForWhrIn: number
  rawWhtr: number | null
  whtr: number | null
  whtr3: number | null
  whtrCategory: WhtrCategory | null
  whtrDelta: WhrDeltaInfo | null
  /** Waist measurement corresponding to WHtR = 0.50 (0.5 * height). */
  targetMaxWaistForWhtrCm: number | null
  targetMaxWaistForWhtrIn: number | null
  warnings: WhrWarningCode[]
}

export type WhrCalculationResult =
  | { ok: true; data: WhrCalculationData }
  | { ok: false; error: WhrErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function convertLengthValue(
  value: number,
  from: WhrUnitSystem,
  to: WhrUnitSystem
): number {
  return convertHeightValue(value, from, to)
}

export function classifyWhr(whrValue: number, gender: WhrGender): WhrRiskCategory {
  const w = normalizeFloat(whrValue)
  const t = WHR_THRESHOLDS[gender]
  if (w < t.lowMax) return 'low'
  if (w < t.moderateMax) return 'moderate'
  return 'high'
}

export function classifyWhtr(whtrValue: number): WhtrCategory {
  const w = normalizeFloat(whtrValue)
  if (w < WHTR_THRESHOLDS.leanMax) return 'lean'
  if (w < WHTR_THRESHOLDS.healthyMax) return 'healthy'
  if (w < WHTR_THRESHOLDS.increasedMax) return 'increased'
  return 'high'
}

function buildDelta(rawRatio: number, threshold: number): WhrDeltaInfo {
  const normalized = normalizeFloat(rawRatio)
  const diff = normalizeFloat(normalized - threshold)
  return {
    threshold,
    signedDiff: roundTo(diff, 2),
    absDiff: roundTo(Math.abs(diff), 2),
    status: normalized < threshold ? 'below' : 'at_or_above',
  }
}

/**
 * Pure client-side Waist-to-Hip Ratio (WHR) and optional Waist-to-Height Ratio (WHtR)
 * calculator with WHO thresholds, metric/imperial support, and non-blocking anomaly warnings.
 */
export function calculateWaistHipRatio(input: WhrInput): WhrCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }
  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  const isMetric = input.unit === 'metric'

  if (
    !Number.isFinite(input.waist) ||
    input.waist <= 0 ||
    input.waist < (isMetric ? MIN_WAIST_CM : MIN_WAIST_IN) ||
    input.waist > (isMetric ? MAX_WAIST_CM : MAX_WAIST_IN)
  ) {
    return { ok: false, error: 'invalid_waist' }
  }

  if (
    !Number.isFinite(input.hip) ||
    input.hip <= 0 ||
    input.hip < (isMetric ? MIN_HIP_CM : MIN_HIP_IN) ||
    input.hip > (isMetric ? MAX_HIP_CM : MAX_HIP_IN)
  ) {
    return { ok: false, error: 'invalid_hip' }
  }

  const hasHeight = input.height !== undefined && input.height !== null
  if (hasHeight) {
    const h = input.height as number
    if (
      !Number.isFinite(h) ||
      h <= 0 ||
      h < (isMetric ? MIN_HEIGHT_CM : MIN_HEIGHT_IN) ||
      h > (isMetric ? MAX_HEIGHT_CM : MAX_HEIGHT_IN)
    ) {
      return { ok: false, error: 'invalid_height' }
    }
  }

  const waistCm = isMetric ? input.waist : input.waist * CM_PER_INCH
  const waistIn = isMetric ? input.waist / CM_PER_INCH : input.waist
  const hipCm = isMetric ? input.hip : input.hip * CM_PER_INCH
  const hipIn = isMetric ? input.hip / CM_PER_INCH : input.hip

  const heightCm = hasHeight
    ? isMetric
      ? (input.height as number)
      : (input.height as number) * CM_PER_INCH
    : null
  const heightIn = hasHeight
    ? isMetric
      ? (input.height as number) / CM_PER_INCH
      : (input.height as number)
    : null

  const rawWhr = normalizeFloat(waistCm / hipCm)
  const whr = roundTo(rawWhr, 2)
  const whr3 = roundTo(rawWhr, 3)
  const whrThresholds = WHR_THRESHOLDS[input.gender]
  const whrCategory = classifyWhr(rawWhr, input.gender)
  const whrDelta = buildDelta(rawWhr, whrThresholds.lowMax)

  const targetMaxWaistForWhrCmRaw = whrThresholds.lowMax * hipCm
  const targetMaxWaistForWhrInRaw = targetMaxWaistForWhrCmRaw / CM_PER_INCH

  const rawWhtr = heightCm !== null ? normalizeFloat(waistCm / heightCm) : null
  const whtr = rawWhtr !== null ? roundTo(rawWhtr, 2) : null
  const whtr3 = rawWhtr !== null ? roundTo(rawWhtr, 3) : null
  const whtrCategory = rawWhtr !== null ? classifyWhtr(rawWhtr) : null
  const whtrDelta =
    rawWhtr !== null ? buildDelta(rawWhtr, WHTR_HEALTHY_THRESHOLD) : null

  const targetMaxWaistForWhtrCmRaw =
    heightCm !== null ? WHTR_HEALTHY_THRESHOLD * heightCm : null
  const targetMaxWaistForWhtrInRaw =
    targetMaxWaistForWhtrCmRaw !== null
      ? targetMaxWaistForWhtrCmRaw / CM_PER_INCH
      : null

  const warnings: WhrWarningCode[] = []
  if (normalizeFloat(waistCm) > normalizeFloat(hipCm)) {
    warnings.push('waist_exceeds_hip')
  }
  if (heightCm !== null && normalizeFloat(waistCm) >= normalizeFloat(heightCm)) {
    warnings.push('waist_exceeds_height')
  }
  if (rawWhr < 0.5) {
    warnings.push('extreme_whr_low')
  } else if (rawWhr > 1.5) {
    warnings.push('extreme_whr_high')
  }

  return {
    ok: true,
    data: {
      unit: input.unit,
      gender: input.gender,
      waistCm: roundTo(waistCm, 1),
      waistIn: roundTo(waistIn, 1),
      hipCm: roundTo(hipCm, 1),
      hipIn: roundTo(hipIn, 1),
      heightCm: heightCm !== null ? roundTo(heightCm, 1) : null,
      heightIn: heightIn !== null ? roundTo(heightIn, 1) : null,
      rawWhr,
      whr,
      whr3,
      whrCategory,
      whrThresholds,
      whrDelta,
      targetMaxWaistForWhrCm: roundTo(targetMaxWaistForWhrCmRaw, 1),
      targetMaxWaistForWhrIn: roundTo(targetMaxWaistForWhrInRaw, 1),
      rawWhtr,
      whtr,
      whtr3,
      whtrCategory,
      whtrDelta,
      targetMaxWaistForWhtrCm:
        targetMaxWaistForWhtrCmRaw !== null
          ? roundTo(targetMaxWaistForWhtrCmRaw, 1)
          : null,
      targetMaxWaistForWhtrIn:
        targetMaxWaistForWhtrInRaw !== null
          ? roundTo(targetMaxWaistForWhtrInRaw, 1)
          : null,
      warnings,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateWaistHipRatio(
  raw: WhrRawInput
): WhrCalculationResult {
  const unit = raw.unit as WhrUnitSystem
  const gender = raw.gender as WhrGender
  const waist = parseStrictNumber(raw.waist)
  const hip = parseStrictNumber(raw.hip)

  let height: number | null = null
  if (raw.height !== undefined && raw.height.trim() !== '') {
    height = parseStrictNumber(raw.height)
  }

  return calculateWaistHipRatio({
    unit,
    gender,
    waist,
    hip,
    height,
  })
}
