export type SupportedImageMime =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/gif'
  | 'image/svg+xml'

export type ImageValidationErrorCode = 'EMPTY_FILE' | 'UNSUPPORTED_TYPE'
export type ImageValidationWarningCode = 'LARGE_FILE'

export type Base64ParseErrorCode = 'EMPTY_INPUT' | 'NON_IMAGE_DATA_URI' | 'INVALID_BASE64'

export interface FileLikeInput {
  name: string
  type?: string
  size: number
}

export interface ImageValidationResult {
  valid: boolean
  mimeType: SupportedImageMime | null
  errorCode: ImageValidationErrorCode | null
  warningCode: ImageValidationWarningCode | null
  isLargeFile: boolean
}

export interface OutputFormatOptions {
  alt?: string
  width?: number | null
  height?: number | null
  includeDimensions?: boolean
}

export interface Base64OutputFormats {
  rawBase64: string
  dataUri: string
  htmlImg: string
  cssBackground: string
}

export interface SizeMetrics {
  originalBytes: number
  rawBase64Length: number
  dataUriLength: number
  expansionBytes: number
  expansionPercent: number
  dataUriExpansionPercent: number
  ratio: number
}

export interface ParsedImageDataUri {
  valid: boolean
  mimeType: string | null
  rawBase64: string
  dataUri: string
  estimatedBytes: number
  errorCode: Base64ParseErrorCode | null
}

export interface ImagePreset {
  id: string
  name: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  fileName: string
  mimeType: SupportedImageMime
  width: number
  height: number
  dataUri: string
  sizeBytes: number
}

export const LARGE_FILE_WARNING_BYTES = 5 * 1024 * 1024 // 5 MB

export const SUPPORTED_IMAGE_MIME_TYPES: readonly SupportedImageMime[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const

const EXTENSION_TO_MIME: Record<string, SupportedImageMime> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
}

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/avif': 'avif',
}

/**
 * 规范化 MIME 类型（兼容 image/jpg 等常见别名）
 */
export function normalizeImageMime(mime?: string | null): SupportedImageMime | null {
  if (!mime) return null
  const normalized = mime.trim().toLowerCase()
  if (normalized === 'image/jpg') return 'image/jpeg'
  if ((SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(normalized)) {
    return normalized as SupportedImageMime
  }
  return null
}

/**
 * 根据文件名扩展名推断受支持的图片 MIME
 */
export function inferImageMimeFromFileName(fileName: string): SupportedImageMime | null {
  const trimmed = fileName.trim()
  const dotIndex = trimmed.lastIndexOf('.')
  if (dotIndex < 0 || dotIndex === trimmed.length - 1) return null
  const ext = trimmed.slice(dotIndex + 1).toLowerCase()
  return EXTENSION_TO_MIME[ext] ?? null
}

/**
 * 校验待转换的本地图片文件（支持 PNG / JPEG / WebP / GIF / SVG）
 * 超过 5MB 时返回警告标志，但不阻止本地转换。
 */
export function validateImageFile(file: FileLikeInput): ImageValidationResult {
  if (!file || typeof file.size !== 'number' || !Number.isFinite(file.size) || file.size <= 0) {
    return {
      valid: false,
      mimeType: null,
      errorCode: 'EMPTY_FILE',
      warningCode: null,
      isLargeFile: false,
    }
  }

  const mimeFromType = normalizeImageMime(file.type)
  const mimeFromName = inferImageMimeFromFileName(file.name || '')

  // 如果浏览器给出了明确的非图片 MIME（如 text/plain、application/pdf），即便改后缀也要拒绝
  if (file.type && file.type.trim() !== '' && !mimeFromType) {
    return {
      valid: false,
      mimeType: null,
      errorCode: 'UNSUPPORTED_TYPE',
      warningCode: null,
      isLargeFile: false,
    }
  }

  const resolvedMime = mimeFromType ?? mimeFromName
  if (!resolvedMime) {
    return {
      valid: false,
      mimeType: null,
      errorCode: 'UNSUPPORTED_TYPE',
      warningCode: null,
      isLargeFile: false,
    }
  }

  const isLargeFile = file.size > LARGE_FILE_WARNING_BYTES

  return {
    valid: true,
    mimeType: resolvedMime,
    errorCode: null,
    warningCode: isLargeFile ? 'LARGE_FILE' : null,
    isLargeFile,
  }
}

/**
 * UTF-8 字符串安全编码为 Base64（兼容浏览器与 Node 环境）
 */
export function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  if (typeof btoa === 'function') {
    return btoa(binary)
  }
  // Node.js fallback
  return Buffer.from(bytes).toString('base64')
}

/**
 * 从 Data URI 提取纯 Base64 字符串；若为非 base64 的 SVG Data URI 则转为 Base64。
 */
