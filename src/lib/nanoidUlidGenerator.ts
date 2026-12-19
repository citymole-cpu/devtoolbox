export type GeneratorMode = 'nanoid' | 'ulid'

export const DEFAULT_NANOID_ALPHABET =
  '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const DEFAULT_NANOID_LENGTH = 21
export const MIN_NANOID_LENGTH = 1
export const MAX_NANOID_LENGTH = 256
export const MIN_ALPHABET_LENGTH = 2
export const MAX_ALPHABET_LENGTH = 256
export const MIN_BATCH_COUNT = 1
export const MAX_BATCH_COUNT = 1000

// Standard Crockford's Base32 alphabet (excludes I, L, O, U)
export const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const ULID_TIME_LEN = 10
export const ULID_RANDOM_LEN = 16
export const ULID_TOTAL_LEN = 26
export const MAX_ULID_TIMESTAMP = 281474976710655 // 2^48 - 1 (10889-08-02T05:31:50.655Z)

export interface AlphabetPreset {
  id: string
  alphabet: string
  length?: number
}

export const NANOID_ALPHABET_PRESETS: AlphabetPreset[] = [
  {
    id: 'url-safe',
    alphabet: DEFAULT_NANOID_ALPHABET,
    length: 21,
  },
  {
    id: 'alphanumeric',
    alphabet: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
    length: 21,
  },
  {
    id: 'no-lookalikes',
    alphabet: '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz',
    length: 16,
  },
  {
    id: 'lowercase-alnum',
    alphabet: '0123456789abcdefghijklmnopqrstuvwxyz',
    length: 16,
  },
  {
    id: 'hex-lower',
    alphabet: '0123456789abcdef',
    length: 16,
  },
  {
    id: 'numeric',
    alphabet: '0123456789',
    length: 10,
  },
]

export type IdGeneratorErrorCode =
  | 'CRYPTO_UNAVAILABLE'
  | 'INVALID_LENGTH'
  | 'LENGTH_OUT_OF_RANGE'
  | 'EMPTY_ALPHABET'
  | 'ALPHABET_TOO_SHORT'
  | 'ALPHABET_TOO_LONG'
  | 'ALPHABET_DUPLICATE_CHARS'
  | 'INVALID_COUNT'
  | 'COUNT_OUT_OF_RANGE'
  | 'INVALID_TIMESTAMP'
  | 'TIMESTAMP_OUT_OF_RANGE'
  | 'ULID_MONOTONIC_OVERFLOW'
  | 'INVALID_ULID_LENGTH'
  | 'INVALID_ULID_CHAR'
  | 'INVALID_ULID_TIME_OVERFLOW'

export interface ValidationError {
  code: IdGeneratorErrorCode
  detail?: string
}

export interface NanoIdOptions {
  length: number
  alphabet: string
  count: number
}

export interface UlidOptions {
  count: number
  monotonic: boolean
  timestampMs?: number
}

export interface GeneratedUlidItem {
  id: string
  timestampMs: number
  isoTime: string
}

export interface DecodedUlid {
  id: string
  timestampMs: number
  isoTime: string
  timePart: string
  randomPart: string
}

export type RandomBytesProvider = (bytes: Uint8Array) => Uint8Array

const CROCKFORD_DECODE_MAP: Record<string, number> = (() => {
  const map: Record<string, number> = {}
  for (let i = 0; i < CROCKFORD_BASE32.length; i++) {
    map[CROCKFORD_BASE32[i]] = i
  }
  return map
})()

function getDefaultRandomBytes(bytes: Uint8Array): Uint8Array {
  const cryptoObj = globalThis.crypto
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new IdGeneratorError('CRYPTO_UNAVAILABLE')
  }
  return cryptoObj.getRandomValues(bytes)
}

export class IdGeneratorError extends Error {
  code: IdGeneratorErrorCode
  detail?: string

  constructor(code: IdGeneratorErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code)
    this.name = 'IdGeneratorError'
    this.code = code
    this.detail = detail
  }
}

export function splitAlphabetChars(alphabet: string): string[] {
  return Array.from(alphabet)
}

export function validateBatchCount(count: number): ValidationError | null {
  if (typeof count !== 'number' || !Number.isFinite(count) || !Number.isInteger(count)) {
    return { code: 'INVALID_COUNT' }
  }
  if (count < MIN_BATCH_COUNT || count > MAX_BATCH_COUNT) {
    return { code: 'COUNT_OUT_OF_RANGE' }
  }
  return null
}

