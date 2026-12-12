export type BsaUnitSystem = 'metric' | 'imperial'

export type BsaFormulaId = 'mosteller' | 'dubois' | 'haycock'

export type BsaErrorCode =
  | 'invalid_unit'
  | 'invalid_height'
  | 'invalid_weight'

export const CM_PER_INCH = 2.54
export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

/** Common adult average body surface area reference (~1.7 m²). */
export const ADULT_AVERAGE_BSA_M2 = 1.7
export const ADULT_MALE_REFERENCE_BSA_M2 = 1.9
export const ADULT_FEMALE_REFERENCE_BSA_M2 = 1.6

export const MIN_HEIGHT_CM = 30
export const MAX_HEIGHT_CM = 250
export const MIN_WEIGHT_KG = 1
export const MAX_WEIGHT_KG = 300

export const MIN_HEIGHT_IN = 12
export const MAX_HEIGHT_IN = 99
export const MIN_WEIGHT_LB = 2
export const MAX_WEIGHT_LB = 662

export interface BsaFormulaMeta {
  id: BsaFormulaId
  year: number
}

export const BSA_FORMULAS: readonly BsaFormulaMeta[] = [
  { id: 'mosteller', year: 1987 },
  { id: 'dubois', year: 1916 },
  { id: 'haycock', year: 1978 },
] as const

export interface BsaInput {
  unit: BsaUnitSystem
  height: number
  weight: number
}

export interface BsaRawInput {
  unit: string
  height: string
  weight: string
}

export interface BsaFormulaResult {
  id: BsaFormulaId
  year: number
  rawBsa: number
  /** BSA rounded to 2 decimal places (m²). */
  bsa: number
  /** BSA rounded to 3 decimal places (m²) for formula comparison. */
  bsa3: number
  /** Difference vs 3-formula mean (m²). */
  diffFromMean: number
  /** Difference vs 1.7 m² adult average (m²). */
  diffFromAdultAvg: number
  /** Relative percentage difference vs 1.7 m² adult average (%). */
  percentVsAdultAvg: number
}

export type BsaAdultComparisonLevel = 'below' | 'near' | 'above'

export interface BsaAdultComparison {
  referenceBsa: number
  /** 3-formula mean BSA (m²) used for overall adult reference comparison. */
  meanBsa: number
  diffM2: number
  percentDiff: number
  ratioPercent: number
  level: BsaAdultComparisonLevel
}

export interface BsaData {
  unit: BsaUnitSystem
  inputHeight: number
  inputWeight: number
  heightCm: number
  heightIn: number
  weightKg: number
  weightLb: number
  bmi: number
  mosteller: BsaFormulaResult
  dubois: BsaFormulaResult
  haycock: BsaFormulaResult
  formulas: BsaFormulaResult[]
  rawMeanBsa: number
  meanBsa: number
  meanBsa3: number
  minBsa: number
  maxBsa: number
  spreadBsa: number
  adultComparison: BsaAdultComparison
}

export type BsaCalculationResult =
  | { ok: true; data: BsaData }
  | { ok: false; error: BsaErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Convert height between metric (cm) and imperial (in), rounded to 1 decimal place for UI display.
 */
export function convertHeightValue(
  value: number,
  from: BsaUnitSystem,
  to: BsaUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value / CM_PER_INCH, 1)
    : roundTo(value * CM_PER_INCH, 1)
}

/**
 * Convert weight between metric (kg) and imperial (lb), rounded to 1 decimal place for UI display.
 */
export function convertWeightValue(
  value: number,
  from: BsaUnitSystem,
  to: BsaUnitSystem
): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'metric'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

/**
 * Mosteller (1987): BSA (m²) = sqrt((height_cm * weight_kg) / 3600)
 */
export function computeMostellerBsa(heightCm: number, weightKg: number): number {
  return Math.sqrt((heightCm * weightKg) / 3600)
}

/**
 * Du Bois & Du Bois (1916): BSA (m²) = 0.007184 * weight_kg^0.425 * height_cm^0.725
 */
export function computeDuBoisBsa(heightCm: number, weightKg: number): number {
  return 0.007184 * Math.pow(weightKg, 0.425) * Math.pow(heightCm, 0.725)
}

/**
 * Haycock (1978): BSA (m²) = 0.024265 * weight_kg^0.5378 * height_cm^0.3964
 */
export function computeHaycockBsa(heightCm: number, weightKg: number): number {
  return 0.024265 * Math.pow(weightKg, 0.5378) * Math.pow(heightCm, 0.3964)
}