export function extractRawBase64(dataUri: string): string {
  const trimmed = dataUri.trim()
  const base64Marker = ';base64,'
  const idx = trimmed.indexOf(base64Marker)
  if (idx !== -1) {
    return trimmed.slice(idx + base64Marker.length).replace(/\s+/g, '')
  }
  if (/^data:image\/svg\+xml/i.test(trimmed)) {
    const commaIdx = trimmed.indexOf(',')
    if (commaIdx !== -1) {
      const payload = trimmed.slice(commaIdx + 1)
      try {
        return encodeUtf8ToBase64(decodeURIComponent(payload))
      } catch {
        return encodeUtf8ToBase64(payload)
      }
    }
  }
  return trimmed.replace(/\s+/g, '')
}

/**
 * 转义 HTML 属性值中的特殊字符
 */
export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * 生成 4 种常用输出格式：纯 Base64、Data URI、HTML <img>、CSS background-image
 */
export function buildOutputFormats(
  dataUri: string,
  options: OutputFormatOptions = {},
): Base64OutputFormats {
  const normalizedDataUri = dataUri.trim()
  const rawBase64 = extractRawBase64(normalizedDataUri)
  const safeAlt = escapeHtmlAttribute((options.alt ?? 'image').trim() || 'image')

  const dimAttrs: string[] = []
  if (options.includeDimensions && options.width && options.width > 0) {
    dimAttrs.push(`width="${Math.round(options.width)}"`)
  }
  if (options.includeDimensions && options.height && options.height > 0) {
    dimAttrs.push(`height="${Math.round(options.height)}"`)
  }
  const dimSuffix = dimAttrs.length > 0 ? ` ${dimAttrs.join(' ')}` : ''

  const htmlImg = `<img src="${normalizedDataUri}" alt="${safeAlt}"${dimSuffix} />`
  const cssBackground = `background-image: url("${normalizedDataUri}");`

  return {
    rawBase64,
    dataUri: normalizedDataUri,
    htmlImg,
    cssBackground,
  }
}

/**
 * 根据纯 Base64 字符串估算原始字节数
 */
export function estimateDecodedBytes(rawBase64: string): number {
  const cleaned = rawBase64.replace(/\s+/g, '')
  if (!cleaned) return 0
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding)
}

/**
 * 计算原图大小、Base64 长度与体积膨胀比例
 */
export function calculateSizeMetrics(
  originalBytes: number,
  rawBase64Length: number,
  dataUriLength: number,
): SizeMetrics {
  const safeOriginal = Number.isFinite(originalBytes) && originalBytes > 0 ? originalBytes : 0
  const safeRawLen = Number.isFinite(rawBase64Length) && rawBase64Length > 0 ? rawBase64Length : 0
  const safeUriLen = Number.isFinite(dataUriLength) && dataUriLength > 0 ? dataUriLength : 0

  if (safeOriginal === 0) {
    return {
      originalBytes: 0,
      rawBase64Length: safeRawLen,
      dataUriLength: safeUriLen,
      expansionBytes: safeRawLen,
      expansionPercent: 0,
      dataUriExpansionPercent: 0,
      ratio: 0,
    }
  }

  const expansionBytes = safeRawLen - safeOriginal
  const expansionPercent = Number((((safeRawLen - safeOriginal) / safeOriginal) * 100).toFixed(1))
  const dataUriExpansionPercent = Number(
    (((safeUriLen - safeOriginal) / safeOriginal) * 100).toFixed(1),
  )
  const ratio = Number((safeRawLen / safeOriginal).toFixed(2))

  return {
    originalBytes: safeOriginal,
    rawBase64Length: safeRawLen,
    dataUriLength: safeUriLen,
    expansionBytes,
    expansionPercent,
    dataUriExpansionPercent,
    ratio,
  }
}

/**
 * 通过 Base64 文件头魔数推断图片 MIME 类型
 */
export function detectImageMimeFromBase64(rawBase64: string): string {
  const cleaned = rawBase64.replace(/\s+/g, '')
  if (cleaned.startsWith('iVBORw0KGgo')) return 'image/png'
  if (cleaned.startsWith('/9j/')) return 'image/jpeg'
  if (cleaned.startsWith('R0lGOD')) return 'image/gif'
  if (cleaned.startsWith('UklGR')) return 'image/webp'
  if (cleaned.startsWith('PHN2Zy') || cleaned.startsWith('PD94bW')) return 'image/svg+xml'
  if (cleaned.startsWith('Qk')) return 'image/bmp'
  return 'image/png'
}

/**
 * 校验并解析用户粘贴的 Base64 或图片 Data URI（用于 Base64 ➔ 图片预览与下载）
 */
