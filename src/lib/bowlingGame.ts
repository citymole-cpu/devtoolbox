/**
 * Pure frontend Ten-Pin Bowling game engine and 10-frame scoring state machine.
 * Zero DOM / network / persistence dependencies; supports injectable RNG.
 */

export type RngFn = () => number

export type GamePhase = 'aiming' | 'rolling' | 'settling' | 'finished'

export type GutterSide = 'none' | 'left' | 'right'

export type NoticeCode =
  | 'ready'
  | 'strike'
  | 'double'
  | 'turkey'
  | 'four_bagger'
  | 'spare'
  | 'gutter'
  | 'split'
  | 'open'
  | 'bonus_roll'
  | 'perfect_game'
  | 'game_over'

export type ScoreRating = 'perfect' | 'pro' | 'great' | 'good' | 'rookie'

export interface Vec2 {
  x: number
  y: number
}

export interface BowlingPin {
  id: number // 1..10 standard numbering
  row: number // 0 (front head pin) .. 3 (back row)
  col: number // position index within row
  homeX: number
  homeY: number
  x: number
  y: number
  vx: number
  vy: number
  rotation: number // radians
  angularVel: number
  standing: boolean
  /** True if the pin was already cleared before this roll started */
  swept: boolean
  /** 0 = upright, 1 = completely fallen flat */
  fallProgress: number
  /** True if knocked down during the current roll */
  knockedThisRoll: boolean
}

export interface BowlingBall {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  /** Visual roll phase (radians) */
  rollAngle: number
  /** Current spin (-1..1), negative hooks left, positive hooks right */
  spin: number
  /** Gutter state for the active roll */
  gutter: GutterSide
  /** True once the ball crosses the pin deck back wall */
  pastBackWall: boolean
  /** Visual sink scale when entering pin pit */
  pitScale: number
  /** Visual rotation angle of finger holes / emblem */
  spinVisualAngle: number
}

export interface AimSettings {
  /** Horizontal offset relative to LANE_CENTER_X, in [-MAX_START_OFFSET, MAX_START_OFFSET] */
  startXOffset: number
  /** Aim angle in radians (0 = straight up the lane, negative = left, positive = right) */
  angle: number
  /** Shot power in [MIN_POWER, MAX_POWER] */
  power: number
  /** Lateral hook spin in [-1, 1] (negative hooks left, positive hooks right) */
  spin: number
}

export interface FrameSummary {
  /** 1..10 */
  frameNumber: number
  /** Raw pin counts rolled in this frame (1..3 entries) */
  rolls: number[]
  /** Display symbols for each roll box, e.g. ['X'], ['7', '/'], ['-', '8'], ['X', 'X', '9'] */
  symbols: string[]
  /** Incremental frame score, or null if waiting for bonus roll(s) */
  frameScore: number | null
  /** Cumulative score through this frame, or null if pending */
  cumulativeScore: number | null
  /** Whether the frame has no more rolls to play */
  complete: boolean
  isStrike: boolean
  isSpare: boolean
}

export type BowlingEvent =
  | { type: 'roll_start'; frame: number; rollInFrame: number }
  | { type: 'gutter'; side: 'left' | 'right' }
  | { type: 'pin_hit'; pinId: number; speed: number }
  | { type: 'pin_chain_hit'; pinA: number; pinB: number; speed: number }
  | { type: 'strike'; consecutive: number; frame: number }
  | { type: 'spare'; frame: number }
  | { type: 'split'; frame: number }
  | { type: 'open'; frame: number; pins: number }
  | { type: 'game_over'; totalScore: number; strikes: number; spares: number; gutters: number }

export interface BowlingState {
  phase: GamePhase
  /** Complete list of finalized roll pin counts across the game */
  rolls: number[]
  /** Computed 10-frame scoreboard */
  frames: FrameSummary[]
  /** Current active frame (1..10) */
  currentFrame: number
  /** Current roll index within the active frame (1..3) */
  rollInFrame: number
  /** Running confirmed score */
  totalScore: number
  /** Maximum mathematically achievable score from current rolls */
  maxPossibleScore: number
  /** Current consecutive strikes streak */
  consecutiveStrikes: number
  /** Stats */
  totalStrikes: number
  totalSpares: number
  totalGutters: number
  /** Active lane entities */
  ball: BowlingBall
  pins: BowlingPin[]
  aim: AimSettings
  /** Standing pin IDs at the start of the active roll */
  standingAtRollStart: number[]
  /** Number of pins knocked down in the most recent finalized roll */
  lastRollKnocked: number
  /** Number of ticks elapsed in current roll */
  rollTicks: number
  /** Remaining settle ticks after ball enters pit */
  settleTicks: number
  /** Last status callout code */
  notice: NoticeCode
  /** Monotonic version counter incremented on each meaningful event */
  noticeSeq: number
  /** Events emitted by the latest operation */
  pendingEvents: BowlingEvent[]
}

export interface AimPreviewPoint {
  x: number
  y: number
  inGutter: boolean
}

// ---------------------------------------------------------------------------
// Lane Geometry & Physics Constants
// ---------------------------------------------------------------------------

export const LANE_VIEW_WIDTH = 440
export const LANE_VIEW_HEIGHT = 760

