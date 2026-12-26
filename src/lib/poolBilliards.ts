/**
 * Pure frontend 8-ball pool (billiards) simulation & state machine.
 * Zero network requests, zero persistence, deterministic with injectable RNG.
 */

export type BallGroup = 'cue' | 'solid' | 'stripe' | 'eight'
export type TargetGroup = 'solid' | 'stripe'
export type PlayerId = 1 | 2
export type GameMode = 'vs-ai' | 'two-player'
export type GamePhase = 'aiming' | 'rolling' | 'finished'

export type NoticeCode =
  | 'ready'
  | 'break_shot'
  | 'shot_in_progress'
  | 'group_assigned_solid'
  | 'group_assigned_stripe'
  | 'pocketed_keep_turn'
  | 'turn_switch'
  | 'foul_scratch'
  | 'foul_no_hit'
  | 'foul_wrong_ball'
  | 'foul_early_eight'
  | 'win_eight_ball'
  | 'loss_early_eight'
  | 'loss_scratch_eight'
  | 'loss_foul_eight'

export interface PocketSpec {
  id: 'tl' | 'tm' | 'tr' | 'bl' | 'bm' | 'br'
  x: number
  y: number
  radius: number
  jawHalfWidth: number
  kind: 'corner' | 'side'
}

export interface BallState {
  number: number
  group: BallGroup
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  pocketed: boolean
}

export interface PoolEvent {
  kind: 'ball-hit' | 'rail-hit' | 'pocket' | 'scratch'
  ballNumber: number
  otherBallNumber?: number
  intensity: number
}

export interface ShotSummary {
  shooter: PlayerId
  pocketed: number[]
  firstHitBall: number | null
  foul: 'none' | 'scratch' | 'no-hit' | 'wrong-ball' | 'early-eight'
  assignedGroup: TargetGroup | null
  keptTurn: boolean
  notice: NoticeCode
}

export interface PoolState {
  mode: GameMode
  phase: GamePhase
  currentPlayer: PlayerId
  playerGroups: { 1: TargetGroup | null; 2: TargetGroup | null }
  balls: BallState[]
  ballInHand: boolean
  winner: PlayerId | null
  winReason: 'eight-ball' | 'early-eight' | 'scratch-eight' | 'foul-eight' | null
  shotCount: number
  fouls: { 1: number; 2: number }
  isBreakShot: boolean
  firstHitBall: number | null
  shotPocketed: number[]
  shotScratched: boolean
  notice: NoticeCode
  lastShot: ShotSummary | null
  events: PoolEvent[]
  /** Monotonically increasing simulation step counter. */
  tickCount: number
  /** Score / potted ball count per player (own group or open-table legal pots). */
  turnStreak: number
  maxStreak: number
}

export interface AimPreview {
  originX: number
  originY: number
  hitX: number
  hitY: number
  dirX: number
  dirY: number
  hitType: 'ball' | 'rail'
  hitBallNumber: number | null
  objectDirX: number | null
  objectDirY: number | null
  cueDeflectX: number | null
  cueDeflectY: number | null
  distance: number
}

export interface AiShotDecision {
  angle: number
  power: number
  targetBallNumber: number | null
  pocketId: PocketSpec['id'] | null
}

// Logical playfield (inner cushion bounds: x ∈ [0, TABLE_WIDTH], y ∈ [0, TABLE_HEIGHT]).
export const TABLE_WIDTH = 900
export const TABLE_HEIGHT = 450
export const RAIL_THICKNESS = 36
export const BALL_RADIUS = 12
export const FIXED_STEP_MS = 1000 / 60
export const PHYSICS_SUBSTEPS = 8

// Physics constants tuned for crisp, authentic 2D pool feel.
export const BALL_RESTITUTION = 0.95
export const CUSHION_RESTITUTION = 0.82
export const FRICTION_DECEL = 230
export const MIN_SPEED_STOP = 4.5
export const MAX_SHOT_SPEED = 980
export const MIN_SHOT_POWER = 0.06
export const MAX_SETTLE_STEPS = 900

export const HEAD_SPOT_X = TABLE_WIDTH * 0.25
export const HEAD_SPOT_Y = TABLE_HEIGHT * 0.5
export const FOOT_SPOT_X = TABLE_WIDTH * 0.72
export const FOOT_SPOT_Y = TABLE_HEIGHT * 0.5

