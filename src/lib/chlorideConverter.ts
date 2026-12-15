export type ChlorideUnit = 'mmol_l' | 'meq_l' | 'mg_dl'

export type ChlorideBand =
  | 'severe_low'
  | 'moderate_low'
  | 'mild_low'
  | 'normal'
  | 'mild_high'
  | 'moderate_high'
  | 'severe_high'

export type ChlorideErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum chloride clinical conversion basis (Cl⁻ atomic weight ≈ 35.453 g/mol, valence -1):
 * - Monovalent ion: 1 mmol/L = 1 mEq/L
 * - Standard clinical factor: 1 mmol/L ≈ 3.545 mg/dL (35.453 / 10 ≈ 3.545)
 * - Inverse factor: 1 mg/dL = 1 / 3.545 mmol/L ≈ 0.2821 mmol/L
 */
export const CHLORIDE_MEQ_PER_MMOL = 1
export const CHLORIDE_MG_DL_PER_MMOL = 3.545
export const CHLORIDE_MMOL_PER_MG_DL = 1 / CHLORIDE_MG_DL_PER_MMOL

export const MIN_CHLORIDE_MMOL_L = 40
export const MAX_CHLORIDE_MMOL_L = 180
export const MIN_CHLORIDE_MEQ_L = 40
export const MAX_CHLORIDE_MEQ_L = 180
export const MIN_CHLORIDE_MG_DL = 141.8
export const MAX_CHLORIDE_MG_DL = 638.1

export const CHLORIDE_SEVERE_LOW_MAX_MMOL = 80
export const CHLORIDE_MODERATE_LOW_MAX_MMOL = 90
export const CHLORIDE_NORMAL_LOW_MMOL = 98
export const CHLORIDE_NORMAL_HIGH_MMOL = 107
export const CHLORIDE_MILD_HIGH_MAX_MMOL = 115
export const CHLORIDE_MODERATE_HIGH_MAX_MMOL = 125

export interface ChlorideReferenceRow {
  id: ChlorideBand
  band: ChlorideBand
  mmolLRange: string
  meqLRange: string
  mgDlRange: string
}

export const CHLORIDE_REFERENCE_RANGES: readonly ChlorideReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mmolLRange: '< 80 mmol/L',
    meqLRange: '< 80 mEq/L',
    mgDlRange: '< 283.60 mg/dL',
  },
  {
    id: 'moderate_low',
    band: 'moderate_low',
    mmolLRange: '80 – 89 mmol/L',
    meqLRange: '80 – 89 mEq/L',
    mgDlRange: '283.60 – 319.04 mg/dL',
  },
  {
    id: 'mild_low',
    band: 'mild_low',
    mmolLRange: '90 – 97 mmol/L',
    meqLRange: '90 – 97 mEq/L',
    mgDlRange: '319.05 – 347.40 mg/dL',
  },
  {
    id: 'normal',
    band: 'normal',
    mmolLRange: '98 – 107 mmol/L',
    meqLRange: '98 – 107 mEq/L',
    mgDlRange: '347.41 – 379.32 mg/dL',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mmolLRange: '108 – 114 mmol/L',
    meqLRange: '108 – 114 mEq/L',
    mgDlRange: '379.33 – 407.67 mg/dL',
  },
  {
    id: 'moderate_high',
    band: 'moderate_high',
    mmolLRange: '115 – 124 mmol/L',
    meqLRange: '115 – 124 mEq/L',
    mgDlRange: '407.68 – 443.12 mg/dL',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mmolLRange: '≥ 125 mmol/L',
    meqLRange: '≥ 125 mEq/L',
    mgDlRange: '≥ 443.13 mg/dL',
  },
] as const

export interface ChlorideConversionInput {
  value: number
  unit: ChlorideUnit
}

export interface ChlorideConversionRawInput {
  value: string
  unit: string
}

export interface ChlorideConversionData {
  unit: ChlorideUnit
  rawMmolL: number
  rawMeqL: number
  rawMgDl: number
  mmolL: number
  meqL: number
  mgDl: number
  band: ChlorideBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type ChlorideConversionResult =
  | { ok: true; data: ChlorideConversionData }
  | { ok: false; error: ChlorideErrorCode }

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

export function isValidChlorideUnit(value: string): value is ChlorideUnit {
  return value === 'mmol_l' || value === 'meq_l' || value === 'mg_dl'
}

export function convertChloride(
  value: number,
  from: ChlorideUnit,
  to: ChlorideUnit
): number {
  if (from === to) return value

  let mmolL: number
  switch (from) {
    case 'mmol_l':
      mmolL = value
      break
    case 'meq_l':
      mmolL = value / CHLORIDE_MEQ_PER_MMOL
      break
    case 'mg_dl':
      mmolL = value / CHLORIDE_MG_DL_PER_MMOL
      break
  }

  switch (to) {
    case 'mmol_l':
      return mmolL
    case 'meq_l':
      return mmolL * CHLORIDE_MEQ_PER_MMOL
    case 'mg_dl':
      return mmolL * CHLORIDE_MG_DL_PER_MMOL
  }
}

export function classifyChloride(mmolL: number): ChlorideBand {
  if (mmolL < CHLORIDE_SEVERE_LOW_MAX_MMOL - 1e-9) return 'severe_low'
  if (mmolL < CHLORIDE_MODERATE_LOW_MAX_MMOL - 1e-9) return 'moderate_low'
  if (mmolL < CHLORIDE_NORMAL_LOW_MMOL - 1e-9) return 'mild_low'
  if (mmolL <= CHLORIDE_NORMAL_HIGH_MMOL + 1e-9) return 'normal'
  if (mmolL < CHLORIDE_MILD_HIGH_MAX_MMOL - 1e-9) return 'mild_high'
  if (mmolL < CHLORIDE_MODERATE_HIGH_MAX_MMOL - 1e-9) return 'moderate_high'
  return 'severe_high'
}

export function calculateChlorideConversion(
  input: ChlorideConversionInput
): ChlorideConversionResult {
  if (!isValidChlorideUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMmolL = convertChloride(input.value, input.unit, 'mmol_l')

  if (
    rawMmolL < MIN_CHLORIDE_MMOL_L - 1e-9 ||
    rawMmolL > MAX_CHLORIDE_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMeqL = convertChloride(input.value, input.unit, 'meq_l')
  const rawMgDl = convertChloride(input.value, input.unit, 'mg_dl')
  const band = classifyChloride(rawMmolL)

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

export function parseAndCalculateChloride(
  raw: ChlorideConversionRawInput
): ChlorideConversionResult {
  if (!isValidChlorideUnit(raw.unit)) {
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

  return calculateChlorideConversion({
    value: num,
    unit: raw.unit,
  })
}
