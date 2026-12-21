export type MacSeparatorFormat = 'colon' | 'hyphen' | 'dot' | 'none'
export type MacLetterCase = 'upper' | 'lower'
export type MacAddressType = 'unicast' | 'multicast'
export type DetectedMacFormat = MacSeparatorFormat | 'space'

export const MIN_BATCH_COUNT = 1
export const MAX_BATCH_COUNT = 1000
export const DEFAULT_BATCH_COUNT = 10

export type MacErrorCode =
  | 'INVALID_COUNT'
  | 'INVALID_OUI'
  | 'INVALID_BYTES'
  | 'CRYPTO_UNAVAILABLE'
  | 'EMPTY_INPUT'
  | 'INVALID_MAC_FORMAT'
  | 'GENERATION_EXHAUSTED'

export class MacAddressError extends Error {
  readonly code: MacErrorCode
  readonly detail?: string

  constructor(code: MacErrorCode, message: string, detail?: string) {
    super(message)
    this.name = 'MacAddressError'
    this.code = code
    this.detail = detail
  }
}

export interface MacGenerateOptions {
  count?: number
  format?: MacSeparatorFormat
  letterCase?: MacLetterCase
  addressType?: MacAddressType
  locallyAdministered?: boolean
  oui?: string
  /** Optional custom random byte source for deterministic testing; defaults to Web Crypto API */
  getRandomBytes?: (length: number) => Uint8Array
}

export interface ParsedMacAddress {
  raw: string
  bytes: [number, number, number, number, number, number]
  detectedFormat: DetectedMacFormat
  isUnicast: boolean
  isMulticast: boolean
  isLocallyAdministered: boolean
  isUniversallyAdministered: boolean
  isBroadcast: boolean
  isZero: boolean
  oui: string
  ouiHex: string
  nic: string
  nicHex: string
  firstOctetBinary: string
  formatted: {
    colonUpper: string
    colonLower: string
    hyphenUpper: string
    hyphenLower: string
    dotUpper: string
    dotLower: string
    noneUpper: string
    noneLower: string
  }
}

export interface OuiPreset {
  oui: string
  vendor: string
}

export const COMMON_OUI_PRESETS: OuiPreset[] = [
  { oui: '00:50:56', vendor: 'VMware' },
  { oui: '08:00:27', vendor: 'VirtualBox' },
  { oui: '52:54:00', vendor: 'QEMU / KVM' },
  { oui: '02:42:AC', vendor: 'Docker (LAA)' },
  { oui: 'B8:27:EB', vendor: 'Raspberry Pi' },
  { oui: '00:1A:2B', vendor: 'Ayecom (Example)' },
]

function defaultGetRandomBytes(length: number): Uint8Array {
  const cryptoObj = globalThis.crypto
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new MacAddressError(
      'CRYPTO_UNAVAILABLE',
      'Web Crypto API (crypto.getRandomValues) is not available in this environment.'
    )
  }
  const buf = new Uint8Array(length)
  cryptoObj.getRandomValues(buf)
  return buf
}

function byteToHex(b: number): string {
  return (b & 0xff).toString(16).padStart(2, '0')
}

/**
 * Format 6 bytes into a MAC address string in the requested separator format and case.
 */
export function formatMacBytes(
  bytes: Uint8Array | readonly number[],
  format: MacSeparatorFormat = 'colon',
  letterCase: MacLetterCase = 'upper'
): string {
  if (!bytes || bytes.length !== 6) {
    throw new MacAddressError('INVALID_BYTES', 'MAC address must contain exactly 6 bytes.')
  }
  const hexParts: string[] = []
  for (let i = 0; i < 6; i++) {
    const val = bytes[i]
    if (!Number.isInteger(val) || val < 0 || val > 255) {
      throw new MacAddressError('INVALID_BYTES', `Invalid byte value at index ${i}: ${String(val)}`)
    }
    hexParts.push(byteToHex(val))
  }

  let result: string
  switch (format) {
    case 'colon':
      result = hexParts.join(':')
      break
    case 'hyphen':
      result = hexParts.join('-')
      break
    case 'dot':
      result = `${hexParts[0]}${hexParts[1]}.${hexParts[2]}${hexParts[3]}.${hexParts[4]}${hexParts[5]}`
      break
    case 'none':
      result = hexParts.join('')
      break
    default:
      result = hexParts.join(':')
      break
  }

  return letterCase === 'upper' ? result.toUpperCase() : result.toLowerCase()
}

/**
 * Validate and parse a 3-byte OUI prefix.
 * Accepts: "00:1A:2B", "00-1A-2B", "001A.2B", "00 1A 2B", "001A2B" (case-insensitive).
 */
