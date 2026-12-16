export type BloodCadmiumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type BloodCadmiumBand =
  | 'non_smoker_typical'
  | 'mild_elevated'
  | 'occupational_watch'
  | 'high_alert'

export type BloodCadmiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Whole blood cadmium (Cd) clinical conversion basis:
 * - Cadmium standard atomic weight (Cd): 112.41 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 112.41 nmol/L ≈ 8.8960 nmol/L (commonly ≈ 8.90 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 112.41 nmol/L ≈ 88.9601 nmol/L (commonly ≈ 88.96 nmol/L)
 * - 1 nmol/L = 112.41 / 1000 µg/L = 0.11241 µg/L = 0.011241 µg/dL
 */
export const CD_ATOMIC_WEIGHT = 112.41
export const BLOOD_CADMIUM_UG_DL_PER_UG_L = 0.1
export const BLOOD_CADMIUM_UG_L_PER_UG_DL = 10
export const BLOOD_CADMIUM_NMOL_PER_UG_L = 1000 / CD_ATOMIC_WEIGHT
export const BLOOD_CADMIUM_UG_L_PER_NMOL = CD_ATOMIC_WEIGHT / 1000
export const BLOOD_CADMIUM_NMOL_PER_UG_DL =
  (BLOOD_CADMIUM_UG_L_PER_UG_DL * 1000) / CD_ATOMIC_WEIGHT
export const BLOOD_CADMIUM_UG_DL_PER_NMOL =
  CD_ATOMIC_WEIGHT / (BLOOD_CADMIUM_UG_L_PER_UG_DL * 1000)

export const MIN_BLOOD_CADMIUM_UG_L = 0.05
export const MAX_BLOOD_CADMIUM_UG_L = 200
export const MIN_BLOOD_CADMIUM_UG_DL = 0.005
export const MAX_BLOOD_CADMIUM_UG_DL = 20
export const MIN_BLOOD_CADMIUM_NMOL_L = 0.45
export const MAX_BLOOD_CADMIUM_NMOL_L = 1779.2

/**
 * Common clinical & occupational reference thresholds in µg/L (whole blood Cd):
 * - < 1.0 µg/L (< 0.100 µg/dL, < 8.90 nmol/L): Typical non-smoking general population range
 * - 1.0 – 4.99 µg/L (0.100 – 0.499 µg/dL, 8.90 – 44.39 nmol/L): Mildly elevated / commonly seen in smokers
 * - 5.0 – 9.99 µg/L (0.500 – 0.999 µg/dL, 44.48 – 88.87 nmol/L): Markedly elevated / near occupational monitoring limits
 * - >= 10.0 µg/L (>= 1.000 µg/dL, >= 88.96 nmol/L): High elevation (requires source control & medical evaluation; never self-chelate)
 */
export const BLOOD_CADMIUM_NON_SMOKER_MAX_UG_L = 1.0
export const BLOOD_CADMIUM_OCCUPATIONAL_MIN_UG_L = 5.0
export const BLOOD_CADMIUM_HIGH_MIN_UG_L = 10.0

export interface BloodCadmiumReferenceRow {
  id: BloodCadmiumBand
  band: BloodCadmiumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const BLOOD_CADMIUM_REFERENCE_RANGES: readonly BloodCadmiumReferenceRow[] =
  [
    {
      id: 'non_smoker_typical',
      band: 'non_smoker_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 8.90 nmol/L',
    },
    {
      id: 'mild_elevated',
      band: 'mild_elevated',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '8.90 – 44.39 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '5.00 – 9.99 µg/L',
      ugDlRange: '0.500 – 0.999 µg/dL',
      nmolLRange: '44.48 – 88.87 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 10.00 µg/L',
      ugDlRange: '≥ 1.000 µg/dL',
      nmolLRange: '≥ 88.96 nmol/L',
    },
  ] as const

export interface BloodCadmiumConversionInput {
  value: number
  unit: BloodCadmiumUnit
}

export interface BloodCadmiumConversionRawInput {
  value: string
  unit: string
}

export interface BloodCadmiumConversionData {
  unit: BloodCadmiumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: BloodCadmiumBand
  isAboveNonSmokerRef: boolean
  isHighAlert: boolean
}

export type BloodCadmiumConversionResult =
  | { ok: true; data: BloodCadmiumConversionData }
  | { ok: false; error: BloodCadmiumErrorCode }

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

export function isValidBloodCadmiumUnit(
  value: string
): value is BloodCadmiumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertBloodCadmium(
  value: number,
  from: BloodCadmiumUnit,
  to: BloodCadmiumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * BLOOD_CADMIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * BLOOD_CADMIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * BLOOD_CADMIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * BLOOD_CADMIUM_NMOL_PER_UG_L
  }
}

export function classifyBloodCadmium(ugL: number): BloodCadmiumBand {
  if (ugL < BLOOD_CADMIUM_NON_SMOKER_MAX_UG_L - 1e-9) {
    return 'non_smoker_typical'
  }
  if (ugL < BLOOD_CADMIUM_OCCUPATIONAL_MIN_UG_L - 1e-9) {
    return 'mild_elevated'
  }
  if (ugL < BLOOD_CADMIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateBloodCadmiumConversion(
  input: BloodCadmiumConversionInput
): BloodCadmiumConversionResult {
  if (!isValidBloodCadmiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertBloodCadmium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_BLOOD_CADMIUM_UG_L - 1e-9 ||
    rawUgL > MAX_BLOOD_CADMIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertBloodCadmium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertBloodCadmium(input.value, input.unit, 'nmol_l')
  const band = classifyBloodCadmium(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawUgDl,
      rawNmolL,
      ugL: roundTo(rawUgL, 2),
      ugDl: roundTo(rawUgDl, 3),
      nmolL: roundTo(rawNmolL, 2),
      band,
      isAboveNonSmokerRef: band !== 'non_smoker_typical',
      isHighAlert: band === 'occupational_watch' || band === 'high_alert',
    },
  }
}

export function parseAndCalculateBloodCadmium(
  raw: BloodCadmiumConversionRawInput
): BloodCadmiumConversionResult {
  if (!isValidBloodCadmiumUnit(raw.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  const trimmed = raw.value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_value' }
  }
  const num = parseStrictNumber(trimmed)
  if (num === null || !Number.isFinite(num)) {
    return { ok: false, error: 'invalid_value' }
  }

  return calculateBloodCadmiumConversion({
    value: num,
    unit: raw.unit,
  })
}
