export type MonitorLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type PatternGroup = 'solid' | 'gradient' | 'contrast' | 'grayscale' | 'sharpness'

export type GradientChannel = 'gray' | 'red' | 'green' | 'blue' | 'rgb'

export type ContrastDirection = 'dark' | 'light'

export type GradientOrientation = 'horizontal' | 'vertical'

export type SharpnessKind = 'vertical-stripes' | 'horizontal-stripes' | 'checkerboard' | 'crosshatch'

export interface LocalizedText {
  'zh-CN': string
  'en-US': string
  'ja-JP': string
}

export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface GrayscaleStep {
  index: number
  value: number
  hex: string
  percent: number
}

export interface ContrastStep {
  index: number
  value: number
  hex: string
  percent: number
  direction: ContrastDirection
}

export interface GradientStop {
  index: number
  positionPercent: number
  rgb: RgbColor
  hex: string
}

export interface MonitorPattern {
  id: string
  group: PatternGroup
  labels: LocalizedText
  issueTag: LocalizedText
  whatToCheck: LocalizedText
  tip: LocalizedText
  /** Solid background color (#RRGGBB) when group === 'solid'. */
  hex?: string
  /** Gradient channel when group === 'gradient'. */
  gradientChannel?: GradientChannel
  /** Contrast ramp direction when group === 'contrast'. */
  contrastDirection?: ContrastDirection
  /** Default step count for contrast or grayscale ramps. */
  defaultSteps?: number
  /** Sharpness pattern kind when group === 'sharpness'. */
  sharpnessKind?: SharpnessKind
  /** Default stripe or grid cell size in CSS px when group === 'sharpness'. */
  defaultSizePx?: number
  /** High-contrast foreground color recommended for HUD text over this pattern. */
  hudForeground: '#000000' | '#FFFFFF'
}

export interface FullscreenDocumentLike {
  fullscreenEnabled?: boolean
  webkitFullscreenEnabled?: boolean
  fullscreenElement?: Element | null
  webkitFullscreenElement?: Element | null
}

export const GRAYSCALE_STEP_PRESETS = [8, 16, 32] as const
export const CONTRAST_STEP_PRESETS = [8, 16, 24] as const
export const SHARPNESS_SIZE_PRESETS = [1, 2, 4] as const

export const MIN_RAMP_STEPS = 2
export const MAX_GRAYSCALE_STEPS = 256
export const MAX_CONTRAST_STEPS = 64
export const MAX_GRADIENT_STOPS = 256
export const MIN_PATTERN_SIZE_PX = 1
export const MAX_PATTERN_SIZE_PX = 32
export const DEFAULT_CONTRAST_DARK_MAX = 45
export const DEFAULT_CONTRAST_LIGHT_MIN = 210

/**
 * Clamp an arbitrary input to an 8-bit integer channel in [0, 255].
 * Non-finite inputs return 0.
 */
export function clampByte(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(255, Math.round(num)))
}

/**
 * Format clamped RGB channels as an uppercase #RRGGBB hex string.
 */
export function rgbToHex(r: unknown, g: unknown, b: unknown): string {
  const toHex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')
  return `#${toHex(clampByte(r))}${toHex(clampByte(g))}${toHex(clampByte(b))}`
}

/**
 * Parse a #RGB or #RRGGBB string into RGB. Returns null for invalid input.
 */
export function parseHexColor(hex: unknown): RgbColor | null {
  if (typeof hex !== 'string') return null
  const cleaned = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    }
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    }
  }
  return null
}

/**
 * Compute IEC 61966-2-1 / WCAG 2.1 relative luminance (0..1) from an RGB object.
 */
export function relativeLuminanceRgb(rgb: RgbColor): number {
  const toLinear = (channel: number) => {
    const c = clampByte(channel) / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const y = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b)
  return Math.max(0, Math.min(1, y))
}

/**
 * Choose pure black or pure white text for highest contrast against a hex color.
 * Returns '#FFFFFF' on invalid input.
 */
export function pickReadableForeground(bgHex: unknown): '#000000' | '#FFFFFF' {
  const rgb = parseHexColor(bgHex)
  if (!rgb) return '#FFFFFF'
  const lum = relativeLuminanceRgb(rgb)
  const contrastBlack = (lum + 0.05) / 0.05
  const contrastWhite = 1.05 / (lum + 0.05)
  return contrastBlack >= contrastWhite ? '#000000' : '#FFFFFF'
}

/**
 * Validate and normalize a requested step count.
 * Returns null if the input is not a finite number or below minSteps.
 */