export const LANE_CENTER_X = LANE_VIEW_WIDTH / 2 // 220
export const LANE_WIDTH = 224
export const LANE_LEFT = LANE_CENTER_X - LANE_WIDTH / 2 // 108
export const LANE_RIGHT = LANE_CENTER_X + LANE_WIDTH / 2 // 332

export const GUTTER_WIDTH = 40
export const GUTTER_LEFT_OUTER = LANE_LEFT - GUTTER_WIDTH // 68
export const GUTTER_RIGHT_OUTER = LANE_RIGHT + GUTTER_WIDTH // 372
export const GUTTER_LEFT_CENTER = LANE_LEFT - GUTTER_WIDTH / 2 // 88
export const GUTTER_RIGHT_CENTER = LANE_RIGHT + GUTTER_WIDTH / 2 // 352

export const FOUL_LINE_Y = 626
export const BALL_START_Y = 646
export const BACK_WALL_Y = 64
export const PIN_DECK_TOP_Y = 58
export const PIN_DECK_BOTTOM_Y = 212
export const HEAD_PIN_Y = 176
export const OIL_END_Y = 395

export const BALL_RADIUS = 13.5
export const PIN_RADIUS = 8.5
export const PIN_COL_SPACING = 34
export const PIN_ROW_SPACING = 30

export const MAX_START_OFFSET = 88
export const MAX_AIM_ANGLE = 0.36 // radians (~20.6 deg)
export const MIN_POWER = 0.28
export const MAX_POWER = 1.0
export const DEFAULT_POWER = 0.78

export const MIN_BALL_SPEED = 290 // px/s
export const MAX_BALL_SPEED = 780 // px/s
export const HOOK_ACCEL_OIL = 42 // subtle curve while on oil
export const HOOK_ACCEL_DRY = 235 // stronger hook on backend dry zone
export const LANE_DRAG_PER_SEC = 0.08 // gentle friction so ball carries speed
export const PIN_DRAG_PER_SEC = 2.6
export const PIN_KNOCK_SPEED_THRESHOLD = 42 // speed needed to tip a standing pin
export const BALL_MASS = 11.5
export const PIN_MASS = 1.0

export const FIXED_STEP_MS = 1000 / 60
const SUBSTEPS = 4
const MAX_ROLL_TICKS = 300 // 5.0 seconds hard cap
const SETTLE_TICKS_AFTER_BACK = 46 // ~0.77s for pins to finish scattering
const GUTTER_TRIGGER_MARGIN = 2

/** Standard 10-pin equilateral triangle layout (1 = head pin, 7..10 = back row) */
export const PIN_LAYOUT: ReadonlyArray<{ id: number; row: number; col: number; x: number; y: number }> = (() => {
  const layout: Array<{ id: number; row: number; col: number; x: number; y: number }> = []
  let id = 1
  for (let row = 0; row < 4; row++) {
    const count = row + 1
    const startX = LANE_CENTER_X - ((count - 1) * PIN_COL_SPACING) / 2
    const y = HEAD_PIN_Y - row * PIN_ROW_SPACING
    for (let col = 0; col < count; col++) {
      layout.push({
        id,
        row,
        col,
        x: startX + col * PIN_COL_SPACING,
        y,
      })
      id++
    }
  }
  return layout
})()

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

