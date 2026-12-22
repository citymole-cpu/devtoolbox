/**
 * Pure frontend prime number checker, prime factorization, and range sieve utilities.
 * Uses BigInt arithmetic throughout:
 * - Deterministic Miller-Rabin primality test (exact for all n < 3.317 × 10^24,
 *   well above MAX_CHECK_VALUE = 10^18).
 * - Trial division + Brent's variant of Pollard's Rho for fast prime factorization.
 * - Segmented Sieve of Eratosthenes for listing primes in an interval.
 *
 * Zero dependencies, zero network calls, zero persistence.
 */

export const MAX_CHECK_VALUE = 1_000_000_000_000_000_000n // 10^18
export const MAX_RANGE_VALUE = 1_000_000_000_000n // 10^12
export const MAX_RANGE_SPAN = 100_000 // end - start <= 100,000
export const MAX_DIVISOR_LIST_COUNT = 128

export type PrimeErrorCode =
  | 'empty'
  | 'decimal'
  | 'scientific'
  | 'invalid'
  | 'tooLarge'
  | 'rangeReversed'
  | 'rangeTooLarge'
  | 'rangeSpanExceeded'

export type NumberClassification =
  | 'prime'
  | 'composite'
  | 'unit'
  | 'zero'
  | 'negative'

export interface PrimeFactor {
  prime: bigint
  exponent: number
}

export interface PrimeCheckResult {
  ok: true
  value: bigint
  classification: NumberClassification
  isPrime: boolean
  factors: PrimeFactor[]
  expandedFactors: bigint[]
  /** ASCII exponent form, e.g. "2^3 × 3^2 × 5" */
  factorizationAscii: string
  /** Unicode superscript form, e.g. "2³ × 3² × 5" */
  factorizationUnicode: string
  /** Expanded product form, e.g. "2 × 2 × 2 × 3 × 3 × 5" */
  factorizationExpanded: string
  divisorCount: bigint
  divisorSum: bigint
  /** Populated only when divisorCount <= MAX_DIVISOR_LIST_COUNT */
  divisors: bigint[] | null
  previousPrime: bigint | null
  nextPrime: bigint | null
  nextPrimeOutOfRange: boolean
}

export interface PrimeErrorResult {
  ok: false
  error: PrimeErrorCode
}

export type PrimeCheckResponse = PrimeCheckResult | PrimeErrorResult

export interface PrimeRangeResult {
  ok: true
  start: bigint
  end: bigint
  effectiveStart: bigint
  clampedToTwo: boolean
  primes: bigint[]
  count: number
  density: number
  sum: bigint
  minPrime: bigint | null
  maxPrime: bigint | null
}

export type PrimeRangeResponse = PrimeRangeResult | PrimeErrorResult

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
}

// Proven deterministic bases for all integers n < 3,317,044,064,679,887,385,961,981
const DETERMINISTIC_MR_BASES: readonly bigint[] = [
  2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n,
]

const SMALL_PRIMES: readonly bigint[] = [
  2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n,
  53n, 59n, 61n, 67n, 71n, 73n, 79n, 83n, 89n, 97n,
]

function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('')
}

/**
 * Format a BigInt with ASCII thousands separators (commas).
 */
export function formatBigInt(value: bigint): string {
  const negative = value < 0n
  const digits = (negative ? -value : value).toString()
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return negative ? `-${formatted}` : formatted
}

/**
 * Parse a user-entered integer string with explicit error reporting.
 * Accepts optional leading +/-, whitespace, commas, and underscores.
 */
export function parseStrictBigInt(
  raw: string,
  maxAbs: bigint = MAX_CHECK_VALUE
): { ok: true; value: bigint } | PrimeErrorResult {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { ok: false, error: 'empty' }
  }

  // Strip visual grouping separators (commas, underscores, spaces inside digits)
  const compact = trimmed.replace(/[,\s_]+/g, '')
  if (compact === '' || compact === '+' || compact === '-') {
    return { ok: false, error: 'invalid' }
  }

  if (/[eE]/.test(compact) && /^[+-]?\d+(?:\.\d+)?[eE][+-]?\d+$/.test(compact)) {
    return { ok: false, error: 'scientific' }
  }

  if (/^[+-]?(?:\d+\.\d*|\.\d+)$/.test(compact)) {
    return { ok: false, error: 'decimal' }
  }

  if (!/^[+-]?\d+$/.test(compact)) {
    return { ok: false, error: 'invalid' }
  }

  const value = BigInt(compact)
  const abs = value < 0n ? -value : value
  if (abs > maxAbs) {
    return { ok: false, error: 'tooLarge' }
  }

  return { ok: true, value }
}