function normalizeStepCount(count: unknown, minSteps: number, maxSteps: number): number | null {
  if (typeof count === 'boolean' || count === null || count === undefined || count === '') {
    return null
  }
  const num = typeof count === 'number' ? count : Number(count)
  if (!Number.isFinite(num)) return null
  const rounded = Math.trunc(num)
  if (rounded < minSteps) return null
  return Math.min(maxSteps, rounded)
}

/**
 * Generate evenly spaced grayscale ramp steps from black (0) to white (255).
 * Returns [] for invalid or out-of-range counts (< 2 or non-finite).
 */
export function generateGrayscaleSteps(count: unknown): GrayscaleStep[] {
  const n = normalizeStepCount(count, MIN_RAMP_STEPS, MAX_GRAYSCALE_STEPS)
  if (n === null) return []
  const steps: GrayscaleStep[] = []
  for (let i = 0; i < n; i++) {
    const ratio = i / (n - 1)
    const value = Math.round(ratio * 255)
    steps.push({
      index: i,
      value,
      hex: rgbToHex(value, value, value),
      percent: Number((ratio * 100).toFixed(2)),
    })
  }
  return steps
}

/**
 * Generate a near-black (dark) or near-white (light) contrast clipping ramp.
 * - 'dark': starts at 0 and steps up to rangeMax (default 45).
 * - 'light': starts at 255 - rangeMax (default 210) and steps up to 255.
 * Returns [] for invalid direction or invalid count (< 2 or non-finite).
 */
export function generateContrastRamp(
  direction: unknown,
  count: unknown,
  maxDelta: unknown = DEFAULT_CONTRAST_DARK_MAX,
): ContrastStep[] {
  if (direction !== 'dark' && direction !== 'light') return []
  const n = normalizeStepCount(count, MIN_RAMP_STEPS, MAX_CONTRAST_STEPS)
  if (n === null) return []

  const deltaNum = typeof maxDelta === 'number' ? maxDelta : Number(maxDelta)
  const safeDelta = Number.isFinite(deltaNum)
    ? Math.max(1, Math.min(255, Math.round(deltaNum)))
    : DEFAULT_CONTRAST_DARK_MAX

  const startValue = direction === 'dark' ? 0 : 255 - safeDelta
  const endValue = direction === 'dark' ? safeDelta : 255
  const span = endValue - startValue

  const steps: ContrastStep[] = []
  for (let i = 0; i < n; i++) {
    const ratio = i / (n - 1)
    const value = Math.round(startValue + ratio * span)
    steps.push({
      index: i,
      value,
      hex: rgbToHex(value, value, value),
      percent: Number(((value / 255) * 100).toFixed(2)),
      direction,
    })
  }
  return steps
}

/**
 * Generate gradient color stops for a single channel ('gray' | 'red' | 'green' | 'blue')
 * or a 7-stop RGB spectrum ('rgb').
 * Returns [] for invalid channel or invalid stop count (< 2 or non-finite).
 */
export function generateChannelGradientStops(
  channel: unknown,
  count: unknown = 17,
): GradientStop[] {
  if (
    channel !== 'gray' &&
    channel !== 'red' &&
    channel !== 'green' &&
    channel !== 'blue' &&
    channel !== 'rgb'
  ) {
    return []
  }

  const n = normalizeStepCount(count, MIN_RAMP_STEPS, MAX_GRADIENT_STOPS)
  if (n === null) return []

  if (channel === 'rgb') {
    const anchors: RgbColor[] = [
      { r: 255, g: 0, b: 0 },
      { r: 255, g: 255, b: 0 },
      { r: 0, g: 255, b: 0 },
      { r: 0, g: 255, b: 255 },
      { r: 0, g: 0, b: 255 },
      { r: 255, g: 0, b: 255 },
      { r: 255, g: 0, b: 0 },
    ]
    const segments = anchors.length - 1
    const stops: GradientStop[] = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const scaled = t * segments
      const segIdx = Math.min(segments - 1, Math.floor(scaled))
      const localT = scaled - segIdx
      const a = anchors[segIdx]
      const b = anchors[segIdx + 1]
      const r = Math.round(a.r + (b.r - a.r) * localT)
      const g = Math.round(a.g + (b.g - a.g) * localT)
      const bl = Math.round(a.b + (b.b - a.b) * localT)
      stops.push({
        index: i,
        positionPercent: Number((t * 100).toFixed(2)),
        rgb: { r, g, b: bl },
        hex: rgbToHex(r, g, bl),
      })
    }
    return stops
  }

  const stops: GradientStop[] = []
  for (let i = 0; i < n; i++) {
    const ratio = i / (n - 1)
    const v = Math.round(ratio * 255)
    const rgb: RgbColor =
      channel === 'red'
        ? { r: v, g: 0, b: 0 }
        : channel === 'green'
          ? { r: 0, g: v, b: 0 }
          : channel === 'blue'
            ? { r: 0, g: 0, b: v }
            : { r: v, g: v, b: v }
    stops.push({
      index: i,
      positionPercent: Number((ratio * 100).toFixed(2)),
      rgb,
      hex: rgbToHex(rgb.r, rgb.g, rgb.b),
    })
  }
  return stops
}

