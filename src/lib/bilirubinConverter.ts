export type BilirubinUnit = 'umol_l' | 'mg_dl'

export type BilirubinBand =
  | 'low'
  | 'normal'
  | 'subclinical'
  | 'mild'
  | 'moderate'
  | 'severe'

export type BilirubinErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Total bilirubin molar mass ~584.66 g/mol:
 * Standard clinical conversion factor: 1 mg/dL = 17.1 µmol/L
 */
export const BILIRUBIN_UMOL_PER_MG_DL = 17.1

export const MIN_BILIRUBIN_MG_DL = 0.1
export const MAX_BILIRUBIN_MG_DL = 60
export const MIN_BILIRUBIN_UMOL_L = 1.71
export const MAX_BILIRUBIN_UMOL_L = 1026

export const BILIRUBIN_NORMAL_LOW_UMOL_L = 3.4
export const BILIRUBIN_NORMAL_HIGH_UMOL_L = 17.1
export const BILIRUBIN_SUBCLINICAL_HIGH_UMOL_L = 34.2
export const BILIRUBIN_MILD_HIGH_UMOL_L = 171
export const BILIRUBIN_MODERATE_HIGH_UMOL_L = 342

export interface BilirubinReferenceRow {
  id: BilirubinBand
  band: BilirubinBand
  umolRange: string
  mgDlRange: string
}

export const BILIRUBIN_REFERENCE_RANGES: readonly BilirubinReferenceRow[] = [
  {
    id: 'low',
    band: 'low',
    umolRange: '< 3.4 µmol/L',
    mgDlRange: '< 0.20 mg/dL',
  },
  {
    id: 'normal',
    band: 'normal',
    umolRange: '3.4 – 17.1 µmol/L',
    mgDlRange: '0.20 – 1.00 mg/dL',
  },
  {
    id: 'subclinical',
    band: 'subclinical',
    umolRange: '17.2 – 34.2 µmol/L',
    mgDlRange: '1.01 – 2.00 mg/dL',
  },
  {
    id: 'mild',
    band: 'mild',
    umolRange: '34.3 – 171.0 µmol/L',
    mgDlRange: '2.01 – 10.00 mg/dL',
  },
  {
    id: 'moderate',
    band: 'moderate',
    umolRange: '171.1 – 342.0 µmol/L',
    mgDlRange: '10.01 – 20.00 mg/dL',
  },
  {
    id: 'severe',
    band: 'severe',
    umolRange: '> 342.0 µmol/L',
    mgDlRange: '> 20.00 mg/dL',
  },
] as const

export interface BilirubinConversionInput {
  value: number
  unit: BilirubinUnit
}

export interface BilirubinConversionRawInput {
  value: string
  unit: string
}

export interface BilirubinConversionData {
  unit: BilirubinUnit
  rawUmolL: number
  rawMgDl: number
  umolL: number
  umolLRoundedInt: number
  mgDl: number
  band: BilirubinBand
}

export type BilirubinConversionResult =
  | { ok: true; data: BilirubinConversionData }
  | { ok: false; error: BilirubinErrorCode }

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

export function isValidBilirubinUnit(value: string): value is BilirubinUnit {
  return value === 'umol_l' || value === 'mg_dl'
}

export function convertBilirubin(
  value: number,
  from: BilirubinUnit,
  to: BilirubinUnit
): number {
  if (from === to) return value
  return from === 'mg_dl'
    ? value * BILIRUBIN_UMOL_PER_MG_DL
    : value / BILIRUBIN_UMOL_PER_MG_DL
}

export function classifyBilirubin(umolL: number): BilirubinBand {
  if (umolL < BILIRUBIN_NORMAL_LOW_UMOL_L - 1e-9) return 'low'
  if (umolL <= BILIRUBIN_NORMAL_HIGH_UMOL_L + 1e-9) return 'normal'
  if (umolL <= BILIRUBIN_SUBCLINICAL_HIGH_UMOL_L + 1e-9) return 'subclinical'
  if (umolL <= BILIRUBIN_MILD_HIGH_UMOL_L + 1e-9) return 'mild'
  if (umolL <= BILIRUBIN_MODERATE_HIGH_UMOL_L + 1e-9) return 'moderate'
  return 'severe'
}

export function calculateBilirubinConversion(
  input: BilirubinConversionInput
): BilirubinConversionResult {
  if (!isValidBilirubinUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUmolL = convertBilirubin(input.value, input.unit, 'umol_l')

  if (
    rawUmolL < MIN_BILIRUBIN_UMOL_L - 1e-9 ||
    rawUmolL > MAX_BILIRUBIN_UMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl = convertBilirubin(input.value, input.unit, 'mg_dl')

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUmolL,
      rawMgDl,
      umolL: roundTo(rawUmolL, 1),
      umolLRoundedInt: Math.round(rawUmolL),
      mgDl: roundTo(rawMgDl, 2),
      band: classifyBilirubin(rawUmolL),
    },
  }
}

export function parseAndCalculateBilirubin(
  raw: BilirubinConversionRawInput
): BilirubinConversionResult {
  if (!isValidBilirubinUnit(raw.unit)) {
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
  return calculateBilirubinConversion({
    value: num,
    unit: raw.unit,
  })
}
