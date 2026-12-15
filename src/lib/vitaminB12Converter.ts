export type VitaminB12Unit = 'pg_ml' | 'pmol_l' | 'ng_l'

export type VitaminB12Band = 'deficient' | 'borderline' | 'sufficient'

export type VitaminB12ErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum Vitamin B12 (cyanocobalamin, MW ≈ 1355.37 g/mol) conversion basis:
 * - 1 pg/mL = 1 ng/L (exact mass concentration equivalence: 1 pg/mL = 1000 pg/L = 1 ng/L)
 * - Standard clinical conversion factor: 1 pg/mL = 1 ng/L ≈ 0.738 pmol/L
 *   (derived from 1000 / 1355.37 ≈ 0.737806, rounded to standard 0.738)
 * - Inverse factor: 1 pmol/L = 1 / 0.738 ≈ 1.355014 pg/mL = 1.355014 ng/L
 */
export const VITAMIN_B12_MOLECULAR_WEIGHT = 1355.37
export const VITAMIN_B12_PMOL_PER_PG_ML = 0.738
export const VITAMIN_B12_PG_ML_PER_PMOL = 1 / VITAMIN_B12_PMOL_PER_PG_ML

export const MIN_VITAMIN_B12_PG_ML = 10
export const MAX_VITAMIN_B12_PG_ML = 10000
export const MIN_VITAMIN_B12_NG_L = 10
export const MAX_VITAMIN_B12_NG_L = 10000
export const MIN_VITAMIN_B12_PMOL_L = 7.38
export const MAX_VITAMIN_B12_PMOL_L = 7380

export const VITAMIN_B12_DEFICIENT_MAX_PG_ML = 200
export const VITAMIN_B12_BORDERLINE_MAX_PG_ML = 300
export const VITAMIN_B12_HIGH_SUPP_PG_ML = 950

export interface VitaminB12ReferenceRow {
  id: VitaminB12Band
  band: VitaminB12Band
  pgMlRange: string
  pmolLRange: string
  ngLRange: string
}

export const VITAMIN_B12_REFERENCE_RANGES: readonly VitaminB12ReferenceRow[] = [
  {
    id: 'deficient',
    band: 'deficient',
    pgMlRange: '< 200.0 pg/mL',
    pmolLRange: '< 147.60 pmol/L',
    ngLRange: '< 200.0 ng/L',
  },
  {
    id: 'borderline',
    band: 'borderline',
    pgMlRange: '200.0 – 300.0 pg/mL',
    pmolLRange: '147.60 – 221.40 pmol/L',
    ngLRange: '200.0 – 300.0 ng/L',
  },
  {
    id: 'sufficient',
    band: 'sufficient',
    pgMlRange: '> 300.0 pg/mL',
    pmolLRange: '> 221.40 pmol/L',
    ngLRange: '> 300.0 ng/L',
  },
] as const

export interface VitaminB12ConversionInput {
  value: number
  unit: VitaminB12Unit
}

export interface VitaminB12ConversionRawInput {
  value: string
  unit: string
}

export interface VitaminB12ConversionData {
  unit: VitaminB12Unit
  rawPgMl: number
  rawPmolL: number
  rawNgL: number
  pgMl: number
  pmolL: number
  ngL: number
  band: VitaminB12Band
  needsFunctionalMarkers: boolean
  isHighSupplementationRange: boolean
}

export type VitaminB12ConversionResult =
  | { ok: true; data: VitaminB12ConversionData }
  | { ok: false; error: VitaminB12ErrorCode }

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

export function isValidVitaminB12Unit(value: string): value is VitaminB12Unit {
  return value === 'pg_ml' || value === 'pmol_l' || value === 'ng_l'
}

export function convertVitaminB12(
  value: number,
  from: VitaminB12Unit,
  to: VitaminB12Unit
): number {
  if (from === to) return value

  let pgMl: number
  switch (from) {
    case 'pg_ml':
    case 'ng_l':
      pgMl = value
      break
    case 'pmol_l':
      pgMl = value * VITAMIN_B12_PG_ML_PER_PMOL
      break
  }

  switch (to) {
    case 'pg_ml':
    case 'ng_l':
      return pgMl
    case 'pmol_l':
      return pgMl * VITAMIN_B12_PMOL_PER_PG_ML
  }
}

export function classifyVitaminB12(pgMl: number): VitaminB12Band {
  if (pgMl < VITAMIN_B12_DEFICIENT_MAX_PG_ML - 1e-9) return 'deficient'
  if (pgMl <= VITAMIN_B12_BORDERLINE_MAX_PG_ML + 1e-9) return 'borderline'
  return 'sufficient'
}

export function calculateVitaminB12Conversion(
  input: VitaminB12ConversionInput
): VitaminB12ConversionResult {
  if (!isValidVitaminB12Unit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawPgMl = convertVitaminB12(input.value, input.unit, 'pg_ml')

  if (
    rawPgMl < MIN_VITAMIN_B12_PG_ML - 1e-9 ||
    rawPgMl > MAX_VITAMIN_B12_PG_ML + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawPmolL = convertVitaminB12(input.value, input.unit, 'pmol_l')
  const rawNgL = convertVitaminB12(input.value, input.unit, 'ng_l')
  const band = classifyVitaminB12(rawPgMl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawPgMl,
      rawPmolL,
      rawNgL,
      pgMl: roundTo(rawPgMl, 1),
      pmolL: roundTo(rawPmolL, 2),
      ngL: roundTo(rawNgL, 1),
      band,
      needsFunctionalMarkers: band === 'deficient' || band === 'borderline',
      isHighSupplementationRange: rawPgMl > VITAMIN_B12_HIGH_SUPP_PG_ML + 1e-9,
    },
  }
}

export function parseAndCalculateVitaminB12(
  raw: VitaminB12ConversionRawInput
): VitaminB12ConversionResult {
  if (!isValidVitaminB12Unit(raw.unit)) {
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

  return calculateVitaminB12Conversion({
    value: num,
    unit: raw.unit,
  })
}
