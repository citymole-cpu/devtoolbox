export type GradientType = 'linear' | 'radial'

export type RadialShape = 'circle' | 'ellipse'

export type RadialPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top left'
  | 'top right'
  | 'bottom left'
  | 'bottom right'

export interface ColorStop {
  id: string
  color: string
  position: number
}

export interface GradientConfig {
  type: GradientType
  angle: number
  radialShape: RadialShape
  radialPosition: RadialPosition
  stops: ColorStop[]
  includeWebkit: boolean
}

export interface GradientPreset {
  id: string
  name: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
  type: GradientType
  angle: number
  radialShape: RadialShape
  radialPosition: RadialPosition
  stops: Array<{ color: string; position: number }>
}

export type PngResolutionId = '800x600' | '1920x1080'

export interface PngResolutionOption {
  id: PngResolutionId
  width: number
  height: number
  label: string
}

export const PNG_RESOLUTIONS: readonly PngResolutionOption[] = [
  { id: '800x600', width: 800, height: 600, label: '800 × 600' },
  { id: '1920x1080', width: 1920, height: 1080, label: '1920 × 1080 (Full HD)' },
] as const

export const RADIAL_SHAPES: readonly RadialShape[] = ['circle', 'ellipse'] as const

export const RADIAL_POSITIONS: readonly RadialPosition[] = [
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right',
] as const

export const MIN_STOPS = 2
export const MAX_STOPS = 6
export const MIN_ANGLE = 0
export const MAX_ANGLE = 360
export const MIN_STOP_POSITION = 0
export const MAX_STOP_POSITION = 100

export type GradientValidationErrorCode =
  | 'stops_too_few'
  | 'stops_too_many'
  | 'invalid_angle'
  | 'invalid_stop_position'
  | 'invalid_stop_color'

export interface GradientValidationError {
  code: GradientValidationErrorCode
  stopId?: string
  stopIndex?: number
}

export interface GradientValidationResult {
  valid: boolean
  errors: GradientValidationError[]
}

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_RE.test(color.trim())
}

export function normalizeHexColor(color: string): string {
  const trimmed = color.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return '#000000'
  if (trimmed.length === 4) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return trimmed.toUpperCase()
}

export function validateAngle(angle: number): boolean {
  return Number.isFinite(angle) && angle >= MIN_ANGLE && angle <= MAX_ANGLE
}

export function validateStopPosition(position: number): boolean {
  return Number.isFinite(position) && position >= MIN_STOP_POSITION && position <= MAX_STOP_POSITION
}

export function validateGradientConfig(config: GradientConfig): GradientValidationResult {
  const errors: GradientValidationError[] = []

  if (config.stops.length < MIN_STOPS) {
    errors.push({ code: 'stops_too_few' })
  } else if (config.stops.length > MAX_STOPS) {
    errors.push({ code: 'stops_too_many' })
  }

  if (config.type === 'linear' && !validateAngle(config.angle)) {
    errors.push({ code: 'invalid_angle' })
  }

  config.stops.forEach((stop, index) => {
    if (!validateStopPosition(stop.position)) {
      errors.push({
        code: 'invalid_stop_position',
        stopId: stop.id,
        stopIndex: index,
      })
    }
    if (!isValidHexColor(stop.color)) {
      errors.push({
        code: 'invalid_stop_color',
        stopId: stop.id,
        stopIndex: index,
      })
    }
  })

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function sortStopsByPosition(stops: readonly ColorStop[]): ColorStop[] {
  return [...stops].sort((a, b) => a.position - b.position)
}

export function reorderStops(
  stops: readonly ColorStop[],
  fromIndex: number,
  toIndex: number,
): ColorStop[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= stops.length ||
    toIndex >= stops.length ||
    fromIndex === toIndex
  ) {
    return [...stops]
  }
  const slotPositions = stops.map(s => s.position)
  const reordered = [...stops]
  const [moved] = reordered.splice(fromIndex, 1)
  reordered.splice(toIndex, 0, moved)
  return reordered.map((stop, idx) => ({
    ...stop,
    position: slotPositions[idx],
  }))
}

