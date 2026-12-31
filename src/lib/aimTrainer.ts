export type AimMode = 'timed' | 'targets'

export type AimPhase = 'idle' | 'running' | 'finished'

export type AimTargetSize = 'small' | 'medium' | 'large'

export type AimRatingKey = 'sharp' | 'solid' | 'steady' | 'warmup'

export type AimRejectReason =
  | 'not_running'
  | 'invalid_timestamp'
  | 'backwards_timestamp'
  | 'invalid_point'
  | 'out_of_bounds'
  | 'no_target'
  | 'invalid_arena'

export const TIMED_DURATION_PRESETS_SEC = [30, 60] as const
export const TARGET_COUNT_PRESETS = [20, 30, 50] as const

export const DEFAULT_TIMED_DURATION_SEC = 30
export const MIN_DURATION_SEC = 5
export const MAX_DURATION_SEC = 300

export const DEFAULT_TARGET_COUNT = 30
export const MIN_TARGET_COUNT = 1
export const MAX_TARGET_COUNT = 200

export const DEFAULT_ARENA_WIDTH = 720
export const DEFAULT_ARENA_HEIGHT = 420
export const MIN_ARENA_DIMENSION = 120

export const TARGET_RADIUS_BY_SIZE: Readonly<Record<AimTargetSize, number>> = {
  small: 18,
  medium: 26,
  large: 36,
}

export const MIN_TARGET_RADIUS = 8
export const MAX_TARGET_RADIUS = 80
export const MAX_REACTION_HISTORY = 500
export const MAX_ATTEMPT_HISTORY = 50

export type RandomFn = () => number

export interface AimPoint {
  x: number
  y: number
}

export interface AimArenaBounds {
  width: number
  height: number
}

export interface AimTarget {
  id: number
  x: number
  y: number
  radius: number
  spawnedAtMs: number
}

export interface AimClickRecord {
  seq: number
  x: number
  y: number
  timestampMs: number
  hit: boolean
  distancePx: number | null
  reactionMs: number | null
}

export interface AimStats {
  hits: number
  misses: number
  totalClicks: number
  accuracyPct: number
  avgReactionMs: number | null
  minReactionMs: number | null
  maxReactionMs: number | null
  medianReactionMs: number | null
  hitsPerSecond: number
  elapsedMs: number
  rating: AimRatingKey
}

export interface AimConfig {
  mode: AimMode
  durationSec: number
  targetCount: number
  targetSize: AimTargetSize
}

export interface AimSessionState {
  config: AimConfig
  phase: AimPhase
  arena: AimArenaBounds
  startedAtMs: number | null
  endedAtMs: number | null
  remainingMs: number
  currentTarget: AimTarget | null
  nextTargetId: number
  clickSeq: number
  hits: number
  misses: number
  reactionTimesMs: number[]
  recentClicks: AimClickRecord[]
  stats: AimStats
}

export interface AimClickResult {
  state: AimSessionState
  accepted: boolean
  hit: boolean
  reason?: AimRejectReason
  record?: AimClickRecord
  completed?: boolean
}

