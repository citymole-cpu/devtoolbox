import type { Language } from './i18n'

export const MIN_X = 0
export const MAX_X = 1
export const MIN_Y_SLIDER = -1.5
export const MAX_Y_SLIDER = 2.5
export const MIN_DURATION_MS = 50
export const MAX_DURATION_MS = 10000

export interface BezierControlPoints {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface EasingConfig extends BezierControlPoints {
  durationMs: number
}

export type PreviewMode = 'translate' | 'scale' | 'opacity' | 'rotate'

export type EasingPresetCategory = 'standard' | 'sine' | 'cubic' | 'expo' | 'back'

export interface EasingPreset {
  id: string
  category: EasingPresetCategory
  points: BezierControlPoints
  cssKeyword?: string
  labels: Record<Language, { name: string; desc: string }>
}

export interface ExampleScenario {
  id: 'fade-in' | 'pop-in' | 'slide-out' | 'bounce-back'
  points: BezierControlPoints
  durationMs: number
  previewMode: PreviewMode
  labels: Record<Language, { title: string; subtitle: string; badge: string }>
}

export type EasingValidationErrorCode =
  | 'invalid_x1'
  | 'invalid_x2'
  | 'invalid_y1'
  | 'invalid_y2'
  | 'invalid_duration'

export interface EasingValidationError {
  code: EasingValidationErrorCode
  field: 'x1' | 'y1' | 'x2' | 'y2' | 'durationMs'
  value: number
}

export interface EasingValidationResult {
  valid: boolean
  errors: EasingValidationError[]
}

export interface GeneratedEasingCss {
  cubicBezier: string
  transitionTimingFunction: string
  animationTimingFunction: string
  transitionShorthand: string
  fullSnippet: string
}

export const EASING_PRESETS: readonly EasingPreset[] = [
  {
    id: 'linear',
    category: 'standard',
    points: { x1: 0, y1: 0, x2: 1, y2: 1 },
    cssKeyword: 'linear',
    labels: {
      'zh-CN': { name: 'linear（匀速）', desc: '全程恒定速度，无加减速变化' },
      'en-US': { name: 'linear', desc: 'Constant speed from start to end' },
      'ja-JP': { name: 'linear（等速）', desc: '開始から終了まで一定の速度で変化' },
    },
  },
  {
    id: 'ease',
    category: 'standard',
    points: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 },
    cssKeyword: 'ease',
    labels: {
      'zh-CN': { name: 'ease（默认缓动）', desc: 'CSS 默认曲线，慢启动后迅速加速再柔和收尾' },
      'en-US': { name: 'ease', desc: 'CSS default curve: slow start, fast middle, slow end' },
      'ja-JP': { name: 'ease（標準）', desc: 'CSS 標準の緩急：ゆっくり始まり素早く加速し穏やかに終了' },
    },
  },
  {
    id: 'ease-in',
    category: 'standard',
    points: { x1: 0.42, y1: 0, x2: 1, y2: 1 },
    cssKeyword: 'ease-in',
    labels: {
      'zh-CN': { name: 'ease-in（渐入加速）', desc: '缓慢起步并持续加速至结束，适合元素退场' },
      'en-US': { name: 'ease-in', desc: 'Starts slowly and accelerates to the end' },
      'ja-JP': { name: 'ease-in（加速）', desc: 'ゆっくり始まり終盤に向けて加速、退場演出向き' },
    },
  },
  {
    id: 'ease-out',
    category: 'standard',
    points: { x1: 0, y1: 0, x2: 0.58, y2: 1 },
    cssKeyword: 'ease-out',
    labels: {
      'zh-CN': { name: 'ease-out（渐出减速）', desc: '快速入场并柔和减速停稳，适合元素进场' },
      'en-US': { name: 'ease-out', desc: 'Starts quickly and decelerates smoothly' },
      'ja-JP': { name: 'ease-out（減速）', desc: '素早く動き出し滑らかに減速、登場演出向き' },
    },
  },
  {
    id: 'ease-in-out',
    category: 'standard',
    points: { x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    cssKeyword: 'ease-in-out',
    labels: {
      'zh-CN': { name: 'ease-in-out（对称缓动）', desc: '首尾平稳加减速，适合状态切换与位移动画' },
      'en-US': { name: 'ease-in-out', desc: 'Symmetrical slow start and slow end' },
      'ja-JP': { name: 'ease-in-out（対称）', desc: '始まりと終わりが穏やかな対称カーブ' },
    },
  },
  {
    id: 'ease-in-sine',
    category: 'sine',
    points: { x1: 0.12, y1: 0, x2: 0.39, y2: 0 },
    labels: {
      'zh-CN': { name: 'ease-in-sine（正弦渐入）', desc: '温和的正弦起步加速，质感自然柔和' },
      'en-US': { name: 'ease-in-sine', desc: 'Gentle sinusoidal acceleration' },
      'ja-JP': { name: 'ease-in-sine', desc: '穏やかなサイン波形の加速カーブ' },
    },
  },
  {
    id: 'ease-out-sine',
    category: 'sine',
    points: { x1: 0.61, y1: 1, x2: 0.88, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-out-sine（正弦渐出）', desc: '柔和的正弦减速收尾，适合悬停微交互' },
      'en-US': { name: 'ease-out-sine', desc: 'Gentle sinusoidal deceleration' },
      'ja-JP': { name: 'ease-out-sine', desc: '穏やかなサイン波形の減速カーブ' },
    },
  },
  {
    id: 'ease-in-out-sine',
    category: 'sine',
    points: { x1: 0.37, y1: 0, x2: 0.63, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-in-out-sine（正弦对称）', desc: '平滑优雅的正弦往返过渡曲线' },
      'en-US': { name: 'ease-in-out-sine', desc: 'Smooth sinusoidal ease in and out' },
      'ja-JP': { name: 'ease-in-out-sine', desc: '滑らかなサイン波形の加減速カーブ' },
    },
  },
  {
    id: 'ease-in-cubic',
    category: 'cubic',
    points: { x1: 0.32, y1: 0, x2: 0.67, y2: 0 },
    labels: {
      'zh-CN': { name: 'ease-in-cubic（三次方渐入）', desc: '中后期加速更明显的三次曲线' },
      'en-US': { name: 'ease-in-cubic', desc: 'Pronounced cubic acceleration' },
      'ja-JP': { name: 'ease-in-cubic', desc: '後半にかけて強く加速する 3 次カーブ' },
    },
  },
  {
    id: 'ease-out-cubic',
    category: 'cubic',
    points: { x1: 0.33, y1: 1, x2: 0.68, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-out-cubic（三次方渐出）', desc: '利落进场、长尾减速，常见于弹窗与抽屉' },
      'en-US': { name: 'ease-out-cubic', desc: 'Crisp entry with smooth cubic deceleration' },
      'ja-JP': { name: 'ease-out-cubic', desc: 'キレのある初速から滑らかに減速' },
    },
  },
  {
    id: 'ease-in-out-cubic',
    category: 'cubic',
    points: { x1: 0.65, y1: 0, x2: 0.35, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-in-out-cubic（三次方对称）', desc: '中段疾驰、两端收束的强力过渡' },
      'en-US': { name: 'ease-in-out-cubic', desc: 'Strong mid-transition with smooth ends' },
      'ja-JP': { name: 'ease-in-out-cubic', desc: '中盤が速く両端が滑らかな 3 次カーブ' },
    },
  },
  {
    id: 'ease-in-expo',
    category: 'expo',
    points: { x1: 0.7, y1: 0, x2: 0.84, y2: 0 },
    labels: {
      'zh-CN': { name: 'ease-in-expo（指数渐入）', desc: '蓄力起跑后爆发冲刺，节奏对比强烈' },
      'en-US': { name: 'ease-in-expo', desc: 'Dramatic exponential acceleration' },
      'ja-JP': { name: 'ease-in-expo', desc: '急激に加速する指数カーブ' },
    },
  },
  {
    id: 'ease-out-expo',
    category: 'expo',
    points: { x1: 0.16, y1: 1, x2: 0.3, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-out-expo（指数渐出）', desc: '瞬间到位并长缓冲收敛，适合页面转场' },
      'en-US': { name: 'ease-out-expo', desc: 'Instant launch with long exponential settle' },
      'ja-JP': { name: 'ease-out-expo', desc: '瞬時に立ち上がり長く余韻を残して停止' },
    },
  },
  {
    id: 'ease-in-back',
    category: 'back',
    points: { x1: 0.36, y1: 0, x2: 0.66, y2: -0.56 },
    labels: {
      'zh-CN': { name: 'ease-in-back（后拉回弹入）', desc: '先向后蓄力回拉（y < 0），再加速冲出' },
      'en-US': { name: 'ease-in-back', desc: 'Pulls back below zero before accelerating' },
      'ja-JP': { name: 'ease-in-back（引き込み）', desc: '一度後方へ引いてから加速（y < 0）' },
    },
  },
  {
    id: 'ease-out-back',
    category: 'back',
    points: { x1: 0.34, y1: 1.56, x2: 0.64, y2: 1 },
    labels: {
      'zh-CN': { name: 'ease-out-back（过冲回弹）', desc: '冲过终点（y > 1）再回落归位，适合弹出动效' },
      'en-US': { name: 'ease-out-back', desc: 'Overshoots target (y > 1) and settles back' },
      'ja-JP': { name: 'ease-out-back（オーバーシュート）', desc: '目標を通り過ぎて（y > 1）から戻る弾性カーブ' },
    },
  },
  {
    id: 'ease-in-out-back',
    category: 'back',
    points: { x1: 0.68, y1: -0.6, x2: 0.32, y2: 1.6 },
    labels: {
      'zh-CN': { name: 'ease-in-out-back（双向回弹）', desc: '起步后拉蓄力，终点过冲回弹，富有弹性张力' },
      'en-US': { name: 'ease-in-out-back', desc: 'Anticipation pullback and overshoot settle' },
      'ja-JP': { name: 'ease-in-out-back（双方向バウンス）', desc: '開始時の引き込みと終了時のオーバーシュート両方を実現' },
    },
  },
]

export const EXAMPLE_SCENARIOS: readonly ExampleScenario[] = [
  {
    id: 'fade-in',
    points: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 },
    durationMs: 450,
    previewMode: 'opacity',
    labels: {
      'zh-CN': {
        title: '淡入显现',
        subtitle: '柔和浮现提示卡片与遮罩层',
        badge: '淡入 · 450ms',
      },
      'en-US': {
        title: 'Fade In',
        subtitle: 'Gentle opacity reveal for cards & overlays',
        badge: 'Opacity · 450ms',
      },
      'ja-JP': {
        title: 'フェードイン',
        subtitle: 'カードやオーバーレイの滑らかな表示',
        badge: '透明度 · 450ms',
      },
    },
  },
  {
    id: 'pop-in',
    points: { x1: 0.34, y1: 1.56, x2: 0.64, y2: 1 },
    durationMs: 550,
    previewMode: 'scale',
    labels: {
      'zh-CN': {
        title: '弹入放大',
        subtitle: '气泡/徽章轻微过冲放大，灵动有弹性',
        badge: '弹入 · 550ms',
      },
      'en-US': {
        title: 'Pop In',
        subtitle: 'Springy scale overshoot for badges & modals',
        badge: 'Scale · 550ms',
      },
      'ja-JP': {
        title: 'ポップイン',
        subtitle: 'バッジやモーダルの弾力ある拡大表示',
        badge: '拡大 · 550ms',
      },
    },
  },
  {
    id: 'slide-out',
    points: { x1: 0.4, y1: 0, x2: 1, y2: 1 },
    durationMs: 400,
    previewMode: 'translate',
    labels: {
      'zh-CN': {
        title: '滑出退场',
        subtitle: '加速离开视口，干脆利落不拖沓',
        badge: '滑出 · 400ms',
      },
      'en-US': {
        title: 'Slide Out',
        subtitle: 'Snappy exit acceleration out of viewport',
        badge: 'Translate · 400ms',
      },
      'ja-JP': {
        title: 'スライドアウト',
        subtitle: '素早く加速して画面外へ退場',
        badge: '移動 · 400ms',
      },
    },
  },
  {
    id: 'bounce-back',
    points: { x1: 0.68, y1: -0.6, x2: 0.32, y2: 1.6 },
    durationMs: 800,
    previewMode: 'translate',
    labels: {
      'zh-CN': {
        title: '回弹位移',
        subtitle: '起手蓄力后拉并超越终点后回弹归位',
        badge: '回弹 · 800ms',
      },
      'en-US': {
        title: 'Bounce Back',
        subtitle: 'Pull-back anticipation with elastic overshoot',
        badge: 'Overshoot · 800ms',
      },
      'ja-JP': {
        title: 'バウンスバック',
        subtitle: '引き込みから目標を突き抜けて戻る弾性移動',
        badge: 'バウンス · 800ms',
      },
    },
  },
]

