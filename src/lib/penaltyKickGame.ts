// Pure, deterministic, JSON-serializable Penalty Kick Game physics & state machine.
// Zero dependencies, zero DOM/network/storage usage.

export const FIXED_STEP_MS = 1000 / 60
export const FIXED_STEP_S = FIXED_STEP_MS / 1000

// Goal plane geometry (origin (0, 0) = center of goal line on the ground).
// Scaled to realistic 7.32 m x 2.44 m (exact 3:1 aspect ratio).
export const GOAL_HALF_WIDTH = 105
export const GOAL_WIDTH = GOAL_HALF_WIDTH * 2 // 210
export const GOAL_HEIGHT = 70
export const POST_RADIUS = 3.2
export const BALL_RADIUS = 6.2
export const GOAL_DEPTH_M = 11 // 11m penalty spot distance

// Aim bounds allow aiming wide or over the crossbar for authentic miss shots.
export const AIM_MIN_X = -140
export const AIM_MAX_X = 140
export const AIM_MIN_Y = 2
export const AIM_MAX_Y = 98

export const MIN_POWER = 0.25
export const MAX_POWER = 1.0
export const DEFAULT_POWER = 0.72
export const OVERPOWER_THRESHOLD = 0.88

// Keeper starting position & geometry.
export const KEEPER_START_X = 0
export const KEEPER_START_Y = 22
export const KEEPER_BODY_RADIUS = 11
export const KEEPER_GLOVE_RADIUS = 9.5

// Match format.
export const STANDARD_ROUNDS = 5
export const RESULT_DISPLAY_MS = 1550
export const CPU_RUNUP_MS = 1150
export const MAX_TRAIL_POINTS = 22

export type Difficulty = 'easy' | 'normal' | 'hard'
export type GameMode = 'shootout' | 'striker'
export type TeamSide = 'player' | 'cpu'
export type TurnKind = 'player_kick' | 'cpu_kick'
export type GamePhase = 'aiming' | 'saving' | 'flying' | 'result' | 'finished'
export type ShotOutcome = 'goal' | 'saved' | 'post' | 'miss'
export type PostHitPart = 'left' | 'right' | 'crossbar' | null
export type KeeperZone = 'left' | 'center' | 'right'

export type RngFn = () => number

export interface DifficultyConfig {
  id: Difficulty
  /** Probability keeper correctly reads shot direction. */
  aiReadChance: number
  /** Reaction delay before keeper starts diving (seconds). */
  aiReactionDelayS: number
  /** Keeper lateral dive speed (goal-plane units / second). */
  aiDiveSpeed: number
  /** Maximum horizontal reach of keeper center (units). */
  aiMaxReachX: number
  /** Maximum vertical reach of keeper hands (units). */
  aiMaxReachY: number
  /** Effective save reach multiplier. */
  aiSaveRadiusBonus: number
  /** CPU shot accuracy spread (smaller = tighter corners). */
  cpuShotScatter: number
  /** Probability CPU shoots on frame (rest are post/wide misses). */
  cpuOnTargetChance: number
  /** Player save dive speed (units / second). */
  playerDiveSpeed: number
  /** Player keeper max horizontal reach. */
  playerMaxReachX: number
  /** Player keeper max vertical reach. */
  playerMaxReachY: number
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    aiReadChance: 0.28,
    aiReactionDelayS: 0.18,
    aiDiveSpeed: 215,
    aiMaxReachX: 66,
    aiMaxReachY: 50,
    aiSaveRadiusBonus: 0,
    cpuShotScatter: 16,
    cpuOnTargetChance: 0.72,
    playerDiveSpeed: 290,
    playerMaxReachX: 88,
    playerMaxReachY: 64,
  },
  normal: {
    id: 'normal',
    aiReadChance: 0.48,
    aiReactionDelayS: 0.11,
    aiDiveSpeed: 265,
    aiMaxReachX: 80,
    aiMaxReachY: 58,
    aiSaveRadiusBonus: 2.0,
    cpuShotScatter: 10,
    cpuOnTargetChance: 0.84,
    playerDiveSpeed: 270,
    playerMaxReachX: 84,
    playerMaxReachY: 62,
  },
  hard: {
    id: 'hard',
    aiReadChance: 0.68,
    aiReactionDelayS: 0.055,
    aiDiveSpeed: 315,
    aiMaxReachX: 90,
    aiMaxReachY: 65,
    aiSaveRadiusBonus: 4.0,
    cpuShotScatter: 5.5,
    cpuOnTargetChance: 0.92,
    playerDiveSpeed: 255,
    playerMaxReachX: 80,
    playerMaxReachY: 60,
  },
}

export interface Point2D {
  x: number
  y: number
}

export interface TrailPoint {
  x: number
  y: number
  z: number
}

export interface KeeperState {
  x: number
  y: number
  /** Target center for diving. */
  targetX: number
  targetY: number
  /** Normalized hand reach tip position (computed from dive vector). */
  handX: number
  handY: number
  /** 0 = standing, 1 = fully extended dive. */
  diveProgress: number
  /** Dive lean angle in radians (negative = left, positive = right). */
  leanAngle: number
  zone: KeeperZone
  reactionDelayS: number
  diveSpeed: number
  maxReachX: number
  maxReachY: number
  saveRadiusBonus: number
  startedDiving: boolean
}

