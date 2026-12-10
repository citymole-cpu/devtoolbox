export type BmiUnitSystem = 'metric' | 'imperial'

export type BmiReferenceGender = 'unspecified' | 'male' | 'female'

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese'

export type BmiStandardId = 'china' | 'who'

export type BmiWhoSubClass = 'none' | 'obese_class_1' | 'obese_class_2' | 'obese_class_3'

export type BmiErrorCode =
  | 'invalid_unit'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_age'
  | 'invalid_gender'

export const CM_PER_INCH = 2.54
export const M_PER_INCH = 0.0254
export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MIN_HEIGHT_CM = 50
export const MAX_HEIGHT_CM = 260
export const MIN_WEIGHT_KG = 10
export const MAX_WEIGHT_KG = 350

export const MIN_HEIGHT_IN = 19
export const MAX_HEIGHT_IN = 105
export const MIN_WEIGHT_LB = 20
export const MAX_WEIGHT_LB = 800

export const MIN_AGE = 1
export const MAX_AGE = 120

export const CHINA_BMI_THRESHOLDS = {
  normalMin: 18.5,
  overweightMin: 24.0,
  obeseMin: 28.0,
} as const

export const WHO_BMI_THRESHOLDS = {
  normalMin: 18.5,
  overweightMin: 25.0,
  obeseMin: 30.0,
  obeseClass2Min: 35.0,
  obeseClass3Min: 40.0,
} as const

export const HEALTHY_BMI_MIN = 18.5
export const HEALTHY_BMI_MAX_CHINA = 24.0
export const HEALTHY_BMI_MAX_WHO = 25.0
export const REFERENCE_IDEAL_BMI = 21.5

export interface BmiInput {
  unit: BmiUnitSystem
  height: number
  weight: number
  age?: number | null
  gender?: BmiReferenceGender
}

export interface BmiRawInput {
  unit: string
  height: string
  weight: string
  age?: string
  gender?: string
}

export interface HealthyWeightRange {
  minBmi: number
  maxBmi: number
  minKg: number
  maxKg: number
  minLb: number
  maxLb: number
}

export interface WeightDeltaInfo {
  status: 'below' | 'within' | 'above'
  diffKg: number
  diffLb: number
  /** Positive means need to gain weight; negative means need to lose weight; 0 if within range. */
  signedKg: number
  signedLb: number
}

export interface BmiClassification {
  standard: BmiStandardId
  category: BmiCategory
  whoSubClass: BmiWhoSubClass
  thresholds: {
    normalMin: number
    overweightMin: number
    obeseMin: number
  }
}

export interface BmiCalculationData {
  unit: BmiUnitSystem
  inputHeight: number
  inputWeight: number
  heightCm: number
  heightM: number
  heightIn: number
  weightKg: number
  weightLb: number
  /** Reference-only fields; never affect BMI or classification. */
  age: number | null
  gender: BmiReferenceGender
  isMinorReference: boolean
  /** Exact normalized BMI before display rounding. */
  rawBmi: number
  /** BMI rounded to 1 decimal place for display. */
  bmi: number
  /** BMI rounded to 2 decimal places. */
  bmi2: number
  china: BmiClassification
  who: BmiClassification
  healthyRangeChina: HealthyWeightRange
  healthyRangeWho: HealthyWeightRange
  deltaToChinaHealthy: WeightDeltaInfo
  deltaToWhoHealthy: WeightDeltaInfo
  idealWeightKg: number
  idealWeightLb: number
}

export type BmiCalculationResult =
  | { ok: true; data: BmiCalculationData }
  | { ok: false; error: BmiErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Normalize minor IEEE-754 representation drift (e.g. 23.999999999999996 -> 24)
 * without altering real boundary values like 23.99 or 18.49.
 */
function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function convertHeightValue(
  value: number,
  from: BmiUnitSystem,
  to: BmiUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value / CM_PER_INCH, 1)
    : roundTo(value * CM_PER_INCH, 1)
}

