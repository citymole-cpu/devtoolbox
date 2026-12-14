export type GlucoseUnit = 'mmol_l' | 'mg_dl'
export type GlucoseContext = 'fasting' | 'postprandial' | 'random'
export type A1cInputMode = 'hba1c' | 'eag_mg_dl' | 'eag_mmol_l'

export type GlucoseBand = 'hypo' | 'normal' | 'elevated' | 'diabetes_threshold'
export type A1cBand = 'normal' | 'prediabetes' | 'diabetes_threshold'

export type BloodSugarErrorCode =
  | 'invalid_unit'
  | 'invalid_context'
  | 'empty_glucose'
  | 'invalid_glucose'
  | 'glucose_out_of_range'
  | 'invalid_a1c_mode'
  | 'empty_a1c_value'
  | 'invalid_a1c_value'
  | 'hba1c_out_of_range'
  | 'eag_out_of_range'

/** Exact molar mass factor for glucose (180.16 g/mol): 1 mmol/L = 18.016 mg/dL */
export const GLUCOSE_MG_DL_PER_MMOL_L = 18.016

/** ADAG eAG formula constants: eAG (mg/dL) = 28.7 * HbA1c (%) - 46.7 */
export const EAG_SLOPE = 28.7
export const EAG_INTERCEPT = 46.7

export const MIN_GLUCOSE_MMOL_L = 0.5
export const MAX_GLUCOSE_MMOL_L = 60
export const MIN_GLUCOSE_MG_DL = 9.01
export const MAX_GLUCOSE_MG_DL = 1080.96

export const MIN_HBA1C_PCT = 3
export const MAX_HBA1C_PCT = 20

export const MIN_EAG_MG_DL = 39.4 // 28.7 * 3 - 46.7
export const MAX_EAG_MG_DL = 527.3 // 28.7 * 20 - 46.7
export const MIN_EAG_MMOL_L = 2.19
export const MAX_EAG_MMOL_L = 29.27

export interface ReferenceRow {
  id: string
  band: GlucoseBand | A1cBand
  mmolRange: string
  mgDlRange: string
}

export const FASTING_REFERENCE_RANGES: readonly ReferenceRow[] = [
  { id: 'fasting_hypo', band: 'hypo', mmolRange: '< 3.9 mmol/L', mgDlRange: '< 70 mg/dL' },
  { id: 'fasting_normal', band: 'normal', mmolRange: '3.9 – 6.1 mmol/L', mgDlRange: '70 – 110 mg/dL' },
  { id: 'fasting_ifg', band: 'elevated', mmolRange: '6.1 – 6.9 mmol/L', mgDlRange: '110 – 125 mg/dL' },
  { id: 'fasting_diabetes', band: 'diabetes_threshold', mmolRange: '≥ 7.0 mmol/L', mgDlRange: '≥ 126 mg/dL' },
] as const

export const POSTPRANDIAL_REFERENCE_RANGES: readonly ReferenceRow[] = [
  { id: 'post_hypo', band: 'hypo', mmolRange: '< 3.9 mmol/L', mgDlRange: '< 70 mg/dL' },
  { id: 'post_normal', band: 'normal', mmolRange: '3.9 – 7.7 mmol/L', mgDlRange: '70 – 139 mg/dL' },
  { id: 'post_igt', band: 'elevated', mmolRange: '7.8 – 11.0 mmol/L', mgDlRange: '140 – 199 mg/dL' },
  { id: 'post_diabetes', band: 'diabetes_threshold', mmolRange: '≥ 11.1 mmol/L', mgDlRange: '≥ 200 mg/dL' },
] as const

export interface A1cReferenceRow {
  id: string
  band: A1cBand
  hba1cRange: string
  eagMgDlRange: string
  eagMmolRange: string
}

export const HBA1C_REFERENCE_RANGES: readonly A1cReferenceRow[] = [
  { id: 'a1c_normal', band: 'normal', hba1cRange: '< 5.7%', eagMgDlRange: '< 117 mg/dL', eagMmolRange: '< 6.5 mmol/L' },
  { id: 'a1c_prediabetes', band: 'prediabetes', hba1cRange: '5.7% – 6.4%', eagMgDlRange: '117 – 137 mg/dL', eagMmolRange: '6.5 – 7.6 mmol/L' },
  { id: 'a1c_diabetes', band: 'diabetes_threshold', hba1cRange: '≥ 6.5%', eagMgDlRange: '≥ 140 mg/dL', eagMmolRange: '≥ 7.8 mmol/L' },
] as const

