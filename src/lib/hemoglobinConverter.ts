export type HemoglobinUnit = 'g_dl' | 'g_l' | 'mmol_l'
export type HemoglobinSex = 'male' | 'female'

export type HemoglobinBand =
  | 'severe_anemia'
  | 'moderate_anemia'
  | 'mild_anemia'
  | 'normal'
  | 'elevated'

export type HemoglobinErrorCode =
  | 'invalid_unit'
  | 'invalid_sex'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Standard hemoglobin unit conversion factors:
 * - Exact metric relationship: 1 g/dL = 10 g/L
 * - SI molar convention (Hb monomer / Fe-equivalent, MW ≈ 16,114.5 g/mol;
 *   1/4 of the ~64,458 g/mol Hb tetramer):
 *   1 g/dL ≈ 0.6206 mmol/L (and 1 g/L ≈ 0.06206 mmol/L; 1 mmol/L ≈ 1.6113 g/dL)
 */
export const HEMOGLOBIN_G_L_PER_G_DL = 10
export const HEMOGLOBIN_MMOL_L_PER_G_DL = 0.6206

export const MIN_HEMOGLOBIN_G_DL = 1
export const MAX_HEMOGLOBIN_G_DL = 30
export const MIN_HEMOGLOBIN_G_L = 10
export const MAX_HEMOGLOBIN_G_L = 300
export const MIN_HEMOGLOBIN_MMOL_L = 0.63
export const MAX_HEMOGLOBIN_MMOL_L = 18.61

export const SEVERE_ANEMIA_UPPER_G_L = 80
export const MODERATE_ANEMIA_UPPER_G_L = 110
export const MALE_NORMAL_LOW_G_L = 130
export const MALE_NORMAL_HIGH_G_L = 175
export const FEMALE_NORMAL_LOW_G_L = 120
export const FEMALE_NORMAL_HIGH_G_L = 160

export interface HemoglobinReferenceRow {
  id: string
  band: HemoglobinBand
  gDlRange: string
  gLRange: string
  mmolLRange: string
}

export const MALE_REFERENCE_RANGES: readonly HemoglobinReferenceRow[] = [
  {
    id: 'male_severe',
    band: 'severe_anemia',
    gDlRange: '< 8.0 g/dL',
    gLRange: '< 80 g/L',
    mmolLRange: '< 4.96 mmol/L',
  },
  {
    id: 'male_moderate',
    band: 'moderate_anemia',
    gDlRange: '8.0 – 10.9 g/dL',
    gLRange: '80 – 109 g/L',
    mmolLRange: '4.96 – 6.82 mmol/L',
  },
  {
    id: 'male_mild',
    band: 'mild_anemia',
    gDlRange: '11.0 – 12.9 g/dL',
    gLRange: '110 – 129 g/L',
    mmolLRange: '6.83 – 8.06 mmol/L',
  },
  {
    id: 'male_normal',
    band: 'normal',
    gDlRange: '13.0 – 17.5 g/dL',
    gLRange: '130 – 175 g/L',
    mmolLRange: '8.07 – 10.86 mmol/L',
  },
  {
    id: 'male_elevated',
    band: 'elevated',
    gDlRange: '> 17.5 g/dL',
    gLRange: '> 175 g/L',
    mmolLRange: '> 10.86 mmol/L',
  },
] as const

export const FEMALE_REFERENCE_RANGES: readonly HemoglobinReferenceRow[] = [
  {
    id: 'female_severe',
    band: 'severe_anemia',
    gDlRange: '< 8.0 g/dL',
    gLRange: '< 80 g/L',
    mmolLRange: '< 4.96 mmol/L',
  },
  {
    id: 'female_moderate',
    band: 'moderate_anemia',
    gDlRange: '8.0 – 10.9 g/dL',
    gLRange: '80 – 109 g/L',
    mmolLRange: '4.96 – 6.82 mmol/L',
  },
  {
    id: 'female_mild',
    band: 'mild_anemia',
    gDlRange: '11.0 – 11.9 g/dL',
    gLRange: '110 – 119 g/L',
    mmolLRange: '6.83 – 7.44 mmol/L',
  },
  {
    id: 'female_normal',
    band: 'normal',
    gDlRange: '12.0 – 16.0 g/dL',
    gLRange: '120 – 160 g/L',
    mmolLRange: '7.45 – 9.93 mmol/L',
  },
  {
    id: 'female_elevated',
    band: 'elevated',
    gDlRange: '> 16.0 g/dL',
    gLRange: '> 160 g/L',
    mmolLRange: '> 9.93 mmol/L',
  },
] as const

