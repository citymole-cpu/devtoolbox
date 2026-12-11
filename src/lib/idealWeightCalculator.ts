import {
  CM_PER_INCH,
  KG_PER_LB,
  LB_PER_KG,
  classifyBmiWho,
  convertHeightValue,
  convertWeightValue,
  type BmiCategory,
  type BmiClassification,
  type BmiWhoSubClass,
} from './bmiCalculator'

export type IdealWeightUnitSystem = 'metric' | 'imperial'

export type IdealWeightGender = 'male' | 'female'

export type IdealWeightFormulaId = 'devine' | 'robinson' | 'miller' | 'hamwi'

export type IdealWeightErrorCode =
  | 'invalid_unit'
  | 'invalid_gender'
  | 'invalid_height'
  | 'invalid_weight'

export type { BmiCategory, BmiClassification, BmiWhoSubClass }
export { CM_PER_INCH, KG_PER_LB, LB_PER_KG, convertHeightValue, convertWeightValue }

export const FIVE_FEET_INCHES = 60
export const FIVE_FEET_CM = 152.4

export const MIN_HEIGHT_CM = 120
export const MAX_HEIGHT_CM = 250
export const MIN_HEIGHT_IN = 47
export const MAX_HEIGHT_IN = 99

export const MIN_WEIGHT_KG = 20
export const MAX_WEIGHT_KG = 350
export const MIN_WEIGHT_LB = 44
export const MAX_WEIGHT_LB = 772

export const IDEAL_BMI_MIN = 18.5
export const IDEAL_BMI_MAX = 24.9
export const IDEAL_BMI_MID = 21.7

export const APPLICABLE_HEIGHT_MIN_CM = 152.4
export const APPLICABLE_HEIGHT_MAX_CM = 210

export interface FormulaCoefficients {
  baseKg: number
  perInchKg: number
}

export interface IdealWeightFormulaSpec {
  id: IdealWeightFormulaId
  name: string
  year: number
  author: string
  male: FormulaCoefficients
  female: FormulaCoefficients
}

export const IDEAL_WEIGHT_FORMULAS: readonly IdealWeightFormulaSpec[] = [
  {
    id: 'devine',
    name: 'Devine',
    year: 1974,
    author: 'B. J. Devine',
    male: { baseKg: 50.0, perInchKg: 2.3 },
    female: { baseKg: 45.5, perInchKg: 2.3 },
  },
  {
    id: 'robinson',
    name: 'Robinson',
    year: 1983,
    author: 'J. D. Robinson et al.',
    male: { baseKg: 52.0, perInchKg: 1.9 },
    female: { baseKg: 49.0, perInchKg: 1.7 },
  },
  {
    id: 'miller',
    name: 'Miller',
    year: 1983,
    author: 'D. R. Miller et al.',
    male: { baseKg: 56.2, perInchKg: 1.41 },
    female: { baseKg: 53.1, perInchKg: 1.36 },
  },
  {
    id: 'hamwi',
    name: 'Hamwi',
    year: 1964,
    author: 'G. J. Hamwi',
    male: { baseKg: 48.0, perInchKg: 2.7 },
    female: { baseKg: 45.5, perInchKg: 2.2 },
  },
] as const

export interface IdealWeightInput {
  unit: IdealWeightUnitSystem
  gender: IdealWeightGender
  height: number
  currentWeight?: number | null
}

export interface IdealWeightRawInput {
  unit: string
  gender: string
  height: string
  currentWeight?: string
}

export interface FormulaWeightResult {
  id: IdealWeightFormulaId
  name: string
  year: number
  author: string
  baseKg: number
  perInchKg: number
  rawKg: number
  kg: number
  lb: number
  diffFromCurrentKg: number | null
  diffFromCurrentLb: number | null
}

export interface BmiHealthyWeightRange {
  minBmi: number
  maxBmi: number
  minKg: number
  maxKg: number
  midKg: number
  minLb: number
  maxLb: number
  midLb: number
}

export interface CurrentWeightAnalysis {
  weightKg: number
  weightLb: number
  rawBmi: number
  bmi: number
  bmi2: number
  bmiClassification: BmiClassification
  bmiRangeStatus: 'below' | 'within' | 'above'
  deltaToHealthyKg: number
  deltaToHealthyLb: number
  deltaFromMedianKg: number
  deltaFromMedianLb: number
  absDeltaFromMedianKg: number
  absDeltaFromMedianLb: number
  deltaFromMedianPercent: number
  medianRelation: 'below' | 'equal' | 'above'
}