export function validateNanoIdOptions(options: NanoIdOptions): ValidationError | null {
  if (
    typeof options.length !== 'number' ||
    !Number.isFinite(options.length) ||
    !Number.isInteger(options.length)
  ) {
    return { code: 'INVALID_LENGTH' }
  }
  if (options.length < MIN_NANOID_LENGTH || options.length > MAX_NANOID_LENGTH) {
    return { code: 'LENGTH_OUT_OF_RANGE' }
  }

  if (typeof options.alphabet !== 'string' || options.alphabet.length === 0) {
    return { code: 'EMPTY_ALPHABET' }
  }

  const chars = splitAlphabetChars(options.alphabet)
  if (chars.length < MIN_ALPHABET_LENGTH) {
    return { code: 'ALPHABET_TOO_SHORT' }
  }
  if (chars.length > MAX_ALPHABET_LENGTH) {
    return { code: 'ALPHABET_TOO_LONG' }
  }

  const seen = new Set<string>()
  const duplicates: string[] = []
  for (const ch of chars) {
    if (seen.has(ch)) {
      if (!duplicates.includes(ch)) {
        duplicates.push(ch)
      }
    } else {
      seen.add(ch)
    }
  }
  if (duplicates.length > 0) {
    return {
      code: 'ALPHABET_DUPLICATE_CHARS',
      detail: duplicates.slice(0, 8).join(', '),
    }
  }

  return validateBatchCount(options.count)
}

export function validateUlidOptions(options: UlidOptions): ValidationError | null {
  const countErr = validateBatchCount(options.count)
  if (countErr) return countErr

  if (options.timestampMs !== undefined) {
    if (
      typeof options.timestampMs !== 'number' ||
      !Number.isFinite(options.timestampMs) ||
      !Number.isInteger(options.timestampMs)
    ) {
      return { code: 'INVALID_TIMESTAMP' }
    }
    if (options.timestampMs < 0 || options.timestampMs > MAX_ULID_TIMESTAMP) {
      return { code: 'TIMESTAMP_OUT_OF_RANGE' }
    }
  }

  return null
}

/**
 * Computes Shannon entropy in bits for a NanoID with given alphabet size and length.
 */
export function calculateNanoIdEntropyBits(alphabetLength: number, length: number): number {
  if (alphabetLength < 2 || length < 1) return 0
  return length * Math.log2(alphabetLength)
}

/**
 * Generates a single unbiased NanoID using bitmask + rejection sampling
 * backed strictly by crypto.getRandomValues (or an injected CSPRNG provider for tests).
 */
export function generateSingleNanoId(
  length: number,
  alphabetChars: string[],
  getRandomBytes: RandomBytesProvider = getDefaultRandomBytes
): string {
  const alphabetLen = alphabetChars.length
  // Smallest bitmask >= alphabetLen - 1 (same unbiased algorithm as nanoid)
  const mask = (2 << Math.floor(Math.log(alphabetLen - 1) / Math.LN2)) - 1
  const step = Math.ceil((1.6 * mask * length) / alphabetLen)

  let id = ''
  while (id.length < length) {
    const bytes = new Uint8Array(step)
    getRandomBytes(bytes)
    for (let i = 0; i < step && id.length < length; i++) {
      const idx = bytes[i] & mask
      if (idx < alphabetLen) {
        id += alphabetChars[idx]
      }
    }
  }
  return id
}

export function generateNanoIds(
  options: NanoIdOptions,
  getRandomBytes: RandomBytesProvider = getDefaultRandomBytes
): string[] {
  const err = validateNanoIdOptions(options)
  if (err) {
    throw new IdGeneratorError(err.code, err.detail)
  }

  const alphabetChars = splitAlphabetChars(options.alphabet)
  const results: string[] = []
  for (let i = 0; i < options.count; i++) {
    results.push(generateSingleNanoId(options.length, alphabetChars, getRandomBytes))
  }
  return results
}

/**
 * Encodes a 48-bit millisecond timestamp into 10 Crockford Base32 characters.
 */
export function encodeUlidTime(timestampMs: number): string {
  if (
    typeof timestampMs !== 'number' ||
    !Number.isFinite(timestampMs) ||
    !Number.isInteger(timestampMs)
  ) {
    throw new IdGeneratorError('INVALID_TIMESTAMP')
  }
  if (timestampMs < 0 || timestampMs > MAX_ULID_TIMESTAMP) {
    throw new IdGeneratorError('TIMESTAMP_OUT_OF_RANGE')
  }

  const chars = new Array<string>(ULID_TIME_LEN)
  let remaining = timestampMs
  for (let i = ULID_TIME_LEN - 1; i >= 0; i--) {
    const mod = remaining % 32
    chars[i] = CROCKFORD_BASE32[mod]
    remaining = Math.floor(remaining / 32)
  }
  return chars.join('')
}

/**
 * Encodes 10 random bytes (80 bits) into 16 Crockford Base32 characters.
 */
