import QRCode from 'qrcode'

export type QrContentType = 'url' | 'text' | 'wifi' | 'vcard'
export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H'
export type QrSize = 256 | 512 | 1024
export type WifiEncryption = 'WPA' | 'WEP' | 'nopass'

export const QR_SIZES: readonly QrSize[] = [256, 512, 1024]
export const QR_ERROR_LEVELS: readonly QrErrorLevel[] = ['L', 'M', 'Q', 'H']
export const QR_MARGIN_MODULES = 2

export interface WifiConfig {
  ssid: string
  encryption: WifiEncryption
  password: string
  hidden?: boolean
}

export interface VCardConfig {
  name: string
  phone: string
  email: string
}

export interface QrGeneratorInput {
  type: QrContentType
  url: string
  text: string
  wifi: WifiConfig
  vcard: VCardConfig
  errorLevel: QrErrorLevel
  size: QrSize
  fgColor: string
  bgColor: string
  includeLogoPlaceholder: boolean
}

export type QrValidationErrorCode =
  | 'EMPTY_URL'
  | 'INVALID_URL'
  | 'EMPTY_TEXT'
  | 'EMPTY_WIFI_SSID'
  | 'MISSING_WIFI_PASSWORD'
  | 'EMPTY_VCARD_NAME'
  | 'INVALID_EMAIL'
  | 'INVALID_FG_COLOR'
  | 'INVALID_BG_COLOR'
  | 'ENCODE_FAILED'

export interface QrMatrixResult {
  ok: true
  payload: string
  version: number
  errorLevel: QrErrorLevel
  moduleCount: number
  totalModules: number
  margin: number
  modules: boolean[]
  size: QrSize
  fgColor: string
  bgColor: string
  includeLogoPlaceholder: boolean
  svg: string
}

export interface QrErrorResult {
  ok: false
  error: QrValidationErrorCode
  detail?: string
}

export type QrGenerateResult = QrMatrixResult | QrErrorResult

export interface QrExamplePreset {
  id: 'website' | 'wifi' | 'vcard' | 'text'
  type: QrContentType
  url?: string
  text?: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  wifi?: WifiConfig
  vcard?: Record<'zh-CN' | 'en-US' | 'ja-JP', VCardConfig>
}

export const QR_EXAMPLES: readonly QrExamplePreset[] = [
  {
    id: 'website',
    type: 'url',
    url: 'https://zapbits.xyz/tools',
  },
  {
    id: 'wifi',
    type: 'wifi',
    wifi: {
      ssid: 'DevToolBox-Guest',
      encryption: 'WPA',
      password: 'Tools2026!',
      hidden: false,
    },
  },
  {
    id: 'vcard',
    type: 'vcard',
    vcard: {
      'zh-CN': {
        name: '林知行',
        phone: '+86 138-0013-8000',
        email: 'lin.zhixing@example.com',
      },
      'en-US': {
        name: 'Alex Morgan',
        phone: '+1 415-555-0192',
        email: 'alex.morgan@example.com',
      },
      'ja-JP': {
        name: '佐藤 健太',
        phone: '+81 90-1234-5678',
        email: 'kenta.sato@example.com',
      },
    },
  },
  {
    id: 'text',
    type: 'text',
    text: {
      'zh-CN': '欢迎使用 DevToolBox 纯前端二维码生成器，所有内容仅在本地生成！',
      'en-US': 'Hello from DevToolBox! This QR code was generated 100% locally in your browser.',
      'ja-JP': 'DevToolBox QRコードジェネレーターへようこそ。すべてブラウザ内でローカル生成されます！',
    },
  },
]

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validate and normalize a #RGB or #RRGGBB hex color to uppercase #RRGGBB.
 */
export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return null
  if (trimmed.length === 4) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return trimmed.toUpperCase()
}

export function isValidHexColor(value: string): boolean {
  return normalizeHexColor(value) !== null
}

/**
 * Validate an HTTP/HTTPS URL string.
 */
export function validateUrlInput(
  rawUrl: string
): { ok: true; value: string } | { ok: false; error: QrValidationErrorCode } {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { ok: false, error: 'EMPTY_URL' }
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'INVALID_URL' }
    }
    const host = parsed.hostname
    if (!host || (!host.includes('.') && host !== 'localhost')) {
      return { ok: false, error: 'INVALID_URL' }
    }
    return { ok: true, value: trimmed }
  } catch {
    return { ok: false, error: 'INVALID_URL' }
  }
}

