export type UrineCadmiumUnit = 'ug_l' | 'ug_g_cr' | 'nmol_l'

export type UrineCreatinineUnit = 'g_l' | 'mg_dl' | 'mmol_l'

export type UrineCadmiumBand =
  | 'non_smoker_typical'
  | 'smoker_mild_elevated'
  | 'renal_watch'
  | 'occupational_high_alert'

export type UrineCadmiumErrorCode =
  | 'invalid_unit'
  | 'invalid_creatinine_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'
  | 'empty_creatinine'
  | 'invalid_creatinine'
  | 'non_positive_creatinine'
  | 'creatinine_out_of_range'

/**
 * Urinary cadmium (Cd) clinical conversion basis:
 * - Cadmium standard atomic weight (Cd): 112.41 g/mol
 * - 1 µg/L = 1000 / 112.41 nmol/L ≈ 8.8960 nmol/L (commonly ≈ 8.90 nmol/L)
 * - 1 nmol/L = 112.41 / 1000 µg/L = 0.11241 µg/L
 *
 * Creatinine-corrected urinary cadmium (µg/g creatinine, µg/g Cr):
 * - µg/g Cr = (µg/L) / (urinary creatinine in g/L)
 * - µg/L = (µg/g Cr) × (urinary creatinine in g/L)
 * - Reference hydration basis when creatinine is not separately measured: 1.00 g/L (100 mg/dL)
 * - Creatinine unit conversions (creatinine molar mass ≈ 113.12 g/mol; 1 mg/dL = 88.4 µmol/L):
 *   - 1 g/L = 100 mg/dL = 8.84 mmol/L
 *   - 1 mg/dL = 0.01 g/L = 0.0884 mmol/L
 *   - 1 mmol/L = 1 / 8.84 g/L ≈ 0.11312 g/L = 11.312 mg/dL
 */
export const CD_ATOMIC_WEIGHT = 112.41
export const URINE_CADMIUM_NMOL_PER_UG_L = 1000 / CD_ATOMIC_WEIGHT
export const URINE_CADMIUM_UG_L_PER_NMOL = CD_ATOMIC_WEIGHT / 1000

export const DEFAULT_URINE_CREATININE_G_L = 1.0
export const CREATININE_MG_DL_PER_G_L = 100
export const CREATININE_MMOL_PER_G_L = 8.84

export const MIN_URINE_CADMIUM_UG_L = 0.05
export const MAX_URINE_CADMIUM_UG_L = 200
export const MIN_URINE_CADMIUM_UG_G_CR = 0.05
export const MAX_URINE_CADMIUM_UG_G_CR = 200
export const MIN_URINE_CADMIUM_NMOL_L = 0.45
export const MAX_URINE_CADMIUM_NMOL_L = 1779.2

export const MIN_URINE_CREATININE_G_L = 0.1
export const MAX_URINE_CREATININE_G_L = 5.0
export const MIN_URINE_CREATININE_MG_DL = 10
export const MAX_URINE_CREATININE_MG_DL = 500
export const MIN_URINE_CREATININE_MMOL_L = 0.89
export const MAX_URINE_CREATININE_MMOL_L = 44.2

export const WHO_CREATININE_DILUTE_G_L = 0.3
export const WHO_CREATININE_CONCENTRATED_G_L = 3.0

/**
 * Common clinical & occupational reference tiers for urinary cadmium
 * (classified primarily on creatinine-corrected µg/g Cr, which equals µg/L at 1.00 g/L Cr):
 * - < 1.00 µg/g Cr (< 1.00 µg/L @ 1 g/L Cr, < 8.90 nmol/L): Typical non-smoking general population range
 * - 1.00 – 1.99 µg/g Cr (1.00 – 1.99 µg/L @ 1 g/L Cr, 8.90 – 17.70 nmol/L): Mildly elevated / commonly seen in smokers or dietary exposure
 * - 2.00 – 4.99 µg/g Cr (2.00 – 4.99 µg/L @ 1 g/L Cr, 17.79 – 44.39 nmol/L): Renal tubular burden watch tier (below typical 5 µg/g Cr occupational limit; evaluate exposure & renal markers)
 * - >= 5.00 µg/g Cr (>= 5.00 µg/L @ 1 g/L Cr, >= 44.48 nmol/L): Reaches/exceeds common occupational biological exposure limit (e.g., 5 µg/g Cr); check smoking/occupation/food sources, assess kidney/bone & seek medical care; never self-chelate
 */
