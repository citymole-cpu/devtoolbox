export const MIN_COUNT = 1
export const MAX_COUNT = 1000
export const MIN_DECIMALS = 0
export const MAX_DECIMALS = 10

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type NumberMode = 'integer' | 'decimal'
export type SortOrder = 'none' | 'asc' | 'desc'
export type CopySeparator = 'comma' | 'space' | 'newline' | 'tab'

export type GeneratorErrorCode =
  | 'min_empty'
  | 'min_invalid'
  | 'min_not_integer'
  | 'min_out_of_safe_range'
  | 'max_empty'
  | 'max_invalid'
  | 'max_not_integer'
  | 'max_out_of_safe_range'
  | 'count_empty'
  | 'count_invalid'
  | 'count_not_integer'
  | 'count_out_of_range'
  | 'decimals_empty'
  | 'decimals_invalid'
  | 'decimals_not_integer'
  | 'decimals_out_of_range'
  | 'min_greater_than_max'
  | 'min_equal_max_multi'
  | 'range_insufficient'
  | 'invalid_rng'

export interface GeneratorError {
  code: GeneratorErrorCode
  available?: string
  requested?: number
}

export interface GeneratorRawInput {
  min: string
  max: string
  count: string
  mode: NumberMode
  decimals: string
  unique: boolean
  sort: SortOrder
}

export interface ValidatedGeneratorParams {
  min: number
  max: number
  minRaw: string
  maxRaw: string
  count: number
  mode: NumberMode
  decimals: number
  unique: boolean
  sort: SortOrder
  isSingleValue: boolean
  /** Discrete exact grid bounds in units of 10^-decimals (when applicable). */
  gridMin: bigint | null
  gridMax: bigint | null
  gridAvailable: bigint | null
}

export interface ValidationResult {
  ok: boolean
  params: ValidatedGeneratorParams | null
  error: GeneratorError | null
}

export interface NumberStatistics {
  count: number
  min: number
  max: number
  sum: number
  mean: number
  sumFormatted: string
  meanFormatted: string
  minFormatted: string
  maxFormatted: string
}

export interface GenerationResult {
  ok: boolean
  values: number[]
  formattedValues: string[]
  stats: NumberStatistics | null
  mode: NumberMode
  decimals: number
  unique: boolean
  sort: SortOrder
  error: GeneratorError | null
}

export interface RandomNumberPreset {
  id: string
  label: Record<SupportedLocale, string>
  config: Omit<GeneratorRawInput, 'sort'> & { sort?: SortOrder }
}

export const RANDOM_NUMBER_PRESETS: readonly RandomNumberPreset[] = [
  {
    id: 'int-1-100',
    label: {
      'zh-CN': '1–100 抽 10 个',
      'en-US': '1–100 (×10)',
      'ja-JP': '1〜100（10個）',
    },
    config: {
      min: '1',
      max: '100',
      count: '10',
      mode: 'integer',
      decimals: '2',
      unique: false,
      sort: 'none',
    },
  },
  {
    id: 'lottery-1-49',
    label: {
      'zh-CN': '不重复 1–49 选 6',
      'en-US': 'Unique 1–49 (×6)',
      'ja-JP': '重複なし 1〜49（6個）',
    },
    config: {
      min: '1',
      max: '49',
      count: '6',
      mode: 'integer',
      decimals: '2',
      unique: true,
      sort: 'asc',
    },
  },
  {
    id: 'dice-1-6',
    label: {
      'zh-CN': '骰子 1–6（5 次）',
      'en-US': 'Dice 1–6 (×5)',
      'ja-JP': 'サイコロ 1〜6（5回）',
    },
    config: {
      min: '1',
      max: '6',
      count: '5',
      mode: 'integer',
      decimals: '2',
      unique: false,
      sort: 'none',
    },
  },
  {
    id: 'decimal-0-1',
    label: {
      'zh-CN': '0–1 小数（4 位）',
      'en-US': '0–1 Decimal (4dp)',
      'ja-JP': '0〜1 小数（4桁）',
    },
    config: {
      min: '0',
      max: '1',
      count: '5',
      mode: 'decimal',
      decimals: '4',
      unique: false,
      sort: 'none',
    },
  },
  {
    id: 'pin-4-digit',
    label: {
      'zh-CN': '四位码 1000–9999',
      'en-US': '4-digit 1000–9999',
      'ja-JP': '4桁 1000〜9999',
    },
    config: {
      min: '1000',
      max: '9999',
      count: '8',
      mode: 'integer',
      decimals: '2',
      unique: true,
      sort: 'none',
    },
  },
]