export function parseOuiPrefix(input: string): [number, number, number] {
  const trimmed = input.trim()
  if (!trimmed) {
    throw new MacAddressError('INVALID_OUI', 'OUI prefix cannot be empty.')
  }

  const patterns = [
    /^([0-9a-fA-F]{2}):([0-9a-fA-F]{2}):([0-9a-fA-F]{2})$/,
    /^([0-9a-fA-F]{2})-([0-9a-fA-F]{2})-([0-9a-fA-F]{2})$/,
    /^([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})$/,
    /^([0-9a-fA-F]{2})([0-9a-fA-F]{2})\.([0-9a-fA-F]{2})$/,
    /^([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/,
  ]

  for (const re of patterns) {
    const m = trimmed.match(re)
    if (m) {
      return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
    }
  }

  throw new MacAddressError(
    'INVALID_OUI',
    'OUI prefix must be exactly 3 bytes in hexadecimal (e.g. 00:1A:2B, 00-1A-2B, or 001A2B).',
    trimmed
  )
}

/**
 * Apply I/G (unicast/multicast) and U/L (locally/universally administered) bits to the first octet.
 */
export function applyMacFirstOctetFlags(
  firstOctet: number,
  addressType: MacAddressType,
  locallyAdministered: boolean
): number {
  let b = firstOctet & 0xff
  // Bit 0 (LSB, 0x01): 0 = Unicast, 1 = Multicast
  if (addressType === 'multicast') {
    b |= 0x01
  } else {
    b &= 0xfe
  }
  // Bit 1 (0x02): 0 = Universally Administered (UAA), 1 = Locally Administered (LAA)
  if (locallyAdministered) {
    b |= 0x02
  } else {
    b &= 0xfd
  }
  return b
}

/**
 * Generate a single 6-byte MAC address as Uint8Array.
 * When a 3-byte OUI is provided, those 3 bytes are preserved verbatim and the remaining 3 NIC bytes are random.
 */
export function generateMacBytes(
  options: Omit<MacGenerateOptions, 'count' | 'format' | 'letterCase'> = {}
): Uint8Array {
  const {
    addressType = 'unicast',
    locallyAdministered = true,
    oui = '',
    getRandomBytes = defaultGetRandomBytes,
  } = options

  const trimmedOui = oui.trim()
  const bytes = new Uint8Array(6)

  if (trimmedOui) {
    const ouiBytes = parseOuiPrefix(trimmedOui)
    bytes[0] = ouiBytes[0]
    bytes[1] = ouiBytes[1]
    bytes[2] = ouiBytes[2]
    const nic = getRandomBytes(3)
    if (nic.length < 3) {
      throw new MacAddressError('INVALID_BYTES', 'Random byte generator returned insufficient bytes.')
    }
    bytes[3] = nic[0]
    bytes[4] = nic[1]
    bytes[5] = nic[2]
  } else {
    const rand = getRandomBytes(6)
    if (rand.length < 6) {
      throw new MacAddressError('INVALID_BYTES', 'Random byte generator returned insufficient bytes.')
    }
    bytes.set(rand.subarray(0, 6))
    bytes[0] = applyMacFirstOctetFlags(bytes[0], addressType, locallyAdministered)
  }

  return bytes
}

/**
 * Batch-generate unique MAC addresses (1–1000) using Web Crypto API.
 */
export function generateMacAddresses(options: MacGenerateOptions = {}): string[] {
  const {
    count = DEFAULT_BATCH_COUNT,
    format = 'colon',
    letterCase = 'upper',
    addressType = 'unicast',
    locallyAdministered = true,
    oui = '',
    getRandomBytes = defaultGetRandomBytes,
  } = options

  if (!Number.isInteger(count) || count < MIN_BATCH_COUNT || count > MAX_BATCH_COUNT) {
    throw new MacAddressError(
      'INVALID_COUNT',
      `Batch count must be an integer between ${MIN_BATCH_COUNT} and ${MAX_BATCH_COUNT}.`,
      String(count)
    )
  }

  // Validate OUI up front so errors are thrown deterministically even before random generation
  const trimmedOui = oui.trim()
  const parsedOui = trimmedOui ? parseOuiPrefix(trimmedOui) : null

  const seen = new Set<string>()
  const results: string[] = []
  const maxAttempts = count * 10 + 100
  let attempts = 0

  while (results.length < count) {
    attempts++
    if (attempts > maxAttempts) {
      throw new MacAddressError(
        'GENERATION_EXHAUSTED',
        'Unable to generate the requested number of unique MAC addresses.'
      )
    }

    const bytes = new Uint8Array(6)
    if (parsedOui) {
      bytes[0] = parsedOui[0]
      bytes[1] = parsedOui[1]
      bytes[2] = parsedOui[2]
      const nic = getRandomBytes(3)
      bytes[3] = nic[0]
      bytes[4] = nic[1]
      bytes[5] = nic[2]
    } else {
      const rand = getRandomBytes(6)
      bytes.set(rand.subarray(0, 6))
      bytes[0] = applyMacFirstOctetFlags(bytes[0], addressType, locallyAdministered)
    }

    const key = formatMacBytes(bytes, 'none', 'lower')
    if (seen.has(key)) continue
    seen.add(key)
    results.push(formatMacBytes(bytes, format, letterCase))
  }

  return results
}

/**
 * Validate and parse an existing MAC address string (tolerates colon, hyphen, Cisco dot, space, or no separator).
 */
export function parseMacAddress(input: string): ParsedMacAddress {
  const trimmed = input.trim()
  if (!trimmed) {
    throw new MacAddressError('EMPTY_INPUT', 'Please enter a MAC address to validate and parse.')
  }

  const matchers: Array<{ format: DetectedMacFormat; regex: RegExp }> = [
    {
      format: 'colon',
      regex: /^([0-9a-fA-F]{2}):([0-9a-fA-F]{2}):([0-9a-fA-F]{2}):([0-9a-fA-F]{2}):([0-9a-fA-F]{2}):([0-9a-fA-F]{2})$/,
    },
    {
      format: 'hyphen',
      regex: /^([0-9a-fA-F]{2})-([0-9a-fA-F]{2})-([0-9a-fA-F]{2})-([0-9a-fA-F]{2})-([0-9a-fA-F]{2})-([0-9a-fA-F]{2})$/,
    },
    {
      format: 'dot',
      regex: /^([0-9a-fA-F]{2})([0-9a-fA-F]{2})\.([0-9a-fA-F]{2})([0-9a-fA-F]{2})\.([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/,
    },
    {
      format: 'space',
      regex: /^([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})\s([0-9a-fA-F]{2})$/,
    },
    {
      format: 'none',
      regex: /^([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/,
    },
  ]

  let detectedFormat: DetectedMacFormat | null = null
  let bytes: [number, number, number, number, number, number] | null = null

  for (const { format, regex } of matchers) {
    const m = trimmed.match(regex)
    if (m) {
      detectedFormat = format
      bytes = [
        parseInt(m[1], 16),
        parseInt(m[2], 16),
        parseInt(m[3], 16),
        parseInt(m[4], 16),
        parseInt(m[5], 16),
        parseInt(m[6], 16),
      ]
      break
    }
  }

  if (!bytes || !detectedFormat) {
    throw new MacAddressError(
      'INVALID_MAC_FORMAT',
      'Invalid MAC address format. Expected 6 hex bytes such as 00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E, 001a.2b3c.4d5e, or 001A2B3C4D5E.',
      trimmed
    )
  }

  const isMulticast = (bytes[0] & 0x01) === 1
  const isLocallyAdministered = (bytes[0] & 0x02) === 0x02
  const isBroadcast = bytes.every(b => b === 0xff)
  const isZero = bytes.every(b => b === 0x00)

  const hexUpper = bytes.map(b => byteToHex(b).toUpperCase())
  const oui = `${hexUpper[0]}:${hexUpper[1]}:${hexUpper[2]}`
  const ouiHex = `${hexUpper[0]}${hexUpper[1]}${hexUpper[2]}`
  const nic = `${hexUpper[3]}:${hexUpper[4]}:${hexUpper[5]}`
  const nicHex = `${hexUpper[3]}${hexUpper[4]}${hexUpper[5]}`
  const firstOctetBinary = bytes[0].toString(2).padStart(8, '0')

  return {
    raw: trimmed,
    bytes,
    detectedFormat,
    isUnicast: !isMulticast,
    isMulticast,
    isLocallyAdministered,
    isUniversallyAdministered: !isLocallyAdministered,
    isBroadcast,
    isZero,
    oui,
    ouiHex,
    nic,
    nicHex,
    firstOctetBinary,
    formatted: {
      colonUpper: formatMacBytes(bytes, 'colon', 'upper'),
      colonLower: formatMacBytes(bytes, 'colon', 'lower'),
      hyphenUpper: formatMacBytes(bytes, 'hyphen', 'upper'),
      hyphenLower: formatMacBytes(bytes, 'hyphen', 'lower'),
      dotUpper: formatMacBytes(bytes, 'dot', 'upper'),
      dotLower: formatMacBytes(bytes, 'dot', 'lower'),
      noneUpper: formatMacBytes(bytes, 'none', 'upper'),
      noneLower: formatMacBytes(bytes, 'none', 'lower'),
    },
  }
}

export function formatMacListForExport(addresses: readonly string[]): string {
  return addresses.join('\n')
}