/**
 * Build a CSS linear-gradient(...) value for the requested channel and orientation.
 * Returns null if channel is invalid.
 */
export function buildCssLinearGradient(
  channel: unknown,
  orientation: GradientOrientation = 'horizontal',
): string | null {
  const dir = orientation === 'vertical' ? 'to bottom' : 'to right'
  if (channel === 'gray') return `linear-gradient(${dir}, #000000 0%, #FFFFFF 100%)`
  if (channel === 'red') return `linear-gradient(${dir}, #000000 0%, #FF0000 100%)`
  if (channel === 'green') return `linear-gradient(${dir}, #000000 0%, #00FF00 100%)`
  if (channel === 'blue') return `linear-gradient(${dir}, #000000 0%, #0000FF 100%)`
  if (channel === 'rgb') {
    return `linear-gradient(${dir}, #FF0000 0%, #FFFF00 16.67%, #00FF00 33.33%, #00FFFF 50%, #0000FF 66.67%, #FF00FF 83.33%, #FF0000 100%)`
  }
  return null
}

/**
 * Clamp a stripe or grid cell size in CSS pixels to [1, 32].
 * Invalid/non-positive values fall back to defaultSize.
 */
export function clampPatternSizePx(sizePx: unknown, defaultSize = 1): number {
  const fallback = Number.isFinite(defaultSize)
    ? Math.max(MIN_PATTERN_SIZE_PX, Math.min(MAX_PATTERN_SIZE_PX, Math.round(defaultSize)))
    : 1
  if (typeof sizePx === 'boolean' || sizePx === null || sizePx === undefined || sizePx === '') {
    return fallback
  }
  const num = typeof sizePx === 'number' ? sizePx : Number(sizePx)
  if (!Number.isFinite(num) || num <= 0) return fallback
  return Math.max(MIN_PATTERN_SIZE_PX, Math.min(MAX_PATTERN_SIZE_PX, Math.round(num)))
}

/**
 * Build a CSS background style object for a sharpness/resolution pattern.
 */
export function buildSharpnessCssStyle(
  kind: SharpnessKind,
  sizePx: unknown = 1,
): {
  backgroundColor: string
  backgroundImage: string
  backgroundSize?: string
  backgroundPosition?: string
} {
  const s = clampPatternSizePx(sizePx, kind === 'checkerboard' ? 2 : kind === 'crosshatch' ? 16 : 1)
  if (kind === 'vertical-stripes') {
    return {
      backgroundColor: '#000000',
      backgroundImage: `repeating-linear-gradient(to right, #000000 0px, #000000 ${s}px, #FFFFFF ${s}px, #FFFFFF ${s * 2}px)`,
    }
  }
  if (kind === 'horizontal-stripes') {
    return {
      backgroundColor: '#000000',
      backgroundImage: `repeating-linear-gradient(to bottom, #000000 0px, #000000 ${s}px, #FFFFFF ${s}px, #FFFFFF ${s * 2}px)`,
    }
  }
  if (kind === 'crosshatch') {
    const step = clampPatternSizePx(sizePx, 16) * 8
    return {
      backgroundColor: '#111111',
      backgroundImage:
        'linear-gradient(to right, rgba(255,255,255,0.85) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.85) 1px, transparent 1px)',
      backgroundSize: `${step}px ${step}px`,
    }
  }
  // checkerboard
  const dbl = s * 2
  return {
    backgroundColor: '#000000',
    backgroundImage:
      'linear-gradient(45deg, #FFFFFF 25%, transparent 25%), linear-gradient(-45deg, #FFFFFF 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #FFFFFF 75%), linear-gradient(-45deg, transparent 75%, #FFFFFF 75%)',
    backgroundSize: `${dbl}px ${dbl}px`,
    backgroundPosition: `0 0, 0 ${s}px, ${s}px -${s}px, -${s}px 0px`,
  }
}

