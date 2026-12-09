export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface RgbaColor extends RgbColor {
  a: number
}

export interface HslColor {
  h: number
  s: number
  l: number
}

export interface HsvColor {
  h: number
  s: number
  v: number
}

export interface ColorFormats {
  hex: string
  hexAlpha: string
  rgb: string
  rgba: string
  hsl: string
  hsla: string
  hsv: string
  hsva: string
  cssVar: string
}

export interface ContrastResult {
  ratio: number
  aaNormal: boolean
  aaaNormal: boolean
  aaLarge: boolean
  aaaLarge: boolean
}

export interface HarmonyPalette {
  complementary: string[]
  analogous: string[]
  triadic: string[]
}

export const RECENT_COLORS_STORAGE_KEY = 'devtoolbox:color-converter:recent'
export const MAX_RECENT_COLORS = 8

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) return 0
  const mod = ((hue % 360) + 360) % 360
  return Math.round(mod) === 360 ? 0 : Math.round(mod)
}

export function clampAlpha(alpha: number): number {
  if (!Number.isFinite(alpha)) return 1
  return Math.round(clamp(alpha, 0, 1) * 1000) / 1000
}

export function clampRgb(rgb: RgbColor): RgbColor {
  return {
    r: Math.round(clamp(rgb.r, 0, 255)),
    g: Math.round(clamp(rgb.g, 0, 255)),
    b: Math.round(clamp(rgb.b, 0, 255)),
  }
}

export function clampRgba(rgba: RgbaColor): RgbaColor {
  return {
    ...clampRgb(rgba),
    a: clampAlpha(rgba.a),
  }
}

export function clampHsl(hsl: HslColor): HslColor {
  return {
    h: Math.round(clamp(hsl.h, 0, 360)),
    s: Math.round(clamp(hsl.s, 0, 100)),
    l: Math.round(clamp(hsl.l, 0, 100)),
  }
}

export function clampHsv(hsv: HsvColor): HsvColor {
  return {
    h: Math.round(clamp(hsv.h, 0, 360)),
    s: Math.round(clamp(hsv.s, 0, 100)),
    v: Math.round(clamp(hsv.v, 0, 100)),
  }
}

/**
 * Parse HEX color string (#RGB, #RGBA, #RRGGBB, #RRGGBBAA).
 */
export function hexToRgba(input: string): RgbaColor | null {
  const cleaned = input.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) return null

  let hex = cleaned
  if (hex.length === 3 || hex.length === 4) {
    hex = hex
      .split('')
      .map(ch => ch + ch)
      .join('')
  }

  if (hex.length !== 6 && hex.length !== 8) return null

  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const a = hex.length === 8 ? clampAlpha(parseInt(hex.slice(6, 8), 16) / 255) : 1

  return { r, g, b, a }
}

/**
 * Convert RGBA to #RRGGBB or #RRGGBBAA (uppercase).
 */
export function rgbaToHex(rgba: RgbaColor, includeAlpha = false): string {
  const { r, g, b, a } = clampRgba(rgba)
  const toByteHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase()
  const base = `#${toByteHex(r)}${toByteHex(g)}${toByteHex(b)}`
  if (!includeAlpha) return base
  const alphaByte = Math.round(a * 255)
  return `${base}${toByteHex(alphaByte)}`
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = clamp(r, 0, 255) / 255
  const gn = clamp(g, 0, 255) / 255
  const bn = clamp(b, 0, 255) / 255

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min

  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    switch (max) {
      case rn:
        h = (gn - bn) / delta + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / delta + 2
        break
      default:
        h = (rn - gn) / delta + 4
        break
    }
    h /= 6
  }

  return {
    h: normalizeHue(h * 360),
    s: Math.round(clamp(s * 100, 0, 100)),
    l: Math.round(clamp(l * 100, 0, 100)),
  }
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hn = (((h % 360) + 360) % 360) / 360
  const sn = clamp(s, 0, 100) / 100
  const ln = clamp(l, 0, 100) / 100

  if (sn === 0) {
    const val = Math.round(ln * 255)
    return { r: val, g: val, b: val }
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t
    if (tn < 0) tn += 1
    if (tn > 1) tn -= 1
    if (tn < 1 / 6) return p + (q - p) * 6 * tn
    if (tn < 1 / 2) return q
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6
    return p
  }

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn
  const p = 2 * ln - q

  return {
    r: Math.round(clamp(hue2rgb(p, q, hn + 1 / 3) * 255, 0, 255)),
    g: Math.round(clamp(hue2rgb(p, q, hn) * 255, 0, 255)),
    b: Math.round(clamp(hue2rgb(p, q, hn - 1 / 3) * 255, 0, 255)),
  }
}

export function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = clamp(r, 0, 255) / 255
  const gn = clamp(g, 0, 255) / 255
  const bn = clamp(b, 0, 255) / 255

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min

  let h = 0
  if (delta !== 0) {
    switch (max) {
      case rn:
        h = (gn - bn) / delta + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / delta + 2
        break
      default:
        h = (rn - gn) / delta + 4
        break
    }
    h /= 6
  }

  const s = max === 0 ? 0 : delta / max
  const v = max

  return {
    h: normalizeHue(h * 360),
    s: Math.round(clamp(s * 100, 0, 100)),
    v: Math.round(clamp(v * 100, 0, 100)),
  }
}

