export interface RgbColor {
  r: number
  g: number
  b: number
}

export type SequenceMode = 'core' | 'full' | 'grayscale'

export interface PixelTestColor {
  id: string
  hex: string
  rgb: RgbColor
  luminance: number
  contrastOnBlack: number
  contrastOnWhite: number
  foreground: '#000000' | '#FFFFFF'
  labels: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
  purpose: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

export interface FullscreenDocumentLike {
  fullscreenEnabled?: boolean
  webkitFullscreenEnabled?: boolean
  fullscreenElement?: Element | null
  webkitFullscreenElement?: Element | null
}

export const DEFAULT_AUTO_CYCLE_MS = 2500
export const MIN_AUTO_CYCLE_MS = 500
export const MAX_AUTO_CYCLE_MS = 10000

export const AUTO_CYCLE_PRESETS_MS = [1000, 1500, 2500, 4000, 6000] as const

interface RawColorDef {
  id: string
  hex: string
  labels: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
  purpose: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

const RAW_COLOR_MAP: Record<string, RawColorDef> = {
  black: {
    id: 'black',
    hex: '#000000',
    labels: { 'zh-CN': '纯黑', 'en-US': 'Black', 'ja-JP': 'ブラック' },
    purpose: {
      'zh-CN': '排查常亮坏点（亮点）、彩点以及屏幕漏光（IPS Glow / Backlight Bleed）',
      'en-US': 'Spot stuck/bright pixels, glowing sub-pixels, and backlight bleed',
      'ja-JP': '常時点灯ドット（輝点）・カラー異常やバックライト漏れを確認',
    },
  },
  white: {
    id: 'white',
    hex: '#FFFFFF',
    labels: { 'zh-CN': '纯白', 'en-US': 'White', 'ja-JP': 'ホワイト' },
    purpose: {
      'zh-CN': '排查常灭暗点（黑点）、灰尘污渍、偏色与亮度不均',
      'en-US': 'Spot dead/dark pixels, dust specks, tint shifts, and brightness unevenness',
      'ja-JP': '常時消灯ドット（黒点）・ホコリ・色ムラ・輝度ムラを確認',
    },
  },
  red: {
    id: 'red',
    hex: '#FF0000',
    labels: { 'zh-CN': '纯红', 'en-US': 'Red', 'ja-JP': 'レッド' },
    purpose: {
      'zh-CN': '检查红色（R）子像素是否失效或存在异色卡点',
      'en-US': 'Check red (R) sub-pixel failures and stuck non-red sub-pixels',
      'ja-JP': '赤（R）サブピクセルの欠損や他色ドット抜けを確認',
    },
  },
  green: {
    id: 'green',
    hex: '#00FF00',
    labels: { 'zh-CN': '纯绿', 'en-US': 'Green', 'ja-JP': 'グリーン' },
    purpose: {
      'zh-CN': '检查绿色（G）子像素（人眼最敏感，最容易发现坏点与暗点）',
      'en-US': 'Check green (G) sub-pixels (most sensitive to human eyes)',
      'ja-JP': '緑（G）サブピクセルを確認（肉眼で最も検出しやすい色）',
    },
  },
  blue: {
    id: 'blue',
    hex: '#0000FF',
    labels: { 'zh-CN': '纯蓝', 'en-US': 'Blue', 'ja-JP': 'ブルー' },
    purpose: {
      'zh-CN': '检查蓝色（B）子像素是否失效或出现红/绿亮点',
      'en-US': 'Check blue (B) sub-pixel failures and stuck red/green pixels',
      'ja-JP': '青（B）サブピクセルの欠損や赤・緑の輝点を確認',
    },
  },
  cyan: {
    id: 'cyan',
    hex: '#00FFFF',
    labels: { 'zh-CN': '青色', 'en-US': 'Cyan', 'ja-JP': 'シアン' },
    purpose: {
      'zh-CN': '绿+蓝子像素混合，辅助排查红子像素常亮或绿/蓝子像素缺损',
      'en-US': 'G+B mix to spot stuck red sub-pixels or defective green/blue channels',
      'ja-JP': 'G+B混合で赤の輝点や緑・青サブピクセル異常を補助確認',
    },
  },
  magenta: {
    id: 'magenta',
    hex: '#FF00FF',
    labels: { 'zh-CN': '品红', 'en-US': 'Magenta', 'ja-JP': 'マゼンタ' },
    purpose: {
      'zh-CN': '红+蓝子像素混合，辅助排查绿子像素常亮或红/蓝子像素缺损',
      'en-US': 'R+B mix to spot stuck green sub-pixels or defective red/blue channels',
      'ja-JP': 'R+B混合で緑の輝点や赤・青サブピクセル異常を補助確認',
    },
  },
  yellow: {
    id: 'yellow',
    hex: '#FFFF00',
    labels: { 'zh-CN': '纯黄', 'en-US': 'Yellow', 'ja-JP': 'イエロー' },
    purpose: {
      'zh-CN': '红+绿子像素混合，辅助排查蓝子像素常亮或红/绿子像素缺损',
      'en-US': 'R+G mix to spot stuck blue sub-pixels or defective red/green channels',
      'ja-JP': 'R+G混合で青の輝点や赤・緑サブピクセル異常を補助確認',
    },
  },
  'gray-20': {
    id: 'gray-20',
    hex: '#333333',
    labels: { 'zh-CN': '20% 深灰', 'en-US': '20% Gray', 'ja-JP': 'グレー 20%' },
    purpose: {
      'zh-CN': 'OLED/LCD 低亮度均匀性、竖纹（Banding）与残影排查',
      'en-US': 'Check low-brightness uniformity, vertical banding, and image retention',
      'ja-JP': '低輝度時の均一性・縦縞バンディング・焼き付きを確認',
    },
  },
  'gray-50': {
    id: 'gray-50',
    hex: '#808080',
    labels: { 'zh-CN': '50% 中灰', 'en-US': '50% Gray', 'ja-JP': 'グレー 50%' },
    purpose: {
      'zh-CN': '检查中灰阶均匀性、轻微坏点、脏屏效应（DSE）与阴阳屏',
      'en-US': 'Check mid-tone uniformity, dirty screen effect (DSE), and subtle defects',
      'ja-JP': '中間階調の均一性・DSE（画面の汚れムラ）・微細な欠損を確認',
    },
  },
  'gray-75': {
    id: 'gray-75',
    hex: '#BFBFBF',
    labels: { 'zh-CN': '75% 浅灰', 'en-US': '75% Gray', 'ja-JP': 'グレー 75%' },
    purpose: {
      'zh-CN': '检查高灰阶色偏、暗角与面板边缘亮度衰减',
      'en-US': 'Check highlight tint shifts, vignetting, and edge brightness falloff',
      'ja-JP': '高階調の色かぶり・周辺減光・端部の輝度低下を確認',
    },
  },
}

const SEQUENCE_IDS: Record<SequenceMode, readonly string[]> = {
  core: ['black', 'white', 'red', 'green', 'blue', 'gray-50'],
  full: ['black', 'white', 'red', 'green', 'blue', 'cyan', 'magenta', 'yellow', 'gray-50', 'gray-20'],
  grayscale: ['black', 'gray-20', 'gray-50', 'gray-75', 'white'],
}

/**
 * Clamp a numeric channel value into the 0..255 integer range.
 * Non-finite inputs return 0.
 */
export function clampRgbChannel(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(255, Math.round(num)))
}

/**
 * Parse a #RGB or #RRGGBB (case-insensitive, optional leading #) hex string into RGB.
 * Returns null for invalid input.
 */
export function parseHexColor(hex: unknown): RgbColor | null {
  if (typeof hex !== 'string') return null
  const cleaned = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16)
    const g = parseInt(cleaned[1] + cleaned[1], 16)
    const b = parseInt(cleaned[2] + cleaned[2], 16)
    return { r, g, b }
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    return { r, g, b }
  }
  return null
}

