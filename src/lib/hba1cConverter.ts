export type Hba1cUnit = 'ngsp_pct' | 'ifcc_mmol_mol'

export type Hba1cBand = 'normal' | 'prediabetes' | 'diabetes_threshold'

export type Hba1cErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * NGSP (%) ↔ IFCC (mmol/mol) linear master relationship:
 * - IFCC (mmol/mol) = 10.93 × NGSP (%) − 23.5
 * - NGSP (%) = (IFCC (mmol/mol) + 23.5) / 10.93
 *
 * ADAG estimated Average Glucose (eAG):
 * - eAG (mg/dL) = 28.7 × NGSP (%) − 46.7
 * - eAG (mmol/L) = eAG (mg/dL) / 18.016 (glucose molar mass 180.16 g/mol)
 */
export const HBA1C_IFCC_SLOPE = 10.93
export const HBA1C_IFCC_INTERCEPT = 23.5
export const EAG_SLOPE_MG_DL = 28.7
export const EAG_INTERCEPT_MG_DL = 46.7
export const GLUCOSE_MG_DL_PER_MMOL_L = 18.016

export const MIN_HBA1C_NGSP_PCT = 3
export const MAX_HBA1C_NGSP_PCT = 20
export const MIN_HBA1C_IFCC_MMOL_MOL = 9.29
export const MAX_HBA1C_IFCC_MMOL_MOL = 195.1

export const HBA1C_NORMAL_MAX_EXCLUSIVE_PCT = 5.7
export const HBA1C_DIABETES_THRESHOLD_PCT = 6.5

export interface Hba1cReferenceTier {
  id: Hba1cBand
  band: Hba1cBand
  ngspRange: string
  ifccRange: string
  eagMgDlRange: string
  eagMmolRange: string
}

export const HBA1C_REFERENCE_TIERS: readonly Hba1cReferenceTier[] = [
  {
    id: 'normal',
    band: 'normal',
    ngspRange: '< 5.7%',
    ifccRange: '< 38.8 mmol/mol',
    eagMgDlRange: '< 117 mg/dL',
    eagMmolRange: '< 6.5 mmol/L',
  },
  {
    id: 'prediabetes',
    band: 'prediabetes',
    ngspRange: '5.7% – 6.4%',
    ifccRange: '38.8 – 46.5 mmol/mol',
    eagMgDlRange: '117 – 137 mg/dL',
    eagMmolRange: '6.5 – 7.6 mmol/L',
  },
  {
    id: 'diabetes_threshold',
    band: 'diabetes_threshold',
    ngspRange: '≥ 6.5%',
    ifccRange: '≥ 47.5 mmol/mol',
    eagMgDlRange: '≥ 140 mg/dL',
    eagMmolRange: '≥ 7.8 mmol/L',
  },
] as const

export interface Hba1cChartRow {
  ngspPct: number
  ifccMmolMol: number
  eagMgDl: number
  eagMgDlRoundedInt: number
  eagMmolL: number
  band: Hba1cBand
}

const CHART_NGSP_STEPS = [5.0, 5.5, 5.7, 6.0, 6.4, 6.5, 7.0, 7.5, 8.0, 9.0, 10.0] as const

export interface Hba1cConversionInput {
  value: number
  unit: Hba1cUnit
}

export interface Hba1cConversionRawInput {
  value: string
  unit: string
}

export interface Hba1cConversionData {
  unit: Hba1cUnit
  rawNgspPct: number
  rawIfccMmolMol: number
  rawEagMgDl: number
  rawEagMmolL: number
  ngspPct: number
  ifccMmolMol: number
  eagMgDl: number
  eagMgDlRoundedInt: number
  eagMmolL: number
  band: Hba1cBand
  needsClinicalConfirmation: boolean
}

export type Hba1cConversionResult =
  | { ok: true; data: Hba1cConversionData }
  | { ok: false; error: Hba1cErrorCode }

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

export function isValidHba1cUnit(value: string): value is Hba1cUnit {
  return value === 'ngsp_pct' || value === 'ifcc_mmol_mol'
}

export function ngspToIfcc(ngspPct: number): number {
  return HBA1C_IFCC_SLOPE * ngspPct - HBA1C_IFCC_INTERCEPT
}

export function ifccToNgsp(ifccMmolMol: number): number {
  return (ifccMmolMol + HBA1C_IFCC_INTERCEPT) / HBA1C_IFCC_SLOPE
}

export function convertHba1c(
  value: number,
  from: Hba1cUnit,
  to: Hba1cUnit
): number {
  if (from === to) return value
  return from === 'ngsp_pct' ? ngspToIfcc(value) : ifccToNgsp(value)
}

export function ngspToEagMgDl(ngspPct: number): number {
  return EAG_SLOPE_MG_DL * ngspPct - EAG_INTERCEPT_MG_DL
}

export function ngspToEagMmolL(ngspPct: number): number {
  return ngspToEagMgDl(ngspPct) / GLUCOSE_MG_DL_PER_MMOL_L
}

export function classifyHba1c(ngspPct: number): Hba1cBand {
  if (ngspPct < HBA1C_NORMAL_MAX_EXCLUSIVE_PCT - 1e-9) return 'normal'
  if (ngspPct < HBA1C_DIABETES_THRESHOLD_PCT - 1e-9) return 'prediabetes'
  return 'diabetes_threshold'
}

export const HBA1C_CONVERSION_CHART: readonly Hba1cChartRow[] = CHART_NGSP_STEPS.map(
  ngspPct => {
    const rawEagMgDl = ngspToEagMgDl(ngspPct)
    return {
      ngspPct,
      ifccMmolMol: roundTo(ngspToIfcc(ngspPct), 1),
      eagMgDl: roundTo(rawEagMgDl, 1),
      eagMgDlRoundedInt: Math.round(rawEagMgDl),
      eagMmolL: roundTo(rawEagMgDl / GLUCOSE_MG_DL_PER_MMOL_L, 2),
      band: classifyHba1c(ngspPct),
    }
  }
)

export function calculateHba1cConversion(
  input: Hba1cConversionInput
): Hba1cConversionResult {
  if (!isValidHba1cUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawNgspPct = convertHba1c(input.value, input.unit, 'ngsp_pct')
  if (
    rawNgspPct < MIN_HBA1C_NGSP_PCT - 1e-9 ||
    rawNgspPct > MAX_HBA1C_NGSP_PCT + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawIfccMmolMol =
    input.unit === 'ifcc_mmol_mol' ? input.value : ngspToIfcc(rawNgspPct)
  const rawEagMgDl = ngspToEagMgDl(rawNgspPct)
  const rawEagMmolL = rawEagMgDl / GLUCOSE_MG_DL_PER_MMOL_L
  const band = classifyHba1c(rawNgspPct)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawNgspPct,
      rawIfccMmolMol,
      rawEagMgDl,
      rawEagMmolL,
      ngspPct: roundTo(rawNgspPct, 2),
      ifccMmolMol: roundTo(rawIfccMmolMol, 1),
      eagMgDl: roundTo(rawEagMgDl, 1),
      eagMgDlRoundedInt: Math.round(rawEagMgDl),
      eagMmolL: roundTo(rawEagMmolL, 2),
      band,
      needsClinicalConfirmation: band !== 'normal',
    },
  }
}

export function parseAndCalculateHba1c(
  raw: Hba1cConversionRawInput
): Hba1cConversionResult {
  if (!isValidHba1cUnit(raw.unit)) {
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

  return calculateHba1cConversion({
    value: num,
    unit: raw.unit,
  })
}
