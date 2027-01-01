export type StylusPointerType = 'pen' | 'touch' | 'mouse' | 'unknown'
export type PressureCurve = 'linear' | 'soft' | 'firm'
export type StylusPhase = 'hover' | 'down' | 'move' | 'up'
export type ReportLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export const MIN_PRESSURE = 0
export const MAX_PRESSURE = 1
export const MIN_TILT = -90
export const MAX_TILT = 90
export const MIN_TWIST = 0
export const MAX_TWIST = 359

export const DEFAULT_MIN_STROKE_WIDTH = 1
export const DEFAULT_MAX_STROKE_WIDTH = 18
export const MIN_ALLOWED_WIDTH = 0.5
export const MAX_ALLOWED_WIDTH = 120
export const DEFAULT_MAX_TREND_POINTS = 160
export const DEFAULT_MAX_SAMPLES = 20000
export const DEFAULT_MAX_STROKES = 400

export interface RawStylusInput {
  x: unknown
  y: unknown
  timestamp?: unknown
  pointerType?: unknown
  pressure?: unknown
  tiltX?: unknown
  tiltY?: unknown
  twist?: unknown
  buttons?: unknown
  pointerId?: unknown
  phase?: StylusPhase
  coalesced?: boolean
}

export interface NormalizedNumberResult {
  value: number
  valid: boolean
  clamped: boolean
}

export interface NormalizedNullableResult {
  value: number | null
  valid: boolean
  clamped: boolean
}

export interface NormalizedTwistResult {
  value: number | null
  valid: boolean
  normalized: boolean
}

export interface StylusSample {
  x: number
  y: number
  timestamp: number
  pointerType: StylusPointerType
  pressure: number
  pressureValid: boolean
  pressureClamped: boolean
  tiltX: number | null
  tiltXClamped: boolean
  tiltY: number | null
  tiltYClamped: boolean
  tiltMagnitude: number
  twist: number | null
  twistNormalized: boolean
  buttons: number
  pointerId: number
  phase: StylusPhase
  coalesced: boolean
  isHover: boolean
}

export interface StylusStroke {
  id: number
  pointerId: number
  pointerType: StylusPointerType
  startedAt: number
  endedAt: number | null
  samples: StylusSample[]
  active: boolean
}

export interface AxisStats {
  min: number
  max: number
  range: number
  avg: number
}

export interface PressureStats {
  min: number
  max: number
  avg: number
  uniqueLevels: number
}

export interface PointerTypeCounts {
  pen: number
  touch: number
  mouse: number
  unknown: number
}

export interface StylusStats {
  totalSamples: number
  hoverSamples: number
  strokeCount: number
  counts: PointerTypeCounts
  pressure: PressureStats | null
  penPressure: PressureStats | null
  tiltX: AxisStats | null
  tiltY: AxisStats | null
  maxTiltMagnitude: number
  twist: AxisStats | null
  hasPenInput: boolean
  hasVariablePressure: boolean
  hasPenVariablePressure: boolean
  hasTiltSignal: boolean
  hasTwistSignal: boolean
  clampedCount: number
}

export interface StylusCapability {
  hasPointerEvents: boolean
  hasCoalescedEvents: boolean
  maxTouchPoints: number
  hasFinePointer: boolean
  hasCoarsePointer: boolean
}

