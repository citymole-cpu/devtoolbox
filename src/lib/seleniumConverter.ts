export type SeleniumUnit = 'ug_l' | 'ug_dl' | 'umol_l'

export type SeleniumBand =
  | 'marked_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'marked_high'

export type SeleniumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum selenium (Se) clinical conversion basis:
 * - Selenium standard atomic weight (Se): 78.971 g/mol
 * - 1 µg/L = 1 / 78.971 µmol/L ≈ 0.0126629 µmol/L (commonly ≈ 0.01266 µmol/L)
 * - 1 µg/dL = 10 µg/L = 10 / 78.971 µmol/L ≈ 0.126629 µmol/L (commonly ≈ 0.1266 µmol/L)
 * - 1 µmol/L = 78.971 µg/L = 7.8971 µg/dL
 */
export const SELENIUM_ATOMIC_WEIGHT = 78.971
export const SELENIUM_UG_L_PER_UG_DL = 10
export const SELENIUM_UG_DL_PER_UG_L = 0.1
export const SELENIUM_UMOL_PER_UG_L = 1 / SELENIUM_ATOMIC_WEIGHT
export const SELENIUM_UG_L_PER_UMOL = SELENIUM_ATOMIC_WEIGHT
export const SELENIUM_UMOL_PER_UG_DL =
  SELENIUM_UG_L_PER_UG_DL / SELENIUM_ATOMIC_WEIGHT
export const SELENIUM_UG_DL_PER_UMOL =
  SELENIUM_ATOMIC_WEIGHT / SELENIUM_UG_L_PER_UG_DL

export const MIN_SELENIUM_UG_L = 1
export const MAX_SELENIUM_UG_L = 2000
export const MIN_SELENIUM_UG_DL = 0.1
export const MAX_SELENIUM_UG_DL = 200
export const MIN_SELENIUM_UMOL_L = 0.013
export const MAX_SELENIUM_UMOL_L = 25.325

export const SELENIUM_MARKED_LOW_MAX_UG_L = 40
export const SELENIUM_NORMAL_LOW_UG_L = 70
export const SELENIUM_NORMAL_HIGH_UG_L = 150
export const SELENIUM_MILD_HIGH_MAX_UG_L = 250

export interface SeleniumReferenceRow {
  id: SeleniumBand
  band: SeleniumBand
  ugLRange: string
  ugDlRange: string
  umolLRange: string
}

export const SELENIUM_REFERENCE_RANGES: readonly SeleniumReferenceRow[] = [
  {
    id: 'marked_low',
    band: 'marked_low',
    ugLRange: '< 40.0 µg/L',
    ugDlRange: '< 4.00 µg/dL',
    umolLRange: '< 0.507 µmol/L',
  },
  {
    id: 'low',
    band: 'low',
    ugLRange: '40.0 – 69.9 µg/L',
    ugDlRange: '4.00 – 6.99 µg/dL',
    umolLRange: '0.507 – 0.885 µmol/L',
  },
  {
    id: 'normal',
    band: 'normal',
    ugLRange: '70.0 – 150.0 µg/L',
    ugDlRange: '7.00 – 15.00 µg/dL',
    umolLRange: '0.886 – 1.899 µmol/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    ugLRange: '150.1 – 250.0 µg/L',
    ugDlRange: '15.01 – 25.00 µg/dL',
    umolLRange: '1.901 – 3.166 µmol/L',
  },
  {
    id: 'marked_high',
    band: 'marked_high',
    ugLRange: '> 250.0 µg/L',
    ugDlRange: '> 25.00 µg/dL',
    umolLRange: '> 3.166 µmol/L',
  },
] as const

export interface SeleniumConversionInput {
  value: number
  unit: SeleniumUnit
}

export interface SeleniumConversionRawInput {
  value: string
  unit: string
}

export interface SeleniumConversionData {
  unit: SeleniumUnit
  rawUgL: number
  rawUgDl: number
  rawUmolL: number
  ugL: number
  ugDl: number
  umolL: number
  band: SeleniumBand
  isCriticalRisk: boolean
  isAbnormal: boolean
}

export type SeleniumConversionResult =
  | { ok: true; data: SeleniumConversionData }
  | { ok: false; error: SeleniumErrorCode }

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

export function isValidSeleniumUnit(value: string): value is SeleniumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'umol_l'
}

export function convertSelenium(
  value: number,
  from: SeleniumUnit,
  to: SeleniumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SELENIUM_UG_L_PER_UG_DL
      break
    case 'umol_l':
      ugL = value * SELENIUM_UG_L_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SELENIUM_UG_DL_PER_UG_L
    case 'umol_l':
      return ugL * SELENIUM_UMOL_PER_UG_L
  }
}

export function classifySelenium(ugL: number): SeleniumBand {
  if (ugL < SELENIUM_MARKED_LOW_MAX_UG_L - 1e-9) return 'marked_low'
  if (ugL < SELENIUM_NORMAL_LOW_UG_L - 1e-9) return 'low'
  if (ugL <= SELENIUM_NORMAL_HIGH_UG_L + 1e-9) return 'normal'
  if (ugL <= SELENIUM_MILD_HIGH_MAX_UG_L + 1e-9) return 'mild_high'
  return 'marked_high'
}

export function calculateSeleniumConversion(
  input: SeleniumConversionInput
): SeleniumConversionResult {
  if (!isValidSeleniumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSelenium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SELENIUM_UG_L - 1e-9 ||
    rawUgL > MAX_SELENIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSelenium(input.value, input.unit, 'ug_dl')
  const rawUmolL = convertSelenium(input.value, input.unit, 'umol_l')
  const band = classifySelenium(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawUgDl,
      rawUmolL,
      ugL: roundTo(rawUgL, 1),
      ugDl: roundTo(rawUgDl, 2),
      umolL: roundTo(rawUmolL, 3),
      band,
      isCriticalRisk: band === 'marked_low' || band === 'marked_high',
      isAbnormal: band !== 'normal',
    },
  }
}

export function parseAndCalculateSelenium(
  raw: SeleniumConversionRawInput
): SeleniumConversionResult {
  if (!isValidSeleniumUnit(raw.unit)) {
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

  return calculateSeleniumConversion({
    value: num,
    unit: raw.unit,
  })
}