export interface ActiveBall {
  shooter: TeamSide
  aimX: number
  aimY: number
  power: number
  /** Actual goal-plane arrival coordinate (after scatter). */
  targetX: number
  targetY: number
  /** Current position in goal-plane projection & depth z (0..GOAL_DEPTH_M). */
  x: number
  y: number
  z: number
  /** Rebound velocity (goal-plane units/s & m/s) after hitting post/keeper/net. */
  vx: number
  vy: number
  vz: number
  /** Spin factor in rad/s for rendering. */
  spin: number
  rotation: number
  elapsedS: number
  flightDurationS: number
  /** Whether ball has crossed goal plane / triggered outcome resolution. */
  resolved: boolean
  outcome: ShotOutcome | null
  postHitPart: PostHitPart
  /** Time spent after resolving (for rebound animation). */
  postResolveS: number
  /** Extra visual arc height peak (in goal-plane units). */
  arcPeakY: number
  trail: TrailPoint[]
}

export interface ShotRecord {
  round: number
  shooter: TeamSide
  aimX: number
  aimY: number
  finalX: number
  finalY: number
  power: number
  keeperZone: KeeperZone
  keeperX: number
  keeperY: number
  outcome: ShotOutcome
  postHitPart: PostHitPart
  isSuddenDeath: boolean
}

export interface MatchStats {
  playerGoals: number
  playerSaved: number
  playerPost: number
  playerMissed: number
  cpuGoals: number
  cpuSaved: number
  cpuPost: number
  cpuMissed: number
}

export interface PenaltyKickState {
  phase: GamePhase
  mode: GameMode
  difficulty: Difficulty
  turn: TurnKind
  /** Current 1-indexed round number. */
  round: number
  isSuddenDeath: boolean
  /** Current player aim target in goal-plane coordinates. */
  aimX: number
  aimY: number
  /** Current shot power in [MIN_POWER, MAX_POWER]. */
  power: number
  /** Pre-scheduled CPU shot parameters during 'saving' countdown (if cpu_kick). */
  pendingCpuShot: {
    aimX: number
    aimY: number
    targetX: number
    targetY: number
    power: number
  } | null
  /** Countdown timer in ms during 'saving' run-up phase. */
  runupRemainingMs: number
  /** Active ball when flying or rebounding during result. */
  ball: ActiveBall | null
  /** Goalkeeper state. */
  keeper: KeeperState
  /** Completed kick records. */
  playerHistory: ShotRecord[]
  cpuHistory: ShotRecord[]
  playerScore: number
  cpuScore: number
  /** Outcome of the most recent shot. */
  lastShot: ShotRecord | null
  /** Timer in ms remaining during 'result' banner phase. */
  resultRemainingMs: number
  /** Winner once phase === 'finished'. */
  winner: TeamSide | null
  /** Total fixed ticks simulated. */
  tickCount: number
  /** Visual net ripple intensity (0..1) and location. */
  netRipple: number
  netRippleX: number
  netRippleY: number
  /** Visual camera/post shake intensity (0..1). */
  shake: number
}

export interface CreateGameOptions {
  difficulty?: Difficulty
  mode?: GameMode
}

export interface TakeShotParams {
  aimX?: number
  aimY?: number
  power?: number
}

// --- Pure math helpers ---

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export function isValidDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'normal' || value === 'hard'
}

export function isValidMode(value: unknown): value is GameMode {
  return value === 'shootout' || value === 'striker'
}

function sanitizeRng(rng?: RngFn): RngFn {
  if (typeof rng !== 'function') return Math.random
  return () => {
    const val = rng()
    if (!Number.isFinite(val)) return 0.5
    return clamp(val, 0, 0.999999)
  }
}

export function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax
  const aby = by - ay
  const lenSq = abx * abx + aby * aby
  if (lenSq <= 1e-9) return Math.hypot(px - ax, py - ay)
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1)
  const cx = ax + abx * t
  const cy = ay + aby * t
  return Math.hypot(px - cx, py - cy)
}

export function createIdleKeeper(difficulty: Difficulty): KeeperState {
  const cfg = DIFFICULTY_CONFIGS[difficulty]
  return {
    x: KEEPER_START_X,
    y: KEEPER_START_Y,
    targetX: KEEPER_START_X,
    targetY: KEEPER_START_Y,
    handX: KEEPER_START_X,
    handY: KEEPER_START_Y + 18,
    diveProgress: 0,
    leanAngle: 0,
    zone: 'center',
    reactionDelayS: cfg.aiReactionDelayS,
    diveSpeed: cfg.aiDiveSpeed,
    maxReachX: cfg.aiMaxReachX,
    maxReachY: cfg.aiMaxReachY,
    saveRadiusBonus: cfg.aiSaveRadiusBonus,
    startedDiving: false,
  }
}

export function zoneFromX(x: number): KeeperZone {
  if (x < -22) return 'left'
  if (x > 22) return 'right'
  return 'center'
}

/** Flight duration in seconds from penalty spot (11m) to goal plane. */
export function computeFlightDurationS(power: number): number {
  const p = clamp(power, MIN_POWER, MAX_POWER)
  // Speed maps linearly from 15.5 m/s (soft) to 33 m/s (rocket).
  const speedMps = 15.5 + (p - MIN_POWER) / (MAX_POWER - MIN_POWER) * 17.5
  return GOAL_DEPTH_M / speedMps
}

/** Compute ball visual arc lift peak (higher for softer shots). */
export function computeArcPeakY(power: number): number {
  const p = clamp(power, MIN_POWER, MAX_POWER)
  return 18 - (p - MIN_POWER) / (MAX_POWER - MIN_POWER) * 11
}

