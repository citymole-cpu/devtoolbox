// Pure frontend Endless Runner physics & game state machine.
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'ready' | 'playing' | 'paused' | 'lost'
export type ObstacleKind = 'low' | 'tall' | 'double' | 'overhead'
export type RunnerPosture = 'running' | 'jumping' | 'ducking' | 'crashed'
export type RngFn = () => number

export interface Obstacle {
  id: number
  kind: ObstacleKind
  x: number
  width: number
  height: number
  /** Distance from the ground line up to the bottom edge of the obstacle (0 for ground obstacles). */
  bottomOffset: number
  passed: boolean
  /** Animation phase offset used purely for rendering (e.g., flying wing flap). */
  phase: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface RunnerEvent {
  seq: number
  type: 'start' | 'jump' | 'land' | 'duck' | 'dodge' | 'milestone' | 'crash'
  distanceMeters: number
  milestone?: number
  obstacleKind?: ObstacleKind
}

export interface StepInput {
  jump?: boolean
  duck?: boolean
}

export interface CreateGameOptions {
  spawnEnabled?: boolean
  startPlaying?: boolean
  initialSpeed?: number
}

export interface EndlessRunnerState {
  worldWidth: number
  worldHeight: number
  groundY: number
  playerX: number
  /** Vertical offset above the ground line in px (0 = grounded, >0 = airborne). */
  playerY: number
  /** Vertical velocity in px/s (>0 = rising, <0 = falling). */
  playerVy: number
  isDucking: boolean
  posture: RunnerPosture
  /** Current horizontal scroll speed in px/s. */
  speed: number
  /** Exact traveled distance in meters (monotonic while playing). */
  distanceMeters: number
  /** Floor of distanceMeters, used as the primary score. */
  score: number
  /** Next milestone meter mark (100, 200, 300, ...). */
  nextMilestone: number
  obstaclesDodged: number
  obstacles: Obstacle[]
  nextObstacleId: number
  /** Distance in px until the next obstacle may spawn once right-most clears. */
  spawnCooldownPx: number
  spawnEnabled: boolean
  elapsedMs: number
  /** Cumulative distance in px used for parallax scrolling and leg cycle. */
  scrollPx: number
  status: GameStatus
  eventSeq: number
  lastEvents: RunnerEvent[]
}

export const WORLD_WIDTH = 800
export const WORLD_HEIGHT = 320
export const GROUND_Y = 264

export const PLAYER_X = 96
export const PLAYER_STAND_WIDTH = 36
export const PLAYER_STAND_HEIGHT = 56
export const PLAYER_DUCK_WIDTH = 48
export const PLAYER_DUCK_HEIGHT = 30

// Forgiving inner hitbox trim so grazing pixels never feels unfair.
export const HITBOX_PAD_X = 5
export const HITBOX_PAD_Y = 4

export const JUMP_VELOCITY = 610 // px/s upward
export const GRAVITY = 1750 // px/s^2 downward
export const FAST_FALL_GRAVITY = 4200 // px/s^2 downward when ducking in mid-air

export const BASE_SPEED = 320 // px/s
export const MAX_SPEED = 760 // px/s
export const SPEED_GAIN_PER_METER = 0.42 // px/s per meter traveled
export const PIXELS_PER_METER = 24 // 24 world px = 1m

export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 100

export const MILESTONE_STEP_METERS = 100
export const OVERHEAD_UNLOCK_METERS = 20

export const OBSTACLE_SPECS: Readonly<
  Record<ObstacleKind, Readonly<{ width: number; height: number; bottomOffset: number }>>
> = {
  low: { width: 28, height: 38, bottomOffset: 0 },
  tall: { width: 32, height: 58, bottomOffset: 0 },
  double: { width: 58, height: 42, bottomOffset: 0 },
  overhead: { width: 48, height: 28, bottomOffset: 40 },
}

function clampUnitRandom(rng?: RngFn): number {
  const fn = rng ?? Math.random
  const raw = fn()
  if (!Number.isFinite(raw)) return 0
  if (raw < 0) return 0
  if (raw >= 1) return 0.999999
  return raw
}

/** Exact analytical jump apex height above ground in px for given launch velocity and gravity. */
export function calculateJumpApexHeight(
  jumpVelocity: number = JUMP_VELOCITY,
  gravity: number = GRAVITY
): number {
  if (!Number.isFinite(jumpVelocity) || !Number.isFinite(gravity) || jumpVelocity <= 0 || gravity <= 0) {
    return 0
  }
  return (jumpVelocity * jumpVelocity) / (2 * gravity)
}

/** Exact analytical air time (seconds) for a full normal jump from ground to ground. */
export function calculateJumpAirTimeSec(
  jumpVelocity: number = JUMP_VELOCITY,
  gravity: number = GRAVITY
): number {
  if (!Number.isFinite(jumpVelocity) || !Number.isFinite(gravity) || jumpVelocity <= 0 || gravity <= 0) {
    return 0
  }
  return (2 * jumpVelocity) / gravity
}

/** Horizontal speed in px/s for a given traveled distance in meters (clamped to [BASE_SPEED, MAX_SPEED]). */
export function computeSpeedForDistance(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    return BASE_SPEED
  }
  return Math.min(MAX_SPEED, BASE_SPEED + distanceMeters * SPEED_GAIN_PER_METER)
}