const RAW_PATTERNS: MonitorPattern[] = [
  // Solid uniformity patterns
  {
    id: 'solid-black',
    group: 'solid',
    hex: '#000000',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '纯黑画面', 'en-US': 'Solid Black', 'ja-JP': 'ブラック単色' },
    issueTag: { 'zh-CN': '漏光 / 暗部泛白', 'en-US': 'Backlight bleed / glow', 'ja-JP': '光漏れ・IPSグロー' },
    whatToCheck: {
      'zh-CN': '检查屏幕四角和边缘是否存在漏光（Backlight Bleed）、IPS Glow 泛白或局部亮点异常。',
      'en-US': 'Check screen corners and edges for backlight bleed, IPS glow, or uneven dark patches.',
      'ja-JP': '画面の四隅や端のバックライト漏れ、IPSグロー、黒の均一性を確認します。',
    },
    tip: {
      'zh-CN': '建议调低室内光线并保持正常观看距离观察。',
      'en-US': 'Dim room lighting and view from your normal seating distance.',
      'ja-JP': '照明を少し落とし、通常の視聴距離で確認してください。',
    },
  },
  {
    id: 'solid-white',
    group: 'solid',
    hex: '#FFFFFF',
    hudForeground: '#000000',
    labels: { 'zh-CN': '纯白画面', 'en-US': 'Solid White', 'ja-JP': 'ホワイト単色' },
    issueTag: { 'zh-CN': '均匀性 / 偏色', 'en-US': 'Uniformity / tint', 'ja-JP': '輝度ムラ・色かぶり' },
    whatToCheck: {
      'zh-CN': '检查亮度是否均匀（暗角/阴阳屏）、色温是否整体偏黄或偏蓝，以及是否有脏屏阴影。',
      'en-US': 'Inspect brightness uniformity, vignetting, warm/cool color tint shifts, and dirty screen effect.',
      'ja-JP': '輝度ムラ（周辺減光・左右の色差）、黄ばみ/青みなどの色かぶり、画面汚れを確認します。',
    },
    tip: {
      'zh-CN': '将眼睛从左到右缓慢扫过，对比左右与上下区域白底是否一致。',
      'en-US': 'Scan slowly across the panel to compare white balance from edge to edge.',
      'ja-JP': '視線を左右上下に動かして、端と中央の白さが一致するか比較します。',
    },
  },
  {
    id: 'solid-red',
    group: 'solid',
    hex: '#FF0000',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '纯红画面', 'en-US': 'Solid Red', 'ja-JP': 'レッド単色' },
    issueTag: { 'zh-CN': '红通道均匀性', 'en-US': 'Red uniformity', 'ja-JP': '赤チャンネル均一性' },
    whatToCheck: {
      'zh-CN': '检查红色通道发光均匀性、饱和度过冲或局部色斑与红偏色块。',
      'en-US': 'Check red channel uniformity, oversaturation, blotches, or localized tint patches.',
      'ja-JP': '赤チャンネルの発色均一性、色ムラ、部分的な異常がないか確認します。',
    },
    tip: {
      'zh-CN': '广色域显示器若显得刺眼属正常现象，重点看均匀度。',
      'en-US': 'Wide-gamut displays may look very vivid; focus on smooth evenness.',
      'ja-JP': '広色域モニターでは鮮やかに見えますが、ムラの有無に注目してください。',
    },
  },
  {
    id: 'solid-green',
    group: 'solid',
    hex: '#00FF00',
    hudForeground: '#000000',
    labels: { 'zh-CN': '纯绿画面', 'en-US': 'Solid Green', 'ja-JP': 'グリーン単色' },
    issueTag: { 'zh-CN': '绿通道均匀性', 'en-US': 'Green uniformity', 'ja-JP': '緑チャンネル均一性' },
    whatToCheck: {
      'zh-CN': '人眼对绿色最敏感，适合排查屏幕整体亮度起伏、轻微条纹与面板压痕。',
      'en-US': 'Human eyes are most sensitive to green—ideal for spotting subtle brightness ripples or faint banding.',
      'ja-JP': '人間の目が最も敏感な緑色で、微細な輝度ムラや縦横のうねりを確認します。',
    },
    tip: {
      'zh-CN': '注意观察屏幕中部与边缘是否存在轻微亮度或色相过渡。',
      'en-US': 'Look for gentle hue or luminance drift between the center and edges.',
      'ja-JP': '中央と周辺でわずかな色相・明るさの差がないか確認します。',
    },
  },
  {
    id: 'solid-blue',
    group: 'solid',
    hex: '#0000FF',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '纯蓝画面', 'en-US': 'Solid Blue', 'ja-JP': 'ブルー単色' },
    issueTag: { 'zh-CN': '蓝通道均匀性', 'en-US': 'Blue uniformity', 'ja-JP': '青チャンネル均一性' },
    whatToCheck: {
      'zh-CN': '检查蓝色通道是否平滑均匀，排查蓝光不均或边角泛紫/泛暗。',
      'en-US': 'Inspect blue channel evenness and check for dark corners or purple tinting.',
      'ja-JP': '青チャンネルの均一性や、四隅の暗さ・紫がかりがないか確認します。',
    },
    tip: {
      'zh-CN': '关闭“护眼模式 / 夜览”后检测，避免色温被系统修改。',
      'en-US': 'Disable Night Shift / Eye Comfort modes first for accurate color judgment.',
      'ja-JP': '正確な確認のため、夜間モードやブルーライトカットをオフにしてください。',
    },
  },

  // Smooth gradients (color banding)
  {
    id: 'gradient-gray',
    group: 'gradient',
    gradientChannel: 'gray',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '灰度渐变', 'en-US': 'Grayscale Gradient', 'ja-JP': 'グレースケールグラデーション' },
    issueTag: { 'zh-CN': '色带 / 断层', 'en-US': 'Color banding', 'ja-JP': 'バンディング・階調飛び' },
    whatToCheck: {
      'zh-CN': '检查从纯黑到纯白的平滑过渡，排查明显竖纹阶梯（色带 Banding）或 6-bit+FRC 抖动闪烁。',
      'en-US': 'Check for smooth black-to-white transition without visible stepped bands or dithering shimmer.',
      'ja-JP': '黒から白への滑らかな移行を確認し、階段状の階調飛び（バンディング）がないか見ます。',
    },
    tip: {
      'zh-CN': '可切换水平/垂直方向对比面板在不同轴向上的色带表现。',
      'en-US': 'Toggle horizontal/vertical orientation to compare banding along both axes.',
      'ja-JP': '水平・垂直を切り替えて、縦横どちらでも滑らかか確認してください。',
    },
  },
  {
    id: 'gradient-red',
    group: 'gradient',
    gradientChannel: 'red',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '红色渐变', 'en-US': 'Red Gradient', 'ja-JP': 'レッドグラデーション' },
    issueTag: { 'zh-CN': '红色色带', 'en-US': 'Red banding', 'ja-JP': '赤の階調飛び' },
    whatToCheck: {
      'zh-CN': '检查黑到纯红的渐变是否顺滑，识别暗红区域发黑断层或亮红过饱和截断。',
      'en-US': 'Check black-to-red smoothness for shadow stepping or clipped bright reds.',
      'ja-JP': '黒から赤への滑らかさを確認し、暗部の潰れや明部の飽和飛びがないか見ます。',
    },
    tip: {
      'zh-CN': '色带若只在暗部出现，通常与 Gamma 设置或 8-bit 输出范围（Limited/Full）有关。',
      'en-US': 'Shadow banding often relates to gamma settings or Limited vs Full RGB output range.',
      'ja-JP': '暗部の段差はガンマ設定や RGB 出力レンジ（リミテッド／フル）が影響します。',
    },
  },
  {
    id: 'gradient-green',
    group: 'gradient',
    gradientChannel: 'green',
    hudForeground: '#000000',
    labels: { 'zh-CN': '绿色渐变', 'en-US': 'Green Gradient', 'ja-JP': 'グリーングラデーション' },
    issueTag: { 'zh-CN': '绿色色带', 'en-US': 'Green banding', 'ja-JP': '緑の階調飛び' },
    whatToCheck: {
      'zh-CN': '检查黑到纯绿的阶梯断层与亮度跃变，绿色断层最容易被肉眼察觉。',
      'en-US': 'Check black-to-green transitions for visible steps or abrupt luminance jumps.',
      'ja-JP': '黒から緑への階調飛びや輝度の急変がないか確認します。',
    },
    tip: {
      'zh-CN': '若看到明显的垂直分界线，可尝试检查显卡色彩深度设置。',
      'en-US': 'If sharp vertical steps appear, check your GPU color depth and scaling settings.',
      'ja-JP': '目立つ境目が出る場合は、GPU の色深度設定（8bit/10bit）を確認してください。',
    },
  },
  {
    id: 'gradient-blue',
    group: 'gradient',
    gradientChannel: 'blue',
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '蓝色渐变', 'en-US': 'Blue Gradient', 'ja-JP': 'ブルーグラデーション' },
    issueTag: { 'zh-CN': '蓝色色带', 'en-US': 'Blue banding', 'ja-JP': '青の階調飛び' },
    whatToCheck: {
      'zh-CN': '检查黑到纯蓝的平滑程度，蓝通道常在暗部率先出现阶梯感或噪点。',
      'en-US': 'Inspect black-to-blue gradients; blue channels often show shadow banding or noise first.',
      'ja-JP': '黒から青への階調を確認します。青チャンネルは暗部で段差が出やすい色です。',
    },
    tip: {
      'zh-CN': '在正常亮度下近看暗部 1/4 区域，确认过渡自然。',
      'en-US': 'Inspect the darkest quarter closely at normal brightness.',
      'ja-JP': '通常の明るさで左（暗い）側 1/4 の変化が自然か確認します。',
    },
  },
  {
    id: 'gradient-rgb',
    group: 'gradient',
    gradientChannel: 'rgb',
    hudForeground: '#000000',
    labels: { 'zh-CN': 'RGB 全色谱渐变', 'en-US': 'RGB Spectrum Gradient', 'ja-JP': 'RGB スペクトルグラデーション' },
    issueTag: { 'zh-CN': '色域过渡 / 色彩断层', 'en-US': 'Color transitions', 'ja-JP': '色域移行・色割れ' },
    whatToCheck: {
      'zh-CN': '检查红→黄→绿→青→蓝→品红→红全色谱是否过渡顺滑，排查某一段色彩过宽、发灰或断层。',
      'en-US': 'Verify smooth red–yellow–green–cyan–blue–magenta transitions with no flat or clipped hues.',
      'ja-JP': '赤→黄→緑→シアン→青→マゼンタ→赤の全色相で色割れや偏りがないか確認します。',
    },
    tip: {
      'zh-CN': '观察纯黄与纯青过渡区，过饱和屏幕容易显得边界偏窄。',
      'en-US': 'Pay attention to yellow and cyan bands, which often reveal clipping.',
      'ja-JP': '黄色とシアンの帯付近はクリッピングが表れやすいので注視してください。',
    },
  },

  // Contrast clipping steps
  {
    id: 'contrast-dark',
    group: 'contrast',
    contrastDirection: 'dark',
    defaultSteps: 16,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '暗部对比度阶梯', 'en-US': 'Dark Contrast Steps', 'ja-JP': '暗部コントラスト段階' },
    issueTag: { 'zh-CN': '暗部细节丢失（死黑）', 'en-US': 'Black crush / clipping', 'ja-JP': '黒つぶれ・暗部階調落ち' },
    whatToCheck: {
      'zh-CN': '从 RGB 0 到 RGB 45 逐级递亮，检查最左侧若干暗格是否能彼此区分，排查暗部死黑截断。',
      'en-US': 'Steps from RGB 0 to 45—check whether adjacent dark bars remain distinct without crushing to black.',
      'ja-JP': 'RGB 0〜45 の段階表示で、左端の暗いバー同士が黒つぶれせず識別できるか確認します。',
    },
    tip: {
      'zh-CN': '若前 2–3 格完全融为纯黑，可适当提高亮度或切换至 Full RGB（0–255）输出。',
      'en-US': 'If the first 2–3 bars blend into solid black, raise brightness or switch GPU output to Full RGB (0–255).',
      'ja-JP': '左端の数段が全く見分けられない場合は、輝度やフルレンジ RGB 出力を確認してください。',
    },
  },
  {
    id: 'contrast-light',
    group: 'contrast',
    contrastDirection: 'light',
    defaultSteps: 16,
    hudForeground: '#000000',
    labels: { 'zh-CN': '亮部对比度阶梯', 'en-US': 'Light Contrast Steps', 'ja-JP': '明部コントラスト段階' },
    issueTag: { 'zh-CN': '亮部过曝丢失（死白）', 'en-US': 'White clipping', 'ja-JP': '白飛び・明部階調落ち' },
    whatToCheck: {
      'zh-CN': '从 RGB 210 到 RGB 255 逐级递亮，检查最右侧若干亮格是否清晰可分，排查高光过曝死白。',
      'en-US': 'Steps from RGB 210 to 255—verify the brightest bars stay distinguishable without clipping to white.',
      'ja-JP': 'RGB 210〜255 の段階表示で、右端の明るいバーが白飛びせず見分けられるか確認します。',
    },
    tip: {
      'zh-CN': '若末尾数格融为一片纯白，适当降低显示器“对比度”参数即可恢复高光层次。',
      'en-US': 'If the top bars merge into flat white, lowering the monitor contrast slider usually restores detail.',
      'ja-JP': '右端の数段が白く潰れる場合は、モニターのコントラスト設定を少し下げてください。',
    },
  },

  // Grayscale ramp
  {
    id: 'grayscale-steps',
    group: 'grayscale',
    defaultSteps: 16,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '灰阶阶梯', 'en-US': 'Grayscale Steps', 'ja-JP': 'グレースケール段階' },
    issueTag: { 'zh-CN': '灰阶分辨 / 偏色', 'en-US': 'Grayscale separation / tint', 'ja-JP': '階調分離・グレーの色偏り' },
    whatToCheck: {
      'zh-CN': '检查 8/16/32 级灰阶相邻色块边界清晰、递进均匀，且中灰阶没有发绿、发粉或发青偏色。',
      'en-US': 'Verify every step from black to white is distinct and neutral gray with no green/pink/cyan cast.',
      'ja-JP': '黒から白までの各段階が均一に分かれ、中間グレーに緑・ピンク・青みがないか確認します。',
    },
    tip: {
      'zh-CN': '可切换 8 / 16 / 32 级并开关数值标注，对比细节区分能力。',
      'en-US': 'Switch between 8, 16, and 32 steps and toggle labels to judge step separation.',
      'ja-JP': '8 / 16 / 32 段階と数値ラベルのオン・オフを切り替えて確認できます。',
    },
  },

  // Sharpness / resolution stripe patterns
  {
    id: 'sharpness-vertical',
    group: 'sharpness',
    sharpnessKind: 'vertical-stripes',
    defaultSizePx: 1,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '垂直细条纹（清晰度）', 'en-US': 'Vertical Fine Stripes', 'ja-JP': '垂直細線（鮮鋭度）' },
    issueTag: { 'zh-CN': '模糊 / 摩尔纹 / 锐化过头', 'en-US': 'Blur / moiré / halos', 'ja-JP': 'ぼけ・モアレ・輪郭強調' },
    whatToCheck: {
      'zh-CN': '检查 1px/2px 黑白垂直细线是否锐利分明，有无波浪摩尔纹、彩色镶边或非原生分辨率缩放模糊。',
      'en-US': 'Check if 1px/2px vertical black-and-white stripes stay crisp without moiré, color fringing, or scaling blur.',
      'ja-JP': '1px/2px の白黒縦縞がくっきり表示され、モアレ・色ズレ・拡大ぼけがないか確認します。',
    },
    tip: {
      'zh-CN': '请确保系统显示缩放与显示器处于原生分辨率（100% 最佳测试 1px 点对点）。',
      'en-US': 'For true 1px pixel mapping, test at native resolution with 100% display scaling.',
      'ja-JP': '1px ドットバイドットの確認は、ネイティブ解像度・表示倍率 100% が最適です。',
    },
  },
  {
    id: 'sharpness-horizontal',
    group: 'sharpness',
    sharpnessKind: 'horizontal-stripes',
    defaultSizePx: 1,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '水平细条纹（清晰度）', 'en-US': 'Horizontal Fine Stripes', 'ja-JP': '水平細線（鮮鋭度）' },
    issueTag: { 'zh-CN': '闪烁 / 缩放模糊', 'en-US': 'Flicker / scaling blur', 'ja-JP': 'ちらつき・スケーリングぼけ' },
    whatToCheck: {
      'zh-CN': '检查水平黑白细线是否稳定无闪烁、边缘是否整齐清晰，排查行间串扰与缩放插值发虚。',
      'en-US': 'Inspect horizontal stripes for flicker, line crosstalk, or uneven interpolation thickness.',
      'ja-JP': '横縞のちらつき、線の太さのムラ、補間ぼけがないか確認します。',
    },
    tip: {
      'zh-CN': '如果 1px 条纹显得灰蒙蒙不均匀，通常是因为开启了非整数倍系统缩放。',
      'en-US': 'Uneven gray bands on 1px lines usually indicate non-integer OS scaling.',
      'ja-JP': '1px の縞が灰色の帯に見える場合、整数以外の表示倍率が原因のことがあります。',
    },
  },
  {
    id: 'sharpness-checkerboard',
    group: 'sharpness',
    sharpnessKind: 'checkerboard',
    defaultSizePx: 2,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '精细棋盘格（摩尔纹）', 'en-US': 'Fine Checkerboard', 'ja-JP': '微細チェッカーボード' },
    issueTag: { 'zh-CN': '锐化光晕 / 闪烁 / 相位', 'en-US': 'Oversharpening / phase flicker', 'ja-JP': 'モアレ・シャープネス過剰' },
    whatToCheck: {
      'zh-CN': '检查精细棋盘格是否整体均匀无水波纹闪烁，排查过强锐化、色度抽样（4:2:0）与像素响应拖影。',
      'en-US': 'Spot moiré waves, excessive sharpness halos, flicker, or chroma subsampling (4:2:0) artifacts.',
      'ja-JP': '細かい市松模様で波打ちモアレ、シャープネス過剰、ちらつき、色にじみを確認します。',
    },
    tip: {
      'zh-CN': '稍退后观察整体，若出现大块明暗波动或泛绿/泛紫闪烁即说明锐化或缩放异常。',
      'en-US': 'Step back slightly—large wave patterns or tint flicker reveal scaling or sharpening issues.',
      'ja-JP': '少し離れて見て、大きな波模様や色付きちらつきが出ないか確認してください。',
    },
  },
  {
    id: 'sharpness-crosshatch',
    group: 'sharpness',
    sharpnessKind: 'crosshatch',
    defaultSizePx: 4,
    hudForeground: '#FFFFFF',
    labels: { 'zh-CN': '几何网格线（对齐）', 'en-US': 'Geometry Grid', 'ja-JP': '幾何学グリッド線' },
    issueTag: { 'zh-CN': '边缘裁切 / 歪斜', 'en-US': 'Overscan / alignment', 'ja-JP': 'オーバースキャン・傾き' },
    whatToCheck: {
      'zh-CN': '检查全屏细网格是否平直、正方形比例是否准确，排查边缘画面被裁切（过扫描）或四角畸变。',
      'en-US': 'Check that grid lines are straight, cells look square, and edges are not cropped (overscan).',
      'ja-JP': '格子線が真っ直ぐで正方形に見えるか、画面端が切れていないか確認します。',
    },
    tip: {
      'zh-CN': '外接电视或投影仪若四周线条贴边被截断，需将比例设为“点对点 / Just Scan”。',
      'en-US': 'On TVs or projectors, cropped outer borders mean overscan should be disabled (Just Scan / 1:1).',
      'ja-JP': 'テレビやプロジェクターで端が切れる場合はオーバースキャンを無効にしてください。',
    },
  },
]