/**
 * Determine if a ball center at the goal plane hits the left post, right post, or crossbar.
 * Uses exact distance to the three metal frame centerlines.
 */
export function detectPostHit(x: number, y: number): PostHitPart {
  const threshold = POST_RADIUS + BALL_RADIUS * 0.5
  const dLeft = distToSegment(x, y, -GOAL_HALF_WIDTH, 0, -GOAL_HALF_WIDTH, GOAL_HEIGHT)
  const dRight = distToSegment(x, y, GOAL_HALF_WIDTH, 0, GOAL_HALF_WIDTH, GOAL_HEIGHT)
  const dCross = distToSegment(x, y, -GOAL_HALF_WIDTH, GOAL_HEIGHT, GOAL_HALF_WIDTH, GOAL_HEIGHT)

  let bestPart: PostHitPart = null
  let bestDist = threshold

  if (dLeft <= bestDist) {
    bestDist = dLeft
    bestPart = 'left'
  }
  if (dRight <= bestDist) {
    bestDist = dRight
    bestPart = 'right'
  }
  if (dCross <= bestDist) {
    bestDist = dCross
    bestPart = 'crossbar'
  }
  return bestPart
}

/**
 * Check whether the diving goalkeeper intercepts the ball at the goal plane.
 * Uses two capsules/segments representing the torso and outstretched arms/gloves.
 */
export function isSavedByKeeper(ballX: number, ballY: number, keeper: KeeperState): boolean {
  const gloveRadius = KEEPER_GLOVE_RADIUS + keeper.saveRadiusBonus + BALL_RADIUS * 0.72
  const bodyRadius = KEEPER_BODY_RADIUS + keeper.saveRadiusBonus * 0.6 + BALL_RADIUS * 0.7

  // Outstretched glove distance (wider reach horizontally when diving).
  const dir = keeper.targetX < -10 ? -1 : keeper.targetX > 10 ? 1 : 0
  const hipX = keeper.x - dir * 10 * keeper.diveProgress
  const hipY = Math.max(8, keeper.y - 14 * (1 - keeper.diveProgress * 0.55))

  const distToBody = distToSegment(ballX, ballY, hipX, hipY, keeper.x, keeper.y)
  const distToGlove = distToSegment(ballX, ballY, keeper.x, keeper.y, keeper.handX, keeper.handY)

  return distToBody <= bodyRadius || distToGlove <= gloveRadius
}

/**
 * Resolve final shot outcome at the goal plane (z >= GOAL_DEPTH_M).
 */
export function resolveShotOutcome(
  ballX: number,
  ballY: number,
  keeper: KeeperState,
): { outcome: ShotOutcome; postHitPart: PostHitPart } {
  // Ground bounce / below line safety.
  const y = Math.max(0, ballY)

  // First check metal frame (left post, right post, crossbar).
  const postHitPart = detectPostHit(ballX, y)
  if (postHitPart !== null) {
    return { outcome: 'post', postHitPart }
  }

  // Check if clearly outside the frame.
  if (Math.abs(ballX) > GOAL_HALF_WIDTH || y > GOAL_HEIGHT) {
    return { outcome: 'miss', postHitPart: null }
  }

  // Inside the frame: check if keeper saves it.
  if (isSavedByKeeper(ballX, y, keeper)) {
    return { outcome: 'saved', postHitPart: null }
  }

  return { outcome: 'goal', postHitPart: null }
}

/**
 * Compute AI goalkeeper dive plan for a shot.
 */
export function planKeeperDive(
  difficulty: Difficulty,
  aimX: number,
  aimY: number,
  rng?: RngFn,
): KeeperState {
  const cfg = DIFFICULTY_CONFIGS[difficulty]
  const rand = sanitizeRng(rng)
  const base = createIdleKeeper(difficulty)

  const readsCorrectly = rand() < cfg.aiReadChance
  let targetX = 0
  let targetY = 30
  let zone: KeeperZone = 'center'

  if (readsCorrectly) {
    zone = zoneFromX(aimX)
    // Dive close to the shot coordinate, clamped to keeper reach.
    const jitterX = (rand() - 0.5) * 18
    const jitterY = (rand() - 0.5) * 14
    targetX = clamp(aimX + jitterX, -cfg.aiMaxReachX, cfg.aiMaxReachX)
    targetY = clamp(aimY + jitterY, 16, cfg.aiMaxReachY)
  } else {
    // Pick a zone independently.
    const roll = rand()
    if (roll < 0.38) {
      zone = 'left'
      targetX = -(42 + rand() * (cfg.aiMaxReachX - 42))
    } else if (roll < 0.76) {
      zone = 'right'
      targetX = 42 + rand() * (cfg.aiMaxReachX - 42)
    } else {
      zone = 'center'
      targetX = (rand() - 0.5) * 24
    }
    targetY = 18 + rand() * (cfg.aiMaxReachY - 22)
  }

  return {
    ...base,
    targetX,
    targetY,
    zone,
    handX: KEEPER_START_X,
    handY: KEEPER_START_Y + 18,
    startedDiving: false,
  }
}

/**
 * Generate a realistic CPU shot target based on difficulty and RNG.
 */