export interface StylusReportMeta {
  minWidth?: number
  maxWidth?: number
  curve?: PressureCurve
  generatedAt?: string
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function cleanZero(value: number): number {
  return Object.is(value, -0) ? 0 : value
}

export function normalizePointerType(raw: unknown): StylusPointerType {
  if (typeof raw !== 'string') return 'unknown'
  const lower = raw.trim().toLowerCase()
  if (lower === 'pen') return 'pen'
  if (lower === 'touch') return 'touch'
  if (lower === 'mouse') return 'mouse'
  return 'unknown'
}

/**
 * Clamp and validate pressure into [0, 1].
 * Non-finite / non-number values return { value: 0, valid: false, clamped: false }.
 */
export function normalizePressure(raw: unknown): NormalizedNumberResult {
  if (!isFiniteNumber(raw)) {
    return { value: 0, valid: false, clamped: false }
  }
  const clampedValue = clamp(raw, MIN_PRESSURE, MAX_PRESSURE)
  return {
    value: cleanZero(clampedValue),
    valid: true,
    clamped: clampedValue !== raw,
  }
}

/**
 * Clamp and validate tiltX / tiltY angle (degrees) into [-90, 90].
 * Non-finite / non-number values return { value: null, valid: false, clamped: false }.
 */
export function normalizeTilt(raw: unknown): NormalizedNullableResult {
  if (!isFiniteNumber(raw)) {
    return { value: null, valid: false, clamped: false }
  }
  const clampedValue = clamp(raw, MIN_TILT, MAX_TILT)
  return {
    value: cleanZero(clampedValue),
    valid: true,
    clamped: clampedValue !== raw,
  }
}

/**
 * Normalize twist (barrel rotation, degrees) into [0, 359].
 * Values outside [0, 359] wrap around modulo 360.
 * Non-finite / non-number values return { value: null, valid: false, normalized: false }.
 */
export function normalizeTwist(raw: unknown): NormalizedTwistResult {
  if (!isFiniteNumber(raw)) {
    return { value: null, valid: false, normalized: false }
  }
  const wrapped = ((raw % 360) + 360) % 360
  const finalValue = wrapped >= 360 ? 0 : cleanZero(wrapped)
  return {
    value: finalValue,
    valid: true,
    normalized: raw < 0 || raw >= 360,
  }
}

/**
 * Compute total tilt angle from vertical normal in degrees [0, 90] from tiltX & tiltY.
 * For single-axis tilt (e.g. tiltX=30, tiltY=0) returns 30 exactly.
 */
export function computeTiltMagnitude(tiltX: number | null, tiltY: number | null): number {
  const tx = isFiniteNumber(tiltX) ? clamp(tiltX, MIN_TILT, MAX_TILT) : 0
  const ty = isFiniteNumber(tiltY) ? clamp(tiltY, MIN_TILT, MAX_TILT) : 0
  if (tx === 0 && ty === 0) return 0
  if (Math.abs(tx) >= 90 || Math.abs(ty) >= 90) return 90
  const radX = (tx * Math.PI) / 180
  const radY = (ty * Math.PI) / 180
  const mag = (Math.atan(Math.hypot(Math.tan(radX), Math.tan(radY))) * 180) / Math.PI
  return cleanZero(clamp(mag, 0, 90))
}

/**
 * Apply response curve to normalized pressure in [0, 1].
 * - linear: p
 * - soft: p^0.65 (light touches produce thicker strokes)
 * - firm: p^1.6 (requires firmer press for thicker strokes)
 */
export function applyPressureCurve(pressure: unknown, curve: PressureCurve = 'linear'): number {
  const { value } = normalizePressure(pressure)
  if (value <= 0) return 0
  if (value >= 1) return 1
  if (curve === 'soft') return Math.pow(value, 0.65)
  if (curve === 'firm') return Math.pow(value, 1.6)
  return value
}

/**
 * Convert raw pressure to canvas stroke width in pixels.
 * Handles invalid/NaN inputs, clamps pressure to [0, 1], sanitizes width bounds,
 * and swaps minWidth/maxWidth if inverted.
 */
export function pressureToStrokeWidth(
  pressure: unknown,
  minWidth: number = DEFAULT_MIN_STROKE_WIDTH,
  maxWidth: number = DEFAULT_MAX_STROKE_WIDTH,
  curve: PressureCurve = 'linear',
): number {
  const safeA = isFiniteNumber(minWidth)
    ? clamp(minWidth, MIN_ALLOWED_WIDTH, MAX_ALLOWED_WIDTH)
    : DEFAULT_MIN_STROKE_WIDTH
  const safeB = isFiniteNumber(maxWidth)
    ? clamp(maxWidth, MIN_ALLOWED_WIDTH, MAX_ALLOWED_WIDTH)
    : DEFAULT_MAX_STROKE_WIDTH
  const lo = Math.min(safeA, safeB)
  const hi = Math.max(safeA, safeB)
  const eased = applyPressureCurve(pressure, curve)
  return cleanZero(lo + (hi - lo) * eased)
}

/**
 * Normalize a raw pointer sample. Returns null if coordinates x/y are invalid.
 */
export function normalizeStylusSample(raw: RawStylusInput): StylusSample | null {
  if (!raw || !isFiniteNumber(raw.x) || !isFiniteNumber(raw.y)) {
    return null
  }
  const pointerType = normalizePointerType(raw.pointerType)
  const pressureNorm = normalizePressure(raw.pressure)
  const tiltXNorm = normalizeTilt(raw.tiltX)
  const tiltYNorm = normalizeTilt(raw.tiltY)
  const twistNorm = normalizeTwist(raw.twist)
  const buttons = isFiniteNumber(raw.buttons) && raw.buttons >= 0 ? Math.floor(raw.buttons) : 0
  const pointerId = isFiniteNumber(raw.pointerId) ? Math.floor(raw.pointerId) : 0
  const timestamp = isFiniteNumber(raw.timestamp) && raw.timestamp >= 0 ? raw.timestamp : 0
  const phase: StylusPhase =
    raw.phase === 'hover' || raw.phase === 'down' || raw.phase === 'move' || raw.phase === 'up'
      ? raw.phase
      : buttons > 0
        ? 'move'
        : 'hover'
  const isHover = phase === 'hover'

  return {
    x: cleanZero(raw.x),
    y: cleanZero(raw.y),
    timestamp,
    pointerType,
    pressure: pressureNorm.value,
    pressureValid: pressureNorm.valid,
    pressureClamped: pressureNorm.clamped,
    tiltX: tiltXNorm.value,
    tiltXClamped: tiltXNorm.clamped,
    tiltY: tiltYNorm.value,
    tiltYClamped: tiltYNorm.clamped,
    tiltMagnitude: computeTiltMagnitude(tiltXNorm.value, tiltYNorm.value),
    twist: twistNorm.value,
    twistNormalized: twistNorm.normalized,
    buttons,
    pointerId,
    phase,
    coalesced: Boolean(raw.coalesced),
    isHover,
  }
}

export function computeAxisStats(values: readonly unknown[]): AxisStats | null {
  let min = Infinity
  let max = -Infinity
  let sum = 0
  let count = 0

  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    if (!isFiniteNumber(v)) continue
    if (v < min) min = v
    if (v > max) max = v
    sum += v
    count++
  }

