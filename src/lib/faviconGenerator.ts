export type FaviconSizeValue = 16 | 32 | 48 | 180 | 192 | 512

export type FaviconCategory = 'browser' | 'apple' | 'pwa'

export type SquareFitMode = 'cover' | 'contain'

export type FaviconLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export type FaviconErrorCode =
  | 'INVALID_SOURCE_DIMENSIONS'
  | 'INVALID_TARGET_SIZE'
  | 'INVALID_PADDING'
  | 'INVALID_BORDER_RADIUS'
  | 'INVALID_COLOR'
  | 'EMPTY_TEXT'
  | 'TEXT_TOO_LONG'
  | 'INVALID_PATH_PREFIX'
  | 'INVALID_APP_NAME'
  | 'INVALID_ICO_INPUT'

export interface FaviconValidationError {
  ok: false
  code: FaviconErrorCode
  message: string
}

export interface FaviconSizeSpec {
  size: FaviconSizeValue
  filename: string
  category: FaviconCategory
  rel: 'icon' | 'apple-touch-icon' | 'manifest'
  includeInIco: boolean
  labels: Record<FaviconLanguage, string>
  usages: Record<FaviconLanguage, string>
}

export const FAVICON_SIZES: readonly FaviconSizeSpec[] = [
  {
    size: 16,
    filename: 'favicon-16x16.png',
    category: 'browser',
    rel: 'icon',
    includeInIco: true,
    labels: {
      'zh-CN': '浏览器标签（标准）',
      'en-US': 'Browser Tab (Standard)',
      'ja-JP': 'ブラウザタブ（標準）',
    },
    usages: {
      'zh-CN': '桌面浏览器标签页、书签栏与地址栏基础图标',
      'en-US': 'Desktop browser tabs, bookmarks bar, and address bar',
      'ja-JP': 'デスクトップブラウザのタブ・ブックマークバー用',
    },
  },
  {
    size: 32,
    filename: 'favicon-32x32.png',
    category: 'browser',
    rel: 'icon',
    includeInIco: true,
    labels: {
      'zh-CN': '浏览器标签（高分屏）',
      'en-US': 'Browser Tab (Retina)',
      'ja-JP': 'ブラウザタブ（高解像度）',
    },
    usages: {
      'zh-CN': '高分屏（Retina/HiDPI）标签页与任务栏快捷方式',
      'en-US': 'Retina/HiDPI browser tabs and taskbar shortcuts',
      'ja-JP': 'Retina/HiDPI タブ・タスクバーショートカット用',
    },
  },
  {
    size: 48,
    filename: 'favicon-48x48.png',
    category: 'browser',
    rel: 'icon',
    includeInIco: true,
    labels: {
      'zh-CN': '搜索结果与桌面图标',
      'en-US': 'Search & Desktop Icon',
      'ja-JP': '検索結果・デスクトップ',
    },
    usages: {
      'zh-CN': '搜索引擎结果页（Google 等建议 48px 倍数）与 Windows 快捷方式',
      'en-US': 'Search engine results (Google recommends multiples of 48px) and Windows shortcuts',
      'ja-JP': '検索結果（Google 推奨 48px の倍数）および Windows ショートカット用',
    },
  },
  {
    size: 180,
    filename: 'apple-touch-icon.png',
    category: 'apple',
    rel: 'apple-touch-icon',
    includeInIco: false,
    labels: {
      'zh-CN': 'Apple Touch Icon',
      'en-US': 'Apple Touch Icon',
      'ja-JP': 'Apple Touch Icon',
    },
    usages: {
      'zh-CN': 'iOS / iPadOS Safari「添加到主屏幕」图标（建议不透明背景）',
      'en-US': 'iOS / iPadOS Safari "Add to Home Screen" icon (opaque background recommended)',
      'ja-JP': 'iOS / iPadOS Safari「ホーム画面に追加」用（不透明背景推奨）',
    },
  },
  {
    size: 192,
    filename: 'android-chrome-192x192.png',
    category: 'pwa',
    rel: 'manifest',
    includeInIco: false,
    labels: {
      'zh-CN': 'Android / PWA 标准图标',
      'en-US': 'Android / PWA Standard',
      'ja-JP': 'Android / PWA 標準',
    },
    usages: {
      'zh-CN': 'Android Chrome 主屏幕快捷方式与 site.webmanifest 图标',
      'en-US': 'Android Chrome home screen shortcut and site.webmanifest icon',
      'ja-JP': 'Android Chrome ホーム画面・site.webmanifest 用',
    },
  },
  {
    size: 512,
    filename: 'android-chrome-512x512.png',
    category: 'pwa',
    rel: 'manifest',
    includeInIco: false,
    labels: {
      'zh-CN': 'Android / PWA 启动图',
      'en-US': 'Android / PWA Splash',
      'ja-JP': 'Android / PWA スプラッシュ',
    },
    usages: {
      'zh-CN': 'PWA 安装启动画面（Splash Screen）与应用商店高清展示',
      'en-US': 'PWA install splash screen and high-resolution app launcher display',
      'ja-JP': 'PWA 起動画面（スプラッシュ）および高解像度アイコン用',
    },
  },
] as const