function parseHexRgb(hex: string): [number, number, number] {
  const normalized = normalizeHexColor(hex).slice(1)
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function interpolateHexColor(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA)
  const [r2, g2, b2] = parseHexRgb(hexB)
  return rgbToHex(r1 + (r2 - r1) * ratio, g1 + (g2 - g1) * ratio, b1 + (b2 - b1) * ratio)
}

export function addColorStop(stops: readonly ColorStop[], id: string): ColorStop[] {
  if (stops.length >= MAX_STOPS) return [...stops]
  const sorted = sortStopsByPosition(stops)
  if (sorted.length === 0) {
    return [{ id, color: '#3B82F6', position: 0 }]
  }
  if (sorted.length === 1) {
    return [...sorted, { id, color: '#8B5CF6', position: 100 }]
  }

  let bestIdx = 0
  let maxGap = -1
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1].position - sorted[i].position
    if (gap > maxGap) {
      maxGap = gap
      bestIdx = i
    }
  }

  const left = sorted[bestIdx]
  const right = sorted[bestIdx + 1]
  const midPos = Math.round((left.position + right.position) / 2)
  const midColor = interpolateHexColor(left.color, right.color, 0.5)

  return sortStopsByPosition([...sorted, { id, color: midColor, position: midPos }])
}

export function removeColorStop(stops: readonly ColorStop[], id: string): ColorStop[] {
  if (stops.length <= MIN_STOPS) return [...stops]
  return stops.filter(stop => stop.id !== id)
}

function clampAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0
  return Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, Math.round(angle)))
}

function clampPosition(position: number): number {
  if (!Number.isFinite(position)) return 0
  return Math.max(MIN_STOP_POSITION, Math.min(MAX_STOP_POSITION, Math.round(position * 10) / 10))
}

function formatStopList(stops: readonly ColorStop[]): string {
  const sorted = sortStopsByPosition(stops)
  return sorted
    .map(stop => {
      const color = isValidHexColor(stop.color) ? normalizeHexColor(stop.color) : '#000000'
      const pos = clampPosition(stop.position)
      return `${color} ${pos}%`
    })
    .join(', ')
}

export function buildGradientFunction(config: GradientConfig): string {
  const stopsStr = formatStopList(config.stops)
  if (config.type === 'linear') {
    const angle = clampAngle(config.angle)
    return `linear-gradient(${angle}deg, ${stopsStr})`
  }
  return `radial-gradient(${config.radialShape} at ${config.radialPosition}, ${stopsStr})`
}

export function generateGradientCss(config: GradientConfig): string {
  const stopsStr = formatStopList(config.stops)
  const standard = buildGradientFunction(config)
  if (!config.includeWebkit) {
    return `background: ${standard};`
  }
  const webkit =
    config.type === 'linear'
      ? `-webkit-linear-gradient(${clampAngle(config.angle)}deg, ${stopsStr})`
      : `-webkit-radial-gradient(${config.radialPosition}, ${config.radialShape}, ${stopsStr})`
  return `background: ${webkit};\nbackground: ${standard};`
}