function absBigInt(a: bigint): bigint {
  return a < 0n ? -a : a
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a)
  let y = absBigInt(b)
  while (y !== 0n) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  if (mod === 1n) return 0n
  let result = 1n
  let b = ((base % mod) + mod) % mod
  let e = exp
  while (e > 0n) {
    if ((e & 1n) === 1n) {
      result = (result * b) % mod
    }
    e >>= 1n
    b = (b * b) % mod
  }
  return result
}

/**
 * Deterministic Miller-Rabin primality test for BigInt integers.
 * 100% exact for all integers n <= 10^18 (proven exact for n < 3.317 × 10^24).
 */
export function isPrimeBigInt(n: bigint): boolean {
  if (n < 2n) return false
  for (const p of SMALL_PRIMES) {
    if (n === p) return true
    if (n % p === 0n) return false
  }

  // Write n - 1 = d * 2^s
  let d = n - 1n
  let s = 0
  while ((d & 1n) === 0n) {
    d >>= 1n
    s += 1
  }

  for (const a of DETERMINISTIC_MR_BASES) {
    if (a >= n) break
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue

    let composite = true
    for (let r = 1; r < s; r += 1) {
      x = (x * x) % n
      if (x === n - 1n) {
        composite = false
        break
      }
    }
    if (composite) return false
  }

  return true
}

/**
 * Brent's improvement to Pollard's Rho algorithm for finding a non-trivial factor
 * of a composite odd integer n.
 */
function pollardsRhoBrent(n: bigint): bigint {
  if ((n & 1n) === 0n) return 2n

  for (let c = 1n; c < n; c += 1n) {
    let y = 2n
    const m = 128n
    let g = 1n
    let r = 1n
    let q = 1n
    let x = 0n
    let ys = 0n

    const f = (v: bigint): bigint => (v * v + c) % n

    while (g === 1n) {
      x = y
      for (let i = 0n; i < r; i += 1n) {
        y = f(y)
      }
      let k = 0n
      while (k < r && g === 1n) {
        ys = y
        const limit = m < r - k ? m : r - k
        for (let i = 0n; i < limit; i += 1n) {
          y = f(y)
          const diff = x > y ? x - y : y - x
          q = (q * diff) % n
        }
        g = gcdBigInt(q, n)
        k += limit
      }
      r <<= 1n
    }

    if (g === n) {
      do {
        ys = f(ys)
        const diff = x > ys ? x - ys : ys - x
        g = gcdBigInt(diff, n)
      } while (g === 1n)
    }

    if (g !== n) return g
  }

  return n
}

/**
 * Return sorted prime factorization for n >= 2.
 * For n < 2 returns [].
 */
