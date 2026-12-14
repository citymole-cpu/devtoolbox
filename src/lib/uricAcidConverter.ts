export type UricAcidUnit = 'umol_l' | 'mg_dl' | 'mmol_l'
export type UricAcidSex = 'male' | 'female'

export type UricAcidBand =
  | 'low'
  | 'normal'
  | 'borderline'
  | 'elevated'
  | 'markedly_elevated'

export type UricAcidErrorCode =
  | 'invalid_unit'
  | 'invalid_sex'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Uric acid molar mass ~168.11 g/mol:
 * 1 mg/dL = 59.48 µmol/L = 0.05948 mmol/L
 * 1 mmol/L = 1000 µmol/L ≈ 16.8124 mg/dL
 */
export const URIC_ACID_UMOL_PER_MG_DL = 59.48
export const URIC_ACID_UMOL_PER_MMOL = 1000
export const URIC_ACID_MMOL_PER_MG_DL = 0.05948

export const MIN_URIC_ACID_UMOL_L = 10
export const MAX_URIC_ACID_UMOL_L = 2500

export const MIN_URIC_ACID_MMOL_L = 0.01
export const MAX_URIC_ACID_MMOL_L = 2.5

export const MIN_URIC_ACID_MG_DL = 0.17
export const MAX_URIC_ACID_MG_DL = 42.03

export const MALE_REFERENCE_LOW_UMOL_L = 208
export const MALE_REFERENCE_HIGH_UMOL_L = 420
export const FEMALE_REFERENCE_LOW_UMOL_L = 155
export const FEMALE_REFERENCE_HIGH_UMOL_L = 357
export const UNIVERSAL_HYPERURICEMIA_UMOL_L = 420
export const MARKEDLY_ELEVATED_UMOL_L = 540

export interface UricAcidReferenceRow {
  id: string
  band: UricAcidBand
  umolRange: string
  mgDlRange: string
  mmolRange: string
}

export const MALE_REFERENCE_RANGES: readonly UricAcidReferenceRow[] = [
  {
    id: 'male_low',
    band: 'low',
    umolRange: '< 208 µmol/L',
    mgDlRange: '< 3.5 mg/dL',
    mmolRange: '< 0.208 mmol/L',
  },
  {
    id: 'male_normal',
    band: 'normal',
    umolRange: '208 – 420 µmol/L',
    mgDlRange: '3.5 – 7.0 mg/dL',
    mmolRange: '0.208 – 0.420 mmol/L',
  },
  {
    id: 'male_elevated',
    band: 'elevated',
    umolRange: '421 – 540 µmol/L',
    mgDlRange: '7.1 – 9.0 mg/dL',
    mmolRange: '0.421 – 0.540 mmol/L',
  },
  {
    id: 'male_markedly_elevated',
    band: 'markedly_elevated',
    umolRange: '> 540 µmol/L',
    mgDlRange: '> 9.0 mg/dL',
    mmolRange: '> 0.540 mmol/L',
  },
] as const

export const FEMALE_REFERENCE_RANGES: readonly UricAcidReferenceRow[] = [
  {
    id: 'female_low',
    band: 'low',
    umolRange: '< 155 µmol/L',
    mgDlRange: '< 2.6 mg/dL',
    mmolRange: '< 0.155 mmol/L',
  },
  {
    id: 'female_normal',
    band: 'normal',
    umolRange: '155 – 357 µmol/L',
    mgDlRange: '2.6 – 6.0 mg/dL',
    mmolRange: '0.155 – 0.357 mmol/L',
  },
  {
    id: 'female_borderline',
    band: 'borderline',
    umolRange: '358 – 420 µmol/L',
    mgDlRange: '6.0 – 7.0 mg/dL',
    mmolRange: '0.358 – 0.420 mmol/L',
  },
  {
    id: 'female_elevated',
    band: 'elevated',
    umolRange: '421 – 540 µmol/L',
    mgDlRange: '7.1 – 9.0 mg/dL',
    mmolRange: '0.421 – 0.540 mmol/L',
  },
  {
    id: 'female_markedly_elevated',
    band: 'markedly_elevated',
    umolRange: '> 540 µmol/L',
    mgDlRange: '> 9.0 mg/dL',
    mmolRange: '> 0.540 mmol/L',
  },
] as const

