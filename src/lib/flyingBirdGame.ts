export type FlyingBirdDifficulty = 'easy' | 'normal' | 'hard'

export type FlyingBirdStatus = 'ready' | 'playing' | 'paused' | 'over'

export type FlyingBirdCollisionReason = 'pipe' | 'ground' | 'ceiling' | null

export type FlyingBirdMedal = 'none' | 'bronze' | 'silver' | 'gold' | 'platinum'

export interface DifficultyConfig {
  id: FlyingBirdDifficulty
  speedPxPerSec: number
  pipeGap: number
  pipeSpacing: number
  gravity: number
  flapVelocity: number
  maxFallSpeed: number
  gapMarginTop: number
  gapMarginBottom: number
}

export interface BirdEntity {
  x: number
  y: number
  vy: number
  rotation: number
  wingPhase: number
  hitboxRadius: number
}

export interface BirdPipe {
  id: number
  x: number
  gapCenterY: number
  gapHeight: number
  width: number
  passed: boolean
}

export interface FlyingBirdState {
  worldWidth: number
  worldHeight: number
  ceilingY: number
  floorY: number
  groundHeight: number
  pipeWidth: number
  difficulty: FlyingBirdDifficulty
  status: FlyingBirdStatus
  bird: BirdEntity
  pipes: BirdPipe[]
  nextPipeId: number
  score: number
  bestScore: number
  bestByDifficulty: Record<FlyingBirdDifficulty, number>
  pipesPassed: number
  ticks: number
  elapsedSec: number
  groundOffset: number
  cloudOffset: number
  collisionReason: FlyingBirdCollisionReason
  medal: FlyingBirdMedal
  newBest: boolean
  lastScoreTick: number
  lastFlapTick: number
}

export interface CreateGameOptions {
  difficulty?: FlyingBirdDifficulty
  bestScore?: number
  bestByDifficulty?: Partial<Record<FlyingBirdDifficulty, number>>
  birdY?: number
  initialPipes?: BirdPipe[]
  rng?: () => number
}

export interface ResetGameOptions {
  difficulty?: FlyingBirdDifficulty
  keepBest?: boolean
  startImmediately?: boolean
  rng?: () => number
}

export interface PipeGapBounds {
  minCenterY: number
  maxCenterY: number
  gapHeight: number
}

export interface StepResult {
  state: FlyingBirdState
  stepsRun: number
  scored: number
  collided: boolean
  collisionReason: FlyingBirdCollisionReason
}

export const WORLD_WIDTH = 420
export const WORLD_HEIGHT = 640
export const CEILING_Y = 0
export const GROUND_HEIGHT = 104
export const FLOOR_Y = WORLD_HEIGHT - GROUND_HEIGHT
export const PIPE_WIDTH = 66
export const BIRD_START_X = 116
export const BIRD_START_Y = 264
export const BIRD_HITBOX_RADIUS = 13
export const FIRST_PIPE_SPAWN_X = WORLD_WIDTH + 90
export const FIXED_FPS = 60
export const FIXED_DT_SEC = 1 / FIXED_FPS
export const FIXED_STEP_MS = 1000 / FIXED_FPS
export const MAX_STEPS_PER_CALL = 600
export const MAX_UPWARD_ROTATION = -0.52 // ~-30 deg
export const MAX_DOWNWARD_ROTATION = 1.45 // ~83 deg

export const DIFFICULTY_ORDER: readonly FlyingBirdDifficulty[] = ['easy', 'normal', 'hard']

export const DEFAULT_DIFFICULTY: FlyingBirdDifficulty = 'normal'

export const DIFFICULTY_CONFIGS: Readonly<Record<FlyingBirdDifficulty, DifficultyConfig>> = {
  easy: {
    id: 'easy',
    speedPxPerSec: 135,
    pipeGap: 176,
    pipeSpacing: 235,
    gravity: 900,
    flapVelocity: -325,
    maxFallSpeed: 500,
    gapMarginTop: 64,
    gapMarginBottom: 64,
  },
  normal: {
    id: 'normal',
    speedPxPerSec: 175,
    pipeGap: 144,
    pipeSpacing: 215,
    gravity: 1120,
    flapVelocity: -355,
    maxFallSpeed: 560,
    gapMarginTop: 58,
    gapMarginBottom: 58,
  },
  hard: {
    id: 'hard',
    speedPxPerSec: 220,
    pipeGap: 120,
    pipeSpacing: 195,
    gravity: 1320,
    flapVelocity: -380,
    maxFallSpeed: 620,
    gapMarginTop: 54,
    gapMarginBottom: 54,
  },
}

