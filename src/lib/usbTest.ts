export type UsbLocaleCode = 'zh-CN' | 'en-US' | 'ja-JP'

export type UsbSupportStatus = 'supported' | 'insecure' | 'unsupported'

export type UsbErrorKind =
  | 'cancelled'
  | 'permission-denied'
  | 'unsupported'
  | 'invalid-input'
  | 'invalid-state'
  | 'network'
  | 'unknown'

export type UsbEventKind =
  | 'check'
  | 'request-start'
  | 'device-selected'
  | 'request-cancelled'
  | 'devices-refreshed'
  | 'device-connected'
  | 'device-disconnected'
  | 'cleared'
  | 'error'

export interface UsbEndpointLike {
  endpointNumber?: unknown
  direction?: unknown
  type?: unknown
  packetSize?: unknown
}

export interface UsbAlternateInterfaceLike {
  alternateSetting?: unknown
  interfaceClass?: unknown
  interfaceSubclass?: unknown
  interfaceProtocol?: unknown
  interfaceName?: unknown
  endpoints?: unknown
}

export interface UsbInterfaceLike {
  interfaceNumber?: unknown
  alternate?: UsbAlternateInterfaceLike | null
  alternates?: unknown
  claimed?: unknown
}

export interface UsbConfigurationLike {
  configurationValue?: unknown
  configurationName?: unknown
  interfaces?: unknown
}

export interface UsbDeviceLike {
  vendorId?: unknown
  productId?: unknown
  usbVersionMajor?: unknown
  usbVersionMinor?: unknown
  usbVersionSubminor?: unknown
  deviceVersionMajor?: unknown
  deviceVersionMinor?: unknown
  deviceVersionSubminor?: unknown
  deviceClass?: unknown
  deviceSubclass?: unknown
  deviceProtocol?: unknown
  manufacturerName?: unknown
  productName?: unknown
  serialNumber?: unknown
  opened?: unknown
  configuration?: UsbConfigurationLike | null
  configurations?: unknown
}

export interface UsbDeviceFilterLike {
  vendorId?: number
  productId?: number
  classCode?: number
  subclassCode?: number
  protocolCode?: number
}

export interface UsbRequestDeviceOptionsLike {
  filters: UsbDeviceFilterLike[]
}

export interface UsbConnectionEventLike {
  device?: UsbDeviceLike | null
}

export interface UsbApiLike {
  getDevices?: () => Promise<UsbDeviceLike[]>
  requestDevice?: (options: UsbRequestDeviceOptionsLike) => Promise<UsbDeviceLike>
  addEventListener?: (
    type: 'connect' | 'disconnect',
    listener: (event: UsbConnectionEventLike) => void
  ) => void
  removeEventListener?: (
    type: 'connect' | 'disconnect',
    listener: (event: UsbConnectionEventLike) => void
  ) => void
}

export interface NavigatorWithUsb {
  usb?: UsbApiLike | null
}

export interface UsbSupportCheck {
  status: UsbSupportStatus
  hasApi: boolean
  hasGetDevices: boolean
  hasRequestDevice: boolean
  isSecureContext: boolean
}

export interface UsbProbeResult extends UsbSupportCheck {
  devices: UsbDeviceLike[]
  getDevicesError: UsbErrorKind | null
  getDevicesErrorMessage: string | null
}

export interface UsbClassInfo {
  code: number | null
  hex: string
  label: string
  known: boolean
}

export interface NormalizedUsbEndpoint {
  endpointNumber: number | null
  direction: 'in' | 'out' | 'unknown'
  type: 'bulk' | 'interrupt' | 'isochronous' | 'unknown'
  packetSize: number | null
}

export interface NormalizedUsbAlternate {
  alternateSetting: number | null
  interfaceClass: number | null
  interfaceClassHex: string
  interfaceClassLabel: string
  interfaceClassKnown: boolean
  interfaceSubclass: number | null
  interfaceSubclassHex: string
  interfaceProtocol: number | null
  interfaceProtocolHex: string
  interfaceName: string | null
  endpoints: NormalizedUsbEndpoint[]
}

export interface NormalizedUsbInterface {
  interfaceNumber: number | null
  claimed: boolean
  activeAlternateSetting: number | null
  alternates: NormalizedUsbAlternate[]
}

export interface NormalizedUsbConfiguration {
  configurationValue: number | null
  configurationName: string | null
  isActive: boolean
  interfaces: NormalizedUsbInterface[]
}

