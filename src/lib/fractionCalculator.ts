export type FractionOp = 'add' | 'subtract' | 'multiply' | 'divide'

export type FractionErrorCode =
  | 'empty_input'
  | 'invalid_number'
  | 'denominator_zero'
  | 'divide_by_zero'
  | 'overflow'

export interface Fraction {
  numerator: bigint
  denominator: bigint
}

export interface MixedNumber {
  negative: boolean
  whole: bigint
  numerator: bigint
  denominator: bigint
}

export interface FractionInputField {
  whole?: string
  numerator: string
  denominator: string
}

export interface DecimalConversionInfo {
  /** Formatted decimal string rounded to requested precision */
  decimal: string
  /** Exact decimal representation with repeating cycle in parentheses, e.g. 0.(3), if found */
  repeating: string | null
  /** Whether the decimal terminates cleanly without rounding */
  isExact: boolean
  /** Formatted percentage string (without trailing % symbol) */
  percent: string
  /** Whether the percentage terminates cleanly without rounding */
  isPercentExact: boolean
}

export type CalculationStep =
  | {
      type: 'mixed_to_improper'
      side: 'A' | 'B'
      mixed: string
      formula: string
      result: string
    }
  | {
      type: 'reduce_input'
      side: 'A' | 'B'
      before: string
      gcd: string
      after: string
    }
  | {
      type: 'common_denominator'
      lcd: string
      aDen: string
      bDen: string
      aFactor: string
      bFactor: string
      aExpanded: string
      bExpanded: string
    }
  | {
      type: 'combine_numerators'
      op: 'add' | 'subtract'
      aNum: string
      bNum: string
      lcd: string
      resultNum: string
      unreduced: string
    }
  | {
      type: 'multiply_fractions'
      aNum: string
      aDen: string
      bNum: string
      bDen: string
      resultNum: string
      resultDen: string
      unreduced: string
    }
  | {
      type: 'divide_reciprocal'
      aStr: string
      bStr: string
      reciprocalStr: string
      expression: string
    }
  | {
      type: 'reduce_result'
      before: string
      gcd: string
      after: string
      alreadyReduced: boolean
    }
  | {
      type: 'to_mixed'
      improper: string
      quotient: string
      remainder: string
      denominator: string
      mixed: string
    }
  | {
      type: 'decimal_to_raw'
      input: string
      numerator: string
      denominator: string
      rawFraction: string
    }
  | {
      type: 'percent_to_raw'
      input: string
      decimal: string
      numerator: string
      denominator: string
      rawFraction: string
    }

export interface ParsedFractionInfo {
  originalRaw: string
  wasMixed: boolean
  wasReducedOnInput: boolean
  rawNumerator: bigint
  rawDenominator: bigint
  inputGcd: bigint
  value: Fraction
  mixed: MixedNumber
}

export interface FractionCalcData {
  op: FractionOp
  inputA: ParsedFractionInfo
  inputB: ParsedFractionInfo
  lcd?: bigint
  unreduced: Fraction
  gcd: bigint
  result: Fraction
  mixed: MixedNumber
  formattedResult: string
  formattedMixed: string
  conversion: DecimalConversionInfo
  steps: CalculationStep[]
}

export interface SimplifyResultData {
  input: Fraction
  gcd: bigint
  result: Fraction
  mixed: MixedNumber
  alreadyReduced: boolean
  formattedResult: string
  formattedMixed: string
  conversion: DecimalConversionInfo
  steps: CalculationStep[]
}

export interface MixedToImproperData {
  whole: bigint
  numerator: bigint
  denominator: bigint
  negative: boolean
  unreduced: Fraction
  gcd: bigint
  result: Fraction
  mixed: MixedNumber
  formattedResult: string
  formattedMixed: string
  conversion: DecimalConversionInfo
  steps: CalculationStep[]
}

export interface ValueToFractionData {
  input: string
  raw: Fraction
  gcd: bigint
  result: Fraction
  mixed: MixedNumber
  formattedResult: string
  formattedMixed: string
  conversion: DecimalConversionInfo
  steps: CalculationStep[]
}

