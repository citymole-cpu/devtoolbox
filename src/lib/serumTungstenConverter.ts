export type SerumTungstenUnit = 'ug_l' | 'ug_dl' | 'nmol_l'

export type SerumTungstenBand =
  | 'general_typical'
  | 'mild_watch'
  | 'occupational_watch'
  | 'high_alert'

export type SerumTungstenErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'

/**
 * Serum tungsten (W) clinical conversion basis:
 * - Tungsten standard atomic weight (W): ≈ 183.84 g/mol
 * - 1 µg/L = 0.1 µg/dL = 1000 / 183.84 nmol/L ≈ 5.4395 nmol/L (commonly ≈ 5.44 nmol/L)
 * - 1 µg/dL = 10 µg/L = 10000 / 183.84 nmol/L ≈ 54.3951 nmol/L (commonly ≈ 54.40 nmol/L)
 * - 1 nmol/L = 183.84 / 1000 µg/L = 0.18384 µg/L = 0.018384 µg/dL
 */
export const W_ATOMIC_WEIGHT = 183.84
export const SERUM_TUNGSTEN_UG_DL_PER_UG_L = 0.1
export const SERUM_TUNGSTEN_UG_L_PER_UG_DL = 10
export const SERUM_TUNGSTEN_NMOL_PER_UG_L = 1000 / W_ATOMIC_WEIGHT
export const SERUM_TUNGSTEN_UG_L_PER_NMOL = W_ATOMIC_WEIGHT / 1000
export const SERUM_TUNGSTEN_NMOL_PER_UG_DL =
  (SERUM_TUNGSTEN_UG_L_PER_UG_DL * 1000) / W_ATOMIC_WEIGHT
export const SERUM_TUNGSTEN_UG_DL_PER_NMOL =
  W_ATOMIC_WEIGHT / (SERUM_TUNGSTEN_UG_L_PER_UG_DL * 1000)

export const MIN_SERUM_TUNGSTEN_UG_L = 0.01
export const MAX_SERUM_TUNGSTEN_UG_L = 1000
export const MIN_SERUM_TUNGSTEN_UG_DL = 0.001
export const MAX_SERUM_TUNGSTEN_UG_DL = 100
export const MIN_SERUM_TUNGSTEN_NMOL_L = 0.06
export const MAX_SERUM_TUNGSTEN_NMOL_L = 5439.51

/**
 * Common clinical & occupational reference tiers in µg/L for serum tungsten (W):
 * - < 1.00 µg/L (< 0.100 µg/dL, < 5.44 nmol/L): Typical unexposed general population baseline (serum tungsten is normally very low; many reference labs cite < 1.0 µg/L or lower)
 * - 1.00 – 4.99 µg/L (0.100 – 0.499 µg/dL, 5.44 – 27.14 nmol/L): Mildly elevated / watch tier (susceptible to blood collection needle/stopper/tube contamination, high-tungsten drinking water/diet, or low-level exposure; confirm with trace-element-free draw)
 * - 5.00 – 19.99 µg/L (0.500 – 1.999 µg/dL, 27.20 – 108.74 nmol/L): Occupational exposure watch tier (commonly monitored in cemented carbide / hard metal manufacturing & grinding, tungsten electrode TIG welding, and filament/alloy production; repeat with trace-element-free draw and evaluate with exposure history)
 * - >= 20.00 µg/L (>= 2.000 µg/dL, >= 108.79 nmol/L): Markedly elevated / high alert tier (promptly investigate occupational exposure and drinking water sources, repeat with trace-element-free draw, pair with urinary tungsten & exposure history for medical evaluation, and never self-chelate)
 * Note: Reference intervals vary by laboratory and population; specimens are easily contaminated by blood collection equipment.
 */
export const SERUM_TUNGSTEN_GENERAL_MAX_UG_L = 1.0
export const SERUM_TUNGSTEN_OCCUPATIONAL_WATCH_MIN_UG_L = 5.0
export const SERUM_TUNGSTEN_HIGH_MIN_UG_L = 20.0

export interface SerumTungstenReferenceRow {
  id: SerumTungstenBand
  band: SerumTungstenBand
  ugLRange: string
  ugDlRange: string
  nmolLRange: string
}

