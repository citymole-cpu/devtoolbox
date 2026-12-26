/**
 * Pure, deterministic Basketball Shooting game engine.
 * Zero DOM/browser dependencies, zero persistence, zero network requests.
 *
 * Coordinate system (side-view court, meters, Y-up):
 *   X: [0, 12.0]   (shooter on the left, hoop & backboard on the right)
 *   Y: [0, 6.8]    (floor at y = 0, rim at y = 3.05)
 */

export type GameMode = 'arcade' | 'blitz' | 'three_point'
export type GamePhase = 'ready' | 'aiming' | 'flying' | 'round_over'
export type ShotQuality = 'swish' | 'bank' | 'rim_in'

export type BasketballEventType =
  | 'shoot'
  | 'rim_hit'
  | 'backboard_hit'
  | 'floor_bounce'
  | 'net_swish'
  | 'score'
  | 'miss'
  | 'spot_change'
  | 'round_over'

export interface BasketballEvent {
  type: BasketballEventType
  x: number
  y: number
  speed?: number
  quality?: ShotQuality
  points?: number
  basePoints?: number
  multiplier?: number
  streak?: number
  isThreePointer?: boolean
}

export interface Point2D {
  x: number
  y: number
}

export interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  omega: number
  trail: Point2D[]
}

export interface SpotState {
  x: number
  y: number
  distanceM: number
  isThreePointer: boolean
}

export interface ShotFlags {
  hitRim: boolean
  hitBackboard: boolean
  floorBounces: number
  scored: boolean
  settled: boolean
  settleTimerMs: number
  flightTimeMs: number
  enteredNet: boolean
}

export interface LastShotSummary {
  made: boolean
  quality: ShotQuality | null
  points: number
  basePoints: number
  multiplier: number
  isThreePointer: boolean
  streak: number
}

export interface ModeConfig {
  durationMs: number
  minSpotX: number
  maxSpotX: number
}

export interface BasketballState {
  mode: GameMode
  phase: GamePhase
  paused: boolean
  durationMs: number
  remainingMs: number
  elapsedMs: number
  score: number
  streak: number
  bestStreak: number
  attempts: number
  makes: number
  misses: number
  swishes: number
  bankShots: number
  threePointersMade: number
  /** Current aim angle in degrees (10..85, upward from +X horizontal). */
  aimAngleDeg: number
  /** Current normalized aim power (0.15..1.0). */
  aimPower: number
  spot: SpotState
  ball: BallState
  shot: ShotFlags
  lastShot: LastShotSummary | null
  netSway: number
  netSwayVel: number
  rimShake: number
  shotClockLocked: boolean
  pendingEvents: BasketballEvent[]
}

export interface StepResult {
  state: BasketballState
  events: BasketballEvent[]
}

// Court & hoop constants (meters)
export const COURT_WIDTH = 12.0
export const COURT_HEIGHT = 6.8
export const FLOOR_Y = 0.0

export const BACKBOARD_X = 10.60
export const BACKBOARD_THICKNESS = 0.06
export const BACKBOARD_MIN_Y = 2.90
export const BACKBOARD_MAX_Y = 3.95

export const RIM_Y = 3.05
export const RIM_BACK_X = 10.45
export const RIM_FRONT_X = 9.97
export const RIM_CENTER_X = (RIM_FRONT_X + RIM_BACK_X) / 2 // 10.21
export const RIM_OPENING_WIDTH = RIM_BACK_X - RIM_FRONT_X // 0.48
export const RIM_COLLIDER_RADIUS = 0.022

export const NET_DEPTH = 0.44
export const NET_BOTTOM_WIDTH = 0.28

export const BALL_RADIUS = 0.12
export const RELEASE_Y = 2.05

/** Shooting spot X <= THREE_POINT_X counts as a 3-pointer (distance >= 6.75 m from rim center). */
export const THREE_POINT_DISTANCE_M = 6.75
export const THREE_POINT_X = RIM_CENTER_X - THREE_POINT_DISTANCE_M // 3.46

