/**
 * Pure frontend IPv6 address validator, expander, RFC 5952 compressor,
 * IPv4-embedded parser, address type classifier, and optional CIDR prefix analyzer.
 * Zero external dependencies.
 */

export type Ipv6ErrorCode =
  | 'empty'
  | 'multiple_slashes'
  | 'invalid_prefix'
  | 'empty_address'
  | 'zone_id_not_supported'
  | 'triple_colon'
  | 'multiple_double_colon'
  | 'leading_or_trailing_colon'
  | 'ipv4_not_at_end'
  | 'invalid_ipv4_embedded'
  | 'group_too_long'
  | 'invalid_hex_group'
  | 'too_few_groups'
  | 'too_many_groups'

export interface Ipv6ValidationError {
  code: Ipv6ErrorCode
  /** 0-based character offset in the trimmed input where the issue starts (if applicable) */
  position?: number
  /** Offending token or detail string */
  token?: string
  /** Actual group count when too_few_groups / too_many_groups */
  actualGroups?: number
}

export type Ipv6AddressTypeId =
  | 'unspecified'
  | 'loopback'
  | 'ipv4_mapped'
  | 'ipv4_translated'
  | 'nat64_well_known'
  | 'nat64_local'
  | 'discard_only'
  | 'ipv4_compatible_deprecated'
  | 'teredo'
  | 'benchmarking'
  | 'documentation'
  | '6to4'
  | 'link_local'
  | 'unique_local'
  | 'multicast'
  | 'global_unicast'
  | 'reserved'

export interface Ipv6AddressTypeInfo {
  id: Ipv6AddressTypeId
  cidrRange: string
  rfc: string
  /** For multicast addresses (ff00::/8), the 4-bit scope nibble (0x0 - 0xf) */
  multicastScope?: number
  /** For ULA (fc00::/7), whether L bit is set (fd00::/8 locally assigned) */
  ulaLocallyAssigned?: boolean
}

export interface Ipv6CidrInfo {
  prefixLength: number
  hostBits: number
  networkHextets: number[]
  networkCompressed: string
  networkExpanded: string
  lastHextets: number[]
  lastCompressed: string
  lastExpanded: string
  /** Exact address count as BigInt: 2^(128 - prefixLength) */
  addressCount: bigint
  /** Human-readable count string (exact when <= 2^53, else "2^N") */
  addressCountDisplay: string
  /** Common prefix category key for UI explanation */
  prefixRole:
    | 'default_route'
    | 'isp_allocation'
    | 'site_allocation'
    | 'small_site'
    | 'standard_subnet'
    | 'point_to_point'
    | 'single_host'
    | 'custom'
}

export interface Ipv6HextetInfo {
  index: number
  value: number
  hexPadded: string
  hexCompact: string
  binary: string
}

export interface Ipv6ParsedResult {
  ok: true
  input: string
  /** 8 numeric 16-bit groups (0..65535) */
  hextets: number[]
  /** 8 groups of 4 lowercase hex digits, e.g. 2001:0db8:0000:0000:0000:0000:0000:0001 */
  expanded: string
  /** 8 groups of 4 uppercase hex digits */
  expandedUpper: string
  /** 8 groups without leading zeros, e.g. 2001:db8:0:0:0:0:0:1 */
  noLeadingZeros: string
  /** RFC 5952 canonical compressed form (pure hex, lowercase, longest zero run >= 2, leftmost tie-break) */
  compressed: string
  /** RFC 5952 mixed IPv4 form when IPv4-embedded or in ::ffff:0:0/96 / 64:ff9b::/96 / ::ffff:0:0:0/96 / deprecated ::/96 */
  compressedMixed: string | null
  /** Whether the original user input used IPv4-embedded dotted-quad syntax */
  inputWasIpv4Embedded: boolean
  /** Extracted IPv4 dotted-quad string when applicable (either from IPv4-embedded input or IPv4-carrying prefix) */
  embeddedIpv4: string | null
  /** URL bracketed form, e.g. [2001:db8::1] */
  bracketed: string
  /** Full 128-bit integer value */
  bigIntValue: bigint
  /** Full 128-bit decimal string */
  decimal: string
  /** 32-char lowercase hex without colons, prefixed with 0x */
  hex128: string
  /** 128-bit binary string separated into 8 groups of 16 bits */
  binary128: string
  /** Reverse DNS PTR domain (ip6.arpa) */
  reverseDns: string
  /** Address type classification */
  addressType: Ipv6AddressTypeInfo
  /** Detailed per-hextet breakdown */
  hextetDetails: Ipv6HextetInfo[]
  /** Optional CIDR prefix analysis when "/prefix" was supplied */
  cidr: Ipv6CidrInfo | null
  /** Full canonical string including /prefix if supplied */
  compressedWithCidr: string
  /** Full expanded string including /prefix if supplied */
  expandedWithCidr: string
}

