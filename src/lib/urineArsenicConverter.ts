export type UrineArsenicUnit = 'ug_l' | 'ug_dl' | 'umol_l'

export type UrineArsenicBand =
  | 'general_typical'
  | 'mild_seafood_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineArsenicErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary arsenic (As) clinical conversion basis:
 * - Arsenic standard atomic weight (As): ≈ 74.92 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1 / 74.92 µmol/L ≈ 0.0133476 µmol/L (commonly ≈ 0.0133 µmol/L)
 * - 1 µg/dL = 10 µg/L = 10 / 74.92 µmol/L ≈ 0.133476 µmol/L (commonly ≈ 0.1335 µmol/L)
 * - 1 µmol/L = 74.92 µg/L = 7.492 µg/dL
 */
export const AS_ATOMIC_WEIGHT = 74.92
export const URINE_ARSENIC_UG_DL_PER_UG_L = 0.1
export const URINE_ARSENIC_UG_L_PER_UG_DL = 10
export const URINE_ARSENIC_UMOL_PER_UG_L = 1 / AS_ATOMIC_WEIGHT
export const URINE_ARSENIC_UG_L_PER_UMOL = AS_ATOMIC_WEIGHT
export const URINE_ARSENIC_UMOL_PER_UG_DL =
  URINE_ARSENIC_UG_L_PER_UG_DL / AS_ATOMIC_WEIGHT
export const URINE_ARSENIC_UG_DL_PER_UMOL =
  AS_ATOMIC_WEIGHT / URINE_ARSENIC_UG_L_PER_UG_DL

export const MIN_URINE_ARSENIC_UG_L = 0.1
export const MAX_URINE_ARSENIC_UG_L = 5000
export const MIN_URINE_ARSENIC_UG_DL = 0.01
export const MAX_URINE_ARSENIC_UG_DL = 500
export const MIN_URINE_ARSENIC_UMOL_L = 0.002
export const MAX_URINE_ARSENIC_UMOL_L = 66.73

/**
 * Common clinical & occupational reference tiers in µg/L for urinary arsenic (As):
 * - < 10.00 µg/L (< 1.000 µg/dL, < 0.1335 µmol/L): Typical unexposed baseline without recent seafood intake
 * - 10.00 – 34.99 µg/L (1.000 – 3.499 µg/dL, 0.1335 – 0.4670 µmol/L): Mildly elevated / often reflects recent seafood (arsenobetaine) while below the 35 µg/L inorganic As + methylated metabolites occupational BEI
 * - 35.00 – 99.99 µg/L (3.500 – 9.999 µg/dL, 0.4672 – 1.3346 µmol/L): Reaches/exceeds common inorganic arsenic + metabolites biological exposure index (35 µg/L); requires speciation (inorganic vs. organic/arsenobetaine), creatinine correction & exposure history
 * - >= 100.00 µg/L (>= 10.000 µg/dL, >= 1.3348 µmol/L): Markedly elevated; investigate drinking water/occupational exposure if not explained by recent seafood, seek medical evaluation, and never self-chelate
 * Note: Total urinary arsenic is heavily elevated by nontoxic arsenobetaine from seafood; reference intervals vary by laboratory, speciation method, and population.
 */
export const URINE_ARSENIC_GENERAL_MAX_UG_L = 10.0
export const URINE_ARSENIC_OCCUPATIONAL_BEI_UG_L = 35.0
export const URINE_ARSENIC_HIGH_MIN_UG_L = 100.0

export interface UrineArsenicReferenceRow {
  id: UrineArsenicBand
  band: UrineArsenicBand
  ugLRange: string
  ugDlRange: string
  umolLRange: string
}

export const URINE_ARSENIC_REFERENCE_RANGES: readonly UrineArsenicReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 10.00 µg/L',
      ugDlRange: '< 1.000 µg/dL',
      umolLRange: '< 0.1335 µmol/L',
    },
    {
      id: 'mild_seafood_watch',
      band: 'mild_seafood_watch',
      ugLRange: '10.00 – 34.99 µg/L',
      ugDlRange: '1.000 – 3.499 µg/dL',
      umolLRange: '0.1335 – 0.4670 µmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '35.00 – 99.99 µg/L',
      ugDlRange: '3.500 – 9.999 µg/dL',
      umolLRange: '0.4672 – 1.3346 µmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 100.00 µg/L',
      ugDlRange: '≥ 10.000 µg/dL',
      umolLRange: '≥ 1.3348 µmol/L',
    },
  ] as const

export interface UrineArsenicConversionInput {
  value: number
  unit: UrineArsenicUnit
}

export interface UrineArsenicConversionRawInput {
  value: string
  unit: string
}

export interface UrineArsenicConversionData {
  unit: UrineArsenicUnit
  rawUgL: number
  rawUgDl: number
  rawUmolL: number
  ugL: number
  ugDl: number
  umolL: number
  band: UrineArsenicBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineArsenicConversionResult =
  | { ok: true; data: UrineArsenicConversionData }
  | { ok: false; error: UrineArsenicErrorCode }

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

export function isValidUrineArsenicUnit(
  value: string
): value is UrineArsenicUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'umol_l'
}

export function convertUrineArsenic(
  value: number,
  from: UrineArsenicUnit,
  to: UrineArsenicUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_ARSENIC_UG_L_PER_UG_DL
      break
    case 'umol_l':
      ugL = value * URINE_ARSENIC_UG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_ARSENIC_UG_DL_PER_UG_L
    case 'umol_l':
      return ugL * URINE_ARSENIC_UMOL_PER_UG_L
  }
}

export function classifyUrineArsenic(ugL: number): UrineArsenicBand {
  if (ugL < URINE_ARSENIC_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_ARSENIC_OCCUPATIONAL_BEI_UG_L - 1e-9) {
    return 'mild_seafood_watch'
  }
  if (ugL < URINE_ARSENIC_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineArsenicConversion(
  input: UrineArsenicConversionInput
): UrineArsenicConversionResult {
  if (!isValidUrineArsenicUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineArsenic(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_ARSENIC_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_ARSENIC_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineArsenic(input.value, input.unit, 'ug_dl')
  const rawUmolL = convertUrineArsenic(input.value, input.unit, 'umol_l')
  const band = classifyUrineArsenic(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawUgDl,
      rawUmolL,
      ugL: roundTo(rawUgL, 2),
      ugDl: roundTo(rawUgDl, 3),
      umolL: roundTo(rawUmolL, 4),
      band,
      isAboveGeneralRef: band !== 'general_typical',
      isOccupationalWatchOrAbove:
        band === 'occupational_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateUrineArsenic(
  raw: UrineArsenicConversionRawInput
): UrineArsenicConversionResult {
  if (!isValidUrineArsenicUnit(raw.unit)) {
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

  return calculateUrineArsenicConversion({
    value: num,
    unit: raw.unit,
  })
}
