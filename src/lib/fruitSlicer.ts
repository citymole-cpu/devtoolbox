export type DifficultyId = 'easy' | 'normal' | 'hard'
export type GameStatus = 'ready' | 'playing' | 'paused' | 'ended'
export type EndReason = 'bomb' | 'missed' | null
export type FruitKind =
  | 'watermelon'
  | 'orange'
  | 'apple'
  | 'lemon'
  | 'kiwi'
  | 'peach'
  | 'dragonfruit'
export type EntityKind = FruitKind | 'bomb'
export type RngFn = () => number

export interface FruitSpec {
  kind: FruitKind
  radius: number
  baseScore: number
  rindColor: string
  innerColor: string
  juiceColor: string
  accentColor: string
  weight: number
}

export interface DifficultyConfig {
  id: DifficultyId
  initialLives: number
  spawnIntervalStartMs: number
  spawnIntervalEndMs: number
  minBatchStart: number
  maxBatchStart: number
  minBatchEnd: number
  maxBatchEnd: number
  bombChanceStart: number
  bombChanceEnd: number
  rampDurationMs: number
  gravityScale: number
}

export interface DynamicParams {
  progress: number
  spawnIntervalMs: number
  minBatch: number
  maxBatch: number
  bombChance: number
  gravity: number
}

export interface GameEntity {
  id: number
  kind: EntityKind
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  rotationSpeed: number
  hasEnteredView: boolean
}

export interface FruitSlicerState {
  status: GameStatus
  difficulty: DifficultyId
  endReason: EndReason
  elapsedMs: number
  score: number
  lives: number
  maxLives: number
  streak: number
  maxStreak: number
  slicedCount: number
  missedCount: number
  multiSliceCount: number
  waveCount: number
  spawnCooldownMs: number
  nextEntityId: number
  entities: GameEntity[]
  lastBombPosition: { x: number; y: number } | null
}

export interface SlicedFruitEvent {
  entityId: number
  kind: FruitKind
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  sliceAngle: number
  points: number
  multiplier: number
  streak: number
}

export interface BombHitEvent {
  entityId: number
  x: number
  y: number
  radius: number
}

export interface MissedFruitEvent {
  entityId: number
  kind: FruitKind
  x: number
  livesLeft: number
}

export interface SliceResult {
  state: FruitSlicerState
  ignored: boolean
  slicedFruits: SlicedFruitEvent[]
  hitBomb: BombHitEvent | null
  multiSliceBonus: number
  multiSliceCount: number
  sliceAngle: number
}

export interface StepResult {
  state: FruitSlicerState
  ignored: boolean
  spawnedCount: number
  missedFruits: MissedFruitEvent[]
  endedByMiss: boolean
}

export const STAGE_WIDTH = 800
export const STAGE_HEIGHT = 540
export const BASE_GRAVITY = 880
export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 1000
export const SPAWN_MARGIN_Y = 48
export const MISS_MARGIN_Y = 24
export const FRUIT_HIT_PADDING = 4
export const MULTI_SLICE_MIN = 3
export const MULTI_SLICE_BONUS_PER_FRUIT = 5

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard']

export const FRUIT_SPECS: Readonly<Record<FruitKind, FruitSpec>> = {
  watermelon: {
    kind: 'watermelon',
    radius: 40,
    baseScore: 10,
    rindColor: '#2d7a36',
    innerColor: '#f0434e',
    juiceColor: '#f0434e',
    accentColor: '#1d4d24',
    weight: 22,
  },
  orange: {
    kind: 'orange',
    radius: 31,
    baseScore: 10,
    rindColor: '#f5841f',
    innerColor: '#ffb547',
    juiceColor: '#ff921c',
    accentColor: '#c95c0c',
    weight: 20,
  },
  apple: {
    kind: 'apple',
    radius: 30,
    baseScore: 10,
    rindColor: '#d92b36',
    innerColor: '#fff2d1',
    juiceColor: '#f2bd6b',
    accentColor: '#8c1720',
    weight: 18,
  },
  lemon: {
    kind: 'lemon',
    radius: 27,
    baseScore: 15,
    rindColor: '#f4d026',
    innerColor: '#fff59c',
    juiceColor: '#f7df3e',
    accentColor: '#c49d0a',
    weight: 12,
  },
  kiwi: {
    kind: 'kiwi',
    radius: 27,
    baseScore: 15,
    rindColor: '#8d633a',
    innerColor: '#8ad448',
    juiceColor: '#76c439',
    accentColor: '#5c3c1e',
    weight: 12,
  },
  peach: {
    kind: 'peach',
    radius: 31,
    baseScore: 12,
    rindColor: '#ff9b85',
    innerColor: '#ffe3c4',
    juiceColor: '#ffa882',
    accentColor: '#e0635a',
    weight: 10,
  },
  dragonfruit: {
    kind: 'dragonfruit',
    radius: 33,
    baseScore: 20,
    rindColor: '#d92677',
    innerColor: '#f8f5f7',
    juiceColor: '#e6428e',
    accentColor: '#88c946',
    weight: 6,
  },
}