export function planCpuShot(
  difficulty: Difficulty,
  rng?: RngFn,
): { aimX: number; aimY: number; targetX: number; targetY: number; power: number } {
  const cfg = DIFFICULTY_CONFIGS[difficulty]
  const rand = sanitizeRng(rng)

  const onTarget = rand() < cfg.cpuOnTargetChance
  let aimX: number
  let aimY: number

  if (onTarget) {
    const cornerRoll = rand()
    if (cornerRoll < 0.42) {
      // Left side
      aimX = -(38 + rand() * (GOAL_HALF_WIDTH - 48))
    } else if (cornerRoll < 0.84) {
      // Right side
      aimX = 38 + rand() * (GOAL_HALF_WIDTH - 48)
    } else {
      // Down the middle
      aimX = (rand() - 0.5) * 32
    }
    aimY = 10 + rand() * (GOAL_HEIGHT - 19)
  } else {
    // Slightly wide or over the bar / near the post.
    const missType = rand()
    if (missType < 0.42) {
      aimX = -(GOAL_HALF_WIDTH + 4 + rand() * 20)
      aimY = 10 + rand() * (GOAL_HEIGHT - 10)
    } else if (missType < 0.84) {
      aimX = GOAL_HALF_WIDTH + 4 + rand() * 20
      aimY = 10 + rand() * (GOAL_HEIGHT - 10)
    } else {
      aimX = (rand() - 0.5) * (GOAL_HALF_WIDTH * 1.4)
      aimY = GOAL_HEIGHT + 4 + rand() * 18
    }
  }

  const power = clamp(0.62 + rand() * 0.34, MIN_POWER, MAX_POWER)
  const scatterX = (rand() - 0.5) * 2 * cfg.cpuShotScatter
  const scatterY = (rand() - 0.5) * 2 * (cfg.cpuShotScatter * 0.65)
  const targetX = clamp(aimX + scatterX, AIM_MIN_X, AIM_MAX_X)
  const targetY = clamp(aimY + scatterY, AIM_MIN_Y, AIM_MAX_Y)

  return { aimX, aimY, targetX, targetY, power }
}

/**
 * Evaluate official IFAB shootout winner (5 rounds with early clinch, then sudden death).
 * Returns null if match continues.
 */
export function evaluateWinner(playerHistory: ShotRecord[], cpuHistory: ShotRecord[]): TeamSide | null {
  const playerKicks = playerHistory.length
  const cpuKicks = cpuHistory.length
  const playerScore = playerHistory.reduce((acc, r) => acc + (r.outcome === 'goal' ? 1 : 0), 0)
  const cpuScore = cpuHistory.reduce((acc, r) => acc + (r.outcome === 'goal' ? 1 : 0), 0)

  // Regulation 5 rounds: check early mathematical clinch.
  if (playerKicks <= STANDARD_ROUNDS && cpuKicks <= STANDARD_ROUNDS) {
    const playerRem = STANDARD_ROUNDS - playerKicks
    const cpuRem = STANDARD_ROUNDS - cpuKicks

    if (playerScore > cpuScore + cpuRem) return 'player'
    if (cpuScore > playerScore + playerRem) return 'cpu'

    // If both finished 5 rounds and tied, move to sudden death.
    if (playerKicks === STANDARD_ROUNDS && cpuKicks === STANDARD_ROUNDS) {
      if (playerScore > cpuScore) return 'player'
      if (cpuScore > playerScore) return 'cpu'
      return null
    }
    return null
  }

  // Sudden death (round > 5): resolve only when both sides have taken equal kicks.
  if (playerKicks === cpuKicks) {
    if (playerScore > cpuScore) return 'player'
    if (cpuScore > playerScore) return 'cpu'
  }
  return null
}

/**
 * Compute aggregate match statistics from histories.
 */
export function getMatchStats(state: PenaltyKickState): MatchStats {
  const stats: MatchStats = {
    playerGoals: 0,
    playerSaved: 0,
    playerPost: 0,
    playerMissed: 0,
    cpuGoals: 0,
    cpuSaved: 0,
    cpuPost: 0,
    cpuMissed: 0,
  }
  for (const r of state.playerHistory) {
    if (r.outcome === 'goal') stats.playerGoals += 1
    else if (r.outcome === 'saved') stats.playerSaved += 1
    else if (r.outcome === 'post') stats.playerPost += 1
    else stats.playerMissed += 1
  }
  for (const r of state.cpuHistory) {
    if (r.outcome === 'goal') stats.cpuGoals += 1
    else if (r.outcome === 'saved') stats.cpuSaved += 1
    else if (r.outcome === 'post') stats.cpuPost += 1
    else stats.cpuMissed += 1
  }
  return stats
}

/**
 * Sample ball visual position at normalized progress t in [0, 1].
 */
export function sampleBallArc(
  targetX: number,
  targetY: number,
  t: number,
  arcPeakY: number,
): { x: number; y: number; z: number } {
  const p = clamp(t, 0, 1)
  const x = targetX * p
  const linearY = targetY * p
  const arcOffset = 4 * p * (1 - p) * arcPeakY
  return {
    x,
    y: Math.max(0, linearY + arcOffset),
    z: GOAL_DEPTH_M * p,
  }
}

// --- State machine pure transitions ---

