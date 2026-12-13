export type VisionInputUnit =
  | 'decimal'
  | 'snellen20'
  | 'snellen6'
  | 'logmar'
  | 'diopter'
  | 'degrees'

export type VisionErrorCode =
  | 'empty_input'
  | 'invalid_unit'
  | 'invalid_number'
  | 'invalid_snellen_format'
  | 'snellen_non_positive'
  | 'decimal_out_of_range'
  | 'snellen_out_of_range'
  | 'logmar_out_of_range'
  | 'diopter_positive_not_supported'
  | 'diopter_out_of_range'
  | 'degrees_negative_not_supported'
  | 'degrees_out_of_range'

export type VisionLevel =
  | 'excellent'
  | 'normal'
  | 'mild_loss'
  | 'moderate_loss'
  | 'severe_loss'

export interface VisionInput {
  unit: VisionInputUnit
  value: string
}

export interface EyeVisionResult {
  inputUnit: VisionInputUnit
  normalizedInput: string
  /** Exact decimal visual acuity (unrounded, e.g. 1.0, 0.5). */
  rawDecimal: number
  /** Decimal visual acuity rounded to 2 decimal places. */
  decimal: number
  /** Exact logMAR = -log10(rawDecimal). */
  rawLogMar: number
  /** logMAR rounded to 2 decimal places. */
  logMar: number
  /** Chinese 5-point logarithmic scale (L = 5 + log10(rawDecimal)). */
  fivePoint: number
  /** Snellen 20 ft denominator (20 / X). */
  snellen20Denominator: number
  snellen20Formatted: string
  /** Snellen 6 m denominator (6 / X). */
  snellen6Denominator: number
  snellen6Formatted: string
  /** Empirical approximate myopia diopter (<= 0, e.g. -1.50). 0 if decimal >= 1.0. */
  approxDiopterRaw: number
  /** Approximate myopia diopter rounded to nearest 0.25 D step. */
  approxDiopterStep: number
  /** Approximate myopia range [low, high] in negative diopters (step 0.25 D). */
  approxDiopterRange: [number, number]
  /** Empirical approximate myopia degrees (>= 0, e.g. 150). */
  approxDegreesRaw: number
  /** Approximate myopia degrees rounded to nearest 25 degrees. */
  approxDegreesStep: number
  /** Approximate myopia degree range [low, high] (>= 0). */
  approxDegreesRange: [number, number]
  /** Whether acuity is >= 1.0 (emmetropic or better; myopia estimate is 0). */
  isNormalOrBetter: boolean
  /** Clinical / WHO-inspired acuity level classification. */
  level: VisionLevel
}

export type EyeConversionResult =
  | { ok: true; data: EyeVisionResult }
  | { ok: false; error: VisionErrorCode }

export interface BilateralVisionResult {
  od: EyeConversionResult
  os: EyeConversionResult
  bothValid: boolean
  /** Absolute difference in logMAR between OD and OS when both valid. */
  logMarDiff: number | null
  /** Absolute difference in approximate diopters between OD and OS when both valid. */
  approxDiopterDiff: number | null
  /** Absolute difference in approximate degrees between OD and OS when both valid. */
  approxDegreesDiff: number | null
  /** True when estimated refractive difference >= 2.50 D (250 degrees). */
  anisometropiaRisk: boolean
  betterEye: 'od' | 'os' | 'equal' | null
}

export interface VisionReferenceRow {
  decimal: number
  snellen20: string
  snellen6: string
  logMar: number
  fivePoint: number
  approxDiopter: number
  approxDegrees: number
  level: VisionLevel
}

export const MIN_DECIMAL_ACUITY = 0.01
export const MAX_DECIMAL_ACUITY = 2.5
export const MIN_LOGMAR = -0.4
export const MAX_LOGMAR = 2.0
export const MIN_MYOPIA_DIOPTER = -10.0
export const MAX_MYOPIA_DIOPTER = 0.0
export const MIN_MYOPIA_DEGREES = 0
export const MAX_MYOPIA_DEGREES = 1000
/** Empirical scale: |D| ≈ 5 * logMAR (i.e. 0.50 D per 0.1 logMAR step below 1.0). */
export const EMPIRICAL_DIOPTER_PER_LOGMAR = 5.0
export const ANISOMETROPIA_THRESHOLD_D = 2.5