export interface HemoglobinConversionInput {
  value: number
  unit: HemoglobinUnit
  sex: HemoglobinSex
}

export interface HemoglobinConversionRawInput {
  value: string
  unit: string
  sex: string
}

export interface HemoglobinConversionData {
  unit: HemoglobinUnit
  sex: HemoglobinSex
  rawGDl: number
  rawGL: number
  rawMmolL: number
  gDl: number
  gL: number
  gLRoundedInt: number
  mmolL: number
  band: HemoglobinBand
}

export type HemoglobinConversionResult =
  | { ok: true; data: HemoglobinConversionData }
  | { ok: false; error: HemoglobinErrorCode }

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

export function isValidHemoglobinUnit(value: string): value is HemoglobinUnit {
  return value === 'g_dl' || value === 'g_l' || value === 'mmol_l'
}

export function isValidHemoglobinSex(value: string): value is HemoglobinSex {
  return value === 'male' || value === 'female'
}

export function convertHemoglobin(
  value: number,
  from: HemoglobinUnit,
  to: HemoglobinUnit
): number {
  if (from === to) return value

  let gDl: number
  switch (from) {
    case 'g_dl':
      gDl = value
      break
    case 'g_l':
      gDl = value / HEMOGLOBIN_G_L_PER_G_DL
      break
    case 'mmol_l':
      gDl = value / HEMOGLOBIN_MMOL_L_PER_G_DL
      break
  }

  switch (to) {
    case 'g_dl':
      return gDl
    case 'g_l':
      return gDl * HEMOGLOBIN_G_L_PER_G_DL
    case 'mmol_l':
      return gDl * HEMOGLOBIN_MMOL_L_PER_G_DL
  }
}

export function classifyHemoglobin(
  gL: number,
  sex: HemoglobinSex
): HemoglobinBand {
  if (gL < SEVERE_ANEMIA_UPPER_G_L - 1e-9) return 'severe_anemia'
  if (gL < MODERATE_ANEMIA_UPPER_G_L - 1e-9) return 'moderate_anemia'

  const low = sex === 'male' ? MALE_NORMAL_LOW_G_L : FEMALE_NORMAL_LOW_G_L
  const high = sex === 'male' ? MALE_NORMAL_HIGH_G_L : FEMALE_NORMAL_HIGH_G_L

  if (gL < low - 1e-9) return 'mild_anemia'
  if (gL <= high + 1e-9) return 'normal'
  return 'elevated'
}

export function calculateHemoglobinConversion(
  input: HemoglobinConversionInput
): HemoglobinConversionResult {
  if (!isValidHemoglobinUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidHemoglobinSex(input.sex)) {
    return { ok: false, error: 'invalid_sex' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawGDl = convertHemoglobin(input.value, input.unit, 'g_dl')

  if (
    rawGDl < MIN_HEMOGLOBIN_G_DL - 1e-9 ||
    rawGDl > MAX_HEMOGLOBIN_G_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawGL = convertHemoglobin(input.value, input.unit, 'g_l')
  const rawMmolL = convertHemoglobin(input.value, input.unit, 'mmol_l')

  return {
    ok: true,
    data: {
      unit: input.unit,
      sex: input.sex,
      rawGDl,
      rawGL,
      rawMmolL,
      gDl: roundTo(rawGDl, 2),
      gL: roundTo(rawGL, 1),
      gLRoundedInt: Math.round(rawGL),
      mmolL: roundTo(rawMmolL, 2),
      band: classifyHemoglobin(rawGL, input.sex),
    },
  }
}

export function parseAndCalculateHemoglobin(
  raw: HemoglobinConversionRawInput
): HemoglobinConversionResult {
  if (!isValidHemoglobinUnit(raw.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!isValidHemoglobinSex(raw.sex)) {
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
  return calculateHemoglobinConversion({
    value: num,
    unit: raw.unit,
    sex: raw.sex,
  })
}