function clamp(v: number, min: number, max: number): number {
  if (v < min) return min
  if (v > max) return max
  return v
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function safeRng(rng?: RngFn): number {
  if (typeof rng !== 'function') return Math.random()
  const raw = rng()
  if (!isFiniteNumber(raw)) return 0.5
  return clamp(raw, 0, 1)
}

export function createSeededRng(seed: number): RngFn {
  let state = (Math.floor(isFiniteNumber(seed) ? seed : 1) >>> 0) || 1
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
}

export function createFreshPins(): BowlingPin[] {
  return PIN_LAYOUT.map(spec => ({
    id: spec.id,
    row: spec.row,
    col: spec.col,
    homeX: spec.x,
    homeY: spec.y,
    x: spec.x,
    y: spec.y,
    vx: 0,
    vy: 0,
    rotation: 0,
    angularVel: 0,
    standing: true,
    swept: false,
    fallProgress: 0,
    knockedThisRoll: false,
  }))
}

function clonePin(p: BowlingPin): BowlingPin {
  return { ...p }
}

function cloneBall(b: BowlingBall): BowlingBall {
  return { ...b }
}

function cloneAim(a: AimSettings): AimSettings {
  return { ...a }
}

function createBallAtAim(aim: AimSettings): BowlingBall {
  return {
    x: LANE_CENTER_X + clamp(aim.startXOffset, -MAX_START_OFFSET, MAX_START_OFFSET),
    y: BALL_START_Y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    rollAngle: 0,
    spin: clamp(aim.spin, -1, 1),
    gutter: 'none',
    pastBackWall: false,
    pitScale: 1,
    spinVisualAngle: 0,
  }
}

// ---------------------------------------------------------------------------
// Ten-Pin Bowling Scoring (Pure Official Rules)
// ---------------------------------------------------------------------------

function normalizeRolls(rawRolls: readonly number[]): number[] {
  const clean: number[] = []
  for (const r of rawRolls) {
    if (!isFiniteNumber(r)) continue
    clean.push(clamp(Math.round(r), 0, 10))
  }
  return clean
}

function symbolForFirst(pins: number): string {
  if (pins === 10) return 'X'
  if (pins === 0) return '-'
  return String(pins)
}

function symbolForSecond(first: number, second: number): string {
  if (first + second === 10) return '/'
  if (second === 0) return '-'
  return String(second)
}

/**
 * Computes the complete 10-frame scoreboard from a sequence of roll pin counts.
 * Handles strikes (X), spares (/), open frames, and all 10th-frame bonus combinations.
 */
export function computeScoreboard(rawRolls: readonly number[]): FrameSummary[] {
  const rolls = normalizeRolls(rawRolls)
  const frames: FrameSummary[] = []
  let idx = 0
  let cumulative = 0
  let cumulativeValid = true

  for (let f = 1; f <= 10; f++) {
    const r0 = rolls[idx]
    const r1 = rolls[idx + 1]
    const r2 = rolls[idx + 2]

    if (f < 10) {
      if (r0 === undefined) {
        frames.push({
          frameNumber: f,
          rolls: [],
          symbols: [],
          frameScore: null,
          cumulativeScore: null,
          complete: false,
          isStrike: false,
          isSpare: false,
        })
        continue
      }

      if (r0 === 10) {
        // Strike
        const hasBonus = r1 !== undefined && r2 !== undefined
        const score = hasBonus ? 10 + r1 + r2 : null
        if (score !== null && cumulativeValid) {
          cumulative += score
        } else if (score === null) {
          cumulativeValid = false
        }
        frames.push({
          frameNumber: f,
          rolls: [10],
          symbols: ['X'],
          frameScore: score,
          cumulativeScore: score !== null && cumulativeValid ? cumulative : null,
          complete: true,
          isStrike: true,
          isSpare: false,
        })
        idx += 1
        continue
      }

      if (r1 === undefined) {
        frames.push({
          frameNumber: f,
          rolls: [r0],
          symbols: [symbolForFirst(r0)],
          frameScore: null,
          cumulativeScore: null,
          complete: false,
          isStrike: false,
          isSpare: false,
        })
        idx += 1
        continue
      }

      const second = clamp(r1, 0, 10 - r0)
      const isSpare = r0 + second === 10
      let score: number | null
      if (isSpare) {
        score = r2 !== undefined ? 10 + r2 : null
      } else {
        score = r0 + second
      }

      if (score !== null && cumulativeValid) {
        cumulative += score
      } else if (score === null) {
        cumulativeValid = false
      }

      frames.push({
        frameNumber: f,
        rolls: [r0, second],
        symbols: [symbolForFirst(r0), symbolForSecond(r0, second)],
        frameScore: score,
        cumulativeScore: score !== null && cumulativeValid ? cumulative : null,
        complete: true,
        isStrike: false,
        isSpare,
      })
      idx += 2
    } else {
      // 10th frame (up to 3 rolls)
      if (r0 === undefined) {
        frames.push({
          frameNumber: 10,
          rolls: [],
          symbols: [],
          frameScore: null,
          cumulativeScore: null,
          complete: false,
          isStrike: false,
          isSpare: false,
        })
        continue
      }

      const symbols: string[] = [symbolForFirst(r0)]
      const frameRolls: number[] = [r0]
      let complete = false
      let isStrike = r0 === 10
      let isSpare = false

      if (r1 !== undefined) {
        if (r0 === 10) {
          const v1 = clamp(r1, 0, 10)
          frameRolls.push(v1)
          symbols.push(symbolForFirst(v1))
          if (r2 !== undefined) {
            const v2 = v1 === 10 ? clamp(r2, 0, 10) : clamp(r2, 0, 10 - v1)
            frameRolls.push(v2)
            symbols.push(v1 === 10 ? symbolForFirst(v2) : symbolForSecond(v1, v2))
            complete = true
          }
        } else {
          const v1 = clamp(r1, 0, 10 - r0)
          frameRolls.push(v1)
          isSpare = r0 + v1 === 10
          symbols.push(symbolForSecond(r0, v1))
          if (isSpare) {
            if (r2 !== undefined) {
              const v2 = clamp(r2, 0, 10)
              frameRolls.push(v2)
              symbols.push(symbolForFirst(v2))
              complete = true
            }
          } else {
            complete = true
          }
        }
      }

      const score = complete ? frameRolls.reduce((a, b) => a + b, 0) : null
      if (score !== null && cumulativeValid) {
        cumulative += score
      } else if (score === null) {
        cumulativeValid = false
      }

      frames.push({
        frameNumber: 10,
        rolls: frameRolls,
        symbols,
        frameScore: score,
        cumulativeScore: score !== null && cumulativeValid ? cumulative : null,
        complete,
        isStrike,
        isSpare,
      })
    }
  }

  return frames
}

export function getConfirmedScore(frames: readonly FrameSummary[]): number {
  let latest = 0
  for (const frame of frames) {
    if (frame.cumulativeScore !== null) {
      latest = frame.cumulativeScore
    }
  }
  return latest
}

/**
 * Determines which frame (1..10), roll within that frame (1..3), and whether the game is finished.
 */
export function getRollCursor(rolls: readonly number[]): {
  frame: number
  rollInFrame: number
  finished: boolean
  needsFullRack: boolean
} {
  const frames = computeScoreboard(rolls)
  const frame10 = frames[9]
  if (frame10.complete) {
    return { frame: 10, rollInFrame: frame10.rolls.length, finished: true, needsFullRack: false }
  }

  for (const frame of frames) {
    if (!frame.complete) {
      const rollInFrame = frame.rolls.length + 1
      let needsFullRack = rollInFrame === 1
      if (frame.frameNumber === 10 && rollInFrame > 1) {
        const r0 = frame.rolls[0]
        const r1 = frame.rolls[1]
        if (rollInFrame === 2) {
          needsFullRack = r0 === 10
        } else if (rollInFrame === 3) {
          needsFullRack = r0 === 10 ? r1 === 10 : r0 + r1 === 10
        }
      }
      return {
        frame: frame.frameNumber,
        rollInFrame,
        finished: false,
        needsFullRack,
      }
    }
  }

  return { frame: 10, rollInFrame: 3, finished: true, needsFullRack: false }
}

/**
 * Computes the maximum score achievable from the current roll history
 * assuming every remaining possible shot knocks down all available pins.
 */
export function computeMaxPossibleScore(rawRolls: readonly number[]): number {
  const rolls = normalizeRolls(rawRolls)
  let sim = [...rolls]
  let guard = 0
  while (guard < 25) {
    guard++
    const cursor = getRollCursor(sim)
    if (cursor.finished) break
    if (cursor.needsFullRack) {
      sim.push(10)
    } else {
      const frames = computeScoreboard(sim)
      const active = frames[cursor.frame - 1]
      const prev = active.rolls[active.rolls.length - 1] ?? 0
      sim.push(clamp(10 - prev, 0, 10))
    }
  }
  return getConfirmedScore(computeScoreboard(sim))
}

export function getScoreRating(score: number): ScoreRating {
  const safe = isFiniteNumber(score) ? score : 0
  if (safe >= 300) return 'perfect'
  if (safe >= 220) return 'pro'
  if (safe >= 160) return 'great'
  if (safe >= 100) return 'good'
  return 'rookie'
}

/**
 * Classic bowling split detection:
 * Occurs on roll 1 when head pin (#1) is down, at least 2 pins remain standing,
 * and the standing pins are not all connected as a single tight adjacent group.
 */
export function isSplitFormation(pins: readonly BowlingPin[]): boolean {
  const standing = pins.filter(p => p.standing)
  if (standing.length < 2) return false
  if (standing.some(p => p.id === 1)) return false

  // BFS connectivity check: two pins are "adjacent" if their center-to-center distance <= 1.25 * spacing
  const thresholdSq = (PIN_COL_SPACING * 1.25) ** 2
  const visited = new Set<number>([standing[0].id])
  const queue: BowlingPin[] = [standing[0]]

  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const other of standing) {
      if (visited.has(other.id)) continue
      const dx = cur.homeX - other.homeX
      const dy = cur.homeY - other.homeY
      if (dx * dx + dy * dy <= thresholdSq) {
        visited.add(other.id)
        queue.push(other)
      }
    }
  }

  return visited.size < standing.length
}