export interface NormalizedUsbDevice {
  key: string
  vendorId: number | null
  vendorIdHex: string
  productId: number | null
  productIdHex: string
  productName: string
  isUnnamed: boolean
  manufacturerName: string
  hasManufacturer: boolean
  serialNumberRaw: string | null
  serialNumberMasked: string | null
  usbVersion: string | null
  deviceVersion: string | null
  deviceClass: UsbClassInfo
  deviceSubclass: number | null
  deviceSubclassHex: string
  deviceProtocol: number | null
  deviceProtocolHex: string
  opened: boolean
  activeConfigurationValue: number | null
  configurations: NormalizedUsbConfiguration[]
  configurationCount: number
  interfaceCount: number
  endpointCount: number
  uniqueClasses: UsbClassInfo[]
}

export interface UsbFilterDraft {
  vendorId?: string
  productId?: string
  classCode?: string
}

export type UsbFilterField = 'vendorId' | 'productId' | 'classCode'

export interface UsbFilterBuildResult {
  filters: UsbDeviceFilterLike[]
  invalidFields: UsbFilterField[]
  isEmpty: boolean
}

export interface UsbEventRecord {
  id: number
  time: string
  kind: UsbEventKind
  detail: string
}

export interface UsbReportPayload {
  locale: UsbLocaleCode
  timestamp: string
  support: UsbSupportCheck
  devices: NormalizedUsbDevice[]
  includeSerial?: boolean
}

export interface UsbClassEntry {
  code: number
  labels: Record<UsbLocaleCode, string>
}

export const USB_BASE_CLASSES: ReadonlyArray<UsbClassEntry> = [
  {
    code: 0x00,
    labels: {
      'zh-CN': '由接口描述符定义',
      'en-US': 'Defined at Interface Level',
      'ja-JP': 'インタフェース記述子で定義',
    },
  },
  {
    code: 0x01,
    labels: {
      'zh-CN': '音频设备（Audio）',
      'en-US': 'Audio',
      'ja-JP': 'オーディオ（Audio）',
    },
  },
  {
    code: 0x02,
    labels: {
      'zh-CN': '通信与 CDC 控制',
      'en-US': 'Communications and CDC Control',
      'ja-JP': '通信・CDC 制御',
    },
  },
  {
    code: 0x03,
    labels: {
      'zh-CN': '人机接口设备（HID）',
      'en-US': 'Human Interface Device (HID)',
      'ja-JP': 'ヒューマンインタフェース（HID）',
    },
  },
  {
    code: 0x05,
    labels: {
      'zh-CN': '物理反馈设备（Physical）',
      'en-US': 'Physical',
      'ja-JP': 'フィジカル（Physical）',
    },
  },
  {
    code: 0x06,
    labels: {
      'zh-CN': '静止图像设备（Still Imaging）',
      'en-US': 'Still Imaging',
      'ja-JP': '静止画像（Still Imaging）',
    },
  },
  {
    code: 0x07,
    labels: {
      'zh-CN': '打印机（Printer）',
      'en-US': 'Printer',
      'ja-JP': 'プリンター（Printer）',
    },
  },
  {
    code: 0x08,
    labels: {
      'zh-CN': '大容量存储（Mass Storage）',
      'en-US': 'Mass Storage',
      'ja-JP': 'マスストレージ（Mass Storage）',
    },
  },
  {
    code: 0x09,
    labels: {
      'zh-CN': 'USB 集线器（Hub）',
      'en-US': 'Hub',
      'ja-JP': 'USB ハブ（Hub）',
    },
  },
  {
    code: 0x0a,
    labels: {
      'zh-CN': 'CDC 数据通道',
      'en-US': 'CDC-Data',
      'ja-JP': 'CDC データ',
    },
  },
  {
    code: 0x0b,
    labels: {
      'zh-CN': '智能卡（Smart Card）',
      'en-US': 'Smart Card',
      'ja-JP': 'スマートカード（Smart Card）',
    },
  },
  {
    code: 0x0d,
    labels: {
      'zh-CN': '内容安全（Content Security）',
      'en-US': 'Content Security',
      'ja-JP': 'コンテンツセキュリティ',
    },
  },
  {
    code: 0x0e,
    labels: {
      'zh-CN': '视频设备（Video）',
      'en-US': 'Video',
      'ja-JP': 'ビデオ（Video）',
    },
  },
  {
    code: 0x0f,
    labels: {
      'zh-CN': '个人健康设备（Healthcare）',
      'en-US': 'Personal Healthcare',
      'ja-JP': 'パーソナルヘルスケア',
    },
  },
  {
    code: 0x10,
    labels: {
      'zh-CN': '音视频设备（Audio/Video）',
      'en-US': 'Audio/Video Devices',
      'ja-JP': 'オーディオ/ビデオ機器',
    },
  },
  {
    code: 0x11,
    labels: {
      'zh-CN': '公告板设备（Billboard）',
      'en-US': 'Billboard Device',
      'ja-JP': 'ビルボードデバイス',
    },
  },
  {
    code: 0x12,
    labels: {
      'zh-CN': 'Type-C 桥接设备',
      'en-US': 'USB Type-C Bridge',
      'ja-JP': 'USB Type-C ブリッジ',
    },
  },
  {
    code: 0x13,
    labels: {
      'zh-CN': '批量显示协议（Display）',
      'en-US': 'USB Bulk Display Protocol',
      'ja-JP': 'USB バルクディスプレイ',
    },
  },
  {
    code: 0x14,
    labels: {
      'zh-CN': 'MCTP over USB',
      'en-US': 'MCTP over USB',
      'ja-JP': 'MCTP over USB',
    },
  },
  {
    code: 0x3c,
    labels: {
      'zh-CN': 'I3C 设备',
      'en-US': 'I3C Device',
      'ja-JP': 'I3C デバイス',
    },
  },
  {
    code: 0xdc,
    labels: {
      'zh-CN': '诊断设备（Diagnostic）',
      'en-US': 'Diagnostic Device',
      'ja-JP': '診断デバイス（Diagnostic）',
    },
  },
  {
    code: 0xe0,
    labels: {
      'zh-CN': '无线控制器（Wireless）',
      'en-US': 'Wireless Controller',
      'ja-JP': 'ワイヤレスコントローラー',
    },
  },
  {
    code: 0xef,
    labels: {
      'zh-CN': '复合/杂项设备（Misc）',
      'en-US': 'Miscellaneous',
      'ja-JP': 'その他（Misc）',
    },
  },
  {
    code: 0xfe,
    labels: {
      'zh-CN': '应用特定（Application Specific）',
      'en-US': 'Application Specific',
      'ja-JP': 'アプリケーション固有',
    },
  },
  {
    code: 0xff,
    labels: {
      'zh-CN': '厂商自定义（Vendor Specific）',
      'en-US': 'Vendor Specific',
      'ja-JP': 'ベンダー固有（Vendor Specific）',
    },
  },
]

