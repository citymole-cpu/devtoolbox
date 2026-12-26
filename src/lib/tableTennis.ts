/**
 * Pure, deterministic Table Tennis (Ping Pong) game engine.
 * Zero DOM/browser dependencies, zero persistence, zero network requests.
 * All coordinates are in centimeters using ITTF-proportioned table geometry:
 *   X: [-76.25, +76.25]  (width 152.5 cm)
 *   Y: [0, 274]          (length 274 cm; y=0 player baseline, y=137 net, y=274 AI baseline)
 *   Z: >= 0              (height above table surface)
 */

export type Side = 'player' | 'ai'
export type Difficulty = 'easy' | 'normal' | 'pro'
export type GamePhase = 'ready' | 'serving' | 'rally' | 'point_over' | 'match_over'
export type SpinType = 'flat' | 'topspin' | 'backspin'

export type PointReason =
  | 'winner'
  | 'out'
  | 'net_fault'
  | 'double_bounce'
  | 'own_side'
  | 'serve_fault'
  | 'let_serve'

export type TableTennisEventType =
  | 'serve'
  | 'hit'
  | 'bounce'
  | 'net_clip'
  | 'net_block'
  | 'let_serve'
  | 'point'
  | 'match_over'

export interface TableTennisEvent {
  type: TableTennisEventType
  side?: Side
  x: number
  y: number
  z: number
  speed?: number
  reason?: PointReason
  scorer?: Side
  netClipped?: boolean
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface BallState {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Spin around horizontal X axis (rad/s approx normalized). Positive = topspin (dips), negative = backspin (floats). */
  spinTop: number
  /** Spin around vertical Z axis. Positive = curves right (+X) when moving +Y. */
  spinSide: number
  /** Recent positions for motion trail rendering */
  trail: Vec3[]
}

export interface PaddleState {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  targetX: number
  targetY: number
  /** Visual swing impulse [0..1] decaying each tick */
  swing: number
  /** Last side the paddle struck toward (-1 backhand/left, +1 forehand/right) */
  forehand: number
}

export interface RallyStats {
  currentRally: number
  longestRally: number
  fastestShotKmh: number
  playerWinners: number
  aiWinners: number
  netClips: number
  lets: number
}

export interface DifficultyConfig {
  aiMaxSpeed: number
  aiReactionDelayMs: number
  aiAimJitterCm: number
  aiMissChance: number
  aiAttackChance: number
  aiBaseReturnTime: number
  aiMinReturnTime: number
}

export interface TableTennisState {
  phase: GamePhase
  paused: boolean
  difficulty: Difficulty
  targetScore: number
  server: Side
  playerScore: number
  aiScore: number
  winner: Side | null
  lastScorer: Side | null
  lastReason: PointReason | null
  lastHitter: Side | null
  isServeInFlight: boolean
  serveBounceCount: number
  opponentBounces: number
  ownSideBounces: number
  netClipped: boolean
  netBlocked: boolean
  ball: BallState
  playerPaddle: PaddleState
  aiPaddle: PaddleState
  playerSpinMode: SpinType
  phaseTimerMs: number
  aiThinkTimerMs: number
  aiTargetX: number
  aiTargetY: number
  aiPlannedMiss: boolean
  playerHitCooldownMs: number
  aiHitCooldownMs: number
  tickCount: number
  stats: RallyStats
  lastEvents: TableTennisEvent[]
}

// --- ITTF-inspired dimensions (cm) ---
export const TABLE_WIDTH = 152.5
export const TABLE_HALF_WIDTH = TABLE_WIDTH / 2 // 76.25
export const TABLE_LENGTH = 274
export const NET_Y = TABLE_LENGTH / 2 // 137
export const NET_HEIGHT = 15.25
export const NET_OVERHANG = 15.25
export const NET_HALF_WIDTH = TABLE_HALF_WIDTH + NET_OVERHANG // 91.5
export const BALL_RADIUS = 2.0
export const PADDLE_RADIUS = 9.5
export const PADDLE_HIT_HALF_WIDTH = 18.5
export const PADDLE_HIT_HEIGHT = 24
export const PADDLE_HIT_DEPTH = 22

// --- Playable bounds (clamped) ---
export const PLAYER_MIN_X = -105
export const PLAYER_MAX_X = 105
export const PLAYER_MIN_Y = -22
export const PLAYER_MAX_Y = 30
export const PLAYER_DEFAULT_Y = 4

export const AI_MIN_X = -98
export const AI_MAX_X = 98
export const AI_MIN_Y = TABLE_LENGTH - 30
export const AI_MAX_Y = TABLE_LENGTH + 22
export const AI_DEFAULT_Y = TABLE_LENGTH - 4

// --- Out-of-bounds thresholds ---
export const OUT_FLOOR_Z = -26
export const OUT_MIN_Y = -58
export const OUT_MAX_Y = TABLE_LENGTH + 58
export const OUT_MAX_ABS_X = TABLE_HALF_WIDTH + 98

// --- Physics constants ---
export const FIXED_STEP_MS = 8
export const MAX_STEPS_PER_CALL = 250
export const GRAVITY = 980 // cm/s^2
export const TABLE_RESTITUTION = 0.86
export const AIR_DRAG_PER_SEC = 0.14
export const TOPSPIN_ACCEL_FACTOR = 26 // downward acceleration per unit spinTop
export const SIDESPIN_ACCEL_FACTOR = 22 // lateral acceleration per unit spinSide
export const SPIN_DECAY_PER_SEC = 0.25
export const MAX_SPIN = 16
export const TRAIL_MAX_POINTS = 18

export const DEFAULT_TARGET_SCORE = 11
export const TARGET_SCORE_OPTIONS = [7, 11, 21] as const
export const POINT_OVER_DELAY_MS = 1450
export const AI_SERVE_DELAY_MS = 950

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    aiMaxSpeed: 125,
    aiReactionDelayMs: 220,
    aiAimJitterCm: 18,
    aiMissChance: 0.24,
    aiAttackChance: 0.2,
    aiBaseReturnTime: 0.66,
    aiMinReturnTime: 0.56,
  },
  normal: {
    aiMaxSpeed: 195,
    aiReactionDelayMs: 125,
    aiAimJitterCm: 11,
    aiMissChance: 0.11,
    aiAttackChance: 0.45,
    aiBaseReturnTime: 0.56,
    aiMinReturnTime: 0.46,
  },
  pro: {
    aiMaxSpeed: 285,
    aiReactionDelayMs: 55,
    aiAimJitterCm: 6,
    aiMissChance: 0.035,
    aiAttackChance: 0.72,
    aiBaseReturnTime: 0.47,
    aiMinReturnTime: 0.37,
  },
}

