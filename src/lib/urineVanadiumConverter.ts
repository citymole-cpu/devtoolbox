export type UrineVanadiumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineVanadiumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineVanadiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary vanadium (V) clinical conversion basis:
 * - Vanadium standard atomic weight (V): ≈ 50.94 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 50.94 nmol/L ≈ 19.6309 nmol/L (commonly ≈ 19.63 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 50.94 nmol/L ≈ 196.3094 nmol/L (commonly ≈ 196.31 nmol/L)
 * - 1 nmol/L = 50.94 / 1000 µg/L = 0.05094 µg/L = 0.005094 µg/dL
 */
export const V_ATOMIC_WEIGHT = 50.94
export const URINE_VANADIUM_UG_DL_PER_UG_L = 0.1
export const URINE_VANADIUM_UG_L_PER_UG_DL = 10
export const URINE_VANADIUM_NMOL_PER_UG_L = 1000 / V_ATOMIC_WEIGHT
export const URINE_VANADIUM_UG_L_PER_NMOL = V_ATOMIC_WEIGHT / 1000
export const URINE_VANADIUM_NMOL_PER_UG_DL =
  (URINE_VANADIUM_UG_L_PER_UG_DL * 1000) / V_ATOMIC_WEIGHT
export const URINE_VANADIUM_UG_DL_PER_NMOL =
  V_ATOMIC_WEIGHT / (URINE_VANADIUM_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_VANADIUM_UG_L = 0.05
export const MAX_URINE_VANADIUM_UG_L = 1000
export const MIN_URINE_VANADIUM_UG_DL = 0.005
export const MAX_URINE_VANADIUM_UG_DL = 100
export const MIN_URINE_VANADIUM_NMOL_L = 0.99
export const MAX_URINE_VANADIUM_NMOL_L = 19630.93

/**
 * Common clinical & occupational reference tiers in µg/L for urinary vanadium (V):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 39.26 nmol/L): Typical unexposed general population baseline (many labs cite < 0.5–1.0 µg/L)
 * - 2.00 – 14.99 µg/L (0.200 – 1.499 µg/dL, 39.26 – 294.27 nmol/L): Mildly elevated / watch tier (could reflect hydration concentration, dietary/vanadyl supplements, or low-level exposure)
 * - 15.00 – 49.99 µg/L (1.500 – 4.999 µg/dL, 294.46 – 981.35 nmol/L): Occupational exposure watch tier (commonly monitored in steelmaking/alloying, vanadium pentoxide catalyst work, or fuel oil ash / boiler cleaning; evaluate with urine creatinine correction)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 981.55 nmol/L): Markedly elevated / high alert tier (reaches/exceeds common ~50 µg/g Cr occupational BEI magnitude at 1 g/L Cr; promptly investigate occupational exposure, pair with urine creatinine correction & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_VANADIUM_GENERAL_MAX_UG_L = 2.0
export const URINE_VANADIUM_OCCUPATIONAL_WATCH_MIN_UG_L = 15.0
export const URINE_VANADIUM_HIGH_MIN_UG_L = 50.0

export interface UrineVanadiumReferenceRow {
  id: UrineVanadiumBand
  band: UrineVanadiumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_VANADIUM_REFERENCE_RANGES: readonly UrineVanadiumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 39.26 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 14.99 µg/L',
      ugDlRange: '0.200 – 1.499 µg/dL',
      nmolLRange: '39.26 – 294.27 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '15.00 – 49.99 µg/L',
      ugDlRange: '1.500 – 4.999 µg/dL',
      nmolLRange: '294.46 – 981.35 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 981.55 nmol/L',
    },
  ] as const

export interface UrineVanadiumConversionInput {
  value: number
  unit: UrineVanadiumUnit
}

export interface UrineVanadiumConversionRawInput {
  value: string
  unit: string
}

export interface UrineVanadiumConversionData {
  unit: UrineVanadiumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineVanadiumBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineVanadiumConversionResult =
  | { ok: true; data: UrineVanadiumConversionData }
  | { ok: false; error: UrineVanadiumErrorCode }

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

export function isValidUrineVanadiumUnit(
  value: string
): value is UrineVanadiumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineVanadium(
  value: number,
  from: UrineVanadiumUnit,
  to: UrineVanadiumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_VANADIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_VANADIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_VANADIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_VANADIUM_NMOL_PER_UG_L
  }
}

export function classifyUrineVanadium(ugL: number): UrineVanadiumBand {
  if (ugL < URINE_VANADIUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_VANADIUM_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_VANADIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineVanadiumConversion(
  input: UrineVanadiumConversionInput
): UrineVanadiumConversionResult {
  if (!isValidUrineVanadiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineVanadium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_VANADIUM_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_VANADIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineVanadium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineVanadium(input.value, input.unit, 'nmol_l')
  const band = classifyUrineVanadium(rawUgL)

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
      isOccupationalWatchOrAbove:
        band === 'occupational_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateUrineVanadium(
  raw: UrineVanadiumConversionRawInput
): UrineVanadiumConversionResult {
  if (!isValidUrineVanadiumUnit(raw.unit)) {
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

  return calculateUrineVanadiumConversion({
    value: num,
    unit: raw.unit,
  })
}