  if (count === 0) return null
  return {
    min: cleanZero(min),
    max: cleanZero(max),
    range: cleanZero(max - min),
    avg: cleanZero(sum / count),
  }
}

function computePressureStats(values: readonly number[]): PressureStats | null {
  if (values.length === 0) return null
  let min = Infinity
  let max = -Infinity
  let sum = 0
  let count = 0
  const levels = new Set<number>()

  for (let i = 0; i < values.length; i++) {
    const raw = values[i]
    if (!isFiniteNumber(raw)) continue
    const v = clamp(raw, MIN_PRESSURE, MAX_PRESSURE)
    if (v < min) min = v
    if (v > max) max = v
    sum += v
    count++
    // Quantize to 0.001 (1000 levels) to avoid floating-point noise inflating unique counts
    levels.add(Math.round(v * 1000))
  }

  if (count === 0) return null
  return {
    min: cleanZero(min),
    max: cleanZero(max),
    avg: cleanZero(sum / count),
    uniqueLevels: levels.size,
  }
}

export function createEmptyStats(): StylusStats {
  return {
    totalSamples: 0,
    hoverSamples: 0,
    strokeCount: 0,
    counts: { pen: 0, touch: 0, mouse: 0, unknown: 0 },
    pressure: null,
    penPressure: null,
    tiltX: null,
    tiltY: null,
    maxTiltMagnitude: 0,
    twist: null,
    hasPenInput: false,
    hasVariablePressure: false,
    hasPenVariablePressure: false,
    hasTiltSignal: false,
    hasTwistSignal: false,
    clampedCount: 0,
  }
}