export interface Ipv6ParseFailure {
  ok: false
  input: string
  error: Ipv6ValidationError
}

export type Ipv6ParseOutcome = Ipv6ParsedResult | Ipv6ParseFailure

/**
 * Validate a strict IPv4 dotted-quad string (4 octets, 0-255, no leading zeros).
 * Returns two 16-bit hextets [high16, low16] or null if invalid.
 */
function parseStrictIpv4Tail(segment: string): { hextets: [number, number]; ipv4: string } | null {
  const parts = segment.split('.')
  if (parts.length !== 4) return null

  const octets: number[] = []
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    if (part.length > 1 && part.startsWith('0')) return null
    const num = Number(part)
    if (!Number.isInteger(num) || num < 0 || num > 255) return null
    octets.push(num)
  }

  const high = (octets[0] << 8) | octets[1]
  const low = (octets[2] << 8) | octets[3]
  return {
    hextets: [high, low],
    ipv4: octets.join('.'),
  }
}

/**
 * Convert two 16-bit hextets to dotted-quad IPv4 string.
 */
export function hextetsToIpv4(high: number, low: number): string {
  const o0 = (high >> 8) & 0xff
  const o1 = high & 0xff
  const o2 = (low >> 8) & 0xff
  const o3 = low & 0xff
  return `${o0}.${o1}.${o2}.${o3}`
}

/**
 * Format 8 numeric hextets into full expanded form (8 groups × 4 hex digits).
 */
export function formatExpanded(hextets: readonly number[], uppercase = false): string {
  const result = hextets.map((h) => h.toString(16).padStart(4, '0')).join(':')
  return uppercase ? result.toUpperCase() : result
}

/**
 * Format 8 numeric hextets into 8 groups with leading zeros removed (no :: compression).
 */
export function formatNoLeadingZeros(hextets: readonly number[]): string {
  return hextets.map((h) => h.toString(16)).join(':')
}

/**
 * Compress 8 numeric hextets strictly according to RFC 5952:
 * - Lowercase hex, suppress leading zeros per hextet
 * - Shorten the longest consecutive run of 0-hextets to "::"
 * - Only shorten runs of length >= 2 (RFC 5952 §4.2.2: single 0 is NOT compressed)
 * - If multiple runs tie for longest, shorten the leftmost one (RFC 5952 §4.2.3)
 */
export function formatCompressedRfc5952(hextets: readonly number[]): string {
  let bestStart = -1
  let bestLen = 0
  let curStart = -1
  let curLen = 0

  for (let i = 0; i < 8; i++) {
    if (hextets[i] === 0) {
      if (curStart === -1) {
        curStart = i
        curLen = 1
      } else {
        curLen++
      }
      if (curLen > bestLen) {
        bestStart = curStart
        bestLen = curLen
      }
    } else {
      curStart = -1
      curLen = 0
    }
  }

  // RFC 5952 Section 4.2.2: single 16-bit 0 field MUST NOT be shortened to "::"
  if (bestLen < 2) {
    return hextets.map((h) => h.toString(16)).join(':')
  }

  const left = hextets.slice(0, bestStart).map((h) => h.toString(16)).join(':')
  const right = hextets.slice(bestStart + bestLen).map((h) => h.toString(16)).join(':')
  return `${left}::${right}`
}

/**
 * Compress 6 leading hextets + IPv4 tail using RFC 5952 rules on the first 6 hextets.
 */
function formatCompressedMixedIpv4(hextets: readonly number[]): string {
  const ipv4 = hextetsToIpv4(hextets[6], hextets[7])
  let bestStart = -1
  let bestLen = 0
  let curStart = -1
  let curLen = 0

  for (let i = 0; i < 6; i++) {
    if (hextets[i] === 0) {
      if (curStart === -1) {
        curStart = i
        curLen = 1
      } else {
        curLen++
      }
      if (curLen > bestLen) {
        bestStart = curStart
        bestLen = curLen
      }
    } else {
      curStart = -1
      curLen = 0
    }
  }

  if (bestLen < 2) {
    const prefix = hextets.slice(0, 6).map((h) => h.toString(16)).join(':')
    return `${prefix}:${ipv4}`
  }

  const left = hextets.slice(0, bestStart).map((h) => h.toString(16)).join(':')
  const rightParts = hextets.slice(bestStart + bestLen, 6).map((h) => h.toString(16))
  rightParts.push(ipv4)
  return `${left}::${rightParts.join(':')}`
}

