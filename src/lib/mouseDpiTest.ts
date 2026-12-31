/**
 * Pure frontend mouse DPI calculation and statistics helpers.
 *
 * Note: Browser pointer coordinates can be affected by OS mouse acceleration
 * ("Enhance pointer precision"), OS pointer speed settings, display scaling,
 * and browser zoom. All calculated DPI values and nearest standard tiers
 * should be treated as estimates.
 */

export const CM_PER_INCH = 2.54

export const STANDARD_DPI_TIERS = [
  400, 800, 1000, 1200, 1600, 2000, 2400, 3200, 4000, 4800, 6400, 8000, 12000,
  16000, 20000, 25600, 30000, 32000,
] as const

export const DEFAULT_DISTANCE_VALUE = 10
export const DEFAULT_DISTANCE_UNIT: DistanceUnit = 'cm'
export const MAX_MEASUREMENT_RECORDS = 100
export const MIN_VALID_PIXEL_DISPLACEMENT = 1

export type DistanceUnit = 'cm' | 'inch'
export type DisplacementMetric = 'straight' | 'horizontal' | 'path'
export type MeasurementMode = 'drag' | 'click'
export type TierConfidence = 'low' | 'medium' | 'high'

export type DpiInputError =
  | 'empty'
  | 'invalid_distance'
  | 'negative_distance'
  | 'zero_distance'
  | 'invalid_pixels'
  | 'negative_pixels'
  | 'zero_pixels'

export interface DistancePreset {
  id: string
  value: number
  unit: DistanceUnit
  label: string
}

export const DISTANCE_PRESETS: readonly DistancePreset[] = [
  { id: '5cm', value: 5, unit: 'cm', label: '5 cm' },
  { id: '10cm', value: 10, unit: 'cm', label: '10 cm' },
  { id: '15cm', value: 15, unit: 'cm', label: '15 cm' },
  { id: '1in', value: 1, unit: 'inch', label: '1 in' },
  { id: '2in', value: 2, unit: 'inch', label: '2 in' },
  { id: '4in', value: 4, unit: 'inch', label: '4 in' },
  { id: '6in', value: 6, unit: 'inch', label: '6 in' },
] as const

export interface Point2D {
  x: number
  y: number
}

export interface DisplacementSummary {
  startX: number
  startY: number
  endX: number
  endY: number
  deltaX: number
  deltaY: number
  horizontalPx: number
  verticalPx: number
  straightPx: number
  pathPx: number
  sampleCount: number
}

export interface ActiveTraceState {
  startX: number
  startY: number
  lastX: number
  lastY: number
  currentX: number
  currentY: number
  pathPx: number
  sampleCount: number
}

export interface DpiCalcSuccess {
  ok: true
  dpi: number
  pixels: number
  distanceValue: number
  unit: DistanceUnit
  inches: number
  cm: number
}

export interface DpiCalcFailure {
  ok: false
  error: DpiInputError
}

export type DpiCalcResult = DpiCalcSuccess | DpiCalcFailure

export interface ParseDistanceSuccess {
  ok: true
  value: number
}

export interface ParseDistanceFailure {
  ok: false
  error: 'empty' | 'invalid_distance' | 'negative_distance' | 'zero_distance'
}

export type ParseDistanceResult = ParseDistanceSuccess | ParseDistanceFailure

export interface DpiTierEstimate {
  tierDpi: number
  measuredDpi: number
  deltaDpi: number
  deltaPercent: number
  confidence: TierConfidence
}

export interface DpiMeasurementRecord {
  id: number
  seq: number
  pixels: number
  distanceValue: number
  unit: DistanceUnit
  inches: number
  dpi: number
  deltaX: number
  deltaY: number
  horizontalPx: number
  verticalPx: number
  straightPx: number
  pathPx: number
  mode: MeasurementMode
  metric: DisplacementMetric
  createdAtMs: number
}

export interface DpiStatsSummary {
  count: number
  meanDpi: number
  medianDpi: number
  minDpi: number
  maxDpi: number
  rangeDpi: number
  stdDevDpi: number
  cvPercent: number
  nearestTier: DpiTierEstimate | null
}