// ---------------------------------------------------------------------------
// State Creation & Aim Controls
// ---------------------------------------------------------------------------

export function createGame(): BowlingState {
  const aim: AimSettings = {
    startXOffset: 0,
    angle: 0,
    power: DEFAULT_POWER,
    spin: 0,
  }
  const pins = createFreshPins()
  const rolls: number[] = []
  const frames = computeScoreboard(rolls)

  return {
    phase: 'aiming',
    rolls,
    frames,
    currentFrame: 1,
    rollInFrame: 1,
    totalScore: 0,
    maxPossibleScore: 300,
    consecutiveStrikes: 0,
    totalStrikes: 0,
    totalSpares: 0,
    totalGutters: 0,
    ball: createBallAtAim(aim),
    pins,
    aim,
    standingAtRollStart: pins.map(p => p.id),
    lastRollKnocked: 0,
    rollTicks: 0,
    settleTicks: 0,
    notice: 'ready',
    noticeSeq: 0,
    pendingEvents: [],
  }
}

export function restartGame(): BowlingState {
  return createGame()
}

export function setAim(
  state: BowlingState,
  patch: Partial<AimSettings>,
): BowlingState {
  if (state.phase !== 'aiming') return state
  if (!patch || typeof patch !== 'object') return state

  const nextAim = cloneAim(state.aim)
  let validChange = false

  if ('startXOffset' in patch && patch.startXOffset !== undefined) {
    if (!isFiniteNumber(patch.startXOffset)) return state
    nextAim.startXOffset = clamp(patch.startXOffset, -MAX_START_OFFSET, MAX_START_OFFSET)
    validChange = true
  }
  if ('angle' in patch && patch.angle !== undefined) {
    if (!isFiniteNumber(patch.angle)) return state
    nextAim.angle = clamp(patch.angle, -MAX_AIM_ANGLE, MAX_AIM_ANGLE)
    validChange = true
  }
  if ('power' in patch && patch.power !== undefined) {
    if (!isFiniteNumber(patch.power)) return state
    nextAim.power = clamp(patch.power, MIN_POWER, MAX_POWER)
    validChange = true
  }
  if ('spin' in patch && patch.spin !== undefined) {
    if (!isFiniteNumber(patch.spin)) return state
    nextAim.spin = clamp(patch.spin, -1, 1)
    validChange = true
  }

  if (!validChange) return state

  return {
    ...state,
    aim: nextAim,
    ball: createBallAtAim(nextAim),
    pendingEvents: [],
  }
}

