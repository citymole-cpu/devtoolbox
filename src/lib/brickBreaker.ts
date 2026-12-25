// Pure frontend Brick Breaker (Breakout-style) physics & game state machine.
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'ready' | 'playing' | 'paused' | 'level_clear' | 'won' | 'lost'
export type PowerUpType = 'wide' | 'slow' | 'life'
export type RngFn = () => number

export interface Brick {
  id: number
  row: number
  col: number
  x: number
  y: number
  width: number
  height: number
  hp: number
  maxHp: number
  colorIndex: number
  points: number
}

export interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  speed: number
  attached: boolean
}

export interface PowerUp {
  id: number
  type: PowerUpType
  x: number
  y: number
  vy: number
  radius: number
}

export interface BrickEvent {
  seq: number
  type: 'brick_hit' | 'brick_break' | 'paddle' | 'wall' | 'life_lost' | 'powerup' | 'level_clear' | 'won' | 'lost'
  x: number
  y: number
  colorIndex?: number
  points?: number
  powerUpType?: PowerUpType
}

export interface StepInput {
  paddleX?: number
  paddleDir?: -1 | 0 | 1
  launch?: boolean
}

export interface BrickBreakerState {
  boardWidth: number
  boardHeight: number
  level: number
  totalLevels: number
  score: number
  lives: number
  maxLives: number
  bricksRemaining: number
  bricksDestroyedTotal: number
  combo: number
  maxCombo: number
  bricks: Brick[]
  paddleX: number
  paddleY: number
  paddleWidth: number
  paddleHeight: number
  basePaddleWidth: number
  wideTimerMs: number
  slowTimerMs: number
  ball: Ball
  powerUps: PowerUp[]
  nextPowerUpId: number
  elapsedMs: number
  status: GameStatus
  previousActiveStatus: 'ready' | 'playing'
  eventSeq: number
  lastEvents: BrickEvent[]
}

export const BOARD_WIDTH = 640
export const BOARD_HEIGHT = 480

export const BRICK_COLS = 10
export const BRICK_ROWS = 6
export const BRICK_WIDTH = 54
export const BRICK_HEIGHT = 22
export const BRICK_GAP = 6
export const BRICK_OFFSET_X = 23 // 10*54 + 9*6 + 2*23 = 640
export const BRICK_OFFSET_Y = 58

export const PADDLE_Y = 444
export const PADDLE_HEIGHT = 12
export const BASE_PADDLE_WIDTH = 104
export const WIDE_PADDLE_WIDTH = 148
export const PADDLE_SPEED_PX_PER_SEC = 480

export const BALL_RADIUS = 7
export const BASE_BALL_SPEED = 310
export const SPEED_PER_LEVEL = 28
export const MAX_BALL_SPEED = 490
export const SLOW_SPEED_FACTOR = 0.72
export const MAX_BOUNCE_ANGLE_RAD = (62 * Math.PI) / 180
export const MIN_VERTICAL_RATIO = 0.28

export const INITIAL_LIVES = 3
export const MAX_LIVES = 5
export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 100

export const HIT_CHIP_POINTS = 25
export const COMBO_STEP_BONUS = 20
export const MAX_COMBO_BONUS = 200
export const LEVEL_CLEAR_BONUS = 500
export const LIFE_CLEAR_BONUS = 150

export const POWERUP_DROP_CHANCE = 0.16
export const POWERUP_FALL_SPEED = 135
export const POWERUP_RADIUS = 11
export const WIDE_DURATION_MS = 12000
export const SLOW_DURATION_MS = 10000

