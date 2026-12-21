export type CidrLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export type CidrErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_IPV4'
  | 'INVALID_PREFIX'
  | 'INVALID_MASK'
  | 'NON_CONTIGUOUS_MASK'
  | 'INVALID_TARGET_PREFIX'

export type IpClass = 'A' | 'B' | 'C' | 'D' | 'E'

export type SpecialRangeKind =
  | 'private-a'
  | 'private-b'
  | 'private-c'
  | 'loopback'
  | 'link-local'
  | 'cgnat'
  | 'multicast'
  | 'this-network'
  | 'limited-broadcast'
  | 'reserved'
  | 'public'

export type BoundaryKind = 'standard' | 'rfc3021' | 'host32' | 'default0'

export interface SpecialRangeInfo {
  kind: SpecialRangeKind
  cidr: string
  rfc: string
}

export interface CidrCalculationResult {
  inputIp: string
  ipInt: number
  prefix: number
  cidr: string
  network: string
  networkInt: number
  broadcast: string
  broadcastInt: number
  firstUsable: string
  lastUsable: string
  usableRange: string
  totalAddresses: number
  usableHosts: number
  mask: string
  maskInt: number
  wildcard: string
  wildcardInt: number
  ipBinary: string
  maskBinary: string
  networkBinary: string
  wildcardBinary: string
  ipClass: IpClass
  specialRange: SpecialRangeInfo
  boundaryKind: BoundaryKind
}

export interface SubnetItem {
  index: number
  cidr: string
  network: string
  broadcast: string
  firstUsable: string
  lastUsable: string
  usableRange: string
  totalAddresses: number
  usableHosts: number
}

export interface SubnetSplitResult {
  parentCidr: string
  parentPrefix: number
  targetPrefix: number
  totalSubnets: number
  displayedCount: number
  truncated: boolean
  limit: number
  addressesPerSubnet: number
  usableHostsPerSubnet: number
  subnets: SubnetItem[]
}

export type CidrResult<T> =
  | { ok: true; data: T; errorCode?: undefined }
  | { ok: false; data?: undefined; errorCode: CidrErrorCode }

export const DEFAULT_SUBNET_DISPLAY_LIMIT = 256

const PURE_DECIMAL_RE = /^(0|[1-9]\d*)$/

export function parseIpv4ToInt(raw: string): CidrResult<number> {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  const parts = trimmed.split('.')
  if (parts.length !== 4) {
    return { ok: false, errorCode: 'INVALID_IPV4' }
  }

  let acc = 0
  for (const part of parts) {
    if (!part || !PURE_DECIMAL_RE.test(part)) {
      return { ok: false, errorCode: 'INVALID_IPV4' }
    }
    const num = Number(part)
    if (!Number.isInteger(num) || num < 0 || num > 255) {
      return { ok: false, errorCode: 'INVALID_IPV4' }
    }
    acc = ((acc << 8) | num) >>> 0
  }

  return { ok: true, data: acc }
}

export function intToIpv4(value: number): string {
  const unsigned = value >>> 0
  return [
    (unsigned >>> 24) & 255,
    (unsigned >>> 16) & 255,
    (unsigned >>> 8) & 255,
    unsigned & 255,
  ].join('.')
}

export function intToDottedBinary(value: number): string {
  const bin = (value >>> 0).toString(2).padStart(32, '0')
  return `${bin.slice(0, 8)}.${bin.slice(8, 16)}.${bin.slice(16, 24)}.${bin.slice(24, 32)}`
}

export function parsePrefix(raw: string | number): CidrResult<number> {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || !Number.isInteger(raw) || raw < 0 || raw > 32) {
      return { ok: false, errorCode: 'INVALID_PREFIX' }
    }
    return { ok: true, data: raw }
  }

  const trimmed = raw.trim()
  if (!trimmed || !PURE_DECIMAL_RE.test(trimmed)) {
    return { ok: false, errorCode: 'INVALID_PREFIX' }
  }

  const num = Number(trimmed)
  if (!Number.isInteger(num) || num < 0 || num > 32) {
    return { ok: false, errorCode: 'INVALID_PREFIX' }
  }

  return { ok: true, data: num }
}