export const URINE_CADMIUM_NON_SMOKER_MAX_UG_G_CR = 1.0
export const URINE_CADMIUM_RENAL_WATCH_MIN_UG_G_CR = 2.0
export const URINE_CADMIUM_OCCUPATIONAL_BEI_UG_G_CR = 5.0

export interface UrineCadmiumReferenceRow {
  id: UrineCadmiumBand
  band: UrineCadmiumBand
  ugGCrRange: string
  ugLAt1gCrRange: string
  nmolLAt1gCrRange: string
}

export const URINE_CADMIUM_REFERENCE_RANGES: readonly UrineCadmiumReferenceRow[] =
  [
    {
      id: 'non_smoker_typical',
      band: 'non_smoker_typical',
      ugGCrRange: '< 1.00 µg/g Cr',
      ugLAt1gCrRange: '< 1.00 µg/L',
      nmolLAt1gCrRange: '< 8.90 nmol/L',
    },
    {
      id: 'smoker_mild_elevated',
      band: 'smoker_mild_elevated',
      ugGCrRange: '1.00 – 1.99 µg/g Cr',
      ugLAt1gCrRange: '1.00 – 1.99 µg/L',
      nmolLAt1gCrRange: '8.90 – 17.70 nmol/L',
    },
    {
      id: 'renal_watch',
      band: 'renal_watch',
      ugGCrRange: '2.00 – 4.99 µg/g Cr',
      ugLAt1gCrRange: '2.00 – 4.99 µg/L',
      nmolLAt1gCrRange: '17.79 – 44.39 nmol/L',
    },
    {
      id: 'occupational_high_alert',
      band: 'occupational_high_alert',
      ugGCrRange: '≥ 5.00 µg/g Cr',
      ugLAt1gCrRange: '≥ 5.00 µg/L',
      nmolLAt1gCrRange: '≥ 44.48 nmol/L',
    },
  ] as const

export interface UrineCadmiumConversionInput {
  value: number
  unit: UrineCadmiumUnit
  creatinineGL?: number
}

export interface UrineCadmiumConversionRawInput {
  value: string
  unit: string
  creatinineValue?: string
  creatinineUnit?: string
}

export interface UrineCadmiumConversionData {
  unit: UrineCadmiumUnit
  creatinineGL: number
  isDefaultCreatinine: boolean
  isCreatinineDilute: boolean
  isCreatinineConcentrated: boolean
  rawUgL: number
  rawUgGCr: number
  rawNmolL: number
  ugL: number
  ugGCr: number
  nmolL: number
  band: UrineCadmiumBand
  isAboveNonSmokerRef: boolean
  isRenalWatchOrAbove: boolean
  isOccupationalHighAlert: boolean
}

export type UrineCadmiumConversionResult =
  | { ok: true; data: UrineCadmiumConversionData }
  | { ok: false; error: UrineCadmiumErrorCode }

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

export function isValidUrineCadmiumUnit(
  value: string
): value is UrineCadmiumUnit {
  return value === 'ug_l' || value === 'ug_g_cr' || value === 'nmol_l'
}

export function isValidUrineCreatinineUnit(
  value: string
): value is UrineCreatinineUnit {
  return value === 'g_l' || value === 'mg_dl' || value === 'mmol_l'
}

export function convertUrineCreatinine(
  value: number,
  from: UrineCreatinineUnit,
  to: UrineCreatinineUnit
): number {
  if (from === to) return value

  let gL: number
  switch (from) {
    case 'g_l':
      gL = value
      break
    case 'mg_dl':
      gL = value / CREATININE_MG_DL_PER_G_L
      break
    case 'mmol_l':
      gL = value / CREATININE_MMOL_PER_G_L
      break
  }

  switch (to) {
    case 'g_l':
      return gL
    case 'mg_dl':
      return gL * CREATININE_MG_DL_PER_G_L
    case 'mmol_l':
      return gL * CREATININE_MMOL_PER_G_L
  }
}

export function convertUrineCadmium(
  value: number,
  from: UrineCadmiumUnit,
  to: UrineCadmiumUnit,
  creatinineGL: number = DEFAULT_URINE_CREATININE_G_L
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_g_cr':
      ugL = value * creatinineGL
      break
    case 'nmol_l':
      ugL = value * URINE_CADMIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_g_cr':
      return ugL / creatinineGL
    case 'nmol_l':
      return ugL * URINE_CADMIUM_NMOL_PER_UG_L
  }
}

