// Pure frontend Arabic <-> Roman numeral converter with strict validation
// Supports standard subtractive notation (1 - 3,999) and vinculum overline
// extension up to 3,999,999. Zero external dependencies, zero side effects.

export const MIN_ROMAN_VALUE = 1
export const MAX_STANDARD_ROMAN = 3999
export const MAX_VINCULUM_ROMAN = 3999999
export const COMBINING_OVERLINE = '\u0305'

export type RomanErrorCode =
  | 'empty'
  | 'non_numeric'
  | 'decimal'
  | 'negative'
  | 'zero'
  | 'out_of_range'
  | 'invalid_char'
  | 'unbalanced_parens'
  | 'nested_parens'
  | 'empty_parens'
  | 'invalid_vinculum'
  | 'vinculum_too_small'
  | 'vinculum_trailing_m'
  | 'invalid_repeat_four'
  | 'invalid_repeat_five'
  | 'invalid_subtractive_pair'
  | 'double_subtractive'
  | 'non_canonical_order'

export interface RomanError {
  code: RomanErrorCode
  detail?: string
}

export interface RomanBreakdownToken {
  symbol: string
  value: number
  isSubtractive: boolean
  isVinculum: boolean
  formula?: string
}

export interface NumberToRomanSuccess {
  ok: true
  value: number
  roman: string
  asciiVinculum: string
  usesVinculum: boolean
  thousandsPart: number
  remainderPart: number
  breakdown: RomanBreakdownToken[]
}

export interface RomanToNumberSuccess {
  ok: true
  input: string
  normalized: string
  value: number
  roman: string
  asciiVinculum: string
  usesVinculum: boolean
  breakdown: RomanBreakdownToken[]
}

export interface ConversionFailure {
  ok: false
  error: RomanError
}

export type NumberToRomanResult = NumberToRomanSuccess | ConversionFailure
export type RomanToNumberResult = RomanToNumberSuccess | ConversionFailure

export interface RomanSymbolInfo {
  symbol: string
  ascii?: string
  value: number
  repeatable: boolean
  subtractiveTargets: string[]
  isVinculum: boolean
}

export const ROMAN_SYMBOLS: readonly RomanSymbolInfo[] = [
  { symbol: 'I', value: 1, repeatable: true, subtractiveTargets: ['V', 'X'], isVinculum: false },
  { symbol: 'V', value: 5, repeatable: false, subtractiveTargets: [], isVinculum: false },
  { symbol: 'X', value: 10, repeatable: true, subtractiveTargets: ['L', 'C'], isVinculum: false },
  { symbol: 'L', value: 50, repeatable: false, subtractiveTargets: [], isVinculum: false },
  { symbol: 'C', value: 100, repeatable: true, subtractiveTargets: ['D', 'M'], isVinculum: false },
  { symbol: 'D', value: 500, repeatable: false, subtractiveTargets: [], isVinculum: false },
  { symbol: 'M', value: 1000, repeatable: true, subtractiveTargets: [], isVinculum: false },
  { symbol: `I${COMBINING_OVERLINE}V${COMBINING_OVERLINE}`, ascii: '(IV)', value: 4000, repeatable: false, subtractiveTargets: [], isVinculum: true },
  { symbol: `V${COMBINING_OVERLINE}`, ascii: '(V)', value: 5000, repeatable: false, subtractiveTargets: [], isVinculum: true },
  { symbol: `X${COMBINING_OVERLINE}`, ascii: '(X)', value: 10000, repeatable: true, subtractiveTargets: [], isVinculum: true },
  { symbol: `L${COMBINING_OVERLINE}`, ascii: '(L)', value: 50000, repeatable: false, subtractiveTargets: [], isVinculum: true },
  { symbol: `C${COMBINING_OVERLINE}`, ascii: '(C)', value: 100000, repeatable: true, subtractiveTargets: [], isVinculum: true },
  { symbol: `D${COMBINING_OVERLINE}`, ascii: '(D)', value: 500000, repeatable: false, subtractiveTargets: [], isVinculum: true },
  { symbol: `M${COMBINING_OVERLINE}`, ascii: '(M)', value: 1000000, repeatable: true, subtractiveTargets: [], isVinculum: true },
]