export function isValidDifficulty(value: unknown): value is FlyingBirdDifficulty {
  return value === 'easy' || value === 'normal' || value === 'hard'
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

export function defaultRng(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    cryptoObj.getRandomValues(buf)
    return buf[0] / 0x100000000
  }
  return Math.random()
}

function safeRngValue(rng?: () => number): number {
  const fn = typeof rng === 'function' ? rng : defaultRng
  let raw: number
  try {
    raw = fn()
  } catch {
    return 0.5
  }
  if (!Number.isFinite(raw)) return 0.5
  if (raw <= 0) return 0
  if (raw >= 1) return 0.999999
  return raw
}

function sanitizeScore(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0
  return Math.floor(value)
}

export function getMedal(score: number): FlyingBirdMedal {
  if (!Number.isFinite(score) || score < 10) return 'none'
  if (score >= 100) return 'platinum'
  if (score >= 50) return 'gold'
  if (score >= 25) return 'silver'
  return 'bronze'
}

export function getPipeGapBounds(
  difficulty: FlyingBirdDifficulty,
  ceilingY: number = CEILING_Y,
  floorY: number = FLOOR_Y,
): PipeGapBounds {
  const cfg = DIFFICULTY_CONFIGS[isValidDifficulty(difficulty) ? difficulty : DEFAULT_DIFFICULTY]
  const halfGap = cfg.pipeGap / 2
  const minCenterY = ceilingY + cfg.gapMarginTop + halfGap
  const maxCenterY = floorY - cfg.gapMarginBottom - halfGap
  if (maxCenterY < minCenterY) {
    const mid = (ceilingY + floorY) / 2
    return { minCenterY: mid, maxCenterY: mid, gapHeight: cfg.pipeGap }
  }
  return {
    minCenterY,
    maxCenterY,
    gapHeight: cfg.pipeGap,
  }
}

export function computeRotation(vy: number, maxFallSpeed: number): number {
  if (!Number.isFinite(vy) || !Number.isFinite(maxFallSpeed) || maxFallSpeed <= 0) return 0
  if (vy < 0) {
    return MAX_UPWARD_ROTATION
  }
  const t = clamp(vy / (maxFallSpeed * 0.85), 0, 1)
  return MAX_UPWARD_ROTATION + (MAX_DOWNWARD_ROTATION - MAX_UPWARD_ROTATION) * t
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): boolean {
  if (
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(r) ||
    !Number.isFinite(rx) ||
    !Number.isFinite(ry) ||
    !Number.isFinite(rw) ||
    !Number.isFinite(rh) ||
    r < 0 ||
    rw <= 0 ||
    rh <= 0
  ) {
    return false
  }
  const closestX = clamp(cx, rx, rx + rw)
  const closestY = clamp(cy, ry, ry + rh)
  const dx = cx - closestX
  const dy = cy - closestY
  return dx * dx + dy * dy < r * r
}

export function checkCollision(
  bird: BirdEntity,
  pipes: readonly BirdPipe[],
  ceilingY: number = CEILING_Y,
  floorY: number = FLOOR_Y,
): FlyingBirdCollisionReason {
  if (
    !bird ||
    !Number.isFinite(bird.x) ||
    !Number.isFinite(bird.y) ||
    !Number.isFinite(bird.hitboxRadius) ||
    bird.hitboxRadius <= 0 ||
    !Number.isFinite(ceilingY) ||
    !Number.isFinite(floorY)
  ) {
    return null
  }

  if (bird.y - bird.hitboxRadius <= ceilingY) {
    return 'ceiling'
  }
  if (bird.y + bird.hitboxRadius >= floorY) {
    return 'ground'
  }

  for (let i = 0; i < pipes.length; i += 1) {
    const p = pipes[i]
    if (
      !p ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.gapCenterY) ||
      !Number.isFinite(p.gapHeight) ||
      !Number.isFinite(p.width) ||
      p.width <= 0 ||
      p.gapHeight <= 0
    ) {
      continue
    }

    const gapTop = p.gapCenterY - p.gapHeight / 2
    const gapBottom = p.gapCenterY + p.gapHeight / 2

    if (
      gapTop > ceilingY &&
      circleIntersectsRect(
        bird.x,
        bird.y,
        bird.hitboxRadius,
        p.x,
        ceilingY,
        p.width,
        gapTop - ceilingY,
      )
    ) {
      return 'pipe'
    }

    if (
      floorY > gapBottom &&
      circleIntersectsRect(
        bird.x,
        bird.y,
        bird.hitboxRadius,
        p.x,
        gapBottom,
        p.width,
        floorY - gapBottom,
      )
    ) {
      return 'pipe'
    }
  }

  return null
}

