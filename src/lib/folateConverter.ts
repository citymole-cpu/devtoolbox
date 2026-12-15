export type FolateUnit = 'ng_ml' | 'nmol_l' | 'ug_l'

export type FolateBand = 'deficient' | 'borderline' | 'sufficient'

export type FolateErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum Folate (folic acid, C19H19N7O6, MW ≈ 441.4 g/mol) conversion basis:
 * - 1 ng/mL = 1 µg/L (exact mass concentration equivalence: 1 ng/mL = 1000 ng/L = 1 µg/L)
 * - Standard clinical conversion factor: 1 ng/mL = 1 µg/L ≈ 2.266 nmol/L
 *   (derived from 1000 / 441.4 ≈ 2.265519, rounded to standard 2.266)
 * - Inverse factor: 1 nmol/L = 1 / 2.266 ≈ 0.441306 ng/mL = 0.441306 µg/L
 */
export const FOLATE_MOLECULAR_WEIGHT = 441.4
export const FOLATE_NMOL_PER_NG_ML = 2.266
export const FOLATE_NG_ML_PER_NMOL = 1 / FOLATE_NMOL_PER_NG_ML

export const MIN_FOLATE_NG_ML = 0.1
export const MAX_FOLATE_NG_ML = 500
export const MIN_FOLATE_UG_L = 0.1
export const MAX_FOLATE_UG_L = 500
export const MIN_FOLATE_NMOL_L = 0.2266
export const MAX_FOLATE_NMOL_L = 1133

export const FOLATE_DEFICIENT_MAX_NG_ML = 3
export const FOLATE_BORDERLINE_MAX_NG_ML = 4.5
export const FOLATE_HIGH_SUPP_NG_ML = 20

export interface FolateReferenceRow {
  id: FolateBand
  band: FolateBand
  ngMlRange: string
  nmolLRange: string
  ugLRange: string
}

export const FOLATE_REFERENCE_RANGES: readonly FolateReferenceRow[] = [
  {
    id: 'deficient',
    band: 'deficient',
    ngMlRange: '< 3.00 ng/mL',
    nmolLRange: '< 6.80 nmol/L',
    ugLRange: '< 3.00 µg/L',
  },
  {
    id: 'borderline',
    band: 'borderline',
    ngMlRange: '3.00 – 4.50 ng/mL',
    nmolLRange: '6.80 – 10.20 nmol/L',
    ugLRange: '3.00 – 4.50 µg/L',
  },
  {
    id: 'sufficient',
    band: 'sufficient',
    ngMlRange: '> 4.50 ng/mL',
    nmolLRange: '> 10.20 nmol/L',
    ugLRange: '> 4.50 µg/L',
  },
] as const

export interface FolateConversionInput {
  value: number
  unit: FolateUnit
}

export interface FolateConversionRawInput {
  value: string
  unit: string
}

export interface FolateConversionData {
  unit: FolateUnit
  rawNgMl: number
  rawNmolL: number
  rawUgL: number
  ngMl: number
  nmolL: number
  ugL: number
  band: FolateBand
  isHighSupplementationRange: boolean
}

export type FolateConversionResult =
  | { ok: true; data: FolateConversionData }
  | { ok: false; error: FolateErrorCode }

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

export function isValidFolateUnit(value: string): value is FolateUnit {
  return value === 'ng_ml' || value === 'nmol_l' || value === 'ug_l'
}

export function convertFolate(
  value: number,
  from: FolateUnit,
  to: FolateUnit
): number {
  if (from === to) return value

  let ngMl: number
  switch (from) {
    case 'ng_ml':
    case 'ug_l':
      ngMl = value
      break
    case 'nmol_l':
      ngMl = value * FOLATE_NG_ML_PER_NMOL
      break
  }

  switch (to) {
    case 'ng_ml':
    case 'ug_l':
      return ngMl
    case 'nmol_l':
      return ngMl * FOLATE_NMOL_PER_NG_ML
  }
}

export function classifyFolate(ngMl: number): FolateBand {
  if (ngMl < FOLATE_DEFICIENT_MAX_NG_ML - 1e-9) return 'deficient'
  if (ngMl <= FOLATE_BORDERLINE_MAX_NG_ML + 1e-9) return 'borderline'
  return 'sufficient'
}

export function calculateFolateConversion(
  input: FolateConversionInput
): FolateConversionResult {
  if (!isValidFolateUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawNgMl = convertFolate(input.value, input.unit, 'ng_ml')

  if (
    rawNgMl < MIN_FOLATE_NG_ML - 1e-9 ||
    rawNgMl > MAX_FOLATE_NG_ML + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawNmolL = convertFolate(input.value, input.unit, 'nmol_l')
  const rawUgL = convertFolate(input.value, input.unit, 'ug_l')
  const band = classifyFolate(rawNgMl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawNgMl,
      rawNmolL,
      rawUgL,
      ngMl: roundTo(rawNgMl, 2),
      nmolL: roundTo(rawNmolL, 2),
      ugL: roundTo(rawUgL, 2),
      band,
      isHighSupplementationRange: rawNgMl > FOLATE_HIGH_SUPP_NG_ML + 1e-9,
    },
  }
}

export function parseAndCalculateFolate(
  raw: FolateConversionRawInput
): FolateConversionResult {
  if (!isValidFolateUnit(raw.unit)) {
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

  return calculateFolateConversion({
    value: num,
    unit: raw.unit,
  })
}