const USB_CLASS_MAP = new Map<number, UsbClassEntry>(
  USB_BASE_CLASSES.map((entry) => [entry.code, entry])
)

const FALLBACK_TEXT: Record<
  UsbLocaleCode,
  {
    unnamed: string
    unknownManufacturer: string
    unknownClass: string
    invalidClass: string
  }
> = {
  'zh-CN': {
    unnamed: '未命名 USB 设备',
    unknownManufacturer: '未知厂商',
    unknownClass: '未分类/保留类代码',
    invalidClass: '无效类代码',
  },
  'en-US': {
    unnamed: 'Unnamed USB Device',
    unknownManufacturer: 'Unknown Manufacturer',
    unknownClass: 'Unassigned / Reserved Class',
    invalidClass: 'Invalid Class Code',
  },
  'ja-JP': {
    unnamed: '名称未設定の USB デバイス',
    unknownManufacturer: '不明なメーカー',
    unknownClass: '未定義/予約済みクラス',
    invalidClass: '無効なクラスコード',
  },
}

function getLocale(locale?: UsbLocaleCode): UsbLocaleCode {
  if (locale === 'en-US' || locale === 'ja-JP') return locale
  return 'zh-CN'
}

export function isUsbApiPresent(nav: unknown): nav is NavigatorWithUsb & { usb: UsbApiLike } {
  if (!nav || typeof nav !== 'object') return false
  const usb = (nav as NavigatorWithUsb).usb
  if (!usb || typeof usb !== 'object') return false
  return typeof usb.requestDevice === 'function'
}

export function checkUsbSupport(
  nav: unknown,
  isSecureContext: boolean | undefined = true
): UsbSupportCheck {
  const secure = isSecureContext === true
  const usb = nav && typeof nav === 'object' ? (nav as NavigatorWithUsb).usb : undefined
  const hasRequestDevice = Boolean(usb && typeof usb === 'object' && typeof usb.requestDevice === 'function')
  const hasGetDevices = Boolean(usb && typeof usb === 'object' && typeof usb.getDevices === 'function')
  const hasApi = Boolean(usb && typeof usb === 'object' && (hasRequestDevice || hasGetDevices))

  let status: UsbSupportStatus
  if (!secure) {
    status = 'insecure'
  } else if (!hasRequestDevice) {
    status = 'unsupported'
  } else {
    status = 'supported'
  }

  return {
    status,
    hasApi,
    hasGetDevices,
    hasRequestDevice,
    isSecureContext: secure,
  }
}

