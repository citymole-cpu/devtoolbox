export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface HslColor {
  h: number
  s: number
  l: number
}

export type PaletteScheme =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'tetradic'
  | 'split-complementary'
  | 'square'

export interface PaletteColor {
  hex: string
  rgb: RgbColor
  hsl: HslColor
  hue: number
  hueOffset: number
  isBase: boolean
  textColor: '#111827' | '#FFFFFF'
}

export interface PaletteOptions {
  scheme: PaletteScheme
  saturationDelta?: number
  lightnessDelta?: number
  lockedColors?: (string | null)[]
}

export interface PaletteResult {
  baseHex: string
  baseRgb: RgbColor
  baseHsl: HslColor
  scheme: PaletteScheme
  colors: PaletteColor[]
}

export interface PresetBaseColor {
  id: string
  hex: string
  label: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

export const PALETTE_SIZE = 5
export const DEFAULT_BASE_HEX = '#3B82F6'
export const MIN_DELTA = -40
export const MAX_DELTA = 40

export const PALETTE_SCHEMES: readonly PaletteScheme[] = [
  'monochromatic',
  'analogous',
  'complementary',
  'triadic',
  'tetradic',
  'split-complementary',
  'square',
]

export const PRESET_BASE_COLORS: readonly PresetBaseColor[] = [
  { id: 'ocean', hex: '#3B82F6', label: { 'zh-CN': '海洋蓝', 'en-US': 'Ocean Blue', 'ja-JP': 'オーシャン' } },
  { id: 'emerald', hex: '#10B981', label: { 'zh-CN': '祖母绿', 'en-US': 'Emerald', 'ja-JP': 'エメラルド' } },
  { id: 'violet', hex: '#8B5CF6', label: { 'zh-CN': '紫罗兰', 'en-US': 'Violet', 'ja-JP': 'バイオレット' } },
  { id: 'coral', hex: '#F43F5E', label: { 'zh-CN': '珊瑚红', 'en-US': 'Coral', 'ja-JP': 'コーラル' } },
  { id: 'amber', hex: '#F59E0B', label: { 'zh-CN': '琥珀橙', 'en-US': 'Amber', 'ja-JP': 'アンバー' } },
  { id: 'teal', hex: '#14B8A6', label: { 'zh-CN': '青碧色', 'en-US': 'Teal', 'ja-JP': 'ティール' } },
  { id: 'indigo', hex: '#6366F1', label: { 'zh-CN': '靛青', 'en-US': 'Indigo', 'ja-JP': 'インディゴ' } },
  { id: 'slate', hex: '#475569', label: { 'zh-CN': '石板灰', 'en-US': 'Slate', 'ja-JP': 'スレート' } },
]

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Expected finite number, got ${value}`)
  }
  return Math.min(max, Math.max(min, value))
}

export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) {
    throw new RangeError(`Expected finite hue, got ${hue}`)
  }
  const mod = ((hue % 360) + 360) % 360
  return mod === 360 ? 0 : mod
}

export function isValidHex(input: unknown): boolean {
  return normalizeHex(input) !== null
}

export function normalizeHex(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null
  const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const expanded = raw
      .split('')
      .map(ch => ch + ch)
      .join('')
      .toUpperCase()
    return `#${expanded}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toUpperCase()}`
  }
  return null
}

export function hexToRgb(hex: string): RgbColor | null {
  const normalized = normalizeHex(hex)
  if (!normalized) return null
  const value = normalized.slice(1)
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  }
}