export interface RollParams {
  startXOffset?: number
  angle?: number
  power?: number
  spin?: number
}

/**
 * Releases the bowling ball down the lane.
 * Rejects invalid/non-finite parameters or calls outside the 'aiming' phase without mutating state.
 */
export function rollBall(
  state: BowlingState,
  params?: RollParams,
): BowlingState {
  if (state.phase !== 'aiming') return state

  let startXOffset = state.aim.startXOffset
  let angle = state.aim.angle
  let power = state.aim.power
  let spin = state.aim.spin

  if (params !== undefined) {
    if (params === null || typeof params !== 'object') return state
    if (params.startXOffset !== undefined) {
      if (!isFiniteNumber(params.startXOffset)) return state
      startXOffset = clamp(params.startXOffset, -MAX_START_OFFSET, MAX_START_OFFSET)
    }
    if (params.angle !== undefined) {
      if (!isFiniteNumber(params.angle)) return state
      angle = clamp(params.angle, -MAX_AIM_ANGLE, MAX_AIM_ANGLE)
    }
    if (params.power !== undefined) {
      if (!isFiniteNumber(params.power)) return state
      power = clamp(params.power, MIN_POWER, MAX_POWER)
    }
    if (params.spin !== undefined) {
      if (!isFiniteNumber(params.spin)) return state
      spin = clamp(params.spin, -1, 1)
    }
  }

  if (
    !isFiniteNumber(startXOffset) ||
    !isFiniteNumber(angle) ||
    !isFiniteNumber(power) ||
    !isFiniteNumber(spin)
  ) {
    return state
  }

  const speed = MIN_BALL_SPEED + power * (MAX_BALL_SPEED - MIN_BALL_SPEED)
  const vx = Math.sin(angle) * speed
  const vy = -Math.cos(angle) * speed

  const nextAim: AimSettings = { startXOffset, angle, power, spin }
  const ball: BowlingBall = {
    x: LANE_CENTER_X + startXOffset,
    y: BALL_START_Y,
    vx,
    vy,
    radius: BALL_RADIUS,
    rollAngle: 0,
    spin,
    gutter: 'none',
    pastBackWall: false,
    pitScale: 1,
    spinVisualAngle: 0,
  }

  const standingAtRollStart = state.pins.filter(p => p.standing).map(p => p.id)

  return {
    ...state,
    phase: 'rolling',
    aim: nextAim,
    ball,
    pins: state.pins.map(p => ({ ...clonePin(p), knockedThisRoll: false })),
    standingAtRollStart,
    rollTicks: 0,
    settleTicks: 0,
    pendingEvents: [{ type: 'roll_start', frame: state.currentFrame, rollInFrame: state.rollInFrame }],
  }
}

// ---------------------------------------------------------------------------
// Physics Tick Simulation
// ---------------------------------------------------------------------------

function knockPin(pin: BowlingPin, impulseVx: number, impulseVy: number, rng?: RngFn): void {
  if (pin.standing) {
    pin.standing = false
    pin.knockedThisRoll = true
    const jitter = (safeRng(rng) - 0.5) * 3.8
    pin.angularVel = jitter + (impulseVx >= 0 ? 1 : -1) * 4.5
  }
  pin.vx += impulseVx
  pin.vy += impulseVy
}