export const GRADIENT_PRESETS: readonly GradientPreset[] = [
  {
    id: 'sunset-glow',
    name: { 'zh-CN': '日落余晖', 'en-US': 'Sunset Glow', 'ja-JP': 'サンセットグロー' },
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#FF512F', position: 0 },
      { color: '#F09819', position: 100 },
    ],
  },
  {
    id: 'ocean-breeze',
    name: { 'zh-CN': '碧海微风', 'en-US': 'Ocean Breeze', 'ja-JP': 'オーシャンブリーズ' },
    type: 'linear',
    angle: 120,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#2193B0', position: 0 },
      { color: '#6DD5ED', position: 100 },
    ],
  },
  {
    id: 'royal-violet',
    name: { 'zh-CN': '皇家紫韵', 'en-US': 'Royal Violet', 'ja-JP': 'ロイヤルバイオレット' },
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#667EEA', position: 0 },
      { color: '#764BA2', position: 100 },
    ],
  },
  {
    id: 'mint-emerald',
    name: { 'zh-CN': '薄荷翡翠', 'en-US': 'Mint Emerald', 'ja-JP': 'ミントエメラルド' },
    type: 'linear',
    angle: 90,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#11998E', position: 0 },
      { color: '#38EF7D', position: 100 },
    ],
  },
  {
    id: 'peach-blossom',
    name: { 'zh-CN': '十里桃花', 'en-US': 'Peach Blossom', 'ja-JP': 'ピーチブロッサム' },
    type: 'linear',
    angle: 45,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#FF9A9E', position: 0 },
      { color: '#FAD0C4', position: 100 },
    ],
  },
  {
    id: 'cyber-neon',
    name: { 'zh-CN': '赛博霓虹', 'en-US': 'Cyber Neon', 'ja-JP': 'サイバーネオン' },
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#00F5A0', position: 0 },
      { color: '#00D9F5', position: 50 },
      { color: '#7B2FF7', position: 100 },
    ],
  },
  {
    id: 'midnight-indigo',
    name: { 'zh-CN': '午夜靛蓝', 'en-US': 'Midnight Indigo', 'ja-JP': 'ミッドナイトインディゴ' },
    type: 'linear',
    angle: 180,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#0F2027', position: 0 },
      { color: '#203A43', position: 50 },
      { color: '#2C5364', position: 100 },
    ],
  },
  {
    id: 'warm-flame',
    name: { 'zh-CN': '烈焰金橙', 'en-US': 'Warm Flame', 'ja-JP': 'ウォームフレイム' },
    type: 'linear',
    angle: 45,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#F83600', position: 0 },
      { color: '#F9D423', position: 100 },
    ],
  },
  {
    id: 'aurora-borealis',
    name: { 'zh-CN': '极光幻彩', 'en-US': 'Aurora Borealis', 'ja-JP': 'オーロラ' },
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#00C9FF', position: 0 },
      { color: '#92FE9D', position: 50 },
      { color: '#FF6FD8', position: 100 },
    ],
  },
  {
    id: 'rose-gold',
    name: { 'zh-CN': '玫瑰流金', 'en-US': 'Rose Gold', 'ja-JP': 'ローズゴールド' },
    type: 'linear',
    angle: 120,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#EECDA3', position: 0 },
      { color: '#EF629F', position: 100 },
    ],
  },
  {
    id: 'cotton-candy',
    name: { 'zh-CN': '云朵糖霜', 'en-US': 'Cotton Candy', 'ja-JP': 'コットンキャンディ' },
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#A18CD1', position: 0 },
      { color: '#FBC2EB', position: 100 },
    ],
  },
  {
    id: 'radial-spotlight',
    name: { 'zh-CN': '径向聚光', 'en-US': 'Radial Spotlight', 'ja-JP': 'ラジアルスポットライト' },
    type: 'radial',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#4FACFE', position: 0 },
      { color: '#00F2FE', position: 45 },
      { color: '#1E1B4B', position: 100 },
    ],
  },
  {
    id: 'cosmic-glow',
    name: { 'zh-CN': '星云辐射', 'en-US': 'Cosmic Glow', 'ja-JP': 'コズミックグロー' },
    type: 'radial',
    angle: 135,
    radialShape: 'ellipse',
    radialPosition: 'top left',
    stops: [
      { color: '#FF6CAB', position: 0 },
      { color: '#7366FF', position: 55 },
      { color: '#1A1A2E', position: 100 },
    ],
  },
  {
    id: 'obsidian-mesh',
    name: { 'zh-CN': '黑曜深邃', 'en-US': 'Obsidian Depth', 'ja-JP': 'オブシディアン' },
    type: 'radial',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'bottom right',
    stops: [
      { color: '#434343', position: 0 },
      { color: '#0F172A', position: 100 },
    ],
  },
]