export const FRUIT_ORDER: readonly FruitKind[] = [
  'watermelon',
  'orange',
  'apple',
  'lemon',
  'kiwi',
  'peach',
  'dragonfruit',
]

export const BOMB_RADIUS = 30

export const DIFFICULTY_CONFIGS: Readonly<Record<DifficultyId, DifficultyConfig>> = {
  easy: {
    id: 'easy',
    initialLives: 4,
    spawnIntervalStartMs: 2150,
    spawnIntervalEndMs: 1350,
    minBatchStart: 1,
    maxBatchStart: 2,
    minBatchEnd: 2,
    maxBatchEnd: 3,
    bombChanceStart: 0.06,
    bombChanceEnd: 0.16,
    rampDurationMs: 90_000,
    gravityScale: 0.88,
  },
  normal: {
    id: 'normal',
    initialLives: 3,
    spawnIntervalStartMs: 1850,
    spawnIntervalEndMs: 1050,
    minBatchStart: 1,
    maxBatchStart: 3,
    minBatchEnd: 2,
    maxBatchEnd: 4,
    bombChanceStart: 0.1,
    bombChanceEnd: 0.24,
    rampDurationMs: 85_000,
    gravityScale: 1.0,
  },
  hard: {
    id: 'hard',
    initialLives: 3,
    spawnIntervalStartMs: 1500,
    spawnIntervalEndMs: 820,
    minBatchStart: 2,
    maxBatchStart: 3,
    minBatchEnd: 3,
    maxBatchEnd: 5,
    bombChanceStart: 0.15,
    bombChanceEnd: 0.3,
    rampDurationMs: 75_000,
    gravityScale: 1.12,
  },
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t
}

function safeRandom(rng: RngFn): number {
  const raw = typeof rng === 'function' ? rng() : Math.random()
  if (!Number.isFinite(raw)) return 0.5
  return clamp(raw, 0, 0.9999999)
}

export function getComboMultiplier(streak: number): number {
  if (!Number.isFinite(streak) || streak < 3) return 1
  if (streak < 6) return 1.5
  if (streak < 10) return 2
  if (streak < 15) return 2.5
  return 3
}

export function getDynamicParams(
  difficulty: DifficultyId,
  elapsedMs: number
): DynamicParams {
  const config = DIFFICULTY_CONFIGS[difficulty] ?? DIFFICULTY_CONFIGS.normal
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0
  const progress = clamp(safeElapsed / config.rampDurationMs, 0, 1)

  const minBatch = Math.round(lerp(config.minBatchStart, config.minBatchEnd, progress))
  const maxBatch = Math.max(
    minBatch,
    Math.round(lerp(config.maxBatchStart, config.maxBatchEnd, progress))
  )

  return {
    progress,
    spawnIntervalMs: Math.round(
      lerp(config.spawnIntervalStartMs, config.spawnIntervalEndMs, progress)
    ),
    minBatch,
    maxBatch,
    bombChance: lerp(config.bombChanceStart, config.bombChanceEnd, progress),
    gravity: BASE_GRAVITY * config.gravityScale,
  }
}

export function pickFruitKind(rng: RngFn = Math.random): FruitKind {
  const totalWeight = FRUIT_ORDER.reduce((sum, kind) => sum + FRUIT_SPECS[kind].weight, 0)
  let roll = safeRandom(rng) * totalWeight
  for (const kind of FRUIT_ORDER) {
    roll -= FRUIT_SPECS[kind].weight
    if (roll < 0) return kind
  }
  return FRUIT_ORDER[0]
}