export async function probeUsbEnvironment(
  nav: unknown,
  isSecureContext: boolean | undefined = true
): Promise<UsbProbeResult> {
  const support = checkUsbSupport(nav, isSecureContext)
  if (support.status !== 'supported' || !support.hasGetDevices) {
    return {
      ...support,
      devices: [],
      getDevicesError: null,
      getDevicesErrorMessage: null,
    }
  }

  try {
    const usb = (nav as NavigatorWithUsb).usb!
    const result = await usb.getDevices!()
    const devices = Array.isArray(result) ? result : []
    return {
      ...support,
      devices,
      getDevicesError: null,
      getDevicesErrorMessage: null,
    }
  } catch (err) {
    const kind = classifyUsbError(err)
    return {
      ...support,
      devices: [],
      getDevicesError: kind,
      getDevicesErrorMessage: err instanceof Error ? err.message : String(err ?? ''),
    }
  }
}

export function formatHexId(value: unknown, width: 2 | 4 = 4): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    return null
  }
  const max = width === 2 ? 0xff : 0xffff
  if (value < 0 || value > max) {
    return null
  }
  return `0x${value.toString(16).toUpperCase().padStart(width, '0')}`
}

export function parseHexId(input: unknown, width: 2 | 4 = 4): number | null {
  const max = width === 2 ? 0xff : 0xffff

  if (typeof input === 'number') {
    if (!Number.isFinite(input) || !Number.isInteger(input)) return null
    if (input < 0 || input > max) return null
    return input
  }

  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null

  const normalized = trimmed.toLowerCase().startsWith('0x') ? trimmed.slice(2) : trimmed
  if (!normalized || !/^[0-9a-f]+$/i.test(normalized)) {
    return null
  }

  const parsed = Number.parseInt(normalized, 16)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > max) {
    return null
  }
  return parsed
}

export function buildUsbFilters(draft: UsbFilterDraft | null | undefined): UsbFilterBuildResult {
  if (!draft || typeof draft !== 'object') {
    return { filters: [], invalidFields: [], isEmpty: true }
  }

  const invalidFields: UsbFilterField[] = []
  const filter: UsbDeviceFilterLike = {}

  const rawVendor = typeof draft.vendorId === 'string' ? draft.vendorId.trim() : ''
  const rawProduct = typeof draft.productId === 'string' ? draft.productId.trim() : ''
  const rawClass = typeof draft.classCode === 'string' ? draft.classCode.trim() : ''

  if (!rawVendor && !rawProduct && !rawClass) {
    return { filters: [], invalidFields: [], isEmpty: true }
  }

  if (rawVendor) {
    const parsed = parseHexId(rawVendor, 4)
    if (parsed === null) {
      invalidFields.push('vendorId')
    } else {
      filter.vendorId = parsed
    }
  }

  if (rawProduct) {
    const parsed = parseHexId(rawProduct, 4)
    if (parsed === null) {
      invalidFields.push('productId')
    } else {
      filter.productId = parsed
    }
  }

  if (rawClass) {
    const parsed = parseHexId(rawClass, 2)
    if (parsed === null) {
      invalidFields.push('classCode')
    } else {
      filter.classCode = parsed
    }
  }

  if (invalidFields.length > 0) {
    return { filters: [], invalidFields, isEmpty: false }
  }

  return { filters: [filter], invalidFields: [], isEmpty: false }
}

export function lookupUsbClass(code: unknown, locale: UsbLocaleCode = 'zh-CN'): UsbClassInfo {
  const loc = getLocale(locale)
  const hex = formatHexId(code, 2)
  if (hex === null) {
    return {
      code: null,
      hex: '—',
      label: FALLBACK_TEXT[loc].invalidClass,
      known: false,
    }
  }

  const num = code as number
  const entry = USB_CLASS_MAP.get(num)
  if (entry) {
    return {
      code: num,
      hex,
      label: entry.labels[loc],
      known: true,
    }
  }

  return {
    code: num,
    hex,
    label: FALLBACK_TEXT[loc].unknownClass,
    known: false,
  }
}