/**
 * Return a fresh copy of the full ordered monitor test pattern list.
 */
export function buildMonitorPatterns(): MonitorPattern[] {
  return RAW_PATTERNS.map(p => ({
    ...p,
    labels: { ...p.labels },
    issueTag: { ...p.issueTag },
    whatToCheck: { ...p.whatToCheck },
    tip: { ...p.tip },
  }))
}

/**
 * Filter patterns by group, or return all patterns when group === 'all' or omitted.
 */
export function filterPatternsByGroup(
  patterns: readonly MonitorPattern[],
  group: PatternGroup | 'all' | string = 'all',
): MonitorPattern[] {
  if (!Array.isArray(patterns)) return []
  if (!group || group === 'all') return [...patterns]
  return patterns.filter(p => p.group === group)
}

/**
 * Clamp a pattern index into [0, length - 1].
 * Returns 0 for invalid/empty length or non-finite index.
 */
export function clampPatternIndex(index: unknown, length: number): number {
  const safeLen = Number.isFinite(length) ? Math.floor(length) : 0
  if (safeLen <= 0) return 0
  if (typeof index === 'boolean' || index === null || index === undefined || index === '') return 0
  const num = typeof index === 'number' ? index : Number(index)
  if (!Number.isFinite(num)) return 0
  const truncated = Math.trunc(num)
  if (truncated < 0) return 0
  if (truncated >= safeLen) return safeLen - 1
  return truncated
}

