export type PrinterLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type PaperSizeId = 'a4' | 'letter' | 'a5' | 'legal' | 'b5' | 'a3'

export type PaperOrientation = 'portrait' | 'landscape'

export type RulerUnit = 'mm' | 'inch'

export type PatternId =
  | 'solid-blocks'
  | 'grayscale-ramp'
  | 'color-bars'
  | 'fine-lines-text'
  | 'margin-ruler'

export interface LocalizedText {
  'zh-CN': string
  'en-US': string
  'ja-JP': string
}

export interface PaperSizeSpec {
  id: PaperSizeId
  label: LocalizedText
  /** Nominal portrait width in millimeters */
  widthMm: number
  /** Nominal portrait height in millimeters */
  heightMm: number
  /** CSS @page size keyword or exact dimensions */
  cssSize: string
}

export interface OrientedPaperDimensions {
  id: PaperSizeId
  orientation: PaperOrientation
  widthMm: number
  heightMm: number
  widthIn: number
  heightIn: number
  aspectRatio: number
  cssPageSize: string
}

export interface MarginScaleInput {
  paperId: PaperSizeId | string | null | undefined
  orientation: PaperOrientation | string | null | undefined
  marginMm: number | string | null | undefined
  scalePercent?: number | string | null | undefined
  unprintableEdgeMm?: number | string | null | undefined
}

export interface MarginScaleEstimate {
  paper: OrientedPaperDimensions
  requestedMarginMm: number
  clampedMarginMm: number
  wasMarginClamped: boolean
  unprintableEdgeMm: number
  requestedScalePercent: number
  clampedScalePercent: number
  wasScaleClamped: boolean
  contentWidthMm: number
  contentHeightMm: number
  contentWidthIn: number
  contentHeightIn: number
  scaledContentWidthMm: number
  scaledContentHeightMm: number
  printableAreaRatio: number
  fitScalePercent: number
  willClipAtEdge: boolean
  willOverflowPage: boolean
}

export interface PrinterPatternMeta {
  id: PatternId
  labels: LocalizedText
  purpose: LocalizedText
  checkTip: LocalizedText
  defaultEnabled: boolean
  usesColor: boolean
}

export interface ColorPatch {
  id: string
  label: string
  shortLabel: string
  hex: string
  textHex: '#000000' | '#FFFFFF'
  channel: 'cmyk' | 'rgb' | 'neutral'
  cmykText: string
}

export interface GrayscaleStep {
  index: number
  inkPercent: number
  luminance: number
  hex: string
  textHex: '#000000' | '#FFFFFF'
}

export interface ColorBarRow {
  id: string
  label: string
  channel: 'cmyk' | 'rgb' | 'neutral'
  swatches: {
    densityPercent: number
    hex: string
    textHex: '#000000' | '#FFFFFF'
  }[]
}

export interface LineWidthStep {
  id: string
  widthPt: number
  widthMm: number
  widthPx96: number
  label: string
}

export interface TextSizeSample {
  pt: number
  mm: number
  weight: 400 | 700
}

export interface RulerTick {
  index: number
  value: number
  positionMm: number
  positionPercent: number
  level: 'major' | 'mid' | 'minor'
  label: string | null
}

export const MM_PER_INCH = 25.4
export const PT_PER_INCH = 72
export const CSS_PX_PER_INCH = 96

export const MIN_MARGIN_MM = 0
export const MAX_MARGIN_MM = 40
export const DEFAULT_MARGIN_MM = 10
export const DEFAULT_UNPRINTABLE_EDGE_MM = 4.2

export const MIN_SCALE_PERCENT = 25
export const MAX_SCALE_PERCENT = 200
export const DEFAULT_SCALE_PERCENT = 100

export const GRAYSCALE_STEP_PRESETS = [8, 11, 16] as const
export const DEFAULT_GRAYSCALE_STEPS = 11
export const COLOR_BAR_DENSITIES = [100, 75, 50, 25, 10] as const