export function hsvToRgb(h: number, s: number, v: number): RgbColor {
  const hn = ((h % 360) + 360) % 360
  const sn = clamp(s, 0, 100) / 100
  const vn = clamp(v, 0, 100) / 100

  const c = vn * sn
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1))
  const m = vn - c

  let rp = 0
  let gp = 0
  let bp = 0

  if (hn < 60) {
    rp = c
    gp = x
  } else if (hn < 120) {
    rp = x
    gp = c
  } else if (hn < 180) {
    gp = c
    bp = x
  } else if (hn < 240) {
    gp = x
    bp = c
  } else if (hn < 300) {
    rp = x
    bp = c
  } else {
    rp = c
    bp = x
  }

  return {
    r: Math.round(clamp((rp + m) * 255, 0, 255)),
    g: Math.round(clamp((gp + m) * 255, 0, 255)),
    b: Math.round(clamp((bp + m) * 255, 0, 255)),
  }
}

function parseAlphaToken(token: string | undefined): number | null {
  if (token === undefined) return 1
  const trimmed = token.trim()
  if (trimmed.endsWith('%')) {
    const val = Number(trimmed.slice(0, -1))
    if (!Number.isFinite(val)) return null
    return clampAlpha(val / 100)
  }
  const val = Number(trimmed)
  if (!Number.isFinite(val)) return null
  return clampAlpha(val)
}

function parsePercentOrNumber(token: string, max: number): number | null {
  const trimmed = token.trim()
  if (trimmed.endsWith('%')) {
    const val = Number(trimmed.slice(0, -1))
    if (!Number.isFinite(val)) return null
    return clamp((val / 100) * max, 0, max)
  }
  const val = Number(trimmed)
  if (!Number.isFinite(val)) return null
  return clamp(val, 0, max)
}

/**
 * Parse any supported color string:
 * - #RGB, #RGBA, #RRGGBB, #RRGGBBAA (with or without #)
 * - rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a) / "r, g, b"
 * - hsl(h, s%, l%) / hsla(h, s%, l%, a) / hsl(h s% l% / a)
 * - hsv(h, s%, v%) / hsva(h, s%, v%, a) / hsb(h, s%, v%)
 */
export function parseColorInput(raw: string): RgbaColor | null {
  const text = raw.trim()
  if (!text) return null

  // HEX format
  if (text.startsWith('#') || /^[0-9a-fA-F]{3,8}$/.test(text)) {
    return hexToRgba(text)
  }

  // rgb(...) / rgba(...)
  const rgbMatch = text.match(/^rgba?\(\s*([^)]+)\s*\)$/i)
  if (rgbMatch) {
    const body = rgbMatch[1].replace(/\s*\/\s*/, ',')
    const parts = body.includes(',')
      ? body.split(',').map(p => p.trim()).filter(Boolean)
      : body.split(/\s+/).filter(Boolean)
    if (parts.length !== 3 && parts.length !== 4) return null
    const r = parsePercentOrNumber(parts[0], 255)
    const g = parsePercentOrNumber(parts[1], 255)
    const b = parsePercentOrNumber(parts[2], 255)
    const a = parseAlphaToken(parts[3])
    if (r === null || g === null || b === null || a === null) return null
    return clampRgba({ r, g, b, a })
  }

  // hsl(...) / hsla(...)
  const hslMatch = text.match(/^hsla?\(\s*([^)]+)\s*\)$/i)
  if (hslMatch) {
    const body = hslMatch[1].replace(/\s*\/\s*/, ',')
    const parts = body.includes(',')
      ? body.split(',').map(p => p.trim()).filter(Boolean)
      : body.split(/\s+/).filter(Boolean)
    if (parts.length !== 3 && parts.length !== 4) return null
    const hVal = Number(parts[0].replace(/deg$/i, ''))
    const sVal = Number(parts[1].replace(/%$/, ''))
    const lVal = Number(parts[2].replace(/%$/, ''))
    const a = parseAlphaToken(parts[3])
    if (!Number.isFinite(hVal) || !Number.isFinite(sVal) || !Number.isFinite(lVal) || a === null) {
      return null
    }
    const rgb = hslToRgb(hVal, sVal, lVal)
    return clampRgba({ ...rgb, a })
  }

  // hsv(...) / hsva(...) / hsb(...)
  const hsvMatch = text.match(/^hs[vb]a?\(\s*([^)]+)\s*\)$/i)
  if (hsvMatch) {
    const body = hsvMatch[1].replace(/\s*\/\s*/, ',')
    const parts = body.includes(',')
      ? body.split(',').map(p => p.trim()).filter(Boolean)
      : body.split(/\s+/).filter(Boolean)
    if (parts.length !== 3 && parts.length !== 4) return null
    const hVal = Number(parts[0].replace(/deg$/i, ''))
    const sVal = Number(parts[1].replace(/%$/, ''))
    const vVal = Number(parts[2].replace(/%$/, ''))
    const a = parseAlphaToken(parts[3])
    if (!Number.isFinite(hVal) || !Number.isFinite(sVal) || !Number.isFinite(vVal) || a === null) {
      return null
    }
    const rgb = hsvToRgb(hVal, sVal, vVal)
    return clampRgba({ ...rgb, a })
  }

  // Bare comma-separated RGB: e.g. "59, 130, 246" or "59, 130, 246, 0.5"
  const bareRgbMatch = text.match(
    /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+|1\.0+))?$/
  )
  if (bareRgbMatch) {
    const r = Number(bareRgbMatch[1])
    const g = Number(bareRgbMatch[2])
    const b = Number(bareRgbMatch[3])
    const a = bareRgbMatch[4] !== undefined ? Number(bareRgbMatch[4]) : 1
    if (r > 255 || g > 255 || b > 255) return null
    return clampRgba({ r, g, b, a })
  }

  return null
}