function createPipeEntity(
  id: number,
  x: number,
  difficulty: FlyingBirdDifficulty,
  ceilingY: number,
  floorY: number,
  pipeWidth: number,
  rng?: () => number,
  gapCenterYOverride?: number,
): BirdPipe {
  const bounds = getPipeGapBounds(difficulty, ceilingY, floorY)
  const rawCenter =
    typeof gapCenterYOverride === 'number' && Number.isFinite(gapCenterYOverride)
      ? clamp(gapCenterYOverride, bounds.minCenterY, bounds.maxCenterY)
      : bounds.minCenterY + safeRngValue(rng) * (bounds.maxCenterY - bounds.minCenterY)

  return {
    id,
    x,
    gapCenterY: rawCenter,
    gapHeight: bounds.gapHeight,
    width: pipeWidth,
    passed: false,
  }
}

function isValidPipe(pipe: unknown): pipe is BirdPipe {
  if (!pipe || typeof pipe !== 'object') return false
  const p = pipe as BirdPipe
  return (
    Number.isInteger(p.id) &&
    p.id >= 0 &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.gapCenterY) &&
    Number.isFinite(p.gapHeight) &&
    p.gapHeight > 0 &&
    Number.isFinite(p.width) &&
    p.width > 0 &&
    typeof p.passed === 'boolean'
  )
}

export function createGame(options: CreateGameOptions = {}): FlyingBirdState {
  const difficulty: FlyingBirdDifficulty = isValidDifficulty(options.difficulty)
    ? options.difficulty
    : DEFAULT_DIFFICULTY

  const bestByDifficulty: Record<FlyingBirdDifficulty, number> = {
    easy: sanitizeScore(options.bestByDifficulty?.easy),
    normal: sanitizeScore(options.bestByDifficulty?.normal),
    hard: sanitizeScore(options.bestByDifficulty?.hard),
  }

  const providedBest = sanitizeScore(options.bestScore)
  const hasExplicitDifficultyBests =
    options.bestByDifficulty !== undefined &&
    (typeof options.bestByDifficulty.easy === 'number' ||
      typeof options.bestByDifficulty.normal === 'number' ||
      typeof options.bestByDifficulty.hard === 'number')
  const maxDifficultyBest = Math.max(
    bestByDifficulty.easy,
    bestByDifficulty.normal,
    bestByDifficulty.hard,
  )
  const bestScore = Math.max(providedBest, maxDifficultyBest)
  if (!hasExplicitDifficultyBests || providedBest > maxDifficultyBest) {
    if (bestByDifficulty[difficulty] < providedBest) {
      bestByDifficulty[difficulty] = providedBest
    }
  }

  const birdY =
    typeof options.birdY === 'number' && Number.isFinite(options.birdY)
      ? clamp(options.birdY, CEILING_Y + BIRD_HITBOX_RADIUS + 1, FLOOR_Y - BIRD_HITBOX_RADIUS - 1)
      : BIRD_START_Y

  const validInitialPipes = Array.isArray(options.initialPipes)
    ? options.initialPipes.filter(isValidPipe).map((p) => ({ ...p }))
    : []

  const maxPipeId = validInitialPipes.reduce((max, p) => (p.id > max ? p.id : max), 0)

  return {
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
    ceilingY: CEILING_Y,
    floorY: FLOOR_Y,
    groundHeight: GROUND_HEIGHT,
    pipeWidth: PIPE_WIDTH,
    difficulty,
    status: 'ready',
    bird: {
      x: BIRD_START_X,
      y: birdY,
      vy: 0,
      rotation: 0,
      wingPhase: 0,
      hitboxRadius: BIRD_HITBOX_RADIUS,
    },
    pipes: validInitialPipes,
    nextPipeId: maxPipeId + 1,
    score: 0,
    bestScore,
    bestByDifficulty,
    pipesPassed: 0,
    ticks: 0,
    elapsedSec: 0,
    groundOffset: 0,
    cloudOffset: 0,
    collisionReason: null,
    medal: 'none',
    newBest: false,
    lastScoreTick: -1,
    lastFlapTick: -1,
  }
}

