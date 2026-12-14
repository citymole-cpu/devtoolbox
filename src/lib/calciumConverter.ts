export type CalciumUnit = 'mg_dl' | 'mmol_l' | 'meq_l'
export type AlbuminUnit = 'g_dl' | 'g_l'

export type CalciumBand =
  | 'severe_low'
  | 'low'
  | 'normal'
  | 'mild_high'
  | 'moderate_high'
  | 'severe_high'

export type CalciumErrorCode =
  | 'invalid_unit'
  | 'empty_value'
  | 'invalid_value'
  | 'non_positive_value'
  | 'value_out_of_range'
  | 'invalid_albumin_unit'
  | 'invalid_albumin'
  | 'non_positive_albumin'
  | 'albumin_out_of_range'

/**
 * Serum total calcium clinical conversion factors (Ca atomic weight ≈ 40.08 g/mol, valence 2+):
 * - 1 mg/dL = 0.2495 mmol/L (10 / 40.08 ≈ 0.249501)
 * - 1 mmol/L = 2 mEq/L (divalent Ca²⁺)
 * - 1 mg/dL = 0.499 mEq/L (0.2495 × 2)
 *
 * Payne albumin-corrected calcium formula (designed mainly for hypoalbuminemia < 4.0 g/dL):
 * - Corrected Ca (mg/dL) = Measured Ca (mg/dL) + 0.8 × (4.0 − Albumin [g/dL])
 */
export const CALCIUM_MMOL_PER_MG_DL = 0.2495
export const CALCIUM_MEQ_PER_MMOL = 2
export const CALCIUM_MEQ_PER_MG_DL = 0.499

export const ALBUMIN_CORRECTION_SLOPE = 0.8
export const ALBUMIN_REFERENCE_G_DL = 4.0
export const ALBUMIN_G_L_PER_G_DL = 10

export const MIN_CALCIUM_MG_DL = 2
export const MAX_CALCIUM_MG_DL = 25
export const MIN_CALCIUM_MMOL_L = 0.5
export const MAX_CALCIUM_MMOL_L = 6.23
export const MIN_CALCIUM_MEQ_L = 1
export const MAX_CALCIUM_MEQ_L = 12.47

export const MIN_ALBUMIN_G_DL = 0.5
export const MAX_ALBUMIN_G_DL = 7
export const MIN_ALBUMIN_G_L = 5
export const MAX_ALBUMIN_G_L = 70

export const CALCIUM_SEVERE_LOW_MAX_MG_DL = 7.0
export const CALCIUM_NORMAL_LOW_MG_DL = 8.5
export const CALCIUM_NORMAL_HIGH_MG_DL = 10.5
export const CALCIUM_MILD_HIGH_MAX_MG_DL = 12.0
export const CALCIUM_MODERATE_HIGH_MAX_MG_DL = 14.0

export interface CalciumReferenceRow {
  id: CalciumBand
  band: CalciumBand
  mgDlRange: string
  mmolLRange: string
  meqLRange: string
}

export const CALCIUM_REFERENCE_RANGES: readonly CalciumReferenceRow[] = [
  {
    id: 'severe_low',
    band: 'severe_low',
    mgDlRange: '< 7.0 mg/dL',
    mmolLRange: '< 1.75 mmol/L',
    meqLRange: '< 3.49 mEq/L',
  },
  {
    id: 'low',
    band: 'low',
    mgDlRange: '7.0 – 8.4 mg/dL',
    mmolLRange: '1.75 – 2.11 mmol/L',
    meqLRange: '3.49 – 4.23 mEq/L',
  },
  {
    id: 'normal',
    band: 'normal',
    mgDlRange: '8.5 – 10.5 mg/dL',
    mmolLRange: '2.12 – 2.62 mmol/L',
    meqLRange: '4.24 – 5.24 mEq/L',
  },
  {
    id: 'mild_high',
    band: 'mild_high',
    mgDlRange: '10.6 – 11.9 mg/dL',
    mmolLRange: '2.63 – 2.99 mmol/L',
    meqLRange: '5.25 – 5.98 mEq/L',
  },
  {
    id: 'moderate_high',
    band: 'moderate_high',
    mgDlRange: '12.0 – 13.9 mg/dL',
    mmolLRange: '2.99 – 3.49 mmol/L',
    meqLRange: '5.99 – 6.98 mEq/L',
  },
  {
    id: 'severe_high',
    band: 'severe_high',
    mgDlRange: '≥ 14.0 mg/dL',
    mmolLRange: '≥ 3.49 mmol/L',
    meqLRange: '≥ 6.99 mEq/L',
  },
] as const

