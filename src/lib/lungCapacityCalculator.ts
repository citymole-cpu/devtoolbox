export type BiologicalSex = 'male' | 'female'

export type HeightUnit = 'cm' | 'in'
export type LungVolumeUnit = 'ml' | 'l'
export type WeightUnit = 'kg' | 'lb'

export type LungCapacityGrade =
  | 'markedly_low'
  | 'below_normal'
  | 'normal'
  | 'good'
  | 'excellent'

export type VcWeightGrade = 'low' | 'normal' | 'good' | 'excellent'

export type LungCapacityErrorCode =
  | 'invalid_sex'
  | 'invalid_height_unit'
  | 'invalid_volume_unit'
  | 'invalid_weight_unit'
  | 'empty_age'
  | 'invalid_age'
  | 'age_out_of_range'
  | 'empty_height'
  | 'invalid_height'
  | 'height_out_of_range'
  | 'empty_measured_vc'
  | 'invalid_measured_vc'
  | 'measured_vc_out_of_range'
  | 'invalid_weight'
  | 'weight_out_of_range'

export const MIN_AGE = 18
export const MAX_AGE = 100
export const MIN_HEIGHT_CM = 100
export const MAX_HEIGHT_CM = 250
export const MIN_MEASURED_VC_ML = 300
export const MAX_MEASURED_VC_ML = 10000
export const MIN_WEIGHT_KG = 25
export const MAX_WEIGHT_KG = 300

export const CM_PER_INCH = 2.54
export const ML_PER_LITER = 1000
export const KG_PER_LB = 0.45359237

/**
 * Classic Baldwin rough predicted Vital Capacity (VC) coefficients:
 *   Male:   VC_pred (mL) = (27.63 - 0.112 * age) * height_cm
 *   Female: VC_pred (mL) = (21.78 - 0.101 * age) * height_cm
 * Note: Empirical rough estimate for adults only; cannot replace clinical PFT/spirometry.
 */
export const MALE_VC_INTERCEPT = 27.63
export const MALE_VC_AGE_SLOPE = 0.112
export const FEMALE_VC_INTERCEPT = 21.78
export const FEMALE_VC_AGE_SLOPE = 0.101

export const GRADE_ORDER: readonly LungCapacityGrade[] = [
  'markedly_low',
  'below_normal',
  'normal',
  'good',
  'excellent',
] as const

export interface GradeReferenceRow {
  grade: LungCapacityGrade
  rangeLabel: string
  minInclusive: number
  maxExclusive: number | null
}

export const LUNG_CAPACITY_GRADE_TABLE: readonly GradeReferenceRow[] = [
  { grade: 'markedly_low', rangeLabel: '< 60%', minInclusive: 0, maxExclusive: 60 },
  { grade: 'below_normal', rangeLabel: '60% – < 80%', minInclusive: 60, maxExclusive: 80 },
  { grade: 'normal', rangeLabel: '80% – < 100%', minInclusive: 80, maxExclusive: 100 },
  { grade: 'good', rangeLabel: '100% – < 120%', minInclusive: 100, maxExclusive: 120 },
  { grade: 'excellent', rangeLabel: '≥ 120%', minInclusive: 120, maxExclusive: null },
] as const

export interface VcWeightThreshold {
  lowMax: number
  normalMax: number
  goodMax: number
}

export const VC_WEIGHT_THRESHOLDS: Record<BiologicalSex, VcWeightThreshold> = {
  male: { lowMax: 45, normalMax: 55, goodMax: 68 },
  female: { lowMax: 35, normalMax: 45, goodMax: 58 },
} as const

export interface LungCapacityPreset {
  id: 'adult_male' | 'adult_female' | 'endurance_athlete' | 'below_predicted'
  sex: BiologicalSex
  age: string
  height: string
  heightUnit: HeightUnit
  measuredVc: string
  volumeUnit: LungVolumeUnit
  weight: string
  weightUnit: WeightUnit
}

