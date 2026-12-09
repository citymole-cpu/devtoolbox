export type Base64Direction = 'encode' | 'decode'
export type Base64Variant = 'standard' | 'urlSafe'

export interface Base64Sample {
  id: 'chinese' | 'json'
  text: string
}

export const BASE64_SAMPLES: Base64Sample[] = [
  {
    id: 'chinese',
    text: '你好，世界！欢迎使用 DevToolBox Base64 编解码工具 🚀✨',
  },
  {
    id: 'json',
    text: JSON.stringify(
      {
        app: 'DevToolBox',
        module: 'base64-encoder',
        utf8: true,
        features: ['文本编解码', '文件转Base64', 'URL-Safe'],
      },
      null,
      2
    ),
  },
]

export type Base64ErrorCode =
  | 'INVALID_CHARACTERS'
  | 'URL_SAFE_CHAR_IN_STANDARD'
  | 'STANDARD_CHAR_IN_URL_SAFE'
  | 'INVALID_LENGTH'
  | 'INVALID_PADDING'
  | 'INVALID_DATA_URI'
  | 'INVALID_UTF8'

export class Base64Error extends Error {
  readonly code: Base64ErrorCode

  constructor(code: Base64ErrorCode, message: string) {
    super(message)
    this.name = 'Base64Error'
    this.code = code
  }
}

const CHUNK_SIZE = 0x8000

const MIME_TO_EXT: Record<string, string> = {
  'text/plain': 'txt',
  'text/html': 'html',
  'text/css': 'css',
  'text/csv': 'csv',
  'text/markdown': 'md',
  'application/json': 'json',
  'application/xml': 'xml',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'application/gzip': 'gz',
  'application/octet-stream': 'bin',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'video/mp4': 'mp4',
  'font/woff2': 'woff2',
}

/**
 * Encode raw bytes to standard or URL-safe Base64 (no padding when urlSafe=true).
 */
export function encodeBytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  if (bytes.length === 0) return ''

  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE)
    binary += String.fromCharCode(...chunk)
  }

  let base64 = btoa(binary)
  if (urlSafe) {
    base64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return base64
}

/**
 * Encode UTF-8 string to Base64 using TextEncoder.
 */
export function encodeTextToBase64(text: string, urlSafe = false): string {
  if (!text) return ''
  const bytes = new TextEncoder().encode(text)
  return encodeBytesToBase64(bytes, urlSafe)
}

export interface ParsedDataUri {
  isDataUri: boolean
  mimeType: string | null
  payload: string
}

/**
 * Extract Base64 payload and optional MIME type from a Data URI string.
 */
export function extractDataUriPayload(raw: string): ParsedDataUri {
  const trimmed = raw.trim()
  if (!/^data:/i.test(trimmed)) {
    return { isDataUri: false, mimeType: null, payload: trimmed }
  }

  const commaIndex = trimmed.indexOf(',')
  if (commaIndex === -1) {
    throw new Base64Error('INVALID_DATA_URI', 'Invalid Data URI: missing comma separator.')
  }

  const header = trimmed.slice(5, commaIndex)
  const payload = trimmed.slice(commaIndex + 1)

  if (!/;base64$/i.test(header) && !/^base64$/i.test(header)) {
    throw new Base64Error('INVALID_DATA_URI', 'Invalid Data URI: missing ;base64 marker.')
  }

  const mediaPart = header.replace(/;?base64$/i, '').split(';')[0].trim()
  return {
    isDataUri: true,
    mimeType: mediaPart || 'application/octet-stream',
    payload,
  }
}

export interface DecodeBytesOptions {
  urlSafe?: boolean
  allowDataUri?: boolean
}

export interface DecodeBytesResult {
  bytes: Uint8Array
  mimeType: string | null
}

/**
 * Decode standard or URL-safe Base64 (and optionally Data URI) into raw bytes.
 */
