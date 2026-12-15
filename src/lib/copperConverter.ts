export type CopperUnit = 'ug_dl' | 'umol_l' | 'mg_l'

export type CopperBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type CopperErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum copper (Cu) clinical conversion basis:
 * - Copper standard atomic weight (Cu): 63.546 g/mol
 * - 1 µg/dL = 10 µg/L = 10 / 63.546 µmol/L ≈ 0.157366 µmol/L (commonly ≈ 0.157 µmol/L)
 * - 1 µmol/L = 63.546 / 10 µg/dL = 6.3546 µg/dL
 * - 1 mg/L = 1000 µg/L = 100 µg/dL (i.e. 1 µg/dL = 0.01 mg/L)
 * - 1 mg/L = 1000 / 63.546 µmol/L ≈ 15.7366 µmol/L
 */
export const COPPER_ATOMIC_WEIGHT = 63.546
export const COPPER_UG_DL_PER_UMOL = COPPER_ATOMIC_WEIGHT / 10
export const COPPER_UMOL_PER_UG_DL = 10 / COPPER_ATOMIC_WEIGHT
export const COPPER_MG_L_PER_UG_DL = 0.01
export const COPPER_UG_DL_PER_MG_L = 100

export const MIN_COPPER_UG_DL = 1
export const MAX_COPPER_UG_DL = 2000
export const MIN_COPPER_UMOL_L = 0.16
export const MAX_COPPER_UMOL_L = 314.73
export const MIN_COPPER_MG_L = 0.01
export const MAX_COPPER_MG_L = 20

export const COPPER_MARKED_LOW_MAX_UG_DL = 50
export const COPPER_NORMAL_LOW_UG_DL = 70
export const COPPER_NORMAL_HIGH_UG_DL = 140
export const COPPER_MILD_HIGH_MAX_UG_DL = 200

export interface CopperReferenceRow {
  id: CopperBand
  band: CopperBand
  ugDlRange: string
  umolLRange: string
  mgLRange: string
}

export const COPPER_REFERENCE_RANGES: readonly CopperReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugDlRange: '< 50.0 µg/dL',
    umolLRange: '< 7.87 µmol/L',
    mgLRange: '< 0.500 mg/L',
  },
  {
    id: 'low',
    band: 'low',
    ugDlRange: '50.0 – 69.9 µg/dL',
    umolLRange: '7.87 – 11.00 µmol/L',
    mgLRange: '0.500 – 0.699 mg/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugDlRange: '70.0 – 140.0 µg/dL',
    umolLRange: '11.02 – 22.03 µmol/L',
    mgLRange: '0.700 – 1.400 mg/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugDlRange: '140.1 – 200.0 µg/dL',
    umolLRange: '22.05 – 31.47 µmol/L',
    mgLRange: '1.401 – 2.000 mg/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugDlRange: '> 200.0 µg/dL',
    umolLRange: '> 31.47 µmol/L',
    mgLRange: '> 2.000 mg/L',
  },
] as const

export interface CopperConversionInput {
  value: number
  unit: CopperUnit
}

export interface CopperConversionRawInput {
  value: string
  unit: string
}

export interface CopperConversionData {
  unit: CopperUnit
  rawUgDl: number
  rawUmolL: number
  rawMgL: number
  ugDl: number
  umolL: number
  mgL: number
  band: CopperBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type CopperConversionResult =
  | { ok: true; data: CopperConversionData }
  | { ok: false; error: CopperErrorCode }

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

export function isValidCopperUnit(value: string): value is CopperUnit {
  return value === 'ug_dl' || value === 'umol_l' || value === 'mg_l'
}

export function convertCopper(
  value: number,
  from: CopperUnit,
  to: CopperUnit
): number {
  if (from === to) return value

  let ugDl: number
  switch (from) {
    case 'ug_dl':
      ugDl = value
      break
    case 'umol_l':
      ugDl = value * COPPER_UG_DL_PER_UMOL
      break
    case 'mg_l':
      ugDl = value * COPPER_UG_DL_PER_MG_L
      break
  }

  switch (to) {
    case 'ug_dl':
      return ugDl
    case 'umol_l':
      return ugDl * COPPER_UMOL_PER_UG_DL
    case 'mg_l':
      return ugDl * COPPER_MG_L_PER_UG_DL
  }
}

export function classifyCopper(ugDl: number): CopperBand {
  if (ugDl < COPPER_MARKED_LOW_MAX_UG_DL - 1e-9) return 'marked_low'
  if (ugDl < COPPER_NORMAL_LOW_UG_DL - 1e-9) return 'low'
  if (ugDl <= COPPER_NORMAL_HIGH_UG_DL + 1e-9) return 'normal'
  if (ugDl <= COPPER_MILD_HIGH_MAX_UG_DL + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateCopperConversion(
  input: CopperConversionInput
): CopperConversionResult {
  if (!isValidCopperUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgDl = convertCopper(input.value, input.unit, 'ug_dl')

  if (
    rawUgDl < MIN_COPPER_UG_DL - 1e-9 ||
    rawUgDl > MAX_COPPER_UG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUmolL = convertCopper(input.value, input.unit, 'umol_l')
  const rawMgL = convertCopper(input.value, input.unit, 'mg_l')
  const band = classifyCopper(rawUgDl)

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

export function parseAndCalculateCopper(
  raw: CopperConversionRawInput
): CopperConversionResult {
  if (!isValidCopperUnit(raw.unit)) {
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

  return calculateCopperConversion({
    value: num,
    unit: raw.unit,
  })
}