export const POCKETS: readonly PocketSpec[] = Object.freeze([
  { id: 'tl', x: 5, y: 5, radius: 26, jawHalfWidth: 28, kind: 'corner' },
  { id: 'tm', x: TABLE_WIDTH / 2, y: -4, radius: 24, jawHalfWidth: 24, kind: 'side' },
  { id: 'tr', x: TABLE_WIDTH - 5, y: 5, radius: 26, jawHalfWidth: 28, kind: 'corner' },
  { id: 'bl', x: 5, y: TABLE_HEIGHT - 5, radius: 26, jawHalfWidth: 28, kind: 'corner' },
  { id: 'bm', x: TABLE_WIDTH / 2, y: TABLE_HEIGHT + 4, radius: 24, jawHalfWidth: 24, kind: 'side' },
  { id: 'br', x: TABLE_WIDTH - 5, y: TABLE_HEIGHT - 5, radius: 26, jawHalfWidth: 28, kind: 'corner' },
])

export const BALL_COLORS: Readonly<Record<number, string>> = Object.freeze({
  0: '#f8fafc', // cue
  1: '#facc15', // yellow
  2: '#2563eb', // blue
  3: '#dc2626', // red
  4: '#7c3aed', // purple
  5: '#f97316', // orange
  6: '#16a34a', // green
  7: '#991b1b', // maroon
  8: '#111827', // black 8-ball
  9: '#facc15', // stripe yellow
  10: '#2563eb', // stripe blue
  11: '#dc2626', // stripe red
  12: '#7c3aed', // stripe purple
  13: '#f97316', // stripe orange
  14: '#16a34a', // stripe green
  15: '#991b1b', // stripe maroon
})

export function getBallGroup(number: number): BallGroup {
  if (number === 0) return 'cue'
  if (number === 8) return 'eight'
  if (number >= 1 && number <= 7) return 'solid'
  return 'stripe'
}

export function getOpponent(player: PlayerId): PlayerId {
  return player === 1 ? 2 : 1
}

export function isGroupBall(number: number, group: TargetGroup): boolean {
  return getBallGroup(number) === group
}

export function remainingGroupBalls(balls: readonly BallState[], group: TargetGroup): number {
  let count = 0
  for (const ball of balls) {
    if (!ball.pocketed && ball.group === group) count += 1
  }
  return count
}

export function getCueBall(balls: readonly BallState[]): BallState | undefined {
  return balls.find((b) => b.number === 0)
}

export function isAnyBallMoving(balls: readonly BallState[]): boolean {
  for (const b of balls) {
    if (b.pocketed) continue
    if (b.vx !== 0 || b.vy !== 0) return true
  }
  return false
}

function cloneBall(b: BallState): BallState {
  return {
    number: b.number,
    group: b.group,
    x: b.x,
    y: b.y,
    vx: b.vx,
    vy: b.vy,
    radius: b.radius,
    pocketed: b.pocketed,
  }
}

function cloneState(state: PoolState): PoolState {
  return {
    mode: state.mode,
    phase: state.phase,
    currentPlayer: state.currentPlayer,
    playerGroups: { 1: state.playerGroups[1], 2: state.playerGroups[2] },
    balls: state.balls.map(cloneBall),
    ballInHand: state.ballInHand,
    winner: state.winner,
    winReason: state.winReason,
    shotCount: state.shotCount,
    fouls: { 1: state.fouls[1], 2: state.fouls[2] },
    isBreakShot: state.isBreakShot,
    firstHitBall: state.firstHitBall,
    shotPocketed: [...state.shotPocketed],
    shotScratched: state.shotScratched,
    notice: state.notice,
    lastShot: state.lastShot
      ? { ...state.lastShot, pocketed: [...state.lastShot.pocketed] }
      : null,
    events: state.events.map((e) => ({ ...e })),
    tickCount: state.tickCount,
    turnStreak: state.turnStreak,
    maxStreak: state.maxStreak,
  }
}