export type Outcome<T> =
  | { ok: true; data: T }
  | { ok: false; error: FractionErrorCode }

function fail(res: { ok: boolean; error?: FractionErrorCode }): { ok: false; error: FractionErrorCode } {
  return { ok: false, error: res.error ?? 'invalid_number' }
}

const MAX_INPUT_DIGITS = 30
const MAX_RESULT_DIGITS = 80
const INTEGER_PATTERN = /^[+-]?\d+$/
const DECIMAL_PATTERN = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/

export function bigAbs(n: bigint): bigint {
  return n < 0n ? -n : n
}

export function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a)
  let y = bigAbs(b)
  while (y !== 0n) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

export function bigLcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n
  const g = bigGcd(a, b)
  return (bigAbs(a) / g) * bigAbs(b)
}

function normalizeSign(num: bigint, den: bigint): Fraction {
  if (den < 0n) {
    return { numerator: -num, denominator: -den }
  }
  return { numerator: num, denominator: den }
}

function checkDigitLimit(n: bigint, limit = MAX_RESULT_DIGITS): boolean {
  const s = bigAbs(n).toString()
  return s.length <= limit
}

export function reduceFraction(
  numerator: bigint,
  denominator: bigint
):
  | { ok: true; value: Fraction; gcd: bigint; normalized: Fraction }
  | { ok: false; error: FractionErrorCode } {
  if (denominator === 0n) {
    return { ok: false, error: 'denominator_zero' }
  }
  const normalized = normalizeSign(numerator, denominator)
  if (normalized.numerator === 0n) {
    return {
      ok: true,
      value: { numerator: 0n, denominator: 1n },
      gcd: normalized.denominator,
      normalized,
    }
  }
  const g = bigGcd(normalized.numerator, normalized.denominator)
  return {
    ok: true,
    value: {
      numerator: normalized.numerator / g,
      denominator: normalized.denominator / g,
    },
    gcd: g,
    normalized,
  }
}

export function toMixedNumber(f: Fraction): MixedNumber {
  const norm = normalizeSign(f.numerator, f.denominator)
  const negative = norm.numerator < 0n
  const absNum = bigAbs(norm.numerator)
  const whole = absNum / norm.denominator
  const remainder = absNum % norm.denominator
  return {
    negative: negative && (whole !== 0n || remainder !== 0n),
    whole,
    numerator: remainder,
    denominator: norm.denominator,
  }
}

export function formatFraction(f: Fraction, alwaysShowDen = false): string {
  const norm = normalizeSign(f.numerator, f.denominator)
  if (norm.numerator === 0n) {
    return alwaysShowDen ? `0/${norm.denominator.toString()}` : '0'
  }
  if (!alwaysShowDen && norm.denominator === 1n) {
    return norm.numerator.toString()
  }
  return `${norm.numerator.toString()}/${norm.denominator.toString()}`
}

export function formatMixedNumber(m: MixedNumber): string {
  if (m.whole === 0n && m.numerator === 0n) return '0'
  const sign = m.negative ? '-' : ''
  if (m.numerator === 0n) return `${sign}${m.whole.toString()}`
  if (m.whole === 0n) return `${sign}${m.numerator.toString()}/${m.denominator.toString()}`
  return `${sign}${m.whole.toString()} ${m.numerator.toString()}/${m.denominator.toString()}`
}

/**
 * Format mixed number with Chinese separator "又" (e.g. 2又1/3), or standard fallback for integers/proper fractions.
 */
export function formatMixedNumberZh(m: MixedNumber): string {
  if (m.whole === 0n && m.numerator === 0n) return '0'
  const sign = m.negative ? '-' : ''
  if (m.numerator === 0n) return `${sign}${m.whole.toString()}`
  if (m.whole === 0n) return `${sign}${m.numerator.toString()}/${m.denominator.toString()}`
  return `${sign}${m.whole.toString()}又${m.numerator.toString()}/${m.denominator.toString()}`
}