const VALID_UNITS: readonly VisionInputUnit[] = [
  'decimal',
  'snellen20',
  'snellen6',
  'logmar',
  'diopter',
  'degrees',
]

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor
  return Math.abs(rounded) < 1e-12 ? 0 : rounded
}

function roundToStep(value: number, step: number): number {
  const rounded = Math.round(value / step) * step
  return Math.abs(rounded) < 1e-12 ? 0 : roundTo(rounded, 2)
}

function formatNumberTrim(value: number, maxDecimals: number): string {
  const rounded = roundTo(value, maxDecimals)
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

export function classifyVisionLevel(decimal: number): VisionLevel {
  if (decimal >= 1.2) return 'excellent'
  if (decimal >= 0.8) return 'normal'
  if (decimal >= 0.5) return 'mild_loss'
  if (decimal >= 0.3) return 'moderate_loss'
  return 'severe_loss'
}

/**
 * Convert decimal visual acuity to empirical approximate myopia diopters (<= 0).
 * For decimal >= 1.0 (logMAR <= 0), returns 0 D.
 */
export function decimalToApproxMyopiaDiopter(decimal: number): number {
  if (decimal >= 1.0) return 0
  const logMar = -Math.log10(decimal)
  return -EMPIRICAL_DIOPTER_PER_LOGMAR * logMar
}

/**
 * Convert myopia diopter (<= 0, e.g. -1.50) to approximate decimal visual acuity.
 */
export function approxMyopiaDiopterToDecimal(diopter: number): number {
  if (diopter >= 0) return 1.0
  const logMar = Math.abs(diopter) / EMPIRICAL_DIOPTER_PER_LOGMAR
  return Math.pow(10, -logMar)
}

function parseStrictFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  // Reject non-numeric suffixes/prefixes like "1.0a" or "Infinity"
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseSnellenInput(
  raw: string,
  defaultNumerator: 20 | 6
): { ok: true; decimal: number; normalized: string } | { ok: false; error: VisionErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, error: 'empty_input' }

  if (trimmed.includes('/')) {
    const parts = trimmed.split('/')
    if (parts.length !== 2) {
      return { ok: false, error: 'invalid_snellen_format' }
    }
    const numerator = parseStrictFiniteNumber(parts[0])
    const denominator = parseStrictFiniteNumber(parts[1])
    if (numerator === null || denominator === null) {
      return { ok: false, error: 'invalid_snellen_format' }
    }
    if (numerator <= 0 || denominator <= 0) {
      return { ok: false, error: 'snellen_non_positive' }
    }
    const decimal = numerator / denominator
    if (decimal < MIN_DECIMAL_ACUITY || decimal > MAX_DECIMAL_ACUITY) {
      return { ok: false, error: 'snellen_out_of_range' }
    }
    return {
      ok: true,
      decimal,
      normalized: `${formatNumberTrim(numerator, 2)}/${formatNumberTrim(denominator, 2)}`,
    }
  }

  // Allow typing just the denominator (e.g. "40" in 20/X mode -> 20/40)
  const denom = parseStrictFiniteNumber(trimmed)
  if (denom === null) {
    return { ok: false, error: 'invalid_snellen_format' }
  }
  if (denom <= 0) {
    return { ok: false, error: 'snellen_non_positive' }
  }
  const decimal = defaultNumerator / denom
  if (decimal < MIN_DECIMAL_ACUITY || decimal > MAX_DECIMAL_ACUITY) {
    return { ok: false, error: 'snellen_out_of_range' }
  }
  return {
    ok: true,
    decimal,
    normalized: `${defaultNumerator}/${formatNumberTrim(denom, 2)}`,
  }
}

