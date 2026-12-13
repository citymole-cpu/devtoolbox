export type HeightUnit = 'cm' | 'in'
export type WeightUnit = 'kg' | 'lb'

export type PregnancyBmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese'

export type GainStatus = 'below' | 'within' | 'above'

export type PregnancyWeightGainErrorCode =
  | 'invalid_height_unit'
  | 'invalid_weight_unit'
  | 'empty_height'
  | 'invalid_height'
  | 'empty_pre_weight'
  | 'invalid_pre_weight'
  | 'empty_week'
  | 'invalid_week'
  | 'invalid_current_weight'

export const CM_PER_INCH = 2.54
export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MIN_PREGNANCY_WEEK = 1
export const MAX_PREGNANCY_WEEK = 42
export const FIRST_TRIMESTER_END_WEEK = 13
export const FULL_TERM_WEEK = 40

export const FIRST_TRIMESTER_GAIN_MIN_KG = 0.5
export const FIRST_TRIMESTER_GAIN_MAX_KG = 2.0

export const MIN_HEIGHT_CM = 100
export const MAX_HEIGHT_CM = 230
export const MIN_HEIGHT_IN = 39
export const MAX_HEIGHT_IN = 91

export const MIN_WEIGHT_KG = 25
export const MAX_WEIGHT_KG = 250
export const MIN_WEIGHT_LB = 55
export const MAX_WEIGHT_LB = 550

export interface IomGuidelineSpec {
  category: PregnancyBmiCategory
  bmiMin: number | null
  bmiMax: number | null
  totalGainMinKg: number
  totalGainMaxKg: number
  weeklyRateMinKg: number
  weeklyRateMaxKg: number
  firstTrimesterMinKg: number
  firstTrimesterMaxKg: number
}

/**
 * 2009 IOM (Institute of Medicine) / ACOG gestational weight gain guidelines
 * for singleton pregnancies by pre-pregnancy BMI category.
 */
export const IOM_GUIDELINES: Record<PregnancyBmiCategory, IomGuidelineSpec> = {
  underweight: {
    category: 'underweight',
    bmiMin: null,
    bmiMax: 18.5,
    totalGainMinKg: 12.5,
    totalGainMaxKg: 18.0,
    weeklyRateMinKg: 0.44,
    weeklyRateMaxKg: 0.58,
    firstTrimesterMinKg: FIRST_TRIMESTER_GAIN_MIN_KG,
    firstTrimesterMaxKg: FIRST_TRIMESTER_GAIN_MAX_KG,
  },
  normal: {
    category: 'normal',
    bmiMin: 18.5,
    bmiMax: 25.0,
    totalGainMinKg: 11.5,
    totalGainMaxKg: 16.0,
    weeklyRateMinKg: 0.35,
    weeklyRateMaxKg: 0.5,
    firstTrimesterMinKg: FIRST_TRIMESTER_GAIN_MIN_KG,
    firstTrimesterMaxKg: FIRST_TRIMESTER_GAIN_MAX_KG,
  },
  overweight: {
    category: 'overweight',
    bmiMin: 25.0,
    bmiMax: 30.0,
    totalGainMinKg: 7.0,
    totalGainMaxKg: 11.5,
    weeklyRateMinKg: 0.23,
    weeklyRateMaxKg: 0.33,
    firstTrimesterMinKg: FIRST_TRIMESTER_GAIN_MIN_KG,
    firstTrimesterMaxKg: FIRST_TRIMESTER_GAIN_MAX_KG,
  },
  obese: {
    category: 'obese',
    bmiMin: 30.0,
    bmiMax: null,
    totalGainMinKg: 5.0,
    totalGainMaxKg: 9.0,
    weeklyRateMinKg: 0.17,
    weeklyRateMaxKg: 0.27,
    firstTrimesterMinKg: FIRST_TRIMESTER_GAIN_MIN_KG,
    firstTrimesterMaxKg: FIRST_TRIMESTER_GAIN_MAX_KG,
  },
}

export const IOM_CATEGORY_ORDER: readonly PregnancyBmiCategory[] = [
  'underweight',
  'normal',
  'overweight',
  'obese',
]

export interface PregnancyWeightGainInput {
  height: number
  heightUnit?: HeightUnit
  prePregnancyWeight: number
  weightUnit?: WeightUnit
  gestationalWeek: number
  currentWeight?: number | null
}

export interface PregnancyWeightGainRawInput {
  height: string
  heightUnit: string
  prePregnancyWeight: string
  weightUnit: string
  gestationalWeek: string
  currentWeight?: string
}

export interface GainRange {
  minKg: number
  maxKg: number
  minLb: number
  maxLb: number
}