export function encodeUlidRandomFromBytes(bytes: Uint8Array): string {
  if (bytes.length < 10) {
    throw new Error('ULID random encoding requires at least 10 bytes (80 bits)')
  }

  // 80 bits = 16 groups of 5 bits (2 blocks of 40 bits / 5 bytes -> 8 Base32 chars each)
  const chars = new Array<string>(ULID_RANDOM_LEN)
  for (let block = 0; block < 2; block++) {
    const offset = block * 5
    const b0 = bytes[offset]
    const b1 = bytes[offset + 1]
    const b2 = bytes[offset + 2]
    const b3 = bytes[offset + 3]
    const b4 = bytes[offset + 4]

    const outOffset = block * 8
    chars[outOffset + 0] = CROCKFORD_BASE32[(b0 >>> 3) & 31]
    chars[outOffset + 1] = CROCKFORD_BASE32[((b0 & 7) << 2) | (b1 >>> 6)]
    chars[outOffset + 2] = CROCKFORD_BASE32[(b1 >>> 1) & 31]
    chars[outOffset + 3] = CROCKFORD_BASE32[((b1 & 1) << 4) | (b2 >>> 4)]
    chars[outOffset + 4] = CROCKFORD_BASE32[((b2 & 15) << 1) | (b3 >>> 7)]
    chars[outOffset + 5] = CROCKFORD_BASE32[(b3 >>> 2) & 31]
    chars[outOffset + 6] = CROCKFORD_BASE32[((b3 & 3) << 3) | (b4 >>> 5)]
    chars[outOffset + 7] = CROCKFORD_BASE32[b4 & 31]
  }
  return chars.join('')
}

/**
 * Increments a 16-character Crockford Base32 random segment by 1 (80-bit unsigned add).
 * Throws ULID_MONOTONIC_OVERFLOW if all 16 chars are 'Z'.
 */
export function incrementUlidRandom(randomPart: string): string {
  const chars = randomPart.split('')
  for (let i = chars.length - 1; i >= 0; i--) {
    const val = CROCKFORD_DECODE_MAP[chars[i]]
    if (val === undefined) {
      throw new IdGeneratorError('INVALID_ULID_CHAR', chars[i])
    }
    if (val < 31) {
      chars[i] = CROCKFORD_BASE32[val + 1]
      return chars.join('')
    }
    chars[i] = CROCKFORD_BASE32[0]
  }
  throw new IdGeneratorError('ULID_MONOTONIC_OVERFLOW')
}

export function decodeUlid(rawUlid: string): DecodedUlid {
  const normalized = rawUlid.trim().toUpperCase()
  if (normalized.length !== ULID_TOTAL_LEN) {
    throw new IdGeneratorError('INVALID_ULID_LENGTH')
  }

  for (let i = 0; i < normalized.length; i++) {
    if (CROCKFORD_DECODE_MAP[normalized[i]] === undefined) {
      throw new IdGeneratorError('INVALID_ULID_CHAR', normalized[i])
    }
  }

  // First char must be <= '7' so the 10-char time segment fits in 48 bits
  if (CROCKFORD_DECODE_MAP[normalized[0]] > 7) {
    throw new IdGeneratorError('INVALID_ULID_TIME_OVERFLOW')
  }

  const timePart = normalized.slice(0, ULID_TIME_LEN)
  const randomPart = normalized.slice(ULID_TIME_LEN)

  let timestampMs = 0
  for (let i = 0; i < ULID_TIME_LEN; i++) {
    timestampMs = timestampMs * 32 + CROCKFORD_DECODE_MAP[timePart[i]]
  }

  return {
    id: normalized,
    timestampMs,
    isoTime: new Date(timestampMs).toISOString(),
    timePart,
    randomPart,
  }
}

export function generateUlids(
  options: UlidOptions,
  getRandomBytes: RandomBytesProvider = getDefaultRandomBytes,
  nowProvider: () => number = () => Date.now()
): GeneratedUlidItem[] {
  const err = validateUlidOptions(options)
  if (err) {
    throw new IdGeneratorError(err.code, err.detail)
  }

  const results: GeneratedUlidItem[] = []
  let lastTime = -1
  let lastRandom = ''

  for (let i = 0; i < options.count; i++) {
    const rawTime = options.timestampMs !== undefined ? options.timestampMs : nowProvider()
    const currentTime =
      options.monotonic && lastTime >= 0 && rawTime <= lastTime ? lastTime : rawTime

    const timePart = encodeUlidTime(currentTime)
    let randomPart: string

    if (options.monotonic && currentTime === lastTime) {
      randomPart = incrementUlidRandom(lastRandom)
    } else {
      const bytes = new Uint8Array(10)
      getRandomBytes(bytes)
      randomPart = encodeUlidRandomFromBytes(bytes)
    }

    lastTime = currentTime
    lastRandom = randomPart

    const id = `${timePart}${randomPart}`
    results.push({
      id,
      timestampMs: currentTime,
      isoTime: new Date(currentTime).toISOString(),
    })
  }

  return results
}

export function formatIdsForExport(ids: string[]): string {
  return ids.join('\n')
}
