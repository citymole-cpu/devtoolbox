export type UrineMercuryUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineMercuryBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineMercuryErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary total mercury (Hg) clinical conversion basis:
 * - Mercury standard atomic weight (Hg): 200.59 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 200.59 nmol/L ≈ 4.9853 nmol/L (commonly ≈ 4.99 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 200.59 nmol/L ≈ 49.8529 nmol/L (commonly ≈ 49.85 nmol/L)
 * - 1 nmol/L = 200.59 / 1000 µg/L = 0.20059 µg/L = 0.020059 µg/dL
 */
export const HG_ATOMIC_WEIGHT = 200.59
export const URINE_MERCURY_UG_DL_PER_UG_L = 0.1
export const URINE_MERCURY_UG_L_PER_UG_DL = 10
export const URINE_MERCURY_NMOL_PER_UG_L = 1000 / HG_ATOMIC_WEIGHT
export const URINE_MERCURY_UG_L_PER_NMOL = HG_ATOMIC_WEIGHT / 1000
export const URINE_MERCURY_NMOL_PER_UG_DL =
  (URINE_MERCURY_UG_L_PER_UG_DL * 1000) / HG_ATOMIC_WEIGHT
export const URINE_MERCURY_UG_DL_PER_NMOL =
  HG_ATOMIC_WEIGHT / (URINE_MERCURY_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_MERCURY_UG_L = 0.05
export const MAX_URINE_MERCURY_UG_L = 1000
export const MIN_URINE_MERCURY_UG_DL = 0.005
export const MAX_URINE_MERCURY_UG_DL = 100
export const MIN_URINE_MERCURY_NMOL_L = 0.25
export const MAX_URINE_MERCURY_NMOL_L = 4985.29

/**
 * Common clinical & occupational reference tiers in µg/L for urinary mercury (Hg):
 * - < 5.00 µg/L (< 0.500 µg/dL, < 24.93 nmol/L): Typical unexposed general population range (some labs cite < 4–5 µg/L or < 10 µg/L)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 24.93 – 99.66 nmol/L): Mildly elevated / exposure watch tier (evaluate hydration with creatinine correction & review minor product/amalgam contact; below common ~20 µg/L occupational BEI)
 * - 20.00 – 49.99 µg/L (2.000 – 4.999 µg/dL, 99.71 – 249.21 nmol/L): Reaches/exceeds common occupational biological threshold (~20 µg/L or ~20 µg/g Cr); investigate workplace & mercury-containing products, assess with creatinine correction, and seek medical review
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 249.26 nmol/L): Markedly elevated alert tier; prompt exposure source removal & clinical evaluation (renal/neurological); never self-chelate
 * Note: Urinary mercury primarily reflects inorganic or elemental mercury exposure; methylmercury from fish is poorly excreted in urine and is better assessed via blood or hair mercury. Reference intervals vary by laboratory and population.
 */
export const URINE_MERCURY_GENERAL_MAX_UG_L = 5.0
export const URINE_MERCURY_OCCUPATIONAL_WATCH_MIN_UG_L = 20.0
export const URINE_MERCURY_HIGH_MIN_UG_L = 50.0

export interface UrineMercuryReferenceRow {
  id: UrineMercuryBand
  band: UrineMercuryBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_MERCURY_REFERENCE_RANGES: readonly UrineMercuryReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 5.00 µg/L',
      ugDlRange: '< 0.500 µg/dL',
      nmolLRange: '< 24.93 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '24.93 – 99.66 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '20.00 – 49.99 µg/L',
      ugDlRange: '2.000 – 4.999 µg/dL',
      nmolLRange: '99.71 – 249.21 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 249.26 nmol/L',
    },
  ] as const

export interface UrineMercuryConversionInput {
  value: number
  unit: UrineMercuryUnit
}

export interface UrineMercuryConversionRawInput {
  value: string
  unit: string
}

export interface UrineMercuryConversionData {
  unit: UrineMercuryUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineMercuryBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineMercuryConversionResult =
  | { ok: true; data: UrineMercuryConversionData }
  | { ok: false; error: UrineMercuryErrorCode }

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

export function isValidUrineMercuryUnit(
  value: string
): value is UrineMercuryUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineMercury(
  value: number,
  from: UrineMercuryUnit,
  to: UrineMercuryUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_MERCURY_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_MERCURY_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_MERCURY_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_MERCURY_NMOL_PER_UG_L
  }
}

export function classifyUrineMercury(ugL: number): UrineMercuryBand {
  if (ugL < URINE_MERCURY_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_MERCURY_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_MERCURY_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineMercuryConversion(
  input: UrineMercuryConversionInput
): UrineMercuryConversionResult {
  if (!isValidUrineMercuryUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineMercury(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_MERCURY_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_MERCURY_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineMercury(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineMercury(input.value, input.unit, 'nmol_l')
  const band = classifyUrineMercury(rawUgL)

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

export function parseAndCalculateUrineMercury(
  raw: UrineMercuryConversionRawInput
): UrineMercuryConversionResult {
  if (!isValidUrineMercuryUnit(raw.unit)) {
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

  return calculateUrineMercuryConversion({
    value: num,
    unit: raw.unit,
  })
}