export function segmentIntersectsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  radius: number
): boolean {
  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2) ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    return false
  }

  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy

  let closestX = x1
  let closestY = y1

  if (lenSq > 0) {
    const t = clamp(((cx - x1) * dx + (cy - y1) * dy) / lenSq, 0, 1)
    closestX = x1 + t * dx
    closestY = y1 + t * dy
  }

  const distX = cx - closestX
  const distY = cy - closestY
  return distX * distX + distY * distY <= radius * radius
}

export function createGame(difficulty: DifficultyId = 'normal'): FruitSlicerState {
  const safeDiff: DifficultyId = DIFFICULTY_CONFIGS[difficulty] ? difficulty : 'normal'
  const config = DIFFICULTY_CONFIGS[safeDiff]
  return {
    status: 'ready',
    difficulty: safeDiff,
    endReason: null,
    elapsedMs: 0,
    score: 0,
    lives: config.initialLives,
    maxLives: config.initialLives,
    streak: 0,
    maxStreak: 0,
    slicedCount: 0,
    missedCount: 0,
    multiSliceCount: 0,
    waveCount: 0,
    spawnCooldownMs: 320,
    nextEntityId: 1,
    entities: [],
    lastBombPosition: null,
  }
}

export function startGame(
  state: FruitSlicerState,
  difficulty?: DifficultyId
): FruitSlicerState {
  if (state.status === 'playing') return state
  const nextDiff = difficulty && DIFFICULTY_CONFIGS[difficulty] ? difficulty : state.difficulty
  const base = createGame(nextDiff)
  return {
    ...base,
    status: 'playing',
  }
}

export function restartGame(
  state: FruitSlicerState,
  difficulty?: DifficultyId
): FruitSlicerState {
  const nextDiff = difficulty && DIFFICULTY_CONFIGS[difficulty] ? difficulty : state.difficulty
  return {
    ...createGame(nextDiff),
    status: 'playing',
  }
}

export function setDifficulty(
  state: FruitSlicerState,
  difficulty: DifficultyId
): FruitSlicerState {
  if (!DIFFICULTY_CONFIGS[difficulty]) return state
  if (state.status === 'playing' || state.status === 'paused' || state.status === 'ended') {
    return state
  }
  if (state.difficulty === difficulty) return state
  return createGame(difficulty)
}

export function togglePause(state: FruitSlicerState): FruitSlicerState {
  if (state.status === 'playing') {
    return { ...state, status: 'paused' }
  }
  if (state.status === 'paused') {
    return { ...state, status: 'playing' }
  }
  return state
}

export function spawnEntity(
  id: number,
  kind: EntityKind,
  gravity: number,
  rng: RngFn = Math.random
): GameEntity {
  const radius = kind === 'bomb' ? BOMB_RADIUS : FRUIT_SPECS[kind].radius
  const spawnXMin = 100
  const spawnXMax = STAGE_WIDTH - 100
  const x = lerp(spawnXMin, spawnXMax, safeRandom(rng))
  const y = STAGE_HEIGHT + SPAWN_MARGIN_Y

  // Guarantee the apex stays comfortably inside the playable stage height
  const targetPeakY = lerp(75, 225, safeRandom(rng))
  const riseDistance = Math.max(240, y - targetPeakY)
  const vy = -Math.sqrt(2 * gravity * riseDistance)
  const flightTimeToApex = Math.abs(vy) / gravity

  // Aim gently inward toward a random horizontal band so fruits stay on screen
  const targetApexX = lerp(120, STAGE_WIDTH - 120, safeRandom(rng))
  const rawVx = (targetApexX - x) / Math.max(0.5, flightTimeToApex)
  const vx = clamp(rawVx, -210, 210)

  const rotation = safeRandom(rng) * Math.PI * 2
  const rotationSign = safeRandom(rng) < 0.5 ? -1 : 1
  const rotationSpeed = rotationSign * lerp(1.2, 3.8, safeRandom(rng))

  return {
    id,
    kind,
    x,
    y,
    vx,
    vy,
    radius,
    rotation,
    rotationSpeed,
    hasEnteredView: false,
  }
}