export function rgbToHex(r: number, g: number, b: number): string {
  const cr = Math.round(clampNumber(r, 0, 255))
  const cg = Math.round(clampNumber(g, 0, 255))
  const cb = Math.round(clampNumber(b, 0, 255))
  const toHexByte = (n: number) => n.toString(16).padStart(2, '0').toUpperCase()
  return `#${toHexByte(cr)}${toHexByte(cg)}${toHexByte(cb)}`
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const nr = clampNumber(r, 0, 255) / 255
  const ng = clampNumber(g, 0, 255) / 255
  const nb = clampNumber(b, 0, 255) / 255

  const max = Math.max(nr, ng, nb)
  const min = Math.min(nr, ng, nb)
  const delta = max - min
  const l = (max + min) / 2

  let h = 0
  let s = 0

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    switch (max) {
      case nr:
        h = 60 * (((ng - nb) / delta) % 6)
        break
      case ng:
        h = 60 * ((nb - nr) / delta + 2)
        break
      default:
        h = 60 * ((nr - ng) / delta + 4)
        break
    }
  }

  return {
    h: normalizeHue(h),
    s: clampNumber(s * 100, 0, 100),
    l: clampNumber(l * 100, 0, 100),
  }
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const nh = normalizeHue(h)
  const ns = clampNumber(s, 0, 100) / 100
  const nl = clampNumber(l, 0, 100) / 100

  const c = (1 - Math.abs(2 * nl - 1)) * ns
  const x = c * (1 - Math.abs(((nh / 60) % 2) - 1))
  const m = nl - c / 2

  let r1 = 0
  let g1 = 0
  let b1 = 0

  if (nh < 60) {
    r1 = c; g1 = x; b1 = 0
  } else if (nh < 120) {
    r1 = x; g1 = c; b1 = 0
  } else if (nh < 180) {
    r1 = 0; g1 = c; b1 = x
  } else if (nh < 240) {
    r1 = 0; g1 = x; b1 = c
  } else if (nh < 300) {
    r1 = x; g1 = 0; b1 = c
  } else {
    r1 = c; g1 = 0; b1 = x
  }

  return {
    r: Math.round(clampNumber((r1 + m) * 255, 0, 255)),
    g: Math.round(clampNumber((g1 + m) * 255, 0, 255)),
    b: Math.round(clampNumber((b1 + m) * 255, 0, 255)),
  }
}

export function hexToHsl(hex: string): HslColor | null {
  const rgb = hexToRgb(hex)
  if (!rgb) return null
  return rgbToHsl(rgb.r, rgb.g, rgb.b)
}

export function hslToHex(h: number, s: number, l: number): string {
  const rgb = hslToRgb(h, s, l)
  return rgbToHex(rgb.r, rgb.g, rgb.b)
}