export interface DpiReportLabels {
  title: string
  targetDistance: string
  metric: string
  mode: string
  count: string
  mean: string
  median: string
  minMax: string
  stdDev: string
  cv: string
  nearestTier: string
  confidence: string
  measurements: string
  disclaimer: string
}

export interface DpiReportInput {
  labels: DpiReportLabels
  distanceValue: number
  unit: DistanceUnit
  metricLabel: string
  modeLabel: string
  confidenceLabel?: string
  stats: DpiStatsSummary | null
  records: readonly DpiMeasurementRecord[]
}

/**
 * Convert a positive finite physical distance to inches.
 * Returns null for NaN, Infinity, 0, or negative values.
 */
export function distanceToInches(value: number, unit: DistanceUnit): number | null {
  if (!Number.isFinite(value) || value <= 0) return null
  if (unit === 'inch') return value
  if (unit === 'cm') return value / CM_PER_INCH
  return null
}

/**
 * Convert a positive finite physical distance to centimeters.
 * Returns null for NaN, Infinity, 0, or negative values.
 */
export function distanceToCm(value: number, unit: DistanceUnit): number | null {
  if (!Number.isFinite(value) || value <= 0) return null
  if (unit === 'cm') return value
  if (unit === 'inch') return value * CM_PER_INCH
  return null
}

/**
 * Convert a physical distance between cm and inch.
 * Returns null for invalid input.
 */
export function convertDistance(
  value: number,
  from: DistanceUnit,
  to: DistanceUnit
): number | null {
  const inches = distanceToInches(value, from)
  if (inches === null) return null
  if (to === 'inch') return inches
  if (to === 'cm') return inches * CM_PER_INCH
  return null
}

/**
 * Parse and validate user-entered physical distance text.
 */
export function parseDistanceInput(raw: string): ParseDistanceResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty' }
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) {
    return { ok: false, error: 'invalid_distance' }
  }
  if (value < 0) {
    return { ok: false, error: 'negative_distance' }
  }
  if (value === 0) {
    return { ok: false, error: 'zero_distance' }
  }
  return { ok: true, value }
}

/**
 * Compute DPI from pixel displacement and known physical distance.
 * Formula: dpi = pixels / inches
 */
export function calculateDpi(
  pixels: number,
  distanceValue: number,
  unit: DistanceUnit
): DpiCalcResult {
  if (!Number.isFinite(distanceValue)) {
    return { ok: false, error: 'invalid_distance' }
  }
  if (distanceValue < 0) {
    return { ok: false, error: 'negative_distance' }
  }
  if (distanceValue === 0) {
    return { ok: false, error: 'zero_distance' }
  }
  const inches = distanceToInches(distanceValue, unit)
  if (inches === null || !Number.isFinite(inches) || inches <= 0) {
    return { ok: false, error: 'invalid_distance' }
  }

  if (!Number.isFinite(pixels)) {
    return { ok: false, error: 'invalid_pixels' }
  }
  if (pixels < 0) {
    return { ok: false, error: 'negative_pixels' }
  }
  if (pixels === 0) {
    return { ok: false, error: 'zero_pixels' }
  }

  const dpi = pixels / inches
  if (!Number.isFinite(dpi) || dpi <= 0) {
    return { ok: false, error: 'invalid_pixels' }
  }

  return {
    ok: true,
    dpi,
    pixels,
    distanceValue,
    unit,
    inches,
    cm: inches * CM_PER_INCH,
  }
}

/**
 * Start a pointer displacement trace at the given point.
 * Returns null if coordinates are non-finite.
 */
export function createTrace(x: number, y: number): ActiveTraceState | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  return {
    startX: x,
    startY: y,
    lastX: x,
    lastY: y,
    currentX: x,
    currentY: y,
    pathPx: 0,
    sampleCount: 1,
  }
}

/**
 * Advance an active displacement trace with a new pointer position.
 * Invalid/non-finite coordinates are safely ignored without corrupting state.
 */
