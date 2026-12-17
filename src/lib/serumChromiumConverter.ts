export type SerumChromiumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumChromiumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'implant_watch'
  | 'high_alert'

export type SerumChromiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum chromium (Cr) clinical conversion basis:
 * - Chromium standard atomic weight (Cr): ≈ 52.00 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 52.00 nmol/L ≈ 19.2308 nmol/L (commonly ≈ 19.23 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 52.00 nmol/L ≈ 192.3077 nmol/L (commonly ≈ 192.31 nmol/L)
 * - 1 nmol/L = 52.00 / 1000 µg/L = 0.052 µg/L = 0.0052 µg/dL
 */
export const CR_ATOMIC_WEIGHT = 52.0
export const SERUM_CHROMIUM_UG_DL_PER_UG_L = 0.1
export const SERUM_CHROMIUM_UG_L_PER_UG_DL = 10
export const SERUM_CHROMIUM_NMOL_PER_UG_L = 1000 / CR_ATOMIC_WEIGHT
export const SERUM_CHROMIUM_UG_L_PER_NMOL = CR_ATOMIC_WEIGHT / 1000
export const SERUM_CHROMIUM_NMOL_PER_UG_DL =
  (SERUM_CHROMIUM_UG_L_PER_UG_DL * 1000) / CR_ATOMIC_WEIGHT
export const SERUM_CHROMIUM_UG_DL_PER_NMOL =
  CR_ATOMIC_WEIGHT / (SERUM_CHROMIUM_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_CHROMIUM_UG_L = 0.05
export const MAX_SERUM_CHROMIUM_UG_L = 1000
export const MIN_SERUM_CHROMIUM_UG_DL = 0.005
export const MAX_SERUM_CHROMIUM_UG_DL = 100
export const MIN_SERUM_CHROMIUM_NMOL_L = 0.97
export const MAX_SERUM_CHROMIUM_NMOL_L = 19230.76

/**
 * Common clinical reference tiers in µg/L for serum chromium (Cr):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 19.23 nmol/L): Typical unexposed general population baseline (serum chromium is normally very low; many labs cite < 0.5–1.4 µg/L)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 19.23 – 95.96 nmol/L): Mildly elevated / watch tier (check stainless-steel blood collection contamination, Cr(III) supplements, or baseline metal-on-metal hip prosthesis release)
 * - 5.00 – 6.99 µg/L (0.500 – 0.699 µg/dL, 96.15 – 134.42 nmol/L): Implant & exposure monitoring tier (approaching common ~7 µg/L metal-on-metal hip prosthesis investigation threshold; evaluate prosthesis wear, occupational exposure, and repeat with trace-element-free draw)
 * - >= 7.00 µg/L (>= 0.700 µg/dL, >= 134.62 nmol/L): Elevated alert tier (reaches/exceeds common ~7 µg/L metal-on-metal hip surveillance threshold; seek medical/orthopedic evaluation with prosthesis & occupational exposure history; never self-chelate)
 * Note: Specimens are highly susceptible to contamination from stainless-steel venipuncture needles/tubes; trivalent Cr(III) and hexavalent Cr(VI) have completely different toxicity profiles; reference intervals vary by laboratory and population.
 */
export const SERUM_CHROMIUM_GENERAL_MAX_UG_L = 1.0
export const SERUM_CHROMIUM_IMPLANT_WATCH_MIN_UG_L = 5.0
export const SERUM_CHROMIUM_HIGH_MIN_UG_L = 7.0

export interface SerumChromiumReferenceRow {
  id: SerumChromiumBand
  band: SerumChromiumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_CHROMIUM_REFERENCE_RANGES: readonly SerumChromiumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 19.23 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '19.23 – 95.96 nmol/L',
    },
    {
      id: 'implant_watch',
      band: 'implant_watch',
      ugLRange: '5.00 – 6.99 µg/L',
      ugDlRange: '0.500 – 0.699 µg/dL',
      nmolLRange: '96.15 – 134.42 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 7.00 µg/L',
      ugDlRange: '≥ 0.700 µg/dL',
      nmolLRange: '≥ 134.62 nmol/L',
    },
  ] as const

export interface SerumChromiumConversionInput {
  value: number
  unit: SerumChromiumUnit
}

export interface SerumChromiumConversionRawInput {
  value: string
  unit: string
}

export interface SerumChromiumConversionData {
  unit: SerumChromiumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumChromiumBand
  isAboveGeneralRef: boolean
  isImplantWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumChromiumConversionResult =
  | { ok: true; data: SerumChromiumConversionData }
  | { ok: false; error: SerumChromiumErrorCode }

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

export function isValidSerumChromiumUnit(
  value: string
): value is SerumChromiumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumChromium(
  value: number,
  from: SerumChromiumUnit,
  to: SerumChromiumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_CHROMIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_CHROMIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_CHROMIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_CHROMIUM_NMOL_PER_UG_L
  }
}

export function classifySerumChromium(ugL: number): SerumChromiumBand {
  if (ugL < SERUM_CHROMIUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_CHROMIUM_IMPLANT_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_CHROMIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'implant_watch'
  }
  return 'high_alert'
}

export function calculateSerumChromiumConversion(
  input: SerumChromiumConversionInput
): SerumChromiumConversionResult {
  if (!isValidSerumChromiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumChromium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_CHROMIUM_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_CHROMIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumChromium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumChromium(input.value, input.unit, 'nmol_l')
  const band = classifySerumChromium(rawUgL)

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

export function parseAndCalculateSerumChromium(
  raw: SerumChromiumConversionRawInput
): SerumChromiumConversionResult {
  if (!isValidSerumChromiumUnit(raw.unit)) {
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

  return calculateSerumChromiumConversion({
    value: num,
    unit: raw.unit,
  })
}