export const LUNG_CAPACITY_PRESETS: readonly LungCapacityPreset[] = [
  {
    id: 'adult_male',
    sex: 'male',
    age: '28',
    height: '175',
    heightUnit: 'cm',
    measuredVc: '4400',
    volumeUnit: 'ml',
    weight: '70',
    weightUnit: 'kg',
  },
  {
    id: 'adult_female',
    sex: 'female',
    age: '26',
    height: '162',
    heightUnit: 'cm',
    measuredVc: '3200',
    volumeUnit: 'ml',
    weight: '54',
    weightUnit: 'kg',
  },
  {
    id: 'endurance_athlete',
    sex: 'male',
    age: '32',
    height: '178',
    heightUnit: 'cm',
    measuredVc: '5400',
    volumeUnit: 'ml',
    weight: '68',
    weightUnit: 'kg',
  },
  {
    id: 'below_predicted',
    sex: 'female',
    age: '55',
    height: '160',
    heightUnit: 'cm',
    measuredVc: '1950',
    volumeUnit: 'ml',
    weight: '62',
    weightUnit: 'kg',
  },
] as const

export interface LungCapacityInput {
  sex: BiologicalSex
  age: number
  height: number
  heightUnit?: HeightUnit
  measuredVc: number
  volumeUnit?: LungVolumeUnit
  weight?: number | null
  weightUnit?: WeightUnit
}

export interface LungCapacityRawInput {
  sex: string
  age: string
  height: string
  heightUnit?: string
  measuredVc: string
  volumeUnit?: string
  weight?: string
  weightUnit?: string
}

export interface AgePredictedPoint {
  age: number
  predictedVcMl: number
  predictedVcL: number
  percentWithMeasured: number
}

export interface LungCapacityData {
  sex: BiologicalSex
  age: number
  heightCm: number
  heightIn: number
  measuredVcMl: number
  measuredVcL: number
  rawPredictedVcMl: number
  predictedVcMl: number
  predictedVcL: number
  deltaMl: number
  percentOfPredicted: number
  grade: LungCapacityGrade
  weightKg: number | null
  weightLb: number | null
  vcWeightIndex: number | null
  vcWeightGrade: VcWeightGrade | null
  ageTrend: readonly AgePredictedPoint[]
}

export type LungCapacityResult =
  | { ok: true; data: LungCapacityData }
  | { ok: false; error: LungCapacityErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(trimmed)) {
    return Number.NaN
  }
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

export function isValidSex(value: string): value is BiologicalSex {
  return value === 'male' || value === 'female'
}

export function isValidHeightUnit(value: string): value is HeightUnit {
  return value === 'cm' || value === 'in'
}

export function isValidVolumeUnit(value: string): value is LungVolumeUnit {
  return value === 'ml' || value === 'l'
}

export function isValidWeightUnit(value: string): value is WeightUnit {
  return value === 'kg' || value === 'lb'
}

export function convertHeightToCm(value: number, unit: HeightUnit): number {
  return unit === 'cm' ? value : value * CM_PER_INCH
}

export function convertCmToHeightUnit(cm: number, unit: HeightUnit): number {
  return unit === 'cm' ? cm : cm / CM_PER_INCH
}

export function convertVolumeToMl(value: number, unit: LungVolumeUnit): number {
  return unit === 'ml' ? value : value * ML_PER_LITER
}

export function convertMlToVolumeUnit(ml: number, unit: LungVolumeUnit): number {
  return unit === 'ml' ? ml : ml / ML_PER_LITER
}

export function convertWeightToKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB
}

export function convertKgToWeightUnit(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB
}

export function calculatePredictedVcMl(
  sex: BiologicalSex,
  age: number,
  heightCm: number
): number {
  if (sex === 'male') {
    return (MALE_VC_INTERCEPT - MALE_VC_AGE_SLOPE * age) * heightCm
  }
  return (FEMALE_VC_INTERCEPT - FEMALE_VC_AGE_SLOPE * age) * heightCm
}