export function computeStylusStats(
  samples: readonly StylusSample[],
  strokeCount: number = 0,
): StylusStats {
  if (!Array.isArray(samples) || samples.length === 0) {
    return {
      ...createEmptyStats(),
      strokeCount: isFiniteNumber(strokeCount) && strokeCount > 0 ? Math.floor(strokeCount) : 0,
    }
  }

  const counts: PointerTypeCounts = { pen: 0, touch: 0, mouse: 0, unknown: 0 }
  const activePressures: number[] = []
  const penPressures: number[] = []
  const tiltXs: number[] = []
  const tiltYs: number[] = []
  const twists: number[] = []
  let hoverSamples = 0
  let maxTiltMagnitude = 0
  let hasTiltSignal = false
  let hasTwistSignal = false
  let clampedCount = 0

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]
    if (!s || !isFiniteNumber(s.x) || !isFiniteNumber(s.y)) continue

    if (s.pressureClamped || s.tiltXClamped || s.tiltYClamped) {
      clampedCount++
    }

    if (s.tiltX !== null && isFiniteNumber(s.tiltX)) {
      const tx = clamp(s.tiltX, MIN_TILT, MAX_TILT)
      tiltXs.push(tx)
      if (tx !== 0) hasTiltSignal = true
    }
    if (s.tiltY !== null && isFiniteNumber(s.tiltY)) {
      const ty = clamp(s.tiltY, MIN_TILT, MAX_TILT)
      tiltYs.push(ty)
      if (ty !== 0) hasTiltSignal = true
    }
    const mag = isFiniteNumber(s.tiltMagnitude)
      ? clamp(s.tiltMagnitude, 0, 90)
      : computeTiltMagnitude(s.tiltX, s.tiltY)
    if (mag > maxTiltMagnitude) maxTiltMagnitude = mag

    if (s.twist !== null && isFiniteNumber(s.twist)) {
      const tw = normalizeTwist(s.twist).value
      if (tw !== null) {
        twists.push(tw)
        if (tw !== 0) hasTwistSignal = true
      }
    }

    if (s.isHover) {
      hoverSamples++
      continue
    }

    const pt = normalizePointerType(s.pointerType)
    counts[pt]++

    // Exclude release events ('up') from pressure stats so mouse release (pressure=0)
    // does not falsely trigger variable pressure detection against pressed 0.5 samples.
    if (s.phase !== 'up' && s.pressureValid && isFiniteNumber(s.pressure)) {
      const p = clamp(s.pressure, MIN_PRESSURE, MAX_PRESSURE)
      activePressures.push(p)
      if (pt === 'pen') penPressures.push(p)
    }
  }

  const pressure = computePressureStats(activePressures)
  const penPressure = computePressureStats(penPressures)
  const hasVariablePressure = Boolean(
    pressure && pressure.uniqueLevels >= 2 && pressure.max - pressure.min >= 0.02,
  )
  const hasPenVariablePressure = Boolean(
    penPressure && penPressure.uniqueLevels >= 2 && penPressure.max - penPressure.min >= 0.02,
  )

  return {
    totalSamples: counts.pen + counts.touch + counts.mouse + counts.unknown,
    hoverSamples,
    strokeCount: isFiniteNumber(strokeCount) && strokeCount > 0 ? Math.floor(strokeCount) : 0,
    counts,
    pressure,
    penPressure,
    tiltX: computeAxisStats(tiltXs),
    tiltY: computeAxisStats(tiltYs),
    maxTiltMagnitude: cleanZero(maxTiltMagnitude),
    twist: computeAxisStats(twists),
    hasPenInput: counts.pen > 0,
    hasVariablePressure,
    hasPenVariablePressure,
    hasTiltSignal,
    hasTwistSignal,
    clampedCount,
  }
}

/**
 * Return the most recent `maxPoints` samples suitable for trend sparklines.
 */
export function getRecentTrendSamples(
  samples: readonly StylusSample[],
  maxPoints: number = DEFAULT_MAX_TREND_POINTS,
): StylusSample[] {
  if (!Array.isArray(samples) || samples.length === 0) return []
  const limit = isFiniteNumber(maxPoints) && maxPoints >= 1 ? Math.floor(maxPoints) : DEFAULT_MAX_TREND_POINTS
  const start = Math.max(0, samples.length - limit)
  return samples.slice(start)
}