/**
 * Convert an 8-bit sRGB channel (0..255) to linear light intensity (0..1)
 * using the IEC 61966-2-1 / WCAG 2.1 transfer function.
 */
export function srgbChannelToLinear(channel: number): number {
  const normalized = clampRgbChannel(channel) / 255
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4)
}

/**
 * Calculate WCAG 2.1 relative luminance (0..1) from an RGB color object.
 */
export function relativeLuminanceRgb(rgb: RgbColor): number {
  const r = srgbChannelToLinear(rgb.r)
  const g = srgbChannelToLinear(rgb.g)
  const b = srgbChannelToLinear(rgb.b)
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return Math.max(0, Math.min(1, y))
}

/**
 * Calculate WCAG 2.1 relative luminance (0..1) from a hex color string.
 * Returns null if the hex string is invalid.
 */
export function relativeLuminanceHex(hex: unknown): number | null {
  const rgb = parseHexColor(hex)
  if (!rgb) return null
  return relativeLuminanceRgb(rgb)
}

/**
 * Calculate WCAG 2.1 contrast ratio (1..21) between two relative luminance values.
 * Returns null if either value is not finite.
 */
export function contrastRatioFromLuminance(l1: number, l2: number): number | null {
  if (!Number.isFinite(l1) || !Number.isFinite(l2)) return null
  const clamped1 = Math.max(0, Math.min(1, l1))
  const clamped2 = Math.max(0, Math.min(1, l2))
  const lighter = Math.max(clamped1, clamped2)
  const darker = Math.min(clamped1, clamped2)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Calculate WCAG 2.1 contrast ratio (1..21) between two colors (hex string or RgbColor).
 * Returns null if either color is invalid.
 */
export function contrastRatio(colorA: string | RgbColor, colorB: string | RgbColor): number | null {
  const l1 = typeof colorA === 'string' ? relativeLuminanceHex(colorA) : (colorA ? relativeLuminanceRgb(colorA) : null)
  const l2 = typeof colorB === 'string' ? relativeLuminanceHex(colorB) : (colorB ? relativeLuminanceRgb(colorB) : null)
  if (l1 === null || l2 === null) return null
  return contrastRatioFromLuminance(l1, l2)
}

/**
 * Pick pure black (#000000) or pure white (#FFFFFF) foreground text for maximum
 * WCAG contrast against the supplied background color. Defaults to #FFFFFF on invalid input.
 */
export function pickReadableForeground(bgHex: unknown): '#000000' | '#FFFFFF' {
  const lum = relativeLuminanceHex(bgHex)
  if (lum === null) return '#FFFFFF'
  const cBlack = contrastRatioFromLuminance(lum, 0) ?? 0
  const cWhite = contrastRatioFromLuminance(lum, 1) ?? 0
  return cBlack >= cWhite ? '#000000' : '#FFFFFF'
}

/**
 * Build a fresh solid-color test sequence for the requested mode.
 * Unknown modes safely fall back to 'full'.
 */
export function buildColorSequence(mode: SequenceMode | string = 'full'): PixelTestColor[] {
  const validMode: SequenceMode = mode === 'core' || mode === 'grayscale' || mode === 'full' ? mode : 'full'
  const ids = SEQUENCE_IDS[validMode]
  return ids.map(id => {
    const def = RAW_COLOR_MAP[id]
    const rgb = parseHexColor(def.hex) ?? { r: 0, g: 0, b: 0 }
    const luminance = relativeLuminanceRgb(rgb)
    return {
      id: def.id,
      hex: def.hex,
      rgb,
      luminance,
      contrastOnBlack: contrastRatioFromLuminance(luminance, 0) ?? 1,
      contrastOnWhite: contrastRatioFromLuminance(luminance, 1) ?? 1,
      foreground: pickReadableForeground(def.hex),
      labels: { ...def.labels },
      purpose: { ...def.purpose },
    }
  })
}

/**
 * Clamp a sequence index into [0, length - 1].
 * Returns 0 for empty/invalid length or non-finite index values.
 */
export function clampSequenceIndex(index: unknown, length: number): number {
  const safeLen = Number.isFinite(length) ? Math.floor(length) : 0
  if (safeLen <= 0) return 0
  const num = typeof index === 'number' ? index : Number(index)
  if (!Number.isFinite(num)) return 0
  const truncated = Math.trunc(num)
  if (truncated < 0) return 0
  if (truncated >= safeLen) return safeLen - 1
  return truncated
}

/**
 * Advance a sequence index by delta.
 * Wraps modulo length by default; clamps to [0, length - 1] when wrap is false.
 * Returns 0 for empty/invalid length.
 */
export function stepSequenceIndex(
  current: unknown,
  delta: unknown,
  length: number,
  wrap = true,
): number {
  const safeLen = Number.isFinite(length) ? Math.floor(length) : 0
  if (safeLen <= 0) return 0

  const base = clampSequenceIndex(current, safeLen)
  const stepNum = typeof delta === 'number' ? delta : Number(delta)
  if (!Number.isFinite(stepNum)) return base

  const rawNext = base + Math.trunc(stepNum)
  if (!wrap) {
    return Math.max(0, Math.min(safeLen - 1, rawNext))
  }
  return ((rawNext % safeLen) + safeLen) % safeLen
}

/**
 * Safely retrieve a color from a sequence using clamped indexing.
 */
export function getColorAtIndex(
  sequence: readonly PixelTestColor[],
  index: unknown,
): PixelTestColor | null {
  if (!Array.isArray(sequence) || sequence.length === 0) return null
  return sequence[clampSequenceIndex(index, sequence.length)] ?? null
}

/**
 * Clamp auto-cycle interval in milliseconds to [MIN_AUTO_CYCLE_MS, MAX_AUTO_CYCLE_MS].
 * Returns DEFAULT_AUTO_CYCLE_MS for non-finite or non-numeric input.
 */
export function clampAutoCycleMs(ms: unknown): number {
  const num = typeof ms === 'number' ? ms : Number(ms)
  if (!Number.isFinite(num)) return DEFAULT_AUTO_CYCLE_MS
  const rounded = Math.round(num)
  return Math.max(MIN_AUTO_CYCLE_MS, Math.min(MAX_AUTO_CYCLE_MS, rounded))
}

/**
 * Format contrast ratio with two decimal places (e.g. "21.00:1").
 */
export function formatContrastRatio(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return '—'
  return `${ratio.toFixed(2)}:1`
}

/**
 * Format relative luminance as percentage or decimal string.
 */
export function formatLuminance(luminance: number | null): string {
  if (luminance === null || !Number.isFinite(luminance)) return '—'
  return `${(luminance * 100).toFixed(1)}% (${luminance.toFixed(4)})`
}

/**
 * Format an RGB color object as CSS rgb(r, g, b).
 */
export function formatRgb(rgb: RgbColor): string {
  return `rgb(${clampRgbChannel(rgb.r)}, ${clampRgbChannel(rgb.g)}, ${clampRgbChannel(rgb.b)})`
}

/**
 * Check whether the browser exposes the Fullscreen API (standard or webkit-prefixed).
 */
export function isFullscreenApiSupported(doc?: FullscreenDocumentLike | null): boolean {
  const target: FullscreenDocumentLike | null =
    doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null)
  if (!target) return false
  if (target.fullscreenEnabled === true) return true
  if (target.webkitFullscreenEnabled === true) return true
  return false
}