export function formatUsbVersion(
  major: unknown,
  minor: unknown,
  subminor: unknown = 0
): string | null {
  if (
    typeof major !== 'number' ||
    !Number.isInteger(major) ||
    major < 0 ||
    major > 99 ||
    typeof minor !== 'number' ||
    !Number.isInteger(minor) ||
    minor < 0 ||
    minor > 99
  ) {
    return null
  }
  const sub = subminor === undefined || subminor === null ? 0 : subminor
  if (typeof sub !== 'number' || !Number.isInteger(sub) || sub < 0 || sub > 99) {
    return null
  }
  return `${major}.${minor}.${sub}`
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function safeNonNegativeInt(value: unknown, max = Number.MAX_SAFE_INTEGER): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    return null
  }
  if (value < 0 || value > max) return null
  return value
}

export function maskSerialNumber(serial: unknown): string | null {
  const clean = cleanText(serial)
  if (!clean) return null
  if (clean.length <= 4) {
    return '•'.repeat(clean.length)
  }
  if (clean.length <= 8) {
    return `${clean.slice(0, 2)}${'•'.repeat(clean.length - 4)}${clean.slice(-2)}`
  }
  return `${clean.slice(0, 3)}${'•'.repeat(Math.min(8, clean.length - 6))}${clean.slice(-3)}`
}

export function normalizeUsbEndpoint(raw: unknown): NormalizedUsbEndpoint | null {
  if (!raw || typeof raw !== 'object') return null
  const ep = raw as UsbEndpointLike
  const dir = ep.direction === 'in' || ep.direction === 'out' ? ep.direction : 'unknown'
  const type =
    ep.type === 'bulk' || ep.type === 'interrupt' || ep.type === 'isochronous'
      ? ep.type
      : 'unknown'
  return {
    endpointNumber: safeNonNegativeInt(ep.endpointNumber, 15),
    direction: dir,
    type,
    packetSize: safeNonNegativeInt(ep.packetSize, 65536),
  }
}

export function normalizeUsbAlternate(
  raw: unknown,
  locale: UsbLocaleCode = 'zh-CN'
): NormalizedUsbAlternate | null {
  if (!raw || typeof raw !== 'object') return null
  const alt = raw as UsbAlternateInterfaceLike
  const cls = lookupUsbClass(alt.interfaceClass, locale)
  const sub = safeNonNegativeInt(alt.interfaceSubclass, 0xff)
  const proto = safeNonNegativeInt(alt.interfaceProtocol, 0xff)
  const endpointsRaw = Array.isArray(alt.endpoints) ? alt.endpoints : []
  const endpoints = endpointsRaw
    .map((e) => normalizeUsbEndpoint(e))
    .filter((e): e is NormalizedUsbEndpoint => e !== null)

  return {
    alternateSetting: safeNonNegativeInt(alt.alternateSetting, 0xff),
    interfaceClass: cls.code,
    interfaceClassHex: cls.hex,
    interfaceClassLabel: cls.label,
    interfaceClassKnown: cls.known,
    interfaceSubclass: sub,
    interfaceSubclassHex: formatHexId(sub, 2) ?? '—',
    interfaceProtocol: proto,
    interfaceProtocolHex: formatHexId(proto, 2) ?? '—',
    interfaceName: cleanText(alt.interfaceName),
    endpoints,
  }
}

export function normalizeUsbInterface(
  raw: unknown,
  locale: UsbLocaleCode = 'zh-CN'
): NormalizedUsbInterface | null {
  if (!raw || typeof raw !== 'object') return null
  const iface = raw as UsbInterfaceLike
  const altsRaw = Array.isArray(iface.alternates)
    ? iface.alternates
    : iface.alternate
      ? [iface.alternate]
      : []
  const alternates = altsRaw
    .map((a) => normalizeUsbAlternate(a, locale))
    .filter((a): a is NormalizedUsbAlternate => a !== null)

  const activeAlt =
    iface.alternate && typeof iface.alternate === 'object'
      ? safeNonNegativeInt((iface.alternate as UsbAlternateInterfaceLike).alternateSetting, 0xff)
      : alternates[0]?.alternateSetting ?? null

  return {
    interfaceNumber: safeNonNegativeInt(iface.interfaceNumber, 0xff),
    claimed: iface.claimed === true,
    activeAlternateSetting: activeAlt,
    alternates,
  }
}

export function normalizeUsbConfiguration(
  raw: unknown,
  activeConfigValue: number | null,
  locale: UsbLocaleCode = 'zh-CN'
): NormalizedUsbConfiguration | null {
  if (!raw || typeof raw !== 'object') return null
  const cfg = raw as UsbConfigurationLike
  const configVal = safeNonNegativeInt(cfg.configurationValue, 0xff)
  const ifacesRaw = Array.isArray(cfg.interfaces) ? cfg.interfaces : []
  const interfaces = ifacesRaw
    .map((i) => normalizeUsbInterface(i, locale))
    .filter((i): i is NormalizedUsbInterface => i !== null)

  return {
    configurationValue: configVal,
    configurationName: cleanText(cfg.configurationName),
    isActive: configVal !== null && activeConfigValue !== null && configVal === activeConfigValue,
    interfaces,
  }
}