// 0 = empty, 1/2/3 = brick HP
const LEVEL_LAYOUTS: ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>> = [
  // Level 1: Classic Rainbow
  [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Level 2: Fortress Arch
  [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 1, 1, 1, 2, 2, 1, 1, 1, 2],
    [1, 1, 2, 1, 1, 1, 1, 2, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [2, 1, 0, 0, 1, 1, 0, 0, 1, 2],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Level 3: Checkerboard Armor
  [
    [2, 1, 2, 1, 2, 1, 2, 1, 2, 1],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
    [2, 1, 2, 1, 2, 1, 2, 1, 2, 1],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Level 4: Twin Towers
  [
    [0, 3, 3, 0, 0, 0, 0, 3, 3, 0],
    [2, 2, 2, 1, 1, 1, 1, 2, 2, 2],
    [2, 1, 2, 2, 1, 1, 2, 2, 1, 2],
    [2, 2, 2, 1, 2, 2, 1, 2, 2, 2],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
  ],
  // Level 5: Diamond Core
  [
    [0, 0, 0, 1, 2, 2, 1, 0, 0, 0],
    [0, 0, 1, 2, 3, 3, 2, 1, 0, 0],
    [0, 1, 2, 3, 3, 3, 3, 2, 1, 0],
    [1, 2, 2, 2, 3, 3, 2, 2, 2, 1],
    [0, 1, 1, 2, 2, 2, 2, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
  ],
]

export const TOTAL_LEVELS = LEVEL_LAYOUTS.length

export const BRICK_PALETTE: ReadonlyArray<{
  fill: string
  highlight: string
  border: string
}> = [
  { fill: '#ef4444', highlight: '#fca5a5', border: '#b91c1c' }, // red
  { fill: '#f97316', highlight: '#fdba74', border: '#c2410c' }, // orange
  { fill: '#eab308', highlight: '#fde047', border: '#a16207' }, // amber
  { fill: '#22c55e', highlight: '#86efac', border: '#15803d' }, // green
  { fill: '#0ea5e9', highlight: '#7dd3fc', border: '#0369a1' }, // sky
  { fill: '#8b5cf6', highlight: '#c4b5fd', border: '#6d28d9' }, // violet
]

function isValidLevel(level: number): boolean {
  return Number.isInteger(level) && level >= 1 && level <= TOTAL_LEVELS
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function safeRng(rng?: RngFn): number {
  const value = rng ? rng() : Math.random()
  if (!Number.isFinite(value)) return 0.5
  return clamp(value, 0, 0.999999999)
}

export function getLevelBallSpeed(level: number): number {
  const lvl = isValidLevel(level) ? level : 1
  return Math.min(MAX_BALL_SPEED, BASE_BALL_SPEED + (lvl - 1) * SPEED_PER_LEVEL)
}

export function getBrickPoints(maxHp: number): number {
  if (maxHp >= 3) return 300
  if (maxHp === 2) return 200
  return 100
}

export function generateLevelBricks(level: number): Brick[] {
  const lvl = isValidLevel(level) ? level : 1
  const layout = LEVEL_LAYOUTS[lvl - 1]
  const bricks: Brick[] = []
  let id = 1

  for (let row = 0; row < layout.length; row++) {
    const rowData = layout[row]
    for (let col = 0; col < rowData.length; col++) {
      const hp = rowData[col]
      if (hp <= 0) continue
      bricks.push({
        id: id++,
        row,
        col,
        x: BRICK_OFFSET_X + col * (BRICK_WIDTH + BRICK_GAP),
        y: BRICK_OFFSET_Y + row * (BRICK_HEIGHT + BRICK_GAP),
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        hp,
        maxHp: hp,
        colorIndex: row % BRICK_PALETTE.length,
        points: getBrickPoints(hp),
      })
    }
  }

  return bricks
}

function createAttachedBall(paddleX: number, paddleWidth: number, speed: number): Ball {
  return {
    x: paddleX + paddleWidth / 2,
    y: PADDLE_Y - BALL_RADIUS - 1,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    speed,
    attached: true,
  }
}

export function createGame(level = 1): BrickBreakerState {
  const safeLevel = isValidLevel(level) ? level : 1
  const bricks = generateLevelBricks(safeLevel)
  const paddleWidth = BASE_PADDLE_WIDTH
  const paddleX = Math.round((BOARD_WIDTH - paddleWidth) / 2)
  const speed = getLevelBallSpeed(safeLevel)

  return {
    boardWidth: BOARD_WIDTH,
    boardHeight: BOARD_HEIGHT,
    level: safeLevel,
    totalLevels: TOTAL_LEVELS,
    score: 0,
    lives: INITIAL_LIVES,
    maxLives: MAX_LIVES,
    bricksRemaining: bricks.length,
    bricksDestroyedTotal: 0,
    combo: 0,
    maxCombo: 0,
    bricks,
    paddleX,
    paddleY: PADDLE_Y,
    paddleWidth,
    paddleHeight: PADDLE_HEIGHT,
    basePaddleWidth: BASE_PADDLE_WIDTH,
    wideTimerMs: 0,
    slowTimerMs: 0,
    ball: createAttachedBall(paddleX, paddleWidth, speed),
    powerUps: [],
    nextPowerUpId: 1,
    elapsedMs: 0,
    status: 'ready',
    previousActiveStatus: 'ready',
    eventSeq: 0,
    lastEvents: [],
  }
}

export function restartGame(level = 1): BrickBreakerState {
  return createGame(level)
}

export function setLevel(state: BrickBreakerState, level: number): BrickBreakerState {
  if (!isValidLevel(level)) return state
  return createGame(level)
}

export function advanceLevel(state: BrickBreakerState): BrickBreakerState {
  if (state.status !== 'level_clear') return state
  if (state.level >= state.totalLevels) return state

  const nextLevel = state.level + 1
  const bricks = generateLevelBricks(nextLevel)
  const paddleWidth = state.basePaddleWidth
  const paddleX = Math.round((state.boardWidth - paddleWidth) / 2)
  const speed = getLevelBallSpeed(nextLevel)

  return {
    ...state,
    level: nextLevel,
    bricks,
    bricksRemaining: bricks.length,
    combo: 0,
    paddleX,
    paddleWidth,
    wideTimerMs: 0,
    slowTimerMs: 0,
    ball: createAttachedBall(paddleX, paddleWidth, speed),
    powerUps: [],
    status: 'ready',
    previousActiveStatus: 'ready',
    lastEvents: [],
  }
}

export function togglePause(state: BrickBreakerState): BrickBreakerState {
  if (state.status === 'playing' || state.status === 'ready') {
    return {
      ...state,
      previousActiveStatus: state.status,
      status: 'paused',
      lastEvents: [],
    }
  }
  if (state.status === 'paused') {
    return {
      ...state,
      status: state.previousActiveStatus,
      lastEvents: [],
    }
  }
  return state
}

export function movePaddle(state: BrickBreakerState, targetLeftX: number): BrickBreakerState {
  if (state.status !== 'ready' && state.status !== 'playing') return state
  if (!Number.isFinite(targetLeftX)) return state

  const maxLeft = state.boardWidth - state.paddleWidth
  const nextX = clamp(targetLeftX, 0, maxLeft)
  if (nextX === state.paddleX) return state

  const nextBall = state.ball.attached
    ? { ...state.ball, x: nextX + state.paddleWidth / 2 }
    : state.ball

  return {
    ...state,
    paddleX: nextX,
    ball: nextBall,
  }
}

export function launchBall(state: BrickBreakerState, rng?: RngFn): BrickBreakerState {
  if (state.status !== 'ready' || !state.ball.attached) return state

  const speed = state.slowTimerMs > 0 ? state.ball.speed * SLOW_SPEED_FACTOR : state.ball.speed
  // Slight launch angle between -28 deg and +28 deg, never straight vertical (avoid boring loops)
  const r = safeRng(rng)
  const side = r < 0.5 ? -1 : 1
  const magnitude = 0.22 + (r < 0.5 ? r * 2 : (r - 0.5) * 2) * 0.26 // radians (~12.6° to ~27.5°)
  const angle = side * magnitude

  return {
    ...state,
    ball: {
      ...state.ball,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      attached: false,
    },
    status: 'playing',
    previousActiveStatus: 'playing',
    lastEvents: [],
  }
}

function normalizeBallVelocity(vx: number, vy: number, targetSpeed: number): { vx: number; vy: number } {
  const len = Math.hypot(vx, vy)
  if (len <= 1e-6) {
    return { vx: targetSpeed * 0.35, vy: -Math.sqrt(1 - 0.35 * 0.35) * targetSpeed }
  }
  let nx = vx / len
  let ny = vy / len

  // Prevent near-horizontal trapping
  if (Math.abs(ny) < MIN_VERTICAL_RATIO) {
    const signY = ny >= 0 ? 1 : -1
    const signX = nx >= 0 ? 1 : -1
    ny = signY * MIN_VERTICAL_RATIO
    nx = signX * Math.sqrt(1 - ny * ny)
  }

  return {
    vx: nx * targetSpeed,
    vy: ny * targetSpeed,
  }
}

function pickPowerUpType(rng?: RngFn): PowerUpType {
  const r = safeRng(rng)
  if (r < 0.45) return 'wide'
  if (r < 0.8) return 'slow'
  return 'life'
}

export function applyPowerUp(
  type: PowerUpType,
  current: {
    paddleX: number
    paddleWidth: number
    basePaddleWidth: number
    boardWidth: number
    wideTimerMs: number
    slowTimerMs: number
    lives: number
    maxLives: number
    ball: Ball
  },
) {
  let { paddleX, paddleWidth, wideTimerMs, slowTimerMs, lives, ball } = current

  if (type === 'wide') {
    const center = paddleX + paddleWidth / 2
    paddleWidth = WIDE_PADDLE_WIDTH
    paddleX = clamp(center - paddleWidth / 2, 0, current.boardWidth - paddleWidth)
    wideTimerMs = WIDE_DURATION_MS
  } else if (type === 'slow') {
    slowTimerMs = SLOW_DURATION_MS
    if (!ball.attached) {
      const targetSpeed = ball.speed * SLOW_SPEED_FACTOR
      const norm = normalizeBallVelocity(ball.vx, ball.vy, targetSpeed)
      ball = { ...ball, vx: norm.vx, vy: norm.vy }
    }
  } else if (type === 'life') {
    lives = Math.min(current.maxLives, lives + 1)
  }

  return { paddleX, paddleWidth, wideTimerMs, slowTimerMs, lives, ball }
}

interface CircleRectHit {
  hit: boolean
  axis: 'x' | 'y'
  penetrationX: number
  penetrationY: number
}

function checkCircleRect(
  cx: number,
  cy: number,
  radius: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): CircleRectHit | null {
  const closestX = clamp(cx, rx, rx + rw)
  const closestY = clamp(cy, ry, ry + rh)
  const dx = cx - closestX
  const dy = cy - closestY
  const distSq = dx * dx + dy * dy
  if (distSq > radius * radius) return null

  const overlapLeft = cx + radius - rx
  const overlapRight = rx + rw - (cx - radius)
  const overlapTop = cy + radius - ry
  const overlapBottom = ry + rh - (cy - radius)
  const minX = Math.min(overlapLeft, overlapRight)
  const minY = Math.min(overlapTop, overlapBottom)

  return {
    hit: true,
    axis: minX < minY ? 'x' : 'y',
    penetrationX: overlapLeft < overlapRight ? -overlapLeft : overlapRight,
    penetrationY: overlapTop < overlapBottom ? -overlapTop : overlapBottom,
  }
}

export function stepGame(
  state: BrickBreakerState,
  dtMs: number,
  input: StepInput = {},
  rng?: RngFn,
): BrickBreakerState {
  // Reject non-integer, non-finite, zero/negative, or oversized dtMs safely without mutating state.
  if (!Number.isInteger(dtMs) || dtMs <= 0 || dtMs > MAX_STEP_MS) {
    return state
  }
  if (state.status !== 'ready' && state.status !== 'playing') {
    return state
  }

  const dtSec = dtMs / 1000
  let paddleX = state.paddleX
  let paddleWidth = state.paddleWidth
  let wideTimerMs = state.wideTimerMs
  let slowTimerMs = state.slowTimerMs
  let lives = state.lives
  let score = state.score
  let combo = state.combo
  let maxCombo = state.maxCombo
  let bricksDestroyedTotal = state.bricksDestroyedTotal
  let nextPowerUpId = state.nextPowerUpId
  let status: GameStatus = state.status
  let previousActiveStatus: 'ready' | 'playing' = state.previousActiveStatus
  let eventSeq = state.eventSeq
  const events: BrickEvent[] = []
  let ball: Ball = { ...state.ball }
  let bricks: Brick[] = state.bricks
  let powerUps: PowerUp[] = state.powerUps
  let bricksMutated = false
  let powerUpsMutated = false

  const emit = (ev: Omit<BrickEvent, 'seq'>) => {
    eventSeq += 1
    events.push({ seq: eventSeq, ...ev })
  }

  // Update power-up timers while actively playing
  if (status === 'playing') {
    if (wideTimerMs > 0) {
      wideTimerMs = Math.max(0, wideTimerMs - dtMs)
      if (wideTimerMs === 0) {
        const center = paddleX + paddleWidth / 2
        paddleWidth = state.basePaddleWidth
        paddleX = clamp(center - paddleWidth / 2, 0, state.boardWidth - paddleWidth)
      }
    }
    if (slowTimerMs > 0) {
      slowTimerMs = Math.max(0, slowTimerMs - dtMs)
      if (slowTimerMs === 0 && !ball.attached) {
        const norm = normalizeBallVelocity(ball.vx, ball.vy, ball.speed)
        ball.vx = norm.vx
        ball.vy = norm.vy
      }
    }
  }

  // Process paddle input safely
  if (input && typeof input === 'object') {
    if (input.paddleX !== undefined && Number.isFinite(input.paddleX)) {
      paddleX = clamp(input.paddleX, 0, state.boardWidth - paddleWidth)
    } else if (input.paddleDir === -1 || input.paddleDir === 1) {
      paddleX = clamp(paddleX + input.paddleDir * PADDLE_SPEED_PX_PER_SEC * dtSec, 0, state.boardWidth - paddleWidth)
    }
  }

  if (ball.attached) {
    ball.x = paddleX + paddleWidth / 2
    ball.y = state.paddleY - ball.radius - 1
    if (status === 'ready' && input?.launch) {
      const launched = launchBall(
        { ...state, paddleX, paddleWidth, ball, wideTimerMs, slowTimerMs },
        rng,
      )
      return {
        ...launched,
        elapsedMs: state.elapsedMs + dtMs,
      }
    }
    return {
      ...state,
      paddleX,
      paddleWidth,
      wideTimerMs,
      slowTimerMs,
      ball,
      elapsedMs: state.elapsedMs,
      lastEvents: [],
    }
  }

  // Substep ball movement to prevent tunneling through bricks/paddle
  const targetSpeed = slowTimerMs > 0 ? ball.speed * SLOW_SPEED_FACTOR : ball.speed
  const travelDist = Math.hypot(ball.vx, ball.vy) * dtSec
  const maxStepDist = ball.radius * 0.45
  const substeps = Math.max(1, Math.ceil(travelDist / maxStepDist))
  const subDt = dtSec / substeps

  let lostLife = false

  for (let s = 0; s < substeps; s++) {
    ball.x += ball.vx * subDt
    ball.y += ball.vy * subDt

    // Wall collisions
    if (ball.x - ball.radius <= 0) {
      ball.x = ball.radius
      ball.vx = Math.abs(ball.vx)
      emit({ type: 'wall', x: ball.x, y: ball.y })
    } else if (ball.x + ball.radius >= state.boardWidth) {
      ball.x = state.boardWidth - ball.radius
      ball.vx = -Math.abs(ball.vx)
      emit({ type: 'wall', x: ball.x, y: ball.y })
    }

    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius
      ball.vy = Math.abs(ball.vy)
      emit({ type: 'wall', x: ball.x, y: ball.y })
    }

    // Bottom out -> lose life
    if (ball.y - ball.radius > state.boardHeight) {
      lostLife = true
      break
    }

    // Paddle collision (only when ball is moving downward)
    if (ball.vy > 0) {
      const paddleHit = checkCircleRect(
        ball.x,
        ball.y,
        ball.radius,
        paddleX,
        state.paddleY,
        paddleWidth,
        state.paddleHeight,
      )
      if (paddleHit) {
        ball.y = state.paddleY - ball.radius
        const paddleCenter = paddleX + paddleWidth / 2
        const rel = clamp((ball.x - paddleCenter) / (paddleWidth / 2), -1, 1)
        const angle = rel * MAX_BOUNCE_ANGLE_RAD
        ball.vx = Math.sin(angle) * targetSpeed
        ball.vy = -Math.cos(angle) * targetSpeed
        combo = 0
        emit({ type: 'paddle', x: ball.x, y: state.paddleY })
      }
    }

    // Brick collision (one brick per substep)
    for (let i = 0; i < bricks.length; i++) {
      const brick = bricks[i]
      if (brick.hp <= 0) continue
      const hit = checkCircleRect(ball.x, ball.y, ball.radius, brick.x, brick.y, brick.width, brick.height)
      if (!hit) continue

      if (hit.axis === 'x') {
        ball.x += hit.penetrationX
        ball.vx = -ball.vx
      } else {
        ball.y += hit.penetrationY
        ball.vy = -ball.vy
      }
      const norm = normalizeBallVelocity(ball.vx, ball.vy, targetSpeed)
      ball.vx = norm.vx
      ball.vy = norm.vy

      if (!bricksMutated) {
        bricks = bricks.slice()
        bricksMutated = true
      }

      const nextHp = brick.hp - 1
      if (nextHp <= 0) {
        bricks.splice(i, 1)
        combo += 1
        if (combo > maxCombo) maxCombo = combo
        bricksDestroyedTotal += 1
        const comboBonus = Math.min((combo - 1) * COMBO_STEP_BONUS, MAX_COMBO_BONUS)
        const pts = brick.points + comboBonus
        score += pts
        emit({
          type: 'brick_break',
          x: brick.x + brick.width / 2,
          y: brick.y + brick.height / 2,
          colorIndex: brick.colorIndex,
          points: pts,
        })

        // Chance to drop a power-up
        if (safeRng(rng) < POWERUP_DROP_CHANCE) {
          if (!powerUpsMutated) {
            powerUps = powerUps.slice()
            powerUpsMutated = true
          }
          powerUps.push({
            id: nextPowerUpId++,
            type: pickPowerUpType(rng),
            x: brick.x + brick.width / 2,
            y: brick.y + brick.height / 2,
            vy: POWERUP_FALL_SPEED,
            radius: POWERUP_RADIUS,
          })
        }
      } else {
        bricks[i] = { ...brick, hp: nextHp }
        score += HIT_CHIP_POINTS
        emit({
          type: 'brick_hit',
          x: brick.x + brick.width / 2,
          y: brick.y + brick.height / 2,
          colorIndex: brick.colorIndex,
          points: HIT_CHIP_POINTS,
        })
      }
      break
    }

    if (bricks.length === 0) break
  }

  // Advance falling power-ups & check paddle pickup
  if (!lostLife && powerUps.length > 0) {
    const nextPowerUps: PowerUp[] = []
    for (let i = 0; i < powerUps.length; i++) {
      const pu = powerUps[i]
      const ny = pu.y + pu.vy * dtSec
      const caught = checkCircleRect(
        pu.x,
        ny,
        pu.radius,
        paddleX,
        state.paddleY,
        paddleWidth,
        state.paddleHeight,
      )
      if (caught) {
        const applied = applyPowerUp(pu.type, {
          paddleX,
          paddleWidth,
          basePaddleWidth: state.basePaddleWidth,
          boardWidth: state.boardWidth,
          wideTimerMs,
          slowTimerMs,
          lives,
          maxLives: state.maxLives,
          ball,
        })
        paddleX = applied.paddleX
        paddleWidth = applied.paddleWidth
        wideTimerMs = applied.wideTimerMs
        slowTimerMs = applied.slowTimerMs
        lives = applied.lives
        ball = applied.ball
        emit({ type: 'powerup', x: pu.x, y: state.paddleY, powerUpType: pu.type })
        continue
      }
      if (ny - pu.radius <= state.boardHeight) {
        nextPowerUps.push({ ...pu, y: ny })
      }
    }
    powerUps = nextPowerUps
  }

  if (lostLife) {
    lives -= 1
    combo = 0
    wideTimerMs = 0
    slowTimerMs = 0
    paddleWidth = state.basePaddleWidth
    paddleX = clamp(paddleX, 0, state.boardWidth - paddleWidth)
    powerUps = []
    if (lives <= 0) {
      lives = 0
      status = 'lost'
      emit({ type: 'lost', x: ball.x, y: state.boardHeight })
    } else {
      ball = createAttachedBall(paddleX, paddleWidth, getLevelBallSpeed(state.level))
      status = 'ready'
      previousActiveStatus = 'ready'
      emit({ type: 'life_lost', x: ball.x, y: state.boardHeight })
    }
  } else if (bricks.length === 0) {
    powerUps = []
    if (state.level >= state.totalLevels) {
      score += LEVEL_CLEAR_BONUS + lives * LIFE_CLEAR_BONUS
      status = 'won'
      emit({ type: 'won', x: state.boardWidth / 2, y: state.boardHeight / 2, points: LEVEL_CLEAR_BONUS + lives * LIFE_CLEAR_BONUS })
    } else {
      score += LEVEL_CLEAR_BONUS
      status = 'level_clear'
      emit({ type: 'level_clear', x: state.boardWidth / 2, y: state.boardHeight / 2, points: LEVEL_CLEAR_BONUS })
    }
  }

  return {
    ...state,
    score,
    lives,
    bricksRemaining: bricks.length,
    bricksDestroyedTotal,
    combo,
    maxCombo,
    bricks,
    paddleX,
    paddleWidth,
    wideTimerMs,
    slowTimerMs,
    ball,
    powerUps,
    nextPowerUpId,
    elapsedMs: state.elapsedMs + dtMs,
    status,
    previousActiveStatus,
    eventSeq,
    lastEvents: events,
  }
}