export function roundCoord(value: number, precision = 3): number {
  if (!Number.isFinite(value)) return 0
  const factor = Math.pow(10, precision)
  const rounded = Math.round(value * factor) / factor
  return Object.is(rounded, -0) ? 0 : rounded
}

export function formatNumber(value: number, precision = 3): string {
  const rounded = roundCoord(value, precision)
  return String(rounded)
}

export function validateEasingConfig(config: EasingConfig): EasingValidationResult {
  const errors: EasingValidationError[] = []

  if (!Number.isFinite(config.x1) || config.x1 < MIN_X || config.x1 > MAX_X) {
    errors.push({ code: 'invalid_x1', field: 'x1', value: config.x1 })
  }
  if (!Number.isFinite(config.y1)) {
    errors.push({ code: 'invalid_y1', field: 'y1', value: config.y1 })
  }
  if (!Number.isFinite(config.x2) || config.x2 < MIN_X || config.x2 > MAX_X) {
    errors.push({ code: 'invalid_x2', field: 'x2', value: config.x2 })
  }
  if (!Number.isFinite(config.y2)) {
    errors.push({ code: 'invalid_y2', field: 'y2', value: config.y2 })
  }
  if (
    !Number.isFinite(config.durationMs) ||
    config.durationMs < MIN_DURATION_MS ||
    config.durationMs > MAX_DURATION_MS
  ) {
    errors.push({ code: 'invalid_duration', field: 'durationMs', value: config.durationMs })
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function hasOvershoot(points: BezierControlPoints): boolean {
  return points.y1 < 0 || points.y1 > 1 || points.y2 < 0 || points.y2 > 1
}

export function formatCubicBezier(points: BezierControlPoints): string {
  const x1 = formatNumber(Math.min(MAX_X, Math.max(MIN_X, points.x1)))
  const y1 = formatNumber(points.y1)
  const x2 = formatNumber(Math.min(MAX_X, Math.max(MIN_X, points.x2)))
  const y2 = formatNumber(points.y2)
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`
}

export function generateEasingCss(config: EasingConfig): GeneratedEasingCss {
  const cubicBezier = formatCubicBezier(config)
  const duration = Math.round(
    Math.min(MAX_DURATION_MS, Math.max(MIN_DURATION_MS, Number.isFinite(config.durationMs) ? config.durationMs : 600)),
  )
  const transitionTimingFunction = `transition-timing-function: ${cubicBezier};`
  const animationTimingFunction = `animation-timing-function: ${cubicBezier};`
  const transitionShorthand = `transition: all ${duration}ms ${cubicBezier};`

  const fullSnippet = [
    '.animated-element {',
    `  transition-property: transform, opacity;`,
    `  transition-duration: ${duration}ms;`,
    `  ${transitionTimingFunction}`,
    `  /* ${transitionShorthand} */`,
    '',
    `  animation-duration: ${duration}ms;`,
    `  ${animationTimingFunction}`,
    '}',
  ].join('\n')

  return {
    cubicBezier,
    transitionTimingFunction,
    animationTimingFunction,
    transitionShorthand,
    fullSnippet,
  }
}

export function findMatchingPreset(points: BezierControlPoints, epsilon = 0.005): EasingPreset | null {
  for (const preset of EASING_PRESETS) {
    if (
      Math.abs(preset.points.x1 - points.x1) <= epsilon &&
      Math.abs(preset.points.y1 - points.y1) <= epsilon &&
      Math.abs(preset.points.x2 - points.x2) <= epsilon &&
      Math.abs(preset.points.y2 - points.y2) <= epsilon
    ) {
      return preset
    }
  }
  return null
}

function sampleCubicCoord(p1: number, p2: number, t: number): number {
  const inv = 1 - t
  return 3 * inv * inv * t * p1 + 3 * inv * t * t * p2 + t * t * t
}

function sampleCubicDerivative(p1: number, p2: number, t: number): number {
  const inv = 1 - t
  return 3 * inv * inv * p1 + 6 * inv * t * (p2 - p1) + 3 * t * t * (1 - p2)
}

/**
 * Given time fraction x in [0, 1], solves parameter t such that Bx(t) = x
 * and returns By(t).
 */
export function solveCubicBezierY(points: BezierControlPoints, x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1

  let t = x
  for (let i = 0; i < 8; i++) {
    const err = sampleCubicCoord(points.x1, points.x2, t) - x
    if (Math.abs(err) < 1e-6) {
      return sampleCubicCoord(points.y1, points.y2, t)
    }
    const deriv = sampleCubicDerivative(points.x1, points.x2, t)
    if (Math.abs(deriv) < 1e-6) break
    t -= err / deriv
  }

  let lo = 0
  let hi = 1
  t = x
  for (let i = 0; i < 20; i++) {
    const cur = sampleCubicCoord(points.x1, points.x2, t)
    if (Math.abs(cur - x) < 1e-6) break
    if (x > cur) {
      lo = t
    } else {
      hi = t
    }
    t = 0.5 * (lo + hi)
  }

  return sampleCubicCoord(points.y1, points.y2, t)
}

export function sampleBezierCurve(
  points: BezierControlPoints,
  steps = 40,
): Array<{ t: number; x: number; y: number }> {
  const result: Array<{ t: number; x: number; y: number }> = []
  const count = Math.max(2, steps)
  for (let i = 0; i <= count; i++) {
    const t = i / count
    result.push({
      t,
      x: sampleCubicCoord(points.x1, points.x2, t),
      y: sampleCubicCoord(points.y1, points.y2, t),
    })
  }
  return result
}

/**
 * Parses `cubic-bezier(x1, y1, x2, y2)` or `x1, y1, x2, y2` into control points.
 */
export function parseCubicBezierString(raw: string): BezierControlPoints | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const match = trimmed.match(
    /^(?:cubic-bezier\s*\(\s*)?([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*\)?$/i,
  )
  if (!match) return null

  const x1 = Number(match[1])
  const y1 = Number(match[2])
  const x2 = Number(match[3])
  const y2 = Number(match[4])

  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2)
  ) {
    return null
  }

  if (x1 < MIN_X || x1 > MAX_X || x2 < MIN_X || x2 > MAX_X) {
    return null
  }

  return {
    x1: roundCoord(x1),
    y1: roundCoord(y1),
    x2: roundCoord(x2),
    y2: roundCoord(y2),
  }
}