export function factorizeBigInt(n: bigint): PrimeFactor[] {
  if (n < 2n) return []

  const counts = new Map<bigint, number>()
  const addFactor = (p: bigint): void => {
    counts.set(p, (counts.get(p) ?? 0) + 1)
  }

  let remaining = n

  // Pull out small prime factors quickly
  for (const p of SMALL_PRIMES) {
    if (p * p > remaining) break
    while (remaining % p === 0n) {
      addFactor(p)
      remaining /= p
    }
  }

  // Factor remaining via stack + deterministic MR + Brent's Pollard's Rho
  if (remaining > 1n) {
    const stack: bigint[] = [remaining]
    while (stack.length > 0) {
      const cur = stack.pop()!
      if (cur <= 1n) continue
      if (isPrimeBigInt(cur)) {
        addFactor(cur)
        continue
      }
      const d = pollardsRhoBrent(cur)
      if (d === cur || d === 1n) {
        // Fallback trial division (defensive; shouldn't trigger for <= 10^18)
        let f = 101n
        let found = false
        while (f * f <= cur) {
          if (cur % f === 0n) {
            stack.push(f, cur / f)
            found = true
            break
          }
          f += 2n
        }
        if (!found) addFactor(cur)
      } else {
        stack.push(d, cur / d)
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([prime, exponent]) => ({ prime, exponent }))
}

export function formatFactorizationAscii(factors: PrimeFactor[]): string {
  if (factors.length === 0) return ''
  return factors
    .map(({ prime, exponent }) =>
      exponent === 1 ? prime.toString() : `${prime.toString()}^${exponent}`
    )
    .join(' × ')
}

export function formatFactorizationUnicode(factors: PrimeFactor[]): string {
  if (factors.length === 0) return ''
  return factors
    .map(({ prime, exponent }) =>
      exponent === 1
        ? prime.toString()
        : `${prime.toString()}${toSuperscript(exponent)}`
    )
    .join(' × ')
}

function computeDivisorCount(factors: PrimeFactor[]): bigint {
  return factors.reduce((acc, f) => acc * BigInt(f.exponent + 1), 1n)
}

function computeDivisorSum(factors: PrimeFactor[]): bigint {
  let sum = 1n
  for (const { prime, exponent } of factors) {
    let term = 1n
    let pPow = 1n
    for (let i = 1; i <= exponent; i += 1) {
      pPow *= prime
      term += pPow
    }
    sum *= term
  }
  return sum
}

function generateAllDivisors(factors: PrimeFactor[]): bigint[] {
  let divisors: bigint[] = [1n]
  for (const { prime, exponent } of factors) {
    const next: bigint[] = []
    for (const d of divisors) {
      let cur = d
      next.push(cur)
      for (let i = 1; i <= exponent; i += 1) {
        cur *= prime
        next.push(cur)
      }
    }
    divisors = next
  }
  divisors.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  return divisors
}

export function findPreviousPrime(n: bigint): bigint | null {
  if (n <= 2n) return null
  if (n === 3n) return 2n
  let candidate = (n & 1n) === 0n ? n - 1n : n - 2n
  while (candidate >= 3n) {
    if (isPrimeBigInt(candidate)) return candidate
    candidate -= 2n
  }
  return 2n
}

export function findNextPrime(
  n: bigint,
  maxValue: bigint = MAX_CHECK_VALUE
): { prime: bigint | null; outOfRange: boolean } {
  if (n < 2n) return { prime: 2n, outOfRange: false }
  if (n >= maxValue) return { prime: null, outOfRange: true }
  let candidate = (n & 1n) === 0n ? n + 1n : n + 2n
  while (candidate <= maxValue) {
    if (isPrimeBigInt(candidate)) return { prime: candidate, outOfRange: false }
    candidate += 2n
  }
  return { prime: null, outOfRange: true }
}

/**
 * Full single-number analysis from a raw input string.
 */
export function checkPrimeNumber(raw: string): PrimeCheckResponse {
  const parsed = parseStrictBigInt(raw, MAX_CHECK_VALUE)
  if ('error' in parsed) return parsed

  const value = parsed.value
  const prev = findPreviousPrime(value)
  const nextRes = findNextPrime(value, MAX_CHECK_VALUE)

  if (value < 0n) {
    return {
      ok: true,
      value,
      classification: 'negative',
      isPrime: false,
      factors: [],
      expandedFactors: [],
      factorizationAscii: '',
      factorizationUnicode: '',
      factorizationExpanded: '',
      divisorCount: 0n,
      divisorSum: 0n,
      divisors: null,
      previousPrime: prev,
      nextPrime: nextRes.prime,
      nextPrimeOutOfRange: nextRes.outOfRange,
    }
  }

  if (value === 0n) {
    return {
      ok: true,
      value,
      classification: 'zero',
      isPrime: false,
      factors: [],
      expandedFactors: [],
      factorizationAscii: '',
      factorizationUnicode: '',
      factorizationExpanded: '',
      divisorCount: 0n,
      divisorSum: 0n,
      divisors: null,
      previousPrime: prev,
      nextPrime: nextRes.prime,
      nextPrimeOutOfRange: nextRes.outOfRange,
    }
  }

  if (value === 1n) {
    return {
      ok: true,
      value,
      classification: 'unit',
      isPrime: false,
      factors: [],
      expandedFactors: [],
      factorizationAscii: '1',
      factorizationUnicode: '1',
      factorizationExpanded: '1',
      divisorCount: 1n,
      divisorSum: 1n,
      divisors: [1n],
      previousPrime: prev,
      nextPrime: nextRes.prime,
      nextPrimeOutOfRange: nextRes.outOfRange,
    }
  }

  const primeFlag = isPrimeBigInt(value)
  const factors: PrimeFactor[] = primeFlag
    ? [{ prime: value, exponent: 1 }]
    : factorizeBigInt(value)

  const expandedFactors: bigint[] = []
  for (const { prime, exponent } of factors) {
    for (let i = 0; i < exponent; i += 1) {
      expandedFactors.push(prime)
    }
  }

  const divisorCount = computeDivisorCount(factors)
  const divisorSum = computeDivisorSum(factors)
  const divisors =
    divisorCount <= BigInt(MAX_DIVISOR_LIST_COUNT)
      ? generateAllDivisors(factors)
      : null

  return {
    ok: true,
    value,
    classification: primeFlag ? 'prime' : 'composite',
    isPrime: primeFlag,
    factors,
    expandedFactors,
    factorizationAscii: formatFactorizationAscii(factors),
    factorizationUnicode: formatFactorizationUnicode(factors),
    factorizationExpanded: expandedFactors.map((f) => f.toString()).join(' × '),
    divisorCount,
    divisorSum,
    divisors,
    previousPrime: prev,
    nextPrime: nextRes.prime,
    nextPrimeOutOfRange: nextRes.outOfRange,
  }
}

/**
 * Compute integer floor(sqrt(n)) for non-negative BigInt n.
 */
function intSqrt(n: bigint): number {
  if (n < 2n) return Number(n)
  let x = BigInt(Math.floor(Math.sqrt(Number(n))))
  while ((x + 1n) * (x + 1n) <= n) x += 1n
  while (x * x > n) x -= 1n
  return Number(x)
}

/**
 * Segmented Sieve of Eratosthenes for listing all primes in [start, end].
 */
function listPrimesSegmented(start: bigint, end: bigint): bigint[] {
  if (end < 2n || start > end) return []
  const low = start < 2n ? 2n : start
  const span = Number(end - low + 1n)
  const limit = intSqrt(end)

  // Step 1: Base sieve up to sqrt(end)
  const baseComposite = new Uint8Array(limit + 1)
  const basePrimes: number[] = []
  for (let i = 2; i <= limit; i += 1) {
    if (baseComposite[i] === 0) {
      basePrimes.push(i)
      if (i <= limit / i) {
        for (let j = i * i; j <= limit; j += i) {
          baseComposite[j] = 1
        }
      }
    }
  }

  // Step 2: Mark composites in [low, end]
  const segComposite = new Uint8Array(span)
  for (const p of basePrimes) {
    const bp = BigInt(p)
    const pSq = bp * bp
    let first = pSq
    if (first < low) {
      const rem = low % bp
      first = rem === 0n ? low : low + (bp - rem)
    }
    const startIdx = Number(first - low)
    for (let idx = startIdx; idx < span; idx += p) {
      segComposite[idx] = 1
    }
  }

  const primes: bigint[] = []
  for (let idx = 0; idx < span; idx += 1) {
    if (segComposite[idx] === 0) {
      primes.push(low + BigInt(idx))
    }
  }
  return primes
}

/**
 * Validate and list all primes inside an integer interval [rawStart, rawEnd].
 */
export function listPrimesInRange(
  rawStart: string,
  rawEnd: string
): PrimeRangeResponse {
  const parsedStart = parseStrictBigInt(rawStart, MAX_RANGE_VALUE)
  if ('error' in parsedStart) {
    return parsedStart.error === 'tooLarge'
      ? { ok: false, error: 'rangeTooLarge' }
      : parsedStart
  }

  const parsedEnd = parseStrictBigInt(rawEnd, MAX_RANGE_VALUE)
  if ('error' in parsedEnd) {
    return parsedEnd.error === 'tooLarge'
      ? { ok: false, error: 'rangeTooLarge' }
      : parsedEnd
  }

  const start = parsedStart.value
  const end = parsedEnd.value

  if (start > end) {
    return { ok: false, error: 'rangeReversed' }
  }

  if (end - start > BigInt(MAX_RANGE_SPAN)) {
    return { ok: false, error: 'rangeSpanExceeded' }
  }

  const clampedToTwo = start < 2n
  const effectiveStart = clampedToTwo ? 2n : start
  const primes = listPrimesSegmented(start, end)
  const totalIntegers = Number(end - start + 1n)
  const density = totalIntegers > 0 ? (primes.length / totalIntegers) * 100 : 0
  const sum = primes.reduce((acc, p) => acc + p, 0n)

  return {
    ok: true,
    start,
    end,
    effectiveStart,
    clampedToTwo,
    primes,
    count: primes.length,
    density,
    sum,
    minPrime: primes.length > 0 ? primes[0] : null,
    maxPrime: primes.length > 0 ? primes[primes.length - 1] : null,
  }
}