export function spawnPipe(
  state: FlyingBirdState,
  options: { x?: number; gapCenterY?: number; rng?: () => number } = {},
): FlyingBirdState {
  if (!state || state.status === 'over') return state

  const cfg = DIFFICULTY_CONFIGS[state.difficulty]
  let spawnX = FIRST_PIPE_SPAWN_X
  if (typeof options.x !== 'undefined') {
    if (!isFiniteNumber(options.x)) return state
    spawnX = options.x
  } else if (state.pipes.length > 0) {
    const lastPipe = state.pipes[state.pipes.length - 1]
    spawnX = Math.max(FIRST_PIPE_SPAWN_X, lastPipe.x + cfg.pipeSpacing)
  }

  if (typeof options.gapCenterY !== 'undefined' && !isFiniteNumber(options.gapCenterY)) {
    return state
  }

  const pipe = createPipeEntity(
    state.nextPipeId,
    spawnX,
    state.difficulty,
    state.ceilingY,
    state.floorY,
    state.pipeWidth,
    options.rng,
    options.gapCenterY,
  )

  return {
    ...state,
    pipes: [...state.pipes, pipe],
    nextPipeId: state.nextPipeId + 1,
  }
}

export function setDifficulty(
  state: FlyingBirdState,
  difficulty: FlyingBirdDifficulty,
): FlyingBirdState {
  if (!state || !isValidDifficulty(difficulty)) return state
  if (state.status !== 'ready' && state.status !== 'over') return state
  if (state.difficulty === difficulty && state.status === 'ready') return state

  return createGame({
    difficulty,
    bestScore: state.bestScore,
    bestByDifficulty: state.bestByDifficulty,
  })
}

export function startGame(
  state: FlyingBirdState,
  options: { rng?: () => number; flapOnStart?: boolean } = {},
): FlyingBirdState {
  if (!state || state.status !== 'ready') return state

  const cfg = DIFFICULTY_CONFIGS[state.difficulty]
  const shouldFlap = options.flapOnStart !== false
  const initialPipes =
    state.pipes.length > 0
      ? state.pipes.map((p) => ({ ...p }))
      : [
          createPipeEntity(
            state.nextPipeId,
            FIRST_PIPE_SPAWN_X,
            state.difficulty,
            state.ceilingY,
            state.floorY,
            state.pipeWidth,
            options.rng,
          ),
        ]

  const nextPipeId =
    state.pipes.length > 0 ? state.nextPipeId : state.nextPipeId + 1

  const vy = shouldFlap ? cfg.flapVelocity : 0

  return {
    ...state,
    status: 'playing',
    bird: {
      ...state.bird,
      vy,
      rotation: shouldFlap ? MAX_UPWARD_ROTATION : 0,
    },
    pipes: initialPipes,
    nextPipeId,
    lastFlapTick: shouldFlap ? state.ticks : state.lastFlapTick,
  }
}

export function flap(
  state: FlyingBirdState,
  customImpulse?: number,
  rng?: () => number,
): FlyingBirdState {
  if (!state || state.status === 'over' || state.status === 'paused') {
    return state
  }

  if (typeof customImpulse !== 'undefined') {
    if (!isFiniteNumber(customImpulse) || customImpulse >= 0) {
      return state
    }
  }

  if (state.status === 'ready') {
    const started = startGame(state, { rng, flapOnStart: true })
    if (typeof customImpulse === 'number') {
      return {
        ...started,
        bird: {
          ...started.bird,
          vy: customImpulse,
        },
      }
    }
    return started
  }

  const cfg = DIFFICULTY_CONFIGS[state.difficulty]
  const impulse = typeof customImpulse === 'number' ? customImpulse : cfg.flapVelocity

  return {
    ...state,
    bird: {
      ...state.bird,
      vy: impulse,
      rotation: MAX_UPWARD_ROTATION,
    },
    lastFlapTick: state.ticks,
  }
}