// --- Pure helpers ---

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function safeRng(rng?: () => number): number {
  const raw = rng ? rng() : Math.random()
  if (!Number.isFinite(raw)) return 0.5
  return clamp(raw, 0, 0.999999)
}

export function otherSide(side: Side): Side {
  return side === 'player' ? 'ai' : 'player'
}

export function isOnTable(x: number, y: number): boolean {
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) return false
  return Math.abs(x) <= TABLE_HALF_WIDTH && y >= 0 && y <= TABLE_LENGTH
}

export function getTableSideAtY(y: number): Side {
  return y < NET_Y ? 'player' : 'ai'
}

export function isInDeuce(playerScore: number, aiScore: number, targetScore: number): boolean {
  const minDeuce = Math.max(1, targetScore - 1)
  return playerScore >= minDeuce && aiScore >= minDeuce
}

export function checkMatchWinner(
  playerScore: number,
  aiScore: number,
  targetScore: number = DEFAULT_TARGET_SCORE,
): Side | null {
  if (!isFiniteNumber(playerScore) || !isFiniteNumber(aiScore) || !isFiniteNumber(targetScore)) {
    return null
  }
  const target = Math.max(1, Math.floor(targetScore))
  if (playerScore >= target && playerScore - aiScore >= 2) return 'player'
  if (aiScore >= target && aiScore - playerScore >= 2) return 'ai'
  return null
}

/**
 * Determine who serves next given the current total score.
 * Official table tennis: every 2 points, or every 1 point at deuce (targetScore - 1 all).
 */
export function computeServerForScore(
  initialServer: Side,
  playerScore: number,
  aiScore: number,
  targetScore: number = DEFAULT_TARGET_SCORE,
): Side {
  const minDeuce = Math.max(1, targetScore - 1)
  if (playerScore >= minDeuce && aiScore >= minDeuce) {
    // At deuce, serve alternates every single point starting from the player whose turn it was at (target-1)-(target-1).
    const basePoints = minDeuce * 2
    const baseTurns = Math.floor(basePoints / 2)
    const extraPoints = playerScore + aiScore - basePoints
    const switches = baseTurns + extraPoints
    return switches % 2 === 0 ? initialServer : otherSide(initialServer)
  }
  const totalPoints = Math.max(0, playerScore + aiScore)
  const blockIndex = Math.floor(totalPoints / 2)
  return blockIndex % 2 === 0 ? initialServer : otherSide(initialServer)
}

/**
 * Ball speed in km/h (display scale).
 * Velocity is in cm/s -> m/s (/100) -> km/h (*3.6).
 */
export function ballSpeedKmh(ball: Pick<BallState, 'vx' | 'vy' | 'vz'>): number {
  const cmPerSec = Math.hypot(ball.vx, ball.vy, ball.vz)
  return Math.round(cmPerSec * 0.036 * 10) / 10
}

/**
 * Compute launch velocity from (startX, startY, startZ) to land at (targetX, targetY)
 * at height BALL_RADIUS in `flightTime` seconds, compensating for gravity and spin accelerations.
 */
export function computeShotVelocity(
  start: Vec3,
  targetX: number,
  targetY: number,
  flightTime: number,
  spinTop: number,
  spinSide: number,
  targetZ: number = BALL_RADIUS,
): { vx: number; vy: number; vz: number } {
  const t = clamp(flightTime, 0.24, 1.4)
  const dirSign = targetY >= start.y ? 1 : -1
  const ayDragComp = 1 + AIR_DRAG_PER_SEC * t * 0.5
  const effectiveG = GRAVITY + spinTop * TOPSPIN_ACCEL_FACTOR
  const lateralAccel = spinSide * dirSign * SIDESPIN_ACCEL_FACTOR

  const vx = ((targetX - start.x) - 0.5 * lateralAccel * t * t) / t * ayDragComp
  const vy = (targetY - start.y) / t * ayDragComp
  const vz = (targetZ - start.z + 0.5 * effectiveG * t * t) / t

  return { vx, vy, vz }
}

/**
 * Ensure a rally shot clears the net cleanly by boosting vz & flightTime slightly if needed.
 */
function solveClearShot(
  start: Vec3,
  targetX: number,
  targetY: number,
  flightTime: number,
  spinTop: number,
  spinSide: number,
): { vx: number; vy: number; vz: number } {
  let t = clamp(flightTime, 0.28, 1.2)
  let vel = computeShotVelocity(start, targetX, targetY, t, spinTop, spinSide, BALL_RADIUS)
  const effectiveG = GRAVITY + spinTop * TOPSPIN_ACCEL_FACTOR

  // Check height at net crossing
  const dyTotal = targetY - start.y
  if (Math.abs(dyTotal) > 1e-3) {
    const netFrac = (NET_Y - start.y) / dyTotal
    if (netFrac > 0.05 && netFrac < 0.95) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const tn = t * netFrac
        const zAtNet = start.z + vel.vz * tn - 0.5 * effectiveG * tn * tn
        const minSafeZ = NET_HEIGHT + BALL_RADIUS + 4.5
        if (zAtNet >= minSafeZ) break
        // Slightly slower flight time gives a higher, safer arc to still land at target
        t = clamp(t + 0.06, 0.28, 1.25)
        vel = computeShotVelocity(start, targetX, targetY, t, spinTop, spinSide, BALL_RADIUS)
      }
    }
  }
  return vel
}

function getSpinPreset(mode: SpinType): { spinTop: number; timeScale: number } {
  switch (mode) {
    case 'topspin':
      return { spinTop: 7.5, timeScale: 0.9 }
    case 'backspin':
      return { spinTop: -5.5, timeScale: 1.15 }
    default:
      return { spinTop: 1.5, timeScale: 1.0 }
  }
}

function cloneBall(ball: BallState): BallState {
  return {
    ...ball,
    trail: ball.trail.map((pt) => ({ ...pt })),
  }
}

function cloneState(state: TableTennisState): TableTennisState {
  return {
    ...state,
    ball: cloneBall(state.ball),
    playerPaddle: { ...state.playerPaddle },
    aiPaddle: { ...state.aiPaddle },
    stats: { ...state.stats },
    lastEvents: [],
  }
}