const STANDARD_TABLE: readonly [string, number][] = [
  ['M', 1000],
  ['CM', 900],
  ['D', 500],
  ['CD', 400],
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
]

const SUBTRACTIVE_FORMULAS: Readonly<Record<string, string>> = {
  CM: '1000 - 100',
  CD: '500 - 100',
  XC: '100 - 10',
  XL: '50 - 10',
  IX: '10 - 1',
  IV: '5 - 1',
}

const CHAR_VALUES: Readonly<Record<string, number>> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
}

const VALID_SUBTRACTIVE_PAIRS = new Set(['IV', 'IX', 'XL', 'XC', 'CD', 'CM'])
const STRICT_STANDARD_REGEX = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/
const STRICT_UNDER_1000_REGEX = /^(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/
const ROMAN_CHAR_REGEX = /^[IVXLCDM]$/

function addOverline(s: string): string {
  return [...s].map((ch) => `${ch}${COMBINING_OVERLINE}`).join('')
}

function encodeStandard(num: number): { roman: string; tokens: RomanBreakdownToken[] } {
  let rem = num
  let roman = ''
  const tokens: RomanBreakdownToken[] = []
  for (const [symbol, value] of STANDARD_TABLE) {
    while (rem >= value) {
      roman += symbol
      rem -= value
      const isSubtractive = symbol.length === 2
      tokens.push({
        symbol,
        value,
        isSubtractive,
        isVinculum: false,
        formula: isSubtractive ? SUBTRACTIVE_FORMULAS[symbol] : undefined,
      })
    }
  }
  return { roman, tokens }
}

function encodePositiveInt(num: number): {
  roman: string
  asciiVinculum: string
  usesVinculum: boolean
  thousandsPart: number
  remainderPart: number
  breakdown: RomanBreakdownToken[]
} {
  if (num <= MAX_STANDARD_ROMAN) {
    const { roman, tokens } = encodeStandard(num)
    return {
      roman,
      asciiVinculum: roman,
      usesVinculum: false,
      thousandsPart: 0,
      remainderPart: num,
      breakdown: tokens,
    }
  }

  const thousands = Math.floor(num / 1000)
  const remainder = num % 1000
  const high = encodeStandard(thousands)
  const low = encodeStandard(remainder)

  const highRoman = addOverline(high.roman)
  const highAscii = `(${high.roman})`
  const breakdown: RomanBreakdownToken[] = [
    ...high.tokens.map((t) => ({
      symbol: addOverline(t.symbol),
      value: t.value * 1000,
      isSubtractive: t.isSubtractive,
      isVinculum: true,
      formula: t.isSubtractive
        ? `(${SUBTRACTIVE_FORMULAS[t.symbol]}) × 1,000`
        : `${t.value} × 1,000`,
    })),
    ...low.tokens,
  ]

  return {
    roman: highRoman + low.roman,
    asciiVinculum: highAscii + low.roman,
    usesVinculum: true,
    thousandsPart: thousands,
    remainderPart: remainder,
    breakdown,
  }
}

export function numberToRoman(input: string | number): NumberToRomanResult {
  const raw = typeof input === 'number' ? String(input) : input.trim()
  if (!raw) {
    return { ok: false, error: { code: 'empty' } }
  }

  // Strip common thousands separators (comma, underscore, whitespace) after checking structure
  const compact = raw.replace(/[,_\s]/g, '')
  if (!compact) {
    return { ok: false, error: { code: 'empty' } }
  }

  if (/^[+-]?\d+\.\d*$/.test(compact) || /^[+-]?\.\d+$/.test(compact)) {
    return { ok: false, error: { code: 'decimal', detail: raw } }
  }

  if (/^-\d+$/.test(compact)) {
    const val = Number(compact)
    if (val === 0) return { ok: false, error: { code: 'zero' } }
    return { ok: false, error: { code: 'negative', detail: raw } }
  }

  if (!/^\+?\d+$/.test(compact)) {
    return { ok: false, error: { code: 'non_numeric', detail: raw } }
  }

  const normalizedDigits = compact.replace(/^\+/, '')
  const big = BigInt(normalizedDigits)
  if (big === 0n) {
    return { ok: false, error: { code: 'zero' } }
  }
  if (big > BigInt(MAX_VINCULUM_ROMAN)) {
    return { ok: false, error: { code: 'out_of_range', detail: raw } }
  }

  const value = Number(big)
  const encoded = encodePositiveInt(value)
  return {
    ok: true,
    value,
    ...encoded,
  }
}

function diagnoseStandardError(upper: string): RomanError {
  // 1. Non-Roman character check
  for (const ch of upper) {
    if (!ROMAN_CHAR_REGEX.test(ch)) {
      return { code: 'invalid_char', detail: ch }
    }
  }

  // 2. Repeated five-type symbols: VV, LL, DD
  const fiveRepeat = upper.match(/(VV|LL|DD)/)
  if (fiveRepeat) {
    return { code: 'invalid_repeat_five', detail: fiveRepeat[1] }
  }

  // 3. Four or more consecutive repeatable symbols: IIII, XXXX, CCCC, MMMM
  const fourRepeat = upper.match(/(I{4,}|X{4,}|C{4,}|M{4,})/)
  if (fourRepeat) {
    return { code: 'invalid_repeat_four', detail: fourRepeat[1] }
  }

  // 4. Double subtractive prefix: e.g., IIV, IIX, XXL, XXC, CCD, CCM, or VVX etc.
  for (let i = 0; i < upper.length - 2; i++) {
    const a = CHAR_VALUES[upper[i]]
    const b = CHAR_VALUES[upper[i + 1]]
    const c = CHAR_VALUES[upper[i + 2]]
    if (a === b && a < c) {
      return { code: 'double_subtractive', detail: upper.slice(i, i + 3) }
    }
  }

  // 5. Invalid subtractive pair: e.g., IL, IC, ID, IM, VX, VL, VC, VD, VM, XD, XM, LC, LD, LM, DM
  for (let i = 0; i < upper.length - 1; i++) {
    const pair = upper[i] + upper[i + 1]
    const a = CHAR_VALUES[upper[i]]
    const b = CHAR_VALUES[upper[i + 1]]
    if (a < b && !VALID_SUBTRACTIVE_PAIRS.has(pair)) {
      return { code: 'invalid_subtractive_pair', detail: pair }
    }
  }

  // 6. Remaining cases are repeated subtraction or non-canonical ordering (e.g., IXI, IVIV, VIV, LXL, DCD, CMCM)
  return { code: 'non_canonical_order', detail: upper }
}

function decodeStrictStandard(upper: string): number {
  let total = 0
  let i = 0
  while (i < upper.length) {
    const cur = CHAR_VALUES[upper[i]]
    const next = i + 1 < upper.length ? CHAR_VALUES[upper[i + 1]] : 0
    if (next > cur) {
      total += next - cur
      i += 2
    } else {
      total += cur
      i += 1
    }
  }
  return total
}

function parseCombinedOverline(trimmed: string): {
  kind: 'none' | 'error' | 'vinculum'
  highUpper?: string
  lowUpper?: string
  error?: RomanError
} {
  // Normalize macron (\u0304) to combining overline (\u0305)
  const normalized = trimmed.replace(/\u0304/g, COMBINING_OVERLINE)
  if (!normalized.includes(COMBINING_OVERLINE)) {
    return { kind: 'none' }
  }

  // Parse into [{ char, overlined }] tokens
  const units: { ch: string; overlined: boolean }[] = []
  const chars = [...normalized]
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === COMBINING_OVERLINE) {
      // Leading or double combining overline
      return { kind: 'error', error: { code: 'invalid_vinculum', detail: trimmed } }
    }
    const upperCh = ch.toUpperCase()
    if (!ROMAN_CHAR_REGEX.test(upperCh)) {
      return { kind: 'error', error: { code: 'invalid_char', detail: ch } }
    }
    let overlined = false
    if (i + 1 < chars.length && chars[i + 1] === COMBINING_OVERLINE) {
      overlined = true
      i += 1
      // Reject duplicate consecutive combining overlines
      if (i + 1 < chars.length && chars[i + 1] === COMBINING_OVERLINE) {
        return { kind: 'error', error: { code: 'invalid_vinculum', detail: trimmed } }
      }
    }
    units.push({ ch: upperCh, overlined })
  }

  // All overlined symbols must appear as a contiguous prefix
  let seenNonOverlined = false
  let highUpper = ''
  let lowUpper = ''
  for (const unit of units) {
    if (unit.overlined) {
      if (seenNonOverlined) {
        return { kind: 'error', error: { code: 'invalid_vinculum', detail: trimmed } }
      }
      highUpper += unit.ch
    } else {
      seenNonOverlined = true
      lowUpper += unit.ch
    }
  }

  return { kind: 'vinculum', highUpper, lowUpper }
}

