export type LipidType = 'tc' | 'ldl' | 'hdl' | 'tg'
export type LipidUnit = 'mg_dl' | 'mmol_l'

export type LipidBand =
  | 'optimal'
  | 'desirable'
  | 'near_optimal'
  | 'normal'
  | 'borderline_high'
  | 'high'
  | 'very_high'
  | 'hdl_low'
  | 'hdl_acceptable'
  | 'hdl_high'

export type CholesterolErrorCode =
  | 'invalid_lipid_type'
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Cholesterol (TC, LDL-C, HDL-C) molar mass ~386.65 g/mol:
 * 1 mg/dL = 0.02586 mmol/L (and 1 mmol/L ≈ 38.67 mg/dL)
 */
export const CHOLESTEROL_MMOL_PER_MG_DL = 0.02586

/**
 * Triglycerides (TG) average molar mass ~885.4 g/mol:
 * 1 mg/dL = 0.01129 mmol/L (and 1 mmol/L ≈ 88.57 mg/dL)
 * Note: TG uses a different factor than cholesterol!
 */
export const TRIGLYCERIDE_MMOL_PER_MG_DL = 0.01129

export const MIN_LIPID_MMOL_L = 0.05
export const MAX_LIPID_MMOL_L = 60

export const MIN_CHOLESTEROL_MG_DL = 2
export const MAX_CHOLESTEROL_MG_DL = 2320.2

export const MIN_TG_MG_DL = 4.5
export const MAX_TG_MG_DL = 5314.4

export interface LipidReferenceRow {
  id: string
  band: LipidBand
  mmolRange: string
  mgDlRange: string
}

export const TC_REFERENCE_RANGES: readonly LipidReferenceRow[] = [
  { id: 'tc_desirable', band: 'desirable', mmolRange: '< 5.2 mmol/L', mgDlRange: '< 200 mg/dL' },
  { id: 'tc_borderline', band: 'borderline_high', mmolRange: '5.2 – 6.1 mmol/L', mgDlRange: '200 – 239 mg/dL' },
  { id: 'tc_high', band: 'high', mmolRange: '≥ 6.2 mmol/L', mgDlRange: '≥ 240 mg/dL' },
] as const

export const LDL_REFERENCE_RANGES: readonly LipidReferenceRow[] = [
  { id: 'ldl_optimal', band: 'optimal', mmolRange: '< 2.6 mmol/L', mgDlRange: '< 100 mg/dL' },
  { id: 'ldl_near_optimal', band: 'near_optimal', mmolRange: '2.6 – 3.3 mmol/L', mgDlRange: '100 – 129 mg/dL' },
  { id: 'ldl_borderline', band: 'borderline_high', mmolRange: '3.4 – 4.0 mmol/L', mgDlRange: '130 – 159 mg/dL' },
  { id: 'ldl_high', band: 'high', mmolRange: '4.1 – 4.8 mmol/L', mgDlRange: '160 – 189 mg/dL' },
  { id: 'ldl_very_high', band: 'very_high', mmolRange: '≥ 4.9 mmol/L', mgDlRange: '≥ 190 mg/dL' },
] as const

export const HDL_REFERENCE_RANGES: readonly LipidReferenceRow[] = [
  { id: 'hdl_low', band: 'hdl_low', mmolRange: '< 1.0 mmol/L', mgDlRange: '< 40 mg/dL' },
  { id: 'hdl_acceptable', band: 'hdl_acceptable', mmolRange: '1.0 – 1.5 mmol/L', mgDlRange: '40 – 59 mg/dL' },
  { id: 'hdl_high', band: 'hdl_high', mmolRange: '≥ 1.6 mmol/L', mgDlRange: '≥ 60 mg/dL' },
] as const

export const TG_REFERENCE_RANGES: readonly LipidReferenceRow[] = [
  { id: 'tg_normal', band: 'normal', mmolRange: '< 1.7 mmol/L', mgDlRange: '< 150 mg/dL' },
  { id: 'tg_borderline', band: 'borderline_high', mmolRange: '1.7 – 2.2 mmol/L', mgDlRange: '150 – 199 mg/dL' },
  { id: 'tg_high', band: 'high', mmolRange: '2.3 – 5.5 mmol/L', mgDlRange: '200 – 499 mg/dL' },
  { id: 'tg_very_high', band: 'very_high', mmolRange: '≥ 5.6 mmol/L', mgDlRange: '≥ 500 mg/dL' },
] as const

export interface LipidConversionInput {
  value: number
  lipidType: LipidType
  unit: LipidUnit
}

export interface LipidConversionRawInput {
  value: string
  lipidType: string
  unit: string
}

export interface LipidConversionData {
  lipidType: LipidType
  unit: LipidUnit
  factor: number
  rawMgDl: number
  rawMmolL: number
  mgDl: number
  mgDlRoundedInt: number
  mmolL: number
  band: LipidBand
}

export type LipidConversionResult =
  | { ok: true; data: LipidConversionData }
  | { ok: false; error: CholesterolErrorCode }

export interface LipidPanelFieldInput {
  value: string
  unit: string
}

export type LipidPanelRawInput = Record<LipidType, LipidPanelFieldInput>