function parseStrictBigInt(raw: string): Outcome<bigint> {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, error: 'empty_input' }
  if (!INTEGER_PATTERN.test(trimmed)) return { ok: false, error: 'invalid_number' }
  const digits = trimmed.replace(/^[+-]/, '').replace(/^0+/, '') || '0'
  if (digits.length > MAX_INPUT_DIGITS) return { ok: false, error: 'overflow' }
  try {
    return { ok: true, data: BigInt(trimmed) }
  } catch {
    return { ok: false, error: 'invalid_number' }
  }
}

export function parseFractionField(
  field: FractionInputField,
  allowMixed = true
): Outcome<ParsedFractionInfo> {
  const wholeRaw = allowMixed ? (field.whole ?? '').trim() : ''
  const numRaw = (field.numerator ?? '').trim()
  const denRaw = (field.denominator ?? '').trim()

  // All empty
  if (!wholeRaw && !numRaw && !denRaw) {
    return { ok: false, error: 'empty_input' }
  }

  // Whole-number only (mixed mode with empty numerator & denominator)
  if (wholeRaw && !numRaw && !denRaw) {
    const wRes = parseStrictBigInt(wholeRaw)
    if (!wRes.ok) return fail(wRes)
    const val: Fraction = { numerator: wRes.data, denominator: 1n }
    return {
      ok: true,
      data: {
        originalRaw: wRes.data.toString(),
        wasMixed: false,
        wasReducedOnInput: false,
        rawNumerator: wRes.data,
        rawDenominator: 1n,
        inputGcd: 1n,
        value: val,
        mixed: toMixedNumber(val),
      },
    }
  }

  // Missing numerator or denominator
  if (!numRaw || !denRaw) {
    return { ok: false, error: 'empty_input' }
  }

  const numRes = parseStrictBigInt(numRaw)
  if (!numRes.ok) return fail(numRes)
  const denRes = parseStrictBigInt(denRaw)
  if (!denRes.ok) return fail(denRes)

  if (denRes.data === 0n) {
    return { ok: false, error: 'denominator_zero' }
  }

  let rawNum = numRes.data
  let rawDen = denRes.data
  let wasMixed = false
  let originalRaw = `${rawNum.toString()}/${rawDen.toString()}`

  if (wholeRaw) {
    const wRes = parseStrictBigInt(wholeRaw)
    if (!wRes.ok) return fail(wRes)
    const w = wRes.data
    if (w !== 0n) {
      // Avoid ambiguous signs like "-2" and "-1/3" or "-2" and "1/-3"
      if (numRes.data < 0n || denRes.data < 0n) {
        return { ok: false, error: 'invalid_number' }
      }
      wasMixed = true
      const absW = bigAbs(w)
      const combinedAbs = absW * rawDen + rawNum
      rawNum = w < 0n ? -combinedAbs : combinedAbs
      originalRaw = `${w.toString()} ${numRes.data.toString()}/${denRes.data.toString()}`
    }
  }

  if (!checkDigitLimit(rawNum) || !checkDigitLimit(rawDen)) {
    return { ok: false, error: 'overflow' }
  }

  const reduced = reduceFraction(rawNum, rawDen)
  if (!reduced.ok) return fail(reduced)

  return {
    ok: true,
    data: {
      originalRaw,
      wasMixed,
      wasReducedOnInput: reduced.gcd > 1n && reduced.normalized.numerator !== 0n,
      rawNumerator: reduced.normalized.numerator,
      rawDenominator: reduced.normalized.denominator,
      inputGcd: reduced.gcd,
      value: reduced.value,
      mixed: toMixedNumber(reduced.value),
    },
  }
}

/**
 * Exact BigInt long division yielding rounded decimal string and repeating cycle notation.
 */