function createReadyBall(server: Side): BallState {
  if (server === 'player') {
    return {
      x: 0,
      y: PLAYER_DEFAULT_Y + 6,
      z: 22,
      vx: 0,
      vy: 0,
      vz: 0,
      spinTop: 0,
      spinSide: 0,
      trail: [],
    }
  }
  return {
    x: 0,
    y: AI_DEFAULT_Y - 6,
    z: 22,
    vx: 0,
    vy: 0,
    vz: 0,
    spinTop: 0,
    spinSide: 0,
    trail: [],
  }
}

function createDefaultPaddles(): { playerPaddle: PaddleState; aiPaddle: PaddleState } {
  return {
    playerPaddle: {
      x: 0,
      y: PLAYER_DEFAULT_Y,
      z: 20,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: PLAYER_DEFAULT_Y,
      swing: 0,
      forehand: 1,
    },
    aiPaddle: {
      x: 0,
      y: AI_DEFAULT_Y,
      z: 20,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: AI_DEFAULT_Y,
      swing: 0,
      forehand: 1,
    },
  }
}

export function createGame(options?: {
  difficulty?: Difficulty
  targetScore?: number
  initialServer?: Side
}): TableTennisState {
  const difficulty: Difficulty =
    options?.difficulty && options.difficulty in DIFFICULTY_CONFIGS ? options.difficulty : 'normal'
  const rawTarget = options?.targetScore ?? DEFAULT_TARGET_SCORE
  const targetScore =
    isFiniteNumber(rawTarget) && rawTarget >= 1 ? Math.floor(rawTarget) : DEFAULT_TARGET_SCORE
  const server: Side = options?.initialServer === 'ai' ? 'ai' : 'player'
  const { playerPaddle, aiPaddle } = createDefaultPaddles()

  return {
    phase: 'ready',
    paused: false,
    difficulty,
    targetScore,
    server,
    playerScore: 0,
    aiScore: 0,
    winner: null,
    lastScorer: null,
    lastReason: null,
    lastHitter: null,
    isServeInFlight: false,
    serveBounceCount: 0,
    opponentBounces: 0,
    ownSideBounces: 0,
    netClipped: false,
    netBlocked: false,
    ball: createReadyBall(server),
    playerPaddle,
    aiPaddle,
    playerSpinMode: 'topspin',
    phaseTimerMs: 0,
    aiThinkTimerMs: 0,
    aiTargetX: 0,
    aiTargetY: AI_DEFAULT_Y,
    aiPlannedMiss: false,
    playerHitCooldownMs: 0,
    aiHitCooldownMs: 0,
    tickCount: 0,
    stats: {
      currentRally: 0,
      longestRally: 0,
      fastestShotKmh: 0,
      playerWinners: 0,
      aiWinners: 0,
      netClips: 0,
      lets: 0,
    },
    lastEvents: [],
  }
}

export function startGame(state: TableTennisState): TableTennisState {
  if (state.phase === 'match_over') return state
  if (state.phase !== 'ready') return state
  const next = cloneState(state)
  next.phase = 'serving'
  next.paused = false
  next.phaseTimerMs = next.server === 'ai' ? AI_SERVE_DELAY_MS : 0
  next.ball = createReadyBall(next.server)
  return next
}

export function restartGame(
  state: TableTennisState,
  overrides?: { difficulty?: Difficulty; targetScore?: number; initialServer?: Side },
): TableTennisState {
  const next = createGame({
    difficulty: overrides?.difficulty ?? state.difficulty,
    targetScore: overrides?.targetScore ?? state.targetScore,
    initialServer: overrides?.initialServer ?? 'player',
  })
  next.playerSpinMode = state.playerSpinMode
  next.phase = 'serving'
  next.phaseTimerMs = next.server === 'ai' ? AI_SERVE_DELAY_MS : 0
  return next
}

export function setDifficulty(state: TableTennisState, difficulty: Difficulty): TableTennisState {
  if (!(difficulty in DIFFICULTY_CONFIGS)) return state
  if (state.difficulty === difficulty) return state
  const next = cloneState(state)
  next.difficulty = difficulty
  return next
}

export function setTargetScore(state: TableTennisState, targetScore: number): TableTennisState {
  if (!isFiniteNumber(targetScore) || !Number.isInteger(targetScore) || targetScore < 2 || targetScore > 99) {
    return state
  }
  if (state.targetScore === targetScore) return state
  const next = restartGame(state, { targetScore })
  next.phase = 'ready'
  next.phaseTimerMs = 0
  return next
}

export function setSpinMode(state: TableTennisState, spinMode: SpinType): TableTennisState {
  if (spinMode !== 'flat' && spinMode !== 'topspin' && spinMode !== 'backspin') return state
  if (state.playerSpinMode === spinMode) return state
  const next = cloneState(state)
  next.playerSpinMode = spinMode
  return next
}

export function togglePause(state: TableTennisState): TableTennisState {
  if (state.phase === 'ready' || state.phase === 'match_over') return state
  const next = cloneState(state)
  next.paused = !state.paused
  return next
}

export function setPlayerPaddleTarget(
  state: TableTennisState,
  x: number,
  y?: number,
): TableTennisState {
  if (!isFiniteNumber(x)) return state
  if (y !== undefined && !isFiniteNumber(y)) return state
  if (state.phase === 'match_over') return state

  const next = cloneState(state)
  next.playerPaddle.targetX = clamp(x, PLAYER_MIN_X, PLAYER_MAX_X)
  if (y !== undefined) {
    next.playerPaddle.targetY = clamp(y, PLAYER_MIN_Y, PLAYER_MAX_Y)
  }
  return next
}

export function nudgePlayerPaddle(
  state: TableTennisState,
  dx: number,
  dy: number = 0,
): TableTennisState {
  if (!isFiniteNumber(dx) || !isFiniteNumber(dy)) return state
  if (state.phase === 'match_over') return state

  const next = cloneState(state)
  next.playerPaddle.targetX = clamp(next.playerPaddle.targetX + dx, PLAYER_MIN_X, PLAYER_MAX_X)
  next.playerPaddle.targetY = clamp(next.playerPaddle.targetY + dy, PLAYER_MIN_Y, PLAYER_MAX_Y)
  return next
}

/**
 * Compute and apply a legal serve from the current server.
 * Can be called directly in tests or from UI click/Space/AI timer.
 */