function buildEyeResult(
  inputUnit: VisionInputUnit,
  normalizedInput: string,
  rawDecimal: number
): EyeVisionResult {
  const rawLogMar = -Math.log10(rawDecimal)
  const fivePointRaw = 5 + Math.log10(rawDecimal)
  const snellen20Denom = 20 / rawDecimal
  const snellen6Denom = 6 / rawDecimal

  const approxDiopterRaw = decimalToApproxMyopiaDiopter(rawDecimal)
  const approxDiopterStep = roundToStep(approxDiopterRaw, 0.25)
  const approxDegreesRaw = Math.abs(approxDiopterRaw) * 100
  const approxDegreesStep = Math.round(approxDegreesRaw / 25) * 25

  const isNormalOrBetter = rawDecimal >= 1.0 - 1e-9

  let approxDiopterRange: [number, number]
  let approxDegreesRange: [number, number]
  if (isNormalOrBetter) {
    approxDiopterRange = [0, 0]
    approxDegreesRange = [0, 0]
  } else {
    const absD = Math.abs(approxDiopterStep)
    const margin = absD >= 4.0 ? 0.75 : absD >= 2.0 ? 0.5 : 0.25
    const lowAbs = Math.max(0.25, roundToStep(absD - margin, 0.25))
    const highAbs = roundToStep(absD + margin, 0.25)
    approxDiopterRange = [roundTo(-lowAbs, 2), roundTo(-highAbs, 2)]
    approxDegreesRange = [Math.round(lowAbs * 100), Math.round(highAbs * 100)]
  }

  const snellen20Denominator = roundTo(snellen20Denom, 1)
  const snellen6Denominator = roundTo(snellen6Denom, 1)

  return {
    inputUnit,
    normalizedInput,
    rawDecimal,
    decimal: roundTo(rawDecimal, 2),
    rawLogMar: Math.abs(rawLogMar) < 1e-12 ? 0 : rawLogMar,
    logMar: roundTo(rawLogMar, 2),
    fivePoint: roundTo(fivePointRaw, 2),
    snellen20Denominator,
    snellen20Formatted: `20/${formatNumberTrim(snellen20Denominator, 1)}`,
    snellen6Denominator,
    snellen6Formatted: `6/${formatNumberTrim(snellen6Denominator, 1)}`,
    approxDiopterRaw: roundTo(approxDiopterRaw, 2),
    approxDiopterStep,
    approxDiopterRange,
    approxDegreesRaw: Math.round(approxDegreesRaw),
    approxDegreesStep,
    approxDegreesRange,
    isNormalOrBetter,
    level: classifyVisionLevel(rawDecimal),
  }
}

export function convertVisionInput(input: VisionInput): EyeConversionResult {
  if (!VALID_UNITS.includes(input.unit)) {
    return { ok: false, error: 'invalid_unit' }
  }

  const trimmed = typeof input.value === 'string' ? input.value.trim() : ''
  if (!trimmed) {
    return { ok: false, error: 'empty_input' }
  }

  if (input.unit === 'decimal') {
    const num = parseStrictFiniteNumber(trimmed)
    if (num === null) return { ok: false, error: 'invalid_number' }
    if (num < MIN_DECIMAL_ACUITY || num > MAX_DECIMAL_ACUITY) {
      return { ok: false, error: 'decimal_out_of_range' }
    }
    return { ok: true, data: buildEyeResult('decimal', formatNumberTrim(num, 2), num) }
  }

  if (input.unit === 'snellen20') {
    const parsed = parseSnellenInput(trimmed, 20)
    if ('error' in parsed) return { ok: false, error: parsed.error }
    return { ok: true, data: buildEyeResult('snellen20', parsed.normalized, parsed.decimal) }
  }

  if (input.unit === 'snellen6') {
    const parsed = parseSnellenInput(trimmed, 6)
    if ('error' in parsed) return { ok: false, error: parsed.error }
    return { ok: true, data: buildEyeResult('snellen6', parsed.normalized, parsed.decimal) }
  }

  if (input.unit === 'logmar') {
    const num = parseStrictFiniteNumber(trimmed)
    if (num === null) return { ok: false, error: 'invalid_number' }
    if (num < MIN_LOGMAR - 1e-9 || num > MAX_LOGMAR + 1e-9) {
      return { ok: false, error: 'logmar_out_of_range' }
    }
    const decimal = Math.pow(10, -num)
    return { ok: true, data: buildEyeResult('logmar', formatNumberTrim(num, 2), decimal) }
  }

  if (input.unit === 'diopter') {
    const num = parseStrictFiniteNumber(trimmed)
    if (num === null) return { ok: false, error: 'invalid_number' }
    if (num > 0) {
      return { ok: false, error: 'diopter_positive_not_supported' }
    }
    if (num < MIN_MYOPIA_DIOPTER || num > MAX_MYOPIA_DIOPTER) {
      return { ok: false, error: 'diopter_out_of_range' }
    }
    const decimal = approxMyopiaDiopterToDecimal(num)
    const normalized = num === 0 ? '0.00' : roundTo(num, 2).toFixed(2)
    return { ok: true, data: buildEyeResult('diopter', normalized, decimal) }
  }

  // input.unit === 'degrees'
  const num = parseStrictFiniteNumber(trimmed)
  if (num === null) return { ok: false, error: 'invalid_number' }
  if (num < 0) {
    return { ok: false, error: 'degrees_negative_not_supported' }
  }
  if (num < MIN_MYOPIA_DEGREES || num > MAX_MYOPIA_DEGREES) {
    return { ok: false, error: 'degrees_out_of_range' }
  }
  const diopter = -num / 100
  const decimal = approxMyopiaDiopterToDecimal(diopter)
  return { ok: true, data: buildEyeResult('degrees', String(Math.round(num)), decimal) }
}