/**
 * Escape special characters for ZXing-compatible WIFI QR payloads.
 */
export function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1')
}

/**
 * Format Wi-Fi configuration into standard WIFI:... QR payload.
 */
export function formatWifiPayload(
  wifi: WifiConfig
): { ok: true; payload: string } | { ok: false; error: QrValidationErrorCode } {
  const ssid = wifi.ssid.trim()
  if (!ssid) {
    return { ok: false, error: 'EMPTY_WIFI_SSID' }
  }
  if (wifi.encryption !== 'nopass' && !wifi.password) {
    return { ok: false, error: 'MISSING_WIFI_PASSWORD' }
  }

  const escapedSsid = escapeWifiValue(ssid)
  const parts = [`T:${wifi.encryption}`, `S:${escapedSsid}`]
  if (wifi.encryption !== 'nopass') {
    parts.push(`P:${escapeWifiValue(wifi.password)}`)
  }
  if (wifi.hidden) {
    parts.push('H:true')
  }
  return { ok: true, payload: `WIFI:${parts.join(';')};;` }
}

function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

/**
 * Format contact fields into a standard vCard 3.0 payload.
 */
export function formatVCardPayload(
  vcard: VCardConfig
): { ok: true; payload: string } | { ok: false; error: QrValidationErrorCode } {
  const name = vcard.name.trim()
  const phone = vcard.phone.trim()
  const email = vcard.email.trim()

  if (!name) {
    return { ok: false, error: 'EMPTY_VCARD_NAME' }
  }
  if (email && !EMAIL_RE.test(email)) {
    return { ok: false, error: 'INVALID_EMAIL' }
  }

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(name)}`,
    `N:${escapeVCardValue(name)};;;;`,
  ]
  if (phone) {
    lines.push(`TEL;TYPE=CELL:${escapeVCardValue(phone)}`)
  }
  if (email) {
    lines.push(`EMAIL:${escapeVCardValue(email)}`)
  }
  lines.push('END:VCARD')

  return { ok: true, payload: lines.join('\n') }
}

/**
 * Build and validate the QR payload string for the active content type.
 */
export function buildQrPayload(
  input: QrGeneratorInput
): { ok: true; payload: string } | { ok: false; error: QrValidationErrorCode } {
  switch (input.type) {
    case 'url': {
      const checked = validateUrlInput(input.url)
      if ('error' in checked) return { ok: false, error: checked.error }
      return { ok: true, payload: checked.value }
    }
    case 'text': {
      const trimmed = input.text.trim()
      if (!trimmed) {
        return { ok: false, error: 'EMPTY_TEXT' }
      }
      return { ok: true, payload: input.text }
    }
    case 'wifi':
      return formatWifiPayload(input.wifi)
    case 'vcard':
      return formatVCardPayload(input.vcard)
  }
}

export interface LogoPlaceholderRect {
  padX: number
  padY: number
  padSize: number
  padRadius: number
  boxX: number
  boxY: number
  boxSize: number
  boxRadius: number
}

/**
 * Compute centered rounded-square placeholder geometry in module coordinates.
 */
export function getLogoPlaceholderGeometry(
  moduleCount: number,
  margin: number
): LogoPlaceholderRect {
  const totalModules = moduleCount + margin * 2
  const boxSize = Math.max(3, Math.round(moduleCount * 0.16))
  const padThickness = 0.65
  const padSize = boxSize + padThickness * 2
  const center = totalModules / 2
  return {
    padX: Number((center - padSize / 2).toFixed(3)),
    padY: Number((center - padSize / 2).toFixed(3)),
    padSize: Number(padSize.toFixed(3)),
    padRadius: Number((padSize * 0.22).toFixed(3)),
    boxX: Number((center - boxSize / 2).toFixed(3)),
    boxY: Number((center - boxSize / 2).toFixed(3)),
    boxSize: Number(boxSize.toFixed(3)),
    boxRadius: Number((boxSize * 0.22).toFixed(3)),
  }
}

/**
 * Build a crisp standalone SVG string from a QR module grid.
 */
export function buildQrSvg(params: {
  moduleCount: number
  margin: number
  modules: boolean[]
  size: QrSize
  fgColor: string
  bgColor: string
  includeLogoPlaceholder: boolean
}): string {
  const { moduleCount, margin, modules, size, fgColor, bgColor, includeLogoPlaceholder } = params
  const totalModules = moduleCount + margin * 2

  // Merge horizontally contiguous dark modules into compact SVG path commands.
  const segments: string[] = []
  for (let row = 0; row < moduleCount; row++) {
    let col = 0
    while (col < moduleCount) {
      if (!modules[row * moduleCount + col]) {
        col++
        continue
      }
      const start = col
      while (col < moduleCount && modules[row * moduleCount + col]) {
        col++
      }
      const len = col - start
      segments.push(`M${start + margin} ${row + margin}h${len}v1h-${len}z`)
    }
  }

  let logoMarkup = ''
  if (includeLogoPlaceholder) {
    const geom = getLogoPlaceholderGeometry(moduleCount, margin)
    logoMarkup = [
      `<rect x="${geom.padX}" y="${geom.padY}" width="${geom.padSize}" height="${geom.padSize}" rx="${geom.padRadius}" ry="${geom.padRadius}" fill="${bgColor}"/>`,
      `<rect x="${geom.boxX}" y="${geom.boxY}" width="${geom.boxSize}" height="${geom.boxSize}" rx="${geom.boxRadius}" ry="${geom.boxRadius}" fill="${fgColor}"/>`,
    ].join('')
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${totalModules} ${totalModules}" shape-rendering="crispEdges">`,
    `<rect width="${totalModules}" height="${totalModules}" fill="${bgColor}"/>`,
    `<path fill="${fgColor}" d="${segments.join('')}"/>`,
    logoMarkup,
    `</svg>`,
  ].join('')
}