function longDivide(
  numerator: bigint,
  denominator: bigint,
  precision: number
): { rounded: string; repeating: string | null; isExact: boolean } {
  const safePrecision = Math.max(0, Math.min(20, Math.floor(precision)))
  if (numerator === 0n) {
    return { rounded: '0', repeating: null, isExact: true }
  }
  const negative = (numerator < 0n) !== (denominator < 0n)
  const absNum = bigAbs(numerator)
  const absDen = bigAbs(denominator)

  const intPart = absNum / absDen
  let rem = absNum % absDen
  if (rem === 0n) {
    const s = `${negative ? '-' : ''}${intPart.toString()}`
    return { rounded: s, repeating: null, isExact: true }
  }

  // Generate digits for rounding (safePrecision + 1 guard digit)
  const digits: number[] = []
  let exactTerminated = false
  for (let i = 0; i <= safePrecision; i++) {
    rem *= 10n
    const d = Number(rem / absDen)
    digits.push(d)
    rem %= absDen
    if (rem === 0n) {
      exactTerminated = true
      break
    }
  }

  let roundedStr: string
  let isExact = exactTerminated && digits.length <= safePrecision

  if (digits.length > safePrecision) {
    // Round half up at guard digit
    const guard = digits[safePrecision]
    const kept = digits.slice(0, safePrecision)
    let intValue = intPart
    if (guard >= 5) {
      let carry = 1
      for (let i = kept.length - 1; i >= 0 && carry; i--) {
        const sum = kept[i] + carry
        kept[i] = sum % 10
        carry = Math.floor(sum / 10)
      }
      if (carry) {
        intValue += 1n
      }
    }
    const frac = kept.join('').replace(/0+$/, '')
    const isZeroResult = intValue === 0n && !frac
    const sign = negative && !isZeroResult ? '-' : ''
    roundedStr = frac ? `${sign}${intValue.toString()}.${frac}` : `${sign}${intValue.toString()}`
    isExact = false
  } else {
    const frac = digits.join('').replace(/0+$/, '')
    const sign = negative ? '-' : ''
    roundedStr = frac ? `${sign}${intPart.toString()}.${frac}` : `${sign}${intPart.toString()}`
    isExact = true
  }

  // Detect repeating decimal cycle (up to 64 digits) if non-terminating
  let repeating: string | null = null
  if (!isExact || (!exactTerminated && digits.length > safePrecision)) {
    const maxCycleSearch = 64
    const seen = new Map<string, number>()
    const repDigits: string[] = []
    let r = absNum % absDen
    for (let idx = 0; idx < maxCycleSearch && r !== 0n; idx++) {
      const key = r.toString()
      if (seen.has(key)) {
        const start = seen.get(key)!
        const nonRep = repDigits.slice(0, start).join('')
        const cycle = repDigits.slice(start).join('')
        const sign = negative ? '-' : ''
        repeating = `${sign}${intPart.toString()}.${nonRep}(${cycle})`
        break
      }
      seen.set(key, idx)
      r *= 10n
      repDigits.push((r / absDen).toString())
      r %= absDen
    }
  }

  return { rounded: roundedStr, repeating, isExact }
}

export function fractionToDecimalAndPercent(
  f: Fraction,
  precision = 6
): DecimalConversionInfo {
  const norm = normalizeSign(f.numerator, f.denominator)
  const dec = longDivide(norm.numerator, norm.denominator, precision)
  const pctPrecision = Math.max(0, Math.min(20, Math.floor(precision) - 2 >= 2 ? Math.floor(precision) - 2 : Math.floor(precision)))
  const pct = longDivide(norm.numerator * 100n, norm.denominator, pctPrecision)
  return {
    decimal: dec.rounded,
    repeating: dec.repeating,
    isExact: dec.isExact,
    percent: pct.rounded,
    isPercentExact: pct.isExact,
  }
}