export function detectStylusCapability(): StylusCapability {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      hasPointerEvents: false,
      hasCoalescedEvents: false,
      maxTouchPoints: 0,
      hasFinePointer: false,
      hasCoarsePointer: false,
    }
  }
  const hasPointerEvents = 'PointerEvent' in window
  const hasCoalescedEvents =
    hasPointerEvents &&
    typeof window.PointerEvent?.prototype?.getCoalescedEvents === 'function'
  const maxTouchPoints = isFiniteNumber(navigator.maxTouchPoints) ? navigator.maxTouchPoints : 0
  const hasFinePointer =
    typeof window.matchMedia === 'function' ? window.matchMedia('(any-pointer: fine)').matches : false
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' ? window.matchMedia('(any-pointer: coarse)').matches : false

  return {
    hasPointerEvents,
    hasCoalescedEvents,
    maxTouchPoints,
    hasFinePointer,
    hasCoarsePointer,
  }
}

export function formatPressure(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return '—'
  return clamp(value, MIN_PRESSURE, MAX_PRESSURE).toFixed(3)
}

export function formatPercent(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return '—'
  return `${(clamp(value, MIN_PRESSURE, MAX_PRESSURE) * 100).toFixed(1)}%`
}

export function formatDegrees(value: number | null | undefined, digits: number = 0): string {
  if (!isFiniteNumber(value)) return '—'
  return `${cleanZero(value).toFixed(digits)}°`
}

