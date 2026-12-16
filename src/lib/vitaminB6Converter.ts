export type VitaminB6Unit = 'ng_ml' | 'ug_l' | 'nmol_l'

export type VitaminB6Band = 'deficient' | 'marginal' | 'sufficient' | 'elevated'

export type VitaminB6ErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Plasma Vitamin B6 (Pyridoxal 5'-phosphate, PLP, C8H10NO6P, MW ≈ 247.14 g/mol) conversion basis:
 * - 1 ng/mL = 1 µg/L (exact mass concentration equivalence: 1 ng/mL = 1000 ng/L = 1 µg/L)
 * - Standard clinical conversion factor: 1 ng/mL = 1 µg/L ≈ 4.046 nmol/L
 *   (derived from 1000 / 247.14 ≈ 4.046290, rounded to standard 4.046)
 * - Inverse factor: 1 nmol/L = 1 / 4.046 ≈ 0.247158 ng/mL = 0.247158 µg/L
 */
export const VITAMIN_B6_MOLECULAR_WEIGHT = 247.14
export const VITAMIN_B6_NMOL_PER_NG_ML = 4.046
export const VITAMIN_B6_NG_ML_PER_NMOL = 1 / VITAMIN_B6_NMOL_PER_NG_ML

export const MIN_VITAMIN_B6_NG_ML = 0.1
export const MAX_VITAMIN_B6_NG_ML = 1000
export const MIN_VITAMIN_B6_UG_L = 0.1
export const MAX_VITAMIN_B6_UG_L = 1000
export const MIN_VITAMIN_B6_NMOL_L = 0.4046
export const MAX_VITAMIN_B6_NMOL_L = 4046

export const VITAMIN_B6_DEFICIENT_MAX_NMOL_L = 20
export const VITAMIN_B6_MARGINAL_MAX_NMOL_L = 30
export const VITAMIN_B6_SUFFICIENT_MAX_NMOL_L = 150

export interface VitaminB6ReferenceRow {
  id: VitaminB6Band
  band: VitaminB6Band
  ngMlRange: string
  ugLRange: string
  nmolLRange: string
}

export const VITAMIN_B6_REFERENCE_RANGES: readonly VitaminB6ReferenceRow[] = [
  {
    id: 'deficient',
    band: 'deficient',
    ngMlRange: '< 4.94 ng/mL',
    ugLRange: '< 4.94 µg/L',
    nmolLRange: '< 20.0 nmol/L',
  },
  {
    id: 'marginal',
    band: 'marginal',
    ngMlRange: '4.94 – 7.41 ng/mL',
    ugLRange: '4.94 – 7.41 µg/L',
    nmolLRange: '20.0 – 30.0 nmol/L',
  },
  {
    id: 'sufficient',
    band: 'sufficient',
    ngMlRange: '> 7.41 – 37.07 ng/mL',
    ugLRange: '> 7.41 – 37.07 µg/L',
    nmolLRange: '> 30.0 – 150.0 nmol/L',
  },
  {
    id: 'elevated',
    band: 'elevated',
    ngMlRange: '> 37.07 ng/mL',
    ugLRange: '> 37.07 µg/L',
    nmolLRange: '> 150.0 nmol/L',
  },
] as const

export interface VitaminB6ConversionInput {
  value: number
  unit: VitaminB6Unit
}

export interface VitaminB6ConversionRawInput {
  value: string
  unit: string
}

export interface VitaminB6ConversionData {
  unit: VitaminB6Unit
  rawNgMl: number
  rawUgL: number
  rawNmolL: number
  ngMl: number
  ugL: number
  nmolL: number
  band: VitaminB6Band
  isDeficiencyOrMarginal: boolean
  isElevatedRange: boolean
}

export type VitaminB6ConversionResult =
  | { ok: true; data: VitaminB6ConversionData }
  | { ok: false; error: VitaminB6ErrorCode }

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

export function isValidVitaminB6Unit(value: string): value is VitaminB6Unit {
  return value === 'ng_ml' || value === 'ug_l' || value === 'nmol_l'
}

export function convertVitaminB6(
  value: number,
  from: VitaminB6Unit,
  to: VitaminB6Unit
): number {
  if (from === to) return value

  let ngMl: number
  switch (from) {
    case 'ng_ml':
    case 'ug_l':
      ngMl = value
      break
    case 'nmol_l':
      ngMl = value * VITAMIN_B6_NG_ML_PER_NMOL
      break
  }

  switch (to) {
    case 'ng_ml':
    case 'ug_l':
      return ngMl
    case 'nmol_l':
      return ngMl * VITAMIN_B6_NMOL_PER_NG_ML
  }
}

export function classifyVitaminB6(nmolL: number): VitaminB6Band {
  if (nmolL < VITAMIN_B6_DEFICIENT_MAX_NMOL_L - 1e-9) return 'deficient'
  if (nmolL <= VITAMIN_B6_MARGINAL_MAX_NMOL_L + 1e-9) return 'marginal'
  if (nmolL <= VITAMIN_B6_SUFFICIENT_MAX_NMOL_L + 1e-9) return 'sufficient'
  return 'elevated'
}

export function calculateVitaminB6Conversion(
  input: VitaminB6ConversionInput
): VitaminB6ConversionResult {
  if (!isValidVitaminB6Unit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawNgMl = convertVitaminB6(input.value, input.unit, 'ng_ml')

  if (
    rawNgMl < MIN_VITAMIN_B6_NG_ML - 1e-9 ||
    rawNgMl > MAX_VITAMIN_B6_NG_ML + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgL = convertVitaminB6(input.value, input.unit, 'ug_l')
  const rawNmolL = convertVitaminB6(input.value, input.unit, 'nmol_l')
  const band = classifyVitaminB6(rawNmolL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawNgMl,
      rawUgL,
      rawNmolL,
      ngMl: roundTo(rawNgMl, 2),
      ugL: roundTo(rawUgL, 2),
      nmolL: roundTo(rawNmolL, 2),
      band,
      isDeficiencyOrMarginal: band === 'deficient' || band === 'marginal',
      isElevatedRange: band === 'elevated',
    },
  }
}

export function parseAndCalculateVitaminB6(
  raw: VitaminB6ConversionRawInput
): VitaminB6ConversionResult {
  if (!isValidVitaminB6Unit(raw.unit)) {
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

  return calculateVitaminB6Conversion({
    value: num,
    unit: raw.unit,
  })
}
