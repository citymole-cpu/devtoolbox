export type MagnesiumUnit = 'mg_dl' | 'mmol_l' | 'meq_l'

export type MagnesiumBand =
  | 'severe_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'moderate_high'
  | 'severe_high'

export type MagnesiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum magnesium clinical conversion basis (Mg atomic weight ≈ 24.305 g/mol, valence +2 / Mg²⁺):
 * - Divalent ion: 1 mmol/L = 2 mEq/L
 * - Standard atomic-weight factor: 1 mmol/L = 2.4305 mg/dL (24.305 / 10)
 * - Inverse factor: 1 mg/dL = 10 / 24.305 mmol/L ≈ 0.411438 mmol/L (≈ 0.411 mmol/L)
 * - mEq/L per mg/dL: 20 / 24.305 ≈ 0.822876 mEq/L (≈ 0.823 mEq/L)
 */
export const MAGNESIUM_ATOMIC_WEIGHT = 24.305
export const MAGNESIUM_MG_DL_PER_MMOL = MAGNESIUM_ATOMIC_WEIGHT / 10
export const MAGNESIUM_MMOL_PER_MG_DL = 10 / MAGNESIUM_ATOMIC_WEIGHT
export const MAGNESIUM_MEQ_PER_MMOL = 2
export const MAGNESIUM_MEQ_PER_MG_DL =
  MAGNESIUM_MEQ_PER_MMOL * MAGNESIUM_MMOL_PER_MG_DL

export const MIN_MAGNESIUM_MMOL_L = 0.1
export const MAX_MAGNESIUM_MMOL_L = 10
export const MIN_MAGNESIUM_MEQ_L = 0.2
export const MAX_MAGNESIUM_MEQ_L = 20
export const MIN_MAGNESIUM_MG_DL = 0.25
export const MAX_MAGNESIUM_MG_DL = 24.3

export const MAGNESIUM_SEVERE_LOW_MAX_MMOL = 0.5
export const MAGNESIUM_NORMAL_LOW_MMOL = 0.7
export const MAGNESIUM_NORMAL_HIGH_MMOL = 1.0
export const MAGNESIUM_MILD_HIGH_MAX_MMOL = 1.5
export const MAGNESIUM_MODERATE_HIGH_MAX_MMOL = 2.5

export interface MagnesiumReferenceRow {
  id: MagnesiumBand
  band: MagnesiumBand
  mmolLRange: string
  mgDlRange: string
  meqLRange: string
}

export const MAGNESIUM_REFERENCE_RANGES: readonly MagnesiumReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mmolLRange: '< 0.50 mmol/L',
    mgDlRange: '< 1.22 mg/dL',
    meqLRange: '< 1.00 mEq/L',
  },
  {
    id: 'low',
    band: 'low',
    mmolLRange: '0.50 – 0.69 mmol/L',
    mgDlRange: '1.22 – 1.69 mg/dL',
    meqLRange: '1.00 – 1.39 mEq/L',
  },
  {
    id: 'normal',
    band: 'normal',
    mmolLRange: '0.70 – 1.00 mmol/L',
    mgDlRange: '1.70 – 2.43 mg/dL',
    meqLRange: '1.40 – 2.00 mEq/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mmolLRange: '1.01 – 1.49 mmol/L',
    mgDlRange: '2.44 – 3.64 mg/dL',
    meqLRange: '2.01 – 2.99 mEq/L',
  },
  {
    id: 'moderate_high',
    band: 'moderate_high',
    mmolLRange: '1.50 – 2.49 mmol/L',
    mgDlRange: '3.65 – 6.07 mg/dL',
    meqLRange: '3.00 – 4.99 mEq/L',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mmolLRange: '≥ 2.50 mmol/L',
    mgDlRange: '≥ 6.08 mg/dL',
    meqLRange: '≥ 5.00 mEq/L',
  },
] as const

export interface MagnesiumConversionInput {
  value: number
  unit: MagnesiumUnit
}

export interface MagnesiumConversionRawInput {
  value: string
  unit: string
}

export interface MagnesiumConversionData {
  unit: MagnesiumUnit
  rawMgDl: number
  rawMmolL: number
  rawMeqL: number
  mgDl: number
  mmolL: number
  meqL: number
  band: MagnesiumBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type MagnesiumConversionResult =
  | { ok: true; data: MagnesiumConversionData }
  | { ok: false; error: MagnesiumErrorCode }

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

export function isValidMagnesiumUnit(value: string): value is MagnesiumUnit {
  return value === 'mg_dl' || value === 'mmol_l' || value === 'meq_l'
}

export function convertMagnesium(
  value: number,
  from: MagnesiumUnit,
  to: MagnesiumUnit
): number {
  if (from === to) return value

  let mmolL: number
  switch (from) {
    case 'mg_dl':
      mmolL = value * MAGNESIUM_MMOL_PER_MG_DL
      break
    case 'mmol_l':
      mmolL = value
      break
    case 'meq_l':
      mmolL = value / MAGNESIUM_MEQ_PER_MMOL
      break
  }

  switch (to) {
    case 'mg_dl':
      return mmolL * MAGNESIUM_MG_DL_PER_MMOL
    case 'mmol_l':
      return mmolL
    case 'meq_l':
      return mmolL * MAGNESIUM_MEQ_PER_MMOL
  }
}

export function classifyMagnesium(mmolL: number): MagnesiumBand {
  if (mmolL < MAGNESIUM_SEVERE_LOW_MAX_MMOL - 1e-9) return 'severe_low'
  if (mmolL < MAGNESIUM_NORMAL_LOW_MMOL - 1e-9) return 'low'
  if (mmolL <= MAGNESIUM_NORMAL_HIGH_MMOL + 1e-9) return 'normal'
  if (mmolL < MAGNESIUM_MILD_HIGH_MAX_MMOL - 1e-9) return 'mild_high'
  if (mmolL < MAGNESIUM_MODERATE_HIGH_MAX_MMOL - 1e-9) return 'moderate_high'
  return 'severe_high'
}

export function calculateMagnesiumConversion(
  input: MagnesiumConversionInput
): MagnesiumConversionResult {
  if (!isValidMagnesiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMmolL = convertMagnesium(input.value, input.unit, 'mmol_l')

  if (
    rawMmolL < MIN_MAGNESIUM_MMOL_L - 1e-9 ||
    rawMmolL > MAX_MAGNESIUM_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertMagnesium(input.value, input.unit, 'mg_dl')
  const rawMeqL = convertMagnesium(input.value, input.unit, 'meq_l')
  const band = classifyMagnesium(rawMmolL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawMgDl,
      rawMmolL,
      rawMeqL,
      mgDl: roundTo(rawMgDl, 2),
      mmolL: roundTo(rawMmolL, 2),
      meqL: roundTo(rawMeqL, 2),
      band,
      isCriticalRisk:
        band === 'severe_low' ||
        band === 'moderate_high' ||
        band === 'severe_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculateMagnesium(
  raw: MagnesiumConversionRawInput
): MagnesiumConversionResult {
  if (!isValidMagnesiumUnit(raw.unit)) {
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

  return calculateMagnesiumConversion({
    value: num,
    unit: raw.unit,
  })
}
