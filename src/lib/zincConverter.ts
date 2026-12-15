export type ZincUnit = 'ug_dl' | 'umol_l' | 'mg_l'

export type ZincBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type ZincErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum zinc (Zn) clinical conversion basis:
 * - Zinc standard atomic weight (Zn): 65.38 g/mol
 * - 1 µg/dL = 10 µg/L = 10 / 65.38 µmol/L ≈ 0.152952 µmol/L (commonly ≈ 0.153 µmol/L)
 * - 1 µmol/L = 65.38 / 10 µg/dL = 6.538 µg/dL
 * - 1 mg/L = 1000 µg/L = 100 µg/dL (i.e. 1 µg/dL = 0.01 mg/L)
 * - 1 mg/L = 1000 / 65.38 µmol/L ≈ 15.2952 µmol/L
 */
export const ZINC_ATOMIC_WEIGHT = 65.38
export const ZINC_UG_DL_PER_UMOL = ZINC_ATOMIC_WEIGHT / 10
export const ZINC_UMOL_PER_UG_DL = 10 / ZINC_ATOMIC_WEIGHT
export const ZINC_MG_L_PER_UG_DL = 0.01
export const ZINC_UG_DL_PER_MG_L = 100

export const MIN_ZINC_UG_DL = 1
export const MAX_ZINC_UG_DL = 2000
export const MIN_ZINC_UMOL_L = 0.16
export const MAX_ZINC_UMOL_L = 305.9
export const MIN_ZINC_MG_L = 0.01
export const MAX_ZINC_MG_L = 20

export const ZINC_MARKED_LOW_MAX_UG_DL = 50
export const ZINC_NORMAL_LOW_UG_DL = 70
export const ZINC_NORMAL_HIGH_UG_DL = 120
export const ZINC_MILD_HIGH_MAX_UG_DL = 180

export interface ZincReferenceRow {
  id: ZincBand
  band: ZincBand
  ugDlRange: string
  umolLRange: string
  mgLRange: string
}

export const ZINC_REFERENCE_RANGES: readonly ZincReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugDlRange: '< 50.0 µg/dL',
    umolLRange: '< 7.65 µmol/L',
    mgLRange: '< 0.500 mg/L',
  },
  {
    id: 'low',
    band: 'low',
    ugDlRange: '50.0 – 69.9 µg/dL',
    umolLRange: '7.65 – 10.69 µmol/L',
    mgLRange: '0.500 – 0.699 mg/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugDlRange: '70.0 – 120.0 µg/dL',
    umolLRange: '10.71 – 18.35 µmol/L',
    mgLRange: '0.700 – 1.200 mg/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugDlRange: '120.1 – 180.0 µg/dL',
    umolLRange: '18.37 – 27.53 µmol/L',
    mgLRange: '1.201 – 1.800 mg/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugDlRange: '> 180.0 µg/dL',
    umolLRange: '> 27.53 µmol/L',
    mgLRange: '> 1.800 mg/L',
  },
] as const

export interface ZincConversionInput {
  value: number
  unit: ZincUnit
}

export interface ZincConversionRawInput {
  value: string
  unit: string
}

export interface ZincConversionData {
  unit: ZincUnit
  rawUgDl: number
  rawUmolL: number
  rawMgL: number
  ugDl: number
  umolL: number
  mgL: number
  band: ZincBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type ZincConversionResult =
  | { ok: true; data: ZincConversionData }
  | { ok: false; error: ZincErrorCode }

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

export function isValidZincUnit(value: string): value is ZincUnit {
  return value === 'ug_dl' || value === 'umol_l' || value === 'mg_l'
}

export function convertZinc(
  value: number,
  from: ZincUnit,
  to: ZincUnit
): number {
  if (from === to) return value

  let ugDl: number
  switch (from) {
    case 'ug_dl':
      ugDl = value
      break
    case 'umol_l':
      ugDl = value * ZINC_UG_DL_PER_UMOL
      break
    case 'mg_l':
      ugDl = value * ZINC_UG_DL_PER_MG_L
      break
  }

  switch (to) {
    case 'ug_dl':
      return ugDl
    case 'umol_l':
      return ugDl * ZINC_UMOL_PER_UG_DL
    case 'mg_l':
      return ugDl * ZINC_MG_L_PER_UG_DL
  }
}

export function classifyZinc(ugDl: number): ZincBand {
  if (ugDl < ZINC_MARKED_LOW_MAX_UG_DL - 1e-9) return 'marked_low'
  if (ugDl < ZINC_NORMAL_LOW_UG_DL - 1e-9) return 'low'
  if (ugDl <= ZINC_NORMAL_HIGH_UG_DL + 1e-9) return 'normal'
  if (ugDl <= ZINC_MILD_HIGH_MAX_UG_DL + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateZincConversion(
  input: ZincConversionInput
): ZincConversionResult {
  if (!isValidZincUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgDl = convertZinc(input.value, input.unit, 'ug_dl')

  if (
    rawUgDl < MIN_ZINC_UG_DL - 1e-9 ||
    rawUgDl > MAX_ZINC_UG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUmolL = convertZinc(input.value, input.unit, 'umol_l')
  const rawMgL = convertZinc(input.value, input.unit, 'mg_l')
  const band = classifyZinc(rawUgDl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgDl,
      rawUmolL,
      rawMgL,
      ugDl: roundTo(rawUgDl, 1),
      umolL: roundTo(rawUmolL, 2),
      mgL: roundTo(rawMgL, 3),
      band,
      isCriticalRisk: band === 'marked_low' || band === 'marked_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculateZinc(
  raw: ZincConversionRawInput
): ZincConversionResult {
  if (!isValidZincUnit(raw.unit)) {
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

  return calculateZincConversion({
    value: num,
    unit: raw.unit,
  })
}