function parseParenVinculum(trimmed: string): {
  kind: 'none' | 'error' | 'vinculum'
  highUpper?: string
  lowUpper?: string
  error?: RomanError
} {
  if (!trimmed.includes('(') && !trimmed.includes(')')) {
    return { kind: 'none' }
  }

  // Disallow whitespace inside
  const openCount = (trimmed.match(/\(/g) || []).length
  const closeCount = (trimmed.match(/\)/g) || []).length
  if (openCount !== closeCount) {
    return { kind: 'error', error: { code: 'unbalanced_parens', detail: trimmed } }
  }
  if (openCount > 1) {
    return { kind: 'error', error: { code: 'nested_parens', detail: trimmed } }
  }

  if (!trimmed.startsWith('(')) {
    return { kind: 'error', error: { code: 'invalid_vinculum', detail: trimmed } }
  }

  const closeIdx = trimmed.indexOf(')')
  if (closeIdx === 1) {
    return { kind: 'error', error: { code: 'empty_parens', detail: trimmed } }
  }

  const highUpper = trimmed.slice(1, closeIdx).toUpperCase()
  const lowUpper = trimmed.slice(closeIdx + 1).toUpperCase()

  return { kind: 'vinculum', highUpper, lowUpper }
}

export function romanToNumber(input: string): RomanToNumberResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, error: { code: 'empty' } }
  }

  // Detect mixed parens + combining overline
  const hasParen = trimmed.includes('(') || trimmed.includes(')')
  const hasOverline = trimmed.includes(COMBINING_OVERLINE) || trimmed.includes('\u0304')
  if (hasParen && hasOverline) {
    return { ok: false, error: { code: 'invalid_vinculum', detail: trimmed } }
  }

  // Try vinculum forms first
  if (hasOverline || hasParen) {
    const parsed = hasOverline
      ? parseCombinedOverline(trimmed)
      : parseParenVinculum(trimmed)

    if (parsed.kind === 'error') {
      return { ok: false, error: parsed.error! }
    }

    const highUpper = parsed.highUpper ?? ''
    const lowUpper = parsed.lowUpper ?? ''

    if (!highUpper) {
      return { ok: false, error: { code: 'invalid_vinculum', detail: trimmed } }
    }

    if (!STRICT_STANDARD_REGEX.test(highUpper)) {
      return { ok: false, error: diagnoseStandardError(highUpper) }
    }

    const thousands = decodeStrictStandard(highUpper)
    if (thousands < 4) {
      return { ok: false, error: { code: 'vinculum_too_small', detail: highUpper } }
    }

    if (lowUpper) {
      // Check non-Roman chars in lowUpper first
      for (const ch of lowUpper) {
        if (!ROMAN_CHAR_REGEX.test(ch)) {
          return { ok: false, error: { code: 'invalid_char', detail: ch } }
        }
      }
      if (!STRICT_STANDARD_REGEX.test(lowUpper)) {
        return { ok: false, error: diagnoseStandardError(lowUpper) }
      }
      if (!STRICT_UNDER_1000_REGEX.test(lowUpper)) {
        return { ok: false, error: { code: 'vinculum_trailing_m', detail: lowUpper } }
      }
    }

    const remainder = lowUpper ? decodeStrictStandard(lowUpper) : 0
    const value = thousands * 1000 + remainder
    const encoded = encodePositiveInt(value)

    return {
      ok: true,
      input,
      normalized: encoded.roman,
      value,
      roman: encoded.roman,
      asciiVinculum: encoded.asciiVinculum,
      usesVinculum: true,
      breakdown: encoded.breakdown,
    }
  }

  // Standard 1..3999 path
  const upper = trimmed.toUpperCase()
  for (const ch of upper) {
    if (!ROMAN_CHAR_REGEX.test(ch)) {
      return { ok: false, error: { code: 'invalid_char', detail: ch } }
    }
  }

  if (!STRICT_STANDARD_REGEX.test(upper)) {
    return { ok: false, error: diagnoseStandardError(upper) }
  }

  const value = decodeStrictStandard(upper)
  const encoded = encodePositiveInt(value)

  return {
    ok: true,
    input,
    normalized: upper,
    value,
    roman: encoded.roman,
    asciiVinculum: encoded.asciiVinculum,
    usesVinculum: false,
    breakdown: encoded.breakdown,
  }
}

