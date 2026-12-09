export type BaseType = 'bin' | 'oct' | 'dec' | 'hex'
export type BitWidth = 8 | 16 | 32 | 64
export type BitwiseWidth = 'bigint' | BitWidth

export interface BaseParseResult {
  status: 'ok' | 'empty' | 'partial' | 'error'
  value?: bigint
  errorCode?:
    | 'invalid_bin_char'
    | 'invalid_oct_char'
    | 'invalid_dec_char'
    | 'invalid_hex_char'
    | 'invalid_format'
  badChar?: string
}

export interface TwosComplementRow {
  bits: BitWidth
  binary: string
  groupedBinary: string
  hex: string
  signedValue: bigint
  unsignedValue: bigint
  fitsSigned: boolean
  fitsUnsigned: boolean
  overflow: boolean
}

export interface AsciiByteInfo {
  byte: number
  hex: string
  isPrintable: boolean
  char: string
  controlName: string | null
}

export interface AsciiMappingResult {
  isSingleAscii: boolean
  singleByte: AsciiByteInfo | null
  bytes: AsciiByteInfo[]
  truncatedBytes: boolean
  printableSummary: string
}

export interface BitwiseOpsResult {
  a: bigint
  b: bigint
  and: bigint
  or: bigint
  xor: bigint
  notA: bigint
  shl: bigint
  shr: bigint
  bitLength: number
  popCount: number | null
}

export interface BaseExample {
  id: string
  label: string
  base: BaseType
  input: string
  value: bigint
}

export const BASE_EXAMPLES: BaseExample[] = [
  { id: '255', label: '255', base: 'dec', input: '255', value: 255n },
  { id: '1024', label: '1024', base: 'dec', input: '1024', value: 1024n },
  { id: 'deadbeef', label: '0xDEADBEEF', base: 'hex', input: '0xDEADBEEF', value: 0xdeadbeefn },
]

const CONTROL_CHAR_NAMES: Record<number, string> = {
  0: 'NUL',
  1: 'SOH',
  2: 'STX',
  3: 'ETX',
  4: 'EOT',
  5: 'ENQ',
  6: 'ACK',
  7: 'BEL',
  8: 'BS',
  9: 'TAB',
  10: 'LF',
  11: 'VT',
  12: 'FF',
  13: 'CR',
  14: 'SO',
  15: 'SI',
  16: 'DLE',
  17: 'DC1',
  18: 'DC2',
  19: 'DC3',
  20: 'DC4',
  21: 'NAK',
  22: 'SYN',
  23: 'ETB',
  24: 'CAN',
  25: 'EM',
  26: 'SUB',
  27: 'ESC',
  28: 'FS',
  29: 'GS',
  30: 'RS',
  31: 'US',
  127: 'DEL',
}

/**
 * Group a binary string from the right in chunks of 4 characters.
 * Assumes input is already padded or raw digits without sign.
 */
export function groupNibbles(bitDigits: string): string {
  if (!bitDigits) return ''
  const rem = bitDigits.length % 4
  const padded = rem === 0 ? bitDigits : bitDigits.padStart(bitDigits.length + (4 - rem), '0')
  const groups: string[] = []
  for (let i = 0; i < padded.length; i += 4) {
    groups.push(padded.slice(i, i + 4))
  }
  return groups.join(' ')
}

/**
 * Format a BigInt as a 4-bit grouped binary string (preserving '-' sign if negative).
 */
export function formatGroupedBinary(value: bigint): string {
  const sign = value < 0n ? '-' : ''
  const abs = value < 0n ? -value : value
  const raw = abs.toString(2)
  return sign + groupNibbles(raw)
}

/**
 * Parse a user input string in the given base (2, 8, 10, 16) using BigInt.
 * Supports leading +/- sign, optional 0b/0o/0x prefix for bin/oct/hex,
 * spaces/underscores as digit separators in bin/oct/hex, and arbitrary precision.
 */
