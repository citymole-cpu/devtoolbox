export type SerumAntimonyUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumAntimonyBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type SerumAntimonyErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum antimony (Sb) clinical conversion basis:
 * - Antimony standard atomic weight (Sb): ≈ 121.76 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 121.76 nmol/L ≈ 8.2129 nmol/L (commonly ≈ 8.21 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 121.76 nmol/L ≈ 82.1288 nmol/L (commonly ≈ 82.13 nmol/L)
 * - 1 nmol/L = 121.76 / 1000 µg/L = 0.12176 µg/L = 0.012176 µg/dL
 */
export const SB_ATOMIC_WEIGHT = 121.76
export const SERUM_ANTIMONY_UG_DL_PER_UG_L = 0.1
export const SERUM_ANTIMONY_UG_L_PER_UG_DL = 10
export const SERUM_ANTIMONY_NMOL_PER_UG_L = 1000 / SB_ATOMIC_WEIGHT
export const SERUM_ANTIMONY_UG_L_PER_NMOL = SB_ATOMIC_WEIGHT / 1000
export const SERUM_ANTIMONY_NMOL_PER_UG_DL =
  (SERUM_ANTIMONY_UG_L_PER_UG_DL * 1000) / SB_ATOMIC_WEIGHT
export const SERUM_ANTIMONY_UG_DL_PER_NMOL =
  SB_ATOMIC_WEIGHT / (SERUM_ANTIMONY_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_ANTIMONY_UG_L = 0.01
export const MAX_SERUM_ANTIMONY_UG_L = 5000
export const MIN_SERUM_ANTIMONY_UG_DL = 0.001
export const MAX_SERUM_ANTIMONY_UG_DL = 500
export const MIN_SERUM_ANTIMONY_NMOL_L = 0.09
export const MAX_SERUM_ANTIMONY_NMOL_L = 41064.38

/**
 * Common clinical & occupational reference tiers in µg/L for serum antimony (Sb):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 8.21 nmol/L): Typical unexposed general population baseline (serum antimony is normally very low; most unexposed adults are well below 1 µg/L)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 8.21 – 40.98 nmol/L): Mildly elevated / watch tier (check collection tube/needle contamination, environmental/dietary intake, or low-level occupational/medication exposure; confirm with trace-element-free draw)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 41.06 – 164.18 nmol/L): Occupational / medication exposure watch tier (occupational exposure such as flame retardants, alloys, and semiconductors, or antimony-containing medications such as pentavalent antimonial antiparasitics; evaluate with exposure history)
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 164.26 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and antimony-containing medications, pair with urinary antimony & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population; trivalent Sb(III) and pentavalent Sb(V) differ in toxicity profile.
 */
export const SERUM_ANTIMONY_GENERAL_MAX_UG_L = 1.0
export const SERUM_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L = 5.0
export const SERUM_ANTIMONY_HIGH_MIN_UG_L = 20.0

export interface SerumAntimonyReferenceRow {
  id: SerumAntimonyBand
  band: SerumAntimonyBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_ANTIMONY_REFERENCE_RANGES: readonly SerumAntimonyReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 8.21 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '8.21 – 40.98 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '41.06 – 164.18 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 164.26 nmol/L',
    },
  ] as const

export interface SerumAntimonyConversionInput {
  value: number
  unit: SerumAntimonyUnit
}

export interface SerumAntimonyConversionRawInput {
  value: string
  unit: string
}

export interface SerumAntimonyConversionData {
  unit: SerumAntimonyUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumAntimonyBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumAntimonyConversionResult =
  | { ok: true; data: SerumAntimonyConversionData }
  | { ok: false; error: SerumAntimonyErrorCode }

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

export function isValidSerumAntimonyUnit(
  value: string
): value is SerumAntimonyUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumAntimony(
  value: number,
  from: SerumAntimonyUnit,
  to: SerumAntimonyUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_ANTIMONY_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_ANTIMONY_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_ANTIMONY_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_ANTIMONY_NMOL_PER_UG_L
  }
}

export function classifySerumAntimony(ugL: number): SerumAntimonyBand {
  if (ugL < SERUM_ANTIMONY_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_ANTIMONY_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateSerumAntimonyConversion(
  input: SerumAntimonyConversionInput
): SerumAntimonyConversionResult {
  if (!isValidSerumAntimonyUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumAntimony(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_ANTIMONY_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_ANTIMONY_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumAntimony(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumAntimony(input.value, input.unit, 'nmol_l')
  const band = classifySerumAntimony(rawUgL)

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

export function parseAndCalculateSerumAntimony(
  raw: SerumAntimonyConversionRawInput
): SerumAntimonyConversionResult {
  if (!isValidSerumAntimonyUnit(raw.unit)) {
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

  return calculateSerumAntimonyConversion({
    value: num,
    unit: raw.unit,
  })
}
