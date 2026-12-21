export type PercentageMode = 'partOf' | 'whatPercent' | 'percentChange' | 'adjustByPercent'

export type AdjustDirection = 'increase' | 'decrease'

export type ChangeDirection = 'increase' | 'decrease' | 'unchanged'

export type PercentageErrorCode =
  | 'empty_input'
  | 'invalid_number'
  | 'divide_by_zero'
  | 'overflow'

export interface PercentageInput {
  mode: PercentageMode
  /** First operand: X (base value / part / initial value) */
  x: string
  /** Second operand: Y (percent / whole / target value) */
  y: string
  /** Only used when mode === 'adjustByPercent' */
  adjustDirection?: AdjustDirection
  /** Decimal precision for formatted display (0-10, default 6) */
  precision?: number
}

export interface PercentageResultData {
  mode: PercentageMode
  x: number
  y: number
  /** Primary numeric result (for whatPercent & percentChange, this is already in % units, e.g. 25 means 25%) */
  value: number
  /** Formatted primary result string without trailing float noise */
  formattedValue: string
  /** Whether primary value is a percentage */
  isPercentResult: boolean
  /** Absolute difference (Y - X for percentChange, or delta for adjustByPercent) */
  delta?: number
  formattedDelta?: string
  /** Direction for percentChange or adjustByPercent */
  direction?: ChangeDirection
  /** Ratio or multiplier (e.g. Y/X or 1 ± Y/100) */
  multiplier?: number
  formattedMultiplier?: string
  /** Human-readable formula with substituted numbers */
  formula: string
}

export type PercentageOutcome =
  | { ok: true; data: PercentageResultData }
  | { ok: false; error: PercentageErrorCode }

const MAX_SAFE_ABS = 1e15

/**
 * Normalize IEEE-754 floating point artifacts (e.g. 0.1 + 0.2 = 0.30000000000000004,
 * 100 * 1.15 = 114.99999999999999, or -0) without losing meaningful precision.
 */
export function cleanFloat(value: number): number {
  if (!Number.isFinite(value)) return value
  if (value === 0) return 0
  const cleaned = Number(value.toPrecision(12))
  return Object.is(cleaned, -0) || cleaned === 0 ? 0 : cleaned
}

/**
 * Format a finite number with up to `maxDecimals` decimal places,
 * trimming trailing zeros and preventing floating-point tails.
 */
export function formatCleanNumber(value: number, maxDecimals = 6): string {
  const cleaned = cleanFloat(value)
  if (!Number.isFinite(cleaned)) return ''
  if (cleaned === 0) return '0'

  const decimals = Math.max(0, Math.min(10, Math.floor(maxDecimals)))
  const factor = 10 ** decimals
  const rounded = Math.round((cleaned + Number.EPSILON * Math.sign(cleaned)) * factor) / factor
  const finalNum = Object.is(rounded, -0) || rounded === 0 ? 0 : cleanFloat(rounded)

  // Use fixed notation for normal magnitudes, trimming trailing zeros
  if (Math.abs(finalNum) < 1e15 && (Math.abs(finalNum) >= 1e-6 || finalNum === 0)) {
    const fixed = finalNum.toFixed(decimals)
    if (decimals === 0) return fixed
    return fixed.replace(/\.?0+$/, '')
  }

  return String(finalNum)
}

function formatFormulaOperand(value: number, precision: number): string {
  const str = formatCleanNumber(value, precision)
  return value < 0 ? `(${str})` : str
}