export const SERUM_TUNGSTEN_REFERENCE_RANGES: readonly SerumTungstenReferenceRow[] =
  [
    {
      id: 'general_typical',
      band: 'general_typical',
      ugLRange: '< 1.00 µg/L',
      ugDlRange: '< 0.100 µg/dL',
      nmolLRange: '< 5.44 nmol/L',
    },
    {
      id: 'mild_watch',
      band: 'mild_watch',
      ugLRange: '1.00 – 4.99 µg/L',
      ugDlRange: '0.100 – 0.499 µg/dL',
      nmolLRange: '5.44 – 27.14 nmol/L',
    },
    {
      id: 'occupational_watch',
      band: 'occupational_watch',
      ugLRange: '5.00 – 19.99 µg/L',
      ugDlRange: '0.500 – 1.999 µg/dL',
      nmolLRange: '27.20 – 108.74 nmol/L',
    },
    {
      id: 'high_alert',
      band: 'high_alert',
      ugLRange: '≥ 20.00 µg/L',
      ugDlRange: '≥ 2.000 µg/dL',
      nmolLRange: '≥ 108.79 nmol/L',
    },
  ] as const

export interface SerumTungstenConversionInput {
  value: number
  unit: SerumTungstenUnit
}

export interface SerumTungstenConversionRawInput {
  value: string
  unit: string
}

export interface SerumTungstenConversionData {
  unit: SerumTungstenUnit
  rawUgL: number
  rawUgDl: number
  rawNmolL: number
  ugL: number
  ugDl: number
  nmolL: number
  band: SerumTungstenBand
  isAboveGeneralRef: boolean
  isOccupationalWatchOrAbove: boolean
  isHighAlert: boolean
}

export type SerumTungstenConversionResult =
  | { ok: true; data: SerumTungstenConversionData }
  | { ok: false; error: SerumTungstenErrorCode }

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

export function isValidSerumTungstenUnit(
  value: string
): value is SerumTungstenUnit {
  return value === 'ug_l' || value === 'ug_dl' || value === 'nmol_l'
}

export function convertSerumTungsten(
  value: number,
  from: SerumTungstenUnit,
  to: SerumTungstenUnit
): number {
  if (from === to) return value

  let ugL: number
  switch (from) {
    case 'ug_l':
      ugL = value
      break
    case 'ug_dl':
      ugL = value * SERUM_TUNGSTEN_UG_L_PER_UG_DL
      break
    case 'nmol_l':
      ugL = value * SERUM_TUNGSTEN_UG_L_PER_NMOL
      break
  }

  switch (to) {
    case 'ug_l':
      return ugL
    case 'ug_dl':
      return ugL * SERUM_TUNGSTEN_UG_DL_PER_UG_L
    case 'nmol_l':
      return ugL * SERUM_TUNGSTEN_NMOL_PER_UG_L
  }
}

export function classifySerumTungsten(ugL: number): SerumTungstenBand {
  if (ugL < SERUM_TUNGSTEN_GENERAL_MAX_UG_L - 1e-9) {
    return 'general_typical'
  }
  if (ugL < SERUM_TUNGSTEN_OCCUPATIONAL_WATCH_MIN_UG_L - 1e-9) {
    return 'mild_watch'
  }
  if (ugL < SERUM_TUNGSTEN_HIGH_MIN_UG_L - 1e-9) {
    return 'occupational_watch'
  }
  return 'high_alert'
}

export function calculateSerumTungstenConversion(
  input: SerumTungstenConversionInput
): SerumTungstenConversionResult {
  if (!isValidSerumTungstenUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawUgL = convertSerumTungsten(input.value, input.unit, 'ug_l')

  if (
    rawUgL < MIN_SERUM_TUNGSTEN_UG_L - 1e-9 ||
    rawUgL > MAX_SERUM_TUNGSTEN_UG_L + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawUgDl = convertSerumTungsten(input.value, input.unit, 'ug_dl')
  const rawNmolL = convertSerumTungsten(input.value, input.unit, 'nmol_l')
  const band = classifySerumTungsten(rawUgL)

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

export function parseAndCalculateSerumTungsten(
  raw: SerumTungstenConversionRawInput
): SerumTungstenConversionResult {
  if (!isValidSerumTungstenUnit(raw.unit)) {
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

  return calculateSerumTungstenConversion({
    value: num,
    unit: raw.unit,
  })
}
