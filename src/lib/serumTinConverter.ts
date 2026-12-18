export type SerumTinUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumTinBand =
  | 'general_typical'
  | 'mild_watch'
  | 'exposure_watch'
  | 'high_alert'

export type SerumTinErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum tin (Sn) clinical conversion basis:
 * - Tin standard atomic weight (Sn): ≈ 118.71 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 118.71 nmol/L ≈ 8.4239 nmol/L (commonly ≈ 8.42 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 118.71 nmol/L ≈ 84.2389 nmol/L (commonly ≈ 84.24 nmol/L)
 * - 1 nmol/L = 118.71 / 1000 µg/L = 0.11871 µg/L = 0.011871 µg/dL
 */
export const SN_ATOMIC_WEIGHT = 118.71
export const SERUM_TIN_UG_DL_PER_UG_L = 0.1
export const SERUM_TIN_UG_L_PER_UG_DL = 10
export const SERUM_TIN_NMOL_PER_UG_L = 1000 / SN_ATOMIC_WEIGHT
export const SERUM_TIN_UG_L_PER_NMOL = SN_ATOMIC_WEIGHT / 1000
export const SERUM_TIN_NMOL_PER_UG_DL =
  (SERUM_TIN_UG_L_PER_UG_DL * 1000) / SN_ATOMIC_WEIGHT
export const SERUM_TIN_UG_DL_PER_NMOL =
  SN_ATOMIC_WEIGHT / (SERUM_TIN_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_TIN_UG_L = 0.01
export const MAX_SERUM_TIN_UG_L = 5000
export const MIN_SERUM_TIN_UG_DL = 0.001
export const MAX_SERUM_TIN_UG_DL = 500
export const MIN_SERUM_TIN_NMOL_L = 0.09
export const MAX_SERUM_TIN_NMOL_L = 42119.45

/**
 * Common clinical & toxicology reference tiers in µg/L for total serum tin (Sn):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 16.85 nmol/L): Typical unexposed general population baseline (serum tin is normally very low; most unexposed adults < 2 µg/L)
 * - 2.00 – 9.99 µg/L (0.200 – 0.999 µg/dL, 16.85 – 84.15 nmol/L): Mildly elevated / dietary or watch tier (recent canned food intake, trace-metal collection contamination, or mild occupational contact; confirm with repeat testing & exposure history)
 * - 10.00 – 49.99 µg/L (1.000 – 4.999 µg/dL, 84.24 – 421.11 nmol/L): Occupational or dietary exposure watch tier (soldering, tin plating, alloys, or heavy canned food intake; investigate occupational/dietary sources and seek medical evaluation with exposure history)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 421.19 nmol/L): Markedly elevated / high alert tier (significant tin exposure; note organotin compounds are significantly more toxic than inorganic tin and total serum tin does not distinguish chemical species; seek prompt medical evaluation with exposure history and never self-detox)
 * Note: Reference intervals vary by laboratory and population. Total serum tin does not distinguish inorganic tin from organotin compounds; for reference only and cannot replace medical judgment.
 */
export const SERUM_TIN_GENERAL_MAX_UG_L = 2.0
export const SERUM_TIN_EXPOSURE_WATCH_MIN_UG_L = 10.0
export const SERUM_TIN_HIGH_MIN_UG_L = 50.0

export interface SerumTinReferenceRow {
  id: SerumTinBand
  band: SerumTinBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_TIN_REFERENCE_RANGES: readonly SerumTinReferenceRow[] = [
  {
    id: 'general_typical',
    band: 'general_typical',
    ugLRange: '< 2.00 µg/L',
    ugDlRange: '< 0.200 µg/dL',
    nmolLRange: '< 16.85 nmol/L',
  },
  {
    id: 'mild_watch',
    band: 'mild_watch',
    ugLRange: '2.00 – 9.99 µg/L',
    ugDlRange: '0.200 – 0.999 µg/dL',
    nmolLRange: '16.85 – 84.15 nmol/L',
  },
  {
    id: 'exposure_watch',
    band: 'exposure_watch',
    ugLRange: '10.00 – 49.99 µg/L',
    ugDlRange: '1.000 – 4.999 µg/dL',
    nmolLRange: '84.24 – 421.11 nmol/L',
  },
  {
    id: 'high_alert',
    band: 'high_alert',
    ugLRange: '≥ 50.00 µg/L',
    ugDlRange: '≥ 5.000 µg/dL',
    nmolLRange: '≥ 421.19 nmol/L',
  },
] as const

export interface SerumTinConversionInput {
  value: number
  unit: SerumTinUnit
}

export interface SerumTinConversionRawInput {
  value: string
  unit: string
}

export interface SerumTinConversionData {
  unit: SerumTinUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumTinBand
  isAboveGeneralRef: boolean
  isExposureWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumTinConversionResult =
  | { ok: true; data: SerumTinConversionData }
  | { ok: false; error: SerumTinErrorCode }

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

export function isValidSerumTinUnit(value: string): value is SerumTinUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumTin(
  value: number,
  from: SerumTinUnit,
  to: SerumTinUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_TIN_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_TIN_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_TIN_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_TIN_NMOL_PER_UG_L
  }
}

export function classifySerumTin(ugL: number): SerumTinBand {
  if (ugL < SERUM_TIN_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_TIN_EXPOSURE_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_TIN_HIGH_MIN_UG_L - 1e-9) {
    return 'exposure_watch'
  }
  return 'high_alert'
}

export function calculateSerumTinConversion(
  input: SerumTinConversionInput
): SerumTinConversionResult {
  if (!isValidSerumTinUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumTin(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_TIN_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_TIN_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumTin(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumTin(input.value, input.unit, 'nmol_l')
  const band = classifySerumTin(rawUgL)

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

export function parseAndCalculateSerumTin(
  raw: SerumTinConversionRawInput
): SerumTinConversionResult {
  if (!isValidSerumTinUnit(raw.unit)) {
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

  return calculateSerumTinConversion({
    value: num,
    unit: raw.unit,
  })
}