export function calculateFractionOp(
  aField: FractionInputField,
  bField: FractionInputField,
  op: FractionOp,
  options?: { allowMixed?: boolean; precision?: number }
): Outcome<FractionCalcData> {
  const allowMixed = options?.allowMixed ?? true
  const precision = options?.precision ?? 6

  const parsedA = parseFractionField(aField, allowMixed)
  if (!parsedA.ok) return fail(parsedA)
  const parsedB = parseFractionField(bField, allowMixed)
  if (!parsedB.ok) return fail(parsedB)

  const infoA = parsedA.data
  const infoB = parsedB.data

  const steps: CalculationStep[] = []

  // Step: mixed to improper on inputs
  if (infoA.wasMixed) {
    const w = parseStrictBigInt((aField.whole ?? '').trim())
    const n = parseStrictBigInt(aField.numerator.trim())
    const d = parseStrictBigInt(aField.denominator.trim())
    if (w.ok && n.ok && d.ok) {
      const signPrefix = w.data < 0n ? '-' : ''
      const absW = bigAbs(w.data).toString()
      steps.push({
        type: 'mixed_to_improper',
        side: 'A',
        mixed: infoA.originalRaw,
        formula: `${signPrefix}(${absW} × ${d.data.toString()} + ${n.data.toString()}) / ${d.data.toString()}`,
        result: `${infoA.rawNumerator.toString()}/${infoA.rawDenominator.toString()}`,
      })
    }
  }
  if (infoB.wasMixed) {
    const w = parseStrictBigInt((bField.whole ?? '').trim())
    const n = parseStrictBigInt(bField.numerator.trim())
    const d = parseStrictBigInt(bField.denominator.trim())
    if (w.ok && n.ok && d.ok) {
      const signPrefix = w.data < 0n ? '-' : ''
      const absW = bigAbs(w.data).toString()
      steps.push({
        type: 'mixed_to_improper',
        side: 'B',
        mixed: infoB.originalRaw,
        formula: `${signPrefix}(${absW} × ${d.data.toString()} + ${n.data.toString()}) / ${d.data.toString()}`,
        result: `${infoB.rawNumerator.toString()}/${infoB.rawDenominator.toString()}`,
      })
    }
  }

  // Step: reduce inputs if reducible
  if (infoA.wasReducedOnInput) {
    steps.push({
      type: 'reduce_input',
      side: 'A',
      before: `${infoA.rawNumerator.toString()}/${infoA.rawDenominator.toString()}`,
      gcd: infoA.inputGcd.toString(),
      after: formatFraction(infoA.value, true),
    })
  }
  if (infoB.wasReducedOnInput) {
    steps.push({
      type: 'reduce_input',
      side: 'B',
      before: `${infoB.rawNumerator.toString()}/${infoB.rawDenominator.toString()}`,
      gcd: infoB.inputGcd.toString(),
      after: formatFraction(infoB.value, true),
    })
  }

  const a = infoA.value
  const b = infoB.value

  let unreducedNum: bigint
  let unreducedDen: bigint
  let lcd: bigint | undefined

  if (op === 'add' || op === 'subtract') {
    lcd = bigLcm(a.denominator, b.denominator)
    const aFactor = lcd / a.denominator
    const bFactor = lcd / b.denominator
    const aNumExp = a.numerator * aFactor
    const bNumExp = b.numerator * bFactor

    if (a.denominator !== b.denominator) {
      steps.push({
        type: 'common_denominator',
        lcd: lcd.toString(),
        aDen: a.denominator.toString(),
        bDen: b.denominator.toString(),
        aFactor: aFactor.toString(),
        bFactor: bFactor.toString(),
        aExpanded: `${aNumExp.toString()}/${lcd.toString()}`,
        bExpanded: `${bNumExp.toString()}/${lcd.toString()}`,
      })
    }

    unreducedNum = op === 'add' ? aNumExp + bNumExp : aNumExp - bNumExp
    unreducedDen = lcd

    steps.push({
      type: 'combine_numerators',
      op,
      aNum: aNumExp.toString(),
      bNum: bNumExp.toString(),
      lcd: lcd.toString(),
      resultNum: unreducedNum.toString(),
      unreduced: `${unreducedNum.toString()}/${unreducedDen.toString()}`,
    })
  } else if (op === 'multiply') {
    unreducedNum = a.numerator * b.numerator
    unreducedDen = a.denominator * b.denominator
    steps.push({
      type: 'multiply_fractions',
      aNum: a.numerator.toString(),
      aDen: a.denominator.toString(),
      bNum: b.numerator.toString(),
      bDen: b.denominator.toString(),
      resultNum: unreducedNum.toString(),
      resultDen: unreducedDen.toString(),
      unreduced: `${unreducedNum.toString()}/${unreducedDen.toString()}`,
    })
  } else {
    // divide
    if (b.numerator === 0n) {
      return { ok: false, error: 'divide_by_zero' }
    }
    const recip = normalizeSign(b.denominator, b.numerator)
    steps.push({
      type: 'divide_reciprocal',
      aStr: formatFraction(a, true),
      bStr: formatFraction(b, true),
      reciprocalStr: formatFraction(recip, true),
      expression: `${formatFraction(a, true)} × ${formatFraction(recip, true)}`,
    })
    unreducedNum = a.numerator * recip.numerator
    unreducedDen = a.denominator * recip.denominator
    steps.push({
      type: 'multiply_fractions',
      aNum: a.numerator.toString(),
      aDen: a.denominator.toString(),
      bNum: recip.numerator.toString(),
      bDen: recip.denominator.toString(),
      resultNum: unreducedNum.toString(),
      resultDen: unreducedDen.toString(),
      unreduced: `${unreducedNum.toString()}/${unreducedDen.toString()}`,
    })
  }

  if (!checkDigitLimit(unreducedNum) || !checkDigitLimit(unreducedDen)) {
    return { ok: false, error: 'overflow' }
  }

  const reducedRes = reduceFraction(unreducedNum, unreducedDen)
  if (!reducedRes.ok) return fail(reducedRes)

  const result = reducedRes.value
  const unreduced = reducedRes.normalized
  const mixed = toMixedNumber(result)

  steps.push({
    type: 'reduce_result',
    before: `${unreduced.numerator.toString()}/${unreduced.denominator.toString()}`,
    gcd: reducedRes.gcd.toString(),
    after: formatFraction(result),
    alreadyReduced: reducedRes.gcd === 1n || unreduced.numerator === 0n,
  })

  if (mixed.whole !== 0n && mixed.numerator !== 0n) {
    steps.push({
      type: 'to_mixed',
      improper: formatFraction(result),
      quotient: (mixed.negative ? -mixed.whole : mixed.whole).toString(),
      remainder: mixed.numerator.toString(),
      denominator: mixed.denominator.toString(),
      mixed: formatMixedNumber(mixed),
    })
  }

  return {
    ok: true,
    data: {
      op,
      inputA: infoA,
      inputB: infoB,
      lcd,
      unreduced,
      gcd: reducedRes.gcd,
      result,
      mixed,
      formattedResult: formatFraction(result),
      formattedMixed: formatMixedNumber(mixed),
      conversion: fractionToDecimalAndPercent(result, precision),
      steps,
    },
  }
}

