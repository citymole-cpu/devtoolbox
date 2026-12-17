export type SerumMolybdenumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumMolybdenumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type SerumMolybdenumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum molybdenum (Mo) clinical conversion basis:
 * - Molybdenum standard atomic weight (Mo): ≈ 95.95 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 95.95 nmol/L ≈ 10.4221 nmol/L (commonly ≈ 10.42 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 95.95 nmol/L ≈ 104.2209 nmol/L (commonly ≈ 104.22 nmol/L)
 * - 1 nmol/L = 95.95 / 1000 µg/L = 0.09595 µg/L = 0.009595 µg/dL
 */
export const MO_ATOMIC_WEIGHT = 95.95
export const SERUM_MOLYBDENUM_UG_DL_PER_UG_L = 0.1
export const SERUM_MOLYBDENUM_UG_L_PER_UG_DL = 10
export const SERUM_MOLYBDENUM_NMOL_PER_UG_L = 1000 / MO_ATOMIC_WEIGHT
export const SERUM_MOLYBDENUM_UG_L_PER_NMOL = MO_ATOMIC_WEIGHT / 1000
export const SERUM_MOLYBDENUM_NMOL_PER_UG_DL =
  (SERUM_MOLYBDENUM_UG_L_PER_UG_DL * 1000) / MO_ATOMIC_WEIGHT
export const SERUM_MOLYBDENUM_UG_DL_PER_NMOL =
  MO_ATOMIC_WEIGHT / (SERUM_MOLYBDENUM_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_MOLYBDENUM_UG_L = 0.05
export const MAX_SERUM_MOLYBDENUM_UG_L = 1000
export const MIN_SERUM_MOLYBDENUM_UG_DL = 0.005
export const MAX_SERUM_MOLYBDENUM_UG_DL = 100
export const MIN_SERUM_MOLYBDENUM_NMOL_L = 0.53
export const MAX_SERUM_MOLYBDENUM_NMOL_L = 10422.09

/**
 * Common clinical & occupational reference tiers in µg/L for serum molybdenum (Mo):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 20.84 nmol/L): Typical unexposed general population baseline (serum molybdenum is normally very low; many labs cite ~0.3–2.0 µg/L or < 2.0 µg/L)
 * - 2.00 – 4.99 µg/L (0.200 – 0.499 µg/dL, 20.84 – 52.01 nmol/L): Mildly elevated / watch tier (susceptible to blood collection needle/tube contamination, molybdenum-containing multivitamins/supplements, high dietary intake, or low-level exposure; confirm with trace-element-free draw)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 52.11 – 208.34 nmol/L): Occupational & supplement exposure watch tier (investigate alloy/stainless steel production, molybdenum catalysts, molybdenum disulfide lubricants, or supplements; repeat with trace-element-free draw and evaluate with exposure history)
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 208.44 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and supplement/water sources, repeat with trace-element-free draw, pair with urinary molybdenum & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population; specimens are easily contaminated by blood collection equipment.
 */
export const SERUM_MOLYBDENUM_GENERAL_MAX_UG_L = 2.0
export const SERUM_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L = 5.0
export const SERUM_MOLYBDENUM_HIGH_MIN_UG_L = 20.0

export interface SerumMolybdenumReferenceRow {
  id: SerumMolybdenumBand
  band: SerumMolybdenumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_MOLYBDENUM_REFERENCE_RANGES: readonly SerumMolybdenumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 20.84 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 4.99 µg/L',
      ugDlRange: '0.200 – 0.499 µg/dL',
      nmolLRange: '20.84 – 52.01 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '52.11 – 208.34 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 208.44 nmol/L',
    },
  ] as const

export interface SerumMolybdenumConversionInput {
  value: number
  unit: SerumMolybdenumUnit
}

export interface SerumMolybdenumConversionRawInput {
  value: string
  unit: string
}

export interface SerumMolybdenumConversionData {
  unit: SerumMolybdenumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumMolybdenumBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumMolybdenumConversionResult =
  | { ok: true; data: SerumMolybdenumConversionData }
  | { ok: false; error: SerumMolybdenumErrorCode }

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

export function isValidSerumMolybdenumUnit(
  value: string
): value is SerumMolybdenumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumMolybdenum(
  value: number,
  from: SerumMolybdenumUnit,
  to: SerumMolybdenumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_MOLYBDENUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_MOLYBDENUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_MOLYBDENUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_MOLYBDENUM_NMOL_PER_UG_L
  }
}

export function classifySerumMolybdenum(ugL: number): SerumMolybdenumBand {
  if (ugL < SERUM_MOLYBDENUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_MOLYBDENUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateSerumMolybdenumConversion(
  input: SerumMolybdenumConversionInput
): SerumMolybdenumConversionResult {
  if (!isValidSerumMolybdenumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumMolybdenum(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_MOLYBDENUM_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_MOLYBDENUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumMolybdenum(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumMolybdenum(input.value, input.unit, 'nmol_l')
  const band = classifySerumMolybdenum(rawUgL)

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

export function parseAndCalculateSerumMolybdenum(
  raw: SerumMolybdenumConversionRawInput
): SerumMolybdenumConversionResult {
  if (!isValidSerumMolybdenumUnit(raw.unit)) {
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

  return calculateSerumMolybdenumConversion({
    value: num,
    unit: raw.unit,
  })
}