export function prefixToMaskInt(prefix: number): number {
  if (prefix <= 0) return 0
  if (prefix >= 32) return 0xffffffff
  return (0xffffffff << (32 - prefix)) >>> 0
}

export function prefixToMask(prefix: number): CidrResult<string> {
  const parsed = parsePrefix(prefix)
  if (!parsed.ok) return { ok: false, errorCode: parsed.errorCode }
  return { ok: true, data: intToIpv4(prefixToMaskInt(parsed.data)) }
}

export function maskToPrefix(mask: string): CidrResult<number> {
  const parsedMask = parseIpv4ToInt(mask)
  if (!parsedMask.ok) {
    return {
      ok: false,
      errorCode: parsedMask.errorCode === 'EMPTY_INPUT' ? 'EMPTY_INPUT' : 'INVALID_MASK',
    }
  }

  const maskInt = parsedMask.data
  const inverted = (~maskInt) >>> 0
  const prefix = maskInt === 0xffffffff ? 32 : Math.clz32(inverted)

  if (prefixToMaskInt(prefix) !== maskInt) {
    return { ok: false, errorCode: 'NON_CONTIGUOUS_MASK' }
  }

  return { ok: true, data: prefix }
}

export function getIpClass(ipInt: number): IpClass {
  const firstOctet = (ipInt >>> 24) & 255
  if (firstOctet <= 127) return 'A'
  if (firstOctet <= 191) return 'B'
  if (firstOctet <= 223) return 'C'
  if (firstOctet <= 239) return 'D'
  return 'E'
}

export function getSpecialRange(ipInt: number): SpecialRangeInfo {
  const unsigned = ipInt >>> 0
  const o0 = (unsigned >>> 24) & 255
  const o1 = (unsigned >>> 16) & 255

  if (unsigned === 0xffffffff) {
    return { kind: 'limited-broadcast', cidr: '255.255.255.255/32', rfc: 'RFC 919' }
  }
  if (o0 === 10) {
    return { kind: 'private-a', cidr: '10.0.0.0/8', rfc: 'RFC 1918' }
  }
  if (o0 === 172 && o1 >= 16 && o1 <= 31) {
    return { kind: 'private-b', cidr: '172.16.0.0/12', rfc: 'RFC 1918' }
  }
  if (o0 === 192 && o1 === 168) {
    return { kind: 'private-c', cidr: '192.168.0.0/16', rfc: 'RFC 1918' }
  }
  if (o0 === 127) {
    return { kind: 'loopback', cidr: '127.0.0.0/8', rfc: 'RFC 1122' }
  }
  if (o0 === 169 && o1 === 254) {
    return { kind: 'link-local', cidr: '169.254.0.0/16', rfc: 'RFC 3927' }
  }
  if (o0 === 100 && o1 >= 64 && o1 <= 127) {
    return { kind: 'cgnat', cidr: '100.64.0.0/10', rfc: 'RFC 6598' }
  }
  if (o0 >= 224 && o0 <= 239) {
    return { kind: 'multicast', cidr: '224.0.0.0/4', rfc: 'RFC 5771' }
  }
  if (o0 === 0) {
    return { kind: 'this-network', cidr: '0.0.0.0/8', rfc: 'RFC 1122' }
  }
  if (o0 >= 240) {
    return { kind: 'reserved', cidr: '240.0.0.0/4', rfc: 'RFC 1112' }
  }

  return { kind: 'public', cidr: 'Global Unicast', rfc: 'RFC 791' }
}

function getBoundaryKind(prefix: number): BoundaryKind {
  if (prefix === 0) return 'default0'
  if (prefix === 31) return 'rfc3021'
  if (prefix === 32) return 'host32'
  return 'standard'
}

export function getUsableHostCount(prefix: number): number {
  if (prefix === 32) return 1
  if (prefix === 31) return 2
  return Math.pow(2, 32 - prefix) - 2
}