export const MARGIN_PRESETS_MM = [0, 5, 10, 15, 20] as const

export const PAPER_SIZES: readonly PaperSizeSpec[] = [
  {
    id: 'a4',
    label: { 'zh-CN': 'A4 (210 × 297 mm)', 'en-US': 'A4 (210 × 297 mm)', 'ja-JP': 'A4 (210 × 297 mm)' },
    widthMm: 210,
    heightMm: 297,
    cssSize: 'A4',
  },
  {
    id: 'letter',
    label: { 'zh-CN': 'Letter (215.9 × 279.4 mm)', 'en-US': 'Letter (8.5 × 11 in)', 'ja-JP': 'Letter (215.9 × 279.4 mm)' },
    widthMm: 215.9,
    heightMm: 279.4,
    cssSize: 'letter',
  },
  {
    id: 'a5',
    label: { 'zh-CN': 'A5 (148 × 210 mm)', 'en-US': 'A5 (148 × 210 mm)', 'ja-JP': 'A5 (148 × 210 mm)' },
    widthMm: 148,
    heightMm: 210,
    cssSize: 'A5',
  },
  {
    id: 'legal',
    label: { 'zh-CN': 'Legal (215.9 × 355.6 mm)', 'en-US': 'Legal (8.5 × 14 in)', 'ja-JP': 'Legal (215.9 × 355.6 mm)' },
    widthMm: 215.9,
    heightMm: 355.6,
    cssSize: 'legal',
  },
  {
    id: 'b5',
    label: { 'zh-CN': 'B5 (176 × 250 mm)', 'en-US': 'B5 (176 × 250 mm)', 'ja-JP': 'B5 (176 × 250 mm)' },
    widthMm: 176,
    heightMm: 250,
    cssSize: 'B5',
  },
  {
    id: 'a3',
    label: { 'zh-CN': 'A3 (297 × 420 mm)', 'en-US': 'A3 (297 × 420 mm)', 'ja-JP': 'A3 (297 × 420 mm)' },
    widthMm: 297,
    heightMm: 420,
    cssSize: 'A3',
  },
] as const