export function classifyUrineCadmium(ugGCr: number): UrineCadmiumBand {
  if (ugGCr < URINE_CADMIUM_NON_SMOKER_MAX_UG_G_CR - 1e-9) {
    return 'non_smoker_typical'
  }
  if (ugGCr < URINE_CADMIUM_RENAL_WATCH_MIN_UG_G_CR - 1e-9) {
    return 'smoker_mild_elevated'
  }
  if (ugGCr < URINE_CADMIUM_OCCUPATIONAL_BEI_UG_G_CR - 1e-9) {
    return 'renal_watch'
  }
  return 'occupational_high_alert'
}

export function calculateUrineCadmiumConversion(
  input: UrineCadmiumConversionInput
): UrineCadmiumConversionResult {
  if (!isValidUrineCadmiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const creatinineGL = input.creatinineGL ?? DEFAULT_URINE_CREATININE_G_L
  if (!Number.isFinite(creatinineGL)) {
    return { ok: false, error: 'invalid_creatinine' }
  }
  if (creatinineGL <= 0) {
    return { ok: false, error: 'non_positive_creatinine' }
  }
  if (
    creatinineGL < MIN_URINE_CREATININE_G_L - 1e-9 ||
    creatinineGL > MAX_URINE_CREATININE_G_L + 1e-9
  ) {
    return { ok: false, error: 'creatinine_out_of_range' }
  }

  const rawUgL = convertUrineCadmium(
    input.value,
    input.unit,
    'ug_l',
    creatinineGL
  )

  if (
    rawUgL < MIN_URINE_CADMIUM_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_CADMIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgGCr = convertUrineCadmium(
    input.value,
    input.unit,
    'ug_g_cr',
    creatinineGL
  )
  const rawNmolL = convertUrineCadmium(
    input.value,
    input.unit,
    'nmol_l',
    creatinineGL
  )
  const band = classifyUrineCadmium(rawUgGCr)

  return {
    ok: true,
    data: {
      unit: input.unit,
      creatinineGL,
      isDefaultCreatinine: Math.abs(creatinineGL - DEFAULT_URINE_CREATININE_G_L) < 1e-9,
      isCreatinineDilute: creatinineGL < WHO_CREATININE_DILUTE_G_L - 1e-9,
      isCreatinineConcentrated:
        creatinineGL > WHO_CREATININE_CONCENTRATED_G_L + 1e-9,
      rawUgL,
      rawUgGCr,
      rawNmolL,
      ugL: roundTo(rawUgL, 2),
      ugGCr: roundTo(rawUgGCr, 2),
      nmolL: roundTo(rawNmolL, 2),
      band,
      isAboveNonSmokerRef: band !== 'non_smoker_typical',
      isRenalWatchOrAbove:
        band === 'renal_watch' || band === 'occupational_high_alert',
      isOccupationalHighAlert: band === 'occupational_high_alert',
    },
  }
}

export function parseAndCalculateUrineCadmium(
  raw: UrineCadmiumConversionRawInput
): UrineCadmiumConversionResult {
  if (!isValidUrineCadmiumUnit(raw.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }

  const crUnitRaw = raw.creatinineUnit ?? 'g_l'
  if (!isValidUrineCreatinineUnit(crUnitRaw)) {
    return { ok: false, error: 'invalid_creatinine_unit' }
  }

  const trimmed = raw.value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_value' }
  }
  const num = parseStrictNumber(trimmed)
  if (num === null || !Number.isFinite(num)) {
    return { ok: false, error: 'invalid_value' }
  }

  let creatinineGL = DEFAULT_URINE_CREATININE_G_L
  if (raw.creatinineValue !== undefined) {
    const crTrimmed = raw.creatinineValue.trim()
    if (!crTrimmed) {
      return { ok: false, error: 'empty_creatinine' }
    }
    const crNum = parseStrictNumber(crTrimmed)
    if (crNum === null || !Number.isFinite(crNum)) {
      return { ok: false, error: 'invalid_creatinine' }
    }
    if (crNum <= 0) {
      return { ok: false, error: 'non_positive_creatinine' }
    }
    creatinineGL = convertUrineCreatinine(crNum, crUnitRaw, 'g_l')
  }

  return calculateUrineCadmiumConversion({
    value: num,
    unit: raw.unit,
    creatinineGL,
  })
}
