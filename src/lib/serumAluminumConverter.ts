export type SerumAluminumUnit = 'ug_l' | 'ng_ml' | 'umol_l'

export type SerumAluminumBand =
  | 'general_typical'
  | 'mild_elevated'
  | 'elevated_watch'
  | 'high_alert'

export type SerumAluminumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum aluminum (Al) clinical conversion basis:
 * - Aluminum standard atomic weight (Al): ≈ 26.98 g/mol
 * - 1 µg/L = 1 ng/mL = 1 / 26.98 µmol/L ≈ 0.0370645 µmol/L (commonly ≈ 0.0371 µmol/L)
 * - 1 µmol/L = 26.98 µg/L = 26.98 ng/mL
 */
export const AL_ATOMIC_WEIGHT = 26.98
export const SERUM_ALUMINUM_NG_ML_PER_UG_L = 1
export const SERUM_ALUMINUM_UG_L_PER_NG_ML = 1
export const SERUM_ALUMINUM_UMOL_PER_UG_L = 1 / AL_ATOMIC_WEIGHT
export const SERUM_ALUMINUM_UG_L_PER_UMOL = AL_ATOMIC_WEIGHT
export const SERUM_ALUMINUM_UMOL_PER_NG_ML = 1 / AL_ATOMIC_WEIGHT
export const SERUM_ALUMINUM_NG_ML_PER_UMOL = AL_ATOMIC_WEIGHT

export const MIN_SERUM_ALUMINUM_UG_L = 0.1
export const MAX_SERUM_ALUMINUM_UG_L = 1000
export const MIN_SERUM_ALUMINUM_NG_ML = 0.1
export const MAX_SERUM_ALUMINUM_NG_ML = 1000
export const MIN_SERUM_ALUMINUM_UMOL_L = 0.004
export const MAX_SERUM_ALUMINUM_UMOL_L = 37.06

/**
 * Common clinical reference tiers in µg/L (= ng/mL) for serum aluminum (Al):
 * - < 10.00 µg/L (< 10.00 ng/mL, < 0.371 µmol/L): Typical healthy adult reference range
 * - 10.00 – 59.99 µg/L (10.00 – 59.99 ng/mL, 0.371 – 2.223 µmol/L): Mild-to-moderate elevation above healthy background / dialysis monitoring zone (note: dialysis monitoring thresholds differ from healthy population)
 * - 60.00 – 99.99 µg/L (60.00 – 99.99 ng/mL, 2.224 – 3.706 µmol/L): Marked elevation / investigate sample contamination, dialysate, aluminum-containing meds & renal function
 * - >= 100.00 µg/L (>= 100.00 ng/mL, >= 3.706 µmol/L): High elevation / toxicity alert (evaluate with renal function promptly; never self-chelate)
 * Note: Reference intervals vary by laboratory and population; dialysis patients use separate clinical monitoring criteria.
 */
export const SERUM_ALUMINUM_GENERAL_MAX_UG_L = 10.0
export const SERUM_ALUMINUM_ELEVATED_WATCH_MIN_UG_L = 60.0
export const SERUM_ALUMINUM_HIGH_MIN_UG_L = 100.0

export interface SerumAluminumReferenceRow {
  id: SerumAluminumBand
  band: SerumAluminumBand
  ugLRange: string
  ngMlRange: string
  umolLRange: string
}

export const SERUM_ALUMINUM_REFERENCE_RANGES: readonly SerumAluminumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 10.00 µg/L',
      ngMlRange: '< 10.00 ng/mL',
      umolLRange: '< 0.371 µmol/L',
    },
    {
      id: 'mild_elevated',
      band: 'mild_elevated',
      ugLRange: '10.00 – 59.99 µg/L',
      ngMlRange: '10.00 – 59.99 ng/mL',
      umolLRange: '0.371 – 2.223 µmol/L',
    },
    {
      id: 'elevated_watch',
      band: 'elevated_watch',
      ugLRange: '60.00 – 99.99 µg/L',
      ngMlRange: '60.00 – 99.99 ng/mL',
      umolLRange: '2.224 – 3.706 µmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 100.00 µg/L',
      ngMlRange: '≥ 100.00 ng/mL',
      umolLRange: '≥ 3.706 µmol/L',
    },
  ] as const

export interface SerumAluminumConversionInput {
  value: number
  unit: SerumAluminumUnit
}

export interface SerumAluminumConversionRawInput {
  value: string
  unit: string
}

export interface SerumAluminumConversionData {
  unit: SerumAluminumUnit
  rawUgL: number
  rawNgMl: number
  rawUmolL: number
  ugL: number
  ngMl: number
  umolL: number
  band: SerumAluminumBand
  isAboveHealthyRef: boolean
  isHighAlert: boolean
}

export type SerumAluminumConversionResult =
  | { ok: true; data: SerumAluminumConversionData }
  | { ok: false; error: SerumAluminumErrorCode }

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

export function isValidSerumAluminumUnit(
  value: string
): value is SerumAluminumUnit {
  return value === 'ug_l' || value === 'ng_ml' || value === 'umol_l'
}

export function convertSerumAluminum(
  value: number,
  from: SerumAluminumUnit,
  to: SerumAluminumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ng_ml':
      ugL = value * SERUM_ALUMINUM_UG_L_PER_NG_ML
      break
    case 'umol_l':
      ugL = value * SERUM_ALUMINUM_UG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ng_ml':
      return ugL * SERUM_ALUMINUM_NG_ML_PER_UG_L
    case 'umol_l':
      return ugL * SERUM_ALUMINUM_UMOL_PER_UG_L
  }
}

export function classifySerumAluminum(ugL: number): SerumAluminumBand {
  if (ugL < SERUM_ALUMINUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_ALUMINUM_ELEVATED_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_elevated'
  }
  if (ugL < SERUM_ALUMINUM_HIGH_MIN_UG_L - 1e-9) {
    return 'elevated_watch'
  }
  return 'high_alert'
}

export function calculateSerumAluminumConversion(
  input: SerumAluminumConversionInput
): SerumAluminumConversionResult {
  if (!isValidSerumAluminumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumAluminum(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_ALUMINUM_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_ALUMINUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawNgMl = convertSerumAluminum(input.value, input.unit, 'ng_ml')
  const rawUmolL = convertSerumAluminum(input.value, input.unit, 'umol_l')
  const band = classifySerumAluminum(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawNgMl,
      rawUmolL,
      ugL: roundTo(rawUgL, 2),
      ngMl: roundTo(rawNgMl, 2),
      umolL: roundTo(rawUmolL, 3),
      band,
      isAboveHealthyRef: band !== 'general_typical',
      isHighAlert: band === 'elevated_watch' || band === 'high_alert',
    },
  }
}

export function parseAndCalculateSerumAluminum(
  raw: SerumAluminumConversionRawInput
): SerumAluminumConversionResult {
  if (!isValidSerumAluminumUnit(raw.unit)) {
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

  return calculateSerumAluminumConversion({
    value: num,
    unit: raw.unit,
  })
}