export function updateTrace(
  trace: ActiveTraceState,
  x: number,
  y: number
): ActiveTraceState {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return trace
  const step = Math.hypot(x - trace.lastX, y - trace.lastY)
  if (step === 0) return trace
  return {
    ...trace,
    lastX: x,
    lastY: y,
    currentX: x,
    currentY: y,
    pathPx: trace.pathPx + step,
    sampleCount: trace.sampleCount + 1,
  }
}

/**
 * Compute displacement metrics from an active trace.
 */
export function summarizeTrace(trace: ActiveTraceState): DisplacementSummary {
  const deltaX = trace.currentX - trace.startX
  const deltaY = trace.currentY - trace.startY
  const horizontalPx = Math.abs(deltaX)
  const verticalPx = Math.abs(deltaY)
  const straightPx = Math.hypot(deltaX, deltaY)
  return {
    startX: trace.startX,
    startY: trace.startY,
    endX: trace.currentX,
    endY: trace.currentY,
    deltaX,
    deltaY,
    horizontalPx,
    verticalPx,
    straightPx,
    pathPx: trace.pathPx,
    sampleCount: trace.sampleCount,
  }
}

/**
 * Select the pixel displacement value corresponding to the chosen metric.
 */
export function getMetricPixels(
  summary: DisplacementSummary,
  metric: DisplacementMetric
): number {
  if (metric === 'horizontal') return summary.horizontalPx
  if (metric === 'path') return summary.pathPx
  return summary.straightPx
}

/**
 * Estimate the nearest common mouse DPI tier.
 * Returns null for invalid/non-positive DPI or empty tier list.
 */
export function estimateNearestDpiTier(
  dpi: number,
  tiers: readonly number[] = STANDARD_DPI_TIERS
): DpiTierEstimate | null {
  if (!Number.isFinite(dpi) || dpi <= 0) return null
  const validTiers = tiers.filter(t => Number.isFinite(t) && t > 0)
  if (validTiers.length === 0) return null

  let bestTier = validTiers[0]
  let bestRelErr = Math.abs(dpi - bestTier) / bestTier

  for (let i = 1; i < validTiers.length; i++) {
    const candidate = validTiers[i]
    const relErr = Math.abs(dpi - candidate) / candidate
    if (relErr < bestRelErr) {
      bestRelErr = relErr
      bestTier = candidate
    }
  }

  const deltaDpi = dpi - bestTier
  const deltaPercent = (deltaDpi / bestTier) * 100
  const absPct = Math.abs(deltaPercent)
  const confidence: TierConfidence =
    absPct <= 6 ? 'high' : absPct <= 15 ? 'medium' : 'low'

  return {
    tierDpi: bestTier,
    measuredDpi: dpi,
    deltaDpi,
    deltaPercent,
    confidence,
  }
}

/**
 * Compute mean, median, min, max, range, population std dev, CV%, and nearest
 * standard DPI tier across a list of DPI values or measurement records.
 */
export function computeDpiStats(
  values: readonly number[],
  tiers: readonly number[] = STANDARD_DPI_TIERS
): DpiStatsSummary | null {
  const valid = values
    .filter(v => Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b)

  if (valid.length === 0) return null

  const count = valid.length
  const sum = valid.reduce((acc, v) => acc + v, 0)
  const meanDpi = sum / count

  const mid = Math.floor(count / 2)
  const medianDpi =
    count % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2

  const minDpi = valid[0]
  const maxDpi = valid[count - 1]
  const rangeDpi = maxDpi - minDpi

  const variance =
    valid.reduce((acc, v) => acc + (v - meanDpi) ** 2, 0) / count
  const stdDevDpi = Math.sqrt(variance)
  const cvPercent = meanDpi > 0 ? (stdDevDpi / meanDpi) * 100 : 0

  const nearestTier = estimateNearestDpiTier(medianDpi, tiers)

  return {
    count,
    meanDpi,
    medianDpi,
    minDpi,
    maxDpi,
    rangeDpi,
    stdDevDpi,
    cvPercent,
    nearestTier,
  }
}