/**
 * Minimum guaranteed passable horizontal gap (in px) between consecutive obstacle leading/trailing edges.
 * Exceeds the full horizontal jump distance at the given speed plus a reaction margin.
 */
export function getMinObstacleGap(speed: number): number {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? Math.min(MAX_SPEED, Math.max(BASE_SPEED, speed)) : BASE_SPEED
  return Math.round(safeSpeed * 0.68 + 75)
}

export function derivePosture(
  status: GameStatus,
  playerY: number,
  isDucking: boolean
): RunnerPosture {
  if (status === 'lost') return 'crashed'
  if (playerY > 0) return 'jumping'
  if (isDucking) return 'ducking'
  return 'running'
}

/** World-space bounding box of the player (untrimmed visual rect). */
export function getPlayerRect(state: EndlessRunnerState): Rect {
  const ducked = state.playerY <= 0 && state.isDucking
  const width = ducked ? PLAYER_DUCK_WIDTH : PLAYER_STAND_WIDTH
  const height = ducked ? PLAYER_DUCK_HEIGHT : PLAYER_STAND_HEIGHT
  const bottom = state.groundY - state.playerY
  return {
    x: state.playerX,
    y: bottom - height,
    width,
    height,
  }
}

/** Slightly trimmed hitbox for fair collision checks. */
export function getPlayerHitbox(state: EndlessRunnerState): Rect {
  const rect = getPlayerRect(state)
  return {
    x: rect.x + HITBOX_PAD_X,
    y: rect.y + HITBOX_PAD_Y,
    width: Math.max(4, rect.width - HITBOX_PAD_X * 2),
    height: Math.max(4, rect.height - HITBOX_PAD_Y * 2),
  }
}

