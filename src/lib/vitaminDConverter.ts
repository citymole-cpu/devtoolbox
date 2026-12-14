export type SerumVitaminDUnit = 'ng_ml' | 'nmol_l'
export type DoseVitaminDUnit = 'iu' | 'ug'

export type VitaminDBand =
  | 'severe_deficiency'
  | 'deficiency'
  | 'insufficiency'
  | 'sufficient'
  | 'excess'

export type VitaminDErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * 25-hydroxyvitamin D [25(OH)D] molar mass ~400.64 g/mol:
 * 1 ng/mL = 2.496 nmol/L
 * Vitamin D supplement potency equivalence:
 * 1 µg (cholecalciferol/ergocalciferol) = 40 IU
 */
export const VITAMIN_D_NMOL_PER_NG_ML = 2.496
export const VITAMIN_D_IU_PER_UG = 40

export const MIN_SERUM_NG_ML = 0.5
export const MAX_SERUM_NG_ML = 500
export const MIN_SERUM_NMOL_L = 1.25
export const MAX_SERUM_NMOL_L = 1248

export const MIN_DOSE_UG = 0.1
export const MAX_DOSE_UG = 2500
export const MIN_DOSE_IU = 4
export const MAX_DOSE_IU = 100000

export const SEVERE_DEFICIENCY_MAX_NG_ML = 12
export const DEFICIENCY_MAX_NG_ML = 20
export const INSUFFICIENCY_MAX_NG_ML = 30
export const SUFFICIENT_MAX_NG_ML = 100
export const TOXICITY_RISK_NG_ML = 150

export interface VitaminDReferenceRow {
  id: string
  band: VitaminDBand
  ngMlRange: string
  nmolLRange: string
}

export const VITAMIN_D_REFERENCE_RANGES: readonly VitaminDReferenceRow[] = [
  {
    id: 'severe_deficiency',
    band: 'severe_deficiency',
    ngMlRange: '< 12 ng/mL',
    nmolLRange: '< 30 nmol/L',
  },
  {
    id: 'deficiency',
    band: 'deficiency',
    ngMlRange: '12 – < 20 ng/mL',
    nmolLRange: '30 – < 50 nmol/L',
  },
  {
    id: 'insufficiency',
    band: 'insufficiency',
    ngMlRange: '20 – < 30 ng/mL',
    nmolLRange: '50 – < 75 nmol/L',
  },
  {
    id: 'sufficient',
    band: 'sufficient',
    ngMlRange: '30 – 100 ng/mL',
    nmolLRange: '75 – 250 nmol/L',
  },
  {
    id: 'excess',
    band: 'excess',
    ngMlRange: '> 100 ng/mL',
    nmolLRange: '> 250 nmol/L',
  },
] as const

export interface SerumVitaminDInput {
  value: number
  unit: SerumVitaminDUnit
}

export interface SerumVitaminDRawInput {
  value: string
  unit: string
}

export interface SerumVitaminDData {
  unit: SerumVitaminDUnit
  rawNgMl: number
  rawNmolL: number
  ngMl: number
  nmolL: number
  nmolLRoundedInt: number
  band: VitaminDBand
  aboveToxicityThreshold: boolean
}

export type SerumVitaminDResult =
  | { ok: true; data: SerumVitaminDData }
  | { ok: false; error: VitaminDErrorCode }

export interface DoseVitaminDInput {
  value: number
  unit: DoseVitaminDUnit
}

export interface DoseVitaminDRawInput {
  value: string
  unit: string
}

export interface DoseVitaminDData {
  unit: DoseVitaminDUnit
  rawIu: number
  rawUg: number
  iu: number
  ug: number
}

export type DoseVitaminDResult =
  | { ok: true; data: DoseVitaminDData }
  | { ok: false; error: VitaminDErrorCode }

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

export function isValidSerumVitaminDUnit(
  value: string
): value is SerumVitaminDUnit {
  return value === 'ng_ml' || value === 'nmol_l'
}

export function isValidDoseVitaminDUnit(
  value: string
): value is DoseVitaminDUnit {
  return value === 'iu' || value === 'ug'
}

export function convertSerumVitaminD(
  value: number,
  from: SerumVitaminDUnit,
  to: SerumVitaminDUnit
): number {
  if (from === to) return value
  if (from === 'ng_ml' && to === 'nmol_l') {
    return value * VITAMIN_D_NMOL_PER_NG_ML
  }
  return value / VITAMIN_D_NMOL_PER_NG_ML
}

export function convertVitaminDDose(
  value: number,
  from: DoseVitaminDUnit,
  to: DoseVitaminDUnit
): number {
  if (from === to) return value
  if (from === 'ug' && to === 'iu') {
    return value * VITAMIN_D_IU_PER_UG
  }
  return value / VITAMIN_D_IU_PER_UG
}

export function classifySerumVitaminD(ngMl: number): VitaminDBand {
  if (ngMl < SEVERE_DEFICIENCY_MAX_NG_ML) return 'severe_deficiency'
  if (ngMl < DEFICIENCY_MAX_NG_ML) return 'deficiency'
  if (ngMl < INSUFFICIENCY_MAX_NG_ML) return 'insufficiency'
  if (ngMl <= SUFFICIENT_MAX_NG_ML) return 'sufficient'
  return 'excess'
}

export function calculateSerumVitaminD(
  input: SerumVitaminDInput
): SerumVitaminDResult {
  if (!isValidSerumVitaminDUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawNgMl = convertSerumVitaminD(input.value, input.unit, 'ng_ml')
  if (
    rawNgMl < MIN_SERUM_NG_ML - 1e-9 ||
    rawNgMl > MAX_SERUM_NG_ML + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawNmolL = convertSerumVitaminD(input.value, input.unit, 'nmol_l')

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawNgMl,
      rawNmolL,
      ngMl: roundTo(rawNgMl, 2),
      nmolL: roundTo(rawNmolL, 1),
      nmolLRoundedInt: Math.round(rawNmolL),
      band: classifySerumVitaminD(rawNgMl),
      aboveToxicityThreshold: rawNgMl > TOXICITY_RISK_NG_ML,
    },
  }
}

export function parseAndCalculateSerumVitaminD(
  raw: SerumVitaminDRawInput
): SerumVitaminDResult {
  if (!isValidSerumVitaminDUnit(raw.unit)) {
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
  return calculateSerumVitaminD({
    value: num,
    unit: raw.unit,
  })
}

export function calculateDoseVitaminD(
  input: DoseVitaminDInput
): DoseVitaminDResult {
  if (!isValidDoseVitaminDUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUg = convertVitaminDDose(input.value, input.unit, 'ug')
  if (rawUg < MIN_DOSE_UG - 1e-9 || rawUg > MAX_DOSE_UG + 1e-9) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawIu = convertVitaminDDose(input.value, input.unit, 'iu')

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawIu,
      rawUg,
      iu: roundTo(rawIu, 1),
      ug: roundTo(rawUg, 2),
    },
  }
}

export function parseAndCalculateDoseVitaminD(
  raw: DoseVitaminDRawInput
): DoseVitaminDResult {
  if (!isValidDoseVitaminDUnit(raw.unit)) {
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
  return calculateDoseVitaminD({
    value: num,
    unit: raw.unit,
  })
}