function advanceSingleTick(
  ball: BowlingBall,
  pins: BowlingPin[],
  phase: 'rolling' | 'settling',
  events: BowlingEvent[],
  rng?: RngFn,
): void {
  const fullDt = FIXED_STEP_MS / 1000
  const dt = fullDt / SUBSTEPS

  for (let s = 0; s < SUBSTEPS; s++) {
    // 1. Move ball
    if (!ball.pastBackWall) {
      if (ball.gutter !== 'none') {
        // Ball stays trapped in gutter channel and travels smoothly straight back
        const targetGutterX = ball.gutter === 'left' ? GUTTER_LEFT_CENTER : GUTTER_RIGHT_CENTER
        ball.x += (targetGutterX - ball.x) * Math.min(1, dt * 16)
        ball.vx = 0
        ball.vy *= Math.pow(1 - LANE_DRAG_PER_SEC, dt)
        ball.y += ball.vy * dt
      } else {
        // Apply spin curve (stronger after passing oil pattern)
        const hookAccel = ball.y > OIL_END_Y ? HOOK_ACCEL_OIL : HOOK_ACCEL_DRY
        ball.vx += ball.spin * hookAccel * dt

        // Slight friction drag
        const drag = Math.pow(1 - LANE_DRAG_PER_SEC, dt)
        ball.vx *= drag
        ball.vy *= drag

        ball.x += ball.vx * dt
        ball.y += ball.vy * dt

        // Check gutter drop before the back pit wall
        if (ball.y > BACK_WALL_Y + 6) {
          if (ball.x < LANE_LEFT + GUTTER_TRIGGER_MARGIN) {
            ball.gutter = 'left'
            ball.vx = 0
            ball.spin = 0
            events.push({ type: 'gutter', side: 'left' })
          } else if (ball.x > LANE_RIGHT - GUTTER_TRIGGER_MARGIN) {
            ball.gutter = 'right'
            ball.vx = 0
            ball.spin = 0
            events.push({ type: 'gutter', side: 'right' })
          }
        }
      }

      const speed = Math.hypot(ball.vx, ball.vy)
      ball.rollAngle += speed * dt * 0.08
      ball.spinVisualAngle += ball.spin * speed * dt * 0.015

      if (ball.y <= BACK_WALL_Y) {
        ball.pastBackWall = true
        ball.vy *= 0.25
        ball.vx *= 0.25
      }
    } else {
      ball.y += ball.vy * dt
      ball.x += ball.vx * dt
      ball.pitScale = Math.max(0.72, ball.pitScale - dt * 0.45)
    }

    // 2. Ball vs pin collisions (only when ball is on the playable wood surface!)
    if (ball.gutter === 'none' && !ball.pastBackWall) {
      for (const pin of pins) {
        if (pin.swept) continue
        // Already completely flattened pins can still be pushed gently, skip heavy hits
        if (!pin.standing && pin.fallProgress > 0.85) continue

        const dx = pin.x - ball.x
        const dy = pin.y - ball.y
        const minDist = ball.radius + PIN_RADIUS
        const distSq = dx * dx + dy * dy
        if (distSq >= minDist * minDist) continue

        const dist = Math.sqrt(distSq) || 0.001
        const nx = dx / dist
        const ny = dy / dist
        const overlap = minDist - dist

        // Separate pin primarily (ball is much heavier)
        pin.x += nx * overlap * 0.92
        pin.y += ny * overlap * 0.92
        ball.x -= nx * overlap * 0.08
        ball.y -= ny * overlap * 0.08

        const rvx = pin.vx - ball.vx
        const rvy = pin.vy - ball.vy
        const velAlongNormal = rvx * nx + rvy * ny
        if (velAlongNormal > 0) continue

        const restitution = 0.62
        const invMassBall = 1 / BALL_MASS
        const invMassPin = 1 / PIN_MASS
        const j = (-(1 + restitution) * velAlongNormal) / (invMassBall + invMassPin)

        // Slight pocket scatter for lively, realistic pin action
        const tangentX = -ny
        const tangentY = nx
        const scatter = (safeRng(rng) - 0.5) * 26 + ball.spin * 18

        const pinImpVx = j * invMassPin * nx + tangentX * scatter
        const pinImpVy = j * invMassPin * ny + tangentY * scatter

        // Keep ball deflecting slightly to mimic heavy ball plowing through pins
        ball.vx -= j * invMassBall * nx
        ball.vy -= j * invMassBall * ny

        const hitSpeed = Math.hypot(pinImpVx, pinImpVy)
        const wasStanding = pin.standing
        if (wasStanding) {
          knockPin(pin, pinImpVx, pinImpVy, rng)
          events.push({ type: 'pin_hit', pinId: pin.id, speed: hitSpeed })
        } else {
          pin.vx += pinImpVx * 0.5
          pin.vy += pinImpVy * 0.5
        }
      }
    }

    // 3. Move pins & handle pin-vs-pin chain reaction collisions
    const pinDrag = Math.pow(Math.max(0.01, 1 - Math.min(0.95, PIN_DRAG_PER_SEC * dt)), 1)
    for (const pin of pins) {
      if (pin.swept || pin.standing) continue
      pin.x += pin.vx * dt
      pin.y += pin.vy * dt
      pin.vx *= pinDrag
      pin.vy *= pinDrag
      pin.rotation += pin.angularVel * dt
      pin.angularVel *= 0.96
      pin.fallProgress = Math.min(1, pin.fallProgress + dt * 2.4)

      // Clamp to outer gutter/pit envelope so pins stay visible inside pit area
      if (pin.x < GUTTER_LEFT_OUTER + PIN_RADIUS) {
        pin.x = GUTTER_LEFT_OUTER + PIN_RADIUS
        pin.vx = Math.abs(pin.vx) * 0.42
      } else if (pin.x > GUTTER_RIGHT_OUTER - PIN_RADIUS) {
        pin.x = GUTTER_RIGHT_OUTER - PIN_RADIUS
        pin.vx = -Math.abs(pin.vx) * 0.42
      }
      if (pin.y < BACK_WALL_Y - 12) {
        pin.y = BACK_WALL_Y - 12
        pin.vy = Math.abs(pin.vy) * 0.28 // slight kickback off back cushion!
      }
      if (pin.y > PIN_DECK_BOTTOM_Y + 26) {
        pin.y = PIN_DECK_BOTTOM_Y + 26
        pin.vy = -Math.abs(pin.vy) * 0.35
      }
    }

    // Pin-vs-Pin chain reaction
    for (let i = 0; i < pins.length; i++) {
      const a = pins[i]
      if (a.swept) continue
      for (let j = i + 1; j < pins.length; j++) {
        const b = pins[j]
        if (b.swept) continue
        if (a.standing && b.standing) continue

        const dx = b.x - a.x
        const dy = b.y - a.y
        const minDist = PIN_RADIUS * 2.08
        const distSq = dx * dx + dy * dy
        if (distSq >= minDist * minDist) continue

        const dist = Math.sqrt(distSq) || 0.001
        const nx = dx / dist
        const ny = dy / dist
        const overlap = minDist - dist

        // Move non-standing pin(s) apart
        if (a.standing) {
          b.x += nx * overlap
          b.y += ny * overlap
        } else if (b.standing) {
          a.x -= nx * overlap
          a.y -= ny * overlap
        } else {
          a.x -= nx * overlap * 0.5
          a.y -= ny * overlap * 0.5
          b.x += nx * overlap * 0.5
          b.y += ny * overlap * 0.5
        }

        const rvx = b.vx - a.vx
        const rvy = b.vy - a.vy
        const velAlongNormal = rvx * nx + rvy * ny
        if (velAlongNormal > 0) continue

        const restitution = 0.72
        const imp = (-(1 + restitution) * velAlongNormal) / 2
        const ix = imp * nx
        const iy = imp * ny

        const speedA = Math.hypot(a.vx, a.vy)
        const speedB = Math.hypot(b.vx, b.vy)

        if (b.standing && speedA >= PIN_KNOCK_SPEED_THRESHOLD) {
          const scatter = (safeRng(rng) - 0.5) * 18
          knockPin(b, ix * 1.18 - ny * scatter, iy * 1.18 + nx * scatter, rng)
          a.vx -= ix * 0.68
          a.vy -= iy * 0.68
          events.push({ type: 'pin_chain_hit', pinA: a.id, pinB: b.id, speed: speedA })
        } else if (a.standing && speedB >= PIN_KNOCK_SPEED_THRESHOLD) {
          const scatter = (safeRng(rng) - 0.5) * 18
          knockPin(a, -ix * 1.18 + ny * scatter, -iy * 1.18 - nx * scatter, rng)
          b.vx += ix * 0.68
          b.vy += iy * 0.68
          events.push({ type: 'pin_chain_hit', pinA: b.id, pinB: a.id, speed: speedB })
        } else {
          a.vx -= ix * 0.85
          a.vy -= iy * 0.85
          b.vx += ix * 0.85
          b.vy += iy * 0.85
        }
      }
    }
  }

  // Ensure silent linter satisfaction if phase is referenced in future tuning
  void phase
}