export interface WeeklyGainPoint {
  week: number
  minGainKg: number
  maxGainKg: number
  midGainKg: number
  minGainLb: number
  maxGainLb: number
  midGainLb: number
}

export interface CurrentGainAssessment {
  currentWeightKg: number
  currentWeightLb: number
  actualGainKg: number
  actualGainLb: number
  status: GainStatus
  /** Unsigned distance outside the recommended week range (0 when within range). */
  deltaKg: number
  deltaLb: number
  /** Positive means gain needed to reach range min; negative means excess above range max; 0 if within range. */
  signedDeltaKg: number
  signedDeltaLb: number
  averageWeeklyRateKg: number
  averageWeeklyRateLb: number
}

export interface PregnancyWeightGainData {
  heightUnit: HeightUnit
  weightUnit: WeightUnit
  inputHeight: number
  inputPreWeight: number
  inputCurrentWeight: number | null
  heightCm: number
  heightIn: number
  preWeightKg: number
  preWeightLb: number
  gestationalWeek: number
  trimester: 1 | 2 | 3
  rawBmi: number
  bmi: number
  category: PregnancyBmiCategory
  guideline: IomGuidelineSpec
  totalRecommendedGain: GainRange
  weekRecommendedGain: GainRange
  weeklyRate: GainRange
  recommendedCurrentWeight: GainRange
  recommendedTermWeight: GainRange
  weeklyCurve: WeeklyGainPoint[]
  currentAssessment: CurrentGainAssessment | null
}