export function buildUsbDeviceKey(raw: UsbDeviceLike, fallbackIndex?: number): string {
  const vidHex = formatHexId(raw.vendorId, 4) ?? 'UNKNOWN'
  const pidHex = formatHexId(raw.productId, 4) ?? 'UNKNOWN'
  const serial = cleanText(raw.serialNumber)
  if (serial) {
    return `${vidHex}:${pidHex}:S:${serial}`
  }
  const prod = cleanText(raw.productName) ?? ''
  const mfg = cleanText(raw.manufacturerName) ?? ''
  if (fallbackIndex !== undefined && Number.isInteger(fallbackIndex) && fallbackIndex >= 0) {
    return `${vidHex}:${pidHex}:I:${fallbackIndex}:${mfg}:${prod}`
  }
  return `${vidHex}:${pidHex}:N:${mfg}:${prod}`
}

export function normalizeUsbDevice(
  raw: unknown,
  options: { locale?: UsbLocaleCode; fallbackIndex?: number } = {}
): NormalizedUsbDevice | null {
  if (!raw || typeof raw !== 'object') return null
  const dev = raw as UsbDeviceLike
  const loc = getLocale(options.locale)

  const vendorId = safeNonNegativeInt(dev.vendorId, 0xffff)
  const productId = safeNonNegativeInt(dev.productId, 0xffff)
  const vendorIdHex = formatHexId(vendorId, 4) ?? '—'
  const productIdHex = formatHexId(productId, 4) ?? '—'

  const rawProduct = cleanText(dev.productName)
  const rawManufacturer = cleanText(dev.manufacturerName)
  const serialRaw = cleanText(dev.serialNumber)

  const activeConfigValue =
    dev.configuration && typeof dev.configuration === 'object'
      ? safeNonNegativeInt((dev.configuration as UsbConfigurationLike).configurationValue, 0xff)
      : null

  const configsRaw: unknown[] = Array.isArray(dev.configurations)
    ? dev.configurations
    : dev.configuration && typeof dev.configuration === 'object'
      ? [dev.configuration]
      : []

  const configurations = configsRaw
    .map((c) => normalizeUsbConfiguration(c, activeConfigValue, loc))
    .filter((c): c is NormalizedUsbConfiguration => c !== null)

  // If active configuration exists but wasn't listed inside configurations, prepend it.
  if (
    activeConfigValue !== null &&
    dev.configuration &&
    !configurations.some((c) => c.configurationValue === activeConfigValue)
  ) {
    const activeCfg = normalizeUsbConfiguration(dev.configuration, activeConfigValue, loc)
    if (activeCfg) {
      configurations.unshift(activeCfg)
    }
  }

  const deviceClass = lookupUsbClass(dev.deviceClass, loc)
  const deviceSubclass = safeNonNegativeInt(dev.deviceSubclass, 0xff)
  const deviceProtocol = safeNonNegativeInt(dev.deviceProtocol, 0xff)

  let interfaceCount = 0
  let endpointCount = 0
  const classSeen = new Set<number>()
  const uniqueClasses: UsbClassInfo[] = []

  if (deviceClass.code !== null && deviceClass.code !== 0x00) {
    classSeen.add(deviceClass.code)
    uniqueClasses.push(deviceClass)
  }

  for (const cfg of configurations) {
    interfaceCount += cfg.interfaces.length
    for (const iface of cfg.interfaces) {
      for (const alt of iface.alternates) {
        endpointCount += alt.endpoints.length
        if (alt.interfaceClass !== null && !classSeen.has(alt.interfaceClass)) {
          classSeen.add(alt.interfaceClass)
          uniqueClasses.push({
            code: alt.interfaceClass,
            hex: alt.interfaceClassHex,
            label: alt.interfaceClassLabel,
            known: alt.interfaceClassKnown,
          })
        }
      }
    }
  }

  return {
    key: buildUsbDeviceKey(dev, options.fallbackIndex),
    vendorId,
    vendorIdHex,
    productId,
    productIdHex,
    productName: rawProduct ?? FALLBACK_TEXT[loc].unnamed,
    isUnnamed: rawProduct === null,
    manufacturerName: rawManufacturer ?? FALLBACK_TEXT[loc].unknownManufacturer,
    hasManufacturer: rawManufacturer !== null,
    serialNumberRaw: serialRaw,
    serialNumberMasked: maskSerialNumber(serialRaw),
    usbVersion: formatUsbVersion(dev.usbVersionMajor, dev.usbVersionMinor, dev.usbVersionSubminor),
    deviceVersion: formatUsbVersion(
      dev.deviceVersionMajor,
      dev.deviceVersionMinor,
      dev.deviceVersionSubminor
    ),
    deviceClass,
    deviceSubclass,
    deviceSubclassHex: formatHexId(deviceSubclass, 2) ?? '—',
    deviceProtocol,
    deviceProtocolHex: formatHexId(deviceProtocol, 2) ?? '—',
    opened: dev.opened === true,
    activeConfigurationValue: activeConfigValue,
    configurations,
    configurationCount: configurations.length,
    interfaceCount,
    endpointCount,
    uniqueClasses,
  }
}