function safeRng(rng?: () => number): () => number {
  if (typeof rng !== 'function') return Math.random
  return () => {
    const v = rng()
    if (!Number.isFinite(v)) return 0.5
    return Math.min(0.999999, Math.max(0, v))
  }
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

/**
 * Create a standard 15-ball triangle rack plus cue ball.
 * Guarantees 8-ball in the center of row 3 and one solid / one stripe on back corners.
 */
export function createInitialBalls(rng?: () => number): BallState[] {
  const rand = safeRng(rng)
  const solids = shuffleWithRng([1, 2, 3, 4, 5, 6, 7], rand)
  const stripes = shuffleWithRng([9, 10, 11, 12, 13, 14, 15], rand)

  const backCornerA = solids.pop()!
  const backCornerB = stripes.pop()!
  const pool = shuffleWithRng([...solids, ...stripes], rand)
  const swapCorners = rand() >= 0.5

  // 15 slots in row-major triangle order (rows 0..4 => counts 1..5).
  // Index 4 is row 2 col 1 (center = 8-ball).
  // Index 10 is row 4 col 0 (back-left), Index 14 is row 4 col 4 (back-right).
  const rackOrder: number[] = []
  let poolIdx = 0
  for (let slot = 0; slot < 15; slot += 1) {
    if (slot === 4) {
      rackOrder.push(8)
    } else if (slot === 10) {
      rackOrder.push(swapCorners ? backCornerB : backCornerA)
    } else if (slot === 14) {
      rackOrder.push(swapCorners ? backCornerA : backCornerB)
    } else {
      rackOrder.push(pool[poolIdx++])
    }
  }

  const balls: BallState[] = [
    {
      number: 0,
      group: 'cue',
      x: HEAD_SPOT_X,
      y: HEAD_SPOT_Y,
      vx: 0,
      vy: 0,
      radius: BALL_RADIUS,
      pocketed: false,
    },
  ]

  const gap = BALL_RADIUS * 2 + 0.4
  const rowDx = gap * Math.sqrt(3) * 0.5
  let idx = 0
  for (let row = 0; row < 5; row += 1) {
    const startY = FOOT_SPOT_Y - (row * gap) / 2
    const x = FOOT_SPOT_X + row * rowDx
    for (let col = 0; col <= row; col += 1) {
      const num = rackOrder[idx++]
      const y = startY + col * gap
      balls.push({
        number: num,
        group: getBallGroup(num),
        x,
        y,
        vx: 0,
        vy: 0,
        radius: BALL_RADIUS,
        pocketed: false,
      })
    }
  }

  return balls
}

export interface CreateGameOptions {
  mode?: GameMode
  rng?: () => number
  balls?: BallState[]
}

export function createGame(options: CreateGameOptions = {}): PoolState {
  const mode: GameMode = options.mode === 'two-player' ? 'two-player' : 'vs-ai'
  const balls = options.balls ? options.balls.map(cloneBall) : createInitialBalls(options.rng)
  const cueMoving = isAnyBallMoving(balls)

  return {
    mode,
    phase: cueMoving ? 'rolling' : 'aiming',
    currentPlayer: 1,
    playerGroups: { 1: null, 2: null },
    balls,
    ballInHand: false,
    winner: null,
    winReason: null,
    shotCount: 0,
    fouls: { 1: 0, 2: 0 },
    isBreakShot: true,
    firstHitBall: null,
    shotPocketed: [],
    shotScratched: false,
    notice: 'break_shot',
    lastShot: null,
    events: [],
    tickCount: 0,
    turnStreak: 0,
    maxStreak: 0,
  }
}

export function setMode(state: PoolState, mode: GameMode, rng?: () => number): PoolState {
  if (mode !== 'vs-ai' && mode !== 'two-player') return state
  return createGame({ mode, rng })
}

export function restartGame(state: PoolState, rng?: () => number): PoolState {
  return createGame({ mode: state.mode, rng })
}

export function isSpotClear(
  balls: readonly BallState[],
  x: number,
  y: number,
  radius: number = BALL_RADIUS,
  ignoreBallNumber: number = 0,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false
  if (x < radius || x > TABLE_WIDTH - radius || y < radius || y > TABLE_HEIGHT - radius) {
    return false
  }
  const minDistSq = (radius * 2 + 0.5) ** 2
  for (const ball of balls) {
    if (ball.pocketed || ball.number === ignoreBallNumber) continue
    const dx = ball.x - x
    const dy = ball.y - y
    if (dx * dx + dy * dy < minDistSq) return false
  }
  return true
}

/**
 * Find a valid non-overlapping cue ball reset position, starting from the head spot.
 */
export function findCueBallResetSpot(balls: readonly BallState[]): { x: number; y: number } {
  const candidates: Array<{ x: number; y: number }> = [
    { x: HEAD_SPOT_X, y: HEAD_SPOT_Y },
  ]
  for (let r = 18; r <= 240; r += 18) {
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2
      candidates.push({
        x: HEAD_SPOT_X + Math.cos(a) * r,
        y: HEAD_SPOT_Y + Math.sin(a) * r,
      })
    }
  }
  for (const c of candidates) {
    const cx = Math.min(TABLE_WIDTH - BALL_RADIUS - 6, Math.max(BALL_RADIUS + 6, c.x))
    const cy = Math.min(TABLE_HEIGHT - BALL_RADIUS - 6, Math.max(BALL_RADIUS + 6, c.y))
    if (isSpotClear(balls, cx, cy, BALL_RADIUS, 0)) {
      return { x: cx, y: cy }
    }
  }
  return { x: HEAD_SPOT_X, y: HEAD_SPOT_Y }
}

/**
 * Manually reposition the cue ball while ball-in-hand is active.
 * Rejects invalid coordinates, moving states, finished games, or overlaps without mutating input.
 */
