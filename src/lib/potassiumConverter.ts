export type PotassiumUnit = 'mmol_l' | 'meq_l' | 'mg_dl'

export type PotassiumBand =
  | 'severe_low'
  | 'moderate_low'
  | 'mild_low'
  | 'normal'
  | 'mild_high'
  | 'moderate_high'
  | 'severe_high'

export type PotassiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum potassium clinical conversion basis (K⁺ atomic weight ≈ 39.10 g/mol, valence +1):
 * - Monovalent ion: 1 mmol/L = 1 mEq/L
 * - Standard clinical factor: 1 mmol/L ≈ 3.91 mg/dL (39.10 / 10 = 3.91)
 * - Inverse factor: 1 mg/dL = 1 / 3.91 mmol/L ≈ 0.2558 mmol/L
 */
export const POTASSIUM_MEQ_PER_MMOL = 1
export const POTASSIUM_MG_DL_PER_MMOL = 3.91
export const POTASSIUM_MMOL_PER_MG_DL = 1 / POTASSIUM_MG_DL_PER_MMOL

export const MIN_POTASSIUM_MMOL_L = 0.5
export const MAX_POTASSIUM_MMOL_L = 15
export const MIN_POTASSIUM_MEQ_L = 0.5
export const MAX_POTASSIUM_MEQ_L = 15
export const MIN_POTASSIUM_MG_DL = 1.96
export const MAX_POTASSIUM_MG_DL = 58.65

export const POTASSIUM_SEVERE_LOW_MAX_MMOL = 2.5
export const POTASSIUM_MODERATE_LOW_MAX_MMOL = 3.0
export const POTASSIUM_NORMAL_LOW_MMOL = 3.5
export const POTASSIUM_NORMAL_HIGH_MMOL = 5.0
export const POTASSIUM_MILD_HIGH_MAX_MMOL = 6.0
export const POTASSIUM_MODERATE_HIGH_MAX_MMOL = 6.5

export interface PotassiumReferenceRow {
  id: PotassiumBand
  band: PotassiumBand
  mmolLRange: string
  meqLRange: string
  mgDlRange: string
}

export const POTASSIUM_REFERENCE_RANGES: readonly PotassiumReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mmolLRange: '< 2.5 mmol/L',
    meqLRange: '< 2.5 mEq/L',
    mgDlRange: '< 9.78 mg/dL',
  },
  {
    id: 'moderate_low',
    band: 'moderate_low',
    mmolLRange: '2.5 – 2.9 mmol/L',
    meqLRange: '2.5 – 2.9 mEq/L',
    mgDlRange: '9.78 – 11.72 mg/dL',
  },
  {
    id: 'mild_low',
    band: 'mild_low',
    mmolLRange: '3.0 – 3.4 mmol/L',
    meqLRange: '3.0 – 3.4 mEq/L',
    mgDlRange: '11.73 – 13.68 mg/dL',
  },
  {
    id: 'normal',
    band: 'normal',
    mmolLRange: '3.5 – 5.0 mmol/L',
    meqLRange: '3.5 – 5.0 mEq/L',
    mgDlRange: '13.69 – 19.55 mg/dL',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mmolLRange: '5.1 – 5.9 mmol/L',
    meqLRange: '5.1 – 5.9 mEq/L',
    mgDlRange: '19.56 – 23.45 mg/dL',
  },
  {
    id: 'moderate_high',
    band: 'moderate_high',
    mmolLRange: '6.0 – 6.4 mmol/L',
    meqLRange: '6.0 – 6.4 mEq/L',
    mgDlRange: '23.46 – 25.41 mg/dL',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mmolLRange: '≥ 6.5 mmol/L',
    meqLRange: '≥ 6.5 mEq/L',
    mgDlRange: '≥ 25.42 mg/dL',
  },
] as const

export interface PotassiumConversionInput {
  value: number
  unit: PotassiumUnit
}

export interface PotassiumConversionRawInput {
  value: string
  unit: string
}

export interface PotassiumConversionData {
  unit: PotassiumUnit
  rawMmolL: number
  rawMeqL: number
  rawMgDl: number
  mmolL: number
  meqL: number
  mgDl: number
  band: PotassiumBand
  isCriticalRisk: boolean
  isHighPotassium: boolean
}

export type PotassiumConversionResult =
  | { ok: true; data: PotassiumConversionData }
  | { ok: false; error: PotassiumErrorCode }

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

export function isValidPotassiumUnit(value: string): value is PotassiumUnit {
  return value === 'mmol_l' || value === 'meq_l' || value === 'mg_dl'
}

export function convertPotassium(
  value: number,
  from: PotassiumUnit,
  to: PotassiumUnit
): number {
  if (from === to) return value

  let mmolL: number
  switch (from) {
    case 'mmol_l':
      mmolL = value
      break
    case 'meq_l':
      mmolL = value / POTASSIUM_MEQ_PER_MMOL
      break
    case 'mg_dl':
      mmolL = value / POTASSIUM_MG_DL_PER_MMOL
      break
  }

  switch (to) {
    case 'mmol_l':
      return mmolL
    case 'meq_l':
      return mmolL * POTASSIUM_MEQ_PER_MMOL
    case 'mg_dl':
      return mmolL * POTASSIUM_MG_DL_PER_MMOL
  }
}

export function classifyPotassium(mmolL: number): PotassiumBand {
  if (mmolL < POTASSIUM_SEVERE_LOW_MAX_MMOL - 1e-9) return 'severe_low'
  if (mmolL < POTASSIUM_MODERATE_LOW_MAX_MMOL - 1e-9) return 'moderate_low'
  if (mmolL < POTASSIUM_NORMAL_LOW_MMOL - 1e-9) return 'mild_low'
  if (mmolL <= POTASSIUM_NORMAL_HIGH_MMOL + 1e-9) return 'normal'
  if (mmolL < POTASSIUM_MILD_HIGH_MAX_MMOL - 1e-9) return 'mild_high'
  if (mmolL < POTASSIUM_MODERATE_HIGH_MAX_MMOL - 1e-9) return 'moderate_high'
  return 'severe_high'
}

export function calculatePotassiumConversion(
  input: PotassiumConversionInput
): PotassiumConversionResult {
  if (!isValidPotassiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMmolL = convertPotassium(input.value, input.unit, 'mmol_l')

  if (
    rawMmolL < MIN_POTASSIUM_MMOL_L - 1e-9 ||
    rawMmolL > MAX_POTASSIUM_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMeqL = convertPotassium(input.value, input.unit, 'meq_l')
  const rawMgDl = convertPotassium(input.value, input.unit, 'mg_dl')
  const band = classifyPotassium(rawMmolL)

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
      isHighPotassium:
        band === 'mild_high' || band === 'moderate_high' || band === 'severe_high',
    },
  }
}

export function parseAndCalculatePotassium(
  raw: PotassiumConversionRawInput
): PotassiumConversionResult {
  if (!isValidPotassiumUnit(raw.unit)) {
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

  return calculatePotassiumConversion({
    value: num,
    unit: raw.unit,
  })
}
