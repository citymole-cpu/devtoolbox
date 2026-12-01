import { calculateContrast, type ContrastResult, type RgbColor } from './contrastChecker'

export interface HsvColor {
  h: number // 0 - 360
  s: number // 0 - 100
  v: number // 0 - 100
}

export interface HslColor {
  h: number // 0 - 360
  s: number // 0 - 100
  l: number // 0 - 100
}

export interface RgbaColor extends RgbColor {
  a: number // 0 - 1
}

export interface ColorFormats {
  hex: string
  hexAlpha: string
  rgb: RgbColor
  rgba: RgbaColor
  hsl: HslColor
  hsv: HsvColor
  rgbString: string
  rgbaString: string
  hslString: string
  hslaString: string
  hsvString: string
  hsvaString: string
}

export type ColorInputError = 'empty' | 'invalid' | 'out_of_range'

export type ColorInputParseResult =
  | {
      ok: true
      rgba: RgbaColor
      hsv: HsvColor
    }
  | {
      ok: false
      error: ColorInputError
    }

export type PaletteMode =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'split-complementary'

export interface PaletteSwatch {
  hex: string
  rgb: RgbColor
  hsl: HslColor
  isBase?: boolean
}

export interface ColorPaletteGroup {
  mode: PaletteMode
  colors: PaletteSwatch[]
}

export interface ReferenceSwatch {
  name: string
  hex: string
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) return 0
  const mod = hue % 360
  return mod < 0 ? mod + 360 : mod
}

export function roundAlpha(alpha: number): number {
  return Math.round(clamp(alpha, 0, 1) * 100) / 100
}

export function hsvToRgb({ h, s, v }: HsvColor): RgbColor {
  const hue = normalizeHue(h)
  const sat = clamp(s, 0, 100) / 100
  const val = clamp(v, 0, 100) / 100

  const c = val * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = val - c

  let rPrime = 0
  let gPrime = 0
  let bPrime = 0

  if (hue < 60) {
    rPrime = c
    gPrime = x
  } else if (hue < 120) {
    rPrime = x
    gPrime = c
  } else if (hue < 180) {
    gPrime = c
    bPrime = x
  } else if (hue < 240) {
    gPrime = x
    bPrime = c
  } else if (hue < 300) {
    rPrime = x
    bPrime = c
  } else {
    rPrime = c
    bPrime = x
  }

  return {
    r: Math.round((rPrime + m) * 255),
    g: Math.round((gPrime + m) * 255),
    b: Math.round((bPrime + m) * 255),
  }
}

export function rgbToHsv({ r, g, b }: RgbColor): HsvColor {
  const rn = clamp(r, 0, 255) / 255
  const gn = clamp(g, 0, 255) / 255
  const bn = clamp(b, 0, 255) / 255

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min

  let h = 0
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6)
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2)
    } else {
      h = 60 * ((rn - gn) / delta + 4)
    }
  }

  const s = max === 0 ? 0 : (delta / max) * 100
  const v = max * 100

  return {
    h: normalizeHue(h),
    s,
    v,
  }
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = clamp(r, 0, 255) / 255
  const gn = clamp(g, 0, 255) / 255
  const bn = clamp(b, 0, 255) / 255

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const l = (max + min) / 2

  let h = 0
  let s = 0

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    if (max === rn) {
      h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60
    } else if (max === gn) {
      h = ((bn - rn) / delta + 2) * 60
    } else {
      h = ((rn - gn) / delta + 4) * 60
    }
  }

  return {
    h: Math.round(normalizeHue(h)),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  }
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hue = normalizeHue(h) / 360
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100

  if (sat === 0) {
    const gray = Math.round(light * 255)
    return { r: gray, g: gray, b: gray }
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }

  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat
  const p = 2 * light - q

  return {
    r: Math.round(hue2rgb(p, q, hue + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hue) * 255),
    b: Math.round(hue2rgb(p, q, hue - 1 / 3) * 255),
  }
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

