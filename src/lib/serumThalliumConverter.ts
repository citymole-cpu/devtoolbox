export type SerumThalliumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumThalliumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'exposure_watch'
  | 'high_alert'

export type SerumThalliumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum thallium (Tl) clinical conversion basis:
 * - Thallium standard atomic weight (Tl): ≈ 204.38 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 204.38 nmol/L ≈ 4.8928 nmol/L (commonly ≈ 4.89 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 204.38 nmol/L ≈ 48.9285 nmol/L (commonly ≈ 48.93 nmol/L)
 * - 1 nmol/L = 204.38 / 1000 µg/L = 0.20438 µg/L = 0.020438 µg/dL
 */
export const TL_ATOMIC_WEIGHT = 204.38
export const SERUM_THALLIUM_UG_DL_PER_UG_L = 0.1
export const SERUM_THALLIUM_UG_L_PER_UG_DL = 10
export const SERUM_THALLIUM_NMOL_PER_UG_L = 1000 / TL_ATOMIC_WEIGHT
export const SERUM_THALLIUM_UG_L_PER_NMOL = TL_ATOMIC_WEIGHT / 1000
export const SERUM_THALLIUM_NMOL_PER_UG_DL =
  (SERUM_THALLIUM_UG_L_PER_UG_DL * 1000) / TL_ATOMIC_WEIGHT
export const SERUM_THALLIUM_UG_DL_PER_NMOL =
  TL_ATOMIC_WEIGHT / (SERUM_THALLIUM_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_THALLIUM_UG_L = 0.01
export const MAX_SERUM_THALLIUM_UG_L = 5000
export const MIN_SERUM_THALLIUM_UG_DL = 0.001
export const MAX_SERUM_THALLIUM_UG_DL = 500
export const MIN_SERUM_THALLIUM_NMOL_L = 0.05
export const MAX_SERUM_THALLIUM_NMOL_L = 24464.23

/**
 * Common clinical & toxicology reference tiers in µg/L for serum thallium (Tl):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 4.89 nmol/L): Typical unexposed general population baseline (serum thallium is normally extremely low; most unexposed adults are well below 0.5–1 µg/L)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 4.89 – 24.42 nmol/L): Mildly elevated / watch tier (check environmental or low-level occupational contact, trace-metal collection contamination, and confirm with repeat testing)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 24.46 – 97.81 nmol/L): Occupational or accidental exposure watch tier (electronics, optical glass, alloys, or suspected exposure; seek medical evaluation promptly alongside exposure history)
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 97.86 nmol/L): Markedly elevated / high alert tier (high suspicion of significant thallium exposure or poisoning; seek immediate medical care, investigate poisoning/occupational exposure, evaluate with exposure history, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population; for reference only and cannot replace medical judgment.
 */
export const SERUM_THALLIUM_GENERAL_MAX_UG_L = 1.0
export const SERUM_THALLIUM_EXPOSURE_WATCH_MIN_UG_L = 5.0
export const SERUM_THALLIUM_HIGH_MIN_UG_L = 20.0

export interface SerumThalliumReferenceRow {
  id: SerumThalliumBand
  band: SerumThalliumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_THALLIUM_REFERENCE_RANGES: readonly SerumThalliumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 4.89 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '4.89 – 24.42 nmol/L',
    },
    {
      id: 'exposure_watch',
      band: 'exposure_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '24.46 – 97.81 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 97.86 nmol/L',
    },
  ] as const

export interface SerumThalliumConversionInput {
  value: number
  unit: SerumThalliumUnit
}

export interface SerumThalliumConversionRawInput {
  value: string
  unit: string
}

export interface SerumThalliumConversionData {
  unit: SerumThalliumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumThalliumBand
  isAboveGeneralRef: boolean
  isExposureWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumThalliumConversionResult =
  | { ok: true; data: SerumThalliumConversionData }
  | { ok: false; error: SerumThalliumErrorCode }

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

export function isValidSerumThalliumUnit(
  value: string
): value is SerumThalliumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumThallium(
  value: number,
  from: SerumThalliumUnit,
  to: SerumThalliumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_THALLIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_THALLIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_THALLIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_THALLIUM_NMOL_PER_UG_L
  }
}

export function classifySerumThallium(ugL: number): SerumThalliumBand {
  if (ugL < SERUM_THALLIUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_THALLIUM_EXPOSURE_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_THALLIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'exposure_watch'
  }
  return 'high_alert'
}

export function calculateSerumThalliumConversion(
  input: SerumThalliumConversionInput
): SerumThalliumConversionResult {
  if (!isValidSerumThalliumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumThallium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_THALLIUM_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_THALLIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumThallium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumThallium(input.value, input.unit, 'nmol_l')
  const band = classifySerumThallium(rawUgL)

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
      isExposureWatchOrAbove:
        band === 'exposure_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateSerumThallium(
  raw: SerumThalliumConversionRawInput
): SerumThalliumConversionResult {
  if (!isValidSerumThalliumUnit(raw.unit)) {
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

  return calculateSerumThalliumConversion({
    value: num,
    unit: raw.unit,
  })
}
