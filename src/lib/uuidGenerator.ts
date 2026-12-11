export const MIN_UUID_COUNT = 1
export const MAX_UUID_COUNT = 100

export type UuidVersion = 'v4' | 'v1'
export type UuidCase = 'lowercase' | 'uppercase'

export type UuidErrorCode =
  | 'INVALID_VERSION'
  | 'INVALID_COUNT_TYPE'
  | 'INVALID_COUNT_INTEGER'
  | 'COUNT_OUT_OF_RANGE'
  | 'INVALID_CASE'
  | 'INVALID_HYPHENS'
  | 'CRYPTO_UNAVAILABLE'

export interface UuidCryptoProvider {
  randomUUID?: () => string
  getRandomValues: (array: Uint8Array) => Uint8Array
}

export interface UuidFormatOptions {
  letterCase: UuidCase
  hyphens: boolean
}

export interface UuidGenerationOptions extends UuidFormatOptions {
  version: UuidVersion
  count: number
}

export interface UuidGenerationItem {
  raw: string
  formatted: string
}

export type UuidResult<T> =
  | { ok: true; data: T; error?: never }
  | { ok: false; data?: never; error: UuidErrorCode }

// 100-nanosecond intervals between UUID epoch (1582-10-15T00:00:00Z) and Unix epoch (1970-01-01T00:00:00Z)
const UUID_EPOCH_OFFSET_100NS = 122192928000000000n
const HEX_TABLE: string[] = Array.from({ length: 256 }, (_, i) =>
  i.toString(16).padStart(2, '0')
)

let lastV1Timestamp100ns = 0n

function getDefaultCryptoProvider(): UuidCryptoProvider | null {
  const c = globalThis.crypto
  if (!c || typeof c.getRandomValues !== 'function') {
    return null
  }
  return {
    randomUUID: typeof c.randomUUID === 'function' ? () => c.randomUUID() : undefined,
    getRandomValues: (array: Uint8Array) => c.getRandomValues(array),
  }
}

function bytesToStandardUuid(bytes: Uint8Array): string {
  return (
    HEX_TABLE[bytes[0]] +
    HEX_TABLE[bytes[1]] +
    HEX_TABLE[bytes[2]] +
    HEX_TABLE[bytes[3]] +
    '-' +
    HEX_TABLE[bytes[4]] +
    HEX_TABLE[bytes[5]] +
    '-' +
    HEX_TABLE[bytes[6]] +
    HEX_TABLE[bytes[7]] +
    '-' +
    HEX_TABLE[bytes[8]] +
    HEX_TABLE[bytes[9]] +
    '-' +
    HEX_TABLE[bytes[10]] +
    HEX_TABLE[bytes[11]] +
    HEX_TABLE[bytes[12]] +
    HEX_TABLE[bytes[13]] +
    HEX_TABLE[bytes[14]] +
    HEX_TABLE[bytes[15]]
  )
}

/**
 * Generates an RFC 4122 UUID v4 using `crypto.randomUUID()` when available,
 * falling back to `crypto.getRandomValues()` with explicit version/variant bits.
 */
export function generateRawUuidV4(
  cryptoProvider?: UuidCryptoProvider | null,
  options?: { forceFallback?: boolean }
): UuidResult<string> {
  const provider = cryptoProvider === undefined ? getDefaultCryptoProvider() : cryptoProvider
  if (!provider) {
    return { ok: false, error: 'CRYPTO_UNAVAILABLE' }
  }

  if (!options?.forceFallback && typeof provider.randomUUID === 'function') {
    return { ok: true, data: provider.randomUUID().toLowerCase() }
  }

  const bytes = new Uint8Array(16)
  provider.getRandomValues(bytes)
  // Version 4 (0100xxxx)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  // RFC 4122 variant (10xxxxxx)
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  return { ok: true, data: bytesToStandardUuid(bytes) }
}

/**
 * Generates an RFC 4122 UUID v1 using a monotonic 60-bit timestamp (100ns ticks since 1582-10-15)
 * and a CSPRNG 48-bit node with the multicast bit set (non-standard MAC node; no hardware MAC access).
 */