export function spawnWave(
  state: FruitSlicerState,
  rng: RngFn = Math.random
): { state: FruitSlicerState; spawned: GameEntity[] } {
  if (state.status !== 'playing') {
    return { state, spawned: [] }
  }

  const params = getDynamicParams(state.difficulty, state.elapsedMs)
  const batchRange = params.maxBatch - params.minBatch + 1
  const batchSize = params.minBatch + Math.floor(safeRandom(rng) * batchRange)

  let nextId = state.nextEntityId
  const spawned: GameEntity[] = []
  let bombsInWave = 0
  const allowBomb = state.waveCount >= 1
  const maxBombsPerWave = batchSize >= 4 ? 2 : 1

  for (let i = 0; i < batchSize; i++) {
    const canSpawnBomb = allowBomb && bombsInWave < maxBombsPerWave && (i > 0 || batchSize > 1)
    const isBomb = canSpawnBomb && safeRandom(rng) < params.bombChance
    const kind: EntityKind = isBomb ? 'bomb' : pickFruitKind(rng)
    if (isBomb) bombsInWave += 1
    spawned.push(spawnEntity(nextId, kind, params.gravity, rng))
    nextId += 1
  }

  const jitter = lerp(0.86, 1.12, safeRandom(rng))
  const nextCooldown = Math.round(params.spawnIntervalMs * jitter)

  return {
    state: {
      ...state,
      waveCount: state.waveCount + 1,
      nextEntityId: nextId,
      spawnCooldownMs: nextCooldown,
      entities: [...state.entities, ...spawned],
    },
    spawned,
  }
}

function advanceSingleSubStep(
  state: FruitSlicerState,
  stepMs: number,
  rng: RngFn
): {
  state: FruitSlicerState
  spawnedCount: number
  missedFruits: MissedFruitEvent[]
  endedByMiss: boolean
} {
  let working = state
  let spawnedCount = 0
  const missedFruits: MissedFruitEvent[] = []
  const dtSec = stepMs / 1000
  const params = getDynamicParams(working.difficulty, working.elapsedMs)

  let nextCooldownMs = working.spawnCooldownMs - stepMs
  if (nextCooldownMs <= 0) {
    const wave = spawnWave({ ...working, spawnCooldownMs: 0 }, rng)
    working = wave.state
    spawnedCount = wave.spawned.length
    nextCooldownMs = working.spawnCooldownMs
  }

  const survivingEntities: GameEntity[] = []
  let lives = working.lives
  let streak = working.streak
  let missedCount = working.missedCount
  let status: GameStatus = working.status
  let endReason: EndReason = working.endReason
  let endedByMiss = false

  for (const entity of working.entities) {
    const nextVy = entity.vy + params.gravity * dtSec
    const nextX = entity.x + entity.vx * dtSec
    const nextY = entity.y + entity.vy * dtSec + 0.5 * params.gravity * dtSec * dtSec
    const nextRotation = entity.rotation + entity.rotationSpeed * dtSec
    const hasEnteredView =
      entity.hasEnteredView || nextY - entity.radius < STAGE_HEIGHT

    const fellBelowStage =
      hasEnteredView && nextVy > 0 && nextY - entity.radius > STAGE_HEIGHT + MISS_MARGIN_Y

    if (fellBelowStage) {
      if (entity.kind !== 'bomb' && status === 'playing') {
        lives = Math.max(0, lives - 1)
        missedCount += 1
        streak = 0
        missedFruits.push({
          entityId: entity.id,
          kind: entity.kind,
          x: clamp(nextX, entity.radius, STAGE_WIDTH - entity.radius),
          livesLeft: lives,
        })
        if (lives === 0) {
          status = 'ended'
          endReason = 'missed'
          endedByMiss = true
        }
      }
      continue
    }

    survivingEntities.push({
      ...entity,
      x: nextX,
      y: nextY,
      vx: entity.vx,
      vy: nextVy,
      rotation: nextRotation,
      hasEnteredView,
    })
  }

  return {
    state: {
      ...working,
      status,
      endReason,
      elapsedMs: working.elapsedMs + stepMs,
      lives,
      streak,
      missedCount,
      spawnCooldownMs: nextCooldownMs,
      entities: survivingEntities,
    },
    spawnedCount,
    missedFruits,
    endedByMiss,
  }
}