/** World-space bounding box of an obstacle. */
export function getObstacleRect(obstacle: Obstacle, groundY: number = GROUND_Y): Rect {
  const bottom = groundY - obstacle.bottomOffset
  return {
    x: obstacle.x,
    y: bottom - obstacle.height,
    width: obstacle.width,
    height: obstacle.height,
  }
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

export function createObstacle(
  id: number,
  kind: ObstacleKind,
  x: number,
  phase: number = 0
): Obstacle {
  const spec = OBSTACLE_SPECS[kind]
  return {
    id,
    kind,
    x,
    width: spec.width,
    height: spec.height,
    bottomOffset: spec.bottomOffset,
    passed: false,
    phase,
  }
}

export function pickObstacleKind(distanceMeters: number, roll: number): ObstacleKind {
  const r = Number.isFinite(roll) ? Math.min(0.999999, Math.max(0, roll)) : 0
  if (distanceMeters < OVERHEAD_UNLOCK_METERS) {
    if (r < 0.48) return 'low'
    if (r < 0.8) return 'tall'
    return 'double'
  }
  if (r < 0.3) return 'low'
  if (r < 0.56) return 'tall'
  if (r < 0.78) return 'double'
  return 'overhead'
}

function appendEvent(
  events: RunnerEvent[],
  stateSeq: { value: number },
  event: Omit<RunnerEvent, 'seq'>
): void {
  stateSeq.value += 1
  events.push({ seq: stateSeq.value, ...event })
}

export function createGame(options: CreateGameOptions = {}): EndlessRunnerState {
  const spawnEnabled = options.spawnEnabled ?? true
  const startPlaying = options.startPlaying ?? false
  const requestedSpeed = options.initialSpeed
  const speed =
    typeof requestedSpeed === 'number' && Number.isFinite(requestedSpeed) && requestedSpeed > 0
      ? Math.min(MAX_SPEED, Math.max(BASE_SPEED, requestedSpeed))
      : BASE_SPEED

  const status: GameStatus = startPlaying ? 'playing' : 'ready'

  return {
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
    groundY: GROUND_Y,
    playerX: PLAYER_X,
    playerY: 0,
    playerVy: 0,
    isDucking: false,
    posture: 'running',
    speed,
    distanceMeters: 0,
    score: 0,
    nextMilestone: MILESTONE_STEP_METERS,
    obstaclesDodged: 0,
    obstacles: [],
    nextObstacleId: 1,
    spawnCooldownPx: 140,
    spawnEnabled,
    elapsedMs: 0,
    scrollPx: 0,
    status,
    eventSeq: 0,
    lastEvents: [],
  }
}

export function startGame(state: EndlessRunnerState): EndlessRunnerState {
  if (state.status !== 'ready') return state
  const seq = { value: state.eventSeq }
  const events: RunnerEvent[] = []
  appendEvent(events, seq, { type: 'start', distanceMeters: state.distanceMeters })
  return {
    ...state,
    status: 'playing',
    posture: derivePosture('playing', state.playerY, state.isDucking),
    eventSeq: seq.value,
    lastEvents: events,
  }
}

/**
 * Initiates a jump.
 * - From 'ready': starts the game and jumps immediately.
 * - From 'playing' while grounded (playerY === 0): launches upward.
 * - While airborne (duplicate jump), paused, or lost: safe no-op returning original state.
 */
export function startJump(state: EndlessRunnerState): EndlessRunnerState {
  if (state.status === 'lost' || state.status === 'paused') return state
  if (state.playerY > 0) return state

  const seq = { value: state.eventSeq }
  const events: RunnerEvent[] = []
  if (state.status === 'ready') {
    appendEvent(events, seq, { type: 'start', distanceMeters: state.distanceMeters })
  }
  appendEvent(events, seq, { type: 'jump', distanceMeters: state.distanceMeters })

  return {
    ...state,
    status: 'playing',
    playerVy: JUMP_VELOCITY,
    isDucking: false,
    posture: 'jumping',
    eventSeq: seq.value,
    lastEvents: events,
  }
}

/**
 * Toggles ducking state while playing.
 * Safe no-op returning original state when ready, paused, lost, or unchanged.
 */
export function setDuck(state: EndlessRunnerState, active: boolean): EndlessRunnerState {
  if (state.status !== 'playing') return state
  if (typeof active !== 'boolean') return state
  if (state.isDucking === active) return state

  const seq = { value: state.eventSeq }
  const events: RunnerEvent[] = []
  if (active && state.playerY === 0) {
    appendEvent(events, seq, { type: 'duck', distanceMeters: state.distanceMeters })
  }

  return {
    ...state,
    isDucking: active,
    posture: derivePosture('playing', state.playerY, active),
    eventSeq: seq.value,
    lastEvents: events,
  }
}

export function togglePause(state: EndlessRunnerState): EndlessRunnerState {
  if (state.status === 'playing') {
    return {
      ...state,
      status: 'paused',
      lastEvents: [],
    }
  }
  if (state.status === 'paused') {
    return {
      ...state,
      status: 'playing',
      posture: derivePosture('playing', state.playerY, state.isDucking),
      lastEvents: [],
    }
  }
  return state
}

export function restartGame(options: CreateGameOptions = {}): EndlessRunnerState {
  return createGame({ ...options, startPlaying: options.startPlaying ?? true })
}

/**
 * Advances the simulation by a positive integer number of milliseconds.
 * Non-integer, non-positive, or NaN/Infinity step values, as well as steps while
 * not 'playing', safely return the original state reference unchanged.
 */
export function stepGame(
  state: EndlessRunnerState,
  dtMs: number,
  input?: StepInput,
  rng?: RngFn
): EndlessRunnerState {
  if (state.status !== 'playing') return state
  if (!Number.isInteger(dtMs) || dtMs <= 0) return state

  const effectiveDtMs = Math.min(dtMs, MAX_STEP_MS)
  const dtSec = effectiveDtMs / 1000

  const seq = { value: state.eventSeq }
  const events: RunnerEvent[] = []

  let playerY = state.playerY
  let playerVy = state.playerVy
  let isDucking = state.isDucking

  // Apply duck input before jump so explicit jump always overrides duck cleanly.
  if (input && typeof input.duck === 'boolean' && input.duck !== isDucking) {
    isDucking = input.duck
    if (isDucking && playerY === 0) {
      appendEvent(events, seq, { type: 'duck', distanceMeters: state.distanceMeters })
    }
  }

  // Apply jump input only when grounded (rejects duplicate mid-air jumps safely).
  if (input?.jump && playerY === 0) {
    playerVy = JUMP_VELOCITY
    isDucking = false
    appendEvent(events, seq, { type: 'jump', distanceMeters: state.distanceMeters })
  }

  // Exact constant-acceleration vertical kinematics.
  if (playerY > 0 || playerVy > 0) {
    const accel = isDucking && playerVy < JUMP_VELOCITY ? FAST_FALL_GRAVITY : GRAVITY
    const nextY = playerY + playerVy * dtSec - 0.5 * accel * dtSec * dtSec
    const nextVy = playerVy - accel * dtSec
    if (nextY <= 0) {
      playerY = 0
      playerVy = 0
      appendEvent(events, seq, { type: 'land', distanceMeters: state.distanceMeters })
    } else {
      playerY = nextY
      playerVy = nextVy
    }
  }

  // Advance distance & speed using current speed (capped at MAX_SPEED).
  const movePx = state.speed * dtSec
  const scrollPx = state.scrollPx + movePx
  const distanceMeters = state.distanceMeters + movePx / PIXELS_PER_METER
  const score = Math.floor(distanceMeters)
  const nextSpeed = Math.max(state.speed, computeSpeedForDistance(distanceMeters))

  let nextMilestone = state.nextMilestone
  while (score >= nextMilestone) {
    appendEvent(events, seq, {
      type: 'milestone',
      distanceMeters,
      milestone: nextMilestone,
    })
    nextMilestone += MILESTONE_STEP_METERS
  }

  // Advance obstacles and count newly dodged ones.
  let obstaclesDodged = state.obstaclesDodged
  const movedObstacles: Obstacle[] = []
  for (const obs of state.obstacles) {
    const nextX = obs.x - movePx
    if (nextX + obs.width < -60) continue
    let passed = obs.passed
    if (!passed && nextX + obs.width < state.playerX) {
      passed = true
      obstaclesDodged += 1
      appendEvent(events, seq, {
        type: 'dodge',
        distanceMeters,
        obstacleKind: obs.kind,
      })
    }
    movedObstacles.push({
      ...obs,
      x: nextX,
      passed,
    })
  }

  // Spawn new obstacles respecting guaranteed minimum passable gap.
  let nextObstacleId = state.nextObstacleId
  let spawnCooldownPx = state.spawnCooldownPx - movePx
  if (state.spawnEnabled && spawnCooldownPx <= 0) {
    const minGap = getMinObstacleGap(nextSpeed)
    const lastObs = movedObstacles[movedObstacles.length - 1]
    const lastTrailingEdge = lastObs ? lastObs.x + lastObs.width : 0
    const spawnX = Math.max(state.worldWidth + 24, lastTrailingEdge + minGap)
    const kind = pickObstacleKind(distanceMeters, clampUnitRandom(rng))
    const phase = clampUnitRandom(rng) * Math.PI * 2
    movedObstacles.push(createObstacle(nextObstacleId, kind, spawnX, phase))
    nextObstacleId += 1

    const extraRange = nextSpeed * 0.45 + 140
    const extraGap = clampUnitRandom(rng) * extraRange
    const spacingFromSpawn = spawnX - state.worldWidth
    spawnCooldownPx = spacingFromSpawn + OBSTACLE_SPECS[kind].width + minGap + extraGap
  }

  // Collision check against forgiving player hitbox.
  const nextStatusDraft: EndlessRunnerState = {
    ...state,
    playerY,
    playerVy,
    isDucking,
    posture: derivePosture('playing', playerY, isDucking),
    speed: nextSpeed,
    distanceMeters,
    score,
    nextMilestone,
    obstaclesDodged,
    obstacles: movedObstacles,
    nextObstacleId,
    spawnCooldownPx,
    elapsedMs: state.elapsedMs + effectiveDtMs,
    scrollPx,
    status: 'playing',
    eventSeq: seq.value,
    lastEvents: events,
  }

  const playerHitbox = getPlayerHitbox(nextStatusDraft)
  let collided = false
  for (const obs of movedObstacles) {
    if (rectsOverlap(playerHitbox, getObstacleRect(obs, state.groundY))) {
      collided = true
      break
    }
  }

  if (collided) {
    appendEvent(events, seq, { type: 'crash', distanceMeters })
    return {
      ...nextStatusDraft,
      status: 'lost',
      posture: 'crashed',
      eventSeq: seq.value,
      lastEvents: events,
    }
  }

  return nextStatusDraft
}