export function convertWeightValue(
  value: number,
  from: BmiUnitSystem,
  to: BmiUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function classifyBmiChina(bmiValue: number): BmiClassification {
  const b = normalizeFloat(bmiValue)
  let category: BmiCategory
  if (b < CHINA_BMI_THRESHOLDS.normalMin) {
    category = 'underweight'
  } else if (b < CHINA_BMI_THRESHOLDS.overweightMin) {
    category = 'normal'
  } else if (b < CHINA_BMI_THRESHOLDS.obeseMin) {
    category = 'overweight'
  } else {
    category = 'obese'
  }

  return {
    standard: 'china',
    category,
    whoSubClass: 'none',
    thresholds: { ...CHINA_BMI_THRESHOLDS },
  }
}

export function classifyBmiWho(bmiValue: number): BmiClassification {
  const b = normalizeFloat(bmiValue)
  let category: BmiCategory
  let whoSubClass: BmiWhoSubClass = 'none'

  if (b < WHO_BMI_THRESHOLDS.normalMin) {
    category = 'underweight'
  } else if (b < WHO_BMI_THRESHOLDS.overweightMin) {
    category = 'normal'
  } else if (b < WHO_BMI_THRESHOLDS.obeseMin) {
    category = 'overweight'
  } else {
    category = 'obese'
    if (b < WHO_BMI_THRESHOLDS.obeseClass2Min) {
      whoSubClass = 'obese_class_1'
    } else if (b < WHO_BMI_THRESHOLDS.obeseClass3Min) {
      whoSubClass = 'obese_class_2'
    } else {
      whoSubClass = 'obese_class_3'
    }
  }

  return {
    standard: 'who',
    category,
    whoSubClass,
    thresholds: {
      normalMin: WHO_BMI_THRESHOLDS.normalMin,
      overweightMin: WHO_BMI_THRESHOLDS.overweightMin,
      obeseMin: WHO_BMI_THRESHOLDS.obeseMin,
    },
  }
}

function buildHealthyRange(
  heightM: number,
  minBmi: number,
  maxBmi: number
): HealthyWeightRange {
  const h2 = heightM * heightM
  const minKgRaw = minBmi * h2
  const maxKgRaw = maxBmi * h2
  return {
    minBmi,
    maxBmi,
    minKg: roundTo(minKgRaw, 1),
    maxKg: roundTo(maxKgRaw, 1),
    minLb: roundTo(minKgRaw * LB_PER_KG, 1),
    maxLb: roundTo(maxKgRaw * LB_PER_KG, 1),
  }
}

function buildWeightDelta(
  weightKg: number,
  heightM: number,
  minBmi: number,
  maxBmi: number
): WeightDeltaInfo {
  const h2 = heightM * heightM
  const minKgRaw = minBmi * h2
  const maxKgRaw = maxBmi * h2

  if (normalizeFloat(weightKg) < normalizeFloat(minKgRaw)) {
    const rawDiff = minKgRaw - weightKg
    const diffKg = roundTo(rawDiff, 1)
    const diffLb = roundTo(rawDiff * LB_PER_KG, 1)
    return {
      status: 'below',
      diffKg,
      diffLb,
      signedKg: diffKg,
      signedLb: diffLb,
    }
  }

  if (normalizeFloat(weightKg) > normalizeFloat(maxKgRaw)) {
    const rawDiff = weightKg - maxKgRaw
    const diffKg = roundTo(rawDiff, 1)
    const diffLb = roundTo(rawDiff * LB_PER_KG, 1)
    return {
      status: 'above',
      diffKg,
      diffLb,
      signedKg: -diffKg,
      signedLb: -diffLb,
    }
  }

  return {
    status: 'within',
    diffKg: 0,
    diffLb: 0,
    signedKg: 0,
    signedLb: 0,
  }
}

/**
 * Pure client-side BMI calculation supporting metric (kg/cm) and imperial (lb/in),
 * dual China & WHO standards, healthy weight range (BMI 18.5-24), and reference-only age/gender.
 */
export function calculateBmi(input: BmiInput): BmiCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }

  const gender: BmiReferenceGender = input.gender ?? 'unspecified'
  if (gender !== 'unspecified' && gender !== 'male' && gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  const age = input.age === undefined || input.age === null ? null : input.age
  if (age !== null && (!Number.isFinite(age) || age < MIN_AGE || age > MAX_AGE)) {
    return { ok: false, error: 'invalid_age' }
  }

  if (input.unit === 'metric') {
    if (
      !Number.isFinite(input.height) ||
      input.height < MIN_HEIGHT_CM ||
      input.height > MAX_HEIGHT_CM
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight < MIN_WEIGHT_KG ||
      input.weight > MAX_WEIGHT_KG
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  } else {
    if (
      !Number.isFinite(input.height) ||
      input.height < MIN_HEIGHT_IN ||
      input.height > MAX_HEIGHT_IN
    ) {
      return { ok: false, error: 'invalid_height' }
    }
    if (
      !Number.isFinite(input.weight) ||
      input.weight < MIN_WEIGHT_LB ||
      input.weight > MAX_WEIGHT_LB
    ) {
      return { ok: false, error: 'invalid_weight' }
    }
  }

  const heightCm =
    input.unit === 'metric' ? input.height : input.height * CM_PER_INCH
  const heightM = heightCm / 100
  const heightIn =
    input.unit === 'imperial' ? input.height : input.height / CM_PER_INCH

  const weightKg =
    input.unit === 'metric' ? input.weight : input.weight * KG_PER_LB
  const weightLb =
    input.unit === 'imperial' ? input.weight : input.weight * LB_PER_KG

  const rawBmi = normalizeFloat(weightKg / (heightM * heightM))
  const bmi = roundTo(rawBmi, 1)
  const bmi2 = roundTo(rawBmi, 2)

  const china = classifyBmiChina(rawBmi)
  const who = classifyBmiWho(rawBmi)

  const healthyRangeChina = buildHealthyRange(
    heightM,
    HEALTHY_BMI_MIN,
    HEALTHY_BMI_MAX_CHINA
  )
  const healthyRangeWho = buildHealthyRange(
    heightM,
    HEALTHY_BMI_MIN,
    HEALTHY_BMI_MAX_WHO
  )

  const deltaToChinaHealthy = buildWeightDelta(
    weightKg,
    heightM,
    HEALTHY_BMI_MIN,
    HEALTHY_BMI_MAX_CHINA
  )
  const deltaToWhoHealthy = buildWeightDelta(
    weightKg,
    heightM,
    HEALTHY_BMI_MIN,
    HEALTHY_BMI_MAX_WHO
  )

  const idealWeightKgRaw = REFERENCE_IDEAL_BMI * heightM * heightM

  return {
    ok: true,
    data: {
      unit: input.unit,
      inputHeight: input.height,
      inputWeight: input.weight,
      heightCm: roundTo(heightCm, 1),
      heightM: roundTo(heightM, 4),
      heightIn: roundTo(heightIn, 1),
      weightKg: roundTo(weightKg, 1),
      weightLb: roundTo(weightLb, 1),
      age: age !== null ? roundTo(age, 0) : null,
      gender,
      isMinorReference: age !== null && age < 18,
      rawBmi,
      bmi,
      bmi2,
      china,
      who,
      healthyRangeChina,
      healthyRangeWho,
      deltaToChinaHealthy,
      deltaToWhoHealthy,
      idealWeightKg: roundTo(idealWeightKgRaw, 1),
      idealWeightLb: roundTo(idealWeightKgRaw * LB_PER_KG, 1),
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateBmi(raw: BmiRawInput): BmiCalculationResult {
  const unit = raw.unit as BmiUnitSystem
  const height = parseStrictNumber(raw.height)
  const weight = parseStrictNumber(raw.weight)

  let age: number | null = null
  if (raw.age !== undefined && raw.age.trim() !== '') {
    age = parseStrictNumber(raw.age)
  }

  const gender = (raw.gender || 'unspecified') as BmiReferenceGender

  return calculateBmi({
    unit,
    height,
    weight,
    age,
    gender,
  })
}