export function serveBall(
  state: TableTennisState,
  options?: {
    aimX?: number
    power?: number
    spinMode?: SpinType
    rng?: () => number
  },
): TableTennisState {
  if (state.phase === 'match_over' || state.paused) return state
  if (state.phase !== 'serving' && state.phase !== 'ready') return state
  if (options?.aimX !== undefined && !isFiniteNumber(options.aimX)) return state
  if (options?.power !== undefined && (!isFiniteNumber(options.power) || options.power <= 0)) return state

  const next = cloneState(state)
  const server = next.server
  const power = clamp(options?.power ?? 1.0, 0.65, 1.35)
  const spinMode: SpinType =
    options?.spinMode && ['flat', 'topspin', 'backspin'].includes(options.spinMode)
      ? options.spinMode
      : server === 'player'
        ? next.playerSpinMode
        : 'flat'
  const spinPreset = getSpinPreset(spinMode)

  const paddle = server === 'player' ? next.playerPaddle : next.aiPaddle
  const dir = server === 'player' ? 1 : -1
  const startX = clamp(paddle.x, -TABLE_HALF_WIDTH + 10, TABLE_HALF_WIDTH - 10)
  const startY = server === 'player' ? 6 : TABLE_LENGTH - 6

  // Analytically coupled legal serve: bounces once on server's half, clears net cleanly, lands on receiver's half
  const firstBounceY = server === 'player' ? 80 : TABLE_LENGTH - 80
  const secondBounceY = server === 'player' ? 224 : TABLE_LENGTH - 224
  const dist1 = Math.abs(firstBounceY - startY)
  const dist2 = Math.abs(secondBounceY - firstBounceY)

  const spinTop = spinPreset.spinTop * 0.45
  const spinSide = clamp(paddle.vx * 0.03, -6, 6)
  const effectiveG = GRAVITY + spinTop * TOPSPIN_ACCEL_FACTOR

  // t2 is flight time from first bounce (server half) to second bounce (receiver half)
  const t2 = clamp(0.47 / power, 0.39, 0.56)
  const vyMag = (dist2 / t2) * (1 + AIR_DRAG_PER_SEC * t2 * 0.5)
  const t1 = dist1 / (vyMag * (1 - AIR_DRAG_PER_SEC * (dist1 / vyMag) * 0.5))

  // Desired rebound vz so ball stays aloft for t2 and reaches apex comfortably above net
  const vzRebound = Math.max(0.5 * effectiveG * t2, 215)
  const vzImpact = -vzRebound / TABLE_RESTITUTION
  const vz0 = vzImpact + effectiveG * t1
  const startZ = clamp(BALL_RADIUS - vz0 * t1 + 0.5 * effectiveG * t1 * t1, 26, 48)
  // Recompute vz0 exact for clamped startZ
  const vz = (BALL_RADIUS - startZ + 0.5 * effectiveG * t1 * t1) / t1

  const rawAimX = options?.aimX ?? (server === 'player' ? paddle.x * -0.45 : (safeRng(options?.rng) - 0.5) * 96)
  const targetReceiverX = clamp(rawAimX, -TABLE_HALF_WIDTH + 14, TABLE_HALF_WIDTH - 14)
  const totalT = t1 + t2
  const lateralAccel = spinSide * dir * SIDESPIN_ACCEL_FACTOR
  const vx = ((targetReceiverX - startX) - 0.5 * lateralAccel * totalT * totalT) / totalT * (1 + AIR_DRAG_PER_SEC * totalT * 0.5)
  const vy = dir * vyMag

  next.ball = {
    x: startX,
    y: startY,
    z: startZ,
    vx,
    vy,
    vz,
    spinTop,
    spinSide,
    trail: [{ x: startX, y: startY, z: startZ }],
  }
  paddle.swing = 1
  next.phase = 'rally'
  next.isServeInFlight = true
  next.serveBounceCount = 0
  next.opponentBounces = 0
  next.ownSideBounces = 0
  next.netClipped = false
  next.netBlocked = false
  next.lastHitter = server
  next.lastReason = null
  next.lastScorer = null
  next.playerHitCooldownMs = server === 'player' ? 220 : 0
  next.aiHitCooldownMs = server === 'ai' ? 220 : 0
  next.stats.currentRally = 1
  next.aiPlannedMiss = false
  next.aiThinkTimerMs = DIFFICULTY_CONFIGS[next.difficulty].aiReactionDelayMs * 0.6

  const spd = ballSpeedKmh(next.ball)
  if (spd > next.stats.fastestShotKmh) {
    next.stats.fastestShotKmh = spd
  }

  next.lastEvents.push({
    type: 'serve',
    side: server,
    x: startX,
    y: startY,
    z: startZ,
    speed: spd,
  })
  return next
}

/**
 * Award a point (or declare a let serve) and advance game state consistently.
 */
function finalizePoint(
  next: TableTennisState,
  scorer: Side | null,
  reason: PointReason,
  events: TableTennisEvent[],
): void {
  if (reason === 'let_serve' || scorer === null) {
    next.stats.lets += 1
    next.phase = 'point_over'
    next.lastScorer = null
    next.lastReason = 'let_serve'
    next.phaseTimerMs = 1100
    events.push({
      type: 'let_serve',
      x: next.ball.x,
      y: next.ball.y,
      z: next.ball.z,
      reason: 'let_serve',
    })
    return
  }

  if (scorer === 'player') {
    next.playerScore += 1
    if (reason === 'winner' || reason === 'double_bounce') next.stats.playerWinners += 1
  } else {
    next.aiScore += 1
    if (reason === 'winner' || reason === 'double_bounce') next.stats.aiWinners += 1
  }

  if (next.stats.currentRally > next.stats.longestRally) {
    next.stats.longestRally = next.stats.currentRally
  }

  next.lastScorer = scorer
  next.lastReason = reason

  events.push({
    type: 'point',
    scorer,
    reason,
    x: next.ball.x,
    y: next.ball.y,
    z: next.ball.z,
  })

  const winner = checkMatchWinner(next.playerScore, next.aiScore, next.targetScore)
  if (winner) {
    next.phase = 'match_over'
    next.winner = winner
    next.phaseTimerMs = 0
    events.push({
      type: 'match_over',
      scorer: winner,
      x: next.ball.x,
      y: next.ball.y,
      z: next.ball.z,
    })
  } else {
    next.server = computeServerForScore('player', next.playerScore, next.aiScore, next.targetScore)
    next.phase = 'point_over'
    next.phaseTimerMs = POINT_OVER_DELAY_MS
  }
}