export function simplifyFraction(
  numStr: string,
  denStr: string,
  precision = 6
): Outcome<SimplifyResultData> {
  if (!numStr.trim() || !denStr.trim()) {
    return { ok: false, error: 'empty_input' }
  }
  const numRes = parseStrictBigInt(numStr)
  if (!numRes.ok) return fail(numRes)
  const denRes = parseStrictBigInt(denStr)
  if (!denRes.ok) return fail(denRes)

  const reduced = reduceFraction(numRes.data, denRes.data)
  if (!reduced.ok) return fail(reduced)

  const result = reduced.value
  const mixed = toMixedNumber(result)
  const alreadyReduced = reduced.gcd === 1n || reduced.normalized.numerator === 0n
  const steps: CalculationStep[] = [
    {
      type: 'reduce_result',
      before: `${reduced.normalized.numerator.toString()}/${reduced.normalized.denominator.toString()}`,
      gcd: reduced.gcd.toString(),
      after: formatFraction(result),
      alreadyReduced,
    },
  ]
  if (mixed.whole !== 0n && mixed.numerator !== 0n) {
    steps.push({
      type: 'to_mixed',
      improper: formatFraction(result),
      quotient: (mixed.negative ? -mixed.whole : mixed.whole).toString(),
      remainder: mixed.numerator.toString(),
      denominator: mixed.denominator.toString(),
      mixed: formatMixedNumber(mixed),
    })
  }

  return {
    ok: true,
    data: {
      input: reduced.normalized,
      gcd: reduced.gcd,
      result,
      mixed,
      alreadyReduced,
      formattedResult: formatFraction(result),
      formattedMixed: formatMixedNumber(mixed),
      conversion: fractionToDecimalAndPercent(result, precision),
      steps,
    },
  }
}