export function createGame(options?: CreateGameOptions): PenaltyKickState {
  const difficulty: Difficulty = isValidDifficulty(options?.difficulty) ? options.difficulty : 'normal'
  const mode: GameMode = isValidMode(options?.mode) ? options.mode : 'shootout'

  return {
    phase: 'aiming',
    mode,
    difficulty,
    turn: 'player_kick',
    round: 1,
    isSuddenDeath: false,
    aimX: 0,
    aimY: 36,
    power: DEFAULT_POWER,
    pendingCpuShot: null,
    runupRemainingMs: 0,
    ball: null,
    keeper: createIdleKeeper(difficulty),
    playerHistory: [],
    cpuHistory: [],
    playerScore: 0,
    cpuScore: 0,
    lastShot: null,
    resultRemainingMs: 0,
    winner: null,
    tickCount: 0,
    netRipple: 0,
    netRippleX: 0,
    netRippleY: 0,
    shake: 0,
  }
}

export function resetMatch(state: PenaltyKickState): PenaltyKickState {
  return createGame({ difficulty: state.difficulty, mode: state.mode })
}

export function setDifficulty(state: PenaltyKickState, difficulty: Difficulty): PenaltyKickState {
  if (!isValidDifficulty(difficulty)) return state
  if (state.phase === 'finished' || state.phase === 'flying' || state.phase === 'result') return state
  if (difficulty === state.difficulty) return state
  return createGame({ difficulty, mode: state.mode })
}

export function setMode(state: PenaltyKickState, mode: GameMode): PenaltyKickState {
  if (!isValidMode(mode)) return state
  if (state.phase === 'flying' || state.phase === 'result') return state
  if (mode === state.mode) return state
  return createGame({ difficulty: state.difficulty, mode })
}

export function setAim(
  state: PenaltyKickState,
  aimX: number,
  aimY: number,
  power?: number,
): PenaltyKickState {
  if (state.phase !== 'aiming' || state.turn !== 'player_kick') return state
  if (!Number.isFinite(aimX) || !Number.isFinite(aimY)) return state
  if (power !== undefined && !Number.isFinite(power)) return state

  const nextX = clamp(aimX, AIM_MIN_X, AIM_MAX_X)
  const nextY = clamp(aimY, AIM_MIN_Y, AIM_MAX_Y)
  const nextPower = power !== undefined ? clamp(power, MIN_POWER, MAX_POWER) : state.power

  if (nextX === state.aimX && nextY === state.aimY && nextPower === state.power) {
    return state
  }
  return {
    ...state,
    aimX: nextX,
    aimY: nextY,
    power: nextPower,
  }
}

export function nudgeAim(
  state: PenaltyKickState,
  dx: number,
  dy: number,
  dPower = 0,
): PenaltyKickState {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dPower)) return state
  return setAim(state, state.aimX + dx, state.aimY + dy, state.power + dPower)
}

/**
 * Launch the player's penalty kick.
 * Returns state unchanged on invalid coordinates/power or invalid phase.
 */
export function takeShot(
  state: PenaltyKickState,
  params?: TakeShotParams,
  rng?: RngFn,
): PenaltyKickState {
  if (state.phase !== 'aiming' || state.turn !== 'player_kick') return state

  const rawX = params?.aimX !== undefined ? params.aimX : state.aimX
  const rawY = params?.aimY !== undefined ? params.aimY : state.aimY
  const rawPower = params?.power !== undefined ? params.power : state.power

  if (!Number.isFinite(rawX) || !Number.isFinite(rawY) || !Number.isFinite(rawPower)) {
    return state
  }

  const rand = sanitizeRng(rng)
  const aimX = clamp(rawX, AIM_MIN_X, AIM_MAX_X)
  const aimY = clamp(rawY, AIM_MIN_Y, AIM_MAX_Y)
  const power = clamp(rawPower, MIN_POWER, MAX_POWER)

  // Slight scatter only when overpowered (> 0.88). rng() === 0.5 produces zero scatter.
  let scatterX = 0
  let scatterY = 0
  if (power > OVERPOWER_THRESHOLD) {
    const excess = (power - OVERPOWER_THRESHOLD) / (MAX_POWER - OVERPOWER_THRESHOLD)
    const maxScatter = 16 * excess
    scatterX = (rand() - 0.5) * 2 * maxScatter
    scatterY = (rand() - 0.5) * 2 * (maxScatter * 0.75)
  }

  const targetX = clamp(aimX + scatterX, AIM_MIN_X - 18, AIM_MAX_X + 18)
  const targetY = clamp(aimY + scatterY, AIM_MIN_Y, AIM_MAX_Y + 18)
  const flightDurationS = computeFlightDurationS(power)
  const arcPeakY = computeArcPeakY(power)
  const keeper = planKeeperDive(state.difficulty, targetX, targetY, rand)

  const ball: ActiveBall = {
    shooter: 'player',
    aimX,
    aimY,
    power,
    targetX,
    targetY,
    x: 0,
    y: BALL_RADIUS,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: (targetX >= 0 ? 1 : -1) * (4 + power * 8),
    rotation: 0,
    elapsedS: 0,
    flightDurationS,
    resolved: false,
    outcome: null,
    postHitPart: null,
    postResolveS: 0,
    arcPeakY,
    trail: [{ x: 0, y: BALL_RADIUS, z: 0 }],
  }

  return {
    ...state,
    phase: 'flying',
    aimX,
    aimY,
    power,
    ball,
    keeper,
    netRipple: 0,
    shake: 0,
  }
}

/**
 * Player sets their goalkeeper dive target during a CPU penalty turn.
 */