export interface CalciumConversionInput {
  value: number
  unit: CalciumUnit
  albumin?: number
  albuminUnit?: AlbuminUnit
}

export interface CalciumConversionRawInput {
  value: string
  unit: string
  albumin?: string
  albuminUnit?: string
}

export interface AlbuminCorrectedCalciumData {
  albuminUnit: AlbuminUnit
  albuminGDl: number
  albuminGL: number
  deltaMgDl: number
  rawMgDl: number
  rawMmolL: number
  rawMeqL: number
  mgDl: number
  mmolL: number
  meqL: number
  band: CalciumBand
  isHypoalbuminemia: boolean
  isHyperalbuminemia: boolean
}

export interface CalciumConversionData {
  unit: CalciumUnit
  rawMgDl: number
  rawMmolL: number
  rawMeqL: number
  mgDl: number
  mmolL: number
  meqL: number
  band: CalciumBand
  corrected: AlbuminCorrectedCalciumData | null
}

export type CalciumConversionResult =
  | { ok: true; data: CalciumConversionData }
  | { ok: false; error: CalciumErrorCode }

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

export function isValidCalciumUnit(value: string): value is CalciumUnit {
  return value === 'mg_dl' || value === 'mmol_l' || value === 'meq_l'
}

export function isValidAlbuminUnit(value: string): value is AlbuminUnit {
  return value === 'g_dl' || value === 'g_l'
}

export function convertCalcium(
  value: number,
  from: CalciumUnit,
  to: CalciumUnit
): number {
  if (from === to) return value

  let mmolL: number
  switch (from) {
    case 'mg_dl':
      mmolL = value * CALCIUM_MMOL_PER_MG_DL
      break
    case 'mmol_l':
      mmolL = value
      break
    case 'meq_l':
      mmolL = value / CALCIUM_MEQ_PER_MMOL
      break
  }

  switch (to) {
    case 'mg_dl':
      return mmolL / CALCIUM_MMOL_PER_MG_DL
    case 'mmol_l':
      return mmolL
    case 'meq_l':
      return mmolL * CALCIUM_MEQ_PER_MMOL
  }
}

export function convertAlbumin(
  value: number,
  from: AlbuminUnit,
  to: AlbuminUnit
): number {
  if (from === to) return value
  return from === 'g_dl'
    ? value * ALBUMIN_G_L_PER_G_DL
    : value / ALBUMIN_G_L_PER_G_DL
}

export function classifyCalcium(mgDl: number): CalciumBand {
  if (mgDl < CALCIUM_SEVERE_LOW_MAX_MG_DL - 1e-9) return 'severe_low'
  if (mgDl < CALCIUM_NORMAL_LOW_MG_DL - 1e-9) return 'low'
  if (mgDl <= CALCIUM_NORMAL_HIGH_MG_DL + 1e-9) return 'normal'
  if (mgDl < CALCIUM_MILD_HIGH_MAX_MG_DL - 1e-9) return 'mild_high'
  if (mgDl < CALCIUM_MODERATE_HIGH_MAX_MG_DL - 1e-9) return 'moderate_high'
  return 'severe_high'
}