function resetForNextServe(next: TableTennisState): void {
  next.phase = 'serving'
  next.isServeInFlight = false
  next.serveBounceCount = 0
  next.opponentBounces = 0
  next.ownSideBounces = 0
  next.netClipped = false
  next.netBlocked = false
  next.lastHitter = null
  next.playerHitCooldownMs = 0
  next.aiHitCooldownMs = 0
  next.aiPlannedMiss = false
  next.stats.currentRally = 0
  next.phaseTimerMs = next.server === 'ai' ? AI_SERVE_DELAY_MS : 0
  next.ball = createReadyBall(next.server)
}

function updatePaddleMotion(
  paddle: PaddleState,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  maxSpeed: number,
  dtSec: number,
  smoothing: number,
): void {
  const prevX = paddle.x
  const prevY = paddle.y
  const desiredX = clamp(paddle.targetX, minX, maxX)
  const desiredY = clamp(paddle.targetY, minY, maxY)

  let nextX = prevX + (desiredX - prevX) * smoothing
  let nextY = prevY + (desiredY - prevY) * smoothing

  const dx = nextX - prevX
  const dy = nextY - prevY
  const dist = Math.hypot(dx, dy)
  const maxStep = maxSpeed * dtSec
  if (dist > maxStep && dist > 1e-6) {
    const ratio = maxStep / dist
    nextX = prevX + dx * ratio
    nextY = prevY + dy * ratio
  }

  paddle.x = clamp(nextX, minX, maxX)
  paddle.y = clamp(nextY, minY, maxY)
  paddle.vx = dtSec > 0 ? (paddle.x - prevX) / dtSec : 0
  paddle.vy = dtSec > 0 ? (paddle.y - prevY) / dtSec : 0
  paddle.swing = Math.max(0, paddle.swing - dtSec * 5.2)
  paddle.forehand = paddle.x >= 0 ? 1 : -1
}

function predictBallAtY(ball: BallState, targetY: number): Vec3 | null {
  if (Math.abs(ball.vy) < 1e-2) return null
  const dy = targetY - ball.y
  const t = dy / ball.vy
  if (t <= 0 || t > 1.8) return null
  const x = ball.x + ball.vx * t + 0.5 * ball.spinSide * (ball.vy >= 0 ? 1 : -1) * SIDESPIN_ACCEL_FACTOR * t * t
  const effectiveG = GRAVITY + ball.spinTop * TOPSPIN_ACCEL_FACTOR
  const z = ball.z + ball.vz * t - 0.5 * effectiveG * t * t
  return {
    x: clamp(x, AI_MIN_X, AI_MAX_X),
    y: targetY,
    z: clamp(z, 6, 75),
  }
}

function tryPlayerStrike(next: TableTennisState, events: TableTennisEvent[]): boolean {
  if (next.phase !== 'rally' || next.netBlocked || next.lastHitter === 'player') return false
  if (next.playerHitCooldownMs > 0) return false
  if (next.ball.vy >= 10) return false // Ball moving away already
  // Must wait for serve or shot to bounce on player's side once (or already in strike zone near baseline)
  if (next.isServeInFlight && next.opponentBounces < 1) return false

  const p = next.playerPaddle
  const b = next.ball
  const dx = Math.abs(b.x - p.x)
  const dy = Math.abs(b.y - p.y)
  const reachX = PADDLE_HIT_HALF_WIDTH + 9
  const reachY = PADDLE_HIT_DEPTH + 10
  if (dx > reachX || dy > reachY || b.z < -2 || b.z > 82) return false

  // Compute return aim using horizontal offset + paddle motion
  const offsetRatio = clamp((b.x - p.x) / reachX, -1, 1)
  const aimFromMotion = clamp(p.vx * 0.19, -58, 58)
  const aimFromContact = offsetRatio * 42
  const rawTargetX = b.x * 0.28 + aimFromMotion + aimFromContact
  const targetX = clamp(rawTargetX, -TABLE_HALF_WIDTH + 10, TABLE_HALF_WIDTH - 10)

  // Forward push shortens flight time and lands deeper
  const forwardPush = clamp(p.vy / 220, -0.3, 0.7)
  const spinPreset = getSpinPreset(next.playerSpinMode)
  const targetY = clamp(212 + forwardPush * 34, 168, TABLE_LENGTH - 18)
  const baseFlightTime = clamp(0.51 - forwardPush * 0.11, 0.36, 0.68) * spinPreset.timeScale

  const spinTop = clamp(spinPreset.spinTop + forwardPush * 4, -MAX_SPIN, MAX_SPIN)
  const spinSide = clamp(p.vx * 0.045, -MAX_SPIN, MAX_SPIN)

  const vel = solveClearShot({ x: b.x, y: b.y, z: Math.max(b.z, 12) }, targetX, targetY, baseFlightTime, spinTop, spinSide)
  b.vx = vel.vx
  b.vy = vel.vy
  b.vz = vel.vz
  b.spinTop = spinTop
  b.spinSide = spinSide

  p.swing = 1
  p.z = clamp(b.z, 10, 56)
  next.lastHitter = 'player'
  next.isServeInFlight = false
  next.serveBounceCount = 0
  next.opponentBounces = 0
  next.ownSideBounces = 0
  next.netClipped = false
  next.playerHitCooldownMs = 230
  next.aiHitCooldownMs = 0
  next.aiPlannedMiss = false
  next.stats.currentRally += 1
  if (next.stats.currentRally > next.stats.longestRally) {
    next.stats.longestRally = next.stats.currentRally
  }

  const spd = ballSpeedKmh(b)
  if (spd > next.stats.fastestShotKmh) {
    next.stats.fastestShotKmh = spd
  }

  next.aiThinkTimerMs = DIFFICULTY_CONFIGS[next.difficulty].aiReactionDelayMs
  events.push({ type: 'hit', side: 'player', x: b.x, y: b.y, z: b.z, speed: spd })
  return true
}