/**
 * Convert 8 numeric hextets to 128-bit BigInt.
 */
export function hextetsToBigInt(hextets: readonly number[]): bigint {
  let acc = 0n
  for (let i = 0; i < 8; i++) {
    acc = (acc << 16n) | BigInt(hextets[i])
  }
  return acc
}

/**
 * Convert 128-bit BigInt to 8 numeric hextets.
 */
export function bigIntToHextets(value: bigint): number[] {
  const hextets = new Array<number>(8)
  let cur = value
  for (let i = 7; i >= 0; i--) {
    hextets[i] = Number(cur & 0xffffn)
    cur >>= 16n
  }
  return hextets
}

/**
 * Classify an IPv6 address (8 numeric hextets) into its IANA/RFC address type.
 */
export function classifyIpv6Address(hextets: readonly number[]): Ipv6AddressTypeInfo {
  const [h0, h1, h2, h3, h4, h5, h6, h7] = hextets

  // ::/128 Unspecified
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0 && h6 === 0 && h7 === 0) {
    return { id: 'unspecified', cidrRange: '::/128', rfc: 'RFC 4291' }
  }

  // ::1/128 Loopback
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0 && h6 === 0 && h7 === 1) {
    return { id: 'loopback', cidrRange: '::1/128', rfc: 'RFC 4291' }
  }

  // ::ffff:0:0/96 IPv4-Mapped
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0xffff) {
    return { id: 'ipv4_mapped', cidrRange: '::ffff:0:0/96', rfc: 'RFC 4291' }
  }

  // ::ffff:0:0:0/96 IPv4-Translated (SIIT)
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0xffff && h5 === 0) {
    return { id: 'ipv4_translated', cidrRange: '::ffff:0:0:0/96', rfc: 'RFC 2765' }
  }

  // 64:ff9b::/96 Well-Known NAT64 Prefix
  if (h0 === 0x0064 && h1 === 0xff9b && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0) {
    return { id: 'nat64_well_known', cidrRange: '64:ff9b::/96', rfc: 'RFC 6052' }
  }

  // 64:ff9b:1::/48 Local-Use NAT64 Prefix
  if (h0 === 0x0064 && h1 === 0xff9b && h2 === 0x0001) {
    return { id: 'nat64_local', cidrRange: '64:ff9b:1::/48', rfc: 'RFC 8215' }
  }

  // 100::/64 Discard-Only Address Block
  if (h0 === 0x0100 && h1 === 0 && h2 === 0 && h3 === 0) {
    return { id: 'discard_only', cidrRange: '100::/64', rfc: 'RFC 6666' }
  }

  // ::/96 Deprecated IPv4-Compatible (excluding :: and ::1 already handled)
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0) {
    return { id: 'ipv4_compatible_deprecated', cidrRange: '::/96', rfc: 'RFC 4291' }
  }

  // 2001:0000::/32 Teredo
  if (h0 === 0x2001 && h1 === 0x0000) {
    return { id: 'teredo', cidrRange: '2001::/32', rfc: 'RFC 4380' }
  }

  // 2001:2::/48 Benchmarking
  if (h0 === 0x2001 && h1 === 0x0002 && h2 === 0x0000) {
    return { id: 'benchmarking', cidrRange: '2001:2::/48', rfc: 'RFC 5180' }
  }

  // 2001:db8::/32 Documentation
  if (h0 === 0x2001 && h1 === 0x0db8) {
    return { id: 'documentation', cidrRange: '2001:db8::/32', rfc: 'RFC 3849' }
  }

  // 3fff::/20 Documentation (RFC 9637)
  if (h0 === 0x3fff && (h1 & 0xf000) === 0x0000) {
    return { id: 'documentation', cidrRange: '3fff::/20', rfc: 'RFC 9637' }
  }

  // 2002::/16 6to4
  if (h0 === 0x2002) {
    return { id: '6to4', cidrRange: '2002::/16', rfc: 'RFC 3056' }
  }

  // fe80::/10 Link-Local Unicast
  if ((h0 & 0xffc0) === 0xfe80) {
    return { id: 'link_local', cidrRange: 'fe80::/10', rfc: 'RFC 4291' }
  }

  // fc00::/7 Unique Local Address (ULA)
  if ((h0 & 0xfe00) === 0xfc00) {
    const locallyAssigned = (h0 & 0xff00) === 0xfd00
    return {
      id: 'unique_local',
      cidrRange: locallyAssigned ? 'fd00::/8 (fc00::/7)' : 'fc00::/7',
      rfc: 'RFC 4193',
      ulaLocallyAssigned: locallyAssigned,
    }
  }

  // ff00::/8 Multicast
  if ((h0 & 0xff00) === 0xff00) {
    return {
      id: 'multicast',
      cidrRange: 'ff00::/8',
      rfc: 'RFC 4291',
      multicastScope: h0 & 0x000f,
    }
  }

  // 2000::/3 Global Unicast
  if ((h0 & 0xe000) === 0x2000) {
    return { id: 'global_unicast', cidrRange: '2000::/3', rfc: 'RFC 4291' }
  }

  return { id: 'reserved', cidrRange: '::/0', rfc: 'IANA' }
}