export function generateRawUuidV1(
  cryptoProvider?: UuidCryptoProvider | null,
  nowMs: number = Date.now()
): UuidResult<string> {
  const provider = cryptoProvider === undefined ? getDefaultCryptoProvider() : cryptoProvider
  if (!provider) {
    return { ok: false, error: 'CRYPTO_UNAVAILABLE' }
  }

  const safeMs = Number.isFinite(nowMs) && nowMs >= 0 ? Math.trunc(nowMs) : Date.now()
  let timestamp100ns = BigInt(safeMs) * 10000n + UUID_EPOCH_OFFSET_100NS
  if (timestamp100ns <= lastV1Timestamp100ns) {
    timestamp100ns = lastV1Timestamp100ns + 1n
  }
  lastV1Timestamp100ns = timestamp100ns

  const bytes = new Uint8Array(16)

  // time_low (32 bits)
  const timeLow = Number(timestamp100ns & 0xffffffffn)
  bytes[0] = (timeLow >>> 24) & 0xff
  bytes[1] = (timeLow >>> 16) & 0xff
  bytes[2] = (timeLow >>> 8) & 0xff
  bytes[3] = timeLow & 0xff

  // time_mid (16 bits)
  const timeMid = Number((timestamp100ns >> 32n) & 0xffffn)
  bytes[4] = (timeMid >>> 8) & 0xff
  bytes[5] = timeMid & 0xff

  // time_hi_and_version (16 bits): version 1 (0001xxxx)
  const timeHi = Number((timestamp100ns >> 48n) & 0x0fffn)
  bytes[6] = ((timeHi >>> 8) & 0x0f) | 0x10
  bytes[7] = timeHi & 0xff

  // clock_seq (14 bits) + node (48 bits) from CSPRNG
  const randomTail = new Uint8Array(8)
  provider.getRandomValues(randomTail)

  // RFC 4122 variant (10xxxxxx)
  bytes[8] = (randomTail[0] & 0x3f) | 0x80
  bytes[9] = randomTail[1]

  // Random 48-bit node with multicast bit (LSB of first octet = 1) per RFC 4122 §4.5
  bytes[10] = randomTail[2] | 0x01
  bytes[11] = randomTail[3]
  bytes[12] = randomTail[4]
  bytes[13] = randomTail[5]
  bytes[14] = randomTail[6]
  bytes[15] = randomTail[7]

  return { ok: true, data: bytesToStandardUuid(bytes) }
}

/**
 * Formats a standard hyphenated UUID string according to letter case and hyphen preferences.
 */
export function formatUuid(rawUuid: string, options: UuidFormatOptions): string {
  const withoutHyphens = options.hyphens ? rawUuid : rawUuid.replace(/-/g, '')
  return options.letterCase === 'uppercase'
    ? withoutHyphens.toUpperCase()
    : withoutHyphens.toLowerCase()
}

/**
 * Validates generation options before producing UUIDs.
 */
export function validateUuidOptions(options: UuidGenerationOptions): UuidErrorCode | null {
  if (options.version !== 'v4' && options.version !== 'v1') {
    return 'INVALID_VERSION'
  }
  if (typeof options.count !== 'number' || !Number.isFinite(options.count)) {
    return 'INVALID_COUNT_TYPE'
  }
  if (!Number.isInteger(options.count)) {
    return 'INVALID_COUNT_INTEGER'
  }
  if (options.count < MIN_UUID_COUNT || options.count > MAX_UUID_COUNT) {
    return 'COUNT_OUT_OF_RANGE'
  }
  if (options.letterCase !== 'lowercase' && options.letterCase !== 'uppercase') {
    return 'INVALID_CASE'
  }
  if (typeof options.hyphens !== 'boolean') {
    return 'INVALID_HYPHENS'
  }
  return null
}

/**
 * Generates a batch of 1-100 UUIDs (v4 or v1) with strict input validation.
 */
export function generateUuids(
  options: UuidGenerationOptions,
  cryptoProvider?: UuidCryptoProvider | null
): UuidResult<UuidGenerationItem[]> {
  const validationError = validateUuidOptions(options)
  if (validationError) {
    return { ok: false, error: validationError }
  }

  const items: UuidGenerationItem[] = []
  for (let i = 0; i < options.count; i++) {
    const rawRes =
      options.version === 'v4'
        ? generateRawUuidV4(cryptoProvider)
        : generateRawUuidV1(cryptoProvider)
    if (!rawRes.ok) {
      return { ok: false, error: rawRes.error }
    }
    items.push({
      raw: rawRes.data,
      formatted: formatUuid(rawRes.data, options),
    })
  }

  return { ok: true, data: items }
}

/**
 * Formats a list of UUID strings as one UUID per line for batch copy or `.txt` export.
 */
export function formatUuidBatchForExport(uuids: string[]): string {
  return uuids.join('\n')
}

/**
 * Extracts the 60-bit 100ns timestamp from an RFC 4122 UUID v1 (hyphenated or compact).
 * Returns null if the input is not a valid UUID v1.
 */
export function extractUuidV1Timestamp(uuid: string): bigint | null {
  const clean = uuid.replace(/-/g, '').toLowerCase()
  if (!/^[0-9a-f]{12}1[0-9a-f]{3}[89ab][0-9a-f]{15}$/.test(clean)) {
    return null
  }
  const timeLow = BigInt('0x' + clean.slice(0, 8))
  const timeMid = BigInt('0x' + clean.slice(8, 12))
  const timeHi = BigInt('0x' + clean.slice(13, 16))
  return (timeHi << 48n) | (timeMid << 32n) | timeLow
}

/**
 * Resets internal monotonic timestamp state (intended for deterministic tests).
 */
export function resetUuidV1StateForTest(): void {
  lastV1Timestamp100ns = 0n
}
