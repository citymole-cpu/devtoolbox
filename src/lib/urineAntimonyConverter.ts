export type UrineAntimonyUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineAntimonyBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineAntimonyErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary antimony (Sb) clinical conversion basis:
 * - Antimony standard atomic weight (Sb): ≈ 121.76 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 121.76 nmol/L ≈ 8.2129 nmol/L (commonly ≈ 8.21 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 121.76 nmol/L ≈ 82.1288 nmol/L (commonly ≈ 82.13 nmol/L)
 * - 1 nmol/L = 121.76 / 1000 µg/L = 0.12176 µg/L = 0.012176 µg/dL
 */
export const SB_ATOMIC_WEIGHT = 121.76
export const URINE_ANTIMONY_UG_DL_PER_UG_L = 0.1
export const URINE_ANTIMONY_UG_L_PER_UG_DL = 10
export const URINE_ANTIMONY_NMOL_PER_UG_L = 1000 / SB_ATOMIC_WEIGHT
export const URINE_ANTIMONY_UG_L_PER_NMOL = SB_ATOMIC_WEIGHT / 1000
export const URINE_ANTIMONY_NMOL_PER_UG_DL =
  (URINE_ANTIMONY_UG_L_PER_UG_DL * 1000) / SB_ATOMIC_WEIGHT
export const URINE_ANTIMONY_UG_DL_PER_NMOL =
  SB_ATOMIC_WEIGHT / (URINE_ANTIMONY_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_ANTIMONY_UG_L = 0.01
export const MAX_URINE_ANTIMONY_UG_L = 5000
export const MIN_URINE_ANTIMONY_UG_DL = 0.001
export const MAX_URINE_ANTIMONY_UG_DL = 500
export const MIN_URINE_ANTIMONY_NMOL_L = 0.09
export const MAX_URINE_ANTIMONY_NMOL_L = 41064.38

/**
 * Common clinical & occupational reference tiers in µg/L for urinary antimony (Sb):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 8.21 nmol/L): Typical unexposed general population background (most unexposed adults < 0.5–1 µg/L)
 * - 1.00 – 9.99 µg/L (0.100 – 0.999 µg/dL, 8.21 – 82.05 nmol/L): Mildly elevated / watch tier (check environmental/dietary sources, urine concentration via creatinine correction, or low-level exposure; trivalent Sb(III) and pentavalent Sb(V) differ in toxicity profile)
 * - 10.00 – 49.99 µg/L (1.000 – 4.999 µg/dL, 82.13 – 410.56 nmol/L): Occupational exposure watch tier (commonly monitored in flame retardants, alloys, semiconductors, and lead-acid storage batteries; evaluate with urine creatinine correction)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 410.64 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and antimony-containing drug/product exposure, pair with urine creatinine correction & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population. Spot urine results should be evaluated alongside urine creatinine correction (µg/g Cr) and exposure history.
 */
export const URINE_ANTIMONY_GENERAL_MAX_UG_L = 1.0
export const URINE_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L = 10.0
export const URINE_ANTIMONY_HIGH_MIN_UG_L = 50.0

export interface UrineAntimonyReferenceRow {
  id: UrineAntimonyBand
  band: UrineAntimonyBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_ANTIMONY_REFERENCE_RANGES: readonly UrineAntimonyReferenceRow[] =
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
      ugLRange: '1.00 – 9.99 µg/L',
      ugDlRange: '0.100 – 0.999 µg/dL',
      nmolLRange: '8.21 – 82.05 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '10.00 – 49.99 µg/L',
      ugDlRange: '1.000 – 4.999 µg/dL',
      nmolLRange: '82.13 – 410.56 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 410.64 nmol/L',
    },
  ] as const

export interface UrineAntimonyConversionInput {
  value: number
  unit: UrineAntimonyUnit
}

export interface UrineAntimonyConversionRawInput {
  value: string
  unit: string
}

export interface UrineAntimonyConversionData {
  unit: UrineAntimonyUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineAntimonyBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineAntimonyConversionResult =
  | { ok: true; data: UrineAntimonyConversionData }
  | { ok: false; error: UrineAntimonyErrorCode }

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

export function isValidUrineAntimonyUnit(
  value: string
): value is UrineAntimonyUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineAntimony(
  value: number,
  from: UrineAntimonyUnit,
  to: UrineAntimonyUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_ANTIMONY_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_ANTIMONY_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_ANTIMONY_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_ANTIMONY_NMOL_PER_UG_L
  }
}

export function classifyUrineAntimony(ugL: number): UrineAntimonyBand {
  if (ugL < URINE_ANTIMONY_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_ANTIMONY_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineAntimonyConversion(
  input: UrineAntimonyConversionInput
): UrineAntimonyConversionResult {
  if (!isValidUrineAntimonyUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineAntimony(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_ANTIMONY_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_ANTIMONY_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineAntimony(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineAntimony(input.value, input.unit, 'nmol_l')
  const band = classifyUrineAntimony(rawUgL)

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

export function parseAndCalculateUrineAntimony(
  raw: UrineAntimonyConversionRawInput
): UrineAntimonyConversionResult {
  if (!isValidUrineAntimonyUnit(raw.unit)) {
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

  return calculateUrineAntimonyConversion({
    value: num,
    unit: raw.unit,
  })
}