export const ALLOWED_FAVICON_SIZES: readonly FaviconSizeValue[] = FAVICON_SIZES.map(
  s => s.size
)

export const MIN_PADDING_PERCENT = 0
export const MAX_PADDING_PERCENT = 35
export const MIN_BORDER_RADIUS_PERCENT = 0
export const MAX_BORDER_RADIUS_PERCENT = 50
export const MAX_TEXT_GRAPHEMES = 2

export interface FaviconPreset {
  id: string
  text: string
  bgColor: string
  textColor: string
  borderRadiusPercent: number
  paddingPercent: number
  fontWeight: '600' | '700' | '800'
  appName: string
  labels: Record<FaviconLanguage, string>
}

export const FAVICON_PRESETS: readonly FaviconPreset[] = [
  {
    id: 'devtoolbox-dt',
    text: 'DT',
    bgColor: '#2563EB',
    textColor: '#FFFFFF',
    borderRadiusPercent: 22,
    paddingPercent: 8,
    fontWeight: '800',
    appName: 'DevToolBox',
    labels: {
      'zh-CN': '字母徽标 DT',
      'en-US': 'Monogram DT',
      'ja-JP': 'モノグラム DT',
    },
  },
  {
    id: 'rocket-emoji',
    text: '🚀',
    bgColor: '#0F172A',
    textColor: '#FFFFFF',
    borderRadiusPercent: 24,
    paddingPercent: 10,
    fontWeight: '700',
    appName: 'LaunchPad',
    labels: {
      'zh-CN': '火箭 Emoji',
      'en-US': 'Rocket Emoji',
      'ja-JP': 'ロケット絵文字',
    },
  },
  {
    id: 'bolt-amber',
    text: '⚡',
    bgColor: '#F59E0B',
    textColor: '#111827',
    borderRadiusPercent: 50,
    paddingPercent: 12,
    fontWeight: '700',
    appName: 'FastApp',
    labels: {
      'zh-CN': '圆形闪电',
      'en-US': 'Circle Bolt',
      'ja-JP': '丸型ライトニング',
    },
  },
  {
    id: 'hanzi-minimal',
    text: '工',
    bgColor: '#059669',
    textColor: '#FFFFFF',
    borderRadiusPercent: 18,
    paddingPercent: 10,
    fontWeight: '700',
    appName: '工具站',
    labels: {
      'zh-CN': '汉字单字',
      'en-US': 'CJK Character',
      'ja-JP': '漢字一文字',
    },
  },
] as const

export interface SquareDrawRect {
  ok: true
  targetSize: number
  safeInset: number
  safeSize: number
  sx: number
  sy: number
  sw: number
  sh: number
  dx: number
  dy: number
  dw: number
  dh: number
  borderRadiusPx: number
}