export function normalizeUsbDevices(
  rawList: unknown,
  locale: UsbLocaleCode = 'zh-CN'
): NormalizedUsbDevice[] {
  if (!Array.isArray(rawList)) return []
  const result: NormalizedUsbDevice[] = []
  const seenKeys = new Set<string>()
  let idx = 0
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue
    const initial = normalizeUsbDevice(item, { locale })
    if (!initial) continue
    let key = initial.key
    if (seenKeys.has(key)) {
      const withIdx = buildUsbDeviceKey(item as UsbDeviceLike, idx)
      key = seenKeys.has(withIdx) ? `${withIdx}#${idx}` : withIdx
    }
    seenKeys.add(key)
    result.push({ ...initial, key })
    idx += 1
  }
  return result
}

export function classifyUsbError(err: unknown): UsbErrorKind {
  if (err === null || err === undefined) return 'unknown'
  const obj = typeof err === 'object' ? (err as { name?: unknown; message?: unknown }) : null
  const name = typeof obj?.name === 'string' ? obj.name : ''
  const message =
    typeof obj?.message === 'string'
      ? obj.message.toLowerCase()
      : typeof err === 'string'
        ? err.toLowerCase()
        : ''

  if (
    name === 'NotFoundError' ||
    name === 'AbortError' ||
    message.includes('no device selected') ||
    message.includes('cancelled') ||
    message.includes('canceled')
  ) {
    return 'cancelled'
  }
  if (
    name === 'SecurityError' ||
    message.includes('permission') ||
    message.includes('access denied') ||
    message.includes('denied') ||
    message.includes('user gesture')
  ) {
    return 'permission-denied'
  }
  if (
    name === 'NotSupportedError' ||
    message.includes('not supported') ||
    message.includes('unsupported')
  ) {
    return 'unsupported'
  }
  if (name === 'NetworkError' || message.includes('network')) {
    return 'network'
  }
  if (name === 'InvalidStateError' || message.includes('invalid state')) {
    return 'invalid-state'
  }
  if (name === 'TypeError' || message.includes('invalid filter') || message.includes('invalid')) {
    return 'invalid-input'
  }
  return 'unknown'
}

export function appendUsbEventLog(
  log: ReadonlyArray<UsbEventRecord>,
  entry: UsbEventRecord,
  maxEntries = 30
): UsbEventRecord[] {
  const limit = Number.isInteger(maxEntries) && maxEntries > 0 ? maxEntries : 30
  return [entry, ...log].slice(0, limit)
}