/**
 * Compute CIDR prefix metadata for a given 128-bit address and prefix length (0..128).
 */
function buildCidrInfo(bigIntValue: bigint, prefixLength: number): Ipv6CidrInfo {
  const hostBits = 128 - prefixLength
  const allOnes = (1n << 128n) - 1n
  const hostMask = hostBits === 128 ? allOnes : (1n << BigInt(hostBits)) - 1n
  const networkMask = allOnes ^ hostMask

  const networkVal = bigIntValue & networkMask
  const lastVal = networkVal | hostMask
  const networkHextets = bigIntToHextets(networkVal)
  const lastHextets = bigIntToHextets(lastVal)
  const addressCount = 1n << BigInt(hostBits)

  let addressCountDisplay: string
  if (hostBits <= 40) {
    addressCountDisplay = addressCount.toLocaleString('en-US')
  } else {
    addressCountDisplay = `2^${hostBits}`
  }

  let prefixRole: Ipv6CidrInfo['prefixRole'] = 'custom'
  if (prefixLength === 0) prefixRole = 'default_route'
  else if (prefixLength === 32) prefixRole = 'isp_allocation'
  else if (prefixLength === 48) prefixRole = 'site_allocation'
  else if (prefixLength === 56) prefixRole = 'small_site'
  else if (prefixLength === 64) prefixRole = 'standard_subnet'
  else if (prefixLength === 127) prefixRole = 'point_to_point'
  else if (prefixLength === 128) prefixRole = 'single_host'

  return {
    prefixLength,
    hostBits,
    networkHextets,
    networkCompressed: formatCompressedRfc5952(networkHextets),
    networkExpanded: formatExpanded(networkHextets, false),
    lastHextets,
    lastCompressed: formatCompressedRfc5952(lastHextets),
    lastExpanded: formatExpanded(lastHextets, false),
    addressCount,
    addressCountDisplay,
    prefixRole,
  }
}

/**
 * Parse and strictly validate an IPv6 address (with optional /prefix CIDR notation).
 */