export function placeCueBall(state: PoolState, x: number, y: number): PoolState {
  if (!state || state.phase !== 'aiming' || !state.ballInHand) return state
  if (!Number.isFinite(x) || !Number.isFinite(y)) return state

  const cx = Math.min(TABLE_WIDTH - BALL_RADIUS - 4, Math.max(BALL_RADIUS + 4, x))
  const cy = Math.min(TABLE_HEIGHT - BALL_RADIUS - 4, Math.max(BALL_RADIUS + 4, y))
  if (!isSpotClear(state.balls, cx, cy, BALL_RADIUS, 0)) return state

  // Prevent placing inside a pocket capture zone
  for (const p of POCKETS) {
    if (Math.hypot(cx - p.x, cy - p.y) <= p.radius + 4) return state
  }

  const next = cloneState(state)
  const cue = getCueBall(next.balls)
  if (!cue) return state
  cue.x = cx
  cue.y = cy
  cue.vx = 0
  cue.vy = 0
  cue.pocketed = false
  return next
}

/**
 * Take a shot by striking the cue ball at `angleRad` with normalized `power` ∈ (0, 1].
 * Invalid inputs (non-finite angle/power, non-positive power, balls still rolling, finished game)
 * safely return the original `state` unchanged.
 */
export function shoot(state: PoolState, angleRad: number, power: number): PoolState {
  if (!state || state.phase !== 'aiming') return state
  if (isAnyBallMoving(state.balls)) return state
  if (!Number.isFinite(angleRad) || !Number.isFinite(power)) return state
  if (power <= 0) return state

  const cue = getCueBall(state.balls)
  if (!cue || cue.pocketed) return state

  const clampedPower = Math.min(1, Math.max(MIN_SHOT_POWER, power))
  const speed = clampedPower * MAX_SHOT_SPEED

  const next = cloneState(state)
  const nextCue = getCueBall(next.balls)!
  nextCue.vx = Math.cos(angleRad) * speed
  nextCue.vy = Math.sin(angleRad) * speed

  next.phase = 'rolling'
  next.ballInHand = false
  next.firstHitBall = null
  next.shotPocketed = []
  next.shotScratched = false
  next.events = []
  next.shotCount += 1
  next.notice = 'shot_in_progress'
  return next
}

function isNearPocketMouth(ball: BallState): boolean {
  for (const p of POCKETS) {
    if (Math.hypot(ball.x - p.x, ball.y - p.y) < p.jawHalfWidth) {
      return true
    }
  }
  return false
}

function resolveBallCollision(a: BallState, b: BallState, events: PoolEvent[], recordHit: (other: number) => void): void {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const minDist = a.radius + b.radius
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist) return

  let nx = 1
  let ny = 0
  let dist = Math.sqrt(distSq)
  if (dist > 1e-8) {
    nx = dx / dist
    ny = dy / dist
  } else {
    dist = 0
  }

  // Separate overlapping balls symmetrically so they never stick.
  const overlap = minDist - dist
  const half = overlap * 0.5
  a.x -= nx * half
  a.y -= ny * half
  b.x += nx * half
  b.y += ny * half

  const rvx = b.vx - a.vx
  const rvy = b.vy - a.vy
  const velAlongNormal = rvx * nx + rvy * ny
  if (velAlongNormal >= 0) return

  const impulse = -((1 + BALL_RESTITUTION) * velAlongNormal) * 0.5
  a.vx -= impulse * nx
  a.vy -= impulse * ny
  b.vx += impulse * nx
  b.vy += impulse * ny

  if (a.number === 0) recordHit(b.number)
  else if (b.number === 0) recordHit(a.number)

  const intensity = Math.min(1, Math.abs(impulse) / MAX_SHOT_SPEED)
  if (intensity > 0.015) {
    events.push({
      kind: 'ball-hit',
      ballNumber: a.number,
      otherBallNumber: b.number,
      intensity,
    })
  }
}

function resolveRailBounce(ball: BallState, events: PoolEvent[]): void {
  const r = ball.radius
  const nearMouth = isNearPocketMouth(ball)
  if (nearMouth) return

  let bounced = false
  let impactSpeed = 0

  if (ball.x - r < 0) {
    ball.x = r
    if (ball.vx < 0) {
      impactSpeed = Math.max(impactSpeed, Math.abs(ball.vx))
      ball.vx = -ball.vx * CUSHION_RESTITUTION
      bounced = true
    }
  } else if (ball.x + r > TABLE_WIDTH) {
    ball.x = TABLE_WIDTH - r
    if (ball.vx > 0) {
      impactSpeed = Math.max(impactSpeed, Math.abs(ball.vx))
      ball.vx = -ball.vx * CUSHION_RESTITUTION
      bounced = true
    }
  }

  if (ball.y - r < 0) {
    ball.y = r
    if (ball.vy < 0) {
      impactSpeed = Math.max(impactSpeed, Math.abs(ball.vy))
      ball.vy = -ball.vy * CUSHION_RESTITUTION
      bounced = true
    }
  } else if (ball.y + r > TABLE_HEIGHT) {
    ball.y = TABLE_HEIGHT - r
    if (ball.vy > 0) {
      impactSpeed = Math.max(impactSpeed, Math.abs(ball.vy))
      ball.vy = -ball.vy * CUSHION_RESTITUTION
      bounced = true
    }
  }

  if (bounced && impactSpeed > 18) {
    events.push({
      kind: 'rail-hit',
      ballNumber: ball.number,
      intensity: Math.min(1, impactSpeed / MAX_SHOT_SPEED),
    })
  }
}