export function calculateCalciumConversion(
  input: CalciumConversionInput
): CalciumConversionResult {
  if (!isValidCalciumUnit(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.value)) {
    return { ok: false, error: 'invalid_value' }
  }
  if (input.value <= 0) {
    return { ok: false, error: 'non_positive_value' }
  }

  const rawMgDl = convertCalcium(input.value, input.unit, 'mg_dl')

  if (
    rawMgDl < MIN_CALCIUM_MG_DL - 1e-9 ||
    rawMgDl > MAX_CALCIUM_MG_DL + 1e-9
  ) {
    return { ok: false, error: 'value_out_of_range' }
  }

  const rawMmolL = convertCalcium(input.value, input.unit, 'mmol_l')
  const rawMeqL = convertCalcium(input.value, input.unit, 'meq_l')

  let corrected: AlbuminCorrectedCalciumData | null = null
  if (input.albumin !== undefined) {
    const albUnit: AlbuminUnit = input.albuminUnit ?? 'g_dl'
    if (!isValidAlbuminUnit(albUnit)) {
      return { ok: false, error: 'invalid_albumin_unit' }
    }
    if (!Number.isFinite(input.albumin)) {
      return { ok: false, error: 'invalid_albumin' }
    }
    if (input.albumin <= 0) {
      return { ok: false, error: 'non_positive_albumin' }
    }

    const albuminGDl = convertAlbumin(input.albumin, albUnit, 'g_dl')
    if (
      albuminGDl < MIN_ALBUMIN_G_DL - 1e-9 ||
      albuminGDl > MAX_ALBUMIN_G_DL + 1e-9
    ) {
      return { ok: false, error: 'albumin_out_of_range' }
    }

    const albuminGL = convertAlbumin(albuminGDl, 'g_dl', 'g_l')
    const deltaMgDl =
      ALBUMIN_CORRECTION_SLOPE * (ALBUMIN_REFERENCE_G_DL - albuminGDl)
    const correctedRawMgDl = rawMgDl + deltaMgDl
    const correctedRawMmolL = convertCalcium(correctedRawMgDl, 'mg_dl', 'mmol_l')
    const correctedRawMeqL = convertCalcium(correctedRawMgDl, 'mg_dl', 'meq_l')

    corrected = {
      albuminUnit: albUnit,
      albuminGDl: roundTo(albuminGDl, 2),
      albuminGL: roundTo(albuminGL, 1),
      deltaMgDl: roundTo(deltaMgDl, 2),
      rawMgDl: correctedRawMgDl,
      rawMmolL: correctedRawMmolL,
      rawMeqL: correctedRawMeqL,
      mgDl: roundTo(correctedRawMgDl, 2),
      mmolL: roundTo(correctedRawMmolL, 2),
      meqL: roundTo(correctedRawMeqL, 2),
      band: classifyCalcium(correctedRawMgDl),
      isHypoalbuminemia: albuminGDl < ALBUMIN_REFERENCE_G_DL - 1e-9,
      isHyperalbuminemia: albuminGDl > ALBUMIN_REFERENCE_G_DL + 1e-9,
    }
  }

  return {
    ok: true,
    data: {
      unit: input.unit,
      rawMgDl,
      rawMmolL,
      rawMeqL,
      mgDl: roundTo(rawMgDl, 2),
      mmolL: roundTo(rawMmolL, 2),
      meqL: roundTo(rawMeqL, 2),
      band: classifyCalcium(rawMgDl),
      corrected,
    },
  }
}

export function parseAndCalculateCalcium(
  raw: CalciumConversionRawInput
): CalciumConversionResult {
  if (!isValidCalciumUnit(raw.unit)) {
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

  const rawAlbumin = raw.albumin?.trim() ?? ''
  let albumin: number | undefined
  let albuminUnit: AlbuminUnit = 'g_dl'

  if (raw.albuminUnit !== undefined) {
    if (!isValidAlbuminUnit(raw.albuminUnit)) {
      return { ok: false, error: 'invalid_albumin_unit' }
    }
    albuminUnit = raw.albuminUnit
  }

  if (rawAlbumin) {
    const parsedAlb = parseStrictNumber(rawAlbumin)
    if (parsedAlb === null || !Number.isFinite(parsedAlb)) {
      return { ok: false, error: 'invalid_albumin' }
    }
    albumin = parsedAlb
  }

  return calculateCalciumConversion({
    value: num,
    unit: raw.unit,
    albumin,
    albuminUnit,
  })
}