export function parseIpv6Address(rawInput: string): Ipv6ParseOutcome {
  const input = rawInput.trim()
  if (!input) {
    return { ok: false, input, error: { code: 'empty', position: 0 } }
  }

  // Check optional CIDR slash
  let addrPart = input
  let prefixLength: number | null = null
  const firstSlash = input.indexOf('/')
  if (firstSlash !== -1) {
    const secondSlash = input.indexOf('/', firstSlash + 1)
    if (secondSlash !== -1) {
      return {
        ok: false,
        input,
        error: { code: 'multiple_slashes', position: secondSlash, token: '/' },
      }
    }
    addrPart = input.slice(0, firstSlash)
    const prefixStr = input.slice(firstSlash + 1)
    if (!/^\d{1,3}$/.test(prefixStr) || (prefixStr.length > 1 && prefixStr.startsWith('0'))) {
      return {
        ok: false,
        input,
        error: { code: 'invalid_prefix', position: firstSlash + 1, token: prefixStr || '(empty)' },
      }
    }
    const parsedPrefix = Number(prefixStr)
    if (!Number.isInteger(parsedPrefix) || parsedPrefix < 0 || parsedPrefix > 128) {
      return {
        ok: false,
        input,
        error: { code: 'invalid_prefix', position: firstSlash + 1, token: prefixStr },
      }
    }
    prefixLength = parsedPrefix
  }

  if (!addrPart) {
    return { ok: false, input, error: { code: 'empty_address', position: 0 } }
  }

  // Reject zone IDs (e.g. fe80::1%eth0) explicitly with location
  const zoneIdx = addrPart.indexOf('%')
  if (zoneIdx !== -1) {
    return {
      ok: false,
      input,
      error: {
        code: 'zone_id_not_supported',
        position: zoneIdx,
        token: addrPart.slice(zoneIdx),
      },
    }
  }

  // Reject triple or more colons ":::"
  const tripleColonIdx = addrPart.indexOf(':::')
  if (tripleColonIdx !== -1) {
    return {
      ok: false,
      input,
      error: { code: 'triple_colon', position: tripleColonIdx, token: ':::' },
    }
  }

  // Reject leading single colon or trailing single colon
  if (addrPart.startsWith(':') && !addrPart.startsWith('::')) {
    return {
      ok: false,
      input,
      error: { code: 'leading_or_trailing_colon', position: 0, token: ':' },
    }
  }
  if (addrPart.endsWith(':') && !addrPart.endsWith('::')) {
    return {
      ok: false,
      input,
      error: { code: 'leading_or_trailing_colon', position: addrPart.length - 1, token: ':' },
    }
  }

  // Check "::" occurrences
  const firstDoubleColon = addrPart.indexOf('::')
  const hasDoubleColon = firstDoubleColon !== -1
  if (hasDoubleColon) {
    const secondDoubleColon = addrPart.indexOf('::', firstDoubleColon + 2)
    if (secondDoubleColon !== -1) {
      return {
        ok: false,
        input,
        error: { code: 'multiple_double_colon', position: secondDoubleColon, token: '::' },
      }
    }
  }

  // Split into left and right raw groups around "::" (if present)
  const leftStr = hasDoubleColon ? addrPart.slice(0, firstDoubleColon) : addrPart
  const rightStr = hasDoubleColon ? addrPart.slice(firstDoubleColon + 2) : ''

  const leftTokens = leftStr ? leftStr.split(':') : []
  const rightTokens = rightStr ? rightStr.split(':') : []

  // Track starting offset of each token in addrPart for accurate error positioning
  const leftOffsets: number[] = []
  {
    let cursor = 0
    for (const tok of leftTokens) {
      leftOffsets.push(cursor)
      cursor += tok.length + 1
    }
  }
  const rightOffsets: number[] = []
  {
    let cursor = hasDoubleColon ? firstDoubleColon + 2 : 0
    for (const tok of rightTokens) {
      rightOffsets.push(cursor)
      cursor += tok.length + 1
    }
  }

  // Validate a single hex group token
  const validateHexToken = (token: string, offset: number): number | Ipv6ValidationError => {
    if (token.includes('.')) {
      return { code: 'ipv4_not_at_end', position: offset, token }
    }
    if (/^[0-9a-fA-F]+$/.test(token)) {
      if (token.length > 4) {
        return { code: 'group_too_long', position: offset, token }
      }
      return parseInt(token, 16)
    }
    return { code: 'invalid_hex_group', position: offset, token }
  }

  // Determine whether the very last token is an IPv4-embedded dotted-quad
  let inputWasIpv4Embedded = false
  let parsedIpv4Tail: { hextets: [number, number]; ipv4: string } | null = null

  const leftNums: number[] = []
  const rightNums: number[] = []

  // If there is no "::", the last token is in leftTokens; if there is "::" and rightTokens is non-empty, last token is in rightTokens.
  const lastInRight = hasDoubleColon && rightTokens.length > 0
  const lastInLeft = !hasDoubleColon && leftTokens.length > 0

  for (let i = 0; i < leftTokens.length; i++) {
    const tok = leftTokens[i]
    const off = leftOffsets[i]
    const isLastOverall = lastInLeft && i === leftTokens.length - 1
    if (isLastOverall && tok.includes('.')) {
      const parsed = parseStrictIpv4Tail(tok)
      if (!parsed) {
        return { ok: false, input, error: { code: 'invalid_ipv4_embedded', position: off, token: tok } }
      }
      inputWasIpv4Embedded = true
      parsedIpv4Tail = parsed
      leftNums.push(parsed.hextets[0], parsed.hextets[1])
    } else {
      const res = validateHexToken(tok, off)
      if (typeof res !== 'number') {
        return { ok: false, input, error: res }
      }
      leftNums.push(res)
    }
  }

  for (let i = 0; i < rightTokens.length; i++) {
    const tok = rightTokens[i]
    const off = rightOffsets[i]
    const isLastOverall = lastInRight && i === rightTokens.length - 1
    if (isLastOverall && tok.includes('.')) {
      const parsed = parseStrictIpv4Tail(tok)
      if (!parsed) {
        return { ok: false, input, error: { code: 'invalid_ipv4_embedded', position: off, token: tok } }
      }
      inputWasIpv4Embedded = true
      parsedIpv4Tail = parsed
      rightNums.push(parsed.hextets[0], parsed.hextets[1])
    } else {
      const res = validateHexToken(tok, off)
      if (typeof res !== 'number') {
        return { ok: false, input, error: res }
      }
      rightNums.push(res)
    }
  }

  const totalExplicit = leftNums.length + rightNums.length

  let hextets: number[]
  if (hasDoubleColon) {
    // "::" must represent at least one 16-bit zero group
    if (totalExplicit >= 8) {
      return {
        ok: false,
        input,
        error: {
          code: 'too_many_groups',
          position: firstDoubleColon,
          actualGroups: totalExplicit,
        },
      }
    }
    const missing = 8 - totalExplicit
    hextets = [...leftNums, ...new Array<number>(missing).fill(0), ...rightNums]
  } else {
    if (totalExplicit < 8) {
      return {
        ok: false,
        input,
        error: {
          code: 'too_few_groups',
          position: addrPart.length,
          actualGroups: totalExplicit,
        },
      }
    }
    if (totalExplicit > 8) {
      return {
        ok: false,
        input,
        error: {
          code: 'too_many_groups',
          position: leftOffsets[8] ?? addrPart.length,
          actualGroups: totalExplicit,
        },
      }
    }
    hextets = leftNums
  }

  const expanded = formatExpanded(hextets, false)
  const expandedUpper = expanded.toUpperCase()
  const noLeadingZeros = formatNoLeadingZeros(hextets)
  const compressed = formatCompressedRfc5952(hextets)
  const addressType = classifyIpv6Address(hextets)

  const isIpv4CarryingPrefix =
    addressType.id === 'ipv4_mapped' ||
    addressType.id === 'ipv4_translated' ||
    addressType.id === 'nat64_well_known' ||
    addressType.id === 'ipv4_compatible_deprecated'

  const embeddedIpv4 =
    parsedIpv4Tail?.ipv4 ?? (isIpv4CarryingPrefix ? hextetsToIpv4(hextets[6], hextets[7]) : null)

  const compressedMixed =
    inputWasIpv4Embedded || isIpv4CarryingPrefix ? formatCompressedMixedIpv4(hextets) : null

  const bigIntValue = hextetsToBigInt(hextets)
  const decimal = bigIntValue.toString(10)
  const hexRaw = expanded.replace(/:/g, '')
  const hex128 = `0x${hexRaw}`
  const binary128 = hextets.map((h) => h.toString(2).padStart(16, '0')).join(':')
  const reverseDns = `${hexRaw.split('').reverse().join('.')}.ip6.arpa`
  const bracketed = `[${compressed}]`

  const hextetDetails: Ipv6HextetInfo[] = hextets.map((value, index) => ({
    index,
    value,
    hexPadded: value.toString(16).padStart(4, '0'),
    hexCompact: value.toString(16),
    binary: value.toString(2).padStart(16, '0'),
  }))

  const cidr = prefixLength !== null ? buildCidrInfo(bigIntValue, prefixLength) : null
  const compressedWithCidr = prefixLength !== null ? `${compressed}/${prefixLength}` : compressed
  const expandedWithCidr = prefixLength !== null ? `${expanded}/${prefixLength}` : expanded

  return {
    ok: true,
    input,
    hextets,
    expanded,
    expandedUpper,
    noLeadingZeros,
    compressed,
    compressedMixed,
    inputWasIpv4Embedded,
    embeddedIpv4,
    bracketed,
    bigIntValue,
    decimal,
    hex128,
    binary128,
    reverseDns,
    addressType,
    hextetDetails,
    cidr,
    compressedWithCidr,
    expandedWithCidr,
  }
}

export function expandIpv6(input: string): string | null {
  const res = parseIpv6Address(input)
  return res.ok ? res.expandedWithCidr : null
}

export function compressIpv6(input: string): string | null {
  const res = parseIpv6Address(input)
  return res.ok ? res.compressedWithCidr : null
}