function tryAiStrike(
  next: TableTennisState,
  events: TableTennisEvent[],
  rng?: () => number,
): boolean {
  if (next.phase !== 'rally' || next.netBlocked || next.lastHitter === 'ai') return false
  if (next.aiHitCooldownMs > 0) return false
  if (next.ball.vy <= -10) return false
  if (next.isServeInFlight && next.serveBounceCount < 2) return false
  if (next.aiPlannedMiss) return false

  const cfg = DIFFICULTY_CONFIGS[next.difficulty]
  const p = next.aiPaddle
  const b = next.ball
  const dx = Math.abs(b.x - p.x)
  const dy = Math.abs(b.y - p.y)
  const reachX = PADDLE_HIT_HALF_WIDTH + 6
  const reachY = PADDLE_HIT_DEPTH + 10
  if (dx > reachX || dy > reachY || b.z < -2 || b.z > 82) return false

  // Decide whether this shot makes a controlled error based on difficulty
  const rMiss = safeRng(rng)
  if (rMiss < cfg.aiMissChance) {
    // Either sail slightly long/wide or stay short so player feels rewarded for good shots
    const missLong = safeRng(rng) > 0.45
    const targetX = missLong
      ? (safeRng(rng) > 0.5 ? TABLE_HALF_WIDTH + 22 : -TABLE_HALF_WIDTH - 22)
      : clamp((safeRng(rng) - 0.5) * 110, -TABLE_HALF_WIDTH + 12, TABLE_HALF_WIDTH - 12)
    const targetY = missLong ? -24 : NET_Y - 12
    const vel = solveClearShot({ x: b.x, y: b.y, z: Math.max(b.z, 14) }, targetX, targetY, 0.56, 0, 0)
    b.vx = vel.vx
    b.vy = vel.vy
    b.vz = vel.vz
    b.spinTop = 0
    b.spinSide = 0
  } else {
    const attack = safeRng(rng) < cfg.aiAttackChance
    // Aim away from player paddle for a realistic challenge
    const avoidSide = next.playerPaddle.x >= 0 ? -1 : 1
    const baseTargetX = attack ? avoidSide * (28 + safeRng(rng) * 34) : (safeRng(rng) - 0.5) * 96
    const jitterX = (safeRng(rng) - 0.5) * cfg.aiAimJitterCm * 2
    const targetX = clamp(baseTargetX + jitterX, -TABLE_HALF_WIDTH + 12, TABLE_HALF_WIDTH - 12)
    const targetY = clamp(42 + safeRng(rng) * 52, 22, 108)
    const flightTime = attack ? cfg.aiMinReturnTime : cfg.aiBaseReturnTime
    const spinTop = attack ? 6.5 : safeRng(rng) > 0.65 ? -3.5 : 2.5
    const spinSide = clamp((safeRng(rng) - 0.5) * (attack ? 6 : 2.5), -MAX_SPIN, MAX_SPIN)
    const vel = solveClearShot({ x: b.x, y: b.y, z: Math.max(b.z, 12) }, targetX, targetY, flightTime, spinTop, spinSide)
    b.vx = vel.vx
    b.vy = vel.vy
    b.vz = vel.vz
    b.spinTop = spinTop
    b.spinSide = spinSide
  }

  p.swing = 1
  p.z = clamp(b.z, 10, 56)
  next.lastHitter = 'ai'
  next.isServeInFlight = false
  next.serveBounceCount = 0
  next.opponentBounces = 0
  next.ownSideBounces = 0
  next.netClipped = false
  next.aiHitCooldownMs = 230
  next.playerHitCooldownMs = 0
  next.stats.currentRally += 1
  if (next.stats.currentRally > next.stats.longestRally) {
    next.stats.longestRally = next.stats.currentRally
  }

  const spd = ballSpeedKmh(b)
  if (spd > next.stats.fastestShotKmh) {
    next.stats.fastestShotKmh = spd
  }

  events.push({ type: 'hit', side: 'ai', x: b.x, y: b.y, z: b.z, speed: spd })
  return true
}

