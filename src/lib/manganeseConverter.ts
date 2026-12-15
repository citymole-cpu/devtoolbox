export type ManganeseUnit = 'ug_l' | 'ug_dl' | 'umol_l'

export type ManganeseBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type ManganeseErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Whole blood manganese (Mn) clinical conversion basis:
 * - Manganese standard atomic weight (Mn): 54.938 g/mol
 * - 1 µg/L = 1 / 54.938 µmol/L ≈ 0.0182023 µmol/L (commonly ≈ 0.01820 µmol/L)
 * - 1 µg/dL = 10 µg/L = 10 / 54.938 µmol/L ≈ 0.182023 µmol/L (commonly ≈ 0.1820 µmol/L)
 * - 1 µmol/L = 54.938 µg/L = 5.4938 µg/dL
 */
export const MANGANESE_ATOMIC_WEIGHT = 54.938
export const MANGANESE_UG_L_PER_UG_DL = 10
export const MANGANESE_UG_DL_PER_UG_L = 0.1
export const MANGANESE_UMOL_PER_UG_L = 1 / MANGANESE_ATOMIC_WEIGHT
export const MANGANESE_UG_L_PER_UMOL = MANGANESE_ATOMIC_WEIGHT
export const MANGANESE_UMOL_PER_UG_DL =
  MANGANESE_UG_L_PER_UG_DL / MANGANESE_ATOMIC_WEIGHT
export const MANGANESE_UG_DL_PER_UMOL =
  MANGANESE_ATOMIC_WEIGHT / MANGANESE_UG_L_PER_UG_DL

export const MIN_MANGANESE_UG_L = 0.5
export const MAX_MANGANESE_UG_L = 500
export const MIN_MANGANESE_UG_DL = 0.05
export const MAX_MANGANESE_UG_DL = 50
export const MIN_MANGANESE_UMOL_L = 0.01
export const MAX_MANGANESE_UMOL_L = 9.101

export const MANGANESE_MARKED_LOW_MAX_UG_L = 2
export const MANGANESE_NORMAL_LOW_UG_L = 4
export const MANGANESE_NORMAL_HIGH_UG_L = 15
export const MANGANESE_MILD_HIGH_MAX_UG_L = 30

export interface ManganeseReferenceRow {
  id: ManganeseBand
  band: ManganeseBand
  ugLRange: string
  ugDlRange: string
  umolLRange: string
}

export const MANGANESE_REFERENCE_RANGES: readonly ManganeseReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugLRange: '< 2.0 µg/L',
    ugDlRange: '< 0.20 µg/dL',
    umolLRange: '< 0.0364 µmol/L',
  },
  {
    id: 'low',
    band: 'low',
    ugLRange: '2.0 – 3.9 µg/L',
    ugDlRange: '0.20 – 0.39 µg/dL',
    umolLRange: '0.0364 – 0.0710 µmol/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugLRange: '4.0 – 15.0 µg/L',
    ugDlRange: '0.40 – 1.50 µg/dL',
    umolLRange: '0.0728 – 0.2730 µmol/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugLRange: '15.1 – 30.0 µg/L',
    ugDlRange: '1.51 – 3.00 µg/dL',
    umolLRange: '0.2749 – 0.5461 µmol/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugLRange: '> 30.0 µg/L',
    ugDlRange: '> 3.00 µg/dL',
    umolLRange: '> 0.5461 µmol/L',
  },
] as const

export interface ManganeseConversionInput {
  value: number
  unit: ManganeseUnit
}

export interface ManganeseConversionRawInput {
  value: string
  unit: string
}

export interface ManganeseConversionData {
  unit: ManganeseUnit
  rawUgL: number
  rawUgDl: number
  rawUmolL: number
  ugL: number
  ugDl: number
  umolL: number
  band: ManganeseBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type ManganeseConversionResult =
  | { ok: true; data: ManganeseConversionData }
  | { ok: false; error: ManganeseErrorCode }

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

export function isValidManganeseUnit(value: string): value is ManganeseUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'umol_l'
}

export function convertManganese(
  value: number,
  from: ManganeseUnit,
  to: ManganeseUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * MANGANESE_UG_L_PER_UG_DL
      break
    case 'umol_l':
      ugL = value * MANGANESE_UG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * MANGANESE_UG_DL_PER_UG_L
    case 'umol_l':
      return ugL * MANGANESE_UMOL_PER_UG_L
  }
}

export function classifyManganese(ugL: number): ManganeseBand {
  if (ugL < MANGANESE_MARKED_LOW_MAX_UG_L - 1e-9) return 'marked_low'
  if (ugL < MANGANESE_NORMAL_LOW_UG_L - 1e-9) return 'low'
  if (ugL <= MANGANESE_NORMAL_HIGH_UG_L + 1e-9) return 'normal'
  if (ugL <= MANGANESE_MILD_HIGH_MAX_UG_L + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateManganeseConversion(
  input: ManganeseConversionInput
): ManganeseConversionResult {
  if (!isValidManganeseUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertManganese(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_MANGANESE_UG_L - 1e-9 ||
    rawUgL > MAX_MANGANESE_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertManganese(input.value, input.unit, 'ug_dl')
  const rawUmolL = convertManganese(input.value, input.unit, 'umol_l')
  const band = classifyManganese(rawUgL)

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
      isCriticalRisk: band === 'marked_low' || band === 'marked_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculateManganese(
  raw: ManganeseConversionRawInput
): ManganeseConversionResult {
  if (!isValidManganeseUnit(raw.unit)) {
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

  return calculateManganeseConversion({
    value: num,
    unit: raw.unit,
  })
}
