export type VitaminCUnit = 'mg_l' | 'mg_dl' | 'umol_l'

export type VitaminCBand = 'deficient' | 'low' | 'sufficient' | 'elevated'

export type VitaminCErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Plasma Vitamin C (L-ascorbic acid, C6H8O6, MW ≈ 176.12 g/mol) conversion basis:
 * - 1 mg/dL = 10 mg/L (exact mass concentration equivalence: 1 mg/L = 0.1 mg/dL)
 * - Standard clinical conversion factor: 1 mg/L ≈ 5.678 µmol/L
 *   (derived from 1000 / 176.12 ≈ 5.677947, rounded to standard 5.678)
 * - 1 mg/dL = 10 mg/L ≈ 56.78 µmol/L
 * - Inverse factor: 1 µmol/L = 1 / 5.678 ≈ 0.176118 mg/L ≈ 0.017612 mg/dL
 */
export const VITAMIN_C_MOLECULAR_WEIGHT = 176.12
export const VITAMIN_C_MG_L_PER_MG_DL = 10
export const VITAMIN_C_MG_DL_PER_MG_L = 0.1
export const VITAMIN_C_UMOL_PER_MG_L = 5.678
export const VITAMIN_C_MG_L_PER_UMOL = 1 / VITAMIN_C_UMOL_PER_MG_L
export const VITAMIN_C_UMOL_PER_MG_DL =
  VITAMIN_C_MG_L_PER_MG_DL * VITAMIN_C_UMOL_PER_MG_L
export const VITAMIN_C_MG_DL_PER_UMOL = 1 / VITAMIN_C_UMOL_PER_MG_DL

export const MIN_VITAMIN_C_MG_L = 0.05
export const MAX_VITAMIN_C_MG_L = 500
export const MIN_VITAMIN_C_MG_DL = 0.005
export const MAX_VITAMIN_C_MG_DL = 50
export const MIN_VITAMIN_C_UMOL_L = 0.2839
export const MAX_VITAMIN_C_UMOL_L = 2839

export const VITAMIN_C_DEFICIENT_MAX_MG_L = 2
export const VITAMIN_C_LOW_MAX_MG_L = 4
export const VITAMIN_C_SUFFICIENT_MAX_MG_L = 20

export interface VitaminCReferenceRow {
  id: VitaminCBand
  band: VitaminCBand
  mgLRange: string
  mgDlRange: string
  umolLRange: string
}

export const VITAMIN_C_REFERENCE_RANGES: readonly VitaminCReferenceRow[] = [
  {
    id: 'deficient',
    band: 'deficient',
    mgLRange: '< 2.0 mg/L',
    mgDlRange: '< 0.20 mg/dL',
    umolLRange: '< 11.36 µmol/L',
  },
  {
    id: 'low',
    band: 'low',
    mgLRange: '2.0 – 4.0 mg/L',
    mgDlRange: '0.20 – 0.40 mg/dL',
    umolLRange: '11.36 – 22.71 µmol/L',
  },
  {
    id: 'sufficient',
    band: 'sufficient',
    mgLRange: '> 4.0 – 20.0 mg/L',
    mgDlRange: '> 0.40 – 2.00 mg/dL',
    umolLRange: '> 22.71 – 113.56 µmol/L',
  },
  {
    id: 'elevated',
    band: 'elevated',
    mgLRange: '> 20.0 mg/L',
    mgDlRange: '> 2.00 mg/dL',
    umolLRange: '> 113.56 µmol/L',
  },
] as const

export interface VitaminCConversionInput {
  value: number
  unit: VitaminCUnit
}

export interface VitaminCConversionRawInput {
  value: string
  unit: string
}

export interface VitaminCConversionData {
  unit: VitaminCUnit
  rawMgL: number
  rawMgDl: number
  rawUmolL: number
  mgL: number
  mgDl: number
  umolL: number
  band: VitaminCBand
  isDeficiencyRisk: boolean
  isElevatedRange: boolean
}

export type VitaminCConversionResult =
  | { ok: true; data: VitaminCConversionData }
  | { ok: false; error: VitaminCErrorCode }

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

export function isValidVitaminCUnit(value: string): value is VitaminCUnit {
  return value === 'mg_l' || value === 'mg_dl' || value === 'umol_l'
}

export function convertVitaminC(
  value: number,
  from: VitaminCUnit,
  to: VitaminCUnit
): number {
  if (from === to) return value

  let mgL: number
  switch (from) {
    case 'mg_l':
      mgL = value
      break
    case 'mg_dl':
      mgL = value * VITAMIN_C_MG_L_PER_MG_DL
      break
    case 'umol_l':
      mgL = value * VITAMIN_C_MG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'mg_l':
      return mgL
    case 'mg_dl':
      return mgL / VITAMIN_C_MG_L_PER_MG_DL
    case 'umol_l':
      return mgL * VITAMIN_C_UMOL_PER_MG_L
  }
}

export function classifyVitaminC(mgL: number): VitaminCBand {
  if (mgL < VITAMIN_C_DEFICIENT_MAX_MG_L - 1e-9) return 'deficient'
  if (mgL <= VITAMIN_C_LOW_MAX_MG_L + 1e-9) return 'low'
  if (mgL <= VITAMIN_C_SUFFICIENT_MAX_MG_L + 1e-9) return 'sufficient'
  return 'elevated'
}

export function calculateVitaminCConversion(
  input: VitaminCConversionInput
): VitaminCConversionResult {
  if (!isValidVitaminCUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMgL = convertVitaminC(input.value, input.unit, 'mg_l')

  if (
    rawMgL < MIN_VITAMIN_C_MG_L - 1e-9 ||
    rawMgL > MAX_VITAMIN_C_MG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertVitaminC(input.value, input.unit, 'mg_dl')
  const rawUmolL = convertVitaminC(input.value, input.unit, 'umol_l')
  const band = classifyVitaminC(rawMgL)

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
      isDeficiencyRisk: band === 'deficient' || band === 'low',
      isElevatedRange: band === 'elevated',
    },
  }
}

export function parseAndCalculateVitaminC(
  raw: VitaminCConversionRawInput
): VitaminCConversionResult {
  if (!isValidVitaminCUnit(raw.unit)) {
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

  return calculateVitaminCConversion({
    value: num,
    unit: raw.unit,
  })
}
