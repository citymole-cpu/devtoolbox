export type TouchInputType = 'touch' | 'mouse' | 'pen' | 'unknown'

export const TOUCH_POINT_COLORS = [
  '#2563eb', // blue
  '#dc2626', // red
  '#16a34a', // green
  '#d97706', // amber
  '#9333ea', // purple
  '#0891b2', // cyan
  '#e11d48', // rose
  '#65a30d', // lime
  '#4f46e5', // indigo
  '#ea580c', // orange
  '#0d9488', // teal
  '#c026d3', // fuchsia
] as const

export const DEFAULT_MAX_TRAIL_POINTS = 160
export const DEFAULT_MIN_POINT_DISTANCE = 2
export const DEFAULT_MAX_TRACKED_TRACES = 24

export interface CanvasBounds {
  width: number
  height: number
  left?: number
  top?: number
}

export interface RawPointInput {
  x: number
  y: number
  timestamp?: number
  pressure?: number
  radiusX?: number
  radiusY?: number
}

export interface NormalizedPoint {
  x: number
  y: number
  nx: number
  ny: number
  timestamp: number
  pressure?: number
  radiusX?: number
  radiusY?: number
}

export interface TouchTrace {
  id: number
  label: number
  pointerType: TouchInputType
  color: string
  active: boolean
  points: NormalizedPoint[]
  startedAt: number
  updatedAt: number
  endedAt?: number
  droppedPoints: number
}

export interface TouchTrackerState {
  activeIds: number[]
  traces: TouchTrace[]
  nextLabel: number
  maxSimultaneous: number
  totalTouchStarts: number
  totalPointsAccepted: number
  totalPointsDropped: number
  lastEventAt: number | null
}

export interface NormalizeOptions {
  clamp?: boolean
}

export interface AppendPointOptions {
  maxTrailPoints?: number
  minDistance?: number
}

export interface TrackerOptions extends NormalizeOptions, AppendPointOptions {
  maxTraces?: number
}

export interface AppendPointResult {
  points: NormalizedPoint[]
  accepted: boolean
  dropped: number
}

export interface TouchSummary {
  activeCount: number
  maxSimultaneous: number
  totalTouchStarts: number
  traceCount: number
  activeTraces: TouchTrace[]
  endedTraces: TouchTrace[]
  totalPointsAccepted: number
  totalPointsDropped: number
}