function finalizeRoll(
  state: BowlingState,
  pins: BowlingPin[],
  events: BowlingEvent[],
): BowlingState {
  const standingAfter = pins.filter(p => p.standing).length
  const knocked = clamp(state.standingAtRollStart.length - standingAfter, 0, 10)
  const wasGutter = state.ball.gutter !== 'none'
  const effectiveKnocked = wasGutter ? 0 : knocked

  const nextRolls = [...state.rolls, effectiveKnocked]
  const nextFrames = computeScoreboard(nextRolls)
  const nextTotalScore = getConfirmedScore(nextFrames)
  const nextMaxPossible = computeMaxPossibleScore(nextRolls)
  const cursor = getRollCursor(nextRolls)

  const prevFrame = state.currentFrame
  const fullRackBefore = state.standingAtRollStart.length === 10

  const isStrike = fullRackBefore && effectiveKnocked === 10
  const isSpare = !fullRackBefore && effectiveKnocked === state.standingAtRollStart.length && !wasGutter
  const isSplit = fullRackBefore && !wasGutter && !isStrike && isSplitFormation(pins)

  let consecutiveStrikes = state.consecutiveStrikes
  let totalStrikes = state.totalStrikes
  let totalSpares = state.totalSpares
  let totalGutters = state.totalGutters
  let notice: NoticeCode = 'open'

  if (wasGutter) {
    totalGutters++
    consecutiveStrikes = 0
    notice = 'gutter'
    events.push({ type: 'open', frame: prevFrame, pins: 0 })
  } else if (isStrike) {
    totalStrikes++
    consecutiveStrikes++
    if (consecutiveStrikes >= 4) notice = 'four_bagger'
    else if (consecutiveStrikes === 3) notice = 'turkey'
    else if (consecutiveStrikes === 2) notice = 'double'
    else notice = 'strike'
    events.push({ type: 'strike', consecutive: consecutiveStrikes, frame: prevFrame })
  } else if (isSpare) {
    totalSpares++
    consecutiveStrikes = 0
    notice = 'spare'
    events.push({ type: 'spare', frame: prevFrame })
  } else if (isSplit) {
    consecutiveStrikes = 0
    notice = 'split'
    events.push({ type: 'split', frame: prevFrame })
  } else {
    consecutiveStrikes = 0
    notice = 'open'
    events.push({ type: 'open', frame: prevFrame, pins: effectiveKnocked })
  }

  let nextPhase: GamePhase = cursor.finished ? 'finished' : 'aiming'
  if (cursor.finished) {
    notice = nextTotalScore === 300 ? 'perfect_game' : 'game_over'
    events.push({
      type: 'game_over',
      totalScore: nextTotalScore,
      strikes: totalStrikes,
      spares: totalSpares,
      gutters: totalGutters,
    })
  } else if (cursor.frame === 10 && cursor.rollInFrame === 3 && (isStrike || isSpare)) {
    // Keep strike/spare celebration notice visible on bonus roll transition
  }

  // Prepare pins for the next roll (or keep final fallen state on game over)
  let nextPins: BowlingPin[]
  if (cursor.finished) {
    nextPins = pins.map(clonePin)
  } else if (cursor.needsFullRack) {
    nextPins = createFreshPins()
  } else {
    // Sweep knocked pins, leave upright pins clean in place
    nextPins = pins.map(p => ({
      ...clonePin(p),
      vx: 0,
      vy: 0,
      angularVel: 0,
      knockedThisRoll: false,
      swept: !p.standing,
    }))
  }

  return {
    phase: nextPhase,
    rolls: nextRolls,
    frames: nextFrames,
    currentFrame: cursor.frame,
    rollInFrame: cursor.rollInFrame,
    totalScore: nextTotalScore,
    maxPossibleScore: nextMaxPossible,
    consecutiveStrikes,
    totalStrikes,
    totalSpares,
    totalGutters,
    ball: createBallAtAim(state.aim),
    pins: nextPins,
    aim: cloneAim(state.aim),
    standingAtRollStart: nextPins.filter(p => p.standing).map(p => p.id),
    lastRollKnocked: effectiveKnocked,
    rollTicks: 0,
    settleTicks: 0,
    notice,
    noticeSeq: state.noticeSeq + 1,
    pendingEvents: events,
  }
}