// Physics constants
export const GRAVITY = 9.81
export const FIXED_STEP_MS = 16
export const SUBSTEPS = 8
export const MIN_SPEED = 4.2
export const MAX_SPEED = 12.2

export const MIN_ANGLE_DEG = 10
export const MAX_ANGLE_DEG = 85
export const MIN_POWER = 0.15
export const MAX_POWER = 1.0

export const DEFAULT_ANGLE_DEG = 56
export const DEFAULT_POWER = 0.62

export const RIM_RESTITUTION = 0.56
export const BACKBOARD_RESTITUTION = 0.62
export const FLOOR_RESTITUTION = 0.66
export const FLOOR_FRICTION = 0.84

export const SETTLE_DELAY_MS = 520
export const MAX_FLIGHT_TIME_MS = 4600
export const MAX_TRAIL_LENGTH = 26

export const MODE_CONFIGS: Record<GameMode, ModeConfig> = {
  arcade: {
    durationMs: 60_000,
    minSpotX: 2.35,
    maxSpotX: 7.45,
  },
  blitz: {
    durationMs: 30_000,
    minSpotX: 4.95,
    maxSpotX: 7.55,
  },
  three_point: {
    durationMs: 60_000,
    minSpotX: 2.05,
    maxSpotX: 3.35,
  },
}