export function classifyPercentOfPredicted(
  percentOfPredicted: number
): LungCapacityGrade {
  if (percentOfPredicted < 60) return 'markedly_low'
  if (percentOfPredicted < 80) return 'below_normal'
  if (percentOfPredicted < 100) return 'normal'
  if (percentOfPredicted < 120) return 'good'
  return 'excellent'
}

export function classifyVcWeightIndex(
  indexMlPerKg: number,
  sex: BiologicalSex
): VcWeightGrade {
  const t = VC_WEIGHT_THRESHOLDS[sex]
  if (indexMlPerKg < t.lowMax) return 'low'
  if (indexMlPerKg < t.normalMax) return 'normal'
  if (indexMlPerKg < t.goodMax) return 'good'
  return 'excellent'
}

export function calculateLungCapacity(
  input: LungCapacityInput
): LungCapacityResult {
  if (!isValidSex(input.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }

  const heightUnit = input.heightUnit ?? 'cm'
  if (!isValidHeightUnit(heightUnit)) {
    return { ok: false, error: 'invalid_height_unit' }
  }

  const volumeUnit = input.volumeUnit ?? 'ml'
  if (!isValidVolumeUnit(volumeUnit)) {
    return { ok: false, error: 'invalid_volume_unit' }
  }

  const weightUnit = input.weightUnit ?? 'kg'
  if (!isValidWeightUnit(weightUnit)) {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  if (!Number.isFinite(input.age)) {
    return { ok: false, error: 'invalid_age' }
  }
  if (input.age < MIN_AGE || input.age > MAX_AGE) {
    return { ok: false, error: 'age_out_of_range' }
  }

  if (!Number.isFinite(input.height)) {
    return { ok: false, error: 'invalid_height' }
  }
  const heightCmRaw = convertHeightToCm(input.height, heightUnit)
  if (
    !Number.isFinite(heightCmRaw) ||
    heightCmRaw < MIN_HEIGHT_CM - 1e-6 ||
    heightCmRaw > MAX_HEIGHT_CM + 1e-6
  ) {
    return { ok: false, error: 'height_out_of_range' }
  }

  if (!Number.isFinite(input.measuredVc)) {
    return { ok: false, error: 'invalid_measured_vc' }
  }
  const measuredVcMlRaw = convertVolumeToMl(input.measuredVc, volumeUnit)
  if (
    !Number.isFinite(measuredVcMlRaw) ||
    measuredVcMlRaw < MIN_MEASURED_VC_ML - 1e-6 ||
    measuredVcMlRaw > MAX_MEASURED_VC_ML + 1e-6
  ) {
    return { ok: false, error: 'measured_vc_out_of_range' }
  }

  let weightKg: number | null = null
  let weightLb: number | null = null
  if (input.weight !== null && input.weight !== undefined) {
    if (!Number.isFinite(input.weight)) {
      return { ok: false, error: 'invalid_weight' }
    }
    const weightKgRaw = convertWeightToKg(input.weight, weightUnit)
    if (
      !Number.isFinite(weightKgRaw) ||
      weightKgRaw < MIN_WEIGHT_KG - 1e-6 ||
      weightKgRaw > MAX_WEIGHT_KG + 1e-6
    ) {
      return { ok: false, error: 'weight_out_of_range' }
    }
    weightKg = roundTo(weightKgRaw, 1)
    weightLb = roundTo(convertKgToWeightUnit(weightKgRaw, 'lb'), 1)
  }

  const rawPredictedVcMl = calculatePredictedVcMl(
    input.sex,
    input.age,
    heightCmRaw
  )
  const predictedVcMl = Math.round(rawPredictedVcMl)
  const measuredVcMl = Math.round(measuredVcMlRaw)
  const percentOfPredicted = roundTo(
    (measuredVcMlRaw / rawPredictedVcMl) * 100,
    1
  )
  const grade = classifyPercentOfPredicted(percentOfPredicted)
  const deltaMl = Math.round(measuredVcMlRaw - rawPredictedVcMl)

  let vcWeightIndex: number | null = null
  let vcWeightGrade: VcWeightGrade | null = null
  if (weightKg !== null) {
    const rawIndex = measuredVcMlRaw / convertWeightToKg(input.weight as number, weightUnit)
    vcWeightIndex = roundTo(rawIndex, 1)
    vcWeightGrade = classifyVcWeightIndex(vcWeightIndex, input.sex)
  }

  const trendAges = [20, 30, 40, 50, 60, 70, 80]
  const ageTrend: AgePredictedPoint[] = trendAges.map(agePoint => {
    const predRaw = calculatePredictedVcMl(input.sex, agePoint, heightCmRaw)
    return {
      age: agePoint,
      predictedVcMl: Math.round(predRaw),
      predictedVcL: roundTo(predRaw / ML_PER_LITER, 2),
      percentWithMeasured: roundTo((measuredVcMlRaw / predRaw) * 100, 1),
    }
  })

  return {
    ok: true,
    data: {
      sex: input.sex,
      age: roundTo(input.age, 1),
      heightCm: roundTo(heightCmRaw, 1),
      heightIn: roundTo(convertCmToHeightUnit(heightCmRaw, 'in'), 1),
      measuredVcMl,
      measuredVcL: roundTo(measuredVcMlRaw / ML_PER_LITER, 2),
      rawPredictedVcMl,
      predictedVcMl,
      predictedVcL: roundTo(rawPredictedVcMl / ML_PER_LITER, 2),
      deltaMl,
      percentOfPredicted,
      grade,
      weightKg,
      weightLb,
      vcWeightIndex,
      vcWeightGrade,
      ageTrend,
    },
  }
}

export function parseAndCalculateLungCapacity(
  raw: LungCapacityRawInput
): LungCapacityResult {
  if (!isValidSex(raw.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }

  const heightUnit = raw.heightUnit ?? 'cm'
  if (!isValidHeightUnit(heightUnit)) {
    return { ok: false, error: 'invalid_height_unit' }
  }

  const volumeUnit = raw.volumeUnit ?? 'ml'
  if (!isValidVolumeUnit(volumeUnit)) {
    return { ok: false, error: 'invalid_volume_unit' }
  }

  const weightUnit = raw.weightUnit ?? 'kg'
  if (!isValidWeightUnit(weightUnit)) {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  const ageTrimmed = raw.age.trim()
  if (!ageTrimmed) {
    return { ok: false, error: 'empty_age' }
  }
  const ageNum = parseStrictNumber(ageTrimmed)
  if (ageNum === null || !Number.isFinite(ageNum)) {
    return { ok: false, error: 'invalid_age' }
  }

  const heightTrimmed = raw.height.trim()
  if (!heightTrimmed) {
    return { ok: false, error: 'empty_height' }
  }
  const heightNum = parseStrictNumber(heightTrimmed)
  if (heightNum === null || !Number.isFinite(heightNum)) {
    return { ok: false, error: 'invalid_height' }
  }

  const vcTrimmed = raw.measuredVc.trim()
  if (!vcTrimmed) {
    return { ok: false, error: 'empty_measured_vc' }
  }
  const vcNum = parseStrictNumber(vcTrimmed)
  if (vcNum === null || !Number.isFinite(vcNum)) {
    return { ok: false, error: 'invalid_measured_vc' }
  }

  let weightNum: number | null = null
  const weightTrimmed = (raw.weight ?? '').trim()
  if (weightTrimmed) {
    const parsedWeight = parseStrictNumber(weightTrimmed)
    if (parsedWeight === null || !Number.isFinite(parsedWeight)) {
      return { ok: false, error: 'invalid_weight' }
    }
    weightNum = parsedWeight
  }

  return calculateLungCapacity({
    sex: raw.sex,
    age: ageNum,
    height: heightNum,
    heightUnit,
    measuredVc: vcNum,
    volumeUnit,
    weight: weightNum,
    weightUnit,
  })
}