export function parseImageBase64Input(input: string): ParsedImageDataUri {
  const trimmed = input.trim()
  if (!trimmed) {
    return {
      valid: false,
      mimeType: null,
      rawBase64: '',
      dataUri: '',
      estimatedBytes: 0,
      errorCode: 'EMPTY_INPUT',
    }
  }

  let mimeType: string
  let rawBase64: string

  if (/^data:/i.test(trimmed)) {
    const match = trimmed.match(/^data:([^;,]+)(?:;[^,]*)?;base64,([\s\S]+)$/i)
    if (!match) {
      // 检查是否是未带 base64 的 image/svg+xml Data URI
      const svgMatch = trimmed.match(/^data:(image\/svg\+xml)(?:;[^,]*)?,([\s\S]+)$/i)
      if (svgMatch) {
        const rawSvg = svgMatch[2]
        let decodedSvg = rawSvg
        try {
          decodedSvg = decodeURIComponent(rawSvg)
        } catch {
          decodedSvg = rawSvg
        }
        const encoded = encodeUtf8ToBase64(decodedSvg)
        return {
          valid: true,
          mimeType: 'image/svg+xml',
          rawBase64: encoded,
          dataUri: `data:image/svg+xml;base64,${encoded}`,
          estimatedBytes: estimateDecodedBytes(encoded),
          errorCode: null,
        }
      }
      return {
        valid: false,
        mimeType: null,
        rawBase64: '',
        dataUri: '',
        estimatedBytes: 0,
        errorCode: /^data:image\//i.test(trimmed) ? 'INVALID_BASE64' : 'NON_IMAGE_DATA_URI',
      }
    }

    mimeType = match[1].trim().toLowerCase()
    if (!mimeType.startsWith('image/')) {
      return {
        valid: false,
        mimeType: null,
        rawBase64: '',
        dataUri: '',
        estimatedBytes: 0,
        errorCode: 'NON_IMAGE_DATA_URI',
      }
    }
    rawBase64 = match[2].replace(/\s+/g, '')
  } else {
    rawBase64 = trimmed.replace(/\s+/g, '')
    mimeType = detectImageMimeFromBase64(rawBase64)
  }

  // 校验标准 Base64 字符集与长度
  if (
    rawBase64.length < 4 ||
    rawBase64.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(rawBase64)
  ) {
    return {
      valid: false,
      mimeType: null,
      rawBase64: '',
      dataUri: '',
      estimatedBytes: 0,
      errorCode: 'INVALID_BASE64',
    }
  }

  const dataUri = `data:${mimeType};base64,${rawBase64}`
  return {
    valid: true,
    mimeType,
    rawBase64,
    dataUri,
    estimatedBytes: estimateDecodedBytes(rawBase64),
    errorCode: null,
  }
}

/**
 * 根据 MIME 返回下载文件扩展名
 */
export function getExtensionFromMime(mime?: string | null): string {
  if (!mime) return 'png'
  return MIME_TO_EXTENSION[mime.trim().toLowerCase()] ?? 'png'
}

/**
 * 格式化字节数展示
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const SAMPLE_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#8b5cf6"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g)"/><path d="M36 44h56v12H36zm0 20h40v12H36zm0 20h56v12H36z" fill="#fff" opacity="0.95"/></svg>`

const SAMPLE_BADGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="64" viewBox="0 0 240 64"><rect width="240" height="64" rx="14" fill="#0f172a"/><circle cx="34" cy="32" r="14" fill="#10b981"/><path d="M28 32l4 4 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="62" y="38" fill="#f8fafc" font-family="Inter, sans-serif" font-size="18" font-weight="600">Local Base64 OK</text></svg>`

// 真实 1x1 蓝色 PNG（68 bytes）
const SAMPLE_PIXEL_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

function createSvgPreset(
  id: string,
  name: Record<'zh-CN' | 'en-US' | 'ja-JP', string>,
  fileName: string,
  width: number,
  height: number,
  svgContent: string,
): ImagePreset {
  const base64 = encodeUtf8ToBase64(svgContent)
  const sizeBytes = new TextEncoder().encode(svgContent).length
  return {
    id,
    name,
    fileName,
    mimeType: 'image/svg+xml',
    width,
    height,
    dataUri: `data:image/svg+xml;base64,${base64}`,
    sizeBytes,
  }
}

export const IMAGE_PRESETS: readonly ImagePreset[] = [
  createSvgPreset(
    'app-icon',
    {
      'zh-CN': '示例：渐变图标 (SVG)',
      'en-US': 'Sample: Gradient Icon (SVG)',
      'ja-JP': 'サンプル：グラデーションアイコン (SVG)',
    },
    'devtoolbox-icon.svg',
    128,
    128,
    SAMPLE_ICON_SVG,
  ),
  createSvgPreset(
    'status-badge',
    {
      'zh-CN': '示例：状态徽章 (SVG)',
      'en-US': 'Sample: Status Badge (SVG)',
      'ja-JP': 'サンプル：ステータスバッジ (SVG)',
    },
    'status-badge.svg',
    240,
    64,
    SAMPLE_BADGE_SVG,
  ),
  {
    id: 'tiny-png',
    name: {
      'zh-CN': '示例：1×1 占位 PNG',
      'en-US': 'Sample: 1×1 Pixel PNG',
      'ja-JP': 'サンプル：1×1 ピクセル PNG',
    },
    fileName: 'pixel-1x1.png',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    dataUri: `data:image/png;base64,${SAMPLE_PIXEL_PNG_BASE64}`,
    sizeBytes: estimateDecodedBytes(SAMPLE_PIXEL_PNG_BASE64),
  },
] as const