export function parseBaseInput(base: BaseType, raw: string): BaseParseResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { status: 'empty' }
  }

  let isNegative = false
  let rest = trimmed
  if (rest[0] === '-' || rest[0] === '+') {
    isNegative = rest[0] === '-'
    rest = rest.slice(1).trimStart()
    if (!rest) {
      return { status: 'partial' }
    }
  }

  if (base === 'bin') {
    if (/^0b/i.test(rest)) {
      rest = rest.slice(2)
      if (!rest) return { status: 'partial' }
    } else if (/^0$/i.test(rest)) {
      return { status: 'ok', value: 0n }
    }
    const cleaned = rest.replace(/[\s_]+/g, '')
    if (!cleaned) return { status: 'partial' }
    const badMatch = cleaned.match(/[^01]/)
    if (badMatch) {
      return { status: 'error', errorCode: 'invalid_bin_char', badChar: badMatch[0] }
    }
    const parsed = BigInt('0b' + cleaned)
    return { status: 'ok', value: isNegative && parsed !== 0n ? -parsed : parsed }
  }

  if (base === 'oct') {
    if (/^0o/i.test(rest)) {
      rest = rest.slice(2)
      if (!rest) return { status: 'partial' }
    }
    const cleaned = rest.replace(/[\s_]+/g, '')
    if (!cleaned) return { status: 'partial' }
    const badMatch = cleaned.match(/[^0-7]/)
    if (badMatch) {
      return { status: 'error', errorCode: 'invalid_oct_char', badChar: badMatch[0] }
    }
    const parsed = BigInt('0o' + cleaned)
    return { status: 'ok', value: isNegative && parsed !== 0n ? -parsed : parsed }
  }

  if (base === 'hex') {
    if (/^0x/i.test(rest)) {
      rest = rest.slice(2)
      if (!rest) return { status: 'partial' }
    }
    const cleaned = rest.replace(/[\s_]+/g, '')
    if (!cleaned) return { status: 'partial' }
    const badMatch = cleaned.match(/[^0-9a-fA-F]/)
    if (badMatch) {
      return { status: 'error', errorCode: 'invalid_hex_char', badChar: badMatch[0] }
    }
    const parsed = BigInt('0x' + cleaned)
    return { status: 'ok', value: isNegative && parsed !== 0n ? -parsed : parsed }
  }

  // Decimal: strict digits (allow underscores only? Keep strict digits to catch stray punctuation)
  const badMatch = rest.match(/[^0-9]/)
  if (badMatch) {
    return { status: 'error', errorCode: 'invalid_dec_char', badChar: badMatch[0] }
  }
  const parsed = BigInt(rest)
  return { status: 'ok', value: isNegative && parsed !== 0n ? -parsed : parsed }
}

/**
 * Format a BigInt into the target base string.
 */
export function formatBaseValue(value: bigint, base: BaseType, hexUppercase = true): string {
  const sign = value < 0n ? '-' : ''
  const abs = value < 0n ? -value : value
  switch (base) {
    case 'bin':
      return sign + abs.toString(2)
    case 'oct':
      return sign + abs.toString(8)
    case 'dec':
      return value.toString(10)
    case 'hex': {
      const hex = abs.toString(16)
      return sign + (hexUppercase ? hex.toUpperCase() : hex.toLowerCase())
    }
  }
}

/**
 * Format all four bases from a single BigInt value.
 */
export function formatAllBases(
  value: bigint,
  hexUppercase = true
): Record<BaseType, string> {
  return {
    bin: formatBaseValue(value, 'bin', hexUppercase),
    oct: formatBaseValue(value, 'oct', hexUppercase),
    dec: formatBaseValue(value, 'dec', hexUppercase),
    hex: formatBaseValue(value, 'hex', hexUppercase),
  }
}

/**
 * Compute 8 / 16 / 32 / 64-bit two's complement representations.
 */
