export type UrineMolybdenumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineMolybdenumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineMolybdenumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary molybdenum (Mo) clinical conversion basis:
 * - Molybdenum standard atomic weight (Mo): ≈ 95.95 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 95.95 nmol/L ≈ 10.4221 nmol/L (commonly ≈ 10.42 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 95.95 nmol/L ≈ 104.2209 nmol/L (commonly ≈ 104.22 nmol/L)
 * - 1 nmol/L = 95.95 / 1000 µg/L = 0.09595 µg/L = 0.009595 µg/dL
 */
export const MO_ATOMIC_WEIGHT = 95.95
export const URINE_MOLYBDENUM_UG_DL_PER_UG_L = 0.1
export const URINE_MOLYBDENUM_UG_L_PER_UG_DL = 10
export const URINE_MOLYBDENUM_NMOL_PER_UG_L = 1000 / MO_ATOMIC_WEIGHT
export const URINE_MOLYBDENUM_UG_L_PER_NMOL = MO_ATOMIC_WEIGHT / 1000
export const URINE_MOLYBDENUM_NMOL_PER_UG_DL =
  (URINE_MOLYBDENUM_UG_L_PER_UG_DL * 1000) / MO_ATOMIC_WEIGHT
export const URINE_MOLYBDENUM_UG_DL_PER_NMOL =
  MO_ATOMIC_WEIGHT / (URINE_MOLYBDENUM_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_MOLYBDENUM_UG_L = 0.1
export const MAX_URINE_MOLYBDENUM_UG_L = 5000
export const MIN_URINE_MOLYBDENUM_UG_DL = 0.01
export const MAX_URINE_MOLYBDENUM_UG_DL = 500
export const MIN_URINE_MOLYBDENUM_NMOL_L = 1.05
export const MAX_URINE_MOLYBDENUM_NMOL_L = 52110.47

/**
 * Common clinical & occupational reference tiers in µg/L for urinary molybdenum (Mo):
 * - < 160.00 µg/L (< 16.000 µg/dL, < 1667.54 nmol/L): Typical unexposed general population range (NHANES 95th percentile ~150–160 µg/L; median ~30–60 µg/L; diet & hydration influence baseline)
 * - 160.00 – 499.99 µg/L (16.000 – 49.999 µg/dL, 1667.54 – 5210.94 nmol/L): Mildly elevated / dietary or supplement watch tier (could reflect molybdenum-containing multivitamins/supplements, high dietary intake, well water, urine concentration, or low-level exposure)
 * - 500.00 – 1499.99 µg/L (50.000 – 149.999 µg/dL, 5211.05 – 15633.04 nmol/L): Occupational exposure watch tier (commonly monitored in alloy/stainless steel production, molybdenum-based catalysts, and molybdenum disulfide lubricants; evaluate with urine creatinine correction)
 * - >= 1500.00 µg/L (>= 150.000 µg/dL, >= 15633.15 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and supplement/water sources, pair with urine creatinine correction & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_MOLYBDENUM_GENERAL_MAX_UG_L = 160.0
export const URINE_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L = 500.0
export const URINE_MOLYBDENUM_HIGH_MIN_UG_L = 1500.0

export interface UrineMolybdenumReferenceRow {
  id: UrineMolybdenumBand
  band: UrineMolybdenumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_MOLYBDENUM_REFERENCE_RANGES: readonly UrineMolybdenumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 160.00 µg/L',
      ugDlRange: '< 16.000 µg/dL',
      nmolLRange: '< 1667.54 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '160.00 – 499.99 µg/L',
      ugDlRange: '16.000 – 49.999 µg/dL',
      nmolLRange: '1667.54 – 5210.94 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '500.00 – 1499.99 µg/L',
      ugDlRange: '50.000 – 149.999 µg/dL',
      nmolLRange: '5211.05 – 15633.04 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 1500.00 µg/L',
      ugDlRange: '≥ 150.000 µg/dL',
      nmolLRange: '≥ 15633.15 nmol/L',
    },
  ] as const

export interface UrineMolybdenumConversionInput {
  value: number
  unit: UrineMolybdenumUnit
}

export interface UrineMolybdenumConversionRawInput {
  value: string
  unit: string
}

export interface UrineMolybdenumConversionData {
  unit: UrineMolybdenumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineMolybdenumBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineMolybdenumConversionResult =
  | { ok: true; data: UrineMolybdenumConversionData }
  | { ok: false; error: UrineMolybdenumErrorCode }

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

export function isValidUrineMolybdenumUnit(
  value: string
): value is UrineMolybdenumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineMolybdenum(
  value: number,
  from: UrineMolybdenumUnit,
  to: UrineMolybdenumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_MOLYBDENUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_MOLYBDENUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_MOLYBDENUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_MOLYBDENUM_NMOL_PER_UG_L
  }
}

export function classifyUrineMolybdenum(ugL: number): UrineMolybdenumBand {
  if (ugL < URINE_MOLYBDENUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_MOLYBDENUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineMolybdenumConversion(
  input: UrineMolybdenumConversionInput
): UrineMolybdenumConversionResult {
  if (!isValidUrineMolybdenumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineMolybdenum(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_MOLYBDENUM_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_MOLYBDENUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineMolybdenum(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineMolybdenum(input.value, input.unit, 'nmol_l')
  const band = classifyUrineMolybdenum(rawUgL)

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
      isOccupationalWatchOrAbove:
        band === 'occupational_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateUrineMolybdenum(
  raw: UrineMolybdenumConversionRawInput
): UrineMolybdenumConversionResult {
  if (!isValidUrineMolybdenumUnit(raw.unit)) {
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

  return calculateUrineMolybdenumConversion({
    value: num,
    unit: raw.unit,
  })
}