/**
 * Synchronously encode input into QR matrix + SVG output, or return a validation error.
 */
export function generateQrCode(input: QrGeneratorInput): QrGenerateResult {
  const fgColor = normalizeHexColor(input.fgColor)
  if (!fgColor) {
    return { ok: false, error: 'INVALID_FG_COLOR' }
  }
  const bgColor = normalizeHexColor(input.bgColor)
  if (!bgColor) {
    return { ok: false, error: 'INVALID_BG_COLOR' }
  }

  const payloadRes = buildQrPayload(input)
  if ('error' in payloadRes) {
    return { ok: false, error: payloadRes.error }
  }

  try {
    const qr = QRCode.create(payloadRes.payload, {
      errorCorrectionLevel: input.errorLevel,
    })
    const moduleCount = qr.modules.size
    const margin = QR_MARGIN_MODULES
    const totalModules = moduleCount + margin * 2
    const modules = Array.from(qr.modules.data, bit => bit === 1)

    const svg = buildQrSvg({
      moduleCount,
      margin,
      modules,
      size: input.size,
      fgColor,
      bgColor,
      includeLogoPlaceholder: input.includeLogoPlaceholder,
    })

    return {
      ok: true,
      payload: payloadRes.payload,
      version: qr.version,
      errorLevel: input.errorLevel,
      moduleCount,
      totalModules,
      margin,
      modules,
      size: input.size,
      fgColor,
      bgColor,
      includeLogoPlaceholder: input.includeLogoPlaceholder,
      svg,
    }
  } catch (err) {
    return {
      ok: false,
      error: 'ENCODE_FAILED',
      detail: err instanceof Error ? err.message : String(err),
    }
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

/**
 * Render a QR matrix result onto an HTML5 Canvas at exact pixel dimensions.
 */
export function renderQrToCanvas(
  canvas: HTMLCanvasElement,
  qr: QrMatrixResult
): void {
  const { size, totalModules, moduleCount, margin, modules, fgColor, bgColor, includeLogoPlaceholder } = qr
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, size, size)

  const cellSize = size / totalModules
  ctx.fillStyle = fgColor

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (!modules[row * moduleCount + col]) continue
      const x1 = Math.floor((col + margin) * cellSize)
      const y1 = Math.floor((row + margin) * cellSize)
      const x2 = Math.ceil((col + margin + 1) * cellSize)
      const y2 = Math.ceil((row + margin + 1) * cellSize)
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1)
    }
  }

  if (includeLogoPlaceholder) {
    const geom = getLogoPlaceholderGeometry(moduleCount, margin)
    ctx.fillStyle = bgColor
    drawRoundedRectPath(
      ctx,
      geom.padX * cellSize,
      geom.padY * cellSize,
      geom.padSize * cellSize,
      geom.padSize * cellSize,
      geom.padRadius * cellSize
    )
    ctx.fill()

    ctx.fillStyle = fgColor
    drawRoundedRectPath(
      ctx,
      geom.boxX * cellSize,
      geom.boxY * cellSize,
      geom.boxSize * cellSize,
      geom.boxSize * cellSize,
      geom.boxRadius * cellSize
    )
    ctx.fill()
  }
}