export function formatStylusReport(
  stats: StylusStats,
  lang: ReportLanguage,
  capability: StylusCapability,
  meta: StylusReportMeta = {},
): string {
  const yes = lang === 'en-US' ? 'Yes' : lang === 'ja-JP' ? 'あり' : '是'
  const no = lang === 'en-US' ? 'No' : lang === 'ja-JP' ? 'なし' : '否'
  const na = lang === 'en-US' ? 'N/A' : '—'

  const pressureRange = stats.pressure
    ? `${formatPressure(stats.pressure.min)} – ${formatPressure(stats.pressure.max)} (avg ${formatPressure(stats.pressure.avg)}, ${stats.pressure.uniqueLevels} levels)`
    : na
  const penPressureRange = stats.penPressure
    ? `${formatPressure(stats.penPressure.min)} – ${formatPressure(stats.penPressure.max)} (avg ${formatPressure(stats.penPressure.avg)}, ${stats.penPressure.uniqueLevels} levels)`
    : na
  const tiltXRange = stats.tiltX
    ? `${formatDegrees(stats.tiltX.min)} ~ ${formatDegrees(stats.tiltX.max)} (range ${formatDegrees(stats.tiltX.range)})`
    : na
  const tiltYRange = stats.tiltY
    ? `${formatDegrees(stats.tiltY.min)} ~ ${formatDegrees(stats.tiltY.max)} (range ${formatDegrees(stats.tiltY.range)})`
    : na
  const twistRange = stats.twist
    ? `${formatDegrees(stats.twist.min)} ~ ${formatDegrees(stats.twist.max)} (range ${formatDegrees(stats.twist.range)})`
    : na

  const widthText =
    isFiniteNumber(meta.minWidth) && isFiniteNumber(meta.maxWidth)
      ? `${meta.minWidth}–${meta.maxWidth} px (${meta.curve ?? 'linear'})`
      : `${DEFAULT_MIN_STROKE_WIDTH}–${DEFAULT_MAX_STROKE_WIDTH} px (${meta.curve ?? 'linear'})`

  if (lang === 'en-US') {
    return [
      '=== DevToolBox Stylus Test Report ===',
      meta.generatedAt ? `Time: ${meta.generatedAt}` : null,
      `Pointer Events: ${capability.hasPointerEvents ? yes : no} | Coalesced Events: ${capability.hasCoalescedEvents ? yes : no}`,
      `Strokes: ${stats.strokeCount} | Active Samples: ${stats.totalSamples} | Hover Samples: ${stats.hoverSamples}`,
      `Input Breakdown: pen=${stats.counts.pen}, touch=${stats.counts.touch}, mouse=${stats.counts.mouse}, unknown=${stats.counts.unknown}`,
      `Pen Detected: ${stats.hasPenInput ? yes : no} | Variable Pressure: ${stats.hasVariablePressure ? yes : no} | Tilt Signal: ${stats.hasTiltSignal ? yes : no} | Twist Signal: ${stats.hasTwistSignal ? yes : no}`,
      `Overall Pressure: ${pressureRange}`,
      `Pen-Only Pressure: ${penPressureRange}`,
      `Tilt X: ${tiltXRange}`,
      `Tilt Y: ${tiltYRange}`,
      `Max Combined Tilt: ${formatDegrees(stats.maxTiltMagnitude, 1)}`,
      `Twist: ${twistRange}`,
      `Brush Settings: ${widthText}`,
      'Note: Pressure, tilt, and twist depend on stylus hardware, driver, OS, and browser support.',
      'Privacy: 100% local in-memory test. No data saved to localStorage or uploaded.',
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (lang === 'ja-JP') {
    return [
      '=== DevToolBox スタイラステスト結果 ===',
      meta.generatedAt ? `日時: ${meta.generatedAt}` : null,
      `Pointer Events: ${capability.hasPointerEvents ? yes : no} | getCoalescedEvents: ${capability.hasCoalescedEvents ? yes : no}`,
      `ストローク数: ${stats.strokeCount} | 有効サンプル: ${stats.totalSamples} | ホバーサンプル: ${stats.hoverSamples}`,
      `入力内訳: pen=${stats.counts.pen}, touch=${stats.counts.touch}, mouse=${stats.counts.mouse}, unknown=${stats.counts.unknown}`,
      `ペン検出: ${stats.hasPenInput ? yes : no} | 筆圧変化: ${stats.hasVariablePressure ? yes : no} | 傾き信号: ${stats.hasTiltSignal ? yes : no} | 回転(twist)信号: ${stats.hasTwistSignal ? yes : no}`,
      `全体筆圧: ${pressureRange}`,
      `ペンのみ筆圧: ${penPressureRange}`,
      `傾き X: ${tiltXRange}`,
      `傾き Y: ${tiltYRange}`,
      `最大合成傾き: ${formatDegrees(stats.maxTiltMagnitude, 1)}`,
      `回転 (twist): ${twistRange}`,
      `ブラシ設定: ${widthText}`,
      '注意: 筆圧・傾き・回転の取得可否はデバイス・ドライバ・OS・ブラウザに依存します。',
      'プライバシー: 100% ブラウザ内メモリ処理（localStorage 保存なし・外部送信なし）。',
    ]
      .filter(Boolean)
      .join('\n')
  }

  return [
    '=== DevToolBox 触控笔测试报告 ===',
    meta.generatedAt ? `时间: ${meta.generatedAt}` : null,
    `Pointer Events: ${capability.hasPointerEvents ? yes : no} | 合并事件(getCoalescedEvents): ${capability.hasCoalescedEvents ? yes : no}`,
    `笔画数: ${stats.strokeCount} | 有效采样点: ${stats.totalSamples} | 悬停采样点: ${stats.hoverSamples}`,
    `输入类型分布: 笔(pen)=${stats.counts.pen}, 触摸(touch)=${stats.counts.touch}, 鼠标(mouse)=${stats.counts.mouse}, 未知(unknown)=${stats.counts.unknown}`,
    `检测到笔输入: ${stats.hasPenInput ? yes : no} | 压感变化: ${stats.hasVariablePressure ? yes : no} | 倾斜信号: ${stats.hasTiltSignal ? yes : no} | 扭转(twist)信号: ${stats.hasTwistSignal ? yes : no}`,
    `总体压感: ${pressureRange}`,
    `仅笔输入压感: ${penPressureRange}`,
    `倾斜 X (tiltX): ${tiltXRange}`,
    `倾斜 Y (tiltY): ${tiltYRange}`,
    `最大合成倾角: ${formatDegrees(stats.maxTiltMagnitude, 1)}`,
    `扭转 (twist): ${twistRange}`,
    `笔刷设置: ${widthText}`,
    '说明: 压感、倾斜与扭转数据取决于硬件、驱动、操作系统与浏览器支持。',
    '隐私: 100% 浏览器本地内存运行，零持久化（不写入 localStorage），不上传任何数据。',
  ]
    .filter(Boolean)
    .join('\n')
}
