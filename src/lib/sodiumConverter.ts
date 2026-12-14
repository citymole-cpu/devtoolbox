export type SodiumUnit = 'mmol_l' | 'meq_l' | 'mg_dl'

export type SodiumBand =
  | 'severe_low'
  | 'moderate_low'
  | 'mild_low'
  | 'normal'
  | 'mild_high'
  | 'moderate_high'
  | 'severe_high'

export type SodiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum sodium clinical conversion basis (Na⁺ atomic weight ≈ 22.99 g/mol, valence +1):
 * - Monovalent ion: 1 mmol/L = 1 mEq/L
 * - Standard clinical factor: 1 mmol/L ≈ 2.30 mg/dL (rounded from 22.99 / 10 = 2.299)
 * - Inverse factor: 1 mg/dL = 1 / 2.30 mmol/L ≈ 0.4348 mmol/L
 */
export const SODIUM_MEQ_PER_MMOL = 1
export const SODIUM_MG_DL_PER_MMOL = 2.3
export const SODIUM_MMOL_PER_MG_DL = 1 / SODIUM_MG_DL_PER_MMOL

export const MIN_SODIUM_MMOL_L = 80
export const MAX_SODIUM_MMOL_L = 220
export const MIN_SODIUM_MEQ_L = 80
export const MAX_SODIUM_MEQ_L = 220
export const MIN_SODIUM_MG_DL = 184
export const MAX_SODIUM_MG_DL = 506

export const SODIUM_SEVERE_LOW_MAX_MMOL = 120
export const SODIUM_MODERATE_LOW_MAX_MMOL = 130
export const SODIUM_NORMAL_LOW_MMOL = 136
export const SODIUM_NORMAL_HIGH_MMOL = 145
export const SODIUM_MILD_HIGH_MAX_MMOL = 150
export const SODIUM_MODERATE_HIGH_MAX_MMOL = 160

export interface SodiumReferenceRow {
  id: SodiumBand
  band: SodiumBand
  mmolLRange: string
  meqLRange: string
  mgDlRange: string
}

export const SODIUM_REFERENCE_RANGES: readonly SodiumReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mmolLRange: '< 120 mmol/L',
    meqLRange: '< 120 mEq/L',
    mgDlRange: '< 276.00 mg/dL',
  },
  {
    id: 'moderate_low',
    band: 'moderate_low',
    mmolLRange: '120 – 129 mmol/L',
    meqLRange: '120 – 129 mEq/L',
    mgDlRange: '276.00 – 298.99 mg/dL',
  },
  {
    id: 'mild_low',
    band: 'mild_low',
    mmolLRange: '130 – 135 mmol/L',
    meqLRange: '130 – 135 mEq/L',
    mgDlRange: '299.00 – 312.79 mg/dL',
  },
  {
    id: 'normal',
    band: 'normal',
    mmolLRange: '136 – 145 mmol/L',
    meqLRange: '136 – 145 mEq/L',
    mgDlRange: '312.80 – 333.50 mg/dL',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mmolLRange: '146 – 149 mmol/L',
    meqLRange: '146 – 149 mEq/L',
    mgDlRange: '333.51 – 344.99 mg/dL',
  },
  {
    id: 'moderate_high',
    band: 'moderate_high',
    mmolLRange: '150 – 159 mmol/L',
    meqLRange: '150 – 159 mEq/L',
    mgDlRange: '345.00 – 367.99 mg/dL',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mmolLRange: '≥ 160 mmol/L',
    meqLRange: '≥ 160 mEq/L',
    mgDlRange: '≥ 368.00 mg/dL',
  },
] as const

export interface SodiumConversionInput {
  value: number
  unit: SodiumUnit
}

export interface SodiumConversionRawInput {
  value: string
  unit: string
}

export interface SodiumConversionData {
  unit: SodiumUnit
  rawMmolL: number
  rawMeqL: number
  rawMgDl: number
  mmolL: number
  meqL: number
  mgDl: number
  band: SodiumBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type SodiumConversionResult =
  | { ok: true; data: SodiumConversionData }
  | { ok: false; error: SodiumErrorCode }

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

export function isValidSodiumUnit(value: string): value is SodiumUnit {
  return value === 'mmol_l' || value === 'meq_l' || value === 'mg_dl'
}

export function convertSodium(
  value: number,
  from: SodiumUnit,
  to: SodiumUnit
): number {
  if (from === to) return value

  let mmolL: number
  switch (from) {
    case 'mmol_l':
      mmolL = value
      break
    case 'meq_l':
      mmolL = value / SODIUM_MEQ_PER_MMOL
      break
    case 'mg_dl':
      mmolL = value / SODIUM_MG_DL_PER_MMOL
      break
  }

  switch (to) {
    case 'mmol_l':
      return mmolL
    case 'meq_l':
      return mmolL * SODIUM_MEQ_PER_MMOL
    case 'mg_dl':
      return mmolL * SODIUM_MG_DL_PER_MMOL
  }
}

export function classifySodium(mmolL: number): SodiumBand {
  if (mmolL < SODIUM_SEVERE_LOW_MAX_MMOL - 1e-9) return 'severe_low'
  if (mmolL < SODIUM_MODERATE_LOW_MAX_MMOL - 1e-9) return 'moderate_low'
  if (mmolL < SODIUM_NORMAL_LOW_MMOL - 1e-9) return 'mild_low'
  if (mmolL <= SODIUM_NORMAL_HIGH_MMOL + 1e-9) return 'normal'
  if (mmolL < SODIUM_MILD_HIGH_MAX_MMOL - 1e-9) return 'mild_high'
  if (mmolL < SODIUM_MODERATE_HIGH_MAX_MMOL - 1e-9) return 'moderate_high'
  return 'severe_high'
}

export function calculateSodiumConversion(
  input: SodiumConversionInput
): SodiumConversionResult {
  if (!isValidSodiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMmolL = convertSodium(input.value, input.unit, 'mmol_l')

  if (
    rawMmolL < MIN_SODIUM_MMOL_L - 1e-9 ||
    rawMmolL > MAX_SODIUM_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMeqL = convertSodium(input.value, input.unit, 'meq_l')
  const rawMgDl = convertSodium(input.value, input.unit, 'mg_dl')
  const band = classifySodium(rawMmolL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawMmolL,
      rawMeqL,
      rawMgDl,
      mmolL: roundTo(rawMmolL, 2),
      meqL: roundTo(rawMeqL, 2),
      mgDl: roundTo(rawMgDl, 2),
      band,
      isCriticalRisk:
        band === 'severe_low' ||
        band === 'moderate_low' ||
        band === 'moderate_high' ||
        band === 'severe_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculateSodium(
  raw: SodiumConversionRawInput
): SodiumConversionResult {
  if (!isValidSodiumUnit(raw.unit)) {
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

  return calculateSodiumConversion({
    value: num,
    unit: raw.unit,
  })
}