export interface AimReportLabels {
  title: string
  modeLabel: string
  modeText: string
  targetSizeLabel: string
  targetSizeText: string
  hitsLabel: string
  missesLabel: string
  accuracyLabel: string
  avgReactionLabel: string
  bestReactionLabel: string
  medianReactionLabel: string
  hitsPerSecLabel: string
  elapsedLabel: string
  disclaimer: string
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function isValidPoint(value: unknown): value is AimPoint {
  if (!value || typeof value !== 'object') return false
  const pt = value as Partial<AimPoint>
  return (
    typeof pt.x === 'number' &&
    Number.isFinite(pt.x) &&
    typeof pt.y === 'number' &&
    Number.isFinite(pt.y)
  )
}

export function isValidArena(value: unknown): value is AimArenaBounds {
  if (!value || typeof value !== 'object') return false
  const arena = value as Partial<AimArenaBounds>
  return (
    isFinitePositive(arena.width) &&
    isFinitePositive(arena.height) &&
    arena.width >= MIN_ARENA_DIMENSION &&
    arena.height >= MIN_ARENA_DIMENSION
  )
}

export function sanitizeArena(value: unknown): AimArenaBounds {
  if (!value || typeof value !== 'object') {
    return { width: DEFAULT_ARENA_WIDTH, height: DEFAULT_ARENA_HEIGHT }
  }
  const raw = value as Partial<AimArenaBounds>
  const width =
    typeof raw.width === 'number' && Number.isFinite(raw.width)
      ? Math.max(MIN_ARENA_DIMENSION, Math.round(raw.width))
      : DEFAULT_ARENA_WIDTH
  const height =
    typeof raw.height === 'number' && Number.isFinite(raw.height)
      ? Math.max(MIN_ARENA_DIMENSION, Math.round(raw.height))
      : DEFAULT_ARENA_HEIGHT
  return { width, height }
}

export function sanitizeDurationSec(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_TIMED_DURATION_SEC
  }
  const rounded = Math.round(value)
  if (rounded < MIN_DURATION_SEC) return MIN_DURATION_SEC
  if (rounded > MAX_DURATION_SEC) return MAX_DURATION_SEC
  return rounded
}

export function sanitizeTargetCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_TARGET_COUNT
  }
  const rounded = Math.round(value)
  if (rounded < MIN_TARGET_COUNT) return MIN_TARGET_COUNT
  if (rounded > MAX_TARGET_COUNT) return MAX_TARGET_COUNT
  return rounded
}

export function normalizeMode(value: unknown): AimMode {
  return value === 'targets' ? 'targets' : 'timed'
}

export function normalizeTargetSize(value: unknown): AimTargetSize {
  if (value === 'small' || value === 'medium' || value === 'large') {
    return value
  }
  return 'medium'
}

export function sanitizeConfig(partial: Partial<AimConfig> = {}): AimConfig {
  return {
    mode: normalizeMode(partial.mode),
    durationSec: sanitizeDurationSec(partial.durationSec),
    targetCount: sanitizeTargetCount(partial.targetCount),
    targetSize: normalizeTargetSize(partial.targetSize),
  }
}

export function resolveTargetRadius(size: AimTargetSize, arena: AimArenaBounds): number {
  const safeArena = sanitizeArena(arena)
  const baseRadius = TARGET_RADIUS_BY_SIZE[normalizeTargetSize(size)]
  const maxAllowed = Math.max(
    MIN_TARGET_RADIUS,
    Math.min(MAX_TARGET_RADIUS, Math.floor(Math.min(safeArena.width, safeArena.height) * 0.22))
  )
  return Math.max(MIN_TARGET_RADIUS, Math.min(baseRadius, maxAllowed))
}