function buildFormulaResult(
  id: BsaFormulaId,
  year: number,
  rawBsa: number,
  rawMeanBsa: number
): BsaFormulaResult {
  const bsa = roundTo(rawBsa, 2)
  const bsa3 = roundTo(rawBsa, 3)
  return {
    id,
    year,
    rawBsa,
    bsa,
    bsa3,
    diffFromMean: roundTo(rawBsa - rawMeanBsa, 3),
    diffFromAdultAvg: roundTo(rawBsa - ADULT_AVERAGE_BSA_M2, 2),
    percentVsAdultAvg: roundTo(((rawBsa - ADULT_AVERAGE_BSA_M2) / ADULT_AVERAGE_BSA_M2) * 100, 1),
  }
}

/**
 * Pure client-side Body Surface Area (BSA) calculation using Mosteller, Du Bois, and Haycock formulas.
 * Supports metric (cm/kg) and imperial (in/lb) units and returns explicit error codes on invalid inputs.
 */
export function calculateBsa(input: BsaInput): BsaCalculationResult {
  if (input.unit !== 'metric' && input.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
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

  const heightCmExact =
    input.unit === 'metric' ? input.height : input.height * CM_PER_INCH
  const heightInExact =
    input.unit === 'imperial' ? input.height : input.height / CM_PER_INCH
  const weightKgExact =
    input.unit === 'metric' ? input.weight : input.weight * KG_PER_LB
  const weightLbExact =
    input.unit === 'imperial' ? input.weight : input.weight * LB_PER_KG

  const rawMosteller = computeMostellerBsa(heightCmExact, weightKgExact)
  const rawDuBois = computeDuBoisBsa(heightCmExact, weightKgExact)
  const rawHaycock = computeHaycockBsa(heightCmExact, weightKgExact)
  const rawMeanBsa = (rawMosteller + rawDuBois + rawHaycock) / 3

  const mosteller = buildFormulaResult('mosteller', 1987, rawMosteller, rawMeanBsa)
  const dubois = buildFormulaResult('dubois', 1916, rawDuBois, rawMeanBsa)
  const haycock = buildFormulaResult('haycock', 1978, rawHaycock, rawMeanBsa)
  const formulas = [mosteller, dubois, haycock]

  const minRaw = Math.min(rawMosteller, rawDuBois, rawHaycock)
  const maxRaw = Math.max(rawMosteller, rawDuBois, rawHaycock)

  const meanBsa = roundTo(rawMeanBsa, 2)
  const meanBsa3 = roundTo(rawMeanBsa, 3)
  const diffM2 = roundTo(rawMeanBsa - ADULT_AVERAGE_BSA_M2, 2)
  const percentDiff = roundTo(
    ((rawMeanBsa - ADULT_AVERAGE_BSA_M2) / ADULT_AVERAGE_BSA_M2) * 100,
    1
  )
  const ratioPercent = roundTo((rawMeanBsa / ADULT_AVERAGE_BSA_M2) * 100, 1)

  let level: BsaAdultComparisonLevel = 'near'
  if (Math.abs(percentDiff) <= 5) {
    level = 'near'
  } else if (rawMeanBsa < ADULT_AVERAGE_BSA_M2) {
    level = 'below'
  } else {
    level = 'above'
  }

  const heightMeters = heightCmExact / 100
  const bmi = roundTo(weightKgExact / (heightMeters * heightMeters), 1)

  return {
    ok: true,
    data: {
      unit: input.unit,
      inputHeight: roundTo(input.height, 1),
      inputWeight: roundTo(input.weight, 1),
      heightCm: roundTo(heightCmExact, 1),
      heightIn: roundTo(heightInExact, 1),
      weightKg: roundTo(weightKgExact, 1),
      weightLb: roundTo(weightLbExact, 1),
      bmi,
      mosteller,
      dubois,
      haycock,
      formulas,
      rawMeanBsa,
      meanBsa,
      meanBsa3,
      minBsa: roundTo(minRaw, 3),
      maxBsa: roundTo(maxRaw, 3),
      spreadBsa: roundTo(maxRaw - minRaw, 3),
      adultComparison: {
        referenceBsa: ADULT_AVERAGE_BSA_M2,
        meanBsa,
        diffM2,
        percentDiff,
        ratioPercent,
        level,
      },
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return Number.NaN
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

/**
 * Parse raw string inputs from UI controls and compute BSA across all 3 formulas.
 */
export function parseAndCalculateBsa(raw: BsaRawInput): BsaCalculationResult {
  if (raw.unit !== 'metric' && raw.unit !== 'imperial') {
    return { ok: false, error: 'invalid_unit' }
  }
  const height = parseStrictNumber(raw.height)
  if (!Number.isFinite(height)) {
    return { ok: false, error: 'invalid_height' }
  }
  const weight = parseStrictNumber(raw.weight)
  if (!Number.isFinite(weight)) {
    return { ok: false, error: 'invalid_weight' }
  }

  return calculateBsa({
    unit: raw.unit,
    height,
    weight,
  })
}