function parseNumericInput(raw: string): { ok: true; value: number } | { ok: false; error: PercentageErrorCode } {
  const trimmed = raw.trim().replace(/,/g, '')
  if (trimmed === '') {
    return { ok: false, error: 'empty_input' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { ok: false, error: 'invalid_number' }
  }
  if (Math.abs(num) > MAX_SAFE_ABS) {
    return { ok: false, error: 'overflow' }
  }
  return { ok: true, value: num }
}

export function calculatePercentage(input: PercentageInput): PercentageOutcome {
  const precision = input.precision ?? 6
  const parsedX = parseNumericInput(input.x)
  if ('error' in parsedX) return { ok: false, error: parsedX.error }

  const parsedY = parseNumericInput(input.y)
  if ('error' in parsedY) return { ok: false, error: parsedY.error }

  const x = parsedX.value
  const y = parsedY.value
  const fx = formatFormulaOperand(x, precision)
  const fy = formatFormulaOperand(y, precision)

  switch (input.mode) {
    case 'partOf': {
      // What is Y% of X? => X * (Y / 100)
      const raw = (x * y) / 100
      if (!Number.isFinite(raw)) return { ok: false, error: 'overflow' }
      const value = cleanFloat(raw)
      const formattedValue = formatCleanNumber(value, precision)
      const formula = `${fx} × (${fy} ÷ 100) = ${formattedValue}`
      return {
        ok: true,
        data: {
          mode: 'partOf',
          x,
          y,
          value,
          formattedValue,
          isPercentResult: false,
          formula,
        },
      }
    }

    case 'whatPercent': {
      // X is what % of Y? => (X / Y) * 100
      if (y === 0) {
        return { ok: false, error: 'divide_by_zero' }
      }
      const raw = (x / y) * 100
      if (!Number.isFinite(raw)) return { ok: false, error: 'overflow' }
      const value = cleanFloat(raw)
      const formattedValue = formatCleanNumber(value, precision)
      const ratio = cleanFloat(x / y)
      const formattedMultiplier = formatCleanNumber(ratio, precision)
      const formula = `(${fx} ÷ ${fy}) × 100% = ${formattedValue}%`
      return {
        ok: true,
        data: {
          mode: 'whatPercent',
          x,
          y,
          value,
          formattedValue,
          isPercentResult: true,
          multiplier: ratio,
          formattedMultiplier,
          formula,
        },
      }
    }

    case 'percentChange': {
      // Percentage change from X to Y => ((Y - X) / |X|) * 100
      if (x === 0) {
        return { ok: false, error: 'divide_by_zero' }
      }
      const rawDelta = y - x
      const denom = Math.abs(x)
      const rawPct = (rawDelta / denom) * 100
      if (!Number.isFinite(rawDelta) || !Number.isFinite(rawPct)) {
        return { ok: false, error: 'overflow' }
      }
      const delta = cleanFloat(rawDelta)
      const value = cleanFloat(rawPct)
      const formattedDelta = `${delta > 0 ? '+' : ''}${formatCleanNumber(delta, precision)}`
      const formattedValue = `${value > 0 ? '+' : ''}${formatCleanNumber(value, precision)}`
      const direction: ChangeDirection =
        value > 0 ? 'increase' : value < 0 ? 'decrease' : 'unchanged'
      const denomStr = x < 0 ? `|${formatCleanNumber(x, precision)}|` : fx
      const formula = `(${fy} − ${fx}) ÷ ${denomStr} × 100% = ${formattedValue}%`
      const ratio = cleanFloat(y / x)
      return {
        ok: true,
        data: {
          mode: 'percentChange',
          x,
          y,
          value,
          formattedValue,
          isPercentResult: true,
          delta,
          formattedDelta,
          direction,
          multiplier: ratio,
          formattedMultiplier: formatCleanNumber(ratio, precision),
          formula,
        },
      }
    }

    case 'adjustByPercent': {
      // X increased/decreased by Y% => X * (1 ± Y / 100)
      const adjustDir: AdjustDirection = input.adjustDirection ?? 'increase'
      const sign = adjustDir === 'increase' ? 1 : -1
      const rawDelta = sign * ((x * y) / 100)
      const rawValue = x + rawDelta
      const rawFactor = 1 + (sign * y) / 100
      if (!Number.isFinite(rawDelta) || !Number.isFinite(rawValue) || !Number.isFinite(rawFactor)) {
        return { ok: false, error: 'overflow' }
      }
      const delta = cleanFloat(rawDelta)
      const value = cleanFloat(rawValue)
      const multiplier = cleanFloat(rawFactor)
      const formattedValue = formatCleanNumber(value, precision)
      const formattedDelta = `${delta > 0 ? '+' : ''}${formatCleanNumber(delta, precision)}`
      const formattedMultiplier = formatCleanNumber(multiplier, precision)
      const direction: ChangeDirection =
        delta > 0 ? 'increase' : delta < 0 ? 'decrease' : 'unchanged'
      const opSymbol = adjustDir === 'increase' ? '+' : '−'
      const formula = `${fx} × (1 ${opSymbol} ${fy} ÷ 100) = ${formattedValue}`
      return {
        ok: true,
        data: {
          mode: 'adjustByPercent',
          x,
          y,
          value,
          formattedValue,
          isPercentResult: false,
          delta,
          formattedDelta,
          direction,
          multiplier,
          formattedMultiplier,
          formula,
        },
      }
    }
  }
}