/**
 * Build a validated measurement record from a displacement summary.
 */
export function createMeasurementRecord(params: {
  id: number
  seq: number
  summary: DisplacementSummary
  distanceValue: number
  unit: DistanceUnit
  mode: MeasurementMode
  metric: DisplacementMetric
  createdAtMs?: number
}): { ok: true; record: DpiMeasurementRecord } | { ok: false; error: DpiInputError } {
  const pixels = getMetricPixels(params.summary, params.metric)
  const calc = calculateDpi(pixels, params.distanceValue, params.unit)
  if (!calc.ok || 'error' in calc) {
    return { ok: false, error: 'error' in calc ? calc.error : 'invalid_pixels' }
  }

  return {
    ok: true,
    record: {
      id: params.id,
      seq: params.seq,
      pixels: calc.pixels,
      distanceValue: calc.distanceValue,
      unit: calc.unit,
      inches: calc.inches,
      dpi: calc.dpi,
      deltaX: params.summary.deltaX,
      deltaY: params.summary.deltaY,
      horizontalPx: params.summary.horizontalPx,
      verticalPx: params.summary.verticalPx,
      straightPx: params.summary.straightPx,
      pathPx: params.summary.pathPx,
      mode: params.mode,
      metric: params.metric,
      createdAtMs: params.createdAtMs ?? Date.now(),
    },
  }
}

export function formatDpi(dpi: number): string {
  if (!Number.isFinite(dpi) || dpi <= 0) return '—'
  if (dpi >= 10000) return `${Math.round(dpi).toLocaleString('en-US')}`
  return `${Math.round(dpi)}`
}

export function formatPixels(px: number): string {
  if (!Number.isFinite(px) || px < 0) return '—'
  return px >= 100 ? px.toFixed(0) : px.toFixed(1)
}

export function formatDistance(value: number, unit: DistanceUnit): string {
  if (!Number.isFinite(value) || value <= 0) return '—'
  const formatted = Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(2)).toString()
  return `${formatted} ${unit === 'inch' ? 'in' : 'cm'}`
}

export function formatDpiReport(input: DpiReportInput): string {
  const { labels, distanceValue, unit, metricLabel, modeLabel, stats, records } =
    input
  const lines: string[] = [
    labels.title,
    `${labels.targetDistance}: ${formatDistance(distanceValue, unit)}`,
    `${labels.metric}: ${metricLabel}`,
    `${labels.mode}: ${modeLabel}`,
    `${labels.count}: ${records.length}`,
  ]

  if (stats) {
    lines.push(`${labels.mean}: ${formatDpi(stats.meanDpi)} DPI`)
    lines.push(`${labels.median}: ${formatDpi(stats.medianDpi)} DPI`)
    lines.push(
      `${labels.minMax}: ${formatDpi(stats.minDpi)} / ${formatDpi(stats.maxDpi)} DPI`
    )
    lines.push(`${labels.stdDev}: ±${stats.stdDevDpi.toFixed(1)} DPI`)
    lines.push(`${labels.cv}: ${stats.cvPercent.toFixed(1)}%`)
    if (stats.nearestTier) {
      const sign = stats.nearestTier.deltaPercent >= 0 ? '+' : ''
      const conf = input.confidenceLabel ? ` (${labels.confidence}: ${input.confidenceLabel})` : ''
      lines.push(
        `${labels.nearestTier}: ~${stats.nearestTier.tierDpi} DPI (${sign}${stats.nearestTier.deltaPercent.toFixed(1)}%)${conf}`
      )
    }
  }

  if (records.length > 0) {
    lines.push('')
    lines.push(`${labels.measurements}:`)
    for (const r of records) {
      lines.push(
        `  #${r.seq}: ${formatDpi(r.dpi)} DPI (${formatPixels(r.pixels)} px / ${formatDistance(r.distanceValue, r.unit)})`
      )
    }
  }

  lines.push('')
  lines.push(labels.disclaimer)
  return lines.join('\n')
}
