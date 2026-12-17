export type SerumVanadiumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumVanadiumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type SerumVanadiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum vanadium (V) clinical conversion basis:
 * - Vanadium standard atomic weight (V): ≈ 50.94 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 50.94 nmol/L ≈ 19.6309 nmol/L (commonly ≈ 19.63 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 50.94 nmol/L ≈ 196.3094 nmol/L (commonly ≈ 196.31 nmol/L)
 * - 1 nmol/L = 50.94 / 1000 µg/L = 0.05094 µg/L = 0.005094 µg/dL
 */
export const V_ATOMIC_WEIGHT = 50.94
export const SERUM_VANADIUM_UG_DL_PER_UG_L = 0.1
export const SERUM_VANADIUM_UG_L_PER_UG_DL = 10
export const SERUM_VANADIUM_NMOL_PER_UG_L = 1000 / V_ATOMIC_WEIGHT
export const SERUM_VANADIUM_UG_L_PER_NMOL = V_ATOMIC_WEIGHT / 1000
export const SERUM_VANADIUM_NMOL_PER_UG_DL =
  (SERUM_VANADIUM_UG_L_PER_UG_DL * 1000) / V_ATOMIC_WEIGHT
export const SERUM_VANADIUM_UG_DL_PER_NMOL =
  V_ATOMIC_WEIGHT / (SERUM_VANADIUM_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_VANADIUM_UG_L = 0.05
export const MAX_SERUM_VANADIUM_UG_L = 1000
export const MIN_SERUM_VANADIUM_UG_DL = 0.005
export const MAX_SERUM_VANADIUM_UG_DL = 100
export const MIN_SERUM_VANADIUM_NMOL_L = 0.99
export const MAX_SERUM_VANADIUM_NMOL_L = 19630.93

/**
 * Common clinical & occupational reference tiers in µg/L for serum vanadium (V):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 19.63 nmol/L): Typical unexposed general population baseline (serum vanadium is normally very low; many labs cite < 0.5–1.0 µg/L)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 19.63 – 97.96 nmol/L): Mildly elevated / watch tier (highly susceptible to blood collection needle/tube contamination, vanadyl dietary supplements, or low-level exposure; repeat with trace-element-free draw)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 98.15 – 392.42 nmol/L): Occupational & supplement exposure watch tier (investigate steelmaking/ferrovanadium alloying, vanadium pentoxide catalysts, residual fuel oil ash / boiler cleaning, or supplements; repeat with trace-element-free draw and pair with exposure history)
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 392.62 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure, repeat with trace-element-free draw, evaluate with exposure history and medical review, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population; specimens are easily contaminated by blood collection equipment.
 */
export const SERUM_VANADIUM_GENERAL_MAX_UG_L = 1.0
export const SERUM_VANADIUM_OCCUPATIONAL_WATCH_MIN_UG_L = 5.0
export const SERUM_VANADIUM_HIGH_MIN_UG_L = 20.0

export interface SerumVanadiumReferenceRow {
  id: SerumVanadiumBand
  band: SerumVanadiumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_VANADIUM_REFERENCE_RANGES: readonly SerumVanadiumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 19.63 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '19.63 – 97.96 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '98.15 – 392.42 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 392.62 nmol/L',
    },
  ] as const

export interface SerumVanadiumConversionInput {
  value: number
  unit: SerumVanadiumUnit
}

export interface SerumVanadiumConversionRawInput {
  value: string
  unit: string
}

export interface SerumVanadiumConversionData {
  unit: SerumVanadiumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumVanadiumBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumVanadiumConversionResult =
  | { ok: true; data: SerumVanadiumConversionData }
  | { ok: false; error: SerumVanadiumErrorCode }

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

export function isValidSerumVanadiumUnit(
  value: string
): value is SerumVanadiumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumVanadium(
  value: number,
  from: SerumVanadiumUnit,
  to: SerumVanadiumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_VANADIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_VANADIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_VANADIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_VANADIUM_NMOL_PER_UG_L
  }
}

export function classifySerumVanadium(ugL: number): SerumVanadiumBand {
  if (ugL < SERUM_VANADIUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_VANADIUM_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_VANADIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateSerumVanadiumConversion(
  input: SerumVanadiumConversionInput
): SerumVanadiumConversionResult {
  if (!isValidSerumVanadiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumVanadium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_VANADIUM_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_VANADIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumVanadium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumVanadium(input.value, input.unit, 'nmol_l')
  const band = classifySerumVanadium(rawUgL)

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

export function parseAndCalculateSerumVanadium(
  raw: SerumVanadiumConversionRawInput
): SerumVanadiumConversionResult {
  if (!isValidSerumVanadiumUnit(raw.unit)) {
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

  return calculateSerumVanadiumConversion({
    value: num,
    unit: raw.unit,
  })
}