function advanceSingleTick(
  next: TableTennisState,
  events: TableTennisEvent[],
  rng?: () => number,
): void {
  const dtSec = FIXED_STEP_MS / 1000
  next.tickCount += 1

  if (next.playerHitCooldownMs > 0) {
    next.playerHitCooldownMs = Math.max(0, next.playerHitCooldownMs - FIXED_STEP_MS)
  }
  if (next.aiHitCooldownMs > 0) {
    next.aiHitCooldownMs = Math.max(0, next.aiHitCooldownMs - FIXED_STEP_MS)
  }

  // Smooth player paddle movement
  updatePaddleMotion(
    next.playerPaddle,
    PLAYER_MIN_X,
    PLAYER_MAX_X,
    PLAYER_MIN_Y,
    PLAYER_MAX_Y,
    820,
    dtSec,
    0.42,
  )
  // Auto-adjust player paddle Z smoothly toward incoming ball height for intuitive 2D-to-3D feel
  if (next.phase === 'rally' && next.ball.vy < 0 && next.ball.y < NET_Y + 25) {
    next.playerPaddle.z += (clamp(next.ball.z, 8, 56) - next.playerPaddle.z) * 0.16
  } else {
    next.playerPaddle.z += (20 - next.playerPaddle.z) * 0.08
  }

  const cfg = DIFFICULTY_CONFIGS[next.difficulty]

  if (next.phase === 'ready') {
    next.aiTargetX = 0
    next.aiTargetY = AI_DEFAULT_Y
    updatePaddleMotion(next.aiPaddle, AI_MIN_X, AI_MAX_X, AI_MIN_Y, AI_MAX_Y, cfg.aiMaxSpeed, dtSec, 0.14)
    return
  }

  if (next.phase === 'point_over') {
    next.phaseTimerMs -= FIXED_STEP_MS
    // Keep AI sliding gently back to center
    next.aiPaddle.targetX = 0
    next.aiPaddle.targetY = AI_DEFAULT_Y
    updatePaddleMotion(next.aiPaddle, AI_MIN_X, AI_MAX_X, AI_MIN_Y, AI_MAX_Y, cfg.aiMaxSpeed * 0.65, dtSec, 0.12)
    if (next.phaseTimerMs <= 0) {
      resetForNextServe(next)
    }
    return
  }

  if (next.phase === 'serving') {
    if (next.server === 'player') {
      next.ball.x = next.playerPaddle.x
      next.ball.y = next.playerPaddle.y + 6
      next.ball.z = 22 + Math.sin(next.tickCount * 0.06) * 2.5
      next.aiPaddle.targetX = 0
      next.aiPaddle.targetY = AI_DEFAULT_Y
      updatePaddleMotion(next.aiPaddle, AI_MIN_X, AI_MAX_X, AI_MIN_Y, AI_MAX_Y, cfg.aiMaxSpeed * 0.6, dtSec, 0.1)
    } else {
      next.phaseTimerMs -= FIXED_STEP_MS
      next.aiPaddle.targetX = Math.sin(next.tickCount * 0.02) * 18
      next.aiPaddle.targetY = AI_DEFAULT_Y
      updatePaddleMotion(next.aiPaddle, AI_MIN_X, AI_MAX_X, AI_MIN_Y, AI_MAX_Y, cfg.aiMaxSpeed * 0.5, dtSec, 0.14)
      next.ball.x = next.aiPaddle.x
      next.ball.y = next.aiPaddle.y - 6
      next.ball.z = 22 + Math.sin(next.tickCount * 0.06) * 2.5
      if (next.phaseTimerMs <= 0) {
        const served = serveBall(next, { rng })
        next.ball = served.ball
        next.phase = served.phase
        next.isServeInFlight = served.isServeInFlight
        next.serveBounceCount = served.serveBounceCount
        next.opponentBounces = served.opponentBounces
        next.ownSideBounces = served.ownSideBounces
        next.netClipped = served.netClipped
        next.netBlocked = served.netBlocked
        next.lastHitter = served.lastHitter
        next.aiHitCooldownMs = served.aiHitCooldownMs
        next.playerHitCooldownMs = served.playerHitCooldownMs
        next.stats = served.stats
        next.aiPaddle.swing = served.aiPaddle.swing
        events.push(...served.lastEvents)
      }
    }
    return
  }

  if (next.phase !== 'rally') return

  // --- Update AI paddle target ---
  if (next.ball.vy > 0 && next.lastHitter === 'player') {
    next.aiThinkTimerMs -= FIXED_STEP_MS
    if (next.aiThinkTimerMs <= 0) {
      next.aiThinkTimerMs = 48
      const predicted = predictBallAtY(next.ball, AI_DEFAULT_Y - 2)
      if (predicted) {
        next.aiTargetX = clamp(predicted.x, AI_MIN_X, AI_MAX_X)
        next.aiTargetY = clamp(AI_DEFAULT_Y - 2, AI_MIN_Y, AI_MAX_Y)
      } else {
        next.aiTargetX = clamp(next.ball.x, AI_MIN_X, AI_MAX_X)
        next.aiTargetY = AI_DEFAULT_Y
      }
    }
  } else {
    next.aiTargetX = next.aiTargetX * 0.96
    next.aiTargetY = AI_DEFAULT_Y
  }
  next.aiPaddle.targetX = clamp(next.aiTargetX, AI_MIN_X, AI_MAX_X)
  next.aiPaddle.targetY = clamp(next.aiTargetY, AI_MIN_Y, AI_MAX_Y)
  updatePaddleMotion(
    next.aiPaddle,
    AI_MIN_X,
    AI_MAX_X,
    AI_MIN_Y,
    AI_MAX_Y,
    cfg.aiMaxSpeed,
    dtSec,
    0.26,
  )
  next.aiPaddle.z += (clamp(next.ball.z, 10, 56) - next.aiPaddle.z) * 0.14

  // --- Check paddle hits before integrating (responsive intercept) ---
  tryPlayerStrike(next, events)
  tryAiStrike(next, events, rng)

  // --- Integrate ball physics ---
  const b = next.ball
  const prevX = b.x
  const prevY = b.y
  const prevZ = b.z

  const dirSign = b.vy >= 0 ? 1 : -1
  const ax = b.spinSide * dirSign * SIDESPIN_ACCEL_FACTOR - b.vx * AIR_DRAG_PER_SEC
  const ay = -b.vy * AIR_DRAG_PER_SEC
  const az = -GRAVITY - b.spinTop * TOPSPIN_ACCEL_FACTOR

  b.vx += ax * dtSec
  b.vy += ay * dtSec
  b.vz += az * dtSec

  b.x += b.vx * dtSec
  b.y += b.vy * dtSec
  b.z += b.vz * dtSec

  const spinDecay = Math.max(0, 1 - SPIN_DECAY_PER_SEC * dtSec)
  b.spinTop *= spinDecay
  b.spinSide *= spinDecay

  // Record trail
  if (next.tickCount % 2 === 0) {
    b.trail.push({ x: b.x, y: b.y, z: b.z })
    if (b.trail.length > TRAIL_MAX_POINTS) {
      b.trail.shift()
    }
  }

  // --- Net crossing check ---
  const crossedNet =
    (prevY < NET_Y && b.y >= NET_Y) || (prevY > NET_Y && b.y <= NET_Y)
  if (crossedNet && Math.abs(b.x) <= NET_HALF_WIDTH) {
    const tNet = (NET_Y - prevY) / (b.y - prevY || 1e-6)
    const zAtNet = prevZ + (b.z - prevZ) * tNet
    const xAtNet = prevX + (b.x - prevX) * tNet

    if (zAtNet < NET_HEIGHT + BALL_RADIUS) {
      if (zAtNet >= NET_HEIGHT - 2.2) {
        // Grazing the top net tape! ("net clip")
        next.netClipped = true
        next.stats.netClips += 1
        b.y = prevY < NET_Y ? NET_Y + 0.6 : NET_Y - 0.6
        b.z = NET_HEIGHT + BALL_RADIUS + 0.5
        b.vy *= 0.62
        b.vx *= 0.85
        b.vz = Math.max(b.vz * 0.35, 115)
        events.push({
          type: 'net_clip',
          x: xAtNet,
          y: NET_Y,
          z: zAtNet,
          netClipped: true,
        })
      } else {
        // Hits mesh below top tape -> blocked!
        next.netBlocked = true
        b.y = prevY < NET_Y ? NET_Y - BALL_RADIUS - 0.5 : NET_Y + BALL_RADIUS + 0.5
        b.vy = -b.vy * 0.22
        b.vx *= 0.45
        b.vz *= 0.3
        events.push({
          type: 'net_block',
          x: xAtNet,
          y: NET_Y,
          z: zAtNet,
        })
        if (next.lastHitter) {
          finalizePoint(next, otherSide(next.lastHitter), 'net_fault', events)
          return
        }
      }
    }
  }

  // --- Tabletop bounce check ---
  if (prevZ > BALL_RADIUS && b.z <= BALL_RADIUS && b.vz < 0) {
    const onTable = isOnTable(b.x, b.y)
    if (onTable) {
      const bounceSide = getTableSideAtY(b.y)
      b.z = BALL_RADIUS
      b.vz = -b.vz * TABLE_RESTITUTION
      // Mild spin interaction on bounce
      b.vy += b.spinTop * (b.vy >= 0 ? 1 : -1) * 2.4
      b.vx += b.spinSide * 1.4

      events.push({
        type: 'bounce',
        side: bounceSide,
        x: b.x,
        y: b.y,
        z: BALL_RADIUS,
      })

      if (next.lastHitter) {
        const hitter = next.lastHitter
        const receiver = otherSide(hitter)

        if (next.isServeInFlight) {
          if (next.serveBounceCount === 0) {
            if (bounceSide !== hitter) {
              finalizePoint(next, receiver, 'serve_fault', events)
              return
            }
            next.serveBounceCount = 1
          } else if (next.serveBounceCount === 1) {
            if (bounceSide === hitter) {
              // Double bounce on server's own side
              finalizePoint(next, receiver, 'serve_fault', events)
              return
            }
            if (next.netClipped) {
              // Official table tennis let rule: serve touches net and still lands in receiver's court -> replay!
              finalizePoint(next, null, 'let_serve', events)
              return
            }
            next.serveBounceCount = 2
            next.opponentBounces = 1
          } else {
            // Receiver let the serve bounce twice
            finalizePoint(next, hitter, 'double_bounce', events)
            return
          }
        } else {
          // Normal rally bounce rules
          if (bounceSide === hitter) {
            if (next.opponentBounces === 0) {
              // Hit directly onto own half before crossing net
              finalizePoint(next, receiver, 'own_side', events)
              return
            }
            // Somehow bounced back onto own side after crossing (rare net spinback)
            next.ownSideBounces += 1
          } else {
            next.opponentBounces += 1
            if (next.opponentBounces >= 2) {
              finalizePoint(next, hitter, 'double_bounce', events)
              return
            }
          }
        }
      }
    }
  }

  // --- Post-integrate paddle hit check (catches fast balls) ---
  tryPlayerStrike(next, events)
  tryAiStrike(next, events, rng)

  // --- Out of bounds / floor termination ---
  if (
    b.z <= OUT_FLOOR_Z ||
    b.y < OUT_MIN_Y ||
    b.y > OUT_MAX_Y ||
    Math.abs(b.x) > OUT_MAX_ABS_X
  ) {
    const hitter = next.lastHitter ?? 'player'
    const receiver = otherSide(hitter)
    if (next.isServeInFlight) {
      if (next.serveBounceCount >= 2) {
        finalizePoint(next, hitter, 'winner', events)
      } else {
        finalizePoint(next, receiver, 'serve_fault', events)
      }
    } else if (next.opponentBounces >= 1) {
      // Valid bounce on opponent's court before leaving table -> clean winner!
      finalizePoint(next, hitter, 'winner', events)
    } else if (next.netClipped && next.opponentBounces === 0) {
      finalizePoint(next, receiver, 'net_fault', events)
    } else {
      finalizePoint(next, receiver, 'out', events)
    }
  }
}