export type PregnancyWeightGainResult =
  | { ok: true; data: PregnancyWeightGainData }
  | { ok: false; error: PregnancyWeightGainErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Normalize minor IEEE-754 representation drift (e.g. 18.499999999999996 -> 18.5)
 * without altering real boundary values such as 18.49 or 24.99.
 */
function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function convertHeight(value: number, from: HeightUnit, to: HeightUnit): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'cm'
    ? roundTo(value / CM_PER_INCH, 1)
    : roundTo(value * CM_PER_INCH, 1)
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'kg'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function classifyPrePregnancyBmi(bmi: number): PregnancyBmiCategory {
  const b = normalizeFloat(bmi)
  if (b < 18.5) return 'underweight'
  if (b < 25.0) return 'normal'
  if (b < 30.0) return 'overweight'
  return 'obese'
}

function buildGainRange(minKgRaw: number, maxKgRaw: number, decimals = 1): GainRange {
  return {
    minKg: roundTo(minKgRaw, decimals),
    maxKg: roundTo(maxKgRaw, decimals),
    minLb: roundTo(minKgRaw * LB_PER_KG, decimals),
    maxLb: roundTo(maxKgRaw * LB_PER_KG, decimals),
  }
}

/**
 * Computes raw cumulative recommended gain [minKg, maxKg] at gestational week w (0..42):
 * - Weeks 0..13 (1st trimester): linear from 0 to [0.5, 2.0] kg
 * - Weeks 14..40 (2nd & 3rd trimesters): linear from [0.5, 2.0] kg to IOM [totalMin, totalMax] at week 40
 * - Weeks 41..42 (post-term): extends from week 40 using the IOM 2nd/3rd trimester weekly rate
 */
export function getWeekRecommendedGainRawKg(
  category: PregnancyBmiCategory,
  week: number
): { minKg: number; maxKg: number } {
  const spec = IOM_GUIDELINES[category]
  if (week <= 0) {
    return { minKg: 0, maxKg: 0 }
  }
  if (week <= FIRST_TRIMESTER_END_WEEK) {
    const ratio = week / FIRST_TRIMESTER_END_WEEK
    return {
      minKg: spec.firstTrimesterMinKg * ratio,
      maxKg: spec.firstTrimesterMaxKg * ratio,
    }
  }
  if (week <= FULL_TERM_WEEK) {
    const progress =
      (week - FIRST_TRIMESTER_END_WEEK) / (FULL_TERM_WEEK - FIRST_TRIMESTER_END_WEEK)
    return {
      minKg: spec.firstTrimesterMinKg + (spec.totalGainMinKg - spec.firstTrimesterMinKg) * progress,
      maxKg: spec.firstTrimesterMaxKg + (spec.totalGainMaxKg - spec.firstTrimesterMaxKg) * progress,
    }
  }
  const extraWeeks = week - FULL_TERM_WEEK
  return {
    minKg: spec.totalGainMinKg + spec.weeklyRateMinKg * extraWeeks,
    maxKg: spec.totalGainMaxKg + spec.weeklyRateMaxKg * extraWeeks,
  }
}

export function getTrimester(week: number): 1 | 2 | 3 {
  if (week <= FIRST_TRIMESTER_END_WEEK) return 1
  if (week <= 27) return 2
  return 3
}

export function calculatePregnancyWeightGain(
  input: PregnancyWeightGainInput
): PregnancyWeightGainResult {
  const heightUnit = input.heightUnit ?? 'cm'
  const weightUnit = input.weightUnit ?? 'kg'

  if (heightUnit !== 'cm' && heightUnit !== 'in') {
    return { ok: false, error: 'invalid_height_unit' }
  }
  if (weightUnit !== 'kg' && weightUnit !== 'lb') {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  if (!Number.isFinite(input.height) || input.height <= 0) {
    return { ok: false, error: 'invalid_height' }
  }
  const heightCm = heightUnit === 'cm' ? input.height : input.height * CM_PER_INCH
  const heightIn = heightUnit === 'in' ? input.height : input.height / CM_PER_INCH
  if (
    normalizeFloat(heightCm) < MIN_HEIGHT_CM ||
    normalizeFloat(heightCm) > MAX_HEIGHT_CM
  ) {
    return { ok: false, error: 'invalid_height' }
  }

  if (!Number.isFinite(input.prePregnancyWeight) || input.prePregnancyWeight <= 0) {
    return { ok: false, error: 'invalid_pre_weight' }
  }
  const preWeightKg =
    weightUnit === 'kg' ? input.prePregnancyWeight : input.prePregnancyWeight * KG_PER_LB
  const preWeightLb =
    weightUnit === 'lb' ? input.prePregnancyWeight : input.prePregnancyWeight * LB_PER_KG
  if (
    normalizeFloat(preWeightKg) < MIN_WEIGHT_KG ||
    normalizeFloat(preWeightKg) > MAX_WEIGHT_KG
  ) {
    return { ok: false, error: 'invalid_pre_weight' }
  }

  if (
    !Number.isFinite(input.gestationalWeek) ||
    !Number.isInteger(input.gestationalWeek) ||
    input.gestationalWeek < MIN_PREGNANCY_WEEK ||
    input.gestationalWeek > MAX_PREGNANCY_WEEK
  ) {
    return { ok: false, error: 'invalid_week' }
  }

  let currentWeightKg: number | null = null
  let currentWeightLb: number | null = null
  let inputCurrentWeight: number | null = null
  if (input.currentWeight !== undefined && input.currentWeight !== null) {
    if (!Number.isFinite(input.currentWeight) || input.currentWeight <= 0) {
      return { ok: false, error: 'invalid_current_weight' }
    }
    const cwKg = weightUnit === 'kg' ? input.currentWeight : input.currentWeight * KG_PER_LB
    if (normalizeFloat(cwKg) < MIN_WEIGHT_KG || normalizeFloat(cwKg) > MAX_WEIGHT_KG) {
      return { ok: false, error: 'invalid_current_weight' }
    }
    inputCurrentWeight = input.currentWeight
    currentWeightKg = cwKg
    currentWeightLb = weightUnit === 'lb' ? input.currentWeight : input.currentWeight * LB_PER_KG
  }

  const heightM = heightCm / 100
  const rawBmi = preWeightKg / (heightM * heightM)
  const bmi = roundTo(rawBmi, 1)
  const category = classifyPrePregnancyBmi(rawBmi)
  const guideline = IOM_GUIDELINES[category]

  const totalRecommendedGain = buildGainRange(
    guideline.totalGainMinKg,
    guideline.totalGainMaxKg,
    1
  )
  const weekRaw = getWeekRecommendedGainRawKg(category, input.gestationalWeek)
  const weekRecommendedGain = buildGainRange(weekRaw.minKg, weekRaw.maxKg, 1)
  const weeklyRate = buildGainRange(guideline.weeklyRateMinKg, guideline.weeklyRateMaxKg, 2)

  const recommendedCurrentWeight = buildGainRange(
    preWeightKg + weekRaw.minKg,
    preWeightKg + weekRaw.maxKg,
    1
  )
  const recommendedTermWeight = buildGainRange(
    preWeightKg + guideline.totalGainMinKg,
    preWeightKg + guideline.totalGainMaxKg,
    1
  )

  const curveEndWeek = Math.max(FULL_TERM_WEEK, input.gestationalWeek)
  const weeklyCurve: WeeklyGainPoint[] = []
  for (let w = 0; w <= curveEndWeek; w++) {
    const pt = getWeekRecommendedGainRawKg(category, w)
    const midKg = (pt.minKg + pt.maxKg) / 2
    weeklyCurve.push({
      week: w,
      minGainKg: roundTo(pt.minKg, 2),
      maxGainKg: roundTo(pt.maxKg, 2),
      midGainKg: roundTo(midKg, 2),
      minGainLb: roundTo(pt.minKg * LB_PER_KG, 2),
      maxGainLb: roundTo(pt.maxKg * LB_PER_KG, 2),
      midGainLb: roundTo(midKg * LB_PER_KG, 2),
    })
  }

  let currentAssessment: CurrentGainAssessment | null = null
  if (currentWeightKg !== null && currentWeightLb !== null) {
    const actualGainKgRaw = currentWeightKg - preWeightKg
    const actualGainLbRaw = currentWeightLb - preWeightLb
    const normGain = normalizeFloat(actualGainKgRaw)
    const normMin = normalizeFloat(weekRaw.minKg)
    const normMax = normalizeFloat(weekRaw.maxKg)

    let status: GainStatus = 'within'
    let signedDeltaKgRaw = 0
    if (normGain < normMin) {
      status = 'below'
      signedDeltaKgRaw = weekRaw.minKg - actualGainKgRaw
    } else if (normGain > normMax) {
      status = 'above'
      signedDeltaKgRaw = weekRaw.maxKg - actualGainKgRaw
    }

    const absDeltaKgRaw = Math.abs(signedDeltaKgRaw)
    currentAssessment = {
      currentWeightKg: roundTo(currentWeightKg, 1),
      currentWeightLb: roundTo(currentWeightLb, 1),
      actualGainKg: roundTo(actualGainKgRaw, 1),
      actualGainLb: roundTo(actualGainLbRaw, 1),
      status,
      deltaKg: roundTo(absDeltaKgRaw, 1),
      deltaLb: roundTo(absDeltaKgRaw * LB_PER_KG, 1),
      signedDeltaKg: roundTo(signedDeltaKgRaw, 1),
      signedDeltaLb: roundTo(signedDeltaKgRaw * LB_PER_KG, 1),
      averageWeeklyRateKg: roundTo(actualGainKgRaw / input.gestationalWeek, 2),
      averageWeeklyRateLb: roundTo(actualGainLbRaw / input.gestationalWeek, 2),
    }
  }

  return {
    ok: true,
    data: {
      heightUnit,
      weightUnit,
      inputHeight: input.height,
      inputPreWeight: input.prePregnancyWeight,
      inputCurrentWeight,
      heightCm: roundTo(heightCm, 1),
      heightIn: roundTo(heightIn, 1),
      preWeightKg: roundTo(preWeightKg, 1),
      preWeightLb: roundTo(preWeightLb, 1),
      gestationalWeek: input.gestationalWeek,
      trimester: getTrimester(input.gestationalWeek),
      rawBmi,
      bmi,
      category,
      guideline,
      totalRecommendedGain,
      weekRecommendedGain,
      weeklyRate,
      recommendedCurrentWeight,
      recommendedTermWeight,
      weeklyCurve,
      currentAssessment,
    },
  }
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : NaN
}

export function parseAndCalculatePregnancyWeightGain(
  raw: PregnancyWeightGainRawInput
): PregnancyWeightGainResult {
  if (raw.heightUnit !== 'cm' && raw.heightUnit !== 'in') {
    return { ok: false, error: 'invalid_height_unit' }
  }
  if (raw.weightUnit !== 'kg' && raw.weightUnit !== 'lb') {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  const heightVal = parseStrictNumber(raw.height)
  if (heightVal === null) return { ok: false, error: 'empty_height' }
  if (Number.isNaN(heightVal)) return { ok: false, error: 'invalid_height' }

  const preWeightVal = parseStrictNumber(raw.prePregnancyWeight)
  if (preWeightVal === null) return { ok: false, error: 'empty_pre_weight' }
  if (Number.isNaN(preWeightVal)) return { ok: false, error: 'invalid_pre_weight' }

  const weekVal = parseStrictNumber(raw.gestationalWeek)
  if (weekVal === null) return { ok: false, error: 'empty_week' }
  if (Number.isNaN(weekVal)) return { ok: false, error: 'invalid_week' }

  let currentWeightVal: number | null = null
  if (raw.currentWeight !== undefined && raw.currentWeight.trim() !== '') {
    const parsedCurrent = parseStrictNumber(raw.currentWeight)
    if (parsedCurrent === null || Number.isNaN(parsedCurrent)) {
      return { ok: false, error: 'invalid_current_weight' }
    }
    currentWeightVal = parsedCurrent
  }

  return calculatePregnancyWeightGain({
    height: heightVal,
    heightUnit: raw.heightUnit,
    prePregnancyWeight: preWeightVal,
    weightUnit: raw.weightUnit,
    gestationalWeek: weekVal,
    currentWeight: currentWeightVal,
  })
}
