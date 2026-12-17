export type UrineCobaltUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type UrineCobaltBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type UrineCobaltErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Urinary cobalt (Co) clinical conversion basis:
 * - Cobalt standard atomic weight (Co): ≈ 58.93 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 58.93 nmol/L ≈ 16.9693 nmol/L (commonly ≈ 16.97 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 58.93 nmol/L ≈ 169.6929 nmol/L (commonly ≈ 169.69 nmol/L)
 * - 1 nmol/L = 58.93 / 1000 µg/L = 0.05893 µg/L = 0.005893 µg/dL
 */
export const CO_ATOMIC_WEIGHT = 58.93
export const URINE_COBALT_UG_DL_PER_UG_L = 0.1
export const URINE_COBALT_UG_L_PER_UG_DL = 10
export const URINE_COBALT_NMOL_PER_UG_L = 1000 / CO_ATOMIC_WEIGHT
export const URINE_COBALT_UG_L_PER_NMOL = CO_ATOMIC_WEIGHT / 1000
export const URINE_COBALT_NMOL_PER_UG_DL =
  (URINE_COBALT_UG_L_PER_UG_DL * 1000) / CO_ATOMIC_WEIGHT
export const URINE_COBALT_UG_DL_PER_NMOL =
  CO_ATOMIC_WEIGHT / (URINE_COBALT_UG_L_PER_UG_DL * 1000)

export const MIN_URINE_COBALT_UG_L = 0.05
export const MAX_URINE_COBALT_UG_L = 1000
export const MIN_URINE_COBALT_UG_DL = 0.005
export const MAX_URINE_COBALT_UG_DL = 100
export const MIN_URINE_COBALT_NMOL_L = 0.85
export const MAX_URINE_COBALT_NMOL_L = 16969.28

/**
 * Common clinical & occupational reference tiers in µg/L for urinary cobalt (Co):
 * - < 2.00 µg/L (< 0.200 µg/dL, < 33.94 nmol/L): Typical unexposed general population baseline (many labs cite < 1.0–2.0 µg/L)
 * - 2.00 – 14.99 µg/L (0.200 – 1.499 µg/dL, 33.94 – 254.37 nmol/L): Mildly elevated / watch tier (could reflect hydration concentration, Vitamin B12 supplementation—which is NOT cobalt poisoning, mild metal-on-metal prosthesis wear, or low-level exposure; below common ~15 µg/L occupational BEI threshold)
 * - 15.00 – 49.99 µg/L (1.500 – 4.999 µg/dL, 254.54 – 848.29 nmol/L): Occupational BEI / prosthesis watch tier (reaches/exceeds common ~15 µg/L end-of-workweek occupational biological exposure index for hard-metal / cemented carbide or battery manufacturing, or notable metal-on-metal implant wear)
 * - >= 50.00 µg/L (>= 5.000 µg/dL, >= 848.46 nmol/L): Markedly elevated / high alert tier (substantially exceeds ~15 µg/L occupational BEI; promptly investigate occupational or prosthesis exposure, pair with urine creatinine correction & clinical evaluation, and never self-chelate)
 * Note: Vitamin B12 (cobalamin) contains a cobalt atom and supplementation can raise urinary cobalt, which does NOT equal inorganic cobalt poisoning. Reference intervals vary by laboratory and population.
 */
export const URINE_COBALT_GENERAL_MAX_UG_L = 2.0
export const URINE_COBALT_OCCUPATIONAL_WATCH_MIN_UG_L = 15.0
export const URINE_COBALT_HIGH_MIN_UG_L = 50.0

export interface UrineCobaltReferenceRow {
  id: UrineCobaltBand
  band: UrineCobaltBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const URINE_COBALT_REFERENCE_RANGES: readonly UrineCobaltReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 2.00 µg/L',
      ugDlRange: '< 0.200 µg/dL',
      nmolLRange: '< 33.94 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '2.00 – 14.99 µg/L',
      ugDlRange: '0.200 – 1.499 µg/dL',
      nmolLRange: '33.94 – 254.37 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '15.00 – 49.99 µg/L',
      ugDlRange: '1.500 – 4.999 µg/dL',
      nmolLRange: '254.54 – 848.29 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 50.00 µg/L',
      ugDlRange: '≥ 5.000 µg/dL',
      nmolLRange: '≥ 848.46 nmol/L',
    },
  ] as const

export interface UrineCobaltConversionInput {
  value: number
  unit: UrineCobaltUnit
}

export interface UrineCobaltConversionRawInput {
  value: string
  unit: string
}

export interface UrineCobaltConversionData {
  unit: UrineCobaltUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: UrineCobaltBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type UrineCobaltConversionResult =
  | { ok: true; data: UrineCobaltConversionData }
  | { ok: false; error: UrineCobaltErrorCode }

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

export function isValidUrineCobaltUnit(value: string): value is UrineCobaltUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertUrineCobalt(
  value: number,
  from: UrineCobaltUnit,
  to: UrineCobaltUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * URINE_COBALT_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * URINE_COBALT_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * URINE_COBALT_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * URINE_COBALT_NMOL_PER_UG_L
  }
}

export function classifyUrineCobalt(ugL: number): UrineCobaltBand {
  if (ugL < URINE_COBALT_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < URINE_COBALT_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < URINE_COBALT_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateUrineCobaltConversion(
  input: UrineCobaltConversionInput
): UrineCobaltConversionResult {
  if (!isValidUrineCobaltUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertUrineCobalt(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_URINE_COBALT_UG_L - 1e-9 ||
    rawUgL > MAX_URINE_COBALT_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertUrineCobalt(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertUrineCobalt(input.value, input.unit, 'nmol_l')
  const band = classifyUrineCobalt(rawUgL)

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

export function parseAndCalculateUrineCobalt(
  raw: UrineCobaltConversionRawInput
): UrineCobaltConversionResult {
  if (!isValidUrineCobaltUnit(raw.unit)) {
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

  return calculateUrineCobaltConversion({
    value: num,
    unit: raw.unit,
  })
}