const NUMERIC_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/

function normalizeZero(n: number): number {
  return Object.is(n, -0) ? 0 : n
}

/**
 * Cryptographically strong local random number generator returning [0, 1).
 * Uses 53-bit precision from crypto.getRandomValues when available, falling back to Math.random.
 */
export function defaultCryptoRng(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(2)
    cryptoObj.getRandomValues(buf)
    // 53 random bits: top 27 bits from buf[0] and top 26 bits from buf[1]
    const hi = buf[0] >>> 5
    const lo = buf[1] >>> 6
    return (hi * 0x4000000 + lo) / 0x20000000000000
  }
  return Math.random()
}

function readRngUnit(rng: () => number): number {
  const value = rng()
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`RNG must return a finite number in [0, 1), received: ${String(value)}`)
  }
  return value
}

export function parseNumberInput(raw: string): { ok: true; value: number; trimmed: string } | { ok: false; reason: 'empty' | 'invalid' } {
  if (typeof raw !== 'string') {
    return { ok: false, reason: 'invalid' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return { ok: false, reason: 'empty' }
  }
  if (!NUMERIC_RE.test(trimmed)) {
    return { ok: false, reason: 'invalid' }
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, value: normalizeZero(value), trimmed }
}

interface ExactDecimal {
  coeff: bigint
  scale: number
}

function parseExactDecimal(trimmed: string): ExactDecimal | null {
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(trimmed)
  if (!match) return null
  const sign = match[1] === '-' ? -1n : 1n
  const intPart = match[2] || '0'
  const fracPart = match[3] || ''
  if (!match[2] && !match[3]) return null
  const exp = match[4] ? Number(match[4]) : 0
  if (!Number.isInteger(exp) || Math.abs(exp) > 100) return null

  const digits = (intPart + fracPart).replace(/^0+/, '') || '0'
  let coeff = BigInt(digits)
  let scale = fracPart.length - exp

  if (scale < 0) {
    coeff = coeff * 10n ** BigInt(-scale)
    scale = 0
  }
  if (coeff === 0n) {
    return { coeff: 0n, scale: 0 }
  }
  return { coeff: sign * coeff, scale }
}

function floorDivBigInt(a: bigint, b: bigint): bigint {
  const q = a / b
  const r = a % b
  if (r !== 0n && (r < 0n) !== (b < 0n)) {
    return q - 1n
  }
  return q
}

function ceilDivBigInt(a: bigint, b: bigint): bigint {
  const q = a / b
  const r = a % b
  if (r !== 0n && (r > 0n) === (b > 0n)) {
    return q + 1n
  }
  return q
}

function scaleDecimalCeil(dec: ExactDecimal, targetScale: number): bigint {
  if (targetScale >= dec.scale) {
    return dec.coeff * 10n ** BigInt(targetScale - dec.scale)
  }
  const divisor = 10n ** BigInt(dec.scale - targetScale)
  return ceilDivBigInt(dec.coeff, divisor)
}

function scaleDecimalFloor(dec: ExactDecimal, targetScale: number): bigint {
  if (targetScale >= dec.scale) {
    return dec.coeff * 10n ** BigInt(targetScale - dec.scale)
  }
  const divisor = 10n ** BigInt(dec.scale - targetScale)
  return floorDivBigInt(dec.coeff, divisor)
}

function randomBigIntInRange(span: bigint, rng: () => number): bigint {
  if (span <= 1n) return 0n
  if (span <= BigInt(Number.MAX_SAFE_INTEGER)) {
    const u = readRngUnit(rng)
    return BigInt(Math.floor(u * Number(span)))
  }
  // For ranges larger than MAX_SAFE_INTEGER, combine 53-bit chunks via rejection sampling.
  const bits = span.toString(2).length
  const chunks = Math.ceil(bits / 53)
  const mod = 1n << BigInt(bits)
  const limit = mod - (mod % span)
  for (let attempt = 0; attempt < 256; attempt++) {
    let candidate = 0n
    for (let c = 0; c < chunks; c++) {
      const part = BigInt(Math.floor(readRngUnit(rng) * 0x20000000000000))
      candidate = (candidate << 53n) + part
    }
    candidate = candidate & (mod - 1n)
    if (candidate < limit) {
      return candidate % span
    }
  }
  return 0n
}

export function validateGeneratorParams(input: GeneratorRawInput): ValidationResult {
  const fail = (error: GeneratorError): ValidationResult => ({
    ok: false,
    params: null,
    error,
  })

  // Validate count
  const countParsed = parseNumberInput(input.count)
  if ('reason' in countParsed) {
    return fail({ code: countParsed.reason === 'empty' ? 'count_empty' : 'count_invalid' })
  }
  if (!Number.isInteger(countParsed.value)) {
    return fail({ code: 'count_not_integer' })
  }
  if (countParsed.value < MIN_COUNT || countParsed.value > MAX_COUNT) {
    return fail({ code: 'count_out_of_range' })
  }
  const count = countParsed.value

  // Validate decimals (only strictly checked in decimal mode)
  let decimals = 0
  if (input.mode === 'decimal') {
    const decParsed = parseNumberInput(input.decimals)
    if ('reason' in decParsed) {
      return fail({ code: decParsed.reason === 'empty' ? 'decimals_empty' : 'decimals_invalid' })
    }
    if (!Number.isInteger(decParsed.value)) {
      return fail({ code: 'decimals_not_integer' })
    }
    if (decParsed.value < MIN_DECIMALS || decParsed.value > MAX_DECIMALS) {
      return fail({ code: 'decimals_out_of_range' })
    }
    decimals = decParsed.value
  }

  // Validate min
  const minParsed = parseNumberInput(input.min)
  if ('reason' in minParsed) {
    return fail({ code: minParsed.reason === 'empty' ? 'min_empty' : 'min_invalid' })
  }
  if (input.mode === 'integer') {
    if (!Number.isInteger(minParsed.value)) {
      return fail({ code: 'min_not_integer' })
    }
    if (!Number.isSafeInteger(minParsed.value)) {
      return fail({ code: 'min_out_of_safe_range' })
    }
  }

  // Validate max
  const maxParsed = parseNumberInput(input.max)
  if ('reason' in maxParsed) {
    return fail({ code: maxParsed.reason === 'empty' ? 'max_empty' : 'max_invalid' })
  }
  if (input.mode === 'integer') {
    if (!Number.isInteger(maxParsed.value)) {
      return fail({ code: 'max_not_integer' })
    }
    if (!Number.isSafeInteger(maxParsed.value)) {
      return fail({ code: 'max_out_of_safe_range' })
    }
  }

  const min = minParsed.value
  const max = maxParsed.value

  if (min > max) {
    return fail({ code: 'min_greater_than_max' })
  }

  const isSingleValue = min === max
  if (isSingleValue && count > 1) {
    return fail({ code: 'min_equal_max_multi' })
  }

  let gridMin: bigint | null = null
  let gridMax: bigint | null = null
  let gridAvailable: bigint | null = null

  if (input.mode === 'integer') {
    gridMin = BigInt(min)
    gridMax = BigInt(max)
    gridAvailable = gridMax - gridMin + 1n
  } else {
    const exactMin = parseExactDecimal(minParsed.trimmed)
    const exactMax = parseExactDecimal(maxParsed.trimmed)
    if (exactMin && exactMax) {
      gridMin = scaleDecimalCeil(exactMin, decimals)
      gridMax = scaleDecimalFloor(exactMax, decimals)
      gridAvailable = gridMax >= gridMin ? gridMax - gridMin + 1n : 0n
    }
  }

  if (input.unique && !isSingleValue) {
    if (gridAvailable !== null && gridAvailable < BigInt(count)) {
      return fail({
        code: 'range_insufficient',
        available: gridAvailable.toString(),
        requested: count,
      })
    }
  }

  return {
    ok: true,
    error: null,
    params: {
      min,
      max,
      minRaw: minParsed.trimmed,
      maxRaw: maxParsed.trimmed,
      count,
      mode: input.mode,
      decimals,
      unique: input.unique,
      sort: input.sort,
      isSingleValue,
      gridMin,
      gridMax,
      gridAvailable,
    },
  }
}

function formatScaledBigInt(val: bigint, decimals: number): string {
  if (decimals === 0) return val.toString()
  const neg = val < 0n
  const absStr = (neg ? -val : val).toString().padStart(decimals + 1, '0')
  const intPart = absStr.slice(0, absStr.length - decimals)
  const fracPart = absStr.slice(absStr.length - decimals)
  return `${neg ? '-' : ''}${intPart}.${fracPart}`
}

export function formatNumberValue(value: number, mode: NumberMode, decimals: number): string {
  const clean = normalizeZero(value)
  if (mode === 'integer') {
    return String(Math.round(clean))
  }
  return clean.toFixed(decimals)
}

function formatStatNumber(value: number, maxDecimals: number): string {
  const clean = normalizeZero(value)
  if (!Number.isFinite(clean)) return '—'
  if (Number.isInteger(clean)) return String(clean)
  const fixed = clean.toFixed(Math.min(maxDecimals, 10))
  return fixed.replace(/\.?0+$/, '')
}

function trimTrailingZeros(str: string): string {
  if (!str.includes('.')) return str
  return str.replace(/\.?0+$/, '')
}

/**
 * Compute min, max, sum, and mean for generated numbers.
 * When exact formatted decimal strings are available, uses BigInt scaling for exact sum.
 */
export function computeStatistics(
  values: number[],
  mode: NumberMode,
  decimals: number
): NumberStatistics | null {
  if (values.length === 0) return null

  let min = values[0]
  let max = values[0]
  let floatSum = 0

  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    if (v < min) min = v
    if (v > max) max = v
    floatSum += v
  }

  min = normalizeZero(min)
  max = normalizeZero(max)
  floatSum = normalizeZero(floatSum)

  let sum = floatSum
  let sumFormatted = ''
  if (mode === 'integer') {
    let exactSum = 0n
    let allSafe = true
    for (const v of values) {
      if (!Number.isSafeInteger(v)) {
        allSafe = false
        break
      }
      exactSum += BigInt(v)
    }
    if (allSafe) {
      sum = normalizeZero(Number(exactSum))
      sumFormatted = exactSum.toString()
    } else {
      sumFormatted = String(sum)
    }
  } else {
    const scale = 10 ** decimals
    let exactSum = 0n
    let allSafe = true
    for (const v of values) {
      const scaled = Math.round(v * scale)
      if (!Number.isSafeInteger(scaled)) {
        allSafe = false
        break
      }
      exactSum += BigInt(scaled)
    }
    if (allSafe) {
      const exactStr = formatScaledBigInt(exactSum, decimals)
      sum = normalizeZero(Number(exactStr))
      sumFormatted = decimals === 0 ? exactStr : trimTrailingZeros(exactStr)
    } else {
      sumFormatted = formatStatNumber(sum, decimals)
    }
  }

  const mean = normalizeZero(sum / values.length)
  const statMeanDecimals = mode === 'integer' ? 4 : Math.min(decimals + 2, 10)

  return {
    count: values.length,
    min,
    max,
    sum,
    mean,
    minFormatted: formatNumberValue(min, mode, decimals),
    maxFormatted: formatNumberValue(max, mode, decimals),
    sumFormatted,
    meanFormatted: formatStatNumber(mean, statMeanDecimals),
  }
}