export function mixedToImproper(
  wholeStr: string,
  numStr: string,
  denStr: string,
  precision = 6
): Outcome<MixedToImproperData> {
  const wTrim = wholeStr.trim()
  const nTrim = numStr.trim()
  const dTrim = denStr.trim()

  if (!wTrim && !nTrim && !dTrim) {
    return { ok: false, error: 'empty_input' }
  }
  if (!nTrim || !dTrim) {
    return { ok: false, error: 'empty_input' }
  }

  const wRes = wTrim ? parseStrictBigInt(wTrim) : { ok: true as const, data: 0n }
  if (!wRes.ok) return fail(wRes)
  const nRes = parseStrictBigInt(nTrim)
  if (!nRes.ok) return fail(nRes)
  const dRes = parseStrictBigInt(dTrim)
  if (!dRes.ok) return fail(dRes)

  if (dRes.data === 0n) {
    return { ok: false, error: 'denominator_zero' }
  }
  if (wRes.data !== 0n && (nRes.data < 0n || dRes.data < 0n)) {
    return { ok: false, error: 'invalid_number' }
  }

  const negative =
    wRes.data !== 0n
      ? wRes.data < 0n
      : (nRes.data < 0n) !== (dRes.data < 0n) && nRes.data !== 0n
  const absW = bigAbs(wRes.data)
  const absN = bigAbs(nRes.data)
  const absD = bigAbs(dRes.data)
  const rawAbsNum = absW * absD + absN
  const rawNum = negative ? -rawAbsNum : rawAbsNum

  if (!checkDigitLimit(rawNum) || !checkDigitLimit(absD)) {
    return { ok: false, error: 'overflow' }
  }

  const reduced = reduceFraction(rawNum, absD)
  if (!reduced.ok) return fail(reduced)

  const result = reduced.value
  const mixed = toMixedNumber(result)
  const signPrefix = negative ? '-' : ''
  const steps: CalculationStep[] = [
    {
      type: 'mixed_to_improper',
      side: 'A',
      mixed: `${signPrefix}${absW.toString()} ${absN.toString()}/${absD.toString()}`,
      formula: `${signPrefix}(${absW.toString()} × ${absD.toString()} + ${absN.toString()}) / ${absD.toString()}`,
      result: `${rawNum.toString()}/${absD.toString()}`,
    },
  ]
  if (reduced.gcd > 1n && rawNum !== 0n) {
    steps.push({
      type: 'reduce_result',
      before: `${rawNum.toString()}/${absD.toString()}`,
      gcd: reduced.gcd.toString(),
      after: formatFraction(result),
      alreadyReduced: false,
    })
  }

  return {
    ok: true,
    data: {
      whole: wRes.data,
      numerator: nRes.data,
      denominator: dRes.data,
      negative,
      unreduced: { numerator: rawNum, denominator: absD },
      gcd: reduced.gcd,
      result,
      mixed,
      formattedResult: formatFraction(result),
      formattedMixed: formatMixedNumber(mixed),
      conversion: fractionToDecimalAndPercent(result, precision),
      steps,
    },
  }
}