export type SquareDrawRectResult = SquareDrawRect | FaviconValidationError

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function normalizeHexColor(
  input: string,
  allowTransparent = false
): { ok: true; value: string } | FaviconValidationError {
  const trimmed = input.trim()
  if (allowTransparent && trimmed.toLowerCase() === 'transparent') {
    return { ok: true, value: 'transparent' }
  }
  if (!HEX_COLOR_RE.test(trimmed)) {
    return {
      ok: false,
      code: 'INVALID_COLOR',
      message: `Invalid hex color: "${input}". Expected #RGB or #RRGGBB${allowTransparent ? ' or transparent' : ''}.`,
    }
  }
  if (trimmed.length === 4) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return { ok: true, value: `#${r}${r}${g}${g}${b}${b}`.toUpperCase() }
  }
  return { ok: true, value: trimmed.toUpperCase() }
}

export function isFaviconError(
  result: { ok: boolean }
): result is FaviconValidationError {
  return result.ok === false
}

export function splitGraphemes(input: string): string[] {
  const trimmed = input.trim()
  if (!trimmed) return []

  const intlWithSegmenter = Intl as unknown as {
    Segmenter?: new (
      locale?: string,
      options?: { granularity: 'grapheme' }
    ) => { segment: (text: string) => Iterable<{ segment: string }> }
  }

  if (typeof Intl !== 'undefined' && typeof intlWithSegmenter.Segmenter === 'function') {
    const segmenter = new intlWithSegmenter.Segmenter('en', { granularity: 'grapheme' })
    return Array.from(segmenter.segment(trimmed), s => s.segment)
  }

  return Array.from(trimmed)
}

export function validateTextGlyph(
  input: string
): { ok: true; text: string; graphemeCount: number } | FaviconValidationError {
  const graphemes = splitGraphemes(input)
  if (graphemes.length === 0) {
    return {
      ok: false,
      code: 'EMPTY_TEXT',
      message: 'Icon text cannot be empty. Enter 1–2 characters or an Emoji.',
    }
  }
  if (graphemes.length > MAX_TEXT_GRAPHEMES) {
    return {
      ok: false,
      code: 'TEXT_TOO_LONG',
      message: `Icon text must be at most ${MAX_TEXT_GRAPHEMES} characters/Emoji (got ${graphemes.length}).`,
    }
  }
  return {
    ok: true,
    text: graphemes.join(''),
    graphemeCount: graphemes.length,
  }
}

export function computeSquareDrawRect(params: {
  sourceWidth: number
  sourceHeight: number
  targetSize: number
  fitMode: SquareFitMode
  paddingPercent?: number
  borderRadiusPercent?: number
}): SquareDrawRectResult {
  const {
    sourceWidth,
    sourceHeight,
    targetSize,
    fitMode,
    paddingPercent = 0,
    borderRadiusPercent = 0,
  } = params

  if (
    !Number.isFinite(sourceWidth) ||
    !Number.isFinite(sourceHeight) ||
    sourceWidth <= 0 ||
    sourceHeight <= 0
  ) {
    return {
      ok: false,
      code: 'INVALID_SOURCE_DIMENSIONS',
      message: 'Source image width and height must be positive finite numbers.',
    }
  }

  if (!Number.isFinite(targetSize) || targetSize <= 0 || !Number.isInteger(targetSize)) {
    return {
      ok: false,
      code: 'INVALID_TARGET_SIZE',
      message: 'Target icon size must be a positive integer.',
    }
  }

  if (
    !Number.isFinite(paddingPercent) ||
    paddingPercent < MIN_PADDING_PERCENT ||
    paddingPercent > MAX_PADDING_PERCENT
  ) {
    return {
      ok: false,
      code: 'INVALID_PADDING',
      message: `Safe-area padding must be between ${MIN_PADDING_PERCENT}% and ${MAX_PADDING_PERCENT}%.`,
    }
  }

  if (
    !Number.isFinite(borderRadiusPercent) ||
    borderRadiusPercent < MIN_BORDER_RADIUS_PERCENT ||
    borderRadiusPercent > MAX_BORDER_RADIUS_PERCENT
  ) {
    return {
      ok: false,
      code: 'INVALID_BORDER_RADIUS',
      message: `Border radius must be between ${MIN_BORDER_RADIUS_PERCENT}% and ${MAX_BORDER_RADIUS_PERCENT}%.`,
    }
  }

  const safeInset = (targetSize * paddingPercent) / 100
  const safeSize = targetSize - safeInset * 2
  const borderRadiusPx = (targetSize * borderRadiusPercent) / 100

  if (fitMode === 'cover') {
    const cropSide = Math.min(sourceWidth, sourceHeight)
    const sx = (sourceWidth - cropSide) / 2
    const sy = (sourceHeight - cropSide) / 2
    return {
      ok: true,
      targetSize,
      safeInset,
      safeSize,
      sx,
      sy,
      sw: cropSide,
      sh: cropSide,
      dx: safeInset,
      dy: safeInset,
      dw: safeSize,
      dh: safeSize,
      borderRadiusPx,
    }
  }

  const scale = Math.min(safeSize / sourceWidth, safeSize / sourceHeight)
  const dw = sourceWidth * scale
  const dh = sourceHeight * scale
  const dx = safeInset + (safeSize - dw) / 2
  const dy = safeInset + (safeSize - dh) / 2

  return {
    ok: true,
    targetSize,
    safeInset,
    safeSize,
    sx: 0,
    sy: 0,
    sw: sourceWidth,
    sh: sourceHeight,
    dx,
    dy,
    dw,
    dh,
    borderRadiusPx,
  }
}