/**
 * Advances the simulation by an exact integer number of fixed-timestep ticks.
 * Rejects non-integer, negative, zero, or non-finite step counts without mutating state.
 */
export function stepGame(
  state: BowlingState,
  steps = 1,
  rng?: RngFn,
): BowlingState {
  if (!Number.isInteger(steps) || steps <= 0) return state
  if (state.phase !== 'rolling' && state.phase !== 'settling') return state

  let currentPhase: 'rolling' | 'settling' = state.phase
  let ball = cloneBall(state.ball)
  let pins = state.pins.map(clonePin)
  let rollTicks = state.rollTicks
  let settleTicks = state.settleTicks
  const events: BowlingEvent[] = []

  for (let i = 0; i < steps; i++) {
    advanceSingleTick(ball, pins, currentPhase, events, rng)

    if (currentPhase === 'rolling') {
      rollTicks++
      if (ball.pastBackWall || rollTicks >= MAX_ROLL_TICKS) {
        currentPhase = 'settling'
        settleTicks = ball.gutter !== 'none' ? 14 : SETTLE_TICKS_AFTER_BACK
      }
    } else {
      settleTicks--
      if (settleTicks <= 0) {
        return finalizeRoll(
          {
            ...state,
            ball,
            pins,
            rollTicks,
            settleTicks: 0,
          },
          pins,
          events,
        )
      }
    }
  }

  return {
    ...state,
    phase: currentPhase,
    ball,
    pins,
    rollTicks,
    settleTicks,
    pendingEvents: events,
  }
}

/**
 * Simulates a deterministic trajectory preview for rendering the aiming/hook guide line.
 * Never mutates the passed state.
 */
export function computeAimPreview(
  state: BowlingState,
  maxSteps = 90,
): AimPreviewPoint[] {
  if (state.phase !== 'aiming') return []
  if (!Number.isInteger(maxSteps) || maxSteps <= 0) return []

  const speed = MIN_BALL_SPEED + state.aim.power * (MAX_BALL_SPEED - MIN_BALL_SPEED)
  const simBall: BowlingBall = {
    x: LANE_CENTER_X + state.aim.startXOffset,
    y: BALL_START_Y,
    vx: Math.sin(state.aim.angle) * speed,
    vy: -Math.cos(state.aim.angle) * speed,
    radius: BALL_RADIUS,
    rollAngle: 0,
    spin: state.aim.spin,
    gutter: 'none',
    pastBackWall: false,
    pitScale: 1,
    spinVisualAngle: 0,
  }

  const points: AimPreviewPoint[] = [{ x: simBall.x, y: simBall.y, inGutter: false }]
  const dt = FIXED_STEP_MS / 1000 / 2

  for (let step = 0; step < maxSteps; step++) {
    for (let s = 0; s < 2; s++) {
      if (simBall.gutter === 'none') {
        const hookAccel = simBall.y > OIL_END_Y ? HOOK_ACCEL_OIL : HOOK_ACCEL_DRY
        simBall.vx += simBall.spin * hookAccel * dt
        const drag = Math.pow(1 - LANE_DRAG_PER_SEC, dt)
        simBall.vx *= drag
        simBall.vy *= drag
        simBall.x += simBall.vx * dt
        simBall.y += simBall.vy * dt

        if (simBall.x < LANE_LEFT + GUTTER_TRIGGER_MARGIN) {
          simBall.gutter = 'left'
          simBall.x = GUTTER_LEFT_CENTER
        } else if (simBall.x > LANE_RIGHT - GUTTER_TRIGGER_MARGIN) {
          simBall.gutter = 'right'
          simBall.x = GUTTER_RIGHT_CENTER
        }
      } else {
        simBall.y += simBall.vy * dt
      }
    }

    if (step % 2 === 1) {
      points.push({ x: simBall.x, y: simBall.y, inGutter: simBall.gutter !== 'none' })
    }
    if (simBall.y <= HEAD_PIN_Y - 10) break
  }

  return points
}