export const PRINTER_PATTERNS: readonly PrinterPatternMeta[] = [
  {
    id: 'solid-blocks',
    labels: {
      'zh-CN': '纯色块（CMYK / RGB / 灰）',
      'en-US': 'Solid Color Blocks (CMYK / RGB / Gray)',
      'ja-JP': 'ベタ色ブロック（CMYK / RGB / グレー）',
    },
    purpose: {
      'zh-CN': '排查缺色、白条断线、偏色与铺色不均',
      'en-US': 'Detect missing nozzles, streaks, color cast, and uneven fills',
      'ja-JP': '色抜け・スジ・色かぶり・塗りムラを確認',
    },
    checkTip: {
      'zh-CN': '色块内部应平滑均匀，无明显横纹、白线或斑驳',
      'en-US': 'Patches should look uniform with no horizontal bands, white lines, or mottling',
      'ja-JP': '内部に横スジ・白線・斑点がなく均一であることを確認',
    },
    defaultEnabled: true,
    usesColor: true,
  },
  {
    id: 'grayscale-ramp',
    labels: {
      'zh-CN': '灰阶阶梯',
      'en-US': 'Grayscale Step Ramp',
      'ja-JP': 'グレースケール階段',
    },
    purpose: {
      'zh-CN': '排查黑白层次断层、暗部糊黑与浅灰丢失',
      'en-US': 'Check tonal separation, crushed shadows, and dropped highlights',
      'ja-JP': '階調表現・黒つぶれ・白飛び・薄いグレーの欠落を確認',
    },
    checkTip: {
      'zh-CN': '相邻两格灰阶应肉眼可区分，0%–10% 与 90%–100% 不应黏连',
      'en-US': 'Adjacent steps should be distinguishable, including 0–10% and 90–100%',
      'ja-JP': '隣接する段階（特に 0–10% と 90–100%）が識別できるか確認',
    },
    defaultEnabled: true,
    usesColor: false,
  },
  {
    id: 'color-bars',
    labels: {
      'zh-CN': 'CMYK / RGB 色条浓度梯度',
      'en-US': 'CMYK / RGB Density Color Bars',
      'ja-JP': 'CMYK / RGB 濃度カラーバー',
    },
    purpose: {
      'zh-CN': '检测四色与三原色在 100%–10% 浓度下的线性度与过渡',
      'en-US': 'Inspect ink/toner linearity across 100%–10% density levels',
      'ja-JP': '100%〜10% の各濃度で発色バランスと階調を確認',
    },
    checkTip: {
      'zh-CN': '各色 10% 浅色块仍应可见，且同色梯度递减自然',
      'en-US': 'Even 10% tint patches should remain visible with smooth steps',
      'ja-JP': '10% の淡いパッチが見え、段階的に滑らかか確認',
    },
    defaultEnabled: true,
    usesColor: true,
  },
  {
    id: 'fine-lines-text',
    labels: {
      'zh-CN': '细线阶梯与文字清晰度',
      'en-US': 'Fine Lines & Text Sharpness',
      'ja-JP': '細線・文字シャープネス',
    },
    purpose: {
      'zh-CN': '检查最小线宽连续性、对齐精度、重影与小字号锐度',
      'en-US': 'Test hairline continuity, alignment, ghosting, and small text sharpness',
      'ja-JP': '極細線のかすれ・位置ズレ・滲み・小文字の可読性を確認',
    },
    checkTip: {
      'zh-CN': '0.25pt–4pt 细线应连续笔直，6pt 以下文字边缘清晰无重影',
      'en-US': 'Lines from 0.25pt–4pt should be unbroken; small text edges crisp without halos',
      'ja-JP': '0.25pt〜4pt の線が途切れず、小文字ににじみや二重写りがないか確認',
    },
    defaultEnabled: true,
    usesColor: false,
  },
  {
    id: 'margin-ruler',
    labels: {
      'zh-CN': '边距标尺与安全框',
      'en-US': 'Margin Rulers & Safe Frame',
      'ja-JP': '余白定規と安全枠',
    },
    purpose: {
      'zh-CN': '核验实际缩放比例（100% 实尺寸）、四边裁切与走纸偏移',
      'en-US': 'Verify actual scale (100%), edge clipping, and paper feed skew',
      'ja-JP': '実寸倍率（100%）・端の欠け・給紙の傾きを計測',
    },
    checkTip: {
      'zh-CN': '按 100% 打印后用直尺实测刻度，并观察四边安全框是否被裁切',
      'en-US': 'Print at 100% scale, measure ticks with a physical ruler, and check corner marks',
      'ja-JP': '100% 設定で印刷後に定規で実測し、四隅の枠欠けがないか確認',
    },
    defaultEnabled: true,
    usesColor: false,
  },
] as const

export const ALL_PATTERN_IDS: readonly PatternId[] = PRINTER_PATTERNS.map((p) => p.id)
export const MONO_PATTERN_IDS: readonly PatternId[] = PRINTER_PATTERNS.filter((p) => !p.usesColor).map((p) => p.id)

