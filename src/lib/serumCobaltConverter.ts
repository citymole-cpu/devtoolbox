export type SerumCobaltUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumCobaltBand =
  | 'general_typical'
  | 'mild_watch'
  | 'implant_watch'
  | 'high_alert'

export type SerumCobaltErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum / whole-blood cobalt (Co) clinical conversion basis:
 * - Cobalt standard atomic weight (Co): ≈ 58.93 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 58.93 nmol/L ≈ 16.9693 nmol/L (commonly ≈ 16.97 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 58.93 nmol/L ≈ 169.6929 nmol/L (commonly ≈ 169.69 nmol/L)
 * - 1 nmol/L = 58.93 / 1000 µg/L = 0.05893 µg/L = 0.005893 µg/dL
 * - Important matrix caveat: serum and whole-blood cobalt concentrations/reference thresholds are NOT directly interchangeable.
 */
export const CO_ATOMIC_WEIGHT = 58.93
export const SERUM_COBALT_UG_DL_PER_UG_L = 0.1
export const SERUM_COBALT_UG_L_PER_UG_DL = 10
export const SERUM_COBALT_NMOL_PER_UG_L = 1000 / CO_ATOMIC_WEIGHT
export const SERUM_COBALT_UG_L_PER_NMOL = CO_ATOMIC_WEIGHT / 1000
export const SERUM_COBALT_NMOL_PER_UG_DL =
  (SERUM_COBALT_UG_L_PER_UG_DL * 1000) / CO_ATOMIC_WEIGHT
export const SERUM_COBALT_UG_DL_PER_NMOL =
  CO_ATOMIC_WEIGHT / (SERUM_COBALT_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_COBALT_UG_L = 0.05
export const MAX_SERUM_COBALT_UG_L = 1000
export const MIN_SERUM_COBALT_UG_DL = 0.005
export const MAX_SERUM_COBALT_UG_DL = 100
export const MIN_SERUM_COBALT_NMOL_L = 0.85
export const MAX_SERUM_COBALT_NMOL_L = 16969.28

/**
 * Common clinical reference tiers in µg/L for serum/blood cobalt (Co):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 16.97 nmol/L): Typical unexposed general population baseline (blood/serum cobalt is normally very low; many labs cite < 0.5–1.0 µg/L)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 16.97 – 84.68 nmol/L): Mildly elevated / follow-up tier (may reflect well-functioning metal-on-metal hip prosthesis release, Vitamin B12 / cobalt supplements, or minor exposure)
 * - 5.00 – 6.99 µg/L (0.500 – 0.699 µg/dL, 84.85 – 118.62 nmol/L): Implant wear / exposure watch tier (approaching common ~7 µg/L metal-on-metal hip prosthesis investigation threshold; evaluate prosthesis type, wear, and occupational exposure)
 * - >= 7.00 µg/L (>= 0.700 µg/dL, >= 118.78 nmol/L): Markedly elevated / surveillance alert tier (reaches/exceeds common ~7 µg/L metal-on-metal hip surveillance threshold; severely elevated levels can affect myocardium, thyroid, and nervous system—evaluate prosthesis type and symptoms with a physician, and never self-chelate)
 * Note: Serum and whole-blood cobalt matrices/thresholds are NOT directly interchangeable. Reference intervals vary by laboratory and population.
 */
export const SERUM_COBALT_GENERAL_MAX_UG_L = 1.0
export const SERUM_COBALT_IMPLANT_WATCH_MIN_UG_L = 5.0
export const SERUM_COBALT_HIGH_MIN_UG_L = 7.0

export interface SerumCobaltReferenceRow {
  id: SerumCobaltBand
  band: SerumCobaltBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_COBALT_REFERENCE_RANGES: readonly SerumCobaltReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 16.97 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '16.97 – 84.68 nmol/L',
    },
    {
      id: 'implant_watch',
      band: 'implant_watch',
      ugLRange: '5.00 – 6.99 µg/L',
      ugDlRange: '0.500 – 0.699 µg/dL',
      nmolLRange: '84.85 – 118.62 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 7.00 µg/L',
      ugDlRange: '≥ 0.700 µg/dL',
      nmolLRange: '≥ 118.78 nmol/L',
    },
  ] as const

export interface SerumCobaltConversionInput {
  value: number
  unit: SerumCobaltUnit
}

export interface SerumCobaltConversionRawInput {
  value: string
  unit: string
}

export interface SerumCobaltConversionData {
  unit: SerumCobaltUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumCobaltBand
  isAboveGeneralRef: boolean
  isImplantWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumCobaltConversionResult =
  | { ok: true; data: SerumCobaltConversionData }
  | { ok: false; error: SerumCobaltErrorCode }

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

export function isValidSerumCobaltUnit(value: string): value is SerumCobaltUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumCobalt(
  value: number,
  from: SerumCobaltUnit,
  to: SerumCobaltUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_COBALT_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_COBALT_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_COBALT_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_COBALT_NMOL_PER_UG_L
  }
}

export function classifySerumCobalt(ugL: number): SerumCobaltBand {
  if (ugL < SERUM_COBALT_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_COBALT_IMPLANT_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_COBALT_HIGH_MIN_UG_L - 1e-9) {
    return 'implant_watch'
  }
  return 'high_alert'
}

export function calculateSerumCobaltConversion(
  input: SerumCobaltConversionInput
): SerumCobaltConversionResult {
  if (!isValidSerumCobaltUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumCobalt(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_COBALT_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_COBALT_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumCobalt(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumCobalt(input.value, input.unit, 'nmol_l')
  const band = classifySerumCobalt(rawUgL)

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
      isImplantWatchOrAbove:
        band === 'implant_watch' || band === 'high_alert',
      isHighAlert: band === 'high_alert',
    },
  }
}

export function parseAndCalculateSerumCobalt(
  raw: SerumCobaltConversionRawInput
): SerumCobaltConversionResult {
  if (!isValidSerumCobaltUnit(raw.unit)) {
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

  return calculateSerumCobaltConversion({
    value: num,
    unit: raw.unit,
  })
}
