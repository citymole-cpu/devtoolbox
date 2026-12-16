export type SerumNickelUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumNickelBand =
  | 'general_typical'
  | 'mild_watch'
  | 'elevated_watch'
  | 'high_alert'

export type SerumNickelErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum nickel (Ni) clinical conversion basis:
 * - Nickel standard atomic weight (Ni): ≈ 58.69 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 58.69 nmol/L ≈ 17.0387 nmol/L (commonly ≈ 17.04 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 58.69 nmol/L ≈ 170.3868 nmol/L (commonly ≈ 170.39 nmol/L)
 * - 1 nmol/L = 58.69 / 1000 µg/L = 0.05869 µg/L = 0.005869 µg/dL
 */
export const NI_ATOMIC_WEIGHT = 58.69
export const SERUM_NICKEL_UG_DL_PER_UG_L = 0.1
export const SERUM_NICKEL_UG_L_PER_UG_DL = 10
export const SERUM_NICKEL_NMOL_PER_UG_L = 1000 / NI_ATOMIC_WEIGHT
export const SERUM_NICKEL_UG_L_PER_NMOL = NI_ATOMIC_WEIGHT / 1000
export const SERUM_NICKEL_NMOL_PER_UG_DL =
  (SERUM_NICKEL_UG_L_PER_UG_DL * 1000) / NI_ATOMIC_WEIGHT
export const SERUM_NICKEL_UG_DL_PER_NMOL =
  NI_ATOMIC_WEIGHT / (SERUM_NICKEL_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_NICKEL_UG_L = 0.05
export const MAX_SERUM_NICKEL_UG_L = 1000
export const MIN_SERUM_NICKEL_UG_DL = 0.005
export const MAX_SERUM_NICKEL_UG_DL = 100
export const MIN_SERUM_NICKEL_NMOL_L = 0.86
export const MAX_SERUM_NICKEL_NMOL_L = 17038.67

/**
 * Common clinical reference tiers in µg/L for serum nickel (Ni):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 34.08 nmol/L): Typical unexposed general population range (many labs cite < 1.0–2.0 µg/L)
 * - 2.00 – 4.99 µg/L (0.200 – 0.499 µg/dL, 34.08 – 85.02 nmol/L): Mildly elevated / watch tier (check specimen contamination, nickel-alloy implants, or mild exposure)
 * - 5.00 – 9.99 µg/L (0.500 – 0.999 µg/dL, 85.19 – 170.22 nmol/L): Elevated exposure / implant monitoring tier (evaluate occupational electroplating/welding, implant wear, and repeat with trace-element-free collection)
 * - >= 10.00 µg/L (>= 1.000 µg/dL, >= 170.39 nmol/L): Markedly elevated alert tier (evaluate with implant & occupational exposure history and medical review; never self-chelate)
 * Note: Reference intervals vary by laboratory and population; specimens are highly susceptible to stainless-steel/environmental contamination.
 */
export const SERUM_NICKEL_GENERAL_MAX_UG_L = 2.0
export const SERUM_NICKEL_ELEVATED_WATCH_MIN_UG_L = 5.0
export const SERUM_NICKEL_HIGH_MIN_UG_L = 10.0

export interface SerumNickelReferenceRow {
  id: SerumNickelBand
  band: SerumNickelBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_NICKEL_REFERENCE_RANGES: readonly SerumNickelReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 34.08 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 4.99 µg/L',
      ugDlRange: '0.200 – 0.499 µg/dL',
      nmolLRange: '34.08 – 85.02 nmol/L',
    },
    {
      id: 'elevated_watch',
      band: 'elevated_watch',
      ugLRange: '5.00 – 9.99 µg/L',
      ugDlRange: '0.500 – 0.999 µg/dL',
      nmolLRange: '85.19 – 170.22 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 10.00 µg/L',
      ugDlRange: '≥ 1.000 µg/dL',
      nmolLRange: '≥ 170.39 nmol/L',
    },
  ] as const

export interface SerumNickelConversionInput {
  value: number
  unit: SerumNickelUnit
}

export interface SerumNickelConversionRawInput {
  value: string
  unit: string
}

export interface SerumNickelConversionData {
  unit: SerumNickelUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumNickelBand
  isAboveGeneralRef: boolean
  isElevatedWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumNickelConversionResult =
  | { ok: true; data: SerumNickelConversionData }
  | { ok: false; error: SerumNickelErrorCode }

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

export function isValidSerumNickelUnit(
  value: string
): value is SerumNickelUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumNickel(
  value: number,
  from: SerumNickelUnit,
  to: SerumNickelUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_NICKEL_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_NICKEL_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_NICKEL_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_NICKEL_NMOL_PER_UG_L
  }
}

export function classifySerumNickel(ugL: number): SerumNickelBand {
  if (ugL < SERUM_NICKEL_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_NICKEL_ELEVATED_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_NICKEL_HIGH_MIN_UG_L - 1e-9) {
    return 'elevated_watch'
  }
  return 'high_alert'
}

export function calculateSerumNickelConversion(
  input: SerumNickelConversionInput
): SerumNickelConversionResult {
  if (!isValidSerumNickelUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumNickel(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_NICKEL_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_NICKEL_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumNickel(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumNickel(input.value, input.unit, 'nmol_l')
  const band = classifySerumNickel(rawUgL)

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
      isElevatedWatchOrAbove:
        band === 'elevated_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateSerumNickel(
  raw: SerumNickelConversionRawInput
): SerumNickelConversionResult {
  if (!isValidSerumNickelUnit(raw.unit)) {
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

  return calculateSerumNickelConversion({
    value: num,
    unit: raw.unit,
  })
}