export function setPaused(state: FlyingBirdState, paused: boolean): FlyingBirdState {
  if (!state || typeof paused !== 'boolean') return state
  if (paused && state.status === 'playing') {
    return { ...state, status: 'paused' }
  }
  if (!paused && state.status === 'paused') {
    return { ...state, status: 'playing' }
  }
  return state
}

export function togglePause(state: FlyingBirdState): FlyingBirdState {
  if (!state) return state
  if (state.status === 'playing') return { ...state, status: 'paused' }
  if (state.status === 'paused') return { ...state, status: 'playing' }
  return state
}

export function resetGame(
  state: FlyingBirdState,
  options: ResetGameOptions = {},
): FlyingBirdState {
  const difficulty = isValidDifficulty(options.difficulty)
    ? options.difficulty
    : state && isValidDifficulty(state.difficulty)
      ? state.difficulty
      : DEFAULT_DIFFICULTY

  const keepBest = options.keepBest !== false
  const bestScore = keepBest && state ? state.bestScore : 0
  const bestByDifficulty =
    keepBest && state ? state.bestByDifficulty : { easy: 0, normal: 0, hard: 0 }

  const fresh = createGame({
    difficulty,
    bestScore,
    bestByDifficulty,
  })

  if (options.startImmediately) {
    return startGame(fresh, { rng: options.rng, flapOnStart: true })
  }
  return fresh
}