export function stepGame(
  state: FruitSlicerState,
  dtMs: number,
  rng: RngFn = Math.random
): StepResult {
  if (
    state.status !== 'playing' ||
    !Number.isInteger(dtMs) ||
    dtMs <= 0 ||
    dtMs > MAX_STEP_MS
  ) {
    return {
      state,
      ignored: true,
      spawnedCount: 0,
      missedFruits: [],
      endedByMiss: false,
    }
  }

  let current = state
  let remaining = dtMs
  let spawnedCount = 0
  const missedFruits: MissedFruitEvent[] = []
  let endedByMiss = false

  while (remaining > 0 && current.status === 'playing') {
    const subStep = Math.min(remaining, FIXED_STEP_MS)
    const step = advanceSingleSubStep(current, subStep, rng)
    current = step.state
    spawnedCount += step.spawnedCount
    if (step.missedFruits.length > 0) {
      missedFruits.push(...step.missedFruits)
    }
    if (step.endedByMiss) {
      endedByMiss = true
    }
    remaining -= subStep
  }

  return {
    state: current,
    ignored: false,
    spawnedCount,
    missedFruits,
    endedByMiss,
  }
}

export function sliceSegment(
  state: FruitSlicerState,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): SliceResult {
  if (
    state.status !== 'playing' ||
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2)
  ) {
    return {
      state,
      ignored: true,
      slicedFruits: [],
      hitBomb: null,
      multiSliceBonus: 0,
      multiSliceCount: 0,
      sliceAngle: 0,
    }
  }

  const dx = x2 - x1
  const dy = y2 - y1
  const sliceAngle = dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx)

  // Check bomb collision first (exact radius, no extra padding)
  for (const entity of state.entities) {
    if (
      entity.kind === 'bomb' &&
      segmentIntersectsCircle(x1, y1, x2, y2, entity.x, entity.y, entity.radius)
    ) {
      const hitBomb: BombHitEvent = {
        entityId: entity.id,
        x: entity.x,
        y: entity.y,
        radius: entity.radius,
      }
      return {
        state: {
          ...state,
          status: 'ended',
          endReason: 'bomb',
          streak: 0,
          entities: state.entities.filter((item) => item.id !== entity.id),
          lastBombPosition: { x: entity.x, y: entity.y },
        },
        ignored: false,
        slicedFruits: [],
        hitBomb,
        multiSliceBonus: 0,
        multiSliceCount: 0,
        sliceAngle,
      }
    }
  }

  const remainingEntities: GameEntity[] = []
  const slicedFruits: SlicedFruitEvent[] = []
  let streak = state.streak
  let maxStreak = state.maxStreak
  let score = state.score
  let slicedCount = state.slicedCount

  for (const entity of state.entities) {
    if (
      entity.kind !== 'bomb' &&
      segmentIntersectsCircle(
        x1,
        y1,
        x2,
        y2,
        entity.x,
        entity.y,
        entity.radius + FRUIT_HIT_PADDING
      )
    ) {
      const spec = FRUIT_SPECS[entity.kind]
      streak += 1
      if (streak > maxStreak) maxStreak = streak
      const multiplier = getComboMultiplier(streak)
      const points = Math.round(spec.baseScore * multiplier)
      score += points
      slicedCount += 1

      slicedFruits.push({
        entityId: entity.id,
        kind: entity.kind,
        x: entity.x,
        y: entity.y,
        vx: entity.vx,
        vy: entity.vy,
        radius: entity.radius,
        rotation: entity.rotation,
        sliceAngle,
        points,
        multiplier,
        streak,
      })
    } else {
      remainingEntities.push(entity)
    }
  }

  if (slicedFruits.length === 0) {
    return {
      state,
      ignored: false,
      slicedFruits: [],
      hitBomb: null,
      multiSliceBonus: 0,
      multiSliceCount: 0,
      sliceAngle,
    }
  }

  let multiSliceBonus = 0
  let multiSliceCount = state.multiSliceCount
  if (slicedFruits.length >= MULTI_SLICE_MIN) {
    multiSliceBonus = slicedFruits.length * MULTI_SLICE_BONUS_PER_FRUIT
    score += multiSliceBonus
    multiSliceCount += 1
  }

  return {
    state: {
      ...state,
      score,
      streak,
      maxStreak,
      slicedCount,
      multiSliceCount,
      entities: remainingEntities,
    },
    ignored: false,
    slicedFruits,
    hitBomb: null,
    multiSliceBonus,
    multiSliceCount: slicedFruits.length >= MULTI_SLICE_MIN ? slicedFruits.length : 0,
    sliceAngle,
  }
}