export function formatUsbReport(payload: UsbReportPayload): string {
  const loc = getLocale(payload.locale)
  const includeSerial = payload.includeSerial === true

  const headings =
    loc === 'en-US'
      ? {
          title: 'DevToolBox USB Test Report (WebUSB, Read-Only)',
          time: 'Generated At',
          status: 'Environment Status',
          api: 'navigator.usb API',
          secure: 'Secure Context (HTTPS)',
          count: 'Authorized Devices',
          none: 'No authorized USB devices in this session.',
          device: 'Device',
          vidPid: 'VID / PID',
          mfg: 'Manufacturer',
          serial: 'Serial Number',
          usbVer: 'USB Spec Version',
          devVer: 'Device Release',
          cls: 'Device Class',
          opened: 'Session Opened',
          configs: 'Configurations',
          config: 'Config',
          active: 'Active',
          iface: 'Interface',
          alt: 'Alt',
          ep: 'Endpoints',
          note: 'Notice: Strictly read-only inspection. No data is sent to any device, uploaded, or stored in localStorage.',
          yes: 'Yes',
          no: 'No',
        }
      : loc === 'ja-JP'
        ? {
            title: 'DevToolBox USB テストレポート（WebUSB・読取専用）',
            time: '生成日時',
            status: '環境ステータス',
            api: 'navigator.usb API',
            secure: 'セキュア環境（HTTPS）',
            count: '許可済みデバイス数',
            none: 'このセッションで許可された USB デバイスはありません。',
            device: 'デバイス',
            vidPid: 'VID / PID',
            mfg: 'メーカー',
            serial: 'シリアル番号',
            usbVer: 'USB 規格バージョン',
            devVer: 'デバイスリリース',
            cls: 'デバイスクラス',
            opened: 'セッション open 状態',
            configs: '構成数',
            config: '構成',
            active: 'アクティブ',
            iface: 'インタフェース',
            alt: 'Alt',
            ep: 'エンドポイント',
            note: '注意：読取専用の診断です。デバイスへのデータ送信・サーバー送信・localStorage 保存は一切行いません。',
            yes: 'はい',
            no: 'いいえ',
          }
        : {
            title: 'DevToolBox USB 测试报告（WebUSB · 只读检测）',
            time: '生成时间',
            status: '环境状态',
            api: 'navigator.usb API',
            secure: '安全上下文（HTTPS）',
            count: '已授权设备数',
            none: '本次会话暂无已授权的 USB 设备。',
            device: '设备',
            vidPid: 'VID / PID',
            mfg: '厂商',
            serial: '序列号',
            usbVer: 'USB 协议版本',
            devVer: '设备版本号',
            cls: '设备类',
            opened: '会话打开状态',
            configs: '配置数',
            config: '配置',
            active: '当前激活',
            iface: '接口',
            alt: '备选',
            ep: '端点',
            note: '说明：仅做只读信息检测，不向设备发送任何数据，不上传，不写入 localStorage。',
            yes: '是',
            no: '否',
          }

  const lines: string[] = [
    headings.title,
    '='.repeat(48),
    `${headings.time}: ${payload.timestamp}`,
    `${headings.status}: ${payload.support.status}`,
    `${headings.api}: ${payload.support.hasRequestDevice ? headings.yes : headings.no}`,
    `${headings.secure}: ${payload.support.isSecureContext ? headings.yes : headings.no}`,
    `${headings.count}: ${payload.devices.length}`,
    '',
  ]

  if (payload.devices.length === 0) {
    lines.push(headings.none)
  } else {
    payload.devices.forEach((dev, i) => {
      lines.push(`[${headings.device} #${i + 1}] ${dev.productName}`)
      lines.push(`  ${headings.vidPid}: ${dev.vendorIdHex} : ${dev.productIdHex}`)
      lines.push(`  ${headings.mfg}: ${dev.manufacturerName}`)
      if (dev.serialNumberRaw) {
        lines.push(
          `  ${headings.serial}: ${includeSerial ? dev.serialNumberRaw : dev.serialNumberMasked}`
        )
      }
      lines.push(`  ${headings.usbVer}: ${dev.usbVersion ?? '—'}`)
      lines.push(`  ${headings.devVer}: ${dev.deviceVersion ?? '—'}`)
      lines.push(
        `  ${headings.cls}: ${dev.deviceClass.hex} (${dev.deviceClass.label}) / ${dev.deviceSubclassHex} / ${dev.deviceProtocolHex}`
      )
      lines.push(`  ${headings.opened}: ${dev.opened ? headings.yes : headings.no}`)
      lines.push(`  ${headings.configs}: ${dev.configurationCount}`)

      for (const cfg of dev.configurations) {
        const activeTag = cfg.isActive ? ` [${headings.active}]` : ''
        const cfgName = cfg.configurationName ? ` (${cfg.configurationName})` : ''
        lines.push(`    - ${headings.config} #${cfg.configurationValue ?? '—'}${cfgName}${activeTag}`)
        for (const iface of cfg.interfaces) {
          lines.push(
            `      • ${headings.iface} #${iface.interfaceNumber ?? '—'} (${iface.alternates.length} ${headings.alt})`
          )
          for (const alt of iface.alternates) {
            const namePart = alt.interfaceName ? ` "${alt.interfaceName}"` : ''
            lines.push(
              `        · ${headings.alt} #${alt.alternateSetting ?? '—'}: ${alt.interfaceClassHex} ${alt.interfaceClassLabel} / ${alt.interfaceSubclassHex} / ${alt.interfaceProtocolHex}${namePart} [${headings.ep}: ${alt.endpoints.length}]`
            )
          }
        }
      }
      lines.push('')
    })
  }

  lines.push(headings.note)
  return lines.join('\n')
}