export interface RomanRefEntry {
  number: number
  roman: string
}

export const ROMAN_1_TO_100: readonly RomanRefEntry[] = Array.from({ length: 100 }, (_, i) => {
  const num = i + 1
  return { number: num, roman: encodeStandard(num).roman }
})

export interface CenturyRefEntry {
  century: number
  roman: string
  range: string
}

export const CENTURY_REFERENCE: readonly CenturyRefEntry[] = Array.from({ length: 21 }, (_, i) => {
  const c = i + 1
  const start = (c - 1) * 100 + 1
  const end = c * 100
  return {
    century: c,
    roman: encodeStandard(c).roman,
    range: `${start}–${end}`,
  }
})

export interface RomanPreset {
  number: number
  roman: string
  category: 'classic' | 'year' | 'vinculum'
  labelKey: string
}

export const ROMAN_PRESETS: readonly RomanPreset[] = [
  { number: 4, roman: 'IV', category: 'classic', labelKey: 'presetClock' },
  { number: 9, roman: 'IX', category: 'classic', labelKey: 'presetNine' },
  { number: 49, roman: 'XLIX', category: 'classic', labelKey: 'presetFortyNine' },
  { number: 1984, roman: 'MCMLXXXIV', category: 'year', labelKey: 'preset1984' },
  { number: 1999, roman: 'MCMXCIX', category: 'year', labelKey: 'preset1999' },
  { number: 2026, roman: 'MMXXVI', category: 'year', labelKey: 'preset2026' },
  { number: 3999, roman: 'MMMCMXCIX', category: 'classic', labelKey: 'presetMaxStd' },
  { number: 4000, roman: `I${COMBINING_OVERLINE}V${COMBINING_OVERLINE}`, category: 'vinculum', labelKey: 'presetVinculum4k' },
  { number: 1000000, roman: `M${COMBINING_OVERLINE}`, category: 'vinculum', labelKey: 'presetMillion' },
  { number: 3999999, roman: encodePositiveInt(3999999).roman, category: 'vinculum', labelKey: 'presetMaxVinculum' },
]

export const INVALID_ROMAN_SAMPLES: readonly string[] = [
  'IIII',
  'VV',
  'IL',
  'XM',
  'IIX',
  'VIV',
  'IXI',
  'ABC',
]

export function getCurrentYearRoman(): { year: number; roman: string } {
  const year = new Date().getFullYear()
  const safeYear = year >= MIN_ROMAN_VALUE && year <= MAX_VINCULUM_ROMAN ? year : 2026
  return {
    year: safeYear,
    roman: encodePositiveInt(safeYear).roman,
  }
}