function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function toFiniteNumber(input: unknown, fallback: number): number {
  if (input === null || input === undefined) return fallback
  if (typeof input === 'string' && input.trim() === '') return fallback
  const num = Number(input)
  return Number.isFinite(num) ? num : fallback
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function byteToHex(value: number): string {
  const clamped = Math.round(clamp(toFiniteNumber(value, 0), 0, 255))
  return clamped.toString(16).padStart(2, '0').toUpperCase()
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`
}

export function pickTextHex(r: number, g: number, b: number): '#000000' | '#FFFFFF' {
  const rr = clamp(toFiniteNumber(r, 0), 0, 255)
  const gg = clamp(toFiniteNumber(g, 0), 0, 255)
  const bb = clamp(toFiniteNumber(b, 0), 0, 255)
  const luminance = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb
  return luminance >= 145 ? '#000000' : '#FFFFFF'
}

export function mmToInches(mm: number | string | null | undefined, decimals = 3): number {
  const raw = toFiniteNumber(mm, 0)
  const safe = raw < 0 ? 0 : raw
  return roundTo(safe / MM_PER_INCH, clamp(Math.round(toFiniteNumber(decimals, 3)), 0, 6))
}

export function inchesToMm(inches: number | string | null | undefined, decimals = 2): number {
  const raw = toFiniteNumber(inches, 0)
  const safe = raw < 0 ? 0 : raw
  return roundTo(safe * MM_PER_INCH, clamp(Math.round(toFiniteNumber(decimals, 2)), 0, 6))
}

export function ptToMm(pt: number | string | null | undefined, decimals = 3): number {
  const raw = toFiniteNumber(pt, 0)
  const safe = raw < 0 ? 0 : raw
  return roundTo((safe / PT_PER_INCH) * MM_PER_INCH, clamp(Math.round(toFiniteNumber(decimals, 3)), 0, 6))
}

export function ptToCssPx(pt: number | string | null | undefined, decimals = 2): number {
  const raw = toFiniteNumber(pt, 0)
  const safe = raw < 0 ? 0 : raw
  return roundTo((safe / PT_PER_INCH) * CSS_PX_PER_INCH, clamp(Math.round(toFiniteNumber(decimals, 2)), 0, 4))
}

export function normalizePaperSizeId(id: string | null | undefined): PaperSizeId {
  const key = typeof id === 'string' ? id.trim().toLowerCase() : ''
  const match = PAPER_SIZES.find((p) => p.id === key)
  return match ? match.id : 'a4'
}

export function normalizeOrientation(orientation: string | null | undefined): PaperOrientation {
  return typeof orientation === 'string' && orientation.trim().toLowerCase() === 'landscape'
    ? 'landscape'
    : 'portrait'
}

export function normalizeRulerUnit(unit: string | null | undefined): RulerUnit {
  return typeof unit === 'string' && unit.trim().toLowerCase() === 'inch' ? 'inch' : 'mm'
}

export function getPaperSizeSpec(id: PaperSizeId | string | null | undefined): PaperSizeSpec {
  const normalized = normalizePaperSizeId(id)
  return PAPER_SIZES.find((p) => p.id === normalized) ?? PAPER_SIZES[0]
}

export function getOrientedPaperDimensions(
  id: PaperSizeId | string | null | undefined,
  orientation: PaperOrientation | string | null | undefined
): OrientedPaperDimensions {
  const spec = getPaperSizeSpec(id)
  const orient = normalizeOrientation(orientation)
  const widthMm = orient === 'portrait' ? spec.widthMm : spec.heightMm
  const heightMm = orient === 'portrait' ? spec.heightMm : spec.widthMm

  return {
    id: spec.id,
    orientation: orient,
    widthMm: roundTo(widthMm, 2),
    heightMm: roundTo(heightMm, 2),
    widthIn: mmToInches(widthMm, 2),
    heightIn: mmToInches(heightMm, 2),
    aspectRatio: roundTo(widthMm / heightMm, 4),
    cssPageSize: `${spec.cssSize} ${orient}`,
  }
}

export function estimatePrintMarginsAndScale(input: MarginScaleInput): MarginScaleEstimate {
  const paper = getOrientedPaperDimensions(input.paperId, input.orientation)
  const maxSafeMargin = Math.max(
    0,
    Math.min(MAX_MARGIN_MM, Math.floor((Math.min(paper.widthMm, paper.heightMm) - 40) / 2))
  )

  const rawMargin = toFiniteNumber(input.marginMm, DEFAULT_MARGIN_MM)
  const clampedMarginMm = roundTo(clamp(rawMargin, MIN_MARGIN_MM, maxSafeMargin), 1)
  const wasMarginClamped = rawMargin !== clampedMarginMm

  const rawEdge = toFiniteNumber(input.unprintableEdgeMm, DEFAULT_UNPRINTABLE_EDGE_MM)
  const unprintableEdgeMm = roundTo(clamp(rawEdge, 0, 20), 1)

  const rawScale = toFiniteNumber(input.scalePercent, DEFAULT_SCALE_PERCENT)
  const clampedScalePercent = roundTo(clamp(rawScale, MIN_SCALE_PERCENT, MAX_SCALE_PERCENT), 1)
  const wasScaleClamped = rawScale !== clampedScalePercent

  const contentWidthMm = roundTo(Math.max(1, paper.widthMm - clampedMarginMm * 2), 2)
  const contentHeightMm = roundTo(Math.max(1, paper.heightMm - clampedMarginMm * 2), 2)

  const scaleFactor = clampedScalePercent / 100
  const scaledContentWidthMm = roundTo(contentWidthMm * scaleFactor, 2)
  const scaledContentHeightMm = roundTo(contentHeightMm * scaleFactor, 2)

  const totalArea = paper.widthMm * paper.heightMm
  const printableAreaRatio = roundTo(
    totalArea > 0 ? clamp((contentWidthMm * contentHeightMm) / totalArea, 0, 1) : 0,
    4
  )

  const safeWidthMm = Math.max(1, paper.widthMm - unprintableEdgeMm * 2)
  const safeHeightMm = Math.max(1, paper.heightMm - unprintableEdgeMm * 2)
  const fitScalePercent = roundTo(
    clamp(
      Math.min(safeWidthMm / contentWidthMm, safeHeightMm / contentHeightMm) * 100,
      MIN_SCALE_PERCENT,
      MAX_SCALE_PERCENT
    ),
    1
  )

  const willClipAtEdge = clampedMarginMm < unprintableEdgeMm
  const willOverflowPage =
    scaledContentWidthMm > paper.widthMm + 0.01 || scaledContentHeightMm > paper.heightMm + 0.01

  return {
    paper,
    requestedMarginMm: rawMargin,
    clampedMarginMm,
    wasMarginClamped,
    unprintableEdgeMm,
    requestedScalePercent: rawScale,
    clampedScalePercent,
    wasScaleClamped,
    contentWidthMm,
    contentHeightMm,
    contentWidthIn: mmToInches(contentWidthMm, 2),
    contentHeightIn: mmToInches(contentHeightMm, 2),
    scaledContentWidthMm,
    scaledContentHeightMm,
    printableAreaRatio,
    fitScalePercent,
    willClipAtEdge,
    willOverflowPage,
  }
}

export function buildSolidColorPatches(): ColorPatch[] {
  return [
    {
      id: 'cyan',
      label: 'Cyan',
      shortLabel: 'C',
      hex: '#00AEEF',
      textHex: '#000000',
      channel: 'cmyk',
      cmykText: '100/0/0/0',
    },
    {
      id: 'magenta',
      label: 'Magenta',
      shortLabel: 'M',
      hex: '#EC008C',
      textHex: '#FFFFFF',
      channel: 'cmyk',
      cmykText: '0/100/0/0',
    },
    {
      id: 'yellow',
      label: 'Yellow',
      shortLabel: 'Y',
      hex: '#FFF200',
      textHex: '#000000',
      channel: 'cmyk',
      cmykText: '0/0/100/0',
    },
    {
      id: 'key-black',
      label: 'Black',
      shortLabel: 'K',
      hex: '#000000',
      textHex: '#FFFFFF',
      channel: 'cmyk',
      cmykText: '0/0/0/100',
    },
    {
      id: 'red',
      label: 'Red',
      shortLabel: 'R',
      hex: '#FF0000',
      textHex: '#FFFFFF',
      channel: 'rgb',
      cmykText: 'RGB 255,0,0',
    },
    {
      id: 'green',
      label: 'Green',
      shortLabel: 'G',
      hex: '#00B050',
      textHex: '#FFFFFF',
      channel: 'rgb',
      cmykText: 'RGB 0,176,80',
    },
    {
      id: 'blue',
      label: 'Blue',
      shortLabel: 'B',
      hex: '#0055FF',
      textHex: '#FFFFFF',
      channel: 'rgb',
      cmykText: 'RGB 0,85,255',
    },
    {
      id: 'gray-50',
      label: '50% Gray',
      shortLabel: 'G50',
      hex: '#808080',
      textHex: '#FFFFFF',
      channel: 'neutral',
      cmykText: 'K 50%',
    },
  ]
}

export function clampGrayscaleSteps(steps: number | string | null | undefined): number {
  const num = toFiniteNumber(steps, DEFAULT_GRAYSCALE_STEPS)
  return Math.round(clamp(num, 2, 32))
}

export function generateGrayscaleRamp(steps: number | string | null | undefined = DEFAULT_GRAYSCALE_STEPS): GrayscaleStep[] {
  const count = clampGrayscaleSteps(steps)
  const result: GrayscaleStep[] = []
  for (let i = 0; i < count; i++) {
    const inkRatio = i / (count - 1)
    const inkPercent = roundTo(inkRatio * 100, 1)
    const luminance = Math.round((1 - inkRatio) * 255)
    result.push({
      index: i,
      inkPercent,
      luminance,
      hex: rgbToHex(luminance, luminance, luminance),
      textHex: pickTextHex(luminance, luminance, luminance),
    })
  }
  return result
}

function mixWithWhite(r: number, g: number, b: number, densityPercent: number): { r: number; g: number; b: number } {
  const ratio = clamp(toFiniteNumber(densityPercent, 100), 0, 100) / 100
  return {
    r: Math.round(255 - (255 - r) * ratio),
    g: Math.round(255 - (255 - g) * ratio),
    b: Math.round(255 - (255 - b) * ratio),
  }
}

export function buildColorBars(densities: readonly number[] = COLOR_BAR_DENSITIES): ColorBarRow[] {
  const validDensities = densities
    .map((d) => toFiniteNumber(d, NaN))
    .filter((d) => Number.isFinite(d) && d >= 0 && d <= 100)
  const activeDensities = validDensities.length > 0 ? validDensities : [...COLOR_BAR_DENSITIES]

  const bases: { id: string; label: string; channel: 'cmyk' | 'rgb' | 'neutral'; rgb: [number, number, number] }[] = [
    { id: 'c', label: 'C', channel: 'cmyk', rgb: [0, 174, 239] },
    { id: 'm', label: 'M', channel: 'cmyk', rgb: [236, 0, 140] },
    { id: 'y', label: 'Y', channel: 'cmyk', rgb: [255, 242, 0] },
    { id: 'k', label: 'K', channel: 'neutral', rgb: [0, 0, 0] },
    { id: 'r', label: 'R', channel: 'rgb', rgb: [255, 0, 0] },
    { id: 'g', label: 'G', channel: 'rgb', rgb: [0, 176, 80] },
    { id: 'b', label: 'B', channel: 'rgb', rgb: [0, 85, 255] },
  ]

  return bases.map((base) => ({
    id: base.id,
    label: base.label,
    channel: base.channel,
    swatches: activeDensities.map((d) => {
      const densityPercent = roundTo(d, 1)
      const mixed = mixWithWhite(base.rgb[0], base.rgb[1], base.rgb[2], densityPercent)
      return {
        densityPercent,
        hex: rgbToHex(mixed.r, mixed.g, mixed.b),
        textHex: pickTextHex(mixed.r, mixed.g, mixed.b),
      }
    }),
  }))
}

export function buildLineWidthSteps(): LineWidthStep[] {
  const widthsPt = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]
  return widthsPt.map((pt) => ({
    id: `lw-${String(pt).replace('.', '_')}`,
    widthPt: pt,
    widthMm: ptToMm(pt, 3),
    widthPx96: ptToCssPx(pt, 2),
    label: `${pt} pt`,
  }))
}

export function buildTextSizeSamples(): TextSizeSample[] {
  const pts: { pt: number; weight: 400 | 700 }[] = [
    { pt: 4, weight: 400 },
    { pt: 5, weight: 400 },
    { pt: 6, weight: 400 },
    { pt: 8, weight: 400 },
    { pt: 10, weight: 400 },
    { pt: 12, weight: 700 },
    { pt: 16, weight: 700 },
  ]
  return pts.map((item) => ({
    pt: item.pt,
    mm: ptToMm(item.pt, 2),
    weight: item.weight,
  }))
}

/**
 * Generates ruler tick marks along a given physical length in millimeters.
 * - `mm` unit: tick every 1 mm; mid every 5 mm; major + label every 10 mm.
 * - `inch` unit: tick every 1/8 inch; mid every 1/2 inch; major + label every 1 inch.
 */
export function generateRulerTicks(
  lengthMm: number | string | null | undefined,
  unit: RulerUnit | string | null | undefined = 'mm'
): RulerTick[] {
  const safeLengthMm = clamp(toFiniteNumber(lengthMm, 0), 0, 1000)
  if (safeLengthMm <= 0) return []

  const normalizedUnit = normalizeRulerUnit(unit)
  const ticks: RulerTick[] = []

  if (normalizedUnit === 'mm') {
    const maxMm = Math.floor(safeLengthMm + 1e-6)
    for (let mm = 0; mm <= maxMm; mm++) {
      const level: RulerTick['level'] = mm % 10 === 0 ? 'major' : mm % 5 === 0 ? 'mid' : 'minor'
      ticks.push({
        index: mm,
        value: mm,
        positionMm: mm,
        positionPercent: roundTo((mm / safeLengthMm) * 100, 4),
        level,
        label: level === 'major' ? String(mm) : null,
      })
    }
    return ticks
  }

  // inch mode: 8 subdivisions per inch (1/8 in)
  const totalInches = safeLengthMm / MM_PER_INCH
  const maxSteps = Math.floor(totalInches * 8 + 1e-6)
  for (let step = 0; step <= maxSteps; step++) {
    const valInches = step / 8
    const posMm = valInches * MM_PER_INCH
    const level: RulerTick['level'] = step % 8 === 0 ? 'major' : step % 4 === 0 ? 'mid' : 'minor'
    ticks.push({
      index: step,
      value: roundTo(valInches, 3),
      positionMm: roundTo(posMm, 3),
      positionPercent: roundTo((posMm / safeLengthMm) * 100, 4),
      level,
      label: level === 'major' ? String(step / 8) : null,
    })
  }
  return ticks
}

export function normalizeSelectedPatterns(ids: readonly (PatternId | string)[] | null | undefined): PatternId[] {
  if (!Array.isArray(ids)) return []
  const valid = new Set<PatternId>(ALL_PATTERN_IDS)
  const picked = new Set<PatternId>()
  for (const id of ids) {
    if (typeof id === 'string' && valid.has(id as PatternId)) {
      picked.add(id as PatternId)
    }
  }
  return ALL_PATTERN_IDS.filter((id) => picked.has(id))
}

export function buildDynamicPageCss(
  paperId: PaperSizeId | string | null | undefined,
  orientation: PaperOrientation | string | null | undefined,
  marginMm: number | string | null | undefined
): string {
  const est = estimatePrintMarginsAndScale({ paperId, orientation, marginMm })
  return `@page { size: ${est.paper.cssPageSize}; margin: ${est.clampedMarginMm}mm; }`
}
