export type ColorVisionType =
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia'

export interface RgbColor {
  r: number
  g: number
  b: number
}

export type HexParseError = 'empty' | 'invalid'

export type HexParseResult =
  | { ok: true; hex: string; rgb: RgbColor }
  | { ok: false; error: HexParseError }

export interface SimulatedSwatch {
  type: ColorVisionType
  rgb: RgbColor
  hex: string
}

export interface ExamplePalette {
  id: string
  colors: string[]
}

export interface ConfusablePair {
  indexA: number
  indexB: number
  hexA: string
  hexB: string
  simHexA: string
  simHexB: string
  deltaE: number
}

export interface VisionDistinguishability {
  type: ColorVisionType
  minDeltaE: number
  confusablePairs: ConfusablePair[]
  status: 'good' | 'caution' | 'poor'
}

export const COLOR_VISION_TYPES: ColorVisionType[] = [
  'protanopia',
  'deuteranopia',
  'tritanopia',
  'achromatopsia',
]

/**
 * Standard 3x3 simulation matrices in linear sRGB space:
 * - Protanopia / Deuteranopia / Tritanopia: Viénot et al. (1999) & Machado et al. (2009)
 * - Achromatopsia: ITU-R BT.709 relative luminance
 */
export const SIMULATION_MATRICES: Record<
  ColorVisionType,
  readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ]
> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
}

export const EXAMPLE_PALETTES: ExamplePalette[] = [
  {
    id: 'red-green-alert',
    colors: ['#EF4444', '#22C55E', '#F59E0B', '#1E293B'],
  },
  {
    id: 'blue-purple-gradient',
    colors: ['#2563EB', '#4F46E5', '#7C3AED', '#C026D3'],
  },
  {
    id: 'traffic-light',
    colors: ['#DC2626', '#FACC15', '#16A34A'],
  },
  {
    id: 'chart-palette',
    colors: ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#D55E00'],
  },
]

// Precomputed LUT for fast sRGB [0..255] -> linear [0..1] conversion
const SRGB_TO_LINEAR_LUT = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const c = i / 255
  SRGB_TO_LINEAR_LUT[i] =
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function linearToSrgbByte(linear: number): number {
  const clamped = linear <= 0 ? 0 : linear >= 1 ? 1 : linear
  const srgb =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(srgb * 255)))
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

export function parseHexColor(raw: string): HexParseResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty' }
  }

  const match = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
  if (!match) {
    return { ok: false, error: 'invalid' }
  }

  let digits = match[1]
  if (digits.length === 3) {
    digits = digits
      .split('')
      .map(ch => ch + ch)
      .join('')
  }

  const r = parseInt(digits.slice(0, 2), 16)
  const g = parseInt(digits.slice(2, 4), 16)
  const b = parseInt(digits.slice(4, 6), 16)
  const rgb = { r, g, b }

  return {
    ok: true,
    hex: rgbToHex(rgb),
    rgb,
  }
}

export function simulateRgb(rgb: RgbColor, type: ColorVisionType): RgbColor {
  const rIdx = Math.max(0, Math.min(255, Math.round(rgb.r)))
  const gIdx = Math.max(0, Math.min(255, Math.round(rgb.g)))
  const bIdx = Math.max(0, Math.min(255, Math.round(rgb.b)))

  const lr = SRGB_TO_LINEAR_LUT[rIdx]
  const lg = SRGB_TO_LINEAR_LUT[gIdx]
  const lb = SRGB_TO_LINEAR_LUT[bIdx]

  const [m0, m1, m2] = SIMULATION_MATRICES[type]
  const sr = m0[0] * lr + m0[1] * lg + m0[2] * lb
  const sg = m1[0] * lr + m1[1] * lg + m1[2] * lb
  const sb = m2[0] * lr + m2[1] * lg + m2[2] * lb

  return {
    r: linearToSrgbByte(sr),
    g: linearToSrgbByte(sg),
    b: linearToSrgbByte(sb),
  }
}

export function simulateHex(hexInput: string, type: ColorVisionType): string | null {
  const parsed = parseHexColor(hexInput)
  if (!parsed.ok) return null
  return rgbToHex(simulateRgb(parsed.rgb, type))
}

