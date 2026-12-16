export type BloodLeadUnit = 'ug_dl' | 'ug_l' | 'umol_l'

export type BloodLeadBand =
  | 'below_child_ref'
  | 'mild_elevated'
  | 'moderate_elevated'
  | 'high'
  | 'critical'

export type BloodLeadErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Whole blood lead (Pb) clinical conversion basis:
 * - Lead standard atomic weight (Pb): 207.2 g/mol
 * - 1 µg/dL = 10 µg/L = 10 / 207.2 µmol/L ≈ 0.0482625 µmol/L (commonly ≈ 0.0483 µmol/L)
 * - 1 µg/L = 0.1 µg/dL = 1 / 207.2 µmol/L ≈ 0.00482625 µmol/L (commonly ≈ 0.00483 µmol/L)
 * - 1 µmol/L = 207.2 µg/L = 20.72 µg/dL
 */
export const PB_ATOMIC_WEIGHT = 207.2
export const BLOOD_LEAD_UG_L_PER_UG_DL = 10
export const BLOOD_LEAD_UG_DL_PER_UG_L = 0.1
export const BLOOD_LEAD_UMOL_PER_UG_L = 1 / PB_ATOMIC_WEIGHT
export const BLOOD_LEAD_UG_L_PER_UMOL = PB_ATOMIC_WEIGHT
export const BLOOD_LEAD_UMOL_PER_UG_DL =
  BLOOD_LEAD_UG_L_PER_UG_DL / PB_ATOMIC_WEIGHT
export const BLOOD_LEAD_UG_DL_PER_UMOL =
  PB_ATOMIC_WEIGHT / BLOOD_LEAD_UG_L_PER_UG_DL

export const MIN_BLOOD_LEAD_UG_DL = 0.1
export const MAX_BLOOD_LEAD_UG_DL = 200
export const MIN_BLOOD_LEAD_UG_L = 1
export const MAX_BLOOD_LEAD_UG_L = 2000
export const MIN_BLOOD_LEAD_UMOL_L = 0.005
export const MAX_BLOOD_LEAD_UMOL_L = 9.652

/**
 * Common clinical reference thresholds in µg/dL (whole blood Pb):
 * Note: There is NO known safe blood lead level in humans (especially children and pregnancy).
 * - < 3.5 µg/dL (< 35 µg/L): Below current CDC pediatric blood lead reference value (3.5 µg/dL)
 * - 3.5 – 9.99 µg/dL (35 – 99.9 µg/L): Mildly elevated / above pediatric reference value
 * - 10.0 – 19.99 µg/dL (100 – 199.9 µg/L): Moderate elevation (requires source control & medical review)
 * - 20.0 – 44.99 µg/dL (200 – 449.9 µg/L): Marked elevation (occupational/clinical action tiers overlap here)
 * - >= 45.0 µg/dL (>= 450 µg/L): Severe / critical elevation (prompt medical evaluation; never self-chelate)
 */
export const BLOOD_LEAD_CHILD_REF_UG_DL = 3.5
export const BLOOD_LEAD_MODERATE_MIN_UG_DL = 10
export const BLOOD_LEAD_HIGH_MIN_UG_DL = 20
export const BLOOD_LEAD_CRITICAL_MIN_UG_DL = 45

export interface BloodLeadReferenceRow {
  id: BloodLeadBand
  band: BloodLeadBand
  ugDlRange: string
  ugLRange: string
  umolLRange: string
}

export const BLOOD_LEAD_REFERENCE_RANGES: readonly BloodLeadReferenceRow[] = [
  {
    id: 'below_child_ref',
    band: 'below_child_ref',
    ugDlRange: '< 3.50 µg/dL',
    ugLRange: '< 35.0 µg/L',
    umolLRange: '< 0.1689 µmol/L',
  },
  {
    id: 'mild_elevated',
    band: 'mild_elevated',
    ugDlRange: '3.50 – 9.99 µg/dL',
    ugLRange: '35.0 – 99.9 µg/L',
    umolLRange: '0.1689 – 0.4821 µmol/L',
  },
  {
    id: 'moderate_elevated',
    band: 'moderate_elevated',
    ugDlRange: '10.00 – 19.99 µg/dL',
    ugLRange: '100.0 – 199.9 µg/L',
    umolLRange: '0.4826 – 0.9648 µmol/L',
  },
  {
    id: 'high',
    band: 'high',
    ugDlRange: '20.00 – 44.99 µg/dL',
    ugLRange: '200.0 – 449.9 µg/L',
    umolLRange: '0.9653 – 2.1713 µmol/L',
  },
  {
    id: 'critical',
    band: 'critical',
    ugDlRange: '≥ 45.00 µg/dL',
    ugLRange: '≥ 450.0 µg/L',
    umolLRange: '≥ 2.1718 µmol/L',
  },
] as const

