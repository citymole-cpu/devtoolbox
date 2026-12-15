export type VitaminEUnit = 'mg_l' | 'mg_dl' | 'umol_l'

export type VitaminEBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type VitaminEErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum/plasma Vitamin E (alpha-tocopherol, C29H50O2, MW ≈ 430.71 g/mol) conversion basis:
 * - 1 mg/dL = 10 mg/L (exact mass concentration equivalence: 1 mg/L = 0.1 mg/dL)
 * - Standard clinical conversion factor: 1 mg/L ≈ 2.322 µmol/L
 *   (derived from 1000 / 430.71 ≈ 2.321748, rounded to standard 2.322)
 * - 1 mg/dL = 10 mg/L ≈ 23.22 µmol/L
 * - Inverse factor: 1 µmol/L = 1 / 2.322 ≈ 0.430663 mg/L ≈ 0.043066 mg/dL
 */
export const VITAMIN_E_MOLECULAR_WEIGHT = 430.71
export const VITAMIN_E_MG_L_PER_MG_DL = 10
export const VITAMIN_E_MG_DL_PER_MG_L = 0.1
export const VITAMIN_E_UMOL_PER_MG_L = 2.322
export const VITAMIN_E_MG_L_PER_UMOL = 1 / VITAMIN_E_UMOL_PER_MG_L
export const VITAMIN_E_UMOL_PER_MG_DL =
  VITAMIN_E_MG_L_PER_MG_DL * VITAMIN_E_UMOL_PER_MG_L
export const VITAMIN_E_MG_DL_PER_UMOL = 1 / VITAMIN_E_UMOL_PER_MG_DL

export const MIN_VITAMIN_E_MG_L = 0.1
export const MAX_VITAMIN_E_MG_L = 200
export const MIN_VITAMIN_E_MG_DL = 0.01
export const MAX_VITAMIN_E_MG_DL = 20
export const MIN_VITAMIN_E_UMOL_L = 0.2322
export const MAX_VITAMIN_E_UMOL_L = 464.4

export const VITAMIN_E_MARKED_LOW_MAX_MG_L = 3
export const VITAMIN_E_NORMAL_LOW_MG_L = 5
export const VITAMIN_E_NORMAL_HIGH_MG_L = 20
export const VITAMIN_E_MILD_HIGH_MAX_MG_L = 30

export interface VitaminEReferenceRow {
  id: VitaminEBand
  band: VitaminEBand
  mgLRange: string
  mgDlRange: string
  umolLRange: string
}

export const VITAMIN_E_REFERENCE_RANGES: readonly VitaminEReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    mgLRange: '< 3.0 mg/L',
    mgDlRange: '< 0.30 mg/dL',
    umolLRange: '< 6.97 µmol/L',
  },
  {
    id: 'low',
    band: 'low',
    mgLRange: '3.0 – < 5.0 mg/L',
    mgDlRange: '0.30 – < 0.50 mg/dL',
    umolLRange: '6.97 – < 11.61 µmol/L',
  },
  {
    id: 'normal',
    band: 'normal',
    mgLRange: '5.0 – 20.0 mg/L',
    mgDlRange: '0.50 – 2.00 mg/dL',
    umolLRange: '11.61 – 46.44 µmol/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mgLRange: '> 20.0 – 30.0 mg/L',
    mgDlRange: '> 2.00 – 3.00 mg/dL',
    umolLRange: '> 46.44 – 69.66 µmol/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    mgLRange: '> 30.0 mg/L',
    mgDlRange: '> 3.00 mg/dL',
    umolLRange: '> 69.66 µmol/L',
  },
] as const

export interface VitaminEConversionInput {
  value: number
  unit: VitaminEUnit
}

export interface VitaminEConversionRawInput {
  value: string
  unit: string
}

export interface VitaminEConversionData {
  unit: VitaminEUnit
  rawMgL: number
  rawMgDl: number
  rawUmolL: number
  mgL: number
  mgDl: number
  umolL: number
  band: VitaminEBand
  isDeficiencyRisk: boolean
  isBleedingRiskRange: boolean
}

export type VitaminEConversionResult =
  | { ok: true; data: VitaminEConversionData }
  | { ok: false; error: VitaminEErrorCode }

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

export function isValidVitaminEUnit(value: string): value is VitaminEUnit {
  return value === 'mg_l' || value === 'mg_dl' || value === 'umol_l'
}

export function convertVitaminE(
  value: number,
  from: VitaminEUnit,
  to: VitaminEUnit
): number {
  if (from === to) return value

  let mgL: number
  switch (from) {
    case 'mg_l':
      mgL = value
      break
    case 'mg_dl':
      mgL = value * VITAMIN_E_MG_L_PER_MG_DL
      break
    case 'umol_l':
      mgL = value * VITAMIN_E_MG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'mg_l':
      return mgL
    case 'mg_dl':
      return mgL * VITAMIN_E_MG_DL_PER_MG_L
    case 'umol_l':
      return mgL * VITAMIN_E_UMOL_PER_MG_L
  }
}

export function classifyVitaminE(mgL: number): VitaminEBand {
  if (mgL < VITAMIN_E_MARKED_LOW_MAX_MG_L - 1e-9) return 'marked_low'
  if (mgL < VITAMIN_E_NORMAL_LOW_MG_L - 1e-9) return 'low'
  if (mgL <= VITAMIN_E_NORMAL_HIGH_MG_L + 1e-9) return 'normal'
  if (mgL <= VITAMIN_E_MILD_HIGH_MAX_MG_L + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateVitaminEConversion(
  input: VitaminEConversionInput
): VitaminEConversionResult {
  if (!isValidVitaminEUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMgL = convertVitaminE(input.value, input.unit, 'mg_l')

  if (
    rawMgL < MIN_VITAMIN_E_MG_L - 1e-9 ||
    rawMgL > MAX_VITAMIN_E_MG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertVitaminE(input.value, input.unit, 'mg_dl')
  const rawUmolL = convertVitaminE(input.value, input.unit, 'umol_l')
  const band = classifyVitaminE(rawMgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawMgL,
      rawMgDl,
      rawUmolL,
      mgL: roundTo(rawMgL, 2),
      mgDl: roundTo(rawMgDl, 3),
      umolL: roundTo(rawUmolL, 3),
      band,
      isDeficiencyRisk: band === 'marked_low' || band === 'low',
      isBleedingRiskRange: band === 'marked_high',
    },
  }
}

export function parseAndCalculateVitaminE(
  raw: VitaminEConversionRawInput
): VitaminEConversionResult {
  if (!isValidVitaminEUnit(raw.unit)) {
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

  return calculateVitaminEConversion({
    value: num,
    unit: raw.unit,
  })
}