export function formatRgb(rgb: RgbColor): string {
  return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`
}

export function formatHsl(hsl: HslColor): string {
  return `hsl(${Math.round(normalizeHue(hsl.h))}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`
}

export function getContrastTextColor(rgb: RgbColor): '#111827' | '#FFFFFF' {
  const toLinear = (channel: number) => {
    const c = clampNumber(channel, 0, 255) / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const luminance = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b)
  return luminance > 0.179 ? '#111827' : '#FFFFFF'
}

interface SwatchSpec {
  hueOffset: number
  satOffset: number
  lightOffset: number
  isBase: boolean
}

function chooseAdaptiveLightnessOffset(baseL: number, preferredSign: 1 | -1, step: number): number {
  if (preferredSign > 0) {
    return baseL + step <= 93 ? step : -step
  }
  return baseL - step >= 10 ? -step : step
}

function getSchemeSpecs(scheme: PaletteScheme, baseL: number): SwatchSpec[] {
  switch (scheme) {
    case 'monochromatic': {
      const steps =
        baseL > 75
          ? [-42, -28, -14, 0, 10]
          : baseL < 25
            ? [-10, 0, 14, 28, 42]
            : [-26, -13, 0, 13, 26]
      const baseIndex = steps.indexOf(0)
      return steps.map((lightOffset, idx) => ({
        hueOffset: 0,
        satOffset: idx === baseIndex ? 0 : lightOffset > 0 ? -6 : 4,
        lightOffset,
        isBase: idx === baseIndex,
      }))
    }
    case 'analogous':
      return [
        { hueOffset: -30, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: -15, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 15, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 30, satOffset: 0, lightOffset: 0, isBase: false },
      ]
    case 'complementary': {
      const baseDark = chooseAdaptiveLightnessOffset(baseL, -1, 18)
      const baseLight = chooseAdaptiveLightnessOffset(baseL, 1, 18)
      const compLight = chooseAdaptiveLightnessOffset(baseL, 1, 15)
      return [
        { hueOffset: 0, satOffset: 0, lightOffset: baseDark, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 0, satOffset: 0, lightOffset: baseLight, isBase: false },
        { hueOffset: 180, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 180, satOffset: 0, lightOffset: compLight, isBase: false },
      ]
    }
    case 'triadic': {
      const baseShade = chooseAdaptiveLightnessOffset(baseL, 1, 16)
      const triadShade = chooseAdaptiveLightnessOffset(baseL, -1, 14)
      return [
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 120, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 240, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: baseShade, isBase: false },
        { hueOffset: 240, satOffset: 0, lightOffset: triadShade, isBase: false },
      ]
    }
    case 'tetradic': {
      const accentShade = chooseAdaptiveLightnessOffset(baseL, 1, 16)
      return [
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 60, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 180, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 240, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: accentShade, isBase: false },
      ]
    }
    case 'split-complementary': {
      const baseShade = chooseAdaptiveLightnessOffset(baseL, 1, 16)
      const splitShade = chooseAdaptiveLightnessOffset(baseL, -1, 14)
      return [
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 150, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 210, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: baseShade, isBase: false },
        { hueOffset: 150, satOffset: 0, lightOffset: splitShade, isBase: false },
      ]
    }
    case 'square': {
      const accentShade = chooseAdaptiveLightnessOffset(baseL, 1, 16)
      return [
        { hueOffset: 0, satOffset: 0, lightOffset: 0, isBase: true },
        { hueOffset: 90, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 180, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 270, satOffset: 0, lightOffset: 0, isBase: false },
        { hueOffset: 0, satOffset: 0, lightOffset: accentShade, isBase: false },
      ]
    }
  }
}

function buildPaletteColorFromHex(
  hex: string,
  hue: number,
  hueOffset: number,
  isBase: boolean,
): PaletteColor {
  const rgb = hexToRgb(hex)!
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
  return {
    hex,
    rgb,
    hsl,
    hue: normalizeHue(hue),
    hueOffset,
    isBase,
    textColor: getContrastTextColor(rgb),
  }
}

export function generatePalette(baseInput: string, options: PaletteOptions): PaletteResult | null {
  const baseHex = normalizeHex(baseInput)
  if (!baseHex) return null

  const baseRgb = hexToRgb(baseHex)!
  const baseHsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b)
  const satDelta = clampNumber(options.saturationDelta ?? 0, MIN_DELTA, MAX_DELTA)
  const lightDelta = clampNumber(options.lightnessDelta ?? 0, MIN_DELTA, MAX_DELTA)
  const specs = getSchemeSpecs(options.scheme, baseHsl.l)
  const lockedColors = options.lockedColors ?? []

  const colors: PaletteColor[] = specs.map((spec, index) => {
    const locked = normalizeHex(lockedColors[index] ?? null)
    if (locked) {
      const lockedHsl = hexToHsl(locked)!
      return buildPaletteColorFromHex(locked, lockedHsl.h, spec.hueOffset, spec.isBase)
    }

    const targetHue = normalizeHue(baseHsl.h + spec.hueOffset)
    if (spec.isBase && satDelta === 0 && lightDelta === 0) {
      return buildPaletteColorFromHex(baseHex, targetHue, spec.hueOffset, true)
    }

    const targetSat = clampNumber(baseHsl.s + spec.satOffset + satDelta, 0, 100)
    const minLight = spec.lightOffset === 0 ? 0 : 6
    const maxLight = spec.lightOffset === 0 ? 100 : 95
    const targetLight = clampNumber(baseHsl.l + spec.lightOffset + lightDelta, minLight, maxLight)
    const hex = hslToHex(targetHue, targetSat, targetLight)

    return buildPaletteColorFromHex(hex, targetHue, spec.hueOffset, spec.isBase)
  })

  return {
    baseHex,
    baseRgb,
    baseHsl,
    scheme: options.scheme,
    colors,
  }
}

export function generateRandomBaseHex(): string {
  const h = Math.floor(Math.random() * 360)
  const s = 55 + Math.floor(Math.random() * 36) // 55-90%
  const l = 38 + Math.floor(Math.random() * 26) // 38-63%
  return hslToHex(h, s, l)
}

function sanitizeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^--+/, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || fallback
}

export function exportCssVariables(colors: readonly string[], prefix = 'palette'): string {
  const safePrefix = sanitizeIdentifier(prefix, 'palette')
  const validHexes = colors.map(c => normalizeHex(c)).filter((c): c is string => c !== null)
  if (validHexes.length === 0) {
    return ':root {\n}'
  }
  const lines = validHexes.map((hex, idx) => `  --${safePrefix}-${idx + 1}: ${hex};`)
  return `:root {\n${lines.join('\n')}\n}`
}

export function exportTailwindPalette(colors: readonly string[], tokenName = 'brand'): string {
  const safeToken = sanitizeIdentifier(tokenName, 'brand')
  const validHexes = colors.map(c => normalizeHex(c)).filter((c): c is string => c !== null)
  const shadeKeys = ['100', '200', '300', '400', '500', '600', '700', '800', '900']
  const entries = validHexes.map((hex, idx) => {
    const key = shadeKeys[idx] ?? String((idx + 1) * 100)
    return `        '${key}': '${hex}',`
  })

  return [
    '// tailwind.config.js',
    'export default {',
    '  theme: {',
    '    extend: {',
    '      colors: {',
    `        '${safeToken}': {`,
    ...entries,
    '        },',
    '      },',
    '    },',
    '  },',
    '}',
  ].join('\n')
}

export function renderPaletteToCanvas(
  canvas: HTMLCanvasElement,
  colors: readonly PaletteColor[],
  schemeTitle: string,
  baseHex: string,
): void {
  const width = 1200
  const height = 630
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx || colors.length === 0) return

  // Background
  ctx.fillStyle = '#0F172A'
  ctx.fillRect(0, 0, width, height)

  // Header
  ctx.fillStyle = '#F8FAFC'
  ctx.font = 'bold 28px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillText(`DevToolBox · ${schemeTitle}`, 48, 56)

  ctx.fillStyle = '#94A3B8'
  ctx.font = '18px "JetBrains Mono", monospace'
  ctx.fillText(`Base: ${baseHex.toUpperCase()}`, 48, 88)

  // Swatch columns
  const paddingX = 48
  const topY = 120
  const swatchHeight = 456
  const gap = 16
  const totalWidth = width - paddingX * 2 - gap * (colors.length - 1)
  const colWidth = totalWidth / colors.length

  colors.forEach((swatch, idx) => {
    const x = paddingX + idx * (colWidth + gap)
    ctx.fillStyle = swatch.hex
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, topY, colWidth, swatchHeight, 16)
    } else {
      ctx.rect(x, topY, colWidth, swatchHeight)
    }
    ctx.fill()

    // Labels at bottom of swatch
    ctx.fillStyle = swatch.textColor
    ctx.font = 'bold 22px "JetBrains Mono", monospace'
    ctx.fillText(swatch.hex, x + 18, topY + swatchHeight - 74)

    ctx.font = '14px "JetBrains Mono", monospace'
    ctx.fillText(formatRgb(swatch.rgb), x + 18, topY + swatchHeight - 46)
    ctx.fillText(formatHsl(swatch.hsl), x + 18, topY + swatchHeight - 22)
  })
}