export interface BloodLeadConversionInput {
  value: number
  unit: BloodLeadUnit
}

export interface BloodLeadConversionRawInput {
  value: string
  unit: string
}

export interface BloodLeadConversionData {
  unit: BloodLeadUnit
  rawUgDl: number
  rawUgL: number
  rawUmolL: number
  ugDl: number
  ugL: number
  umolL: number
  band: BloodLeadBand
  isAboveChildRef: boolean
  isCriticalRisk: boolean
}

export type BloodLeadConversionResult =
  | { ok: true; data: BloodLeadConversionData }
  | { ok: false; error: BloodLeadErrorCode }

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

export function isValidBloodLeadUnit(value: string): value is BloodLeadUnit {
  return value === 'ug_dl' || value === 'ug_l' || value === 'umol_l'
}

export function convertBloodLead(
  value: number,
  from: BloodLeadUnit,
  to: BloodLeadUnit
): number {
  if (from === to) return value

  let ugDl: number
  switch (from) {
    case 'ug_dl':
      ugDl = value
      break
    case 'ug_l':
      ugDl = value * BLOOD_LEAD_UG_DL_PER_UG_L
      break
    case 'umol_l':
      ugDl = value * BLOOD_LEAD_UG_DL_PER_UMOL
      break
  }

  switch (to) {
    case 'ug_dl':
      return ugDl
    case 'ug_l':
      return ugDl * BLOOD_LEAD_UG_L_PER_UG_DL
    case 'umol_l':
      return ugDl * BLOOD_LEAD_UMOL_PER_UG_DL
  }
}

export function classifyBloodLead(ugDl: number): BloodLeadBand {
  if (ugDl < BLOOD_LEAD_CHILD_REF_UG_DL - 1e-9) return 'below_child_ref'
  if (ugDl < BLOOD_LEAD_MODERATE_MIN_UG_DL - 1e-9) return 'mild_elevated'
  if (ugDl < BLOOD_LEAD_HIGH_MIN_UG_DL - 1e-9) return 'moderate_elevated'
  if (ugDl < BLOOD_LEAD_CRITICAL_MIN_UG_DL - 1e-9) return 'high'
  return 'critical'
}

export function calculateBloodLeadConversion(
  input: BloodLeadConversionInput
): BloodLeadConversionResult {
  if (!isValidBloodLeadUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgDl = convertBloodLead(input.value, input.unit, 'ug_dl')

  if (
    rawUgDl < MIN_BLOOD_LEAD_UG_DL - 1e-9 ||
    rawUgDl > MAX_BLOOD_LEAD_UG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgL = convertBloodLead(input.value, input.unit, 'ug_l')
  const rawUmolL = convertBloodLead(input.value, input.unit, 'umol_l')
  const band = classifyBloodLead(rawUgDl)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgDl,
      rawUgL,
      rawUmolL,
      ugDl: roundTo(rawUgDl, 2),
      ugL: roundTo(rawUgL, 1),
      umolL: roundTo(rawUmolL, 4),
      band,
      isAboveChildRef: band !== 'below_child_ref',
      isCriticalRisk: band === 'high' || band === 'critical',
    },
  }
}

export function parseAndCalculateBloodLead(
  raw: BloodLeadConversionRawInput
): BloodLeadConversionResult {
  if (!isValidBloodLeadUnit(raw.unit)) {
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

  return calculateBloodLeadConversion({
    value: num,
    unit: raw.unit,
  })
}