export function getTwosComplementRows(value: bigint): TwosComplementRow[] {
  const widths: BitWidth[] = [8, 16, 32, 64]
  return widths.map(bits => {
    const signedMin = -(1n << BigInt(bits - 1))
    const signedMax = (1n << BigInt(bits - 1)) - 1n
    const unsignedMax = (1n << BigInt(bits)) - 1n

    const fitsSigned = value >= signedMin && value <= signedMax
    const fitsUnsigned = value >= 0n && value <= unsignedMax
    const unsignedValue = BigInt.asUintN(bits, value)
    const signedValue = BigInt.asIntN(bits, value)
    const binary = unsignedValue.toString(2).padStart(bits, '0')
    const groupedBinary = groupNibbles(binary)
    const hex = '0x' + unsignedValue.toString(16).toUpperCase().padStart(bits / 4, '0')

    return {
      bits,
      binary,
      groupedBinary,
      hex,
      signedValue,
      unsignedValue,
      fitsSigned,
      fitsUnsigned,
      overflow: !fitsSigned && !fitsUnsigned,
    }
  })
}

function inspectByte(byteVal: number): AsciiByteInfo {
  const hex = '0x' + byteVal.toString(16).toUpperCase().padStart(2, '0')
  const isPrintable = byteVal >= 32 && byteVal <= 126
  const char = isPrintable ? String.fromCharCode(byteVal) : '·'
  const controlName = CONTROL_CHAR_NAMES[byteVal] ?? null
  return {
    byte: byteVal,
    hex,
    isPrintable,
    char,
    controlName,
  }
}

/**
 * Map a BigInt value to ASCII (both direct 0..127 check and big-endian byte sequence).
 */
export function getAsciiMapping(value: bigint): AsciiMappingResult {
  const isSingleAscii = value >= 0n && value <= 127n
  const singleByte = isSingleAscii ? inspectByte(Number(value)) : null

  const abs = value < 0n ? -value : value
  let hex = abs.toString(16)
  if (hex.length % 2 !== 0) hex = '0' + hex

  const totalBytes = hex.length / 2
  const maxBytes = 32
  const truncatedBytes = totalBytes > maxBytes
  const sliceHex = truncatedBytes ? hex.slice(0, maxBytes * 2) : hex

  const bytes: AsciiByteInfo[] = []
  for (let i = 0; i < sliceHex.length; i += 2) {
    const b = parseInt(sliceHex.slice(i, i + 2), 16)
    bytes.push(inspectByte(b))
  }

  const printableSummary = bytes
    .map(b => (b.isPrintable ? b.char : '.'))
    .join('')

  return {
    isSingleAscii,
    singleByte,
    bytes,
    truncatedBytes,
    printableSummary,
  }
}

/**
 * Compute bitwise operations on two BigInts under either arbitrary-precision BigInt
 * or fixed unsigned bit-width (8/16/32/64) masking.
 */
export function computeBitwiseOps(
  rawA: bigint,
  rawB: bigint,
  shiftAmount: number,
  width: BitwiseWidth
): BitwiseOpsResult {
  const clampedShift = Math.max(0, Math.min(64, Math.trunc(shiftAmount)))
  const shiftBig = BigInt(clampedShift)

  if (width === 'bigint') {
    const absA = rawA < 0n ? -rawA : rawA
    const bitLength = absA === 0n ? 1 : absA.toString(2).length
    let popCount: number | null = null
    if (rawA >= 0n) {
      let count = 0
      const bin = rawA.toString(2)
      for (let i = 0; i < bin.length; i++) {
        if (bin[i] === '1') count++
      }
      popCount = count
    }
    return {
      a: rawA,
      b: rawB,
      and: rawA & rawB,
      or: rawA | rawB,
      xor: rawA ^ rawB,
      notA: ~rawA,
      shl: rawA << shiftBig,
      shr: rawA >> shiftBig,
      bitLength,
      popCount,
    }
  }

  const a = BigInt.asUintN(width, rawA)
  const b = BigInt.asUintN(width, rawB)
  const binA = a.toString(2)
  let popCount = 0
  for (let i = 0; i < binA.length; i++) {
    if (binA[i] === '1') popCount++
  }

  return {
    a,
    b,
    and: BigInt.asUintN(width, a & b),
    or: BigInt.asUintN(width, a | b),
    xor: BigInt.asUintN(width, a ^ b),
    notA: BigInt.asUintN(width, ~a),
    shl: BigInt.asUintN(width, a << shiftBig),
    shr: BigInt.asUintN(width, a >> shiftBig),
    bitLength: a === 0n ? 1 : binA.length,
    popCount,
  }
}