export function convertBilateralVision(
  odInput: VisionInput,
  osInput: VisionInput
): BilateralVisionResult {
  const od = convertVisionInput(odInput)
  const os = convertVisionInput(osInput)

  if (!od.ok || !os.ok) {
    return {
      od,
      os,
      bothValid: false,
      logMarDiff: null,
      approxDiopterDiff: null,
      approxDegreesDiff: null,
      anisometropiaRisk: false,
      betterEye: null,
    }
  }

  const logMarDiff = roundTo(Math.abs(od.data.rawLogMar - os.data.rawLogMar), 2)
  const approxDiopterDiff = roundTo(
    Math.abs(od.data.approxDiopterRaw - os.data.approxDiopterRaw),
    2
  )
  const approxDegreesDiff = Math.round(
    Math.abs(od.data.approxDegreesRaw - os.data.approxDegreesRaw)
  )
  const anisometropiaRisk = approxDiopterDiff >= ANISOMETROPIA_THRESHOLD_D - 1e-9

  let betterEye: 'od' | 'os' | 'equal' = 'equal'
  if (od.data.rawDecimal > os.data.rawDecimal + 1e-6) {
    betterEye = 'od'
  } else if (os.data.rawDecimal > od.data.rawDecimal + 1e-6) {
    betterEye = 'os'
  }

  return {
    od,
    os,
    bothValid: true,
    logMarDiff,
    approxDiopterDiff,
    approxDegreesDiff,
    anisometropiaRisk,
    betterEye,
  }
}

/**
 * Format an EyeVisionResult back into a suitable input string when switching units in UI.
 */
export function formatResultForUnit(data: EyeVisionResult, targetUnit: VisionInputUnit): string {
  switch (targetUnit) {
    case 'decimal':
      return formatNumberTrim(data.decimal, 2)
    case 'snellen20':
      return data.snellen20Formatted
    case 'snellen6':
      return data.snellen6Formatted
    case 'logmar':
      return data.logMar.toFixed(2)
    case 'diopter':
      return data.approxDiopterStep === 0 ? '0.00' : data.approxDiopterStep.toFixed(2)
    case 'degrees':
      return String(data.approxDegreesStep)
  }
}

const REFERENCE_DECIMALS = [
  2.0, 1.5, 1.2, 1.0, 0.8, 0.6, 0.5, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05,
] as const

export const VISION_REFERENCE_TABLE: readonly VisionReferenceRow[] = REFERENCE_DECIMALS.map(
  dec => {
    const res = buildEyeResult('decimal', String(dec), dec)
    return {
      decimal: res.decimal,
      snellen20: res.snellen20Formatted,
      snellen6: res.snellen6Formatted,
      logMar: res.logMar,
      fivePoint: res.fivePoint,
      approxDiopter: res.approxDiopterStep,
      approxDegrees: res.approxDegreesStep,
      level: res.level,
    }
  }
)