export function rgbaToHexAlpha({ r, g, b, a }: RgbaColor): string {
  const alphaByte = clamp(Math.round(clamp(a, 0, 1) * 255), 0, 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase()
  return `${rgbToHex({ r, g, b })}${alphaByte}`
}

export function formatColorFormats(hsvInput: HsvColor, alphaInput: number): ColorFormats {
  const exactHsv: HsvColor = {
    h: normalizeHue(hsvInput.h),
    s: clamp(hsvInput.s, 0, 100),
    v: clamp(hsvInput.v, 0, 100),
  }
  const hsv: HsvColor = {
    h: Math.round(exactHsv.h) % 360,
    s: Math.round(exactHsv.s),
    v: Math.round(exactHsv.v),
  }
  const a = roundAlpha(alphaInput)
  const rgb = hsvToRgb(exactHsv)
  const hsl = rgbToHsl(rgb)
  // Preserve explicit hue/saturation when color is achromatic (black/white/gray)
  if (rgb.r === rgb.g && rgb.g === rgb.b) {
    hsl.h = hsv.h
  }
  const hex = rgbToHex(rgb)
  const hexAlpha = a < 1 ? rgbaToHexAlpha({ ...rgb, a }) : hex

  const rgbString = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  const rgbaString = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`
  const hslString = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
  const hslaString = `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a})`
  const hsvString = `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`
  const hsvaString = `hsva(${hsv.h}, ${hsv.s}%, ${hsv.v}%, ${a})`

  return {
    hex,
    hexAlpha,
    rgb,
    rgba: { ...rgb, a },
    hsl,
    hsv,
    rgbString,
    rgbaString,
    hslString,
    hslaString,
    hsvString,
    hsvaString,
  }
}

function parseAlphaToken(token: string): number | null {
  const trimmed = token.trim()
  if (!trimmed) return null
  if (trimmed.endsWith('%')) {
    const pct = Number(trimmed.slice(0, -1))
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null
    return roundAlpha(pct / 100)
  }
  const val = Number(trimmed)
  if (!Number.isFinite(val) || val < 0 || val > 1) return null
  return roundAlpha(val)
}

function parsePercentOrNumber(token: string, max: number): number | null {
  const trimmed = token.trim()
  if (!trimmed) return null
  const raw = trimmed.endsWith('%') ? trimmed.slice(0, -1) : trimmed
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return null
  const val = Number(raw)
  if (!Number.isFinite(val) || val < 0 || val > max) return null
  return val
}

function splitColorArgs(inner: string): { parts: string[]; alphaToken?: string } | null {
  const slashParts = inner.split('/')
  if (slashParts.length > 2) return null
  const main = slashParts[0].trim()
  const alphaToken = slashParts.length === 2 ? slashParts[1].trim() : undefined

  const parts = main.includes(',')
    ? main.split(',').map(p => p.trim())
    : main.split(/\s+/).filter(Boolean)

  if (alphaToken !== undefined) {
    if (parts.length !== 3) return null
    return { parts, alphaToken }
  }

  if (parts.length === 3) return { parts }
  if (parts.length === 4) return { parts: parts.slice(0, 3), alphaToken: parts[3] }
  return null
}

/**
 * Parse #RGB, #RGBA, #RRGGBB, #RRGGBBAA, rgb(), rgba(), hsl(), hsla(), hsv(), hsva()
 */
export function parseColorString(raw: string): ColorInputParseResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty' }
  }

  // HEX format: #RGB, #RGBA, #RRGGBB, #RRGGBBAA (with optional #)
  const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/)
  if (hexMatch) {
    let digits = hexMatch[1]
    if (digits.length === 3 || digits.length === 4) {
      digits = digits
        .split('')
        .map(ch => ch + ch)
        .join('')
    }
    const r = parseInt(digits.slice(0, 2), 16)
    const g = parseInt(digits.slice(2, 4), 16)
    const b = parseInt(digits.slice(4, 6), 16)
    const a = digits.length === 8 ? roundAlpha(parseInt(digits.slice(6, 8), 16) / 255) : 1
    const rgb = { r, g, b }
    return {
      ok: true,
      rgba: { ...rgb, a },
      hsv: rgbToHsv(rgb),
    }
  }

  // rgb() / rgba() or plain "r, g, b"
  const rgbMatch = trimmed.match(/^rgba?\(([^)]+)\)$/i)
  const plainRgbMatch = !rgbMatch && /^\d+\s*,\s*\d+\s*,\s*\d+$/.test(trimmed)
  if (rgbMatch || plainRgbMatch) {
    const inner = rgbMatch ? rgbMatch[1] : trimmed
    const split = splitColorArgs(inner)
    if (!split) return { ok: false, error: 'invalid' }

    const nums = split.parts.map(p => (/^-?\d+(?:\.\d+)?$/.test(p) ? Number(p) : NaN))
    if (nums.some(n => !Number.isFinite(n))) {
      return { ok: false, error: 'invalid' }
    }
    if (nums.some(n => n < 0 || n > 255 || !Number.isInteger(n))) {
      return { ok: false, error: 'out_of_range' }
    }
    let a = 1
    if (split.alphaToken !== undefined) {
      const parsedAlpha = parseAlphaToken(split.alphaToken)
      if (parsedAlpha === null) return { ok: false, error: 'out_of_range' }
      a = parsedAlpha
    }
    const rgb = { r: nums[0], g: nums[1], b: nums[2] }
    return {
      ok: true,
      rgba: { ...rgb, a },
      hsv: rgbToHsv(rgb),
    }
  }

  // hsl() / hsla()
  const hslMatch = trimmed.match(/^hsla?\(([^)]+)\)$/i)
  if (hslMatch) {
    const split = splitColorArgs(hslMatch[1])
    if (!split) return { ok: false, error: 'invalid' }
    const [hRaw, sRaw, lRaw] = split.parts
    if (
      !/^-?\d+(?:\.\d+)?$/.test(hRaw) ||
      !/^-?\d+(?:\.\d+)?%?$/.test(sRaw) ||
      !/^-?\d+(?:\.\d+)?%?$/.test(lRaw)
    ) {
      return { ok: false, error: 'invalid' }
    }
    const h = Number(hRaw)
    const s = parsePercentOrNumber(sRaw, 100)
    const l = parsePercentOrNumber(lRaw, 100)
    if (!Number.isFinite(h) || h < 0 || h > 360 || s === null || l === null) {
      return { ok: false, error: 'out_of_range' }
    }
    let a = 1
    if (split.alphaToken !== undefined) {
      const parsedAlpha = parseAlphaToken(split.alphaToken)
      if (parsedAlpha === null) return { ok: false, error: 'out_of_range' }
      a = parsedAlpha
    }
    const rgb = hslToRgb({ h, s, l })
    const hsv = rgbToHsv(rgb)
    if (rgb.r === rgb.g && rgb.g === rgb.b) {
      hsv.h = Math.round(normalizeHue(h))
    }
    return {
      ok: true,
      rgba: { ...rgb, a },
      hsv,
    }
  }

  // hsv() / hsva() / hsb() / hsba()
  const hsvMatch = trimmed.match(/^hs[vb]a?\(([^)]+)\)$/i)
  if (hsvMatch) {
    const split = splitColorArgs(hsvMatch[1])
    if (!split) return { ok: false, error: 'invalid' }
    const [hRaw, sRaw, vRaw] = split.parts
    if (
      !/^-?\d+(?:\.\d+)?$/.test(hRaw) ||
      !/^-?\d+(?:\.\d+)?%?$/.test(sRaw) ||
      !/^-?\d+(?:\.\d+)?%?$/.test(vRaw)
    ) {
      return { ok: false, error: 'invalid' }
    }
    const h = Number(hRaw)
    const s = parsePercentOrNumber(sRaw, 100)
    const v = parsePercentOrNumber(vRaw, 100)
    if (!Number.isFinite(h) || h < 0 || h > 360 || s === null || v === null) {
      return { ok: false, error: 'out_of_range' }
    }
    let a = 1
    if (split.alphaToken !== undefined) {
      const parsedAlpha = parseAlphaToken(split.alphaToken)
      if (parsedAlpha === null) return { ok: false, error: 'out_of_range' }
      a = parsedAlpha
    }
    const hsv = {
      h: Math.round(normalizeHue(h)),
      s: Math.round(s),
      v: Math.round(v),
    }
    const rgb = hsvToRgb(hsv)
    return {
      ok: true,
      rgba: { ...rgb, a },
      hsv,
    }
  }

  return { ok: false, error: 'invalid' }
}

function makeSwatch(hsl: HslColor, isBase = false): PaletteSwatch {
  const normalized: HslColor = {
    h: Math.round(normalizeHue(hsl.h)),
    s: Math.round(clamp(hsl.s, 0, 100)),
    l: Math.round(clamp(hsl.l, 0, 100)),
  }
  const rgb = hslToRgb(normalized)
  return {
    hex: rgbToHex(rgb),
    rgb,
    hsl: normalized,
    isBase,
  }
}

function buildMonochromaticLightnessSteps(baseL: number): number[] {
  if (baseL < 22) {
    return [baseL, baseL + 15, baseL + 30, baseL + 45, baseL + 60].map(v => Math.round(clamp(v, 4, 96)))
  }
  if (baseL > 78) {
    return [baseL - 60, baseL - 45, baseL - 30, baseL - 15, baseL].map(v => Math.round(clamp(v, 4, 96)))
  }
  return [
    Math.max(8, baseL - 28),
    Math.max(12, baseL - 14),
    baseL,
    Math.min(88, baseL + 14),
    Math.min(94, baseL + 28),
  ].map(Math.round)
}

export function generatePalettes(baseHsl: HslColor): ColorPaletteGroup[] {
  const h = normalizeHue(baseHsl.h)
  const s = clamp(baseHsl.s, 0, 100)
  const l = clamp(baseHsl.l, 0, 100)

  const monoSteps = buildMonochromaticLightnessSteps(l)

  return [
    {
      mode: 'monochromatic',
      colors: monoSteps.map(stepL =>
        makeSwatch({ h, s, l: stepL }, stepL === Math.round(l))
      ),
    },
    {
      mode: 'analogous',
      colors: [-30, -15, 0, 15, 30].map(offset =>
        makeSwatch({ h: h + offset, s, l }, offset === 0)
      ),
    },
    {
      mode: 'complementary',
      colors: [
        makeSwatch({ h, s, l }, true),
        makeSwatch({ h: h + 180, s, l }, false),
      ],
    },
    {
      mode: 'triadic',
      colors: [0, 120, 240].map(offset =>
        makeSwatch({ h: h + offset, s, l }, offset === 0)
      ),
    },
    {
      mode: 'split-complementary',
      colors: [0, 150, 210].map(offset =>
        makeSwatch({ h: h + offset, s, l }, offset === 0)
      ),
    },
  ]
}

export function generateRandomHsv(): HsvColor {
  const h = Math.floor(Math.random() * 360)
  const s = Math.floor(35 + Math.random() * 60) // 35 - 94%
  const v = Math.floor(45 + Math.random() * 52) // 45 - 96%
  return { h, s, v }
}

export function compositeOverBackground(fg: RgbaColor, bg: RgbColor): RgbColor {
  const a = clamp(fg.a, 0, 1)
  if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b }
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
  }
}

export const LIGHT_BG_RGB: RgbColor = { r: 255, g: 255, b: 255 }
export const DARK_BG_RGB: RgbColor = { r: 0, g: 0, b: 0 }

export function evaluateColorContrast(rgba: RgbaColor): {
  onLight: ContrastResult
  onDark: ContrastResult
} {
  const compositedLight = compositeOverBackground(rgba, LIGHT_BG_RGB)
  const compositedDark = compositeOverBackground(rgba, DARK_BG_RGB)
  return {
    onLight: calculateContrast(compositedLight, LIGHT_BG_RGB),
    onDark: calculateContrast(compositedDark, DARK_BG_RGB),
  }
}

export const TAILWIND_PALETTE: ReferenceSwatch[] = [
  { name: 'slate-500', hex: '#64748B' },
  { name: 'gray-700', hex: '#374151' },
  { name: 'red-500', hex: '#EF4444' },
  { name: 'orange-500', hex: '#F97316' },
  { name: 'amber-500', hex: '#F59E0B' },
  { name: 'yellow-400', hex: '#FACC15' },
  { name: 'lime-500', hex: '#84CC16' },
  { name: 'emerald-500', hex: '#10B981' },
  { name: 'teal-500', hex: '#14B8A6' },
  { name: 'cyan-500', hex: '#06B6D4' },
  { name: 'sky-500', hex: '#0EA5E9' },
  { name: 'blue-500', hex: '#3B82F6' },
  { name: 'indigo-500', hex: '#6366F1' },
  { name: 'violet-500', hex: '#8B5CF6' },
  { name: 'purple-500', hex: '#A855F7' },
  { name: 'fuchsia-500', hex: '#D946EF' },
  { name: 'pink-500', hex: '#EC4899' },
  { name: 'rose-500', hex: '#F43F5E' },
]

export const MATERIAL_PALETTE: ReferenceSwatch[] = [
  { name: 'Red 500', hex: '#F44336' },
  { name: 'Pink 500', hex: '#E91E63' },
  { name: 'Purple 500', hex: '#9C27B0' },
  { name: 'Deep Purple 500', hex: '#673AB7' },
  { name: 'Indigo 500', hex: '#3F51B5' },
  { name: 'Blue 500', hex: '#2196F3' },
  { name: 'Light Blue 500', hex: '#03A9F4' },
  { name: 'Cyan 500', hex: '#00BCD4' },
  { name: 'Teal 500', hex: '#009688' },
  { name: 'Green 500', hex: '#4CAF50' },
  { name: 'Light Green 500', hex: '#8BC34A' },
  { name: 'Lime 500', hex: '#CDDC39' },
  { name: 'Yellow 500', hex: '#FFEB3B' },
  { name: 'Amber 500', hex: '#FFC107' },
  { name: 'Orange 500', hex: '#FF9800' },
  { name: 'Deep Orange 500', hex: '#FF5722' },
  { name: 'Brown 500', hex: '#795548' },
  { name: 'Blue Grey 500', hex: '#607D8B' },
]