export function calculateCidr(
  ipInput: string,
  maskOrPrefix?: string | number,
  suffixMode: 'auto' | 'prefix' | 'mask' = 'auto'
): CidrResult<CidrCalculationResult> {
  const trimmedIp = ipInput.trim()
  if (!trimmedIp) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  let rawIp = trimmedIp
  let rawSuffix: string | number | undefined = maskOrPrefix
  let effectiveMode: 'auto' | 'prefix' | 'mask' = suffixMode

  if (trimmedIp.includes('/')) {
    const slashParts = trimmedIp.split('/')
    if (slashParts.length !== 2) {
      return { ok: false, errorCode: 'INVALID_PREFIX' }
    }
    rawIp = slashParts[0].trim()
    rawSuffix = slashParts[1].trim()
    effectiveMode = 'auto'
  }

  const parsedIp = parseIpv4ToInt(rawIp)
  if (!parsedIp.ok) {
    return { ok: false, errorCode: parsedIp.errorCode }
  }

  let prefix: number
  if (rawSuffix === undefined || rawSuffix === '') {
    return { ok: false, errorCode: effectiveMode === 'mask' ? 'INVALID_MASK' : 'INVALID_PREFIX' }
  }

  const shouldParseAsMask =
    effectiveMode === 'mask' ||
    (effectiveMode === 'auto' && typeof rawSuffix === 'string' && rawSuffix.split('.').length === 4)

  if (shouldParseAsMask) {
    const parsedMask = maskToPrefix(String(rawSuffix))
    if (!parsedMask.ok) return { ok: false, errorCode: parsedMask.errorCode }
    prefix = parsedMask.data
  } else {
    const parsedPrefix = parsePrefix(rawSuffix)
    if (!parsedPrefix.ok) return { ok: false, errorCode: parsedPrefix.errorCode }
    prefix = parsedPrefix.data
  }

  const ipInt = parsedIp.data
  const maskInt = prefixToMaskInt(prefix)
  const wildcardInt = (~maskInt) >>> 0
  const networkInt = (ipInt & maskInt) >>> 0
  const broadcastInt = (networkInt | wildcardInt) >>> 0

  const totalAddresses = Math.pow(2, 32 - prefix)
  const usableHosts = getUsableHostCount(prefix)

  const firstUsableInt = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0
  const lastUsableInt = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0

  const network = intToIpv4(networkInt)
  const broadcast = intToIpv4(broadcastInt)
  const firstUsable = intToIpv4(firstUsableInt)
  const lastUsable = intToIpv4(lastUsableInt)

  return {
    ok: true,
    data: {
      inputIp: intToIpv4(ipInt),
      ipInt,
      prefix,
      cidr: `${network}/${prefix}`,
      network,
      networkInt,
      broadcast,
      broadcastInt,
      firstUsable,
      lastUsable,
      usableRange: prefix === 32 ? firstUsable : `${firstUsable} - ${lastUsable}`,
      totalAddresses,
      usableHosts,
      mask: intToIpv4(maskInt),
      maskInt,
      wildcard: intToIpv4(wildcardInt),
      wildcardInt,
      ipBinary: intToDottedBinary(ipInt),
      maskBinary: intToDottedBinary(maskInt),
      networkBinary: intToDottedBinary(networkInt),
      wildcardBinary: intToDottedBinary(wildcardInt),
      ipClass: getIpClass(ipInt),
      specialRange: getSpecialRange(ipInt),
      boundaryKind: getBoundaryKind(prefix),
    },
  }
}