export function setKeeperDive(
  state: PenaltyKickState,
  targetX: number,
  targetY: number,
): PenaltyKickState {
  if (state.turn !== 'cpu_kick') return state
  if (state.phase !== 'saving' && state.phase !== 'flying') return state
  if (!Number.isFinite(targetX) || !Number.isFinite(targetY)) return state

  const cfg = DIFFICULTY_CONFIGS[state.difficulty]
  const clampedX = clamp(targetX, -cfg.playerMaxReachX, cfg.playerMaxReachX)
  const clampedY = clamp(targetY, 16, cfg.playerMaxReachY)

  // If ball already resolved (result/finished), ignore.
  if (state.ball?.resolved) return state

  return {
    ...state,
    keeper: {
      ...state.keeper,
      targetX: clampedX,
      targetY: clampedY,
      zone: zoneFromX(clampedX),
      reactionDelayS: 0,
      diveSpeed: cfg.playerDiveSpeed,
      maxReachX: cfg.playerMaxReachX,
      maxReachY: cfg.playerMaxReachY,
      saveRadiusBonus: 3.0,
      startedDiving: true,
    },
  }
}

/**
 * Launch the scheduled CPU penalty shot immediately (when player clicks dive or countdown expires).
 */
export function startCpuShot(state: PenaltyKickState, rng?: RngFn): PenaltyKickState {
  if (state.phase !== 'saving' || state.turn !== 'cpu_kick') return state

  const plan = state.pendingCpuShot ?? planCpuShot(state.difficulty, rng)
  const flightDurationS = computeFlightDurationS(plan.power)
  const arcPeakY = computeArcPeakY(plan.power)

  const ball: ActiveBall = {
    shooter: 'cpu',
    aimX: plan.aimX,
    aimY: plan.aimY,
    power: plan.power,
    targetX: plan.targetX,
    targetY: plan.targetY,
    x: 0,
    y: BALL_RADIUS,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: (plan.targetX >= 0 ? 1 : -1) * (4 + plan.power * 7),
    rotation: 0,
    elapsedS: 0,
    flightDurationS,
    resolved: false,
    outcome: null,
    postHitPart: null,
    postResolveS: 0,
    arcPeakY,
    trail: [{ x: 0, y: BALL_RADIUS, z: 0 }],
  }

  return {
    ...state,
    phase: 'flying',
    pendingCpuShot: null,
    runupRemainingMs: 0,
    ball,
    netRipple: 0,
    shake: 0,
  }
}

function advanceKeeper(keeper: KeeperState, elapsedS: number, dtS: number): KeeperState {
  const shouldDive = keeper.startedDiving || elapsedS >= keeper.reactionDelayS
  if (!shouldDive) return keeper

  const dx = keeper.targetX - keeper.x
  const dy = keeper.targetY - keeper.y
  const dist = Math.hypot(dx, dy)
  const maxMove = keeper.diveSpeed * dtS

  let nextX = keeper.x
  let nextY = keeper.y
  if (dist <= maxMove || dist < 1e-4) {
    nextX = keeper.targetX
    nextY = keeper.targetY
  } else {
    nextX += (dx / dist) * maxMove
    nextY += (dy / dist) * maxMove
  }

  const totalDist = Math.hypot(keeper.targetX - KEEPER_START_X, keeper.targetY - KEEPER_START_Y)
  const traveled = Math.hypot(nextX - KEEPER_START_X, nextY - KEEPER_START_Y)
  const diveProgress = totalDist > 4 ? clamp(traveled / totalDist, 0, 1) : 0

  const dir = keeper.targetX < -8 ? -1 : keeper.targetX > 8 ? 1 : 0
  const targetLean = dir === 0 ? 0 : dir * clamp(Math.abs(keeper.targetX) / 78, 0.25, 1) * 1.18
  const leanAngle = targetLean * diveProgress

  // Outstretched glove hand leads in the dive direction.
  const armReach = dir === 0 ? 22 : 27
  const handX = nextX + Math.sin(leanAngle) * armReach
  const handY = nextY + Math.cos(leanAngle) * (dir === 0 ? 20 : 14)

  return {
    ...keeper,
    x: nextX,
    y: nextY,
    handX,
    handY,
    diveProgress,
    leanAngle,
    startedDiving: true,
  }
}

function buildNextTurnState(state: PenaltyKickState, rng?: RngFn): PenaltyKickState {
  const winner = evaluateWinner(state.playerHistory, state.cpuHistory)
  if (winner !== null) {
    return {
      ...state,
      phase: 'finished',
      winner,
      resultRemainingMs: 0,
      pendingCpuShot: null,
      runupRemainingMs: 0,
    }
  }

  // Striker mode: player kicks immediately in next round; CPU kick is simulated internally.
  if (state.mode === 'striker') {
    const nextRound = state.playerHistory.length + 1
    return {
      ...state,
      phase: 'aiming',
      turn: 'player_kick',
      round: nextRound,
      isSuddenDeath: nextRound > STANDARD_ROUNDS,
      ball: null,
      keeper: createIdleKeeper(state.difficulty),
      pendingCpuShot: null,
      runupRemainingMs: 0,
      resultRemainingMs: 0,
    }
  }

  // Shootout mode: alternate player_kick -> cpu_kick -> next round player_kick.
  if (state.turn === 'player_kick') {
    const nextCpuShot = planCpuShot(state.difficulty, rng)
    const cfg = DIFFICULTY_CONFIGS[state.difficulty]
    const playerKeeper: KeeperState = {
      ...createIdleKeeper(state.difficulty),
      reactionDelayS: 0,
      diveSpeed: cfg.playerDiveSpeed,
      maxReachX: cfg.playerMaxReachX,
      maxReachY: cfg.playerMaxReachY,
      saveRadiusBonus: 3.0,
    }
    return {
      ...state,
      phase: 'saving',
      turn: 'cpu_kick',
      ball: null,
      keeper: playerKeeper,
      pendingCpuShot: nextCpuShot,
      runupRemainingMs: CPU_RUNUP_MS,
      resultRemainingMs: 0,
    }
  }

  // After CPU kick finishes, advance round number.
  const nextRound = Math.max(state.playerHistory.length, state.cpuHistory.length) + 1
  return {
    ...state,
    phase: 'aiming',
    turn: 'player_kick',
    round: nextRound,
    isSuddenDeath: nextRound > STANDARD_ROUNDS,
    ball: null,
    keeper: createIdleKeeper(state.difficulty),
    pendingCpuShot: null,
    runupRemainingMs: 0,
    resultRemainingMs: 0,
  }
}

