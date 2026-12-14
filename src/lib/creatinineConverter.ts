export type CreatinineUnit = 'umol_l' | 'mg_dl'
export type CreatinineSex = 'male' | 'female'

export type CreatinineBand =
  | 'low'
  | 'normal'
  | 'mildly_elevated'
  | 'moderately_elevated'
  | 'markedly_elevated'

export type CreatinineErrorCode =
  | 'invalid_unit'
  | 'invalid_sex'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum creatinine molar mass ~113.12 g/mol:
 * Standard clinical conversion factor: 1 mg/dL = 88.4 µmol/L
 */
export const CREATININE_UMOL_PER_MG_DL = 88.4

export const MIN_CREATININE_MG_DL = 0.1
export const MAX_CREATININE_MG_DL = 30
export const MIN_CREATININE_UMOL_L = 8.84
export const MAX_CREATININE_UMOL_L = 2652

export const MALE_REFERENCE_LOW_UMOL_L = 53
export const MALE_REFERENCE_HIGH_UMOL_L = 106
export const FEMALE_REFERENCE_LOW_UMOL_L = 44
export const FEMALE_REFERENCE_HIGH_UMOL_L = 97
export const MILDLY_ELEVATED_HIGH_UMOL_L = 177
export const MODERATELY_ELEVATED_HIGH_UMOL_L = 442

export interface CreatinineReferenceRow {
  id: string
  band: CreatinineBand
  umolRange: string
  mgDlRange: string
}

export const MALE_REFERENCE_RANGES: readonly CreatinineReferenceRow[] = [
  {
    id: 'male_low',
    band: 'low',
    umolRange: '< 53 µmol/L',
    mgDlRange: '< 0.60 mg/dL',
  },
  {
    id: 'male_normal',
    band: 'normal',
    umolRange: '53 – 106 µmol/L',
    mgDlRange: '0.60 – 1.20 mg/dL',
  },
  {
    id: 'male_mildly_elevated',
    band: 'mildly_elevated',
    umolRange: '107 – 177 µmol/L',
    mgDlRange: '1.21 – 2.00 mg/dL',
  },
  {
    id: 'male_moderately_elevated',
    band: 'moderately_elevated',
    umolRange: '178 – 442 µmol/L',
    mgDlRange: '2.01 – 5.00 mg/dL',
  },
  {
    id: 'male_markedly_elevated',
    band: 'markedly_elevated',
    umolRange: '> 442 µmol/L',
    mgDlRange: '> 5.00 mg/dL',
  },
] as const

export const FEMALE_REFERENCE_RANGES: readonly CreatinineReferenceRow[] = [
  {
    id: 'female_low',
    band: 'low',
    umolRange: '< 44 µmol/L',
    mgDlRange: '< 0.50 mg/dL',
  },
  {
    id: 'female_normal',
    band: 'normal',
    umolRange: '44 – 97 µmol/L',
    mgDlRange: '0.50 – 1.10 mg/dL',
  },
  {
    id: 'female_mildly_elevated',
    band: 'mildly_elevated',
    umolRange: '98 – 177 µmol/L',
    mgDlRange: '1.11 – 2.00 mg/dL',
  },
  {
    id: 'female_moderately_elevated',
    band: 'moderately_elevated',
    umolRange: '178 – 442 µmol/L',
    mgDlRange: '2.01 – 5.00 mg/dL',
  },
  {
    id: 'female_markedly_elevated',
    band: 'markedly_elevated',
    umolRange: '> 442 µmol/L',
    mgDlRange: '> 5.00 mg/dL',
  },
] as const

export interface CreatinineConversionInput {
  value: number
  unit: CreatinineUnit
  sex: CreatinineSex
}

export interface CreatinineConversionRawInput {
  value: string
  unit: string
  sex: string
}

export interface CreatinineConversionData {
  unit: CreatinineUnit
  sex: CreatinineSex
  rawUmolL: number
  rawMgDl: number
  umolL: number
  umolLRoundedInt: number
  mgDl: number
  band: CreatinineBand
}

export type CreatinineConversionResult =
  | { ok: true; data: CreatinineConversionData }
  | { ok: false; error: CreatinineErrorCode }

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

export function isValidCreatinineUnit(value: string): value is CreatinineUnit {
  return value === 'umol_l' || value === 'mg_dl'
}

export function isValidCreatinineSex(value: string): value is CreatinineSex {
  return value === 'male' || value === 'female'
}

export function convertCreatinine(
  value: number,
  from: CreatinineUnit,
  to: CreatinineUnit
): number {
  if (from === to) return value
  return from === 'mg_dl'
    ? value * CREATININE_UMOL_PER_MG_DL
    : value / CREATININE_UMOL_PER_MG_DL
}

export function classifyCreatinine(
  umolL: number,
  sex: CreatinineSex
): CreatinineBand {
  const low =
    sex === 'male' ? MALE_REFERENCE_LOW_UMOL_L : FEMALE_REFERENCE_LOW_UMOL_L
  const high =
    sex === 'male' ? MALE_REFERENCE_HIGH_UMOL_L : FEMALE_REFERENCE_HIGH_UMOL_L

  if (umolL < low) return 'low'
  if (umolL <= high) return 'normal'
  if (umolL <= MILDLY_ELEVATED_HIGH_UMOL_L) return 'mildly_elevated'
  if (umolL <= MODERATELY_ELEVATED_HIGH_UMOL_L) return 'moderately_elevated'
  return 'markedly_elevated'
}

export function calculateCreatinineConversion(
  input: CreatinineConversionInput
): CreatinineConversionResult {
  if (!isValidCreatinineUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidCreatinineSex(input.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUmolL = convertCreatinine(input.value, input.unit, 'umol_l')

  if (
    rawUmolL < MIN_CREATININE_UMOL_L - 1e-9 ||
    rawUmolL > MAX_CREATININE_UMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertCreatinine(input.value, input.unit, 'mg_dl')

  return {
    ok: true,
    data: {
      unit: input.unit,
      sex: input.sex,
      rawUmolL,
      rawMgDl,
      umolL: roundTo(rawUmolL, 1),
      umolLRoundedInt: Math.round(rawUmolL),
      mgDl: roundTo(rawMgDl, 2),
      band: classifyCreatinine(rawUmolL, input.sex),
    },
  }
}

export function parseAndCalculateCreatinine(
  raw: CreatinineConversionRawInput
): CreatinineConversionResult {
  if (!isValidCreatinineUnit(raw.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidCreatinineSex(raw.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }
  const trimmed = raw.value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_value' }
  }
  const num = parseStrictNumber(trimmed)
  if (num === null || !Number.isFinite(num)) {
    return { ok: false, error: 'invalid_value' }
  }
  return calculateCreatinineConversion({
    value: num,
    unit: raw.unit,
    sex: raw.sex,
  })
}