export function splitSubnets(
  parentIpOrCidr: string,
  parentMaskOrPrefix: string | number | undefined,
  targetPrefixRaw: string | number,
  limit = DEFAULT_SUBNET_DISPLAY_LIMIT
): CidrResult<SubnetSplitResult> {
  const base = calculateCidr(parentIpOrCidr, parentMaskOrPrefix)
  if (!base.ok) return { ok: false, errorCode: base.errorCode }

  const parsedTarget = parsePrefix(targetPrefixRaw)
  if (!parsedTarget.ok || parsedTarget.data < base.data.prefix) {
    return { ok: false, errorCode: 'INVALID_TARGET_PREFIX' }
  }

  const targetPrefix = parsedTarget.data
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 1024))
  const totalSubnets = Math.pow(2, targetPrefix - base.data.prefix)
  const displayedCount = Math.min(totalSubnets, safeLimit)
  const addressesPerSubnet = Math.pow(2, 32 - targetPrefix)
  const usableHostsPerSubnet = getUsableHostCount(targetPrefix)

  const subnets: SubnetItem[] = []
  for (let i = 0; i < displayedCount; i++) {
    const netNum = base.data.networkInt + i * addressesPerSubnet
    const bcastNum = netNum + addressesPerSubnet - 1
    const firstNum = targetPrefix >= 31 ? netNum : netNum + 1
    const lastNum = targetPrefix >= 31 ? bcastNum : bcastNum - 1

    const network = intToIpv4(netNum)
    const broadcast = intToIpv4(bcastNum)
    const firstUsable = intToIpv4(firstNum)
    const lastUsable = intToIpv4(lastNum)

    subnets.push({
      index: i + 1,
      cidr: `${network}/${targetPrefix}`,
      network,
      broadcast,
      firstUsable,
      lastUsable,
      usableRange: targetPrefix === 32 ? firstUsable : `${firstUsable} - ${lastUsable}`,
      totalAddresses: addressesPerSubnet,
      usableHosts: usableHostsPerSubnet,
    })
  }

  return {
    ok: true,
    data: {
      parentCidr: base.data.cidr,
      parentPrefix: base.data.prefix,
      targetPrefix,
      totalSubnets,
      displayedCount,
      truncated: totalSubnets > displayedCount,
      limit: safeLimit,
      addressesPerSubnet,
      usableHostsPerSubnet,
      subnets,
    },
  }
}

export function formatCidrError(code: CidrErrorCode, lang: CidrLanguage): string {
  const messages: Record<CidrLanguage, Record<CidrErrorCode, string>> = {
    'zh-CN': {
      EMPTY_INPUT: '请输入 IPv4 地址和子网掩码。',
      INVALID_IPV4: '请输入合法的纯十进制 IPv4 地址（4 段 0-255，不能包含空段、小数、前导零或非法字符）。',
      INVALID_PREFIX: 'CIDR 前缀长度必须是 0 到 32 之间的纯整数。',
      INVALID_MASK: '请输入合法的点分十进制子网掩码（例如 255.255.255.0）。',
      NON_CONTIGUOUS_MASK: '子网掩码不合法：掩码二进制位必须由连续的 1 和连续的 0 组成（如 255.0.255.0 为非连续掩码）。',
      INVALID_TARGET_PREFIX: '目标子网前缀长度必须介于当前前缀长度与 32 之间。',
    },
    'en-US': {
      EMPTY_INPUT: 'Please enter an IPv4 address and subnet mask.',
      INVALID_IPV4: 'Enter a valid pure-decimal IPv4 address (4 octets from 0 to 255; no empty segments, decimals, leading zeros, or non-numeric characters).',
      INVALID_PREFIX: 'CIDR prefix length must be an integer between 0 and 32.',
      INVALID_MASK: 'Enter a valid dotted-decimal subnet mask (e.g., 255.255.255.0).',
      NON_CONTIGUOUS_MASK: 'Invalid subnet mask: binary bits must be contiguous 1s followed by 0s (e.g., 255.0.255.0 is non-contiguous).',
      INVALID_TARGET_PREFIX: 'Target subnet prefix must be between the current prefix and 32.',
    },
    'ja-JP': {
      EMPTY_INPUT: 'IPv4 アドレスとサブネットマスクを入力してください。',
      INVALID_IPV4: '有効な 10 進 IPv4 アドレスを入力してください（0〜255 の 4 オクテット、空セグメント・小数・先頭ゼロ・記号は不可）。',
      INVALID_PREFIX: 'CIDR プレフィックス長は 0〜32 の整数で指定してください。',
      INVALID_MASK: '有効なドット区切り 10 進サブネットマスクを入力してください（例: 255.255.255.0）。',
      NON_CONTIGUOUS_MASK: '無効なサブネットマスクです。2 進表現で 1 と 0 が連続している必要があります（例: 255.0.255.0 は非連続マスク）。',
      INVALID_TARGET_PREFIX: '分割先プレフィックス長は現在のプレフィックス長〜32 の範囲で指定してください。',
    },
  }
  return messages[lang][code]
}