function applyFriction(ball: BallState, dtSec: number): void {
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed <= MIN_SPEED_STOP) {
    ball.vx = 0
    ball.vy = 0
    return
  }
  const drop = FRICTION_DECEL * dtSec
  if (speed - drop <= MIN_SPEED_STOP) {
    ball.vx = 0
    ball.vy = 0
    return
  }
  const scale = (speed - drop) / speed
  ball.vx *= scale
  ball.vy *= scale
}

function checkPocketCapture(ball: BallState): PocketSpec | null {
  for (const p of POCKETS) {
    const dist = Math.hypot(ball.x - p.x, ball.y - p.y)
    if (dist <= p.radius) {
      return p
    }
  }
  return null
}

function finalizeShot(state: PoolState): void {
  const shooter = state.currentPlayer
  const opp = getOpponent(shooter)
  const shooterGroup = state.playerGroups[shooter]
  const objectPocketed = state.shotPocketed.filter((n) => n !== 0)
  const pottedEight = objectPocketed.includes(8)
  const nonEightPocketed = objectPocketed.filter((n) => n !== 8)

  // Determine whether current shooter committed a foul.
  let foul: ShotSummary['foul'] = 'none'
  if (state.shotScratched) {
    foul = 'scratch'
  } else if (state.firstHitBall === null) {
    foul = 'no-hit'
  } else if (shooterGroup !== null) {
    const remainingOwnBefore = remainingGroupBalls(state.balls, shooterGroup) + nonEightPocketed.filter((n) => isGroupBall(n, shooterGroup)).length
    const hitGroup = getBallGroup(state.firstHitBall)
    if (remainingOwnBefore > 0) {
      if (hitGroup !== shooterGroup) {
        foul = hitGroup === 'eight' ? 'early-eight' : 'wrong-ball'
      }
    } else if (hitGroup !== 'eight') {
      foul = 'wrong-ball'
    }
  } else if (state.firstHitBall === 8) {
    // Table is open — hitting 8-ball first is a foul
    foul = 'early-eight'
  }

  // Handle 8-ball pocketed (end of match).
  if (pottedEight) {
    const ownLeftAfter = shooterGroup ? remainingGroupBalls(state.balls, shooterGroup) : 1
    const legalEight = shooterGroup !== null && ownLeftAfter === 0 && foul === 'none'

    if (legalEight) {
      state.winner = shooter
      state.winReason = 'eight-ball'
      state.notice = 'win_eight_ball'
    } else {
      state.winner = opp
      if (state.shotScratched) {
        state.winReason = 'scratch-eight'
        state.notice = 'loss_scratch_eight'
      } else if (foul !== 'none' && shooterGroup !== null && ownLeftAfter === 0) {
        state.winReason = 'foul-eight'
        state.notice = 'loss_foul_eight'
      } else {
        state.winReason = 'early-eight'
        state.notice = 'loss_early_eight'
      }
    }
    state.phase = 'finished'
    state.isBreakShot = false
    state.ballInHand = false
    if (foul !== 'none') state.fouls[shooter] += 1
    state.lastShot = {
      shooter,
      pocketed: [...state.shotPocketed],
      firstHitBall: state.firstHitBall,
      foul,
      assignedGroup: null,
      keptTurn: false,
      notice: state.notice,
    }
    return
  }

  // Group assignment on first legal non-8 ball pocketed while table is open.
  let assignedGroup: TargetGroup | null = null
  if (shooterGroup === null && nonEightPocketed.length > 0 && foul === 'none') {
    const firstNonEight = nonEightPocketed[0]
    const g = getBallGroup(firstNonEight)
    if (g === 'solid' || g === 'stripe') {
      assignedGroup = g
      state.playerGroups[shooter] = g
      state.playerGroups[opp] = g === 'solid' ? 'stripe' : 'solid'
    }
  }

  const effectiveShooterGroup = state.playerGroups[shooter]
  const pottedOwn =
    effectiveShooterGroup !== null
      ? nonEightPocketed.some((n) => isGroupBall(n, effectiveShooterGroup))
      : nonEightPocketed.length > 0

  const keptTurn = foul === 'none' && pottedOwn

  if (foul !== 'none') {
    state.fouls[shooter] += 1
    state.turnStreak = 0
  } else if (keptTurn) {
    state.turnStreak += 1
    if (state.turnStreak > state.maxStreak) state.maxStreak = state.turnStreak
  } else {
    state.turnStreak = 0
  }

  // Cue ball scratch recovery -> reset cue ball safely & give opponent ball-in-hand.
  if (state.shotScratched) {
    const cue = getCueBall(state.balls)
    if (cue) {
      const spot = findCueBallResetSpot(state.balls)
      cue.x = spot.x
      cue.y = spot.y
      cue.vx = 0
      cue.vy = 0
      cue.pocketed = false
    }
    state.ballInHand = true
  } else if (foul !== 'none') {
    state.ballInHand = true
  } else {
    state.ballInHand = false
  }

  if (keptTurn) {
    state.currentPlayer = shooter
    if (assignedGroup === 'solid') state.notice = 'group_assigned_solid'
    else if (assignedGroup === 'stripe') state.notice = 'group_assigned_stripe'
    else state.notice = 'pocketed_keep_turn'
  } else {
    state.currentPlayer = opp
    if (foul === 'scratch') state.notice = 'foul_scratch'
    else if (foul === 'no-hit') state.notice = 'foul_no_hit'
    else if (foul === 'early-eight') state.notice = 'foul_early_eight'
    else if (foul === 'wrong-ball') state.notice = 'foul_wrong_ball'
    else state.notice = 'turn_switch'
  }

  state.phase = 'aiming'
  state.isBreakShot = false
  state.lastShot = {
    shooter,
    pocketed: [...state.shotPocketed],
    firstHitBall: state.firstHitBall,
    foul,
    assignedGroup,
    keptTurn,
    notice: state.notice,
  }
}