export function applyGradientPreset(
  preset: GradientPreset,
  includeWebkit: boolean,
  createId: (idx: number) => string,
): GradientConfig {
  return {
    type: preset.type,
    angle: preset.angle,
    radialShape: preset.radialShape,
    radialPosition: preset.radialPosition,
    stops: preset.stops.map((s, idx) => ({
      id: createId(idx),
      color: s.color,
      position: s.position,
    })),
    includeWebkit,
  }
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360
  const sat = Math.max(0, Math.min(100, s)) / 100
  const lig = Math.max(0, Math.min(100, l)) / 100

  const c = (1 - Math.abs(2 * lig - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = lig - c / 2

  let r = 0
  let g = 0
  let b = 0
  if (hue < 60) {
    r = c
    g = x
  } else if (hue < 120) {
    r = x
    g = c
  } else if (hue < 180) {
    g = c
    b = x
  } else if (hue < 240) {
    g = x
    b = c
  } else if (hue < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}

export function generateRandomGradient(
  includeWebkit: boolean,
  createId: (idx: number) => string,
): GradientConfig {
  const type: GradientType = Math.random() < 0.78 ? 'linear' : 'radial'
  const angle = Math.floor(Math.random() * 24) * 15
  const stopCount = 2 + Math.floor(Math.random() * 2) // 2 or 3 stops
  const baseHue = Math.floor(Math.random() * 360)
  const hueStep = 35 + Math.floor(Math.random() * 75)

  const stops: ColorStop[] = Array.from({ length: stopCount }, (_, idx) => {
    const position = stopCount === 2 ? idx * 100 : idx * 50
    const hue = baseHue + idx * hueStep
    const sat = 68 + Math.floor(Math.random() * 24)
    const lig = 48 + Math.floor(Math.random() * 18)
    return {
      id: createId(idx),
      color: hslToHex(hue, sat, lig),
      position,
    }
  })

  const radialShape: RadialShape = Math.random() < 0.5 ? 'circle' : 'ellipse'
  const radialPosition: RadialPosition =
    RADIAL_POSITIONS[Math.floor(Math.random() * RADIAL_POSITIONS.length)]

  return {
    type,
    angle,
    radialShape,
    radialPosition,
    stops,
    includeWebkit,
  }
}

function resolveRadialCenter(
  position: RadialPosition,
  width: number,
  height: number,
): [number, number] {
  const x = position.includes('left') ? 0 : position.includes('right') ? width : width / 2
  const y = position.includes('top') ? 0 : position.includes('bottom') ? height : height / 2
  return [x, y]
}

export function renderGradientToCanvas(
  canvas: HTMLCanvasElement,
  config: GradientConfig,
  width: number,
  height: number,
): void {
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const sortedStops = sortStopsByPosition(config.stops)

  const applyColorStops = (grad: CanvasGradient) => {
    sortedStops.forEach(stop => {
      const offset = clampPosition(stop.position) / 100
      const color = isValidHexColor(stop.color) ? normalizeHexColor(stop.color) : '#000000'
      grad.addColorStop(offset, color)
    })
  }

  if (config.type === 'linear') {
    const rad = (clampAngle(config.angle) * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const halfLen = (Math.abs(width * Math.sin(rad)) + Math.abs(height * Math.cos(rad))) / 2
    const cx = width / 2
    const cy = height / 2
    const grad = ctx.createLinearGradient(
      cx - dx * halfLen,
      cy - dy * halfLen,
      cx + dx * halfLen,
      cy + dy * halfLen,
    )
    applyColorStops(grad)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
    return
  }

  const [cx, cy] = resolveRadialCenter(config.radialPosition, width, height)
  const maxDx = Math.max(cx, width - cx)
  const maxDy = Math.max(cy, height - cy)

  if (config.radialShape === 'circle') {
    const radius = Math.max(1, Math.hypot(maxDx, maxDy))
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    applyColorStops(grad)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
    return
  }

  const rx = Math.max(1, maxDx * Math.SQRT2)
  const ry = Math.max(1, maxDy * Math.SQRT2)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(rx, ry)
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  applyColorStops(grad)
  ctx.fillStyle = grad
  ctx.fillRect(-cx / rx, -cy / ry, width / rx, height / ry)
  ctx.restore()
}