/**
 * Step a pattern index forward or backward by delta.
 * Wraps modulo length by default; clamps to [0, length - 1] when wrap is false.
 * Returns 0 for empty/invalid length.
 */
export function stepPatternIndex(
  current: unknown,
  delta: unknown,
  length: number,
  wrap = true,
): number {
  const safeLen = Number.isFinite(length) ? Math.floor(length) : 0
  if (safeLen <= 0) return 0

  const base = clampPatternIndex(current, safeLen)
  if (typeof delta === 'boolean' || delta === null || delta === undefined || delta === '') return base
  const stepNum = typeof delta === 'number' ? delta : Number(delta)
  if (!Number.isFinite(stepNum)) return base

  const rawNext = base + Math.trunc(stepNum)
  if (!wrap) {
    return Math.max(0, Math.min(safeLen - 1, rawNext))
  }
  return ((rawNext % safeLen) + safeLen) % safeLen
}

/**
 * Safely retrieve a pattern by index using clamped bounds.
 */
export function getPatternAtIndex(
  patterns: readonly MonitorPattern[],
  index: unknown,
): MonitorPattern | null {
  if (!Array.isArray(patterns) || patterns.length === 0) return null
  return patterns[clampPatternIndex(index, patterns.length)] ?? null
}

/**
 * Look up a pattern by its stable id. Returns null if not found or invalid.
 */
export function getPatternById(
  patterns: readonly MonitorPattern[],
  id: unknown,
): MonitorPattern | null {
  if (!Array.isArray(patterns) || typeof id !== 'string' || !id) return null
  return patterns.find(p => p.id === id) ?? null
}

/**
 * Check whether the browser exposes the Fullscreen API (standard or webkit-prefixed).
 */
export function isFullscreenApiSupported(doc?: FullscreenDocumentLike | null): boolean {
  const target: FullscreenDocumentLike | null =
    doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null)
  if (!target) return false
  return target.fullscreenEnabled === true || target.webkitFullscreenEnabled === true
}