export function decimalToFraction(
  raw: string,
  precision = 6
): Outcome<ValueToFractionData> {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, error: 'empty_input' }

  const match = DECIMAL_PATTERN.exec(trimmed)
  if (!match) return { ok: false, error: 'invalid_number' }

  const sign = match[1] === '-' ? -1n : 1n
  const intPart = match[2] ?? '0'
  const fracPart = match[3] ?? match[4] ?? ''
  const trimmedFrac = fracPart.replace(/0+$/, '')

  const combinedDigits = `${intPart}${trimmedFrac}`.replace(/^0+/, '') || '0'
  if (combinedDigits.length > MAX_INPUT_DIGITS || trimmedFrac.length > MAX_INPUT_DIGITS) {
    return { ok: false, error: 'overflow' }
  }

  const rawNum = sign * BigInt(combinedDigits)
  const rawDen = 10n ** BigInt(trimmedFrac.length)

  const reduced = reduceFraction(rawNum, rawDen)
  if (!reduced.ok) return fail(reduced)

  const result = reduced.value
  const mixed = toMixedNumber(result)

  const steps: CalculationStep[] = [
    {
      type: 'decimal_to_raw',
      input: trimmed,
      numerator: rawNum.toString(),
      denominator: rawDen.toString(),
      rawFraction: `${rawNum.toString()}/${rawDen.toString()}`,
    },
    {
      type: 'reduce_result',
      before: `${rawNum.toString()}/${rawDen.toString()}`,
      gcd: reduced.gcd.toString(),
      after: formatFraction(result),
      alreadyReduced: reduced.gcd === 1n || rawNum === 0n,
    },
  ]
  if (mixed.whole !== 0n && mixed.numerator !== 0n) {
    steps.push({
      type: 'to_mixed',
      improper: formatFraction(result),
      quotient: (mixed.negative ? -mixed.whole : mixed.whole).toString(),
      remainder: mixed.numerator.toString(),
      denominator: mixed.denominator.toString(),
      mixed: formatMixedNumber(mixed),
    })
  }

  return {
    ok: true,
    data: {
      input: trimmed,
      raw: reduced.normalized,
      gcd: reduced.gcd,
      result,
      mixed,
      formattedResult: formatFraction(result),
      formattedMixed: formatMixedNumber(mixed),
      conversion: fractionToDecimalAndPercent(result, precision),
      steps,
    },
  }
}

export function percentToFraction(
  raw: string,
  precision = 6
): Outcome<ValueToFractionData> {
  const trimmed = raw.trim().replace(/%$/, '').trim()
  if (!trimmed) return { ok: false, error: 'empty_input' }

  const match = DECIMAL_PATTERN.exec(trimmed)
  if (!match) return { ok: false, error: 'invalid_number' }

  const sign = match[1] === '-' ? -1n : 1n
  const intPart = match[2] ?? '0'
  const fracPart = match[3] ?? match[4] ?? ''
  const trimmedFrac = fracPart.replace(/0+$/, '')

  const combinedDigits = `${intPart}${trimmedFrac}`.replace(/^0+/, '') || '0'
  if (combinedDigits.length > MAX_INPUT_DIGITS || trimmedFrac.length + 2 > MAX_INPUT_DIGITS) {
    return { ok: false, error: 'overflow' }
  }

  const rawNum = sign * BigInt(combinedDigits)
  const rawDen = 10n ** BigInt(trimmedFrac.length + 2)

  const reduced = reduceFraction(rawNum, rawDen)
  if (!reduced.ok) return fail(reduced)

  const result = reduced.value
  const mixed = toMixedNumber(result)
  const decInfo = longDivide(reduced.normalized.numerator, reduced.normalized.denominator, Math.max(precision, trimmedFrac.length + 2))

  const steps: CalculationStep[] = [
    {
      type: 'percent_to_raw',
      input: `${trimmed}%`,
      decimal: decInfo.rounded,
      numerator: rawNum.toString(),
      denominator: rawDen.toString(),
      rawFraction: `${rawNum.toString()}/${rawDen.toString()}`,
    },
    {
      type: 'reduce_result',
      before: `${rawNum.toString()}/${rawDen.toString()}`,
      gcd: reduced.gcd.toString(),
      after: formatFraction(result),
      alreadyReduced: reduced.gcd === 1n || rawNum === 0n,
    },
  ]
  if (mixed.whole !== 0n && mixed.numerator !== 0n) {
    steps.push({
      type: 'to_mixed',
      improper: formatFraction(result),
      quotient: (mixed.negative ? -mixed.whole : mixed.whole).toString(),
      remainder: mixed.numerator.toString(),
      denominator: mixed.denominator.toString(),
      mixed: formatMixedNumber(mixed),
    })
  }

  return {
    ok: true,
    data: {
      input: `${trimmed}%`,
      raw: reduced.normalized,
      gcd: reduced.gcd,
      result,
      mixed,
      formattedResult: formatFraction(result),
      formattedMixed: formatMixedNumber(mixed),
      conversion: fractionToDecimalAndPercent(result, precision),
      steps,
    },
  }
}
