export type UrineBismuthUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineBismuthBand =
  | 'general_typical'
  | 'mild_watch'
  | 'exposure_watch'
  | 'high_alert'

export type UrineBismuthErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary bismuth (Bi) clinical conversion basis:
 * - Bismuth standard atomic weight (Bi): ≈ 208.98 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 208.98 nmol/L ≈ 4.7851 nmol/L (commonly ≈ 4.79 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 208.98 nmol/L ≈ 47.8515 nmol/L (commonly ≈ 47.85 nmol/L)
 * - 1 nmol/L = 208.98 / 1000 µg/L = 0.20898 µg/L = 0.020898 µg/dL
 */
export const BI_ATOMIC_WEIGHT = 208.98
export const URINE_BISMUTH_UG_DL_PER_UG_L = 0.1
export const URINE_BISMUTH_UG_L_PER_UG_DL = 10
export const URINE_BISMUTH_NMOL_PER_UG_L = 1000 / BI_ATOMIC_WEIGHT
export const URINE_BISMUTH_UG_L_PER_NMOL = BI_ATOMIC_WEIGHT / 1000
export const URINE_BISMUTH_NMOL_PER_UG_DL =
  (URINE_BISMUTH_UG_L_PER_UG_DL * 1000) / BI_ATOMIC_WEIGHT
export const URINE_BISMUTH_UG_DL_PER_NMOL =
  BI_ATOMIC_WEIGHT / (URINE_BISMUTH_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_BISMUTH_UG_L = 0.01
export const MAX_URINE_BISMUTH_UG_L = 5000
export const MIN_URINE_BISMUTH_UG_DL = 0.001
export const MAX_URINE_BISMUTH_UG_DL = 500
export const MIN_URINE_BISMUTH_NMOL_L = 0.05
export const MAX_URINE_BISMUTH_NMOL_L = 23925.73

/**
 * Common clinical & exposure reference tiers in µg/L for urinary bismuth (Bi):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 4.79 nmol/L): Typical unexposed general population background (most unexposed adults < 0.3–1 µg/L)
 * - 1.00 – 9.99 µg/L (0.100 – 0.999 µg/dL, 4.79 – 47.80 nmol/L): Mildly elevated / watch tier (check OTC bismuth drugs, cosmetics, environmental sources, and urine concentration via creatinine correction)
 * - 10.00 – 49.99 µg/L (1.000 – 4.999 µg/dL, 47.85 – 239.21 nmol/L): Occupational or medication exposure watch tier (alloys, cosmetics/pigments, pharmaceutical intermediates, or bismuth potassium citrate / bismuth subsalicylate; evaluate with urine creatinine correction & exposure history)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 239.26 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational and medication exposure, pair with urine creatinine correction & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_BISMUTH_GENERAL_MAX_UG_L = 1.0
export const URINE_BISMUTH_EXPOSURE_WATCH_MIN_UG_L = 10.0
export const URINE_BISMUTH_HIGH_MIN_UG_L = 50.0

export interface UrineBismuthReferenceRow {
  id: UrineBismuthBand
  band: UrineBismuthBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_BISMUTH_REFERENCE_RANGES: readonly UrineBismuthReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 4.79 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 9.99 µg/L',
      ugDlRange: '0.100 – 0.999 µg/dL',
      nmolLRange: '4.79 – 47.80 nmol/L',
    },
    {
      id: 'exposure_watch',
      band: 'exposure_watch',
      ugLRange: '10.00 – 49.99 µg/L',
      ugDlRange: '1.000 – 4.999 µg/dL',
      nmolLRange: '47.85 – 239.21 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 239.26 nmol/L',
    },
  ] as const

export interface UrineBismuthConversionInput {
  value: number
  unit: UrineBismuthUnit
}

export interface UrineBismuthConversionRawInput {
  value: string
  unit: string
}

export interface UrineBismuthConversionData {
  unit: UrineBismuthUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineBismuthBand
  isAboveGeneralRef: boolean
  isExposureWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineBismuthConversionResult =
  | { ok: true; data: UrineBismuthConversionData }
  | { ok: false; error: UrineBismuthErrorCode }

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

export function isValidUrineBismuthUnit(
  value: string
): value is UrineBismuthUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineBismuth(
  value: number,
  from: UrineBismuthUnit,
  to: UrineBismuthUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_BISMUTH_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_BISMUTH_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_BISMUTH_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_BISMUTH_NMOL_PER_UG_L
  }
}

export function classifyUrineBismuth(ugL: number): UrineBismuthBand {
  if (ugL < URINE_BISMUTH_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_BISMUTH_EXPOSURE_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_BISMUTH_HIGH_MIN_UG_L - 1e-9) {
    return 'exposure_watch'
  }
  return 'high_alert'
}

export function calculateUrineBismuthConversion(
  input: UrineBismuthConversionInput
): UrineBismuthConversionResult {
  if (!isValidUrineBismuthUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineBismuth(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_BISMUTH_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_BISMUTH_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineBismuth(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineBismuth(input.value, input.unit, 'nmol_l')
  const band = classifyUrineBismuth(rawUgL)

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

export function parseAndCalculateUrineBismuth(
  raw: UrineBismuthConversionRawInput
): UrineBismuthConversionResult {
  if (!isValidUrineBismuthUnit(raw.unit)) {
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

  return calculateUrineBismuthConversion({
    value: num,
    unit: raw.unit,
  })
}