function advanceSingleTick(state: FlyingBirdState, rng?: () => number): FlyingBirdState {
  const cfg = DIFFICULTY_CONFIGS[state.difficulty]
  const dt = FIXED_DT_SEC
  const ticks = state.ticks + 1
  const elapsedSec = state.elapsedSec + dt

  // Validate numeric integrity of bird before physics update
  if (
    !Number.isFinite(state.bird.x) ||
    !Number.isFinite(state.bird.y) ||
    !Number.isFinite(state.bird.vy) ||
    !Number.isFinite(state.bird.hitboxRadius)
  ) {
    return state
  }

  // Idle hover bobbing when ready
  if (state.status === 'ready') {
    const bobOffset = Math.sin(elapsedSec * 4.2) * 8
    return {
      ...state,
      bird: {
        ...state.bird,
        y: BIRD_START_Y + bobOffset,
        vy: 0,
        rotation: Math.sin(elapsedSec * 4.2) * 0.08,
        wingPhase: (state.bird.wingPhase + dt * 9.5) % (Math.PI * 2),
      },
      groundOffset: (state.groundOffset + cfg.speedPxPerSec * 0.45 * dt) % 48,
      cloudOffset: (state.cloudOffset + 18 * dt) % state.worldWidth,
      ticks,
      elapsedSec,
    }
  }

  // Do not advance when paused or over
  if (state.status !== 'playing') {
    return state
  }

  // Apply gravity and integrate bird position (semi-implicit Euler)
  const nextVy = Math.min(state.bird.vy + cfg.gravity * dt, cfg.maxFallSpeed)
  let nextY = state.bird.y + nextVy * dt
  const nextRotation = computeRotation(nextVy, cfg.maxFallSpeed)
  const wingSpeed = nextVy < 0 ? 18 : 10
  const nextWingPhase = (state.bird.wingPhase + dt * wingSpeed) % (Math.PI * 2)

  // Move pipes left & drop off-screen pipes
  const dx = cfg.speedPxPerSec * dt
  let score = state.score
  let pipesPassed = state.pipesPassed
  let bestScore = state.bestScore
  let bestByDifficulty = state.bestByDifficulty
  let newBest = state.newBest
  let lastScoreTick = state.lastScoreTick

  const nextPipes: BirdPipe[] = []
  for (let i = 0; i < state.pipes.length; i += 1) {
    const p = state.pipes[i]
    const nextX = p.x - dx
    let passed = p.passed

    if (!passed && nextX + p.width < state.bird.x) {
      passed = true
      score += 1
      pipesPassed += 1
      lastScoreTick = ticks
      if (score > bestScore) {
        bestScore = score
        newBest = true
      }
      if (score > bestByDifficulty[state.difficulty]) {
        bestByDifficulty = {
          ...bestByDifficulty,
          [state.difficulty]: score,
        }
      }
    }

    if (nextX + p.width > -40) {
      nextPipes.push({
        ...p,
        x: nextX,
        passed,
      })
    }
  }

  // Spawn new pipe if needed
  let nextPipeId = state.nextPipeId
  const lastPipe = nextPipes.length > 0 ? nextPipes[nextPipes.length - 1] : null
  if (!lastPipe || lastPipe.x <= state.worldWidth - cfg.pipeSpacing + state.pipeWidth) {
    const spawnX = lastPipe
      ? Math.max(state.worldWidth + 24, lastPipe.x + cfg.pipeSpacing)
      : FIRST_PIPE_SPAWN_X
    nextPipes.push(
      createPipeEntity(
        nextPipeId,
        spawnX,
        state.difficulty,
        state.ceilingY,
        state.floorY,
        state.pipeWidth,
        rng,
      ),
    )
    nextPipeId += 1
  }

  const candidateBird: BirdEntity = {
    ...state.bird,
    y: nextY,
    vy: nextVy,
    rotation: nextRotation,
    wingPhase: nextWingPhase,
  }

  const collisionReason = checkCollision(candidateBird, nextPipes, state.ceilingY, state.floorY)

  if (collisionReason !== null) {
    if (collisionReason === 'ceiling') {
      nextY = state.ceilingY + candidateBird.hitboxRadius
    } else if (collisionReason === 'ground') {
      nextY = state.floorY - candidateBird.hitboxRadius
    }

    return {
      ...state,
      status: 'over',
      bird: {
        ...candidateBird,
        y: nextY,
        vy: 0,
        rotation: collisionReason === 'ground' ? MAX_DOWNWARD_ROTATION : candidateBird.rotation,
      },
      pipes: nextPipes,
      nextPipeId,
      score,
      bestScore,
      bestByDifficulty,
      pipesPassed,
      ticks,
      elapsedSec,
      collisionReason,
      medal: getMedal(score),
      newBest,
      lastScoreTick,
    }
  }

  return {
    ...state,
    bird: candidateBird,
    pipes: nextPipes,
    nextPipeId,
    score,
    bestScore,
    bestByDifficulty,
    pipesPassed,
    ticks,
    elapsedSec,
    groundOffset: (state.groundOffset + dx) % 48,
    cloudOffset: (state.cloudOffset + 22 * dt) % state.worldWidth,
    medal: getMedal(score),
    newBest,
    lastScoreTick,
  }
}

/**
 * Advance simulation by a positive integer number of fixed ticks.
 * Rejects non-integer, zero, negative, non-finite, or excessively large step counts
 * without mutating or replacing the original state.
 */
export function stepGame(
  state: FlyingBirdState,
  steps: number = 1,
  rng?: () => number,
): StepResult {
  if (
    !state ||
    typeof steps !== 'number' ||
    !Number.isInteger(steps) ||
    steps <= 0 ||
    steps > MAX_STEPS_PER_CALL ||
    state.status === 'over' ||
    state.status === 'paused'
  ) {
    return {
      state,
      stepsRun: 0,
      scored: 0,
      collided: false,
      collisionReason: state ? state.collisionReason : null,
    }
  }

  const startScore = state.score
  let current = state
  let stepsRun = 0

  for (let i = 0; i < steps; i += 1) {
    const next = advanceSingleTick(current, rng)
    if (next === current) {
      break
    }
    current = next
    stepsRun += 1
    if (current.status === 'over') {
      break
    }
  }

  return {
    state: current,
    stepsRun,
    scored: current.score - startScore,
    collided: current.status === 'over',
    collisionReason: current.collisionReason,
  }
}

export function stepTick(state: FlyingBirdState, rng?: () => number): FlyingBirdState {
  return stepGame(state, 1, rng).state
}
