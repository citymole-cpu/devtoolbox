export type UrineTinUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineTinBand =
  | 'general_typical'
  | 'mild_watch'
  | 'exposure_watch'
  | 'high_alert'

export type UrineTinErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary tin (Sn) clinical conversion basis:
 * - Tin standard atomic weight (Sn): ≈ 118.71 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 118.71 nmol/L ≈ 8.4239 nmol/L (commonly ≈ 8.42 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 118.71 nmol/L ≈ 84.2389 nmol/L (commonly ≈ 84.24 nmol/L)
 * - 1 nmol/L = 118.71 / 1000 µg/L = 0.11871 µg/L = 0.011871 µg/dL
 */
export const SN_ATOMIC_WEIGHT = 118.71
export const URINE_TIN_UG_DL_PER_UG_L = 0.1
export const URINE_TIN_UG_L_PER_UG_DL = 10
export const URINE_TIN_NMOL_PER_UG_L = 1000 / SN_ATOMIC_WEIGHT
export const URINE_TIN_UG_L_PER_NMOL = SN_ATOMIC_WEIGHT / 1000
export const URINE_TIN_NMOL_PER_UG_DL =
  (URINE_TIN_UG_L_PER_UG_DL * 1000) / SN_ATOMIC_WEIGHT
export const URINE_TIN_UG_DL_PER_NMOL =
  SN_ATOMIC_WEIGHT / (URINE_TIN_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_TIN_UG_L = 0.01
export const MAX_URINE_TIN_UG_L = 5000
export const MIN_URINE_TIN_UG_DL = 0.001
export const MAX_URINE_TIN_UG_DL = 500
export const MIN_URINE_TIN_NMOL_L = 0.09
export const MAX_URINE_TIN_NMOL_L = 42119.45

/**
 * Common clinical & toxicology reference tiers in µg/L for total urinary tin (Sn):
 * - < 5.00 µg/L (< 0.500 µg/dL, < 42.12 nmol/L): Typical unexposed general population background (most unexposed adults < 4–5 µg/L)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 42.12 – 168.39 nmol/L): Mildly elevated / dietary or watch tier (frequent canned food intake or mild environmental/occupational contact; confirm with urine creatinine correction)
 * - 20.00 – 99.99 µg/L (2.000 – 9.999 µg/dL, 168.48 – 842.30 nmol/L): Occupational or dietary exposure watch tier (soldering, tin plating, alloys, or high canned food intake; investigate exposure sources and seek medical evaluation with urine creatinine correction & exposure history)
 * - >= 100.00 µg/L (>= 10.000 µg/dL, >= 842.39 nmol/L): Markedly elevated / high alert tier (significant tin exposure; note organotin compounds are significantly more toxic than inorganic tin and total urinary tin does not distinguish chemical species; seek prompt medical evaluation with exposure history & urine creatinine correction and never self-detox)
 * Note: Reference intervals vary by laboratory and population. Total urinary tin does not distinguish inorganic tin from organotin compounds. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_TIN_GENERAL_MAX_UG_L = 5.0
export const URINE_TIN_EXPOSURE_WATCH_MIN_UG_L = 20.0
export const URINE_TIN_HIGH_MIN_UG_L = 100.0

export interface UrineTinReferenceRow {
  id: UrineTinBand
  band: UrineTinBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_TIN_REFERENCE_RANGES: readonly UrineTinReferenceRow[] = [
  {
    id: 'general_typical',
    band: 'general_typical',
    ugLRange: '< 5.00 µg/L',
    ugDlRange: '< 0.500 µg/dL',
    nmolLRange: '< 42.12 nmol/L',
  },
  {
    id: 'mild_watch',
    band: 'mild_watch',
    ugLRange: '5.00 – 19.99 µg/L',
    ugDlRange: '0.500 – 1.999 µg/dL',
    nmolLRange: '42.12 – 168.39 nmol/L',
  },
  {
    id: 'exposure_watch',
    band: 'exposure_watch',
    ugLRange: '20.00 – 99.99 µg/L',
    ugDlRange: '2.000 – 9.999 µg/dL',
    nmolLRange: '168.48 – 842.30 nmol/L',
  },
  {
    id: 'high_alert',
    band: 'high_alert',
    ugLRange: '≥ 100.00 µg/L',
    ugDlRange: '≥ 10.000 µg/dL',
    nmolLRange: '≥ 842.39 nmol/L',
  },
] as const

export interface UrineTinConversionInput {
  value: number
  unit: UrineTinUnit
}

export interface UrineTinConversionRawInput {
  value: string
  unit: string
}

export interface UrineTinConversionData {
  unit: UrineTinUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineTinBand
  isAboveGeneralRef: boolean
  isExposureWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineTinConversionResult =
  | { ok: true; data: UrineTinConversionData }
  | { ok: false; error: UrineTinErrorCode }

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

export function isValidUrineTinUnit(value: string): value is UrineTinUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineTin(
  value: number,
  from: UrineTinUnit,
  to: UrineTinUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_TIN_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_TIN_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_TIN_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_TIN_NMOL_PER_UG_L
  }
}

export function classifyUrineTin(ugL: number): UrineTinBand {
  if (ugL < URINE_TIN_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_TIN_EXPOSURE_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_TIN_HIGH_MIN_UG_L - 1e-9) {
    return 'exposure_watch'
  }
  return 'high_alert'
}

export function calculateUrineTinConversion(
  input: UrineTinConversionInput
): UrineTinConversionResult {
  if (!isValidUrineTinUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineTin(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_TIN_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_TIN_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineTin(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineTin(input.value, input.unit, 'nmol_l')
  const band = classifyUrineTin(rawUgL)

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
      isAboveGeneralRef: band !== 'general_typical',
      isExposureWatchOrAbove:
        band === 'exposure_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateUrineTin(
  raw: UrineTinConversionRawInput
): UrineTinConversionResult {
  if (!isValidUrineTinUnit(raw.unit)) {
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

  return calculateUrineTinConversion({
    value: num,
    unit: raw.unit,
  })
}
