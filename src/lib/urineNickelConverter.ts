export type UrineNickelUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineNickelBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineNickelErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary nickel (Ni) clinical conversion basis:
 * - Nickel standard atomic weight (Ni): ≈ 58.69 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 58.69 nmol/L ≈ 17.0387 nmol/L (commonly ≈ 17.04 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 58.69 nmol/L ≈ 170.3868 nmol/L (commonly ≈ 170.39 nmol/L)
 * - 1 nmol/L = 58.69 / 1000 µg/L = 0.05869 µg/L = 0.005869 µg/dL
 */
export const NI_ATOMIC_WEIGHT = 58.69
export const URINE_NICKEL_UG_DL_PER_UG_L = 0.1
export const URINE_NICKEL_UG_L_PER_UG_DL = 10
export const URINE_NICKEL_NMOL_PER_UG_L = 1000 / NI_ATOMIC_WEIGHT
export const URINE_NICKEL_UG_L_PER_NMOL = NI_ATOMIC_WEIGHT / 1000
export const URINE_NICKEL_NMOL_PER_UG_DL =
  (URINE_NICKEL_UG_L_PER_UG_DL * 1000) / NI_ATOMIC_WEIGHT
export const URINE_NICKEL_UG_DL_PER_NMOL =
  NI_ATOMIC_WEIGHT / (URINE_NICKEL_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_NICKEL_UG_L = 0.05
export const MAX_URINE_NICKEL_UG_L = 1000
export const MIN_URINE_NICKEL_UG_DL = 0.005
export const MAX_URINE_NICKEL_UG_DL = 100
export const MIN_URINE_NICKEL_NMOL_L = 0.86
export const MAX_URINE_NICKEL_NMOL_L = 17038.67

/**
 * Common clinical & occupational reference tiers in µg/L for urinary nickel (Ni):
 * - < 5.00 µg/L (< 0.500 µg/dL, < 85.19 nmol/L): Typical unexposed general population baseline (many labs cite < 2.0–5.0 µg/L)
 * - 5.00 – 14.99 µg/L (0.500 – 1.499 µg/dL, 85.19 – 255.41 nmol/L): Mildly elevated / watch tier (check hydration concentration with creatinine correction, specimen contamination, nickel-alloy implants, or low-level exposure)
 * - 15.00 – 44.99 µg/L (1.500 – 4.499 µg/dL, 255.58 – 766.57 nmol/L): Occupational exposure watch tier (reaches/exceeds common ~15 µg/L biological reference levels for nickel electroplating, stainless-steel welding, or battery manufacturing; check ventilation/PPE and repeat with creatinine correction)
 * - >= 45.00 µg/L (>= 4.500 µg/dL, >= 766.74 nmol/L): Markedly elevated / occupational alert tier (reaches/exceeds common ~45 µg/L occupational biomonitoring levels for soluble nickel compounds; promptly investigate occupational exposure or nickel-alloy implant wear, pair with urine creatinine correction & exposure history, and see a doctor—never self-chelate)
 * Note: Reference intervals vary by laboratory and population; specimens are susceptible to stainless-steel/environmental contamination.
 */
export const URINE_NICKEL_GENERAL_MAX_UG_L = 5.0
export const URINE_NICKEL_OCCUPATIONAL_WATCH_MIN_UG_L = 15.0
export const URINE_NICKEL_HIGH_MIN_UG_L = 45.0

export interface UrineNickelReferenceRow {
  id: UrineNickelBand
  band: UrineNickelBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_NICKEL_REFERENCE_RANGES: readonly UrineNickelReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 5.00 µg/L',
      ugDlRange: '< 0.500 µg/dL',
      nmolLRange: '< 85.19 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '5.00 – 14.99 µg/L',
      ugDlRange: '0.500 – 1.499 µg/dL',
      nmolLRange: '85.19 – 255.41 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '15.00 – 44.99 µg/L',
      ugDlRange: '1.500 – 4.499 µg/dL',
      nmolLRange: '255.58 – 766.57 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 45.00 µg/L',
      ugDlRange: '≥ 4.500 µg/dL',
      nmolLRange: '≥ 766.74 nmol/L',
    },
  ] as const

export interface UrineNickelConversionInput {
  value: number
  unit: UrineNickelUnit
}

export interface UrineNickelConversionRawInput {
  value: string
  unit: string
}

export interface UrineNickelConversionData {
  unit: UrineNickelUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineNickelBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineNickelConversionResult =
  | { ok: true; data: UrineNickelConversionData }
  | { ok: false; error: UrineNickelErrorCode }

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

export function isValidUrineNickelUnit(
  value: string
): value is UrineNickelUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineNickel(
  value: number,
  from: UrineNickelUnit,
  to: UrineNickelUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_NICKEL_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_NICKEL_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_NICKEL_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_NICKEL_NMOL_PER_UG_L
  }
}

export function classifyUrineNickel(ugL: number): UrineNickelBand {
  if (ugL < URINE_NICKEL_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_NICKEL_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_NICKEL_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineNickelConversion(
  input: UrineNickelConversionInput
): UrineNickelConversionResult {
  if (!isValidUrineNickelUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineNickel(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_NICKEL_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_NICKEL_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineNickel(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineNickel(input.value, input.unit, 'nmol_l')
  const band = classifyUrineNickel(rawUgL)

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

export function parseAndCalculateUrineNickel(
  raw: UrineNickelConversionRawInput
): UrineNickelConversionResult {
  if (!isValidUrineNickelUnit(raw.unit)) {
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

  return calculateUrineNickelConversion({
    value: num,
    unit: raw.unit,
  })
}