/**
 * Simulate one CPU shot instantly (used in 'striker' mode right after the player kicks).
 */
function simulateInstantCpuKick(
  playerHistory: ShotRecord[],
  cpuHistory: ShotRecord[],
  difficulty: Difficulty,
  round: number,
  isSuddenDeath: boolean,
  rng?: RngFn,
): ShotRecord {
  const shot = planCpuShot(difficulty, rng)
  const keeper = planKeeperDive(difficulty, shot.targetX, shot.targetY, rng)
  // Fast-forward keeper dive to shot arrival.
  const flightDurationS = computeFlightDurationS(shot.power)
  const steps = Math.max(1, Math.round(flightDurationS / FIXED_STEP_S))
  let simKeeper = keeper
  for (let i = 0; i < steps; i++) {
    simKeeper = advanceKeeper(simKeeper, i * FIXED_STEP_S, FIXED_STEP_S)
  }
  const { outcome, postHitPart } = resolveShotOutcome(shot.targetX, shot.targetY, simKeeper)
  void playerHistory
  void cpuHistory
  return {
    round,
    shooter: 'cpu',
    aimX: shot.aimX,
    aimY: shot.aimY,
    finalX: shot.targetX,
    finalY: shot.targetY,
    power: shot.power,
    keeperZone: simKeeper.zone,
    keeperX: simKeeper.x,
    keeperY: simKeeper.y,
    outcome,
    postHitPart,
    isSuddenDeath,
  }
}

/**
 * Advance simulation by one fixed step.
 */
