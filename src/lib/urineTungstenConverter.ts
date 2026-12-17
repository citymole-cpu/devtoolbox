export type UrineTungstenUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineTungstenBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineTungstenErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary tungsten (W) clinical conversion basis:
 * - Tungsten standard atomic weight (W): ≈ 183.84 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 183.84 nmol/L ≈ 5.4395 nmol/L (commonly ≈ 5.44 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 183.84 nmol/L ≈ 54.3951 nmol/L (commonly ≈ 54.40 nmol/L)
 * - 1 nmol/L = 183.84 / 1000 µg/L = 0.18384 µg/L = 0.018384 µg/dL
 */
export const W_ATOMIC_WEIGHT = 183.84
export const URINE_TUNGSTEN_UG_DL_PER_UG_L = 0.1
export const URINE_TUNGSTEN_UG_L_PER_UG_DL = 10
export const URINE_TUNGSTEN_NMOL_PER_UG_L = 1000 / W_ATOMIC_WEIGHT
export const URINE_TUNGSTEN_UG_L_PER_NMOL = W_ATOMIC_WEIGHT / 1000
export const URINE_TUNGSTEN_NMOL_PER_UG_DL =
  (URINE_TUNGSTEN_UG_L_PER_UG_DL * 1000) / W_ATOMIC_WEIGHT
export const URINE_TUNGSTEN_UG_DL_PER_NMOL =
  W_ATOMIC_WEIGHT / (URINE_TUNGSTEN_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_TUNGSTEN_UG_L = 0.01
export const MAX_URINE_TUNGSTEN_UG_L = 5000
export const MIN_URINE_TUNGSTEN_UG_DL = 0.001
export const MAX_URINE_TUNGSTEN_UG_DL = 500
export const MIN_URINE_TUNGSTEN_NMOL_L = 0.06
export const MAX_URINE_TUNGSTEN_NMOL_L = 27197.56

/**
 * Common clinical & occupational reference tiers in µg/L for urinary tungsten (W):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 10.88 nmol/L): Typical unexposed general population background (most unexposed adults < 1–2 µg/L; drinking water & diet can affect baseline)
 * - 2.00 – 9.99 µg/L (0.200 – 0.999 µg/dL, 10.88 – 54.34 nmol/L): Mildly elevated / dietary, drinking water, or low-level watch tier (check drinking water/dietary sources, urine concentration via creatinine correction, or low-level exposure)
 * - 10.00 – 49.99 µg/L (1.000 – 4.999 µg/dL, 54.40 – 271.92 nmol/L): Occupational exposure watch tier (commonly monitored in cemented carbide/hard metal, tungsten electrode welding, and filament/alloy manufacturing; evaluate with urine creatinine correction)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 271.98 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and drinking water/dietary sources, pair with urine creatinine correction & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_TUNGSTEN_GENERAL_MAX_UG_L = 2.0
export const URINE_TUNGSTEN_OCCUPATIONAL_WATCH_MIN_UG_L = 10.0
export const URINE_TUNGSTEN_HIGH_MIN_UG_L = 50.0

export interface UrineTungstenReferenceRow {
  id: UrineTungstenBand
  band: UrineTungstenBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_TUNGSTEN_REFERENCE_RANGES: readonly UrineTungstenReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 10.88 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 9.99 µg/L',
      ugDlRange: '0.200 – 0.999 µg/dL',
      nmolLRange: '10.88 – 54.34 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '10.00 – 49.99 µg/L',
      ugDlRange: '1.000 – 4.999 µg/dL',
      nmolLRange: '54.40 – 271.92 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 271.98 nmol/L',
    },
  ] as const

export interface UrineTungstenConversionInput {
  value: number
  unit: UrineTungstenUnit
}

export interface UrineTungstenConversionRawInput {
  value: string
  unit: string
}

export interface UrineTungstenConversionData {
  unit: UrineTungstenUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineTungstenBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineTungstenConversionResult =
  | { ok: true; data: UrineTungstenConversionData }
  | { ok: false; error: UrineTungstenErrorCode }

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

export function isValidUrineTungstenUnit(
  value: string
): value is UrineTungstenUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineTungsten(
  value: number,
  from: UrineTungstenUnit,
  to: UrineTungstenUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_TUNGSTEN_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_TUNGSTEN_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_TUNGSTEN_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_TUNGSTEN_NMOL_PER_UG_L
  }
}

export function classifyUrineTungsten(ugL: number): UrineTungstenBand {
  if (ugL < URINE_TUNGSTEN_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_TUNGSTEN_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_TUNGSTEN_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineTungstenConversion(
  input: UrineTungstenConversionInput
): UrineTungstenConversionResult {
  if (!isValidUrineTungstenUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineTungsten(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_TUNGSTEN_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_TUNGSTEN_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineTungsten(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineTungsten(input.value, input.unit, 'nmol_l')
  const band = classifyUrineTungsten(rawUgL)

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

export function parseAndCalculateUrineTungsten(
  raw: UrineTungstenConversionRawInput
): UrineTungstenConversionResult {
  if (!isValidUrineTungstenUnit(raw.unit)) {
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

  return calculateUrineTungstenConversion({
    value: num,
    unit: raw.unit,
  })
}