export interface GlucoseConversionInput {
  value: number
  unit: GlucoseUnit
  context?: GlucoseContext
}

export interface GlucoseConversionRawInput {
  value: string
  unit: string
  context?: string
}

export interface GlucoseConversionData {
  unit: GlucoseUnit
  context: GlucoseContext
  rawMmolL: number
  rawMgDl: number
  mmolL: number
  mgDl: number
  mgDlRoundedInt: number
  band: GlucoseBand
}

export type GlucoseConversionResult =
  | { ok: true; data: GlucoseConversionData }
  | { ok: false; error: BloodSugarErrorCode }

export interface A1cConversionInput {
  value: number
  mode: A1cInputMode
}

export interface A1cConversionRawInput {
  value: string
  mode: string
}

export interface A1cConversionData {
  mode: A1cInputMode
  rawHba1cPct: number
  rawEagMgDl: number
  rawEagMmolL: number
  hba1cPct: number
  ifccMmolMol: number
  eagMgDl: number
  eagMgDlRoundedInt: number
  eagMmolL: number
  band: A1cBand
}

export type A1cConversionResult =
  | { ok: true; data: A1cConversionData }
  | { ok: false; error: BloodSugarErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

export function convertGlucose(
  value: number,
  from: GlucoseUnit,
  to: GlucoseUnit
): number {
  if (from === to) return value
  return from === 'mmol_l'
    ? value * GLUCOSE_MG_DL_PER_MMOL_L
    : value / GLUCOSE_MG_DL_PER_MMOL_L
}

export function hba1cToEagMgDl(hba1cPct: number): number {
  return EAG_SLOPE * hba1cPct - EAG_INTERCEPT
}

export function eagMgDlToHba1c(eagMgDl: number): number {
  return (eagMgDl + EAG_INTERCEPT) / EAG_SLOPE
}

/** NGSP (%) to IFCC (mmol/mol) master equation: IFCC = (NGSP - 2.15) * 10.929 */
export function hba1cToIfccMmolMol(hba1cPct: number): number {
  return (hba1cPct - 2.15) * 10.929
}

export function classifyGlucose(mmolL: number, context: GlucoseContext): GlucoseBand {
  if (mmolL < 3.9) return 'hypo'
  if (context === 'fasting') {
    if (mmolL < 6.1) return 'normal'
    if (mmolL < 7.0) return 'elevated'
    return 'diabetes_threshold'
  }
  // postprandial (2h OGTT / post-meal) or random general reference
  if (mmolL < 7.8) return 'normal'
  if (mmolL < 11.1) return 'elevated'
  return 'diabetes_threshold'
}

export function classifyHba1c(hba1cPct: number): A1cBand {
  if (hba1cPct < 5.7) return 'normal'
  if (hba1cPct < 6.5) return 'prediabetes'
  return 'diabetes_threshold'
}

export function calculateGlucoseConversion(
  input: GlucoseConversionInput
): GlucoseConversionResult {
  if (input.unit !== 'mmol_l' && input.unit !== 'mg_dl') {
    return { ok: false, error: 'invalid_unit' }
  }
  const context: GlucoseContext = input.context ?? 'fasting'
  if (context !== 'fasting' && context !== 'postprandial' && context !== 'random') {
    return { ok: false, error: 'invalid_context' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_glucose' }
  }

  const rawMmolL =
    input.unit === 'mmol_l'
      ? input.value
      : convertGlucose(input.value, 'mg_dl', 'mmol_l')

  if (
    rawMmolL <= 0 ||
    rawMmolL < MIN_GLUCOSE_MMOL_L - 1e-9 ||
    rawMmolL > MAX_GLUCOSE_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'glucose_out_of_range' }
  }

  const rawMgDl =
    input.unit === 'mg_dl'
      ? input.value
      : convertGlucose(input.value, 'mmol_l', 'mg_dl')

  const mmolL = roundTo(rawMmolL, 2)
  const mgDl = roundTo(rawMgDl, 1)

  return {
    ok: true,
    data: {
      unit: input.unit,
      context,
      rawMmolL,
      rawMgDl,
      mmolL,
      mgDl,
      mgDlRoundedInt: Math.round(rawMgDl),
      band: classifyGlucose(rawMmolL, context),
    },
  }
}

export function parseAndCalculateGlucose(
  raw: GlucoseConversionRawInput
): GlucoseConversionResult {
  if (raw.unit !== 'mmol_l' && raw.unit !== 'mg_dl') {
    return { ok: false, error: 'invalid_unit' }
  }
  const context = raw.context ?? 'fasting'
  if (context !== 'fasting' && context !== 'postprandial' && context !== 'random') {
    return { ok: false, error: 'invalid_context' }
  }
  const trimmed = raw.value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_glucose' }
  }
  const num = parseStrictNumber(trimmed)
  if (num === null || !Number.isFinite(num)) {
    return { ok: false, error: 'invalid_glucose' }
  }
  return calculateGlucoseConversion({
    value: num,
    unit: raw.unit,
    context,
  })
}