const DEFAULT_SPOT_X: Record<GameMode, number> = {
  arcade: 5.55, // free-throw distance
  blitz: 6.35,
  three_point: 2.95,
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

function sanitizeRng(rng?: () => number): () => number {
  if (typeof rng !== 'function') return Math.random
  return () => {
    const val = rng()
    if (!Number.isFinite(val)) return 0.5
    return clamp(val, 0, 0.9999999)
  }
}

export function powerToSpeed(power: number): number {
  const p = clamp(power, MIN_POWER, MAX_POWER)
  return MIN_SPEED + (p - MIN_POWER) / (MAX_POWER - MIN_POWER) * (MAX_SPEED - MIN_SPEED)
}

export function speedToPower(speed: number): number {
  const raw = MIN_POWER + ((speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * (MAX_POWER - MIN_POWER)
  return clamp(raw, MIN_POWER, MAX_POWER)
}

/**
 * Compute launch speed & normalized power needed to arc a ball from (releaseX, releaseY)
 * through (targetX, targetY) at launch angle angleDeg (ignoring collisions).
 * Returns null if the target is unreachable with the given angle.
 */
export function computeIdealShotParams(
  releaseX: number,
  releaseY: number,
  targetX: number,
  targetY: number,
  angleDeg: number
): { speed: number; power: number; flightTimeS: number } | null {
  if (
    !Number.isFinite(releaseX) ||
    !Number.isFinite(releaseY) ||
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY) ||
    !Number.isFinite(angleDeg)
  ) {
    return null
  }
  const dx = targetX - releaseX
  const dy = targetY - releaseY
  if (dx <= 0 || angleDeg <= 0 || angleDeg >= 90) return null

  const theta = (angleDeg * Math.PI) / 180
  const cos = Math.cos(theta)
  const tan = Math.tan(theta)
  const denom = 2 * cos * cos * (dx * tan - dy)
  if (denom <= 1e-6) return null

  const v2 = (GRAVITY * dx * dx) / denom
  if (!Number.isFinite(v2) || v2 <= 0) return null

  const speed = Math.sqrt(v2)
  const flightTimeS = dx / (speed * cos)
  const rawPower = MIN_POWER + ((speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * (MAX_POWER - MIN_POWER)
  return { speed, power: rawPower, flightTimeS }
}

export function getStreakMultiplier(streak: number): number {
  if (!Number.isFinite(streak) || streak < 3) return 1
  if (streak >= 5) return 3
  return 2
}

export function calculateShotPoints(
  isThreePointer: boolean,
  quality: ShotQuality,
  newStreak: number
): { basePoints: number; multiplier: number; swishBonus: number; total: number } {
  const basePoints = isThreePointer ? 3 : 2
  const multiplier = getStreakMultiplier(newStreak)
  const swishBonus = quality === 'swish' ? 1 : 0
  return {
    basePoints,
    multiplier,
    swishBonus,
    total: basePoints * multiplier + swishBonus,
  }
}

export function createSpot(x: number): SpotState {
  const clampedX = clamp(x, 1.8, 8.2)
  const dx = RIM_CENTER_X - clampedX
  const dy = RIM_Y - RELEASE_Y
  const distanceM = Math.round(Math.hypot(dx, dy) * 100) / 100
  const isThreePointer = clampedX <= THREE_POINT_X + 1e-6
  return {
    x: clampedX,
    y: RELEASE_Y,
    distanceM,
    isThreePointer,
  }
}

function pickSpotX(mode: GameMode, currentX: number, rng: () => number): number {
  const cfg = MODE_CONFIGS[mode]
  const span = cfg.maxSpotX - cfg.minSpotX
  let nextX = cfg.minSpotX + rng() * span
  // Ensure noticeable variety from previous spot when span allows
  if (span > 1.2 && Math.abs(nextX - currentX) < 0.7) {
    const shifted = nextX + (nextX < cfg.minSpotX + span / 2 ? 1.1 : -1.1)
    nextX = clamp(shifted, cfg.minSpotX, cfg.maxSpotX)
  }
  return Math.round(nextX * 100) / 100
}

function createBallAtSpot(spot: SpotState): BallState {
  return {
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    angle: 0,
    omega: 0,
    trail: [],
  }
}

function createInitialShotFlags(): ShotFlags {
  return {
    hitRim: false,
    hitBackboard: false,
    floorBounces: 0,
    scored: false,
    settled: false,
    settleTimerMs: 0,
    flightTimeMs: 0,
    enteredNet: false,
  }
}

export function suggestAimForSpot(spot: SpotState): { angleDeg: number; power: number } {
  const angleDeg = spot.isThreePointer ? 54 : 58
  const ideal = computeIdealShotParams(spot.x, spot.y, RIM_CENTER_X, RIM_Y, angleDeg)
  if (!ideal) {
    return { angleDeg: DEFAULT_ANGLE_DEG, power: DEFAULT_POWER }
  }
  return {
    angleDeg,
    power: clamp(ideal.power, MIN_POWER, MAX_POWER),
  }
}

export function createGame(mode: GameMode = 'arcade', initialSpotX?: number): BasketballState {
  const validMode: GameMode = mode in MODE_CONFIGS ? mode : 'arcade'
  const cfg = MODE_CONFIGS[validMode]
  const spotX =
    typeof initialSpotX === 'number' && Number.isFinite(initialSpotX)
      ? clamp(initialSpotX, 1.8, 8.2)
      : DEFAULT_SPOT_X[validMode]
  const spot = createSpot(spotX)
  const suggested = suggestAimForSpot(spot)
  // Slightly offset initial default aim so the player still aims!
  return {
    mode: validMode,
    phase: 'ready',
    paused: false,
    durationMs: cfg.durationMs,
    remainingMs: cfg.durationMs,
    elapsedMs: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    attempts: 0,
    makes: 0,
    misses: 0,
    swishes: 0,
    bankShots: 0,
    threePointersMade: 0,
    aimAngleDeg: suggested.angleDeg,
    aimPower: clamp(suggested.power - 0.04, MIN_POWER, MAX_POWER),
    spot,
    ball: createBallAtSpot(spot),
    shot: createInitialShotFlags(),
    lastShot: null,
    netSway: 0,
    netSwayVel: 0,
    rimShake: 0,
    shotClockLocked: false,
    pendingEvents: [],
  }
}

export function startGame(state: BasketballState, rng?: () => number): BasketballState {
  const rand = sanitizeRng(rng)
  const cfg = MODE_CONFIGS[state.mode]
  const spot = rng ? createSpot(pickSpotX(state.mode, -99, rand)) : state.spot
  const suggested = suggestAimForSpot(spot)
  return {
    ...state,
    phase: 'aiming',
    paused: false,
    durationMs: cfg.durationMs,
    remainingMs: cfg.durationMs,
    elapsedMs: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    attempts: 0,
    makes: 0,
    misses: 0,
    swishes: 0,
    bankShots: 0,
    threePointersMade: 0,
    aimAngleDeg: suggested.angleDeg,
    aimPower: clamp(suggested.power - 0.04, MIN_POWER, MAX_POWER),
    spot,
    ball: createBallAtSpot(spot),
    shot: createInitialShotFlags(),
    lastShot: null,
    netSway: 0,
    netSwayVel: 0,
    rimShake: 0,
    shotClockLocked: false,
    pendingEvents: [],
  }
}

export function setGameMode(state: BasketballState, mode: GameMode): BasketballState {
  if (!(mode in MODE_CONFIGS)) return state
  return createGame(mode)
}

export function togglePause(state: BasketballState): BasketballState {
  if (state.phase === 'ready' || state.phase === 'round_over') return state
  return {
    ...state,
    paused: !state.paused,
  }
}

export function setAim(
  state: BasketballState,
  angleDeg: number,
  power: number
): BasketballState {
  if (!Number.isFinite(angleDeg) || !Number.isFinite(power)) return state
  if (angleDeg <= 0 || angleDeg >= 90 || power <= 0) return state
  return {
    ...state,
    aimAngleDeg: clamp(angleDeg, MIN_ANGLE_DEG, MAX_ANGLE_DEG),
    aimPower: clamp(power, MIN_POWER, MAX_POWER),
  }
}

export function nudgeAim(
  state: BasketballState,
  deltaAngleDeg: number,
  deltaPower: number
): BasketballState {
  if (!Number.isFinite(deltaAngleDeg) || !Number.isFinite(deltaPower)) return state
  return {
    ...state,
    aimAngleDeg: clamp(state.aimAngleDeg + deltaAngleDeg, MIN_ANGLE_DEG, MAX_ANGLE_DEG),
    aimPower: clamp(state.aimPower + deltaPower, MIN_POWER, MAX_POWER),
  }
}

/**
 * Pure launch helper. Returns original state untouched on invalid state or invalid inputs:
 * - phase !== 'aiming' (e.g. ball already flying, ready, round_over)
 * - paused
 * - non-finite angle or power
 * - angle outside (0, 90) or power <= 0
 */
export function shootBall(
  state: BasketballState,
  angleDeg?: number,
  power?: number
): BasketballState {
  if (state.phase !== 'aiming' || state.paused) return state

  const targetAngle = angleDeg === undefined ? state.aimAngleDeg : angleDeg
  const targetPower = power === undefined ? state.aimPower : power

  if (!Number.isFinite(targetAngle) || !Number.isFinite(targetPower)) return state
  if (targetAngle <= 0 || targetAngle >= 90 || targetPower <= 0) return state

  const clampedAngle = clamp(targetAngle, MIN_ANGLE_DEG, MAX_ANGLE_DEG)
  const clampedPower = clamp(targetPower, MIN_POWER, MAX_POWER)
  const speed = powerToSpeed(clampedPower)
  const theta = (clampedAngle * Math.PI) / 180

  const vx = speed * Math.cos(theta)
  const vy = speed * Math.sin(theta)
  // Authentic backspin proportional to launch speed
  const omega = -(8.5 + clampedPower * 7.5)

  return {
    ...state,
    phase: 'flying',
    aimAngleDeg: clampedAngle,
    aimPower: clampedPower,
    attempts: state.attempts + 1,
    ball: {
      x: state.spot.x,
      y: state.spot.y,
      vx,
      vy,
      angle: 0,
      omega,
      trail: [{ x: state.spot.x, y: state.spot.y }],
    },
    shot: createInitialShotFlags(),
    pendingEvents: [
      ...state.pendingEvents,
      {
        type: 'shoot',
        x: state.spot.x,
        y: state.spot.y,
        speed,
      },
    ],
  }
}

/**
 * Predict free-flight trajectory points from a release spot using the exact same gravity
 * model as the physics step (no air drag). Returns [] on invalid inputs.
 */
export function computeTrajectoryPreview(
  releaseX: number,
  releaseY: number,
  angleDeg: number,
  power: number,
  pointCount = 18,
  dtS = 0.055
): Point2D[] {
  if (
    !Number.isFinite(releaseX) ||
    !Number.isFinite(releaseY) ||
    !Number.isFinite(angleDeg) ||
    !Number.isFinite(power) ||
    !Number.isInteger(pointCount) ||
    pointCount <= 0 ||
    !Number.isFinite(dtS) ||
    dtS <= 0 ||
    angleDeg <= 0 ||
    angleDeg >= 90 ||
    power <= 0
  ) {
    return []
  }

  const speed = powerToSpeed(power)
  const theta = (clamp(angleDeg, MIN_ANGLE_DEG, MAX_ANGLE_DEG) * Math.PI) / 180
  const vx = speed * Math.cos(theta)
  const vy = speed * Math.sin(theta)

  const points: Point2D[] = []
  for (let i = 1; i <= pointCount; i++) {
    const t = i * dtS
    const x = releaseX + vx * t
    const y = releaseY + vy * t - 0.5 * GRAVITY * t * t
    if (y < FLOOR_Y + BALL_RADIUS || x > BACKBOARD_X) break
    points.push({ x, y })
  }
  return points
}

function cloneStateForStep(state: BasketballState): BasketballState {
  return {
    ...state,
    spot: { ...state.spot },
    ball: {
      ...state.ball,
      trail: state.ball.trail.slice(),
    },
    shot: { ...state.shot },
    pendingEvents: [],
  }
}

function resolveCircleCollider(
  ball: BallState,
  cx: number,
  cy: number,
  cr: number,
  restitution: number
): { hit: boolean; speed: number } {
  const dx = ball.x - cx
  const dy = ball.y - cy
  const minDist = BALL_RADIUS + cr
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist) return { hit: false, speed: 0 }

  const dist = Math.sqrt(distSq) || 0.0001
  const nx = dx / dist
  const ny = dy / dist
  const overlap = minDist - dist

  ball.x += nx * overlap
  ball.y += ny * overlap

  const vn = ball.vx * nx + ball.vy * ny
  if (vn >= 0) return { hit: false, speed: 0 }

  const impactSpeed = -vn
  const impulse = -(1 + restitution) * vn
  ball.vx += impulse * nx
  ball.vy += impulse * ny

  // Tangential friction & spin transfer
  const tx = -ny
  const ty = nx
  const vt = ball.vx * tx + ball.vy * ty
  ball.vx -= tx * vt * 0.12
  ball.vy -= ty * vt * 0.12
  ball.omega = ball.omega * 0.55 - (vt / BALL_RADIUS) * 0.35

  return { hit: true, speed: impactSpeed }
}

function resolveBackboardCollision(ball: BallState): { hit: boolean; speed: number } {
  const left = BACKBOARD_X
  const right = BACKBOARD_X + BACKBOARD_THICKNESS
  const bottom = BACKBOARD_MIN_Y
  const top = BACKBOARD_MAX_Y

  const closestX = clamp(ball.x, left, right)
  const closestY = clamp(ball.y, bottom, top)
  const dx = ball.x - closestX
  const dy = ball.y - closestY
  const distSq = dx * dx + dy * dy

  if (distSq >= BALL_RADIUS * BALL_RADIUS) {
    return { hit: false, speed: 0 }
  }

  // Handle penetration directly on the front face
  if (distSq < 1e-8) {
    ball.x = left - BALL_RADIUS
    if (ball.vx > 0) {
      const speed = ball.vx
      ball.vx = -ball.vx * BACKBOARD_RESTITUTION
      ball.vy *= 0.88
      return { hit: true, speed }
    }
    return { hit: false, speed: 0 }
  }

  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const overlap = BALL_RADIUS - dist

  ball.x += nx * overlap
  ball.y += ny * overlap

  const vn = ball.vx * nx + ball.vy * ny
  if (vn >= 0) return { hit: false, speed: 0 }

  const impactSpeed = -vn
  const impulse = -(1 + BACKBOARD_RESTITUTION) * vn
  ball.vx += impulse * nx
  ball.vy += impulse * ny

  // Backspin softens rebound off the backboard into the hoop
  if (Math.abs(nx) > 0.7) {
    const spinDamp = clamp(ball.omega * 0.018, -0.45, 0.45)
    ball.vy = ball.vy * 0.88 + spinDamp
    ball.vx *= 0.96
    ball.omega *= 0.5
  }

  return { hit: true, speed: impactSpeed }
}

function finalizeShotAndResetSpot(
  next: BasketballState,
  events: BasketballEvent[],
  rng: () => number
): void {
  if (!next.shot.scored) {
    next.streak = 0
    next.misses += 1
    next.lastShot = {
      made: false,
      quality: null,
      points: 0,
      basePoints: next.spot.isThreePointer ? 3 : 2,
      multiplier: 1,
      isThreePointer: next.spot.isThreePointer,
      streak: 0,
    }
    events.push({
      type: 'miss',
      x: next.ball.x,
      y: next.ball.y,
      streak: 0,
    })
  }

  if (next.remainingMs <= 0) {
    next.phase = 'round_over'
    next.remainingMs = 0
    events.push({ type: 'round_over', x: next.ball.x, y: next.ball.y })
    return
  }

  const nextSpotX = pickSpotX(next.mode, next.spot.x, rng)
  const newSpot = createSpot(nextSpotX)
  next.spot = newSpot
  next.ball = createBallAtSpot(newSpot)
  next.shot = createInitialShotFlags()
  next.phase = 'aiming'

  // Lightly keep player's angle preference, only hint power mildly if desired
  const suggested = suggestAimForSpot(newSpot)
  next.aimAngleDeg = clamp(next.aimAngleDeg, MIN_ANGLE_DEG, MAX_ANGLE_DEG)
  next.aimPower = clamp(suggested.power - 0.04, MIN_POWER, MAX_POWER)

  events.push({
    type: 'spot_change',
    x: newSpot.x,
    y: newSpot.y,
    isThreePointer: newSpot.isThreePointer,
  })
}

function advanceSingleFixedStep(
  next: BasketballState,
  stepMs: number,
  events: BasketballEvent[],
  rng: () => number
): void {
  const dtS = stepMs / 1000

  // Update net & rim spring animations
  const springK = 140
  const damping = 7.5
  const netAcc = -springK * next.netSway - damping * next.netSwayVel
  next.netSwayVel += netAcc * dtS
  next.netSway += next.netSwayVel * dtS
  if (Math.abs(next.netSway) < 0.001 && Math.abs(next.netSwayVel) < 0.001) {
    next.netSway = 0
    next.netSwayVel = 0
  }
  next.rimShake = Math.max(0, next.rimShake - dtS * 4.5)

  // Countdown timer
  next.elapsedMs += stepMs
  next.remainingMs = Math.max(0, next.remainingMs - stepMs)

  // If aiming and time ran out, end immediately
  if (next.phase === 'aiming') {
    if (next.remainingMs <= 0) {
      next.phase = 'round_over'
      events.push({ type: 'round_over', x: next.ball.x, y: next.ball.y })
    }
    return
  }

  if (next.phase !== 'flying') return

  const ball = next.ball
  const shot = next.shot
  shot.flightTimeMs += stepMs

  const subDt = dtS / SUBSTEPS
  let rimSoundCooldown = false

  for (let i = 0; i < SUBSTEPS; i++) {
    const prevX = ball.x
    const prevY = ball.y

    // Apply gravity
    ball.vy -= GRAVITY * subDt

    // Gentle net drag when descending inside the net cone
    if (
      shot.scored &&
      ball.y <= RIM_Y &&
      ball.y >= RIM_Y - NET_DEPTH &&
      Math.abs(ball.x - RIM_CENTER_X) < RIM_OPENING_WIDTH * 0.55
    ) {
      const pull = (RIM_CENTER_X - ball.x) * 8.5
      ball.vx += pull * subDt
      ball.vx *= 1 - 4.2 * subDt
      ball.vy *= 1 - 1.8 * subDt
      next.netSwayVel += ball.vx * 0.9 * subDt
    }

    // Integrate position & rotation
    ball.x += ball.vx * subDt
    ball.y += ball.vy * subDt
    ball.angle += ball.omega * subDt

    // Check top-to-bottom hoop crossing BEFORE floor check
    if (!shot.scored && prevY >= RIM_Y && ball.y < RIM_Y && ball.vy < 0) {
      const frac = (prevY - RIM_Y) / (prevY - ball.y)
      const crossX = prevX + (ball.x - prevX) * frac
      // Ball center must pass cleanly between front & back rim edges
      const innerMinX = RIM_FRONT_X + RIM_COLLIDER_RADIUS * 0.9
      const innerMaxX = RIM_BACK_X - RIM_COLLIDER_RADIUS * 0.9
      if (crossX > innerMinX && crossX < innerMaxX) {
        shot.scored = true
        shot.enteredNet = true
        const quality: ShotQuality =
          !shot.hitRim && !shot.hitBackboard
            ? 'swish'
            : shot.hitBackboard && !shot.hitRim
              ? 'bank'
              : 'rim_in'

        next.streak += 1
        if (next.streak > next.bestStreak) next.bestStreak = next.streak
        next.makes += 1
        if (quality === 'swish') next.swishes += 1
        if (quality === 'bank') next.bankShots += 1
        if (next.spot.isThreePointer) next.threePointersMade += 1

        const calc = calculateShotPoints(next.spot.isThreePointer, quality, next.streak)
        next.score += calc.total
        next.lastShot = {
          made: true,
          quality,
          points: calc.total,
          basePoints: calc.basePoints,
          multiplier: calc.multiplier,
          isThreePointer: next.spot.isThreePointer,
          streak: next.streak,
        }

        // Kick net sway physics!
        next.netSwayVel += (ball.vx >= 0 ? 1 : -1) * (quality === 'swish' ? 7.5 : 4.2)
        if (quality === 'swish') {
          events.push({ type: 'net_swish', x: RIM_CENTER_X, y: RIM_Y - 0.14 })
        }
        events.push({
          type: 'score',
          x: crossX,
          y: RIM_Y,
          quality,
          points: calc.total,
          basePoints: calc.basePoints,
          multiplier: calc.multiplier,
          streak: next.streak,
          isThreePointer: next.spot.isThreePointer,
        })
      }
    }

    // Backboard collision
    const bb = resolveBackboardCollision(ball)
    if (bb.hit) {
      shot.hitBackboard = true
      if (bb.speed > 0.8 && !rimSoundCooldown) {
        events.push({ type: 'backboard_hit', x: ball.x, y: ball.y, speed: bb.speed })
        rimSoundCooldown = true
      }
    }

    // Front & back rim colliders
    const frontRim = resolveCircleCollider(
      ball,
      RIM_FRONT_X,
      RIM_Y,
      RIM_COLLIDER_RADIUS,
      RIM_RESTITUTION
    )
    const backRim = resolveCircleCollider(
      ball,
      RIM_BACK_X,
      RIM_Y,
      RIM_COLLIDER_RADIUS,
      RIM_RESTITUTION
    )
    if (frontRim.hit || backRim.hit) {
      shot.hitRim = true
      const speed = Math.max(frontRim.speed, backRim.speed)
      if (speed > 0.5) {
        next.rimShake = Math.min(1, speed / 7)
        if (!rimSoundCooldown) {
          events.push({ type: 'rim_hit', x: ball.x, y: ball.y, speed })
          rimSoundCooldown = true
        }
      }
    }

    // Floor bounce
    if (ball.y <= FLOOR_Y + BALL_RADIUS) {
      ball.y = FLOOR_Y + BALL_RADIUS
      if (ball.vy < -0.5) {
        const impact = -ball.vy
        ball.vy = impact * FLOOR_RESTITUTION
        ball.vx *= FLOOR_FRICTION
        ball.omega = -ball.vx / BALL_RADIUS
        shot.floorBounces += 1
        events.push({ type: 'floor_bounce', x: ball.x, y: FLOOR_Y, speed: impact })
      } else {
        ball.vy = 0
        ball.vx *= 0.94
        ball.omega = -ball.vx / BALL_RADIUS
        if (shot.floorBounces === 0) shot.floorBounces = 1
      }
    }

    // Record motion trail sample at end of outer step
    if (i === SUBSTEPS - 1) {
      ball.trail.push({ x: ball.x, y: ball.y })
      if (ball.trail.length > MAX_TRAIL_LENGTH) {
        ball.trail.shift()
      }
    }
  }

  // Determine whether the shot has settled / finished
  const outOfBounds = ball.x > COURT_WIDTH + 1.2 || ball.x < -1.0
  const droppedAfterScore = shot.scored && shot.floorBounces >= 1
  const missedFloor = !shot.scored && shot.floorBounces >= 1
  const timedOut = shot.flightTimeMs >= MAX_FLIGHT_TIME_MS

  if (droppedAfterScore || missedFloor || outOfBounds || timedOut) {
    shot.settleTimerMs += stepMs
  }

  const shouldReset =
    outOfBounds ||
    timedOut ||
    (shot.scored && shot.settleTimerMs >= SETTLE_DELAY_MS * 0.72) ||
    (!shot.scored && shot.settleTimerMs >= SETTLE_DELAY_MS)

  if (shouldReset) {
    finalizeShotAndResetSpot(next, events, rng)
  }
}

/**
 * Pure fixed-timestep simulation tick.
 * Invalid deltaMs (non-integer, <= 0, NaN, Infinity) returns original state unchanged.
 */
export function stepGame(
  state: BasketballState,
  deltaMs: number,
  rng?: () => number
): StepResult {
  if (!Number.isInteger(deltaMs) || deltaMs <= 0) {
    return { state, events: [] }
  }
  if (state.paused || state.phase === 'ready' || state.phase === 'round_over') {
    return { state, events: [] }
  }

  const rand = sanitizeRng(rng)
  const next = cloneStateForStep(state)
  const events: BasketballEvent[] =
    state.pendingEvents.length > 0 ? [...state.pendingEvents] : []

  let remaining = deltaMs
  while (remaining > 0 && next.phase !== 'round_over') {
    const chunk = Math.min(remaining, FIXED_STEP_MS)
    advanceSingleFixedStep(next, chunk, events, rand)
    remaining -= chunk
  }

  return { state: next, events }
}

export function getAccuracyPercent(state: BasketballState): number {
  const resolved = state.makes + state.misses
  if (resolved <= 0) return 0
  return Math.round((state.makes / resolved) * 100)
}
