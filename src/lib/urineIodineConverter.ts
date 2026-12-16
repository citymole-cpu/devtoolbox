export type UrineIodineUnit = 'ug_l' | 'ug_dl' | 'umol_l'

export type UrineIodineBand =
  | 'severe_deficiency'
  | 'moderate_deficiency'
  | 'mild_deficiency'
  | 'adequate'
  | 'above_requirements'
  | 'excessive'

export type UrineIodineErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary iodine (I) clinical conversion basis:
 * - Iodine standard atomic weight (I): 126.90 g/mol
 * - 1 µg/L = 1 / 126.90 µmol/L ≈ 0.00788022 µmol/L (commonly ≈ 0.00788 µmol/L)
 * - 1 µg/dL = 10 µg/L = 10 / 126.90 µmol/L ≈ 0.0788022 µmol/L (commonly ≈ 0.0788 µmol/L)
 * - 1 µmol/L = 126.90 µg/L = 12.69 µg/dL
 */
export const IODINE_ATOMIC_WEIGHT = 126.9
export const URINE_IODINE_UG_L_PER_UG_DL = 10
export const URINE_IODINE_UG_DL_PER_UG_L = 0.1
export const URINE_IODINE_UMOL_PER_UG_L = 1 / IODINE_ATOMIC_WEIGHT
export const URINE_IODINE_UG_L_PER_UMOL = IODINE_ATOMIC_WEIGHT
export const URINE_IODINE_UMOL_PER_UG_DL =
  URINE_IODINE_UG_L_PER_UG_DL / IODINE_ATOMIC_WEIGHT
export const URINE_IODINE_UG_DL_PER_UMOL =
  IODINE_ATOMIC_WEIGHT / URINE_IODINE_UG_L_PER_UG_DL

export const MIN_URINE_IODINE_UG_L = 1
export const MAX_URINE_IODINE_UG_L = 5000
export const MIN_URINE_IODINE_UG_DL = 0.1
export const MAX_URINE_IODINE_UG_DL = 500
export const MIN_URINE_IODINE_UMOL_L = 0.008
export const MAX_URINE_IODINE_UMOL_L = 39.401

/**
 * WHO/UNICEF/ICCIDD population median urinary iodine thresholds (µg/L)
 * for school-age children / general population:
 * - < 20: severe deficiency
 * - 20–49 (< 50): moderate deficiency
 * - 50–99 (< 100): mild deficiency
 * - 100–199 (< 200): adequate
 * - 200–299 (< 300): above requirements
 * - >= 300: excessive
 */
export const URINE_IODINE_SEVERE_MAX_UG_L = 20
export const URINE_IODINE_MODERATE_MAX_UG_L = 50
export const URINE_IODINE_MILD_MAX_UG_L = 100
export const URINE_IODINE_ADEQUATE_MAX_UG_L = 200
export const URINE_IODINE_ABOVE_REQ_MAX_UG_L = 300

export interface UrineIodineReferenceRow {
  id: UrineIodineBand
  band: UrineIodineBand
  ugLRange: string
  ugDlRange: string
  umolLRange: string
}

export const URINE_IODINE_REFERENCE_RANGES: readonly UrineIodineReferenceRow[] = [
  {
    id: 'severe_deficiency',
    band: 'severe_deficiency',
    ugLRange: '< 20 µg/L',
    ugDlRange: '< 2.00 µg/dL',
    umolLRange: '< 0.1576 µmol/L',
  },
  {
    id: 'moderate_deficiency',
    band: 'moderate_deficiency',
    ugLRange: '20 – 49 µg/L',
    ugDlRange: '2.00 – 4.99 µg/dL',
    umolLRange: '0.1576 – 0.3939 µmol/L',
  },
  {
    id: 'mild_deficiency',
    band: 'mild_deficiency',
    ugLRange: '50 – 99 µg/L',
    ugDlRange: '5.00 – 9.99 µg/dL',
    umolLRange: '0.3940 – 0.7879 µmol/L',
  },
  {
    id: 'adequate',
    band: 'adequate',
    ugLRange: '100 – 199 µg/L',
    ugDlRange: '10.00 – 19.99 µg/dL',
    umolLRange: '0.7880 – 1.5759 µmol/L',
  },
  {
    id: 'above_requirements',
    band: 'above_requirements',
    ugLRange: '200 – 299 µg/L',
    ugDlRange: '20.00 – 29.99 µg/dL',
    umolLRange: '1.5760 – 2.3640 µmol/L',
  },
  {
    id: 'excessive',
    band: 'excessive',
    ugLRange: '≥ 300 µg/L',
    ugDlRange: '≥ 30.00 µg/dL',
    umolLRange: '≥ 2.3641 µmol/L',
  },
] as const

export interface UrineIodineConversionInput {
  value: number
  unit: UrineIodineUnit
}

export interface UrineIodineConversionRawInput {
  value: string
  unit: string
}

export interface UrineIodineConversionData {
  unit: UrineIodineUnit
  rawUgL: number
  rawUgDl: number
  rawUmolL: number
  ugL: number
  ugDl: number
  umolL: number
  band: UrineIodineBand
  isDeficientRange: boolean
  isExcessiveRange: boolean
}

export type UrineIodineConversionResult =
  | { ok: true; data: UrineIodineConversionData }
  | { ok: false; error: UrineIodineErrorCode }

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

export function isValidUrineIodineUnit(value: string): value is UrineIodineUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'umol_l'
}

export function convertUrineIodine(
  value: number,
  from: UrineIodineUnit,
  to: UrineIodineUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_IODINE_UG_L_PER_UG_DL
      break
    case 'umol_l':
      ugL = value * URINE_IODINE_UG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_IODINE_UG_DL_PER_UG_L
    case 'umol_l':
      return ugL * URINE_IODINE_UMOL_PER_UG_L
  }
}

export function classifyUrineIodine(ugL: number): UrineIodineBand {
  if (ugL < URINE_IODINE_SEVERE_MAX_UG_L - 1e-9) return 'severe_deficiency'
  if (ugL < URINE_IODINE_MODERATE_MAX_UG_L - 1e-9) return 'moderate_deficiency'
  if (ugL < URINE_IODINE_MILD_MAX_UG_L - 1e-9) return 'mild_deficiency'
  if (ugL < URINE_IODINE_ADEQUATE_MAX_UG_L - 1e-9) return 'adequate'
  if (ugL < URINE_IODINE_ABOVE_REQ_MAX_UG_L - 1e-9) return 'above_requirements'
  return 'excessive'
}

export function calculateUrineIodineConversion(
  input: UrineIodineConversionInput
): UrineIodineConversionResult {
  if (!isValidUrineIodineUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineIodine(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_IODINE_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_IODINE_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineIodine(input.value, input.unit, 'ug_dl')
  const rawUmolL = convertUrineIodine(input.value, input.unit, 'umol_l')
  const band = classifyUrineIodine(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawUgDl,
      rawUmolL,
      ugL: roundTo(rawUgL, 1),
      ugDl: roundTo(rawUgDl, 2),
      umolL: roundTo(rawUmolL, 4),
      band,
      isDeficientRange:
        band === 'severe_deficiency' ||
        band === 'moderate_deficiency' ||
        band === 'mild_deficiency',
      isExcessiveRange:
        band === 'above_requirements' || band === 'excessive',
    },
  }
}

export function parseAndCalculateUrineIodine(
  raw: UrineIodineConversionRawInput
): UrineIodineConversionResult {
  if (!isValidUrineIodineUnit(raw.unit)) {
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

  return calculateUrineIodineConversion({
    value: num,
    unit: raw.unit,
  })
}