function stepOnce(state: PenaltyKickState, rng?: RngFn): PenaltyKickState {
  if (state.phase === 'finished' || state.phase === 'aiming') {
    return state
  }

  const nextRipple = Math.max(0, state.netRipple - FIXED_STEP_S * 1.45)
  const nextShake = Math.max(0, state.shake - FIXED_STEP_S * 3.8)
  const nextTick = state.tickCount + 1

  // Saving run-up countdown (CPU prepares to kick; player can dive early).
  if (state.phase === 'saving') {
    const keeper = advanceKeeper(state.keeper, 0, FIXED_STEP_S)
    const remaining = state.runupRemainingMs - FIXED_STEP_MS
    if (remaining <= 0) {
      const kicked = startCpuShot(
        {
          ...state,
          keeper,
          runupRemainingMs: 0,
          netRipple: nextRipple,
          shake: nextShake,
          tickCount: nextTick,
        },
        rng,
      )
      return kicked
    }
    return {
      ...state,
      keeper,
      runupRemainingMs: remaining,
      netRipple: nextRipple,
      shake: nextShake,
      tickCount: nextTick,
    }
  }

  // Ball flying toward goal plane.
  if (state.phase === 'flying' && state.ball !== null) {
    const ball = state.ball
    const elapsedS = ball.elapsedS + FIXED_STEP_S
    const keeper = advanceKeeper(state.keeper, elapsedS, FIXED_STEP_S)

    const progress = clamp(elapsedS / ball.flightDurationS, 0, 1)
    const sample = sampleBallArc(ball.targetX, ball.targetY, progress, ball.arcPeakY)
    const nextTrail =
      ball.trail.length >= MAX_TRAIL_POINTS
        ? [...ball.trail.slice(1), sample]
        : [...ball.trail, sample]

    // Arrival at goal plane!
    if (elapsedS >= ball.flightDurationS) {
      const { outcome, postHitPart } = resolveShotOutcome(ball.targetX, ball.targetY, keeper)
      const record: ShotRecord = {
        round: state.round,
        shooter: ball.shooter,
        aimX: ball.aimX,
        aimY: ball.aimY,
        finalX: ball.targetX,
        finalY: ball.targetY,
        power: ball.power,
        keeperZone: keeper.zone,
        keeperX: keeper.x,
        keeperY: keeper.y,
        outcome,
        postHitPart,
        isSuddenDeath: state.isSuddenDeath,
      }

      const nextPlayerHistory =
        ball.shooter === 'player' ? [...state.playerHistory, record] : state.playerHistory
      let nextCpuHistory =
        ball.shooter === 'cpu' ? [...state.cpuHistory, record] : state.cpuHistory

      // In striker mode, simulate CPU's counter-kick immediately so scoring stays 5-round shootout.
      if (state.mode === 'striker' && ball.shooter === 'player') {
        // Only simulate if player hasn't already mathematically clinched or lost after this kick.
        const midWinner = evaluateWinner(nextPlayerHistory, nextCpuHistory)
        if (midWinner === null) {
          const cpuRec = simulateInstantCpuKick(
            nextPlayerHistory,
            nextCpuHistory,
            state.difficulty,
            state.round,
            state.isSuddenDeath,
            rng,
          )
          nextCpuHistory = [...nextCpuHistory, cpuRec]
        }
      }

      const playerScore = nextPlayerHistory.reduce((acc, r) => acc + (r.outcome === 'goal' ? 1 : 0), 0)
      const cpuScore = nextCpuHistory.reduce((acc, r) => acc + (r.outcome === 'goal' ? 1 : 0), 0)

      // Compute post-impact rebound velocity for visual feedback.
      let vx = 0
      let vy = 0
      let vz = 0
      let ripple = 0
      let shake = 0

      if (outcome === 'goal') {
        vx = ball.targetX * 0.14
        vy = -18
        vz = 3.2
        ripple = 1.0
        shake = 0.25
      } else if (outcome === 'saved') {
        const pushDir = ball.targetX >= keeper.x ? 1 : -1
        vx = pushDir * (72 + ball.power * 55)
        vy = 32 + ball.power * 28
        vz = -6.5
        shake = 0.35
      } else if (outcome === 'post') {
        if (postHitPart === 'left') {
          vx = 85
          vy = 28
        } else if (postHitPart === 'right') {
          vx = -85
          vy = 28
        } else {
          vx = (ball.targetX >= 0 ? 1 : -1) * 35
          vy = 55
        }
        vz = -7.2
        shake = 0.85
      } else {
        // Miss: keep flying past the goal.
        vx = ball.targetX * 0.35
        vy = -24
        vz = 8.5
      }

      const resolvedBall: ActiveBall = {
        ...ball,
        x: ball.targetX,
        y: ball.targetY,
        z: GOAL_DEPTH_M,
        vx,
        vy,
        vz,
        elapsedS,
        rotation: ball.rotation + ball.spin * FIXED_STEP_S,
        resolved: true,
        outcome,
        postHitPart,
        postResolveS: 0,
        trail: nextTrail,
      }

      return {
        ...state,
        phase: 'result',
        ball: resolvedBall,
        keeper,
        playerHistory: nextPlayerHistory,
        cpuHistory: nextCpuHistory,
        playerScore,
        cpuScore,
        lastShot: record,
        resultRemainingMs: RESULT_DISPLAY_MS,
        netRipple: ripple,
        netRippleX: ball.targetX,
        netRippleY: ball.targetY,
        shake,
        tickCount: nextTick,
      }
    }

    return {
      ...state,
      ball: {
        ...ball,
        x: sample.x,
        y: sample.y,
        z: sample.z,
        elapsedS,
        rotation: ball.rotation + ball.spin * FIXED_STEP_S,
        trail: nextTrail,
      },
      keeper,
      netRipple: nextRipple,
      shake: nextShake,
      tickCount: nextTick,
    }
  }

  // Result display phase: animate rebound & net ripple, then advance turn/finish.
  if (state.phase === 'result') {
    const keeper = advanceKeeper(state.keeper, 99, FIXED_STEP_S)
    let nextBall = state.ball
    if (nextBall !== null) {
      const postS = nextBall.postResolveS + FIXED_STEP_S
      const nextVy = nextBall.vy - 95 * FIXED_STEP_S
      const nextY = Math.max(BALL_RADIUS, nextBall.y + nextBall.vy * FIXED_STEP_S)
      const nextX = nextBall.x + nextBall.vx * FIXED_STEP_S
      const nextZ = clamp(nextBall.z + nextBall.vz * FIXED_STEP_S, 2, GOAL_DEPTH_M + 3.2)
      nextBall = {
        ...nextBall,
        x: nextX,
        y: nextY,
        z: nextZ,
        vy: nextY <= BALL_RADIUS ? Math.abs(nextVy) * 0.38 : nextVy,
        vx: nextBall.vx * 0.975,
        rotation: nextBall.rotation + nextBall.spin * 0.45 * FIXED_STEP_S,
        postResolveS: postS,
      }
    }

    const remaining = state.resultRemainingMs - FIXED_STEP_MS
    const updated: PenaltyKickState = {
      ...state,
      ball: nextBall,
      keeper,
      resultRemainingMs: Math.max(0, remaining),
      netRipple: nextRipple,
      shake: nextShake,
      tickCount: nextTick,
    }

    if (remaining <= 0) {
      return buildNextTurnState(updated, rng)
    }
    return updated
  }

  return state
}

/**
 * Advance simulation by an exact integer number of fixed steps.
 * Returns state unchanged if steps is not a positive integer or game is finished.
 */
export function stepGame(state: PenaltyKickState, steps = 1, rng?: RngFn): PenaltyKickState {
  if (!Number.isInteger(steps) || steps <= 0) return state
  if (state.phase === 'finished') return state

  let current = state
  for (let i = 0; i < steps; i++) {
    current = stepOnce(current, rng)
    if (current.phase === 'finished') break
  }
  return current
}

/**
 * Skip remaining result banner immediately (e.g., player clicks "Next Kick").
 */
export function advanceTurn(state: PenaltyKickState, rng?: RngFn): PenaltyKickState {
  if (state.phase !== 'result') return state
  return buildNextTurnState(state, rng)
}