export function sanitizeCssVarName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/^-+/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
  return `--${cleaned || 'color-primary'}`
}

export function formatColorOutputs(
  rgba: RgbaColor,
  hslOverride?: HslColor,
  hsvOverride?: HsvColor,
  cssVarName = '--color-primary'
): ColorFormats {
  const c = clampRgba(rgba)
  const hsl = hslOverride ? clampHsl(hslOverride) : rgbToHsl(c.r, c.g, c.b)
  const hsv = hsvOverride ? clampHsv(hsvOverride) : rgbToHsv(c.r, c.g, c.b)

  const hex = rgbaToHex(c, false)
  const hexAlpha = rgbaToHex(c, true)
  const rgb = `rgb(${c.r}, ${c.g}, ${c.b})`
  const rgbaStr = `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})`
  const hslStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
  const hslaStr = `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${c.a})`
  const hsvStr = `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`
  const hsvaStr = `hsva(${hsv.h}, ${hsv.s}%, ${hsv.v}%, ${c.a})`
  const varName = sanitizeCssVarName(cssVarName)
  const cssValue = c.a < 1 ? hexAlpha : hex
  const cssVar = `${varName}: ${cssValue};`

  return {
    hex,
    hexAlpha,
    rgb,
    rgba: rgbaStr,
    hsl: hslStr,
    hsla: hslaStr,
    hsv: hsvStr,
    hsva: hsvaStr,
    cssVar,
  }
}

function channelLuminance(c255: number): number {
  const srgb = clamp(c255, 0, 255) / 255
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4)
}

export function getRelativeLuminance(rgb: RgbColor): number {
  const r = channelLuminance(rgb.r)
  const g = channelLuminance(rgb.g)
  const b = channelLuminance(rgb.b)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function compositeOver(fg: RgbaColor, bg: RgbColor): RgbColor {
  const a = clampAlpha(fg.a)
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
  }
}

export function getContrastRatio(c1: RgbColor, c2: RgbColor): number {
  const l1 = getRelativeLuminance(c1)
  const l2 = getRelativeLuminance(c2)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100
}

export function evaluateWcagContrast(
  bgRgba: RgbaColor,
  textRgb: RgbColor,
  surfaceRgb: RgbColor = { r: 255, g: 255, b: 255 }
): ContrastResult {
  const effectiveBg = bgRgba.a < 1 ? compositeOver(bgRgba, surfaceRgb) : clampRgb(bgRgba)
  const ratio = getContrastRatio(effectiveBg, textRgb)
  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaaNormal: ratio >= 7.0,
    aaLarge: ratio >= 3.0,
    aaaLarge: ratio >= 4.5,
  }
}

export function getColorHarmonies(rgba: RgbaColor, hslOverride?: HslColor): HarmonyPalette {
  const hsl = hslOverride ? clampHsl(hslOverride) : rgbToHsl(rgba.r, rgba.g, rgba.b)
  const toHexWithHue = (hueOffset: number) => {
    const targetHue = normalizeHue(hsl.h + hueOffset)
    const rgb = hslToRgb(targetHue, hsl.s, hsl.l)
    return rgbaToHex({ ...rgb, a: 1 }, false)
  }

  return {
    complementary: [toHexWithHue(0), toHexWithHue(180)],
    analogous: [toHexWithHue(-30), toHexWithHue(0), toHexWithHue(30)],
    triadic: [toHexWithHue(0), toHexWithHue(120), toHexWithHue(240)],
  }
}

export function generateRandomColor(): RgbaColor {
  return {
    r: Math.floor(Math.random() * 256),
    g: Math.floor(Math.random() * 256),
    b: Math.floor(Math.random() * 256),
    a: 1,
  }
}

export function loadRecentColors(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && hexToRgba(item) !== null)
      .slice(0, MAX_RECENT_COLORS)
  } catch {
    return []
  }
}

export function saveRecentColor(hex: string, current: string[]): string[] {
  const normalized = hex.trim().toUpperCase()
  const filtered = current.filter(item => item.toUpperCase() !== normalized)
  const next = [normalized, ...filtered].slice(0, MAX_RECENT_COLORS)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_COLORS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return next
}

export function clearRecentColors(): string[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RECENT_COLORS_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  return []
}