export function simulateAllVisionTypes(
  rgb: RgbColor
): Record<ColorVisionType, SimulatedSwatch> {
  const result = {} as Record<ColorVisionType, SimulatedSwatch>
  for (const type of COLOR_VISION_TYPES) {
    const simRgb = simulateRgb(rgb, type)
    result[type] = {
      type,
      rgb: simRgb,
      hex: rgbToHex(simRgb),
    }
  }
  return result
}

/**
 * Transform an RGBA pixel buffer in-place or into `dst` using the selected vision matrix.
 */
export function simulateRgbaBuffer(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  type: ColorVisionType
): void {
  const [m0, m1, m2] = SIMULATION_MATRICES[type]
  const m00 = m0[0]
  const m01 = m0[1]
  const m02 = m0[2]
  const m10 = m1[0]
  const m11 = m1[1]
  const m12 = m1[2]
  const m20 = m2[0]
  const m21 = m2[1]
  const m22 = m2[2]

  for (let i = 0; i < src.length; i += 4) {
    const lr = SRGB_TO_LINEAR_LUT[src[i]]
    const lg = SRGB_TO_LINEAR_LUT[src[i + 1]]
    const lb = SRGB_TO_LINEAR_LUT[src[i + 2]]

    const sr = m00 * lr + m01 * lg + m02 * lb
    const sg = m10 * lr + m11 * lg + m12 * lb
    const sb = m20 * lr + m21 * lg + m22 * lb

    dst[i] = linearToSrgbByte(sr)
    dst[i + 1] = linearToSrgbByte(sg)
    dst[i + 2] = linearToSrgbByte(sb)
    dst[i + 3] = src[i + 3]
  }
}

function rgbToLab(rgb: RgbColor): { l: number; a: number; b: number } {
  const r = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.r)))]
  const g = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.g)))]
  const b = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.b)))]

  // sRGB D65 -> XYZ
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883

  const f = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116

  const fx = f(x)
  const fy = f(y)
  const fz = f(z)

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  }
}

export function calculateDeltaE(c1: RgbColor, c2: RgbColor): number {
  const lab1 = rgbToLab(c1)
  const lab2 = rgbToLab(c2)
  const dl = lab1.l - lab2.l
  const da = lab1.a - lab2.a
  const db = lab1.b - lab2.b
  return Math.sqrt(dl * dl + da * da + db * db)
}

export function getRelativeLuminance(rgb: RgbColor): number {
  const lr = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.r)))]
  const lg = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.g)))]
  const lb = SRGB_TO_LINEAR_LUT[Math.max(0, Math.min(255, Math.round(rgb.b)))]
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

export function getContrastingTextColor(rgb: RgbColor): '#000000' | '#FFFFFF' {
  return getRelativeLuminance(rgb) > 0.35 ? '#000000' : '#FFFFFF'
}

/**
 * Evaluate whether colors in a palette remain perceptually distinguishable under each simulation.
 * Uses CIE76 ΔE < 15 as a confusable threshold.
 */
export function analyzePaletteDistinguishability(
  colors: Array<{ hex: string; rgb: RgbColor }>
): VisionDistinguishability[] {
  if (colors.length < 2) {
    return COLOR_VISION_TYPES.map(type => ({
      type,
      minDeltaE: Infinity,
      confusablePairs: [],
      status: 'good',
    }))
  }

  return COLOR_VISION_TYPES.map(type => {
    const simulated = colors.map(c => {
      const simRgb = simulateRgb(c.rgb, type)
      return { origHex: c.hex, simRgb, simHex: rgbToHex(simRgb) }
    })

    let minDeltaE = Infinity
    const confusablePairs: ConfusablePair[] = []

    for (let i = 0; i < simulated.length; i++) {
      for (let j = i + 1; j < simulated.length; j++) {
        const deltaE = calculateDeltaE(simulated[i].simRgb, simulated[j].simRgb)
        if (deltaE < minDeltaE) {
          minDeltaE = deltaE
        }
        if (deltaE < 15) {
          confusablePairs.push({
            indexA: i,
            indexB: j,
            hexA: simulated[i].origHex,
            hexB: simulated[j].origHex,
            simHexA: simulated[i].simHex,
            simHexB: simulated[j].simHex,
            deltaE,
          })
        }
      }
    }

    const status: 'good' | 'caution' | 'poor' =
      confusablePairs.some(p => p.deltaE < 8)
        ? 'poor'
        : confusablePairs.length > 0 || minDeltaE < 22
          ? 'caution'
          : 'good'

    return {
      type,
      minDeltaE,
      confusablePairs,
      status,
    }
  })
}