export function decodeBase64ToBytes(
  input: string,
  options: DecodeBytesOptions = {}
): DecodeBytesResult {
  const { urlSafe = false, allowDataUri = false } = options
  const trimmed = input.trim()
  if (!trimmed) {
    return { bytes: new Uint8Array(0), mimeType: null }
  }

  let mimeType: string | null = null
  let payload = trimmed

  if (/^data:/i.test(trimmed)) {
    if (!allowDataUri) {
      // Allow stripping data URI only when allowDataUri is true; in strict text decode, treat ':' as invalid
      throw new Base64Error('INVALID_CHARACTERS', 'Data URI prefix is not valid plain Base64.')
    }
    const parsed = extractDataUriPayload(trimmed)
    mimeType = parsed.mimeType
    payload = parsed.payload
  }

  // Strip line breaks allowed in MIME-wrapped Base64
  const cleaned = payload.replace(/[\r\n]/g, '')
  if (!cleaned) {
    return { bytes: new Uint8Array(0), mimeType }
  }

  if (urlSafe) {
    if (/[+/]/.test(cleaned)) {
      throw new Base64Error(
        'STANDARD_CHAR_IN_URL_SAFE',
        'Standard Base64 characters (+ or /) found in URL-safe mode.'
      )
    }
    if (!/^[A-Za-z0-9_-]*={0,2}$/.test(cleaned) && !/^[A-Za-z0-9_=-]*$/.test(cleaned)) {
      throw new Base64Error(
        'INVALID_CHARACTERS',
        'Input contains invalid URL-safe Base64 characters.'
      )
    }
  } else {
    if (/[-_]/.test(cleaned)) {
      throw new Base64Error(
        'URL_SAFE_CHAR_IN_STANDARD',
        'URL-safe characters (- or _) found. Switch to URL-safe mode to decode.'
      )
    }
    if (!/^[A-Za-z0-9+/=]*$/.test(cleaned)) {
      throw new Base64Error('INVALID_CHARACTERS', 'Input contains invalid Base64 characters.')
    }
  }

  const eqIdx = cleaned.indexOf('=')
  if (eqIdx !== -1 && !/^={1,2}$/.test(cleaned.slice(eqIdx))) {
    throw new Base64Error(
      'INVALID_PADDING',
      'Base64 padding (=) can only appear at the end (at most two "=").'
    )
  }

  const unpaddedLen = eqIdx === -1 ? cleaned.length : eqIdx
  if (unpaddedLen % 4 === 1) {
    throw new Base64Error('INVALID_LENGTH', 'Invalid Base64 string length.')
  }

  if (!urlSafe && cleaned.length % 4 !== 0) {
    throw new Base64Error(
      'INVALID_LENGTH',
      'Standard Base64 length must be a multiple of 4 (check missing "=" padding).'
    )
  }

  let normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/')
  const remainder = normalized.length % 4
  if (remainder !== 0) {
    normalized += '='.repeat(4 - remainder)
  }

  let binary: string
  try {
    binary = atob(normalized)
  } catch {
    throw new Base64Error('INVALID_CHARACTERS', 'Failed to decode Base64 string.')
  }

  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  return { bytes, mimeType }
}

/**
 * Decode Base64 to UTF-8 text using TextDecoder with fatal validation.
 */
export function decodeBase64ToText(input: string, urlSafe = false): string {
  const { bytes } = decodeBase64ToBytes(input, { urlSafe, allowDataUri: false })
  if (bytes.length === 0) return ''

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Base64Error(
      'INVALID_UTF8',
      'Decoded bytes are not valid UTF-8 text (try File Mode to download binary).'
    )
  }
}

/**
 * Build a standard RFC 2397 Data URI for a file.
 */
export function buildDataUri(bytes: Uint8Array, mimeType?: string): string {
  const safeMime = mimeType && mimeType.trim() ? mimeType.trim() : 'application/octet-stream'
  const base64 = encodeBytesToBase64(bytes, false)
  return `data:${safeMime};base64,${base64}`
}

/**
 * Infer a reasonable filename extension from MIME type or magic bytes.
 */
export function inferExtension(bytes: Uint8Array, mimeType?: string | null): string {
  if (mimeType) {
    const normalized = mimeType.toLowerCase().split(';')[0].trim()
    if (MIME_TO_EXT[normalized]) return MIME_TO_EXT[normalized]
  }

  if (bytes.length >= 4) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return 'png'
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'jpg'
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
      return 'gif'
    }
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
      return 'pdf'
    }
    if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
      return 'zip'
    }
  }

  return 'bin'
}

export function getUtf8ByteLength(text: string): number {
  if (!text) return 0
  return new TextEncoder().encode(text).length
}

export function formatByteSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1)
  return `${parseFloat((bytes / Math.pow(k, idx)).toFixed(2))} ${units[idx]}`
}