export interface LipidPanelDerivedMetrics {
  nonHdlMmolL: number
  nonHdlMgDl: number
  tcHdlRatio: number
  ldlHdlRatio: number | null
  consistentTcAndHdl: boolean
}

export interface LipidPanelResult {
  items: Partial<Record<LipidType, LipidConversionResult>>
  derived: LipidPanelDerivedMetrics | null
}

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

export function isValidLipidType(value: string): value is LipidType {
  return value === 'tc' || value === 'ldl' || value === 'hdl' || value === 'tg'
}

export function isValidLipidUnit(value: string): value is LipidUnit {
  return value === 'mg_dl' || value === 'mmol_l'
}

export function getConversionFactor(lipidType: LipidType): number {
  return lipidType === 'tg' ? TRIGLYCERIDE_MMOL_PER_MG_DL : CHOLESTEROL_MMOL_PER_MG_DL
}

export function convertLipid(
  value: number,
  lipidType: LipidType,
  from: LipidUnit,
  to: LipidUnit
): number {
  if (from === to) return value
  const factor = getConversionFactor(lipidType)
  return from === 'mg_dl' ? value * factor : value / factor
}

export function classifyLipid(mmolL: number, lipidType: LipidType): LipidBand {
  switch (lipidType) {
    case 'tc':
      if (mmolL < 5.2) return 'desirable'
      if (mmolL < 6.2) return 'borderline_high'
      return 'high'
    case 'ldl':
      if (mmolL < 2.6) return 'optimal'
      if (mmolL < 3.4) return 'near_optimal'
      if (mmolL < 4.1) return 'borderline_high'
      if (mmolL < 4.9) return 'high'
      return 'very_high'
    case 'hdl':
      if (mmolL < 1.0) return 'hdl_low'
      if (mmolL < 1.6) return 'hdl_acceptable'
      return 'hdl_high'
    case 'tg':
      if (mmolL < 1.7) return 'normal'
      if (mmolL < 2.3) return 'borderline_high'
      if (mmolL < 5.6) return 'high'
      return 'very_high'
  }
}

export function calculateLipidConversion(
  input: LipidConversionInput
): LipidConversionResult {
  if (!isValidLipidType(input.lipidType)) {
    return { ok: false, error: 'invalid_lipid_type' }
  }
  if (!isValidLipidUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMmolL =
    input.unit === 'mmol_l'
      ? input.value
      : convertLipid(input.value, input.lipidType, 'mg_dl', 'mmol_l')

  if (
    rawMmolL < MIN_LIPID_MMOL_L - 1e-9 ||
    rawMmolL > MAX_LIPID_MMOL_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMgDl =
    input.unit === 'mg_dl'
      ? input.value
      : convertLipid(input.value, input.lipidType, 'mmol_l', 'mg_dl')

  return {
    ok: true,
    data: {
      lipidType: input.lipidType,
      unit: input.unit,
      factor: getConversionFactor(input.lipidType),
      rawMgDl,
      rawMmolL,
      mgDl: roundTo(rawMgDl, 1),
      mgDlRoundedInt: Math.round(rawMgDl),
      mmolL: roundTo(rawMmolL, 2),
      band: classifyLipid(rawMmolL, input.lipidType),
    },
  }
}

export function parseAndCalculateLipid(
  raw: LipidConversionRawInput
): LipidConversionResult {
  if (!isValidLipidType(raw.lipidType)) {
    return { ok: false, error: 'invalid_lipid_type' }
  }
  if (!isValidLipidUnit(raw.unit)) {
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
  return calculateLipidConversion({
    value: num,
    lipidType: raw.lipidType,
    unit: raw.unit,
  })
}

export function parseAndCalculateLipidPanel(
  raw: Partial<LipidPanelRawInput>
): LipidPanelResult {
  const items: Partial<Record<LipidType, LipidConversionResult>> = {}
  const types: readonly LipidType[] = ['tc', 'ldl', 'hdl', 'tg']

  for (const type of types) {
    const entry = raw[type]
    if (!entry) continue
    if (!entry.value.trim()) continue
    items[type] = parseAndCalculateLipid({
      value: entry.value,
      lipidType: type,
      unit: entry.unit,
    })
  }

  const tcRes = items.tc
  const hdlRes = items.hdl
  const ldlRes = items.ldl

  let derived: LipidPanelDerivedMetrics | null = null
  if (tcRes?.ok && hdlRes?.ok) {
    const nonHdlMmolL = roundTo(tcRes.data.rawMmolL - hdlRes.data.rawMmolL, 2)
    const nonHdlMgDl = roundTo(tcRes.data.rawMgDl - hdlRes.data.rawMgDl, 1)
    const tcHdlRatio = roundTo(tcRes.data.rawMmolL / hdlRes.data.rawMmolL, 2)
    const ldlHdlRatio =
      ldlRes?.ok ? roundTo(ldlRes.data.rawMmolL / hdlRes.data.rawMmolL, 2) : null

    derived = {
      nonHdlMmolL,
      nonHdlMgDl,
      tcHdlRatio,
      ldlHdlRatio,
      consistentTcAndHdl: tcRes.data.rawMmolL >= hdlRes.data.rawMmolL,
    }
  }

  return { items, derived }
}
