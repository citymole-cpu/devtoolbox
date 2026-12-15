export type IronUnit = 'ug_dl' | 'umol_l' | 'mg_l'

export type IronBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type IronErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum iron (Fe) clinical conversion basis:
 * - Iron standard atomic weight (Fe): 55.845 g/mol
 * - 1 µg/dL = 10 µg/L = 10 / 55.845 µmol/L ≈ 0.179067 µmol/L (commonly ≈ 0.179 µmol/L)
 * - 1 µmol/L = 55.845 / 10 µg/dL = 5.5845 µg/dL
 * - 1 mg/L = 1000 µg/L = 100 µg/dL (i.e. 1 µg/dL = 0.01 mg/L)
 * - 1 mg/L = 1000 / 55.845 µmol/L ≈ 17.9067 µmol/L
 */
export const IRON_ATOMIC_WEIGHT = 55.845
export const IRON_UG_DL_PER_UMOL = IRON_ATOMIC_WEIGHT / 10
export const IRON_UMOL_PER_UG_DL = 10 / IRON_ATOMIC_WEIGHT
export const IRON_MG_L_PER_UG_DL = 0.01
export const IRON_UG_DL_PER_MG_L = 100

export const MIN_IRON_UG_DL = 1
export const MAX_IRON_UG_DL = 2000
export const MIN_IRON_UMOL_L = 0.18
export const MAX_IRON_UMOL_L = 358.13
export const MIN_IRON_MG_L = 0.01
export const MAX_IRON_MG_L = 20

export const IRON_MARKED_LOW_MAX_UG_DL = 30
export const IRON_NORMAL_LOW_UG_DL = 50
export const IRON_NORMAL_HIGH_UG_DL = 175
export const IRON_MILD_HIGH_MAX_UG_DL = 250

export interface IronReferenceRow {
  id: IronBand
  band: IronBand
  ugDlRange: string
  umolLRange: string
  mgLRange: string
}

export const IRON_REFERENCE_RANGES: readonly IronReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugDlRange: '< 30.0 µg/dL',
    umolLRange: '< 5.37 µmol/L',
    mgLRange: '< 0.300 mg/L',
  },
  {
    id: 'low',
    band: 'low',
    ugDlRange: '30.0 – 49.9 µg/dL',
    umolLRange: '5.37 – 8.94 µmol/L',
    mgLRange: '0.300 – 0.499 mg/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugDlRange: '50.0 – 175.0 µg/dL',
    umolLRange: '8.95 – 31.34 µmol/L',
    mgLRange: '0.500 – 1.750 mg/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugDlRange: '175.1 – 250.0 µg/dL',
    umolLRange: '31.35 – 44.77 µmol/L',
    mgLRange: '1.751 – 2.500 mg/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugDlRange: '> 250.0 µg/dL',
    umolLRange: '> 44.77 µmol/L',
    mgLRange: '> 2.500 mg/L',
  },
] as const

export interface IronConversionInput {
  value: number
  unit: IronUnit
}

export interface IronConversionRawInput {
  value: string
  unit: string
}

export interface IronConversionData {
  unit: IronUnit
  rawUgDl: number
  rawUmolL: number
  rawMgL: number
  ugDl: number
  umolL: number
  mgL: number
  band: IronBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type IronConversionResult =
  | { ok: true; data: IronConversionData }
  | { ok: false; error: IronErrorCode }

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

export function isValidIronUnit(value: string): value is IronUnit {
  return value === 'ug_dl' || value === 'umol_l' || value === 'mg_l'
}

export function convertIron(
  value: number,
  from: IronUnit,
  to: IronUnit
): number {
  if (from === to) return value

  let ugDl: number
  switch (from) {
    case 'ug_dl':
      ugDl = value
      break
    case 'umol_l':
      ugDl = value * IRON_UG_DL_PER_UMOL
      break
    case 'mg_l':
      ugDl = value * IRON_UG_DL_PER_MG_L
      break
  }

  switch (to) {
    case 'ug_dl':
      return ugDl
    case 'umol_l':
      return ugDl * IRON_UMOL_PER_UG_DL
    case 'mg_l':
      return ugDl * IRON_MG_L_PER_UG_DL
  }
}

export function classifyIron(ugDl: number): IronBand {
  if (ugDl < IRON_MARKED_LOW_MAX_UG_DL - 1e-9) return 'marked_low'
  if (ugDl < IRON_NORMAL_LOW_UG_DL - 1e-9) return 'low'
  if (ugDl <= IRON_NORMAL_HIGH_UG_DL + 1e-9) return 'normal'
  if (ugDl <= IRON_MILD_HIGH_MAX_UG_DL + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateIronConversion(
  input: IronConversionInput
): IronConversionResult {
  if (!isValidIronUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgDl = convertIron(input.value, input.unit, 'ug_dl')

  if (
    rawUgDl < MIN_IRON_UG_DL - 1e-9 ||
    rawUgDl > MAX_IRON_UG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUmolL = convertIron(input.value, input.unit, 'umol_l')
  const rawMgL = convertIron(input.value, input.unit, 'mg_l')
  const band = classifyIron(rawUgDl)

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

export function parseAndCalculateIron(
  raw: IronConversionRawInput
): IronConversionResult {
  if (!isValidIronUnit(raw.unit)) {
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

  return calculateIronConversion({
    value: num,
    unit: raw.unit,
  })
}