export function normalizePathPrefix(
  prefix: string
): { ok: true; value: string } | FaviconValidationError {
  const trimmed = prefix.trim()
  if (!trimmed) {
    return { ok: true, value: '/' }
  }
  if (/[\s<>"'`\\]/.test(trimmed)) {
    return {
      ok: false,
      code: 'INVALID_PATH_PREFIX',
      message: 'Path prefix cannot contain whitespace, quotes, backslashes, or angle brackets.',
    }
  }
  if (/^(?:javascript|data|vbscript):/i.test(trimmed)) {
    return {
      ok: false,
      code: 'INVALID_PATH_PREFIX',
      message: 'Path prefix must be a relative path or http(s) URL.',
    }
  }
  const withTrailing = trimmed.endsWith('/') ? trimmed : `${trimmed}/`
  return { ok: true, value: withTrailing }
}

export interface FaviconHtmlOptions {
  pathPrefix?: string
  themeColor?: string
  includeIco?: boolean
  includeManifest?: boolean
  sizes?: readonly FaviconSizeValue[]
}

export function generateFaviconHtml(
  options: FaviconHtmlOptions = {}
): { ok: true; html: string } | FaviconValidationError {
  const prefixRes = normalizePathPrefix(options.pathPrefix ?? '/')
  if (isFaviconError(prefixRes)) return prefixRes

  const themeRes = normalizeHexColor(options.themeColor ?? '#2563EB', false)
  if (isFaviconError(themeRes)) return themeRes

  const includeIco = options.includeIco ?? true
  const includeManifest = options.includeManifest ?? true
  const selected = new Set<FaviconSizeValue>(options.sizes ?? ALLOWED_FAVICON_SIZES)

  for (const s of selected) {
    if (!ALLOWED_FAVICON_SIZES.includes(s)) {
      return {
        ok: false,
        code: 'INVALID_TARGET_SIZE',
        message: `Unsupported favicon size: ${s}.`,
      }
    }
  }

  const base = prefixRes.value
  const lines: string[] = []

  if (includeIco) {
    lines.push(`<link rel="icon" href="${base}favicon.ico" sizes="any" />`)
  }
  if (selected.has(16)) {
    lines.push(`<link rel="icon" type="image/png" sizes="16x16" href="${base}favicon-16x16.png" />`)
  }
  if (selected.has(32)) {
    lines.push(`<link rel="icon" type="image/png" sizes="32x32" href="${base}favicon-32x32.png" />`)
  }
  if (selected.has(48)) {
    lines.push(`<link rel="icon" type="image/png" sizes="48x48" href="${base}favicon-48x48.png" />`)
  }
  if (selected.has(180)) {
    lines.push(`<link rel="apple-touch-icon" sizes="180x180" href="${base}apple-touch-icon.png" />`)
  }
  if (includeManifest) {
    lines.push(`<link rel="manifest" href="${base}site.webmanifest" />`)
  }
  lines.push(`<meta name="theme-color" content="${themeRes.value}" />`)

  return { ok: true, html: lines.join('\n') }
}

export interface WebManifestOptions {
  appName: string
  shortName?: string
  pathPrefix?: string
  themeColor?: string
  backgroundColor?: string
  display?: 'standalone' | 'minimal-ui' | 'browser' | 'fullscreen'
}

export function generateWebManifest(
  options: WebManifestOptions
): { ok: true; json: string } | FaviconValidationError {
  const name = options.appName.trim()
  if (!name) {
    return {
      ok: false,
      code: 'INVALID_APP_NAME',
      message: 'App name cannot be empty for site.webmanifest.',
    }
  }
  const shortName = (options.shortName ?? '').trim() || name.slice(0, 12)

  const prefixRes = normalizePathPrefix(options.pathPrefix ?? '/')
  if (isFaviconError(prefixRes)) return prefixRes

  const themeRes = normalizeHexColor(options.themeColor ?? '#2563EB', false)
  if (isFaviconError(themeRes)) return themeRes

  const bgRes = normalizeHexColor(options.backgroundColor ?? '#FFFFFF', false)
  if (isFaviconError(bgRes)) return bgRes

  const base = prefixRes.value
  const manifest = {
    name,
    short_name: shortName,
    icons: [
      {
        src: `${base}android-chrome-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: `${base}android-chrome-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    theme_color: themeRes.value,
    background_color: bgRes.value,
    display: options.display ?? 'standalone',
  }

  return { ok: true, json: JSON.stringify(manifest, null, 2) }
}

export interface IcoFrameInput {
  size: number
  pngBytes: Uint8Array
}

/**
 * Pack one or more PNG-encoded frames (typically 16, 32, 48 px) into a valid
 * Windows ICO binary container without external dependencies.
 */
export function buildIcoFromPngs(
  frames: readonly IcoFrameInput[]
): { ok: true; bytes: Uint8Array } | FaviconValidationError {
  if (!frames.length) {
    return {
      ok: false,
      code: 'INVALID_ICO_INPUT',
      message: 'At least one PNG frame is required to build favicon.ico.',
    }
  }

  for (const frame of frames) {
    if (!Number.isInteger(frame.size) || frame.size <= 0 || frame.size > 256) {
      return {
        ok: false,
        code: 'INVALID_ICO_INPUT',
        message: `ICO frame size must be an integer between 1 and 256 (got ${frame.size}).`,
      }
    }
    if (!(frame.pngBytes instanceof Uint8Array) || frame.pngBytes.byteLength === 0) {
      return {
        ok: false,
        code: 'INVALID_ICO_INPUT',
        message: 'ICO frame PNG bytes must be a non-empty Uint8Array.',
      }
    }
  }

  const headerSize = 6
  const dirEntrySize = 16
  const dirTotal = headerSize + frames.length * dirEntrySize
  const totalBytes = frames.reduce((sum, f) => sum + f.pngBytes.byteLength, dirTotal)

  const buffer = new ArrayBuffer(totalBytes)
  const view = new DataView(buffer)
  const out = new Uint8Array(buffer)

  // ICONDIR header
  view.setUint16(0, 0, true) // Reserved
  view.setUint16(2, 1, true) // Type: 1 = ICO
  view.setUint16(4, frames.length, true) // Image count

  let offset = dirTotal
  frames.forEach((frame, index) => {
    const entryOffset = headerSize + index * dirEntrySize
    const dimByte = frame.size === 256 ? 0 : frame.size
    view.setUint8(entryOffset + 0, dimByte) // Width
    view.setUint8(entryOffset + 1, dimByte) // Height
    view.setUint8(entryOffset + 2, 0) // Color palette count
    view.setUint8(entryOffset + 3, 0) // Reserved
    view.setUint16(entryOffset + 4, 1, true) // Color planes
    view.setUint16(entryOffset + 6, 32, true) // Bits per pixel
    view.setUint32(entryOffset + 8, frame.pngBytes.byteLength, true) // Data size
    view.setUint32(entryOffset + 12, offset, true) // Data offset

    out.set(frame.pngBytes, offset)
    offset += frame.pngBytes.byteLength
  })

  return { ok: true, bytes: out }
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',')
  if (commaIdx === -1) return new Uint8Array(0)
  const base64 = dataUrl.slice(commaIdx + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}
