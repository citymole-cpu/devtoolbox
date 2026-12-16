export type BloodMercuryUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type BloodMercuryBand =
  | 'general_typical'
  | 'mild_elevated'
  | 'elevated_watch'
  | 'high_alert'

export type BloodMercuryErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Whole blood total mercury (Hg) clinical conversion basis:
 * - Mercury standard atomic weight (Hg): 200.59 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 200.59 nmol/L ≈ 4.9853 nmol/L (commonly ≈ 4.99 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 200.59 nmol/L ≈ 49.8529 nmol/L (commonly ≈ 49.85 nmol/L)
 * - 1 nmol/L = 200.59 / 1000 µg/L = 0.20059 µg/L = 0.020059 µg/dL
 */
export const HG_ATOMIC_WEIGHT = 200.59
export const BLOOD_MERCURY_UG_DL_PER_UG_L = 0.1
export const BLOOD_MERCURY_UG_L_PER_UG_DL = 10
export const BLOOD_MERCURY_NMOL_PER_UG_L = 1000 / HG_ATOMIC_WEIGHT
export const BLOOD_MERCURY_UG_L_PER_NMOL = HG_ATOMIC_WEIGHT / 1000
export const BLOOD_MERCURY_NMOL_PER_UG_DL =
  (BLOOD_MERCURY_UG_L_PER_UG_DL * 1000) / HG_ATOMIC_WEIGHT
export const BLOOD_MERCURY_UG_DL_PER_NMOL =
  HG_ATOMIC_WEIGHT / (BLOOD_MERCURY_UG_L_PER_UG_DL * 1000)

export const MIN_BLOOD_MERCURY_UG_L = 0.05
export const MAX_BLOOD_MERCURY_UG_L = 500
export const MIN_BLOOD_MERCURY_UG_DL = 0.005
export const MAX_BLOOD_MERCURY_UG_DL = 50
export const MIN_BLOOD_MERCURY_NMOL_L = 0.25
export const MAX_BLOOD_MERCURY_NMOL_L = 2492.6

/**
 * Common clinical & environmental reference thresholds in µg/L (whole blood total Hg):
 * - < 5.00 µg/L (< 0.500 µg/dL, < 24.93 nmol/L): Typical general population background range
 * - 5.00 – 9.99 µg/L (0.500 – 0.999 µg/dL, 24.93 – 49.80 nmol/L): Mildly elevated / often seen with frequent large-fish intake
 * - 10.00 – 19.99 µg/L (1.000 – 1.999 µg/dL, 49.85 – 99.66 nmol/L): Markedly elevated / requires exposure source investigation & clinical follow-up
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 99.71 nmol/L): High elevation (prompt exposure control & medical evaluation; never self-chelate)
 * Note: Occupational exposure limits follow separate regulatory criteria and vary by jurisdiction.
 */
export const BLOOD_MERCURY_GENERAL_MAX_UG_L = 5.0
export const BLOOD_MERCURY_ELEVATED_WATCH_MIN_UG_L = 10.0
export const BLOOD_MERCURY_HIGH_MIN_UG_L = 20.0

export interface BloodMercuryReferenceRow {
  id: BloodMercuryBand
  band: BloodMercuryBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const BLOOD_MERCURY_REFERENCE_RANGES: readonly BloodMercuryReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 5.00 µg/L',
      ugDlRange: '< 0.500 µg/dL',
      nmolLRange: '< 24.93 nmol/L',
    },
    {
      id: 'mild_elevated',
      band: 'mild_elevated',
      ugLRange: '5.00 – 9.99 µg/L',
      ugDlRange: '0.500 – 0.999 µg/dL',
      nmolLRange: '24.93 – 49.80 nmol/L',
    },
    {
      id: 'elevated_watch',
      band: 'elevated_watch',
      ugLRange: '10.00 – 19.99 µg/L',
      ugDlRange: '1.000 – 1.999 µg/dL',
      nmolLRange: '49.85 – 99.66 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 99.71 nmol/L',
    },
  ] as const

export interface BloodMercuryConversionInput {
  value: number
  unit: BloodMercuryUnit
}

export interface BloodMercuryConversionRawInput {
  value: string
  unit: string
}

export interface BloodMercuryConversionData {
  unit: BloodMercuryUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: BloodMercuryBand
  isAboveGeneralRef: boolean
  isHighAlert: boolean
}

export type BloodMercuryConversionResult =
  | { ok: true; data: BloodMercuryConversionData }
  | { ok: false; error: BloodMercuryErrorCode }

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

export function isValidBloodMercuryUnit(
  value: string
): value is BloodMercuryUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertBloodMercury(
  value: number,
  from: BloodMercuryUnit,
  to: BloodMercuryUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * BLOOD_MERCURY_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * BLOOD_MERCURY_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * BLOOD_MERCURY_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * BLOOD_MERCURY_NMOL_PER_UG_L
  }
}

export function classifyBloodMercury(ugL: number): BloodMercuryBand {
  if (ugL < BLOOD_MERCURY_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < BLOOD_MERCURY_ELEVATED_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_elevated'
  }
  if (ugL < BLOOD_MERCURY_HIGH_MIN_UG_L - 1e-9) {
    return 'elevated_watch'
  }
  return 'high_alert'
}

export function calculateBloodMercuryConversion(
  input: BloodMercuryConversionInput
): BloodMercuryConversionResult {
  if (!isValidBloodMercuryUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertBloodMercury(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_BLOOD_MERCURY_UG_L - 1e-9 ||
    rawUgL > MAX_BLOOD_MERCURY_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertBloodMercury(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertBloodMercury(input.value, input.unit, 'nmol_l')
  const band = classifyBloodMercury(rawUgL)

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawUgL,
      rawUgDl,
      rawNmolL,
      ugL: roundTo(rawUgL, 2),
      ugDl: roundTo(rawUgDl, 3),
      nmolL: roundTo(rawNmolL, 2),
      band,
      isAboveGeneralRef: band !== 'general_typical',
      isHighAlert: band === 'elevated_watch' || band === 'high_alert',
    },
  }
}

export function parseAndCalculateBloodMercury(
  raw: BloodMercuryConversionRawInput
): BloodMercuryConversionResult {
  if (!isValidBloodMercuryUnit(raw.unit)) {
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

  return calculateBloodMercuryConversion({
    value: num,
    unit: raw.unit,
  })
}