/**
 * Unbiased sparse Fisher-Yates sampling of `count` unique BigInt values in [min, min + span - 1].
 * Time and memory are O(count), safe even when span is astronomically large.
 */
function sampleUniqueFromGrid(
  gridMin: bigint,
  span: bigint,
  count: number,
  rng: () => number
): bigint[] {
  const swaps = new Map<bigint, bigint>()
  const picked: bigint[] = new Array(count)

  for (let i = 0; i < count; i++) {
    const idx = BigInt(i)
    const remaining = span - idx
    const j = idx + randomBigIntInRange(remaining, rng)

    const valAtIdx = swaps.has(idx) ? swaps.get(idx)! : idx
    const valAtJ = swaps.has(j) ? swaps.get(j)! : j

    swaps.set(j, valAtIdx)
    picked[i] = gridMin + valAtJ
  }

  return picked
}

/**
 * Pure random number generation with optional injectable RNG (returns [0, 1)).
 */
export function generateRandomNumbers(
  input: GeneratorRawInput,
  rng: () => number = defaultCryptoRng
): GenerationResult {
  const validation = validateGeneratorParams(input)
  if (!validation.ok || !validation.params) {
    return {
      ok: false,
      values: [],
      formattedValues: [],
      stats: null,
      mode: input.mode,
      decimals: Number.isInteger(Number(input.decimals)) ? Number(input.decimals) : 0,
      unique: input.unique,
      sort: input.sort,
      error: validation.error,
    }
  }

  const p = validation.params
  let values: number[] = []
  let formattedValues: string[] = []

  try {
    if (p.isSingleValue) {
      const val = normalizeZero(p.min)
      values = [val]
      formattedValues = [formatNumberValue(val, p.mode, p.decimals)]
    } else if (p.gridMin !== null && p.gridMax !== null && p.gridAvailable !== null && p.gridAvailable > 0n) {
      let pickedGrid: bigint[]
      if (p.unique) {
        pickedGrid = sampleUniqueFromGrid(p.gridMin, p.gridAvailable, p.count, rng)
      } else {
        pickedGrid = new Array(p.count)
        for (let i = 0; i < p.count; i++) {
          pickedGrid[i] = p.gridMin + randomBigIntInRange(p.gridAvailable, rng)
        }
      }

      if (p.sort === 'asc') {
        pickedGrid.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      } else if (p.sort === 'desc') {
        pickedGrid.sort((a, b) => (a > b ? -1 : a < b ? 1 : 0))
      }

      formattedValues = pickedGrid.map(g => formatScaledBigInt(g, p.mode === 'integer' ? 0 : p.decimals))
      values = formattedValues.map(s => normalizeZero(Number(s)))
    } else {
      // Continuous fallback when decimal range has no discrete grid values at the chosen precision
      const span = p.max - p.min
      const generated: number[] = []
      const seen = new Set<string>()
      const maxAttempts = p.count * 200
      let attempts = 0

      while (generated.length < p.count) {
        attempts++
        if (attempts > maxAttempts) {
          return {
            ok: false,
            values: [],
            formattedValues: [],
            stats: null,
            mode: p.mode,
            decimals: p.decimals,
            unique: p.unique,
            sort: p.sort,
            error: {
              code: 'range_insufficient',
              available: String(seen.size),
              requested: p.count,
            },
          }
        }
        const u = readRngUnit(rng)
        const raw = p.min + u * span
        const roundedStr = raw.toFixed(p.decimals)
        const num = normalizeZero(Number(roundedStr))
        if (p.unique) {
          if (seen.has(roundedStr)) continue
          seen.add(roundedStr)
        }
        generated.push(num)
      }

      if (p.sort === 'asc') {
        generated.sort((a, b) => a - b)
      } else if (p.sort === 'desc') {
        generated.sort((a, b) => b - a)
      }

      values = generated
      formattedValues = values.map(v => formatNumberValue(v, p.mode, p.decimals))
    }
  } catch (err) {
    if (err instanceof RangeError) {
      return {
        ok: false,
        values: [],
        formattedValues: [],
        stats: null,
        mode: p.mode,
        decimals: p.decimals,
        unique: p.unique,
        sort: p.sort,
        error: { code: 'invalid_rng' },
      }
    }
    throw err
  }

  const stats = computeStatistics(values, p.mode, p.decimals)

  return {
    ok: true,
    values,
    formattedValues,
    stats,
    mode: p.mode,
    decimals: p.decimals,
    unique: p.unique,
    sort: p.sort,
    error: null,
  }
}

export function formatNumbersForCopy(formattedValues: string[], separator: CopySeparator): string {
  switch (separator) {
    case 'comma':
      return formattedValues.join(', ')
    case 'space':
      return formattedValues.join(' ')
    case 'newline':
      return formattedValues.join('\n')
    case 'tab':
      return formattedValues.join('\t')
  }
}