export interface UricAcidConversionInput {
  value: number
  unit: UricAcidUnit
  sex: UricAcidSex
}

export interface UricAcidConversionRawInput {
  value: string
  unit: string
  sex: string
}

export interface UricAcidConversionData {
  unit: UricAcidUnit
  sex: UricAcidSex
  rawUmolL: number
  rawMgDl: number
  rawMmolL: number
  umolL: number
  umolLRoundedInt: number
  mgDl: number
  mmolL: number
  band: UricAcidBand
}

export type UricAcidConversionResult =
  | { ok: true; data: UricAcidConversionData }
  | { ok: false; error: UricAcidErrorCode }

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

export function isValidUricAcidUnit(value: string): value is UricAcidUnit {
  return value === 'umol_l' || value === 'mg_dl' || value === 'mmol_l'
}

export function isValidUricAcidSex(value: string): value is UricAcidSex {
  return value === 'male' || value === 'female'
}

export function convertUricAcid(
  value: number,
  from: UricAcidUnit,
  to: UricAcidUnit
): number {
  if (from === to) return value

  let umolL: number
  switch (from) {
    case 'umol_l':
      umolL = value
      break
    case 'mg_dl':
      umolL = value * URIC_ACID_UMOL_PER_MG_DL
      break
    case 'mmol_l':
      umolL = value * URIC_ACID_UMOL_PER_MMOL
      break
  }

  switch (to) {
    case 'umol_l':
      return umolL
    case 'mg_dl':
      return umolL / URIC_ACID_UMOL_PER_MG_DL
    case 'mmol_l':
      return umolL / URIC_ACID_UMOL_PER_MMOL
  }
}

export function classifyUricAcid(
  umolL: number,
  sex: UricAcidSex
): UricAcidBand {
  if (sex === 'male') {
    if (umolL < MALE_REFERENCE_LOW_UMOL_L) return 'low'
    if (umolL <= MALE_REFERENCE_HIGH_UMOL_L) return 'normal'
    if (umolL <= MARKEDLY_ELEVATED_UMOL_L) return 'elevated'
    return 'markedly_elevated'
  }

  if (umolL < FEMALE_REFERENCE_LOW_UMOL_L) return 'low'
  if (umolL <= FEMALE_REFERENCE_HIGH_UMOL_L) return 'normal'
  if (umolL <= UNIVERSAL_HYPERURICEMIA_UMOL_L) return 'borderline'
  if (umolL <= MARKEDLY_ELEVATED_UMOL_L) return 'elevated'
  return 'markedly_elevated'
}

export function calculateUricAcidConversion(
  input: UricAcidConversionInput
): UricAcidConversionResult {
  if (!isValidUricAcidUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidUricAcidSex(input.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUmolL = convertUricAcid(input.value, input.unit, 'umol_l')

  if (
    rawUmolL < MIN_URIC_ACID_UMOL_L - 1e-9 ||
    rawUmolL > MAX_URIC_ACID_UMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertUricAcid(input.value, input.unit, 'mg_dl')
  const rawMmolL = convertUricAcid(input.value, input.unit, 'mmol_l')

  return {
    ok: true,
    data: {
      unit: input.unit,
      sex: input.sex,
      rawUmolL,
      rawMgDl,
      rawMmolL,
      umolL: roundTo(rawUmolL, 1),
      umolLRoundedInt: Math.round(rawUmolL),
      mgDl: roundTo(rawMgDl, 2),
      mmolL: roundTo(rawMmolL, 3),
      band: classifyUricAcid(rawUmolL, input.sex),
    },
  }
}

export function parseAndCalculateUricAcid(
  raw: UricAcidConversionRawInput
): UricAcidConversionResult {
  if (!isValidUricAcidUnit(raw.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidUricAcidSex(raw.sex)) {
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
  return calculateUricAcidConversion({
    value: num,
    unit: raw.unit,
    sex: raw.sex,
  })
}