export function calculateA1cConversion(
  input: A1cConversionInput
): A1cConversionResult {
  if (
    input.mode !== 'hba1c' &&
    input.mode !== 'eag_mg_dl' &&
    input.mode !== 'eag_mmol_l'
  ) {
    return { ok: false, error: 'invalid_a1c_mode' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_a1c_value' }
  }

  let rawHba1cPct: number
  let rawEagMgDl: number
  let rawEagMmolL: number

  if (input.mode === 'hba1c') {
    rawHba1cPct = input.value
    if (
      rawHba1cPct <= 0 ||
      rawHba1cPct < MIN_HBA1C_PCT - 1e-9 ||
      rawHba1cPct > MAX_HBA1C_PCT + 1e-9
    ) {
      return { ok: false, error: 'hba1c_out_of_range' }
    }
    rawEagMgDl = hba1cToEagMgDl(rawHba1cPct)
    rawEagMmolL = convertGlucose(rawEagMgDl, 'mg_dl', 'mmol_l')
  } else {
    rawEagMgDl =
      input.mode === 'eag_mg_dl'
        ? input.value
        : convertGlucose(input.value, 'mmol_l', 'mg_dl')
    rawEagMmolL =
      input.mode === 'eag_mmol_l'
        ? input.value
        : convertGlucose(input.value, 'mg_dl', 'mmol_l')
    rawHba1cPct = eagMgDlToHba1c(rawEagMgDl)
    if (
      rawEagMgDl <= 0 ||
      rawHba1cPct < MIN_HBA1C_PCT - 1e-9 ||
      rawHba1cPct > MAX_HBA1C_PCT + 1e-9
    ) {
      return { ok: false, error: 'eag_out_of_range' }
    }
  }

  const hba1cPct = roundTo(rawHba1cPct, 2)
  const eagMgDl = roundTo(rawEagMgDl, 1)
  const eagMmolL = roundTo(rawEagMmolL, 2)

  return {
    ok: true,
    data: {
      mode: input.mode,
      rawHba1cPct,
      rawEagMgDl,
      rawEagMmolL,
      hba1cPct,
      ifccMmolMol: roundTo(hba1cToIfccMmolMol(rawHba1cPct), 1),
      eagMgDl,
      eagMgDlRoundedInt: Math.round(rawEagMgDl),
      eagMmolL,
      band: classifyHba1c(rawHba1cPct),
    },
  }
}

export function parseAndCalculateA1c(
  raw: A1cConversionRawInput
): A1cConversionResult {
  if (
    raw.mode !== 'hba1c' &&
    raw.mode !== 'eag_mg_dl' &&
    raw.mode !== 'eag_mmol_l'
  ) {
    return { ok: false, error: 'invalid_a1c_mode' }
  }
  const trimmed = raw.value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_a1c_value' }
  }
  const num = parseStrictNumber(trimmed)
  if (num === null || !Number.isFinite(num)) {
    return { ok: false, error: 'invalid_a1c_value' }
  }
  return calculateA1cConversion({
    value: num,
    mode: raw.mode,
  })
}