export interface TouchCapability {
  hasTouchEvents: boolean
  hasPointerEvents: boolean
  maxTouchPoints: number
  isTouchDevice: boolean
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function clampValue(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

/**
 * Normalize an arbitrary input type string from PointerEvent/TouchEvent.
 */
export function normalizeInputType(raw: unknown): TouchInputType {
  if (raw === 'touch' || raw === 'mouse' || raw === 'pen') {
    return raw
  }
  return 'unknown'
}

/**
 * Pick a deterministic, visually distinct color for a touch trace index.
 */
export function getTouchColor(index: number): string {
  if (!isFiniteNumber(index)) {
    return TOUCH_POINT_COLORS[0]
  }
  const len = TOUCH_POINT_COLORS.length
  const safeIndex = ((Math.trunc(index) % len) + len) % len
  return TOUCH_POINT_COLORS[safeIndex]
}

/**
 * Verify canvas bounds have finite positive width/height and valid optional offsets.
 */
export function isValidBounds(bounds: CanvasBounds | null | undefined): bounds is CanvasBounds {
  if (!bounds || typeof bounds !== 'object') return false
  if (!isFiniteNumber(bounds.width) || !isFiniteNumber(bounds.height)) return false
  if (bounds.width <= 0 || bounds.height <= 0) return false
  if (bounds.left !== undefined && !isFiniteNumber(bounds.left)) return false
  if (bounds.top !== undefined && !isFiniteNumber(bounds.top)) return false
  return true
}

/**
 * Normalize raw coordinates into local canvas coordinates (px) and unit range [0, 1].
 * If bounds.left/top are provided, raw.x/y are converted relative to that origin.
 * Returns null for invalid coordinates or invalid bounds (or out-of-bounds when clamp=false).
 */
export function normalizePoint(
  raw: RawPointInput | null | undefined,
  bounds: CanvasBounds | null | undefined,
  options: NormalizeOptions = {},
): NormalizedPoint | null {
  if (!raw || typeof raw !== 'object') return null
  if (!isValidBounds(bounds)) return null
  if (!isFiniteNumber(raw.x) || !isFiniteNumber(raw.y)) return null

  const offsetX = bounds.left ?? 0
  const offsetY = bounds.top ?? 0
  const localX = raw.x - offsetX
  const localY = raw.y - offsetY

  if (!isFiniteNumber(localX) || !isFiniteNumber(localY)) return null

  const clamp = options.clamp !== false
  if (!clamp) {
    if (localX < 0 || localX > bounds.width || localY < 0 || localY > bounds.height) {
      return null
    }
  }

  const x = clamp ? clampValue(localX, 0, bounds.width) : localX
  const y = clamp ? clampValue(localY, 0, bounds.height) : localY
  const nx = clampValue(x / bounds.width, 0, 1)
  const ny = clampValue(y / bounds.height, 0, 1)
  const timestamp = isFiniteNumber(raw.timestamp) && raw.timestamp >= 0 ? raw.timestamp : 0

  const result: NormalizedPoint = { x, y, nx, ny, timestamp }

  if (isFiniteNumber(raw.pressure) && raw.pressure >= 0) {
    result.pressure = clampValue(raw.pressure, 0, 1)
  }
  if (isFiniteNumber(raw.radiusX) && raw.radiusX >= 0) {
    result.radiusX = raw.radiusX
  }
  if (isFiniteNumber(raw.radiusY) && raw.radiusY >= 0) {
    result.radiusY = raw.radiusY
  }

  return result
}

/**
 * Euclidean distance in pixels between two points.
 */
export function distanceBetween(
  a: Pick<NormalizedPoint, 'x' | 'y'>,
  b: Pick<NormalizedPoint, 'x' | 'y'>,
): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  return Math.hypot(dx, dy)
}

/**
 * Append a normalized point to a trail immutably with deduplication and length capping.
 */
export function appendTrailPoint(
  points: readonly NormalizedPoint[],
  next: NormalizedPoint | null | undefined,
  options: AppendPointOptions = {},
): AppendPointResult {
  const base = Array.isArray(points) ? points : []
  if (
    !next ||
    !isFiniteNumber(next.x) ||
    !isFiniteNumber(next.y) ||
    !isFiniteNumber(next.nx) ||
    !isFiniteNumber(next.ny)
  ) {
    return { points: [...base], accepted: false, dropped: 0 }
  }

  const rawMax = options.maxTrailPoints ?? DEFAULT_MAX_TRAIL_POINTS
  const maxTrailPoints = isFiniteNumber(rawMax) && rawMax >= 1 ? Math.floor(rawMax) : DEFAULT_MAX_TRAIL_POINTS
  const rawMinDist = options.minDistance ?? DEFAULT_MIN_POINT_DISTANCE
  const minDistance = isFiniteNumber(rawMinDist) && rawMinDist >= 0 ? rawMinDist : DEFAULT_MIN_POINT_DISTANCE

  if (base.length > 0) {
    const last = base[base.length - 1]
    const dist = distanceBetween(last, next)
    if (minDistance > 0 ? dist < minDistance : dist === 0) {
      return { points: [...base], accepted: false, dropped: 0 }
    }
  }

  const combined = [...base, next]
  if (combined.length > maxTrailPoints) {
    const dropped = combined.length - maxTrailPoints
    return {
      points: combined.slice(dropped),
      accepted: true,
      dropped,
    }
  }

  return {
    points: combined,
    accepted: true,
    dropped: 0,
  }
}

/**
 * Create a fresh, empty touch tracker state.
 */
export function createTouchTrackerState(): TouchTrackerState {
  return {
    activeIds: [],
    traces: [],
    nextLabel: 1,
    maxSimultaneous: 0,
    totalTouchStarts: 0,
    totalPointsAccepted: 0,
    totalPointsDropped: 0,
    lastEventAt: null,
  }
}

function trimEndedTraces(traces: TouchTrace[], maxTraces: number): TouchTrace[] {
  if (traces.length <= maxTraces) return traces
  const result = [...traces]
  while (result.length > maxTraces) {
    const oldestEndedIdx = result.findIndex(t => !t.active)
    if (oldestEndedIdx === -1) break
    result.splice(oldestEndedIdx, 1)
  }
  return result
}

function resolveMaxTraces(options?: TrackerOptions): number {
  const raw = options?.maxTraces ?? DEFAULT_MAX_TRACKED_TRACES
  if (!isFiniteNumber(raw) || raw < 1) return DEFAULT_MAX_TRACKED_TRACES
  return Math.floor(raw)
}

/**
 * Record a new touch/pointer down event.
 * Invalid ids, coordinates, or bounds are safely ignored.
 */
export function startTouch(
  state: TouchTrackerState,
  id: number,
  pointerType: unknown,
  raw: RawPointInput | null | undefined,
  bounds: CanvasBounds | null | undefined,
  options: TrackerOptions = {},
): TouchTrackerState {
  if (!isFiniteNumber(id)) return state
  const point = normalizePoint(raw, bounds, options)
  if (!point) return state

  const maxTraces = resolveMaxTraces(options)
  const normalizedType = normalizeInputType(pointerType)
  const alreadyActive = state.activeIds.includes(id)

  const activeIds = alreadyActive ? [...state.activeIds] : [...state.activeIds, id]
  const label = state.nextLabel
  const trace: TouchTrace = {
    id,
    label,
    pointerType: normalizedType,
    color: getTouchColor(label - 1),
    active: true,
    points: [point],
    startedAt: point.timestamp,
    updatedAt: point.timestamp,
    droppedPoints: 0,
  }

  // Deactivate any previous trace sharing the same id so active trace lookup stays unambiguous.
  const prevTraces = state.traces.map(existing =>
    existing.id === id && existing.active
      ? { ...existing, active: false, endedAt: point.timestamp }
      : existing,
  )

  const traces = trimEndedTraces([...prevTraces, trace], maxTraces)

  return {
    activeIds,
    traces,
    nextLabel: label + 1,
    maxSimultaneous: Math.max(state.maxSimultaneous, activeIds.length),
    totalTouchStarts: state.totalTouchStarts + 1,
    totalPointsAccepted: state.totalPointsAccepted + 1,
    totalPointsDropped: state.totalPointsDropped,
    lastEventAt: point.timestamp,
  }
}

/**
 * Record a touch/pointer move event for an active touch id.
 */
export function moveTouch(
  state: TouchTrackerState,
  id: number,
  raw: RawPointInput | null | undefined,
  bounds: CanvasBounds | null | undefined,
  options: TrackerOptions = {},
): TouchTrackerState {
  if (!isFiniteNumber(id) || !state.activeIds.includes(id)) return state
  const point = normalizePoint(raw, bounds, options)
  if (!point) return state

  let traceIdx = -1
  for (let i = state.traces.length - 1; i >= 0; i--) {
    if (state.traces[i].id === id && state.traces[i].active) {
      traceIdx = i
      break
    }
  }
  if (traceIdx === -1) return state

  const target = state.traces[traceIdx]
  const appended = appendTrailPoint(target.points, point, options)
  if (!appended.accepted) return state

  const updatedTrace: TouchTrace = {
    ...target,
    points: appended.points,
    updatedAt: point.timestamp,
    droppedPoints: target.droppedPoints + appended.dropped,
  }

  const traces = [...state.traces]
  traces[traceIdx] = updatedTrace

  return {
    ...state,
    traces,
    totalPointsAccepted: state.totalPointsAccepted + 1,
    totalPointsDropped: state.totalPointsDropped + appended.dropped,
    lastEventAt: point.timestamp,
  }
}

/**
 * Record a touch/pointer up or cancel event.
 */
export function endTouch(
  state: TouchTrackerState,
  id: number,
  raw?: RawPointInput | null,
  bounds?: CanvasBounds | null,
  options: TrackerOptions = {},
): TouchTrackerState {
  if (!isFiniteNumber(id)) return state
  if (!state.activeIds.includes(id)) return state

  const activeIds = state.activeIds.filter(activeId => activeId !== id)
  const finalPoint = raw && bounds ? normalizePoint(raw, bounds, options) : null

  let addedPoints = 0
  let droppedPoints = 0
  let endedAt = state.lastEventAt ?? 0

  const traces = state.traces.map(trace => {
    if (trace.id !== id || !trace.active) return trace

    let points = trace.points
    let traceDropped = trace.droppedPoints
    let updatedAt = trace.updatedAt

    if (finalPoint) {
      const appended = appendTrailPoint(points, finalPoint, options)
      if (appended.accepted) {
        points = appended.points
        traceDropped += appended.dropped
        addedPoints += 1
        droppedPoints += appended.dropped
      }
      updatedAt = finalPoint.timestamp
      endedAt = finalPoint.timestamp
    } else {
      endedAt = trace.updatedAt
    }

    return {
      ...trace,
      active: false,
      points,
      updatedAt,
      endedAt,
      droppedPoints: traceDropped,
    }
  })

  return {
    ...state,
    activeIds,
    traces,
    totalPointsAccepted: state.totalPointsAccepted + addedPoints,
    totalPointsDropped: state.totalPointsDropped + droppedPoints,
    lastEventAt: finalPoint ? finalPoint.timestamp : state.lastEventAt,
  }
}

/**
 * Derive summary metrics from current tracker state.
 */
export function computeTouchSummary(state: TouchTrackerState): TouchSummary {
  const activeTraces = state.traces.filter(t => t.active)
  const endedTraces = state.traces.filter(t => !t.active)
  return {
    activeCount: state.activeIds.length,
    maxSimultaneous: state.maxSimultaneous,
    totalTouchStarts: state.totalTouchStarts,
    traceCount: state.traces.length,
    activeTraces,
    endedTraces,
    totalPointsAccepted: state.totalPointsAccepted,
    totalPointsDropped: state.totalPointsDropped,
  }
}

/**
 * Detect browser touch/pointer input capability safely (works in SSR/Node).
 */
export function detectTouchCapability(): TouchCapability {
  const hasWindow = typeof window !== 'undefined'
  const hasNavigator = typeof navigator !== 'undefined'
  const maxTouchPoints =
    hasNavigator && typeof navigator.maxTouchPoints === 'number' && Number.isFinite(navigator.maxTouchPoints)
      ? Math.max(0, Math.floor(navigator.maxTouchPoints))
      : 0
  const hasTouchEvents =
    hasWindow &&
    ('ontouchstart' in window || maxTouchPoints > 0)
  const hasPointerEvents = hasWindow && 'PointerEvent' in window
  const hasCoarsePointer =
    hasWindow &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches

  return {
    hasTouchEvents,
    hasPointerEvents,
    maxTouchPoints,
    isTouchDevice: maxTouchPoints > 0 || hasCoarsePointer || (hasWindow && 'ontouchstart' in window),
  }
}

/**
 * Safely format a coordinate value.
 */
export function formatCoord(value: number, digits = 0): string {
  if (!isFiniteNumber(value)) return '—'
  return value.toFixed(digits)
}

/**
 * Format a normalized [0, 1] coordinate as a percentage string.
 */
export function formatPercent(normalized: number, digits = 1): string {
  if (!isFiniteNumber(normalized)) return '—'
  return `${(clampValue(normalized, 0, 1) * 100).toFixed(digits)}%`
}