/**
 * Advance simulation by a positive safe integer number of fixed ticks.
 * Invalid `steps` (non-integer, NaN, Infinity, <= 0) return `state` unchanged without mutation.
 */
export function stepGame(state: PoolState, steps: number = 1): PoolState {
  if (!state) return state
  if (!Number.isInteger(steps) || steps <= 0 || !Number.isSafeInteger(steps)) {
    return state
  }
  if (state.phase !== 'rolling') {
    return state
  }

  const next = cloneState(state)
  const stepEvents: PoolEvent[] = []
  const dtSec = FIXED_STEP_MS / 1000
  const subDt = dtSec / PHYSICS_SUBSTEPS

  const recordHit = (otherNumber: number) => {
    if (next.firstHitBall === null && otherNumber !== 0) {
      next.firstHitBall = otherNumber
    }
  }

  for (let s = 0; s < steps; s += 1) {
    if (next.phase !== 'rolling') break

    for (let sub = 0; sub < PHYSICS_SUBSTEPS; sub += 1) {
      // 1) Integrate positions
      for (const ball of next.balls) {
        if (ball.pocketed) continue
        ball.x += ball.vx * subDt
        ball.y += ball.vy * subDt
      }

      // 2) Ball-to-ball elastic collisions
      const n = next.balls.length
      for (let i = 0; i < n; i += 1) {
        const a = next.balls[i]
        if (a.pocketed) continue
        for (let j = i + 1; j < n; j += 1) {
          const b = next.balls[j]
          if (b.pocketed) continue
          resolveBallCollision(a, b, stepEvents, recordHit)
        }
      }

      // 3) Check pocket capture first, then rail bounce for non-mouth collisions
      for (const ball of next.balls) {
        if (ball.pocketed) continue
        const pocket = checkPocketCapture(ball)
        if (pocket) {
          ball.pocketed = true
          ball.vx = 0
          ball.vy = 0
          if (ball.number === 0) {
            next.shotScratched = true
            stepEvents.push({ kind: 'scratch', ballNumber: 0, intensity: 0.9 })
          } else {
            next.shotPocketed.push(ball.number)
            stepEvents.push({ kind: 'pocket', ballNumber: ball.number, intensity: 0.85 })
          }
          continue
        }
        resolveRailBounce(ball, stepEvents)
        // Hard safety clamp in case a ball slipped near a pocket mouth away from capture center
        if (ball.x < ball.radius - 10) {
          ball.x = ball.radius
          ball.vx = Math.abs(ball.vx) * CUSHION_RESTITUTION
        } else if (ball.x > TABLE_WIDTH - ball.radius + 10) {
          ball.x = TABLE_WIDTH - ball.radius
          ball.vx = -Math.abs(ball.vx) * CUSHION_RESTITUTION
        }
        if (ball.y < ball.radius - 10) {
          ball.y = ball.radius
          ball.vy = Math.abs(ball.vy) * CUSHION_RESTITUTION
        } else if (ball.y > TABLE_HEIGHT - ball.radius + 10) {
          ball.y = TABLE_HEIGHT - ball.radius
          ball.vy = -Math.abs(ball.vy) * CUSHION_RESTITUTION
        }
      }

      // 4) Rolling friction decay
      for (const ball of next.balls) {
        if (ball.pocketed) continue
        applyFriction(ball, subDt)
      }
    }

    next.tickCount += 1

    if (!isAnyBallMoving(next.balls)) {
      finalizeShot(next)
    }
  }

  // Keep only the latest batch of events (capped so long step calls stay lightweight)
  next.events = stepEvents.slice(-16)
  return next
}

