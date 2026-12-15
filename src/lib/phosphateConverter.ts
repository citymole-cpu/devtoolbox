export type PhosphateUnit = 'mg_dl' | 'mmol_l'

export type PhosphateBand =
  | 'severe_low'
  | 'moderate_low'
  | 'mild_low'
  | 'normal'
  | 'mild_high'
  | 'severe_high'

export type PhosphateErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum inorganic phosphorus / phosphate (measured as elemental phosphorus P) clinical conversion basis:
 * - Phosphorus atomic weight (P): 30.974 g/mol
 * - 1 mmol/L = 3.0974 mg/dL (30.974 / 10)
 * - 1 mg/dL = 10 / 30.974 mmol/L ≈ 0.322851 mmol/L (≈ 0.323 mmol/L)
 *
 * Why mEq/L is NOT provided:
 * Inorganic phosphate in serum exists as a pH-dependent buffer equilibrium between
 * monovalent H2PO4⁻ (valence 1) and divalent HPO4²⁻ (valence 2). At physiological pH 7.40,
 * the HPO4²⁻:H2PO4⁻ ratio is ~4:1 (effective average valence ~1.8), and this ratio shifts
 * continuously with acid-base changes (acidosis/alkalosis). Therefore mEq/L has no fixed
 * conversion factor for phosphate and should not be used clinically.
 */
export const PHOSPHORUS_ATOMIC_WEIGHT = 30.974
export const PHOSPHATE_MG_DL_PER_MMOL = PHOSPHORUS_ATOMIC_WEIGHT / 10
export const PHOSPHATE_MMOL_PER_MG_DL = 10 / PHOSPHORUS_ATOMIC_WEIGHT

export const MIN_PHOSPHATE_MG_DL = 0.1
export const MAX_PHOSPHATE_MG_DL = 30
export const MIN_PHOSPHATE_MMOL_L = 0.04
export const MAX_PHOSPHATE_MMOL_L = 9.68

export const PHOSPHATE_SEVERE_LOW_MAX_MG_DL = 1.0
export const PHOSPHATE_MODERATE_LOW_MAX_MG_DL = 2.0
export const PHOSPHATE_NORMAL_LOW_MG_DL = 2.5
export const PHOSPHATE_NORMAL_HIGH_MG_DL = 4.5
export const PHOSPHATE_MILD_HIGH_MAX_MG_DL = 6.0

export interface PhosphateReferenceRow {
  id: PhosphateBand
  band: PhosphateBand
  mgDlRange: string
  mmolLRange: string
}

export const PHOSPHATE_REFERENCE_RANGES: readonly PhosphateReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mgDlRange: '< 1.00 mg/dL',
    mmolLRange: '< 0.32 mmol/L',
  },
  {
    id: 'moderate_low',
    band: 'moderate_low',
    mgDlRange: '1.00 – 1.99 mg/dL',
    mmolLRange: '0.32 – 0.64 mmol/L',
  },
  {
    id: 'mild_low',
    band: 'mild_low',
    mgDlRange: '2.00 – 2.49 mg/dL',
    mmolLRange: '0.65 – 0.80 mmol/L',
  },
  {
    id: 'normal',
    band: 'normal',
    mgDlRange: '2.50 – 4.50 mg/dL',
    mmolLRange: '0.81 – 1.45 mmol/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mgDlRange: '4.51 – 5.99 mg/dL',
    mmolLRange: '1.46 – 1.93 mmol/L',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mgDlRange: '≥ 6.00 mg/dL',
    mmolLRange: '≥ 1.94 mmol/L',
  },
] as const

export interface PhosphateConversionInput {
  value: number
  unit: PhosphateUnit
}

export interface PhosphateConversionRawInput {
  value: string
  unit: string
}

export interface PhosphateConversionData {
  unit: PhosphateUnit
  rawMgDl: number
  rawMmolL: number
  mgDl: number
  mmolL: number
  band: PhosphateBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type PhosphateConversionResult =
  | { ok: true; data: PhosphateConversionData }
  | { ok: false; error: PhosphateErrorCode }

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

export function isValidPhosphateUnit(value: string): value is PhosphateUnit {
  return value === 'mg_dl' || value === 'mmol_l'
}

export function convertPhosphate(
  value: number,
  from: PhosphateUnit,
  to: PhosphateUnit
): number {
  if (from === to) return value
  if (from === 'mg_dl' && to === 'mmol_l') {
    return value * PHOSPHATE_MMOL_PER_MG_DL
  }
  return value * PHOSPHATE_MG_DL_PER_MMOL
}

export function classifyPhosphate(mgDl: number): PhosphateBand {
  if (mgDl < PHOSPHATE_SEVERE_LOW_MAX_MG_DL - 1e-9) return 'severe_low'
  if (mgDl < PHOSPHATE_MODERATE_LOW_MAX_MG_DL - 1e-9) return 'moderate_low'
  if (mgDl < PHOSPHATE_NORMAL_LOW_MG_DL - 1e-9) return 'mild_low'
  if (mgDl <= PHOSPHATE_NORMAL_HIGH_MG_DL + 1e-9) return 'normal'
  if (mgDl < PHOSPHATE_MILD_HIGH_MAX_MG_DL - 1e-9) return 'mild_high'
  return 'severe_high'
}

export function calculatePhosphateConversion(
  input: PhosphateConversionInput
): PhosphateConversionResult {
  if (!isValidPhosphateUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMgDl = convertPhosphate(input.value, input.unit, 'mg_dl')

  if (
    rawMgDl < MIN_PHOSPHATE_MG_DL - 1e-9 ||
    rawMgDl > MAX_PHOSPHATE_MG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMmolL = convertPhosphate(input.value, input.unit, 'mmol_l')
  const band = classifyPhosphate(rawMgDl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawMgDl,
      rawMmolL,
      mgDl: roundTo(rawMgDl, 2),
      mmolL: roundTo(rawMmolL, 2),
      band,
      isCriticalRisk: band === 'severe_low' || band === 'severe_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculatePhosphate(
  raw: PhosphateConversionRawInput
): PhosphateConversionResult {
  if (!isValidPhosphateUnit(raw.unit)) {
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

  return calculatePhosphateConversion({
    value: num,
    unit: raw.unit,
  })
}
