export type UrineChromiumUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineChromiumBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineChromiumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary chromium (Cr) clinical conversion basis:
 * - Chromium standard atomic weight (Cr): ≈ 52.00 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 52.00 nmol/L ≈ 19.2308 nmol/L (commonly ≈ 19.23 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 52.00 nmol/L ≈ 192.3077 nmol/L (commonly ≈ 192.31 nmol/L)
 * - 1 nmol/L = 52.00 / 1000 µg/L = 0.052 µg/L = 0.0052 µg/dL
 */
export const CR_ATOMIC_WEIGHT = 52.0
export const URINE_CHROMIUM_UG_DL_PER_UG_L = 0.1
export const URINE_CHROMIUM_UG_L_PER_UG_DL = 10
export const URINE_CHROMIUM_NMOL_PER_UG_L = 1000 / CR_ATOMIC_WEIGHT
export const URINE_CHROMIUM_UG_L_PER_NMOL = CR_ATOMIC_WEIGHT / 1000
export const URINE_CHROMIUM_NMOL_PER_UG_DL =
  (URINE_CHROMIUM_UG_L_PER_UG_DL * 1000) / CR_ATOMIC_WEIGHT
export const URINE_CHROMIUM_UG_DL_PER_NMOL =
  CR_ATOMIC_WEIGHT / (URINE_CHROMIUM_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_CHROMIUM_UG_L = 0.05
export const MAX_URINE_CHROMIUM_UG_L = 1000
export const MIN_URINE_CHROMIUM_UG_DL = 0.005
export const MAX_URINE_CHROMIUM_UG_DL = 100
export const MIN_URINE_CHROMIUM_NMOL_L = 0.97
export const MAX_URINE_CHROMIUM_NMOL_L = 19230.76

/**
 * Common clinical & occupational reference tiers in µg/L for urinary chromium (Cr):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 38.46 nmol/L): Typical unexposed general population baseline (many labs cite < 1.0–2.0 µg/L)
 * - 2.00 – 9.99 µg/L (0.200 – 0.999 µg/dL, 38.46 – 192.12 nmol/L): Mildly elevated / watch tier (could reflect hydration concentration, Cr(III) dietary supplements, cobalt-chromium implant wear, or low-level exposure; below common occupational ~10 µg/L shift threshold)
 * - 10.00 – 24.99 µg/L (1.000 – 2.499 µg/dL, 192.31 – 480.58 nmol/L): Occupational watch tier (reaches/exceeds common ~10 µg/L or ~10 µg/g Cr shift-increase monitoring threshold for hexavalent chromium in electroplating, stainless-steel welding, or leather tanning)
 * - >= 25.00 µg/L (>= 2.500 µg/dL, >= 480.77 nmol/L): Markedly elevated / BEI alert tier (reaches/exceeds common ~25 µg/L or ~25 µg/g Cr end-of-workweek occupational biological limit; promptly check occupational exposure & evaluate clinically with creatinine correction; never self-chelate)
 * Note: Urinary chromium is primarily used for occupational hexavalent chromium Cr(VI) monitoring (electroplating, welding, leather tanning), whereas trivalent chromium Cr(III) is an essential trace nutrient with an entirely different toxicity profile. Reference intervals vary by laboratory and population.
 */
export const URINE_CHROMIUM_GENERAL_MAX_UG_L = 2.0
export const URINE_CHROMIUM_OCCUPATIONAL_WATCH_MIN_UG_L = 10.0
export const URINE_CHROMIUM_HIGH_MIN_UG_L = 25.0

export interface UrineChromiumReferenceRow {
  id: UrineChromiumBand
  band: UrineChromiumBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_CHROMIUM_REFERENCE_RANGES: readonly UrineChromiumReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 38.46 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 9.99 µg/L',
      ugDlRange: '0.200 – 0.999 µg/dL',
      nmolLRange: '38.46 – 192.12 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '10.00 – 24.99 µg/L',
      ugDlRange: '1.000 – 2.499 µg/dL',
      nmolLRange: '192.31 – 480.58 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 25.00 µg/L',
      ugDlRange: '≥ 2.500 µg/dL',
      nmolLRange: '≥ 480.77 nmol/L',
    },
  ] as const

export interface UrineChromiumConversionInput {
  value: number
  unit: UrineChromiumUnit
}

export interface UrineChromiumConversionRawInput {
  value: string
  unit: string
}

export interface UrineChromiumConversionData {
  unit: UrineChromiumUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineChromiumBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineChromiumConversionResult =
  | { ok: true; data: UrineChromiumConversionData }
  | { ok: false; error: UrineChromiumErrorCode }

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

export function isValidUrineChromiumUnit(
  value: string
): value is UrineChromiumUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineChromium(
  value: number,
  from: UrineChromiumUnit,
  to: UrineChromiumUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_CHROMIUM_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_CHROMIUM_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_CHROMIUM_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_CHROMIUM_NMOL_PER_UG_L
  }
}

export function classifyUrineChromium(ugL: number): UrineChromiumBand {
  if (ugL < URINE_CHROMIUM_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_CHROMIUM_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_CHROMIUM_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineChromiumConversion(
  input: UrineChromiumConversionInput
): UrineChromiumConversionResult {
  if (!isValidUrineChromiumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineChromium(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_CHROMIUM_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_CHROMIUM_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineChromium(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineChromium(input.value, input.unit, 'nmol_l')
  const band = classifyUrineChromium(rawUgL)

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

export function parseAndCalculateUrineChromium(
  raw: UrineChromiumConversionRawInput
): UrineChromiumConversionResult {
  if (!isValidUrineChromiumUnit(raw.unit)) {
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

  return calculateUrineChromiumConversion({
    value: num,
    unit: raw.unit,
  })
}