/**
 * Compute an aiming guide ray from the cue ball along `angleRad`.
 * Returns null if cue ball is missing/pocketed or angle is non-finite.
 */
export function computeAimPreview(
  state: PoolState,
  angleRad: number,
  maxDistance: number = 1200,
): AimPreview | null {
  if (!state || !Number.isFinite(angleRad) || !Number.isFinite(maxDistance) || maxDistance <= 0) {
    return null
  }
  const cue = getCueBall(state.balls)
  if (!cue || cue.pocketed) return null

  const dx = Math.cos(angleRad)
  const dy = Math.sin(angleRad)

  let bestT = maxDistance
  let hitBall: BallState | null = null

  // Wall intersection (distance to rail centerlines accounting for ball radius)
  if (dx > 1e-8) {
    const t = (TABLE_WIDTH - cue.radius - cue.x) / dx
    if (t > 0 && t < bestT) bestT = t
  } else if (dx < -1e-8) {
    const t = (cue.radius - cue.x) / dx
    if (t > 0 && t < bestT) bestT = t
  }
  if (dy > 1e-8) {
    const t = (TABLE_HEIGHT - cue.radius - cue.y) / dy
    if (t > 0 && t < bestT) bestT = t
  } else if (dy < -1e-8) {
    const t = (cue.radius - cue.y) / dy
    if (t > 0 && t < bestT) bestT = t
  }

  // Ray-circle intersection for each active object ball (expanded radius = 2 * R)
  for (const b of state.balls) {
    if (b.pocketed || b.number === 0) continue
    const ocx = cue.x - b.x
    const ocy = cue.y - b.y
    const rSum = cue.radius + b.radius
    const proj = ocx * dx + ocy * dy
    const c = ocx * ocx + ocy * ocy - rSum * rSum
    const disc = proj * proj - c
    if (disc < 0) continue
    const t = -proj - Math.sqrt(disc)
    if (t > 0.001 && t < bestT) {
      bestT = t
      hitBall = b
    }
  }

  const hitX = cue.x + dx * bestT
  const hitY = cue.y + dy * bestT

  if (!hitBall) {
    return {
      originX: cue.x,
      originY: cue.y,
      hitX,
      hitY,
      dirX: dx,
      dirY: dy,
      hitType: 'rail',
      hitBallNumber: null,
      objectDirX: null,
      objectDirY: null,
      cueDeflectX: null,
      cueDeflectY: null,
      distance: bestT,
    }
  }

  const objDx = hitBall.x - hitX
  const objDy = hitBall.y - hitY
  const objLen = Math.hypot(objDx, objDy) || 1
  const nx = objDx / objLen
  const ny = objDy / objLen

  // Deflection tangent for the cue ball (90 degrees from contact normal in forward half-plane)
  const tx = -ny
  const ty = nx
  const dot = dx * tx + dy * ty
  const cueDeflectX = dot >= 0 ? tx : -tx
  const cueDeflectY = dot >= 0 ? ty : -ty

  return {
    originX: cue.x,
    originY: cue.y,
    hitX,
    hitY,
    dirX: dx,
    dirY: dy,
    hitType: 'ball',
    hitBallNumber: hitBall.number,
    objectDirX: nx,
    objectDirY: ny,
    cueDeflectX,
    cueDeflectY,
    distance: bestT,
  }
}