export interface IdealWeightData {
  unit: IdealWeightUnitSystem
  gender: IdealWeightGender
  inputHeight: number
  heightCm: number
  heightM: number
  heightIn: number
  inchesOver5Ft: number
  isBelowBaseHeight: boolean
  isAboveTypicalRange: boolean
  formulas: FormulaWeightResult[]
  medianRawKg: number
  medianKg: number
  medianLb: number
  meanKg: number
  meanLb: number
  formulaMinKg: number
  formulaMaxKg: number
  formulaMinLb: number
  formulaMaxLb: number
  bmiHealthyRange: BmiHealthyWeightRange
  current: CurrentWeightAnalysis | null
}

export type IdealWeightCalculationResult =
  | { ok: true; data: IdealWeightData }
  | { ok: false; error: IdealWeightErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

/**
 * Pure client-side Ideal Body Weight (IBW) calculation:
 * - Four classic 5-ft baseline formulas (Devine 1974, Robinson 1983, Miller 1983, Hamwi 1964)
 * - Linear decrement below 5 ft (152.4 cm / 60 in) using each formula's per-inch increment
 * - BMI healthy weight range (18.5–24.9)
 * - Optional current weight comparison against formula median and WHO BMI classification
 */
export function calculateIdealWeight(
  input: IdealWeightInput
): IdealWeightCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }

  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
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
  } else {
    if (
      !Number.isFinite(input.height) ||
      input.height <= 0 ||
      input.height < MIN_HEIGHT_IN ||
      input.height > MAX_HEIGHT_IN
    ) {
      return { ok: false, error: 'invalid_height' }
    }
  }

  const hasCurrentWeight =
    input.currentWeight !== undefined && input.currentWeight !== null
  if (hasCurrentWeight) {
    const w = input.currentWeight as number
    if (input.unit === 'metric') {
      if (!Number.isFinite(w) || w <= 0 || w < MIN_WEIGHT_KG || w > MAX_WEIGHT_KG) {
        return { ok: false, error: 'invalid_weight' }
      }
    } else {
      if (!Number.isFinite(w) || w <= 0 || w < MIN_WEIGHT_LB || w > MAX_WEIGHT_LB) {
        return { ok: false, error: 'invalid_weight' }
      }
    }
  }

  const heightCmRaw =
    input.unit === 'metric' ? input.height : input.height * CM_PER_INCH
  const heightInRaw =
    input.unit === 'imperial' ? input.height : input.height / CM_PER_INCH
  const heightMRaw = heightCmRaw / 100

  const inchesOver5FtRaw = heightInRaw - FIVE_FEET_INCHES

  const currentWeightKgRaw = hasCurrentWeight
    ? input.unit === 'metric'
      ? (input.currentWeight as number)
      : (input.currentWeight as number) * KG_PER_LB
    : null

  const formulas: FormulaWeightResult[] = IDEAL_WEIGHT_FORMULAS.map(spec => {
    const coeff = spec[input.gender]
    const rawKg = normalizeFloat(coeff.baseKg + coeff.perInchKg * inchesOver5FtRaw)
    const rawLb = rawKg * LB_PER_KG
    const diffKg =
      currentWeightKgRaw !== null ? currentWeightKgRaw - rawKg : null

    return {
      id: spec.id,
      name: spec.name,
      year: spec.year,
      author: spec.author,
      baseKg: coeff.baseKg,
      perInchKg: coeff.perInchKg,
      rawKg,
      kg: roundTo(rawKg, 1),
      lb: roundTo(rawLb, 1),
      diffFromCurrentKg: diffKg !== null ? roundTo(diffKg, 1) : null,
      diffFromCurrentLb:
        diffKg !== null ? roundTo(diffKg * LB_PER_KG, 1) : null,
    }
  })

  const sortedRawKg = formulas.map(f => f.rawKg).sort((a, b) => a - b)
  const medianRawKg = normalizeFloat((sortedRawKg[1] + sortedRawKg[2]) / 2)
  const meanRawKg = normalizeFloat(
    sortedRawKg.reduce((sum, v) => sum + v, 0) / sortedRawKg.length
  )
  const formulaMinRawKg = sortedRawKg[0]
  const formulaMaxRawKg = sortedRawKg[sortedRawKg.length - 1]

  const h2 = heightMRaw * heightMRaw
  const bmiMinRawKg = IDEAL_BMI_MIN * h2
  const bmiMaxRawKg = IDEAL_BMI_MAX * h2
  const bmiMidRawKg = IDEAL_BMI_MID * h2

  const bmiHealthyRange: BmiHealthyWeightRange = {
    minBmi: IDEAL_BMI_MIN,
    maxBmi: IDEAL_BMI_MAX,
    minKg: roundTo(bmiMinRawKg, 1),
    maxKg: roundTo(bmiMaxRawKg, 1),
    midKg: roundTo(bmiMidRawKg, 1),
    minLb: roundTo(bmiMinRawKg * LB_PER_KG, 1),
    maxLb: roundTo(bmiMaxRawKg * LB_PER_KG, 1),
    midLb: roundTo(bmiMidRawKg * LB_PER_KG, 1),
  }

  let current: CurrentWeightAnalysis | null = null
  if (currentWeightKgRaw !== null) {
    const rawBmi = normalizeFloat(currentWeightKgRaw / h2)
    const bmiClassification = classifyBmiWho(rawBmi)

    let bmiRangeStatus: 'below' | 'within' | 'above' = 'within'
    let deltaToHealthyKgRaw = 0
    if (normalizeFloat(currentWeightKgRaw) < normalizeFloat(bmiMinRawKg)) {
      bmiRangeStatus = 'below'
      deltaToHealthyKgRaw = bmiMinRawKg - currentWeightKgRaw
    } else if (normalizeFloat(currentWeightKgRaw) > normalizeFloat(bmiMaxRawKg)) {
      bmiRangeStatus = 'above'
      deltaToHealthyKgRaw = currentWeightKgRaw - bmiMaxRawKg
    }

    const rawDeltaMedianKg = currentWeightKgRaw - medianRawKg
    const deltaFromMedianKg = roundTo(rawDeltaMedianKg, 1)
    const deltaFromMedianLb = roundTo(rawDeltaMedianKg * LB_PER_KG, 1)
    const medianRelation: 'below' | 'equal' | 'above' =
      deltaFromMedianKg > 0 ? 'above' : deltaFromMedianKg < 0 ? 'below' : 'equal'

    current = {
      weightKg: roundTo(currentWeightKgRaw, 1),
      weightLb: roundTo(currentWeightKgRaw * LB_PER_KG, 1),
      rawBmi,
      bmi: roundTo(rawBmi, 1),
      bmi2: roundTo(rawBmi, 2),
      bmiClassification,
      bmiRangeStatus,
      deltaToHealthyKg: roundTo(deltaToHealthyKgRaw, 1),
      deltaToHealthyLb: roundTo(deltaToHealthyKgRaw * LB_PER_KG, 1),
      deltaFromMedianKg,
      deltaFromMedianLb,
      absDeltaFromMedianKg: roundTo(Math.abs(rawDeltaMedianKg), 1),
      absDeltaFromMedianLb: roundTo(Math.abs(rawDeltaMedianKg) * LB_PER_KG, 1),
      deltaFromMedianPercent: roundTo((rawDeltaMedianKg / medianRawKg) * 100, 1),
      medianRelation,
    }
  }

  return {
    ok: true,
    data: {
      unit: input.unit,
      gender: input.gender,
      inputHeight: input.height,
      heightCm: roundTo(heightCmRaw, 1),
      heightM: roundTo(heightMRaw, 4),
      heightIn: roundTo(heightInRaw, 1),
      inchesOver5Ft: roundTo(inchesOver5FtRaw, 2),
      isBelowBaseHeight: normalizeFloat(heightInRaw) < FIVE_FEET_INCHES,
      isAboveTypicalRange: normalizeFloat(heightCmRaw) > APPLICABLE_HEIGHT_MAX_CM,
      formulas,
      medianRawKg,
      medianKg: roundTo(medianRawKg, 1),
      medianLb: roundTo(medianRawKg * LB_PER_KG, 1),
      meanKg: roundTo(meanRawKg, 1),
      meanLb: roundTo(meanRawKg * LB_PER_KG, 1),
      formulaMinKg: roundTo(formulaMinRawKg, 1),
      formulaMaxKg: roundTo(formulaMaxRawKg, 1),
      formulaMinLb: roundTo(formulaMinRawKg * LB_PER_KG, 1),
      formulaMaxLb: roundTo(formulaMaxRawKg * LB_PER_KG, 1),
      bmiHealthyRange,
      current,
    },
  }
}

export function parseAndCalculateIdealWeight(
  raw: IdealWeightRawInput
): IdealWeightCalculationResult {
  const unit = raw.unit as IdealWeightUnitSystem
  const gender = raw.gender as IdealWeightGender
  const height = parseStrictNumber(raw.height)

  let currentWeight: number | null = null
  if (raw.currentWeight !== undefined && raw.currentWeight.trim() !== '') {
    currentWeight = parseStrictNumber(raw.currentWeight)
  }

  return calculateIdealWeight({
    unit,
    gender,
    height,
    currentWeight,
  })
}