export function createSeededRng(seed: number): RandomFn {
  let state = Number.isFinite(seed) ? Math.trunc(seed) >>> 0 : 0x6d2b79f5
  if (state === 0) state = 0x6d2b79f5
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sampleUnitRandom(rng?: RandomFn): number {
  const raw = rng ? rng() : Math.random()
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0.5
  if (raw < 0) return 0
  if (raw >= 1) return 0.999999999
  return raw
}

export function computeDistance(a: AimPoint, b: AimPoint): number | null {
  if (!isValidPoint(a) || !isValidPoint(b)) return null
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function isHit(point: unknown, target: unknown): boolean {
  if (!isValidPoint(point) || !target || typeof target !== 'object') {
    return false
  }
  const t = target as Partial<AimTarget>
  const { radius } = t
  if (!isValidPoint(t) || !isFinitePositive(radius)) {
    return false
  }
  const distance = Math.hypot(point.x - t.x, point.y - t.y)
  return distance <= radius
}

export interface GenerateTargetPositionOptions {
  arena: AimArenaBounds
  radius: number
  previous?: AimPoint | null
  minSeparation?: number
  padding?: number
  rng?: RandomFn
  maxAttempts?: number
}

export function generateTargetPosition(
  options: GenerateTargetPositionOptions
): AimPoint | null {
  const { arena, radius, previous = null, padding = 8, rng, maxAttempts = 12 } = options
  if (!isValidArena(arena) || !isFinitePositive(radius)) {
    return null
  }
  const safePadding = isFiniteNonNegative(padding) ? padding : 0
  const margin = radius + safePadding
  const minX = margin
  const maxX = arena.width - margin
  const minY = margin
  const maxY = arena.height - margin

  // If padding makes the range collapse, fall back to strict radius bounds.
  const effectiveMinX = minX <= maxX ? minX : Math.min(radius, arena.width / 2)
  const effectiveMaxX = minX <= maxX ? maxX : Math.max(radius, arena.width - radius)
  const effectiveMinY = minY <= maxY ? minY : Math.min(radius, arena.height / 2)
  const effectiveMaxY = minY <= maxY ? maxY : Math.max(radius, arena.height - radius)

  if (effectiveMinX > effectiveMaxX || effectiveMinY > effectiveMaxY) {
    return {
      x: roundTo(arena.width / 2, 1),
      y: roundTo(arena.height / 2, 1),
    }
  }

  const spanX = effectiveMaxX - effectiveMinX
  const spanY = effectiveMaxY - effectiveMinY
  const defaultMinSep = radius * 2.2
  const desiredSep =
    typeof options.minSeparation === 'number' && Number.isFinite(options.minSeparation) && options.minSeparation >= 0
      ? options.minSeparation
      : defaultMinSep
  const maxPossibleSep = Math.hypot(spanX, spanY) * 0.65
  const effectiveSep = Math.min(desiredSep, maxPossibleSep)
  const attempts =
    typeof maxAttempts === 'number' && Number.isFinite(maxAttempts) && maxAttempts >= 1
      ? Math.min(50, Math.floor(maxAttempts))
      : 12

  let fallbackCandidate: AimPoint | null = null
  let fallbackDist = -1

  for (let i = 0; i < attempts; i += 1) {
    const x = roundTo(effectiveMinX + sampleUnitRandom(rng) * spanX, 1)
    const y = roundTo(effectiveMinY + sampleUnitRandom(rng) * spanY, 1)
    const candidate: AimPoint = { x, y }

    if (!previous || !isValidPoint(previous) || effectiveSep <= 0) {
      return candidate
    }

    const dist = Math.hypot(candidate.x - previous.x, candidate.y - previous.y)
    if (dist >= effectiveSep) {
      return candidate
    }
    if (dist > fallbackDist) {
      fallbackDist = dist
      fallbackCandidate = candidate
    }
  }

  return fallbackCandidate ?? {
    x: roundTo((effectiveMinX + effectiveMaxX) / 2, 1),
    y: roundTo((effectiveMinY + effectiveMaxY) / 2, 1),
  }
}

export function classifyAimRating(
  accuracyPct: number,
  avgReactionMs: number | null
): AimRatingKey {
  if (!Number.isFinite(accuracyPct) || avgReactionMs === null || !Number.isFinite(avgReactionMs)) {
    return 'warmup'
  }
  if (accuracyPct >= 90 && avgReactionMs <= 380) return 'sharp'
  if (accuracyPct >= 80 && avgReactionMs <= 520) return 'solid'
  if (accuracyPct >= 65 && avgReactionMs <= 720) return 'steady'
  return 'warmup'
}

export function computeAimStats(input: {
  hits: unknown
  misses: unknown
  reactionTimesMs: readonly number[]
  elapsedMs: unknown
}): AimStats {
  const hits =
    typeof input.hits === 'number' && Number.isFinite(input.hits) && input.hits > 0
      ? Math.floor(input.hits)
      : 0
  const misses =
    typeof input.misses === 'number' && Number.isFinite(input.misses) && input.misses > 0
      ? Math.floor(input.misses)
      : 0
  const totalClicks = hits + misses
  const accuracyPct = totalClicks > 0 ? roundTo((hits / totalClicks) * 100, 1) : 0

  const elapsedMs = isFiniteNonNegative(input.elapsedMs) ? roundTo(input.elapsedMs, 1) : 0
  const hitsPerSecond = elapsedMs > 0 ? roundTo((hits * 1000) / elapsedMs, 2) : 0

  const validReactions = Array.isArray(input.reactionTimesMs)
    ? input.reactionTimesMs.filter((v): v is number => isFinitePositive(v))
    : []

  if (validReactions.length === 0) {
    return {
      hits,
      misses,
      totalClicks,
      accuracyPct,
      avgReactionMs: null,
      minReactionMs: null,
      maxReactionMs: null,
      medianReactionMs: null,
      hitsPerSecond,
      elapsedMs,
      rating: 'warmup',
    }
  }

  const sorted = [...validReactions].sort((a, b) => a - b)
  const count = sorted.length
  const sum = sorted.reduce((acc, value) => acc + value, 0)
  const avgReactionMs = roundTo(sum / count, 1)
  const minReactionMs = roundTo(sorted[0], 1)
  const maxReactionMs = roundTo(sorted[count - 1], 1)
  const mid = Math.floor(count / 2)
  const medianRaw = count % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  const medianReactionMs = roundTo(medianRaw, 1)

  return {
    hits,
    misses,
    totalClicks,
    accuracyPct,
    avgReactionMs,
    minReactionMs,
    maxReactionMs,
    medianReactionMs,
    hitsPerSecond,
    elapsedMs,
    rating: classifyAimRating(accuracyPct, avgReactionMs),
  }
}

export function createAimSession(
  config: Partial<AimConfig> = {},
  arena: Partial<AimArenaBounds> = {}
): AimSessionState {
  const safeConfig = sanitizeConfig(config)
  const safeArena = sanitizeArena(arena)
  return {
    config: safeConfig,
    phase: 'idle',
    arena: safeArena,
    startedAtMs: null,
    endedAtMs: null,
    remainingMs: safeConfig.mode === 'timed' ? safeConfig.durationSec * 1000 : 0,
    currentTarget: null,
    nextTargetId: 1,
    clickSeq: 0,
    hits: 0,
    misses: 0,
    reactionTimesMs: [],
    recentClicks: [],
    stats: computeAimStats({ hits: 0, misses: 0, reactionTimesMs: [], elapsedMs: 0 }),
  }
}

export function updateSessionConfig(
  state: AimSessionState,
  partial: Partial<AimConfig>
): AimSessionState {
  const nextConfig = sanitizeConfig({ ...state.config, ...partial })
  if (state.phase === 'running') {
    return state
  }
  return createAimSession(nextConfig, state.arena)
}

export function updateSessionArena(
  state: AimSessionState,
  arena: Partial<AimArenaBounds>
): AimSessionState {
  const safeArena = sanitizeArena(arena)
  if (safeArena.width === state.arena.width && safeArena.height === state.arena.height) {
    return state
  }

  let currentTarget = state.currentTarget
  if (currentTarget) {
    const nextRadius = resolveTargetRadius(state.config.targetSize, safeArena)
    const minX = nextRadius + 4
    const maxX = Math.max(minX, safeArena.width - nextRadius - 4)
    const minY = nextRadius + 4
    const maxY = Math.max(minY, safeArena.height - nextRadius - 4)
    currentTarget = {
      ...currentTarget,
      radius: nextRadius,
      x: roundTo(Math.min(maxX, Math.max(minX, currentTarget.x)), 1),
      y: roundTo(Math.min(maxY, Math.max(minY, currentTarget.y)), 1),
    }
  }

  return {
    ...state,
    arena: safeArena,
    currentTarget,
  }
}

export function spawnTarget(
  state: AimSessionState,
  nowMs: number,
  rng?: RandomFn
): AimTarget | null {
  if (!isFiniteNonNegative(nowMs)) return null
  const radius = resolveTargetRadius(state.config.targetSize, state.arena)
  const pos = generateTargetPosition({
    arena: state.arena,
    radius,
    previous: state.currentTarget,
    rng,
  })
  if (!pos) return null
  return {
    id: state.nextTargetId,
    x: pos.x,
    y: pos.y,
    radius,
    spawnedAtMs: nowMs,
  }
}

export function startAimSession(
  state: AimSessionState,
  nowMs: number,
  rng?: RandomFn
): AimSessionState {
  if (!isFiniteNonNegative(nowMs)) {
    return state
  }
  const fresh = createAimSession(state.config, state.arena)
  const target = spawnTarget(fresh, nowMs, rng)
  if (!target) {
    return fresh
  }
  return {
    ...fresh,
    phase: 'running',
    startedAtMs: nowMs,
    endedAtMs: null,
    remainingMs: fresh.config.mode === 'timed' ? fresh.config.durationSec * 1000 : 0,
    currentTarget: target,
    nextTargetId: target.id + 1,
  }
}

export function finishAimSession(
  state: AimSessionState,
  nowMs: number
): AimSessionState {
  if (state.phase !== 'running') return state
  const safeStart = state.startedAtMs ?? nowMs
  const rawElapsed = isFiniteNonNegative(nowMs) ? Math.max(0, nowMs - safeStart) : state.stats.elapsedMs
  const maxTimedMs = state.config.mode === 'timed' ? state.config.durationSec * 1000 : rawElapsed
  const elapsedMs = state.config.mode === 'timed' ? Math.min(rawElapsed, maxTimedMs) : rawElapsed
  const endedAtMs = safeStart + elapsedMs

  return {
    ...state,
    phase: 'finished',
    endedAtMs,
    remainingMs: 0,
    currentTarget: null,
    stats: computeAimStats({
      hits: state.hits,
      misses: state.misses,
      reactionTimesMs: state.reactionTimesMs,
      elapsedMs,
    }),
  }
}

export function tickAimSession(
  state: AimSessionState,
  nowMs: number
): AimSessionState {
  if (state.phase !== 'running' || state.startedAtMs === null || !isFiniteNonNegative(nowMs)) {
    return state
  }
  const elapsedMs = Math.max(0, nowMs - state.startedAtMs)

  if (state.config.mode === 'timed') {
    const totalMs = state.config.durationSec * 1000
    const remainingMs = Math.max(0, totalMs - elapsedMs)
    if (remainingMs <= 0) {
      return finishAimSession(state, state.startedAtMs + totalMs)
    }
    return {
      ...state,
      remainingMs,
      stats: computeAimStats({
        hits: state.hits,
        misses: state.misses,
        reactionTimesMs: state.reactionTimesMs,
        elapsedMs,
      }),
    }
  }

  return {
    ...state,
    stats: computeAimStats({
      hits: state.hits,
      misses: state.misses,
      reactionTimesMs: state.reactionTimesMs,
      elapsedMs,
    }),
  }
}

export function handleArenaClick(
  state: AimSessionState,
  point: unknown,
  nowMs: number,
  rng?: RandomFn
): AimClickResult {
  if (state.phase !== 'running') {
    return { state, accepted: false, hit: false, reason: 'not_running' }
  }
  if (!isFiniteNonNegative(nowMs)) {
    return { state, accepted: false, hit: false, reason: 'invalid_timestamp' }
  }
  if (state.startedAtMs === null || nowMs < state.startedAtMs) {
    return { state, accepted: false, hit: false, reason: 'backwards_timestamp' }
  }
  if (!isValidArena(state.arena)) {
    return { state, accepted: false, hit: false, reason: 'invalid_arena' }
  }
  if (!state.currentTarget) {
    return { state, accepted: false, hit: false, reason: 'no_target' }
  }
  if (!isValidPoint(point)) {
    return { state, accepted: false, hit: false, reason: 'invalid_point' }
  }
  if (
    point.x < 0 ||
    point.x > state.arena.width ||
    point.y < 0 ||
    point.y > state.arena.height
  ) {
    return { state, accepted: false, hit: false, reason: 'out_of_bounds' }
  }

  // If timed mode already expired before this click arrived, finish cleanly without scoring it.
  if (state.config.mode === 'timed') {
    const totalMs = state.config.durationSec * 1000
    if (nowMs - state.startedAtMs >= totalMs) {
      const finished = finishAimSession(state, state.startedAtMs + totalMs)
      return { state: finished, accepted: false, hit: false, reason: 'not_running', completed: true }
    }
  }

  const distance = computeDistance(point, state.currentTarget)
  const hit = isHit(point, state.currentTarget)
  const nextSeq = state.clickSeq + 1
  const elapsedMs = Math.max(0, nowMs - state.startedAtMs)

  let reactionMs: number | null = null
  let nextHits = state.hits
  let nextMisses = state.misses
  let nextReactions = state.reactionTimesMs

  if (hit) {
    reactionMs = Math.max(1, Math.round(nowMs - state.currentTarget.spawnedAtMs))
    nextHits += 1
    nextReactions =
      state.reactionTimesMs.length >= MAX_REACTION_HISTORY
        ? [...state.reactionTimesMs.slice(-(MAX_REACTION_HISTORY - 1)), reactionMs]
        : [...state.reactionTimesMs, reactionMs]
  } else {
    nextMisses += 1
  }

  const record: AimClickRecord = {
    seq: nextSeq,
    x: roundTo(point.x, 1),
    y: roundTo(point.y, 1),
    timestampMs: roundTo(nowMs, 1),
    hit,
    distancePx: distance === null ? null : roundTo(distance, 1),
    reactionMs,
  }

  const recentClicks = [record, ...state.recentClicks].slice(0, MAX_ATTEMPT_HISTORY)
  const stats = computeAimStats({
    hits: nextHits,
    misses: nextMisses,
    reactionTimesMs: nextReactions,
    elapsedMs,
  })

  if (hit && state.config.mode === 'targets' && nextHits >= state.config.targetCount) {
    const finishedState: AimSessionState = {
      ...state,
      phase: 'finished',
      endedAtMs: nowMs,
      remainingMs: 0,
      currentTarget: null,
      clickSeq: nextSeq,
      hits: nextHits,
      misses: nextMisses,
      reactionTimesMs: nextReactions,
      recentClicks,
      stats,
    }
    return { state: finishedState, accepted: true, hit: true, record, completed: true }
  }

  let nextTarget = state.currentTarget
  let nextTargetId = state.nextTargetId
  if (hit) {
    const spawned = spawnTarget(state, nowMs, rng)
    if (spawned) {
      nextTarget = spawned
      nextTargetId = spawned.id + 1
    }
  }

  const remainingMs =
    state.config.mode === 'timed'
      ? Math.max(0, state.config.durationSec * 1000 - elapsedMs)
      : 0

  const nextState: AimSessionState = {
    ...state,
    remainingMs,
    currentTarget: nextTarget,
    nextTargetId,
    clickSeq: nextSeq,
    hits: nextHits,
    misses: nextMisses,
    reactionTimesMs: nextReactions,
    recentClicks,
    stats,
  }

  return { state: nextState, accepted: true, hit, record, completed: false }
}

export function formatReactionMs(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return '—'
  }
  return `${Math.round(value)} ms`
}

export function formatAccuracyPct(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return '0.0%'
  }
  return `${value.toFixed(1)}%`
}

export function formatSeconds(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) {
    return '0.0s'
  }
  return `${(ms / 1000).toFixed(1)}s`
}

export function formatAimReport(
  state: AimSessionState,
  labels: AimReportLabels
): string {
  const lines = [
    labels.title,
    `${labels.modeLabel}: ${labels.modeText}`,
    `${labels.targetSizeLabel}: ${labels.targetSizeText}`,
    `${labels.hitsLabel}: ${state.stats.hits}`,
    `${labels.missesLabel}: ${state.stats.misses}`,
    `${labels.accuracyLabel}: ${formatAccuracyPct(state.stats.accuracyPct)}`,
    `${labels.avgReactionLabel}: ${formatReactionMs(state.stats.avgReactionMs)}`,
    `${labels.bestReactionLabel}: ${formatReactionMs(state.stats.minReactionMs)}`,
    `${labels.medianReactionLabel}: ${formatReactionMs(state.stats.medianReactionMs)}`,
    `${labels.hitsPerSecLabel}: ${state.stats.hitsPerSecond.toFixed(2)}`,
    `${labels.elapsedLabel}: ${formatSeconds(state.stats.elapsedMs)}`,
    '',
    labels.disclaimer,
  ]
  return lines.join('\n')
}
