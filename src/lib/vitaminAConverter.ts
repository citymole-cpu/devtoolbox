export type VitaminAUnit = 'ug_dl' | 'ug_l' | 'umol_l'

export type VitaminABand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type VitaminAErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum/plasma Vitamin A (retinol, C20H30O, MW ≈ 286.45 g/mol) conversion basis:
 * - 1 µg/dL = 10 µg/L (exact mass concentration equivalence: 1 µg/L = 0.1 µg/dL)
 * - Standard clinical conversion factor:
 *   - 1 µg/L ≈ 0.00349 µmol/L (derived from 1 / 286.45 ≈ 0.00349101, rounded to 0.00349)
 *   - 1 µg/dL = 10 µg/L ≈ 0.0349 µmol/L (derived from 10 / 286.45 ≈ 0.0349101, rounded to 0.0349)
 * - Inverse factors:
 *   - 1 µmol/L = 1 / 0.0349 ≈ 28.653295 µg/dL ≈ 286.532951 µg/L
 */
export const VITAMIN_A_MOLECULAR_WEIGHT = 286.45
export const VITAMIN_A_UG_L_PER_UG_DL = 10
export const VITAMIN_A_UG_DL_PER_UG_L = 0.1
export const VITAMIN_A_UMOL_PER_UG_L = 0.00349
export const VITAMIN_A_UMOL_PER_UG_DL = 0.0349
export const VITAMIN_A_UG_L_PER_UMOL = 1 / VITAMIN_A_UMOL_PER_UG_L
export const VITAMIN_A_UG_DL_PER_UMOL = 1 / VITAMIN_A_UMOL_PER_UG_DL

export const MIN_VITAMIN_A_UG_DL = 0.5
export const MAX_VITAMIN_A_UG_DL = 500
export const MIN_VITAMIN_A_UG_L = 5
export const MAX_VITAMIN_A_UG_L = 5000
export const MIN_VITAMIN_A_UMOL_L = 0.01745
export const MAX_VITAMIN_A_UMOL_L = 17.45

export const VITAMIN_A_MARKED_LOW_MAX_UG_DL = 10
export const VITAMIN_A_NORMAL_LOW_UG_DL = 20
export const VITAMIN_A_NORMAL_HIGH_UG_DL = 60
export const VITAMIN_A_MILD_HIGH_MAX_UG_DL = 100

export interface VitaminAReferenceRow {
  id: VitaminABand
  band: VitaminABand
  ugDlRange: string
  ugLRange: string
  umolLRange: string
}

export const VITAMIN_A_REFERENCE_RANGES: readonly VitaminAReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugDlRange: '< 10.0 µg/dL',
    ugLRange: '< 100 µg/L',
    umolLRange: '< 0.349 µmol/L',
  },
  {
    id: 'low',
    band: 'low',
    ugDlRange: '10.0 – < 20.0 µg/dL',
    ugLRange: '100 – < 200 µg/L',
    umolLRange: '0.349 – < 0.698 µmol/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugDlRange: '20.0 – 60.0 µg/dL',
    ugLRange: '200 – 600 µg/L',
    umolLRange: '0.698 – 2.094 µmol/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugDlRange: '> 60.0 – 100.0 µg/dL',
    ugLRange: '> 600 – 1000 µg/L',
    umolLRange: '> 2.094 – 3.490 µmol/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugDlRange: '> 100.0 µg/dL',
    ugLRange: '> 1000 µg/L',
    umolLRange: '> 3.490 µmol/L',
  },
] as const

export interface VitaminAConversionInput {
  value: number
  unit: VitaminAUnit
}

export interface VitaminAConversionRawInput {
  value: string
  unit: string
}

export interface VitaminAConversionData {
  unit: VitaminAUnit
  rawUgDl: number
  rawUgL: number
  rawUmolL: number
  ugDl: number
  ugL: number
  umolL: number
  band: VitaminABand
  isDeficiencyRisk: boolean
  isExcessRiskRange: boolean
}

export type VitaminAConversionResult =
  | { ok: true; data: VitaminAConversionData }
  | { ok: false; error: VitaminAErrorCode }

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

export function isValidVitaminAUnit(value: string): value is VitaminAUnit {
  return value === 'ug_dl' || value === 'ug_l' || value === 'umol_l'
}

export function convertVitaminA(
  value: number,
  from: VitaminAUnit,
  to: VitaminAUnit
): number {
  if (from === to) return value

  let ugDl: number
  switch (from) {
    case 'ug_dl':
      ugDl = value
      break
    case 'ug_l':
      ugDl = value * VITAMIN_A_UG_DL_PER_UG_L
      break
    case 'umol_l':
      ugDl = value * VITAMIN_A_UG_DL_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_dl':
      return ugDl
    case 'ug_l':
      return ugDl * VITAMIN_A_UG_L_PER_UG_DL
    case 'umol_l':
      return ugDl * VITAMIN_A_UMOL_PER_UG_DL
  }
}

export function classifyVitaminA(ugDl: number): VitaminABand {
  if (ugDl < VITAMIN_A_MARKED_LOW_MAX_UG_DL - 1e-9) return 'marked_low'
  if (ugDl < VITAMIN_A_NORMAL_LOW_UG_DL - 1e-9) return 'low'
  if (ugDl <= VITAMIN_A_NORMAL_HIGH_UG_DL + 1e-9) return 'normal'
  if (ugDl <= VITAMIN_A_MILD_HIGH_MAX_UG_DL + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateVitaminAConversion(
  input: VitaminAConversionInput
): VitaminAConversionResult {
  if (!isValidVitaminAUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgDl = convertVitaminA(input.value, input.unit, 'ug_dl')

  if (
    rawUgDl < MIN_VITAMIN_A_UG_DL - 1e-9 ||
    rawUgDl > MAX_VITAMIN_A_UG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgL = convertVitaminA(input.value, input.unit, 'ug_l')
  const rawUmolL = convertVitaminA(input.value, input.unit, 'umol_l')
  const band = classifyVitaminA(rawUgDl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgDl,
      rawUgL,
      rawUmolL,
      ugDl: roundTo(rawUgDl, 2),
      ugL: roundTo(rawUgL, 1),
      umolL: roundTo(rawUmolL, 4),
      band,
      isDeficiencyRisk: band === 'marked_low' || band === 'low',
      isExcessRiskRange: band === 'marked_high',
    },
  }
}

export function parseAndCalculateVitaminA(
  raw: VitaminAConversionRawInput
): VitaminAConversionResult {
  if (!isValidVitaminAUnit(raw.unit)) {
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

  return calculateVitaminAConversion({
    value: num,
    unit: raw.unit,
  })
}