/**
 * Advance simulation by `steps` fixed ticks (`FIXED_STEP_MS` each).
 * Rejects non-integer, negative, zero, or non-finite step counts safely without mutating input state.
 */
export function stepGame(
  state: TableTennisState,
  steps: number = 1,
  rng?: () => number,
): TableTennisState {
  if (!Number.isInteger(steps) || steps <= 0 || !Number.isFinite(steps)) {
    return state
  }
  if (state.paused || state.phase === 'match_over') {
    return state
  }

  const safeSteps = Math.min(steps, MAX_STEPS_PER_CALL)
  const next = cloneState(state)
  const events: TableTennisEvent[] = []

  for (let i = 0; i < safeSteps; i++) {
    advanceSingleTick(next, events, rng)
    if (next.phase === 'match_over') break
  }

  next.lastEvents = events
  return next
}

/**
 * Project a 3D table-space point into 2D canvas coordinates with realistic perspective.
 * Camera sits behind the player's baseline looking across the net toward the AI end.
 */
export interface Projection {
  x: number
  y: number
  scale: number
}

const CAM_Y = -215
const CAM_Z = 148
const LOOK_Y = 128
const LOOK_Z = 4
const PITCH_DY = LOOK_Y - CAM_Y
const PITCH_DZ = LOOK_Z - CAM_Z
const PITCH_LEN = Math.hypot(PITCH_DY, PITCH_DZ)
const FWD_Y = PITCH_DY / PITCH_LEN
const FWD_Z = PITCH_DZ / PITCH_LEN
// Screen "up" vector orthogonal to forward (pointing toward +Z)
const UP_Y = -FWD_Z
const UP_Z = FWD_Y

export function projectPoint(
  point: Vec3,
  width: number,
  height: number,
): Projection {
  const rx = point.x
  const ry = point.y - CAM_Y
  const rz = point.z - CAM_Z

  // Transform into camera space
  const depth = Math.max(50, ry * FWD_Y + rz * FWD_Z)
  const up = ry * UP_Y + rz * UP_Z
  const focal = Math.min(width * 0.96, height * 1.56)
  const scale = focal / depth

  const screenX = width * 0.5 + rx * scale
  const screenY = height * 0.52 - up * scale
  return { x: screenX, y: screenY, scale }
}

/**
 * Inverse-map a canvas pointer coordinate back onto the player's paddle plane (z ≈ 20)
 * so dragging or hovering feels directly locked to the paddle.
 */
export function unprojectToPlayerPlane(
  canvasX: number,
  canvasY: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const focal = Math.min(width * 0.96, height * 1.56)
  const nearProj = projectPoint({ x: 0, y: PLAYER_MIN_Y, z: 18 }, width, height)
  const farProj = projectPoint({ x: 0, y: PLAYER_MAX_Y, z: 18 }, width, height)
  const denom = Math.max(1, nearProj.y - farProj.y)
  const yRatio = clamp((nearProj.y - canvasY) / denom, 0, 1)
  const worldY = PLAYER_MIN_Y + yRatio * (PLAYER_MAX_Y - PLAYER_MIN_Y)

  const ry = worldY - CAM_Y
  const rz = 18 - CAM_Z
  const depth = Math.max(50, ry * FWD_Y + rz * FWD_Z)
  const scale = focal / depth
  const worldX = (canvasX - width * 0.5) / scale

  return {
    x: clamp(worldX, PLAYER_MIN_X, PLAYER_MAX_X),
    y: clamp(worldY, PLAYER_MIN_Y, PLAYER_MAX_Y),
  }
}