function segmentBlocked(
  balls: readonly BallState[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ignoreA: number,
  ignoreB: number,
): boolean {
  const vx = x2 - x1
  const vy = y2 - y1
  const lenSq = vx * vx + vy * vy
  if (lenSq < 1e-6) return false
  const minDistSq = (BALL_RADIUS * 2.02) ** 2
  for (const b of balls) {
    if (b.pocketed || b.number === ignoreA || b.number === ignoreB) continue
    const t = Math.max(0, Math.min(1, ((b.x - x1) * vx + (b.y - y1) * vy) / lenSq))
    const px = x1 + vx * t
    const py = y1 + vy * t
    const ddx = b.x - px
    const ddy = b.y - py
    if (ddx * ddx + ddy * ddy < minDistSq) return true
  }
  return false
}

/**
 * Determine legal target balls for the current player.
 */
export function getLegalTargetBalls(state: PoolState, player: PlayerId = state.currentPlayer): BallState[] {
  const group = state.playerGroups[player]
  if (group === null) {
    return state.balls.filter((b) => !b.pocketed && b.number !== 0 && b.number !== 8)
  }
  const own = state.balls.filter((b) => !b.pocketed && b.group === group)
  if (own.length > 0) return own
  return state.balls.filter((b) => !b.pocketed && b.number === 8)
}

/**
 * Pure AI shot selector: evaluates unobstructed ghost-ball angles toward pockets
 * and chooses the highest-scoring shot with subtle injectable RNG jitter.
 */
export function computeAiShot(state: PoolState, rng?: () => number): AiShotDecision | null {
  if (!state || state.phase !== 'aiming') return null
  const cue = getCueBall(state.balls)
  if (!cue || cue.pocketed) return null
  const rand = safeRng(rng)
  const targets = getLegalTargetBalls(state, state.currentPlayer)
  if (targets.length === 0) return null

  let bestScore = -Infinity
  let bestDecision: AiShotDecision | null = null

  for (const target of targets) {
    for (const pocket of POCKETS) {
      const toPocketX = pocket.x - target.x
      const toPocketY = pocket.y - target.y
      const pocketDist = Math.hypot(toPocketX, toPocketY)
      if (pocketDist < 1) continue
      const pnx = toPocketX / pocketDist
      const pny = toPocketY / pocketDist

      // Ghost ball position directly behind target ball along pocket line
      const ghostX = target.x - pnx * (BALL_RADIUS * 2)
      const ghostY = target.y - pny * (BALL_RADIUS * 2)
      if (
        ghostX < BALL_RADIUS ||
        ghostX > TABLE_WIDTH - BALL_RADIUS ||
        ghostY < BALL_RADIUS ||
        ghostY > TABLE_HEIGHT - BALL_RADIUS
      ) {
        continue
      }

      const cueToGhostX = ghostX - cue.x
      const cueToGhostY = ghostY - cue.y
      const cueDist = Math.hypot(cueToGhostX, cueToGhostY)
      if (cueDist < 1) continue
      const cnx = cueToGhostX / cueDist
      const cny = cueToGhostY / cueDist

      // Must strike from the front side (acute cut angle)
      const cutCos = cnx * pnx + cny * pny
      if (cutCos <= 0.25) continue

      const blockedCue = segmentBlocked(state.balls, cue.x, cue.y, ghostX, ghostY, 0, target.number)
      const blockedObj = segmentBlocked(state.balls, target.x, target.y, pocket.x, pocket.y, 0, target.number)

      const score =
        cutCos * 120 -
        pocketDist * 0.08 -
        cueDist * 0.05 -
        (blockedCue ? 180 : 0) -
        (blockedObj ? 180 : 0)

      if (score > bestScore) {
        bestScore = score
        const baseAngle = Math.atan2(cueToGhostY, cueToGhostX)
        const basePower = Math.min(0.92, Math.max(0.36, 0.32 + (cueDist + pocketDist) / 1500))
        bestDecision = {
          angle: baseAngle,
          power: basePower,
          targetBallNumber: target.number,
          pocketId: pocket.id,
        }
      }
    }
  }

  // Fallback: aim straight at the nearest legal target ball
  if (!bestDecision) {
    let nearest = targets[0]
    let minD = Infinity
    for (const t of targets) {
      const d = Math.hypot(t.x - cue.x, t.y - cue.y)
      if (d < minD) {
        minD = d
        nearest = t
      }
    }
    bestDecision = {
      angle: Math.atan2(nearest.y - cue.y, nearest.x - cue.x),
      power: 0.62,
      targetBallNumber: nearest.number,
      pocketId: null,
    }
  }

  // Break shot always packs a solid punch with slight natural spread
  if (state.isBreakShot) {
    const jitter = (rand() - 0.5) * 0.025
    return {
      angle: bestDecision.angle + jitter,
      power: 0.96,
      targetBallNumber: bestDecision.targetBallNumber,
      pocketId: bestDecision.pocketId,
    }
  }

  const angleJitter = (rand() - 0.5) * 0.045
  const powerJitter = (rand() - 0.5) * 0.08
  return {
    angle: bestDecision.angle + angleJitter,
    power: Math.min(0.98, Math.max(0.28, bestDecision.power + powerJitter)),
    targetBallNumber: bestDecision.targetBallNumber,
    pocketId: bestDecision.pocketId,
  }
}
