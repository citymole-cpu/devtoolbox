// Pure, dependency-free 2D Pinball physics & game state machine.
// Zero DOM, zero network, zero localStorage, fully deterministic with injectable RNG.

export type GamePhase = 'ready' | 'playing' | 'paused' | 'ball_lost' | 'gameover'
export type FlipperSide = 'left' | 'right'

export type PinballEventType =
  | 'launch'
  | 'bumper'
  | 'slingshot'
  | 'target'
  | 'target_bank'
  | 'lane'
  | 'lane_complete'
  | 'flipper'
  | 'wall'
  | 'ball_lost'
  | 'gameover'
  | 'multiplier'

export interface PinballEvent {
  type: PinballEventType
  x: number
  y: number
  points?: number
  color?: string
  intensity?: number
}

export interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  inShooterLane: boolean
}

export interface FlipperState {
  side: FlipperSide
  pivotX: number
  pivotY: number
  length: number
  pivotRadius: number
  tipRadius: number
  restAngle: number
  activeAngle: number
  angle: number
  angularVelocity: number
  pressed: boolean
}

export interface BumperDef {
  id: string
  x: number
  y: number
  radius: number
  points: number
  kickSpeed: number
  color: string
  flashMs: number
}

export interface WallSegment {
  x1: number
  y1: number
  x2: number
  y2: number
  restitution: number
  kind?: 'wall' | 'gate' | 'slingshot' | 'apron'
  kickSpeed?: number
  slingshotId?: string
  flashMs?: number
}

export interface DropTarget {
  id: string
  bank: 'left' | 'right'
  x: number
  y: number
  radius: number
  points: number
  down: boolean
  flashMs: number
}

export interface RolloverLane {
  id: string
  label: string
  x: number
  y: number
  radius: number
  lit: boolean
  cooldownMs: number
  flashMs: number
}

export interface FloatingPopup {
  x: number
  y: number
  text: string
  color: string
  lifeMs: number
  maxLifeMs: number
}

export interface TrailPoint {
  x: number
  y: number
}

export interface PinballState {
  phase: GamePhase
  ball: BallState
  leftFlipper: FlipperState
  rightFlipper: FlipperState
  bumpers: BumperDef[]
  slingshots: WallSegment[]
  targets: DropTarget[]
  lanes: RolloverLane[]
  score: number
  lives: number
  maxLives: number
  multiplier: number
  combo: number
  comboTimerMs: number
  bumperHits: number
  totalLaunches: number
  ballLostTimerMs: number
  plungerPower: number
  plungerCharging: boolean
  trail: TrailPoint[]
  popups: FloatingPopup[]
  events: PinballEvent[]
  elapsedMs: number
  ballSaveMs: number
}

export interface CreateGameOptions {
  lives?: number
}

export type RngFn = () => number

// Table geometry constants
export const TABLE_WIDTH = 460
export const TABLE_HEIGHT = 760
export const PLAYFIELD_LEFT = 18
export const PLAYFIELD_RIGHT = 406
export const PLAYFIELD_CX = (PLAYFIELD_LEFT + PLAYFIELD_RIGHT) / 2 // 212
export const SHOOTER_DIVIDER_X = 406
export const SHOOTER_DIVIDER_RIGHT = 414
export const SHOOTER_DIVIDER_TOP = 232
export const SHOOTER_LEFT = 414
export const SHOOTER_RIGHT = 446
export const SHOOTER_CENTER_X = (SHOOTER_LEFT + SHOOTER_RIGHT) / 2 // 430
export const ARCH_CENTER_X = 232
export const ARCH_CENTER_Y = 232
export const ARCH_RADIUS = 214
export const WALL_BOTTOM = 746
export const DRAIN_Y = 748

// Physics constants
export const BALL_RADIUS = 11
export const GRAVITY = 680
export const MAX_SPEED = 1280
export const MIN_LAUNCH_SPEED = 720
export const MAX_LAUNCH_SPEED = 1220
export const DEFAULT_QUICK_LAUNCH_POWER = 0.86
export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 100
export const SUBSTEPS = 8
export const WALL_RESTITUTION = 0.56
export const BUMPER_RESTITUTION = 1.05
export const FLIPPER_UP_SPEED = 20
export const FLIPPER_DOWN_SPEED = 13
export const COMBO_WINDOW_MS = 2200
export const BALL_LOST_DELAY_MS = 1100
export const BALL_SAVE_DURATION_MS = 6500
export const MAX_MULTIPLIER = 5
export const MAX_TRAIL_POINTS = 14
export const SHOOTER_START_Y = 678
export const PLAYFIELD_ENTRY_X = 392

// Flipper constants
export const FLIPPER_LENGTH = 66
export const FLIPPER_PIVOT_RADIUS = 10
export const FLIPPER_TIP_RADIUS = 7
export const LEFT_FLIPPER_PIVOT_X = 126
export const RIGHT_FLIPPER_PIVOT_X = 298
export const FLIPPER_PIVOT_Y = 668
export const LEFT_FLIPPER_REST_ANGLE = 0.46
export const LEFT_FLIPPER_ACTIVE_ANGLE = -0.54
export const RIGHT_FLIPPER_REST_ANGLE = Math.PI - 0.46
export const RIGHT_FLIPPER_ACTIVE_ANGLE = Math.PI + 0.54

function safeRng(rng?: RngFn): number {
  if (!rng) return 0.5
  const v = rng()
  if (!Number.isFinite(v)) return 0.5
  if (v < 0) return 0
  if (v > 1) return 1
  return v
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

function isFinitePoint(x: number, y: number): boolean {
  return Number.isFinite(x) && Number.isFinite(y)
}

function isValidBall(ball: BallState): boolean {
  return (
    isFinitePoint(ball.x, ball.y) &&
    isFinitePoint(ball.vx, ball.vy) &&
    Number.isFinite(ball.radius) &&
    ball.radius > 0
  )
}

function buildTopArchSegments(): WallSegment[] {
  const segments: WallSegment[] = []
  const count = 24
  // From right side (angle = 0, x=446, y=232) counterclockwise over top (-PI/2) to left side (-PI, x=18, y=232)
  for (let i = 0; i < count; i++) {
    const a1 = -Math.PI * (i / count)
    const a2 = -Math.PI * ((i + 1) / count)
    segments.push({
      x1: ARCH_CENTER_X + ARCH_RADIUS * Math.cos(a1),
      y1: ARCH_CENTER_Y + ARCH_RADIUS * Math.sin(a1),
      x2: ARCH_CENTER_X + ARCH_RADIUS * Math.cos(a2),
      y2: ARCH_CENTER_Y + ARCH_RADIUS * Math.sin(a2),
      restitution: 0.12,
      kind: 'wall',
    })
  }
  return segments
}

export const ARCH_WALLS: readonly WallSegment[] = buildTopArchSegments()

// Static table walls (excluding slingshots and dynamic one-way gate)
export const STATIC_WALLS: readonly WallSegment[] = [
  ...ARCH_WALLS,
  // Left outer playfield wall
  { x1: PLAYFIELD_LEFT, y1: ARCH_CENTER_Y, x2: PLAYFIELD_LEFT, y2: 618, restitution: WALL_RESTITUTION, kind: 'wall' },
  // Left lower apron guiding ball smoothly to left flipper pivot
  { x1: PLAYFIELD_LEFT, y1: 618, x2: LEFT_FLIPPER_PIVOT_X, y2: FLIPPER_PIVOT_Y, restitution: 0.35, kind: 'apron' },
  // Right outer shooter wall
  { x1: SHOOTER_RIGHT, y1: ARCH_CENTER_Y, x2: SHOOTER_RIGHT, y2: WALL_BOTTOM, restitution: 0.35, kind: 'wall' },
  // Shooter lane bottom floor
  { x1: SHOOTER_LEFT, y1: WALL_BOTTOM, x2: SHOOTER_RIGHT, y2: WALL_BOTTOM, restitution: 0.25, kind: 'wall' },
  // Shooter lane divider (shooter side)
  { x1: SHOOTER_DIVIDER_RIGHT, y1: SHOOTER_DIVIDER_TOP, x2: SHOOTER_DIVIDER_RIGHT, y2: WALL_BOTTOM, restitution: 0.35, kind: 'wall' },
  // Shooter lane divider (playfield side)
  { x1: SHOOTER_DIVIDER_X, y1: SHOOTER_DIVIDER_TOP, x2: SHOOTER_DIVIDER_X, y2: 618, restitution: WALL_RESTITUTION, kind: 'wall' },
  // Divider top rounded bevel (represented as small cap segment)
  { x1: SHOOTER_DIVIDER_X, y1: SHOOTER_DIVIDER_TOP, x2: SHOOTER_DIVIDER_RIGHT, y2: SHOOTER_DIVIDER_TOP, restitution: 0.5, kind: 'wall' },
  // Right lower apron guiding ball smoothly to right flipper pivot
  { x1: SHOOTER_DIVIDER_X, y1: 618, x2: RIGHT_FLIPPER_PIVOT_X, y2: FLIPPER_PIVOT_Y, restitution: 0.35, kind: 'apron' },
  // Top rollover lane divider fins
  { x1: 134, y1: 106, x2: 134, y2: 146, restitution: 0.5, kind: 'wall' },
  { x1: 186, y1: 106, x2: 186, y2: 146, restitution: 0.5, kind: 'wall' },
  { x1: 238, y1: 106, x2: 238, y2: 146, restitution: 0.5, kind: 'wall' },
  { x1: 290, y1: 106, x2: 290, y2: 146, restitution: 0.5, kind: 'wall' },
]

// Dynamic one-way gate at top of shooter lane divider (active only when ball is already in main playfield)
export const ONE_WAY_GATE: WallSegment = {
  x1: SHOOTER_DIVIDER_X,
  y1: 104,
  x2: SHOOTER_DIVIDER_X,
  y2: SHOOTER_DIVIDER_TOP,
  restitution: 0.52,
  kind: 'gate',
}

export const SLINGSHOT_TRIANGLES: readonly {
  id: string
  a: { x: number; y: number } // top
  b: { x: number; y: number } // outer bottom
  c: { x: number; y: number } // inner bottom (closest to flipper)
}[] = [
  {
    id: 'sling-left',
    a: { x: 68, y: 500 },
    b: { x: 68, y: 588 },
    c: { x: 126, y: 614 },
  },
  {
    id: 'sling-right',
    a: { x: 356, y: 500 },
    b: { x: 356, y: 588 },
    c: { x: 298, y: 614 },
  },
]

function createInitialSlingshots(): WallSegment[] {
  const segs: WallSegment[] = []
  for (const s of SLINGSHOT_TRIANGLES) {
    // Active kicker face (a -> c)
    segs.push({
      x1: s.a.x,
      y1: s.a.y,
      x2: s.c.x,
      y2: s.c.y,
      restitution: 0.85,
      kind: 'slingshot',
      kickSpeed: 540,
      slingshotId: s.id,
      flashMs: 0,
    })
    // Outer vertical wall (a -> b)
    segs.push({
      x1: s.a.x,
      y1: s.a.y,
      x2: s.b.x,
      y2: s.b.y,
      restitution: 0.5,
      kind: 'wall',
    })
    // Bottom wall (b -> c)
    segs.push({
      x1: s.b.x,
      y1: s.b.y,
      x2: s.c.x,
      y2: s.c.y,
      restitution: 0.45,
      kind: 'wall',
    })
  }
  return segs
}

function createInitialBumpers(): BumperDef[] {
  return [
    { id: 'b-tl', x: 146, y: 236, radius: 27, points: 100, kickSpeed: 560, color: '#f43f5e', flashMs: 0 },
    { id: 'b-tr', x: 278, y: 236, radius: 27, points: 100, kickSpeed: 560, color: '#06b6d4', flashMs: 0 },
    { id: 'b-mid', x: 212, y: 326, radius: 29, points: 150, kickSpeed: 600, color: '#f59e0b', flashMs: 0 },
    { id: 'b-ml', x: 96, y: 374, radius: 20, points: 75, kickSpeed: 510, color: '#10b981', flashMs: 0 },
    { id: 'b-mr', x: 328, y: 374, radius: 20, points: 75, kickSpeed: 510, color: '#8b5cf6', flashMs: 0 },
  ]
}

function createInitialTargets(): DropTarget[] {
  return [
    { id: 't-l1', bank: 'left', x: 30, y: 302, radius: 8, points: 120, down: false, flashMs: 0 },
    { id: 't-l2', bank: 'left', x: 30, y: 344, radius: 8, points: 120, down: false, flashMs: 0 },
    { id: 't-l3', bank: 'left', x: 30, y: 386, radius: 8, points: 120, down: false, flashMs: 0 },
    { id: 't-r1', bank: 'right', x: 394, y: 302, radius: 8, points: 120, down: false, flashMs: 0 },
    { id: 't-r2', bank: 'right', x: 394, y: 344, radius: 8, points: 120, down: false, flashMs: 0 },
    { id: 't-r3', bank: 'right', x: 394, y: 386, radius: 8, points: 120, down: false, flashMs: 0 },
  ]
}

function createInitialLanes(): RolloverLane[] {
  return [
    { id: 'lane-a', label: 'A', x: 160, y: 126, radius: 13, lit: false, cooldownMs: 0, flashMs: 0 },
    { id: 'lane-b', label: 'B', x: 212, y: 126, radius: 13, lit: false, cooldownMs: 0, flashMs: 0 },
    { id: 'lane-c', label: 'C', x: 264, y: 126, radius: 13, lit: false, cooldownMs: 0, flashMs: 0 },
  ]
}

function createBallInShooter(): BallState {
  return {
    x: SHOOTER_CENTER_X,
    y: SHOOTER_START_Y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    inShooterLane: true,
  }
}

function createFlipper(side: FlipperSide): FlipperState {
  const isLeft = side === 'left'
  const restAngle = isLeft ? LEFT_FLIPPER_REST_ANGLE : RIGHT_FLIPPER_REST_ANGLE
  const activeAngle = isLeft ? LEFT_FLIPPER_ACTIVE_ANGLE : RIGHT_FLIPPER_ACTIVE_ANGLE
  return {
    side,
    pivotX: isLeft ? LEFT_FLIPPER_PIVOT_X : RIGHT_FLIPPER_PIVOT_X,
    pivotY: FLIPPER_PIVOT_Y,
    length: FLIPPER_LENGTH,
    pivotRadius: FLIPPER_PIVOT_RADIUS,
    tipRadius: FLIPPER_TIP_RADIUS,
    restAngle,
    activeAngle,
    angle: restAngle,
    angularVelocity: 0,
    pressed: false,
  }
}

export function getFlipperTip(flipper: FlipperState): { x: number; y: number } {
  return {
    x: flipper.pivotX + Math.cos(flipper.angle) * flipper.length,
    y: flipper.pivotY + Math.sin(flipper.angle) * flipper.length,
  }
}

export function createGame(options?: CreateGameOptions): PinballState {
  const rawLives = options?.lives
  const lives =
    typeof rawLives === 'number' && Number.isInteger(rawLives) && rawLives >= 1 && rawLives <= 9
      ? rawLives
      : 3
  return {
    phase: 'ready',
    ball: createBallInShooter(),
    leftFlipper: createFlipper('left'),
    rightFlipper: createFlipper('right'),
    bumpers: createInitialBumpers(),
    slingshots: createInitialSlingshots(),
    targets: createInitialTargets(),
    lanes: createInitialLanes(),
    score: 0,
    lives,
    maxLives: lives,
    multiplier: 1,
    combo: 0,
    comboTimerMs: 0,
    bumperHits: 0,
    totalLaunches: 0,
    ballLostTimerMs: 0,
    plungerPower: 0,
    plungerCharging: false,
    trail: [],
    popups: [],
    events: [],
    elapsedMs: 0,
    ballSaveMs: 0,
  }
}

export function restartGame(options?: CreateGameOptions): PinballState {
  return createGame(options)
}

export function setPaused(state: PinballState, paused: boolean): PinballState {
  if (typeof paused !== 'boolean') return state
  if (paused && state.phase === 'playing') {
    return { ...state, phase: 'paused', events: [] }
  }
  if (!paused && state.phase === 'paused') {
    return { ...state, phase: 'playing', events: [] }
  }
  return state
}

function rotateLanes(lanes: RolloverLane[], dir: -1 | 1): RolloverLane[] {
  const litFlags = lanes.map((l) => l.lit)
  const n = litFlags.length
  return lanes.map((lane, i) => ({
    ...lane,
    lit: litFlags[(i - dir + n) % n],
  }))
}

export function setFlipper(state: PinballState, side: FlipperSide, pressed: boolean): PinballState {
  if (state.phase === 'gameover') return state
  if (side !== 'left' && side !== 'right') return state
  if (typeof pressed !== 'boolean') return state

  const target = side === 'left' ? state.leftFlipper : state.rightFlipper
  if (target.pressed === pressed) return state

  const nextFlipper: FlipperState = { ...target, pressed }
  // Classic pinball lane-change when flipper is pressed during play
  const nextLanes =
    pressed && (state.phase === 'playing' || state.phase === 'ready')
      ? rotateLanes(state.lanes, side === 'left' ? -1 : 1)
      : state.lanes

  const nextEvents: PinballEvent[] = pressed
    ? [{ type: 'flipper', x: nextFlipper.pivotX, y: nextFlipper.pivotY, intensity: 0.7 }]
    : []

  return {
    ...state,
    leftFlipper: side === 'left' ? nextFlipper : state.leftFlipper,
    rightFlipper: side === 'right' ? nextFlipper : state.rightFlipper,
    lanes: nextLanes,
    events: nextEvents,
  }
}

export function setPlungerCharging(state: PinballState, charging: boolean): PinballState {
  if (state.phase !== 'ready') return state
  if (typeof charging !== 'boolean') return state
  if (state.plungerCharging === charging) return state
  return { ...state, plungerCharging: charging }
}

export function setPlungerPower(state: PinballState, power: number): PinballState {
  if (state.phase !== 'ready') return state
  if (!Number.isFinite(power) || power < 0 || power > 1) return state
  return { ...state, plungerPower: power }
}

export function launchBall(state: PinballState, power: number, rng?: RngFn): PinballState {
  if (state.phase !== 'ready') return state
  if (!Number.isFinite(power) || power < 0 || power > 1) return state
  if (!isValidBall(state.ball)) return state

  const effectivePower = Math.max(0.15, power)
  const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * effectivePower
  // Slight deterministic-injectable jitter so consecutive launches vary naturally
  const speedJitter = (safeRng(rng) - 0.5) * 44
  const vxJitter = (safeRng(rng) - 0.5) * 8

  return {
    ...state,
    phase: 'playing',
    ball: {
      ...state.ball,
      x: SHOOTER_CENTER_X,
      y: SHOOTER_START_Y - 1,
      vx: vxJitter,
      vy: -(baseSpeed + speedJitter),
      inShooterLane: true,
    },
    plungerPower: 0,
    plungerCharging: false,
    totalLaunches: state.totalLaunches + 1,
    ballSaveMs: BALL_SAVE_DURATION_MS,
    trail: [],
    events: [
      {
        type: 'launch',
        x: SHOOTER_CENTER_X,
        y: SHOOTER_START_Y,
        intensity: effectivePower,
      },
    ],
  }
}

// Helper for safe ball placement (useful in tests & debug verification)
export function withBallState(
  state: PinballState,
  patch: Partial<Pick<BallState, 'x' | 'y' | 'vx' | 'vy' | 'inShooterLane'>>
): PinballState {
  if (state.phase === 'gameover') return state
  const nx = patch.x !== undefined ? patch.x : state.ball.x
  const ny = patch.y !== undefined ? patch.y : state.ball.y
  const nvx = patch.vx !== undefined ? patch.vx : state.ball.vx
  const nvy = patch.vy !== undefined ? patch.vy : state.ball.vy
  if (!isFinitePoint(nx, ny) || !isFinitePoint(nvx, nvy)) return state
  const inShooter =
    patch.inShooterLane !== undefined ? patch.inShooterLane : state.ball.inShooterLane
  return {
    ...state,
    ball: {
      ...state.ball,
      x: nx,
      y: ny,
      vx: nvx,
      vy: nvy,
      inShooterLane: inShooter,
    },
  }
}

interface ClosestPointResult {
  cx: number
  cy: number
  t: number
  distSq: number
  nx: number
  ny: number
  dist: number
}

function closestPointOnSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): ClosestPointResult {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  const t = lenSq > 1e-8 ? clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1) : 0
  const cx = x1 + t * dx
  const cy = y1 + t * dy
  const rx = px - cx
  const ry = py - cy
  const distSq = rx * rx + ry * ry
  const dist = Math.sqrt(distSq)
  if (dist > 1e-8) {
    return { cx, cy, t, distSq, nx: rx / dist, ny: ry / dist, dist }
  }
  // Degenerate overlap: use segment perpendicular normal
  const segLen = Math.sqrt(lenSq) || 1
  return { cx, cy, t, distSq: 0, nx: -dy / segLen, ny: dx / segLen, dist: 0 }
}

function limitSpeed(ball: BallState): void {
  const speedSq = ball.vx * ball.vx + ball.vy * ball.vy
  if (speedSq > MAX_SPEED * MAX_SPEED) {
    const scale = MAX_SPEED / Math.sqrt(speedSq)
    ball.vx *= scale
    ball.vy *= scale
  }
}

function updateFlipperAngle(flipper: FlipperState, dtSec: number): FlipperState {
  const targetAngle = flipper.pressed ? flipper.activeAngle : flipper.restAngle
  const diff = targetAngle - flipper.angle
  if (Math.abs(diff) < 1e-4) {
    return { ...flipper, angle: targetAngle, angularVelocity: 0 }
  }
  const speed = flipper.pressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED
  const maxStep = speed * dtSec
  if (Math.abs(diff) <= maxStep) {
    return {
      ...flipper,
      angle: targetAngle,
      angularVelocity: diff / dtSec,
    }
  }
  const dir = Math.sign(diff)
  return {
    ...flipper,
    angle: flipper.angle + dir * maxStep,
    angularVelocity: dir * speed,
  }
}

function collideBallWithFlipper(
  ball: BallState,
  flipper: FlipperState,
  events: PinballEvent[]
): boolean {
  const tip = getFlipperTip(flipper)
  const hit = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tip.x, tip.y)
  const localRadius = flipper.pivotRadius + (flipper.tipRadius - flipper.pivotRadius) * hit.t
  const minDist = ball.radius + localRadius

  if (hit.dist >= minDist) return false

  let nx = hit.nx
  let ny = hit.ny
  // Ensure normal points away from the flipper surface toward the ball
  const segDx = tip.x - flipper.pivotX
  const segDy = tip.y - flipper.pivotY
  if (hit.dist < 1e-5) {
    const len = Math.hypot(segDx, segDy) || 1
    nx = segDy / len
    ny = -segDx / len
    if (ny > 0) {
      nx = -nx
      ny = -ny
    }
  }

  // Push ball completely clear of flipper
  const overlap = minDist - hit.dist
  ball.x += nx * (overlap + 0.5)
  ball.y += ny * (overlap + 0.5)

  // Surface velocity from angular motion: v = omega x r = (-omega * ry, omega * rx)
  const rx = hit.cx - flipper.pivotX
  const ry = hit.cy - flipper.pivotY
  const surfVx = -flipper.angularVelocity * ry
  const surfVy = flipper.angularVelocity * rx

  const relVx = ball.vx - surfVx
  const relVy = ball.vy - surfVy
  const relDotN = relVx * nx + relVy * ny

  const isSwingingUp =
    (flipper.side === 'left' && flipper.angularVelocity < -0.5) ||
    (flipper.side === 'right' && flipper.angularVelocity > 0.5)

  if (relDotN < 0) {
    const restitution = isSwingingUp ? 0.68 : 0.42
    const j = -(1 + restitution) * relDotN
    ball.vx += nx * j
    ball.vy += ny * j

    // Slight tangential grip when cradling on a resting flipper
    if (!isSwingingUp) {
      const tx = -ny
      const ty = nx
      const relTang = relVx * tx + relVy * ty
      ball.vx -= tx * relTang * 0.08
      ball.vy -= ty * relTang * 0.08
    }
  }

  // Extra crisp upward kick along the lever arm when actively flipping upward
  if (isSwingingUp && ny < 0.25) {
    const leverBoost = 220 + hit.t * 420
    ball.vx += nx * leverBoost * 0.45
    ball.vy += ny * leverBoost * 0.85
    // Ensure a firm upward launch even if ball grazed slowly
    if (ball.vy > -380) {
      ball.vy = -Math.max(380, leverBoost * 0.9)
    }
    // Slight directional aiming based on hit position along the blade
    const aimBias = (hit.t - 0.55) * 180
    ball.vx += flipper.side === 'left' ? aimBias : -aimBias

    events.push({
      type: 'flipper',
      x: hit.cx,
      y: hit.cy,
      intensity: 0.65 + hit.t * 0.35,
    })
    limitSpeed(ball)
    return true
  }

  limitSpeed(ball)
  return false
}

function collideBallWithSegment(
  ball: BallState,
  seg: WallSegment,
  events: PinballEvent[],
  rng?: RngFn
): boolean {
  const hit = closestPointOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2)
  if (hit.dist >= ball.radius) return false

  const nx = hit.nx
  const ny = hit.ny
  const overlap = ball.radius - hit.dist
  ball.x += nx * (overlap + 0.15)
  ball.y += ny * (overlap + 0.15)

  const vn = ball.vx * nx + ball.vy * ny
  if (vn < 0) {
    const restitution = seg.restitution
    ball.vx -= (1 + restitution) * vn * nx
    ball.vy -= (1 + restitution) * vn * ny

    if (seg.kind === 'slingshot' && seg.kickSpeed) {
      // Only kick forcefully from the active outward face (toward center playfield)
      const isLeft = (seg.slingshotId ?? '').includes('left')
      if ((isLeft && nx > 0.25) || (!isLeft && nx < -0.25)) {
        const kick = seg.kickSpeed + (safeRng(rng) - 0.5) * 40
        ball.vx = nx * kick
        ball.vy = Math.min(ny * kick - 80, -240)
        limitSpeed(ball)
        return true
      }
    }

    if (Math.abs(vn) > 180 && seg.kind !== 'apron') {
      events.push({
        type: 'wall',
        x: hit.cx,
        y: hit.cy,
        intensity: clamp(Math.abs(vn) / 800, 0.2, 1),
      })
    }
  }

  limitSpeed(ball)
  return false
}

function collideBallWithBumper(
  ball: BallState,
  bumper: BumperDef,
  rng?: RngFn
): boolean {
  const dx = ball.x - bumper.x
  const dy = ball.y - bumper.y
  const dist = Math.hypot(dx, dy)
  const minDist = ball.radius + bumper.radius
  if (dist >= minDist) return false

  const nx = dist > 1e-6 ? dx / dist : 0
  const ny = dist > 1e-6 ? dy / dist : -1
  ball.x = bumper.x + nx * (minDist + 0.6)
  ball.y = bumper.y + ny * (minDist + 0.6)

  const vn = ball.vx * nx + ball.vy * ny
  const incomingSpeed = Math.hypot(ball.vx, ball.vy)
  if (vn < 0) {
    ball.vx -= (1 + BUMPER_RESTITUTION) * vn * nx
    ball.vy -= (1 + BUMPER_RESTITUTION) * vn * ny
  }

  const targetSpeed = Math.max(bumper.kickSpeed, incomingSpeed * 1.03)
  const jitter = (safeRng(rng) - 0.5) * 28
  const tx = -ny
  const ty = nx
  const curTang = ball.vx * tx + ball.vy * ty
  ball.vx = nx * targetSpeed + tx * (curTang * 0.25 + jitter)
  ball.vy = ny * targetSpeed + ty * (curTang * 0.25 + jitter)
  limitSpeed(ball)
  return true
}

function addPopup(
  popups: FloatingPopup[],
  x: number,
  y: number,
  text: string,
  color: string
): void {
  popups.push({ x, y, text, color, lifeMs: 750, maxLifeMs: 750 })
  if (popups.length > 12) {
    popups.splice(0, popups.length - 12)
  }
}

export function stepGame(state: PinballState, dtMs: number, rng?: RngFn): PinballState {
  // Reject non-integer or invalid step durations without mutating state
  if (!Number.isInteger(dtMs) || dtMs <= 0 || dtMs > MAX_STEP_MS) {
    return state
  }
  if (state.phase === 'gameover' || state.phase === 'paused') {
    return state
  }
  if (!isValidBall(state.ball)) {
    return state
  }

  // Decay visual timers
  const nextPopups = state.popups
    .map((p) => ({ ...p, y: p.y - 0.03 * dtMs, lifeMs: p.lifeMs - dtMs }))
    .filter((p) => p.lifeMs > 0)

  const nextBumpers = state.bumpers.map((b) => ({
    ...b,
    flashMs: b.flashMs > 0 ? Math.max(0, b.flashMs - dtMs) : 0,
  }))
  const nextSlingshots = state.slingshots.map((s) => ({
    ...s,
    flashMs: s.flashMs && s.flashMs > 0 ? Math.max(0, s.flashMs - dtMs) : 0,
  }))
  const nextTargets = state.targets.map((t) => ({
    ...t,
    flashMs: t.flashMs > 0 ? Math.max(0, t.flashMs - dtMs) : 0,
  }))
  const nextLanes = state.lanes.map((l) => ({
    ...l,
    cooldownMs: l.cooldownMs > 0 ? Math.max(0, l.cooldownMs - dtMs) : 0,
    flashMs: l.flashMs > 0 ? Math.max(0, l.flashMs - dtMs) : 0,
  }))

  // Ready state: handle plunger charging animation & flippers
  if (state.phase === 'ready') {
    const dtSec = dtMs / 1000
    const leftFlipper = updateFlipperAngle(state.leftFlipper, dtSec)
    const rightFlipper = updateFlipperAngle(state.rightFlipper, dtSec)
    const nextPower = state.plungerCharging
      ? Math.min(1, state.plungerPower + dtMs / 950)
      : state.plungerPower
    const ballY = SHOOTER_START_Y + nextPower * 28
    return {
      ...state,
      ball: { ...state.ball, x: SHOOTER_CENTER_X, y: ballY, vx: 0, vy: 0, inShooterLane: true },
      leftFlipper,
      rightFlipper,
      bumpers: nextBumpers,
      slingshots: nextSlingshots,
      targets: nextTargets,
      lanes: nextLanes,
      plungerPower: nextPower,
      popups: nextPopups,
      events: [],
      elapsedMs: state.elapsedMs + dtMs,
    }
  }

  // Brief pause after ball drain before spawning next ball in shooter lane
  if (state.phase === 'ball_lost') {
    const remaining = state.ballLostTimerMs - dtMs
    if (remaining <= 0) {
      return {
        ...state,
        phase: 'ready',
        ball: createBallInShooter(),
        leftFlipper: { ...state.leftFlipper, angle: state.leftFlipper.restAngle, angularVelocity: 0 },
        rightFlipper: { ...state.rightFlipper, angle: state.rightFlipper.restAngle, angularVelocity: 0 },
        bumpers: nextBumpers,
        slingshots: nextSlingshots,
        targets: nextTargets,
        lanes: nextLanes,
        ballLostTimerMs: 0,
        combo: 0,
        comboTimerMs: 0,
        plungerPower: 0,
        plungerCharging: false,
        trail: [],
        popups: nextPopups,
        events: [],
        elapsedMs: state.elapsedMs + dtMs,
      }
    }
    return {
      ...state,
      bumpers: nextBumpers,
      slingshots: nextSlingshots,
      targets: nextTargets,
      lanes: nextLanes,
      ballLostTimerMs: remaining,
      popups: nextPopups,
      events: [],
      elapsedMs: state.elapsedMs + dtMs,
    }
  }

  // Playing phase: substep physics
  const subDtSec = dtMs / 1000 / SUBSTEPS
  const ball: BallState = { ...state.ball }
  let leftFlipper = state.leftFlipper
  let rightFlipper = state.rightFlipper
  let score = state.score
  let multiplier = state.multiplier
  let combo = state.combo
  let comboTimerMs = state.comboTimerMs > 0 ? Math.max(0, state.comboTimerMs - dtMs) : 0
  if (comboTimerMs === 0) combo = 0
  let bumperHits = state.bumperHits
  const events: PinballEvent[] = []
  const ballSaveMs = state.ballSaveMs > 0 ? Math.max(0, state.ballSaveMs - dtMs) : 0

  for (let s = 0; s < SUBSTEPS; s++) {
    leftFlipper = updateFlipperAngle(leftFlipper, subDtSec)
    rightFlipper = updateFlipperAngle(rightFlipper, subDtSec)

    ball.vy += GRAVITY * subDtSec
    // Subtle rolling/air damping so speed stays controllable
    ball.vx *= 1 - 0.03 * subDtSec
    ball.vy *= 1 - 0.015 * subDtSec
    limitSpeed(ball)

    ball.x += ball.vx * subDtSec
    ball.y += ball.vy * subDtSec

    // Track once the ball exits the shooter lane into main playfield
    if (ball.inShooterLane && ball.x < PLAYFIELD_ENTRY_X && ball.y < SHOOTER_DIVIDER_TOP + 20) {
      ball.inShooterLane = false
    }

    // Static walls
    for (let i = 0; i < STATIC_WALLS.length; i++) {
      collideBallWithSegment(ball, STATIC_WALLS[i], events, rng)
    }

    // One-way gate prevents ball from re-entering shooter lane once in playfield
    if (!ball.inShooterLane) {
      collideBallWithSegment(ball, ONE_WAY_GATE, events, rng)
    }

    // Slingshots
    for (let i = 0; i < nextSlingshots.length; i++) {
      const seg = nextSlingshots[i]
      const kicked = collideBallWithSegment(ball, seg, events, rng)
      if (kicked) {
        seg.flashMs = 150
        combo += 1
        comboTimerMs = COMBO_WINDOW_MS
        const pts = 50 * multiplier
        score += pts
        const midX = (seg.x1 + seg.x2) / 2
        const midY = (seg.y1 + seg.y2) / 2
        addPopup(nextPopups, midX, midY - 10, `+${pts}`, '#38bdf8')
        events.push({ type: 'slingshot', x: midX, y: midY, points: pts, intensity: 0.85 })
      }
    }

    // Flippers
    collideBallWithFlipper(ball, leftFlipper, events)
    collideBallWithFlipper(ball, rightFlipper, events)

    // Pop bumpers
    for (let i = 0; i < nextBumpers.length; i++) {
      const bumper = nextBumpers[i]
      if (collideBallWithBumper(ball, bumper, rng)) {
        bumper.flashMs = 180
        bumperHits += 1
        combo += 1
        comboTimerMs = COMBO_WINDOW_MS
        const pts = bumper.points * multiplier
        score += pts
        addPopup(nextPopups, bumper.x, bumper.y - bumper.radius - 6, `+${pts}`, bumper.color)
        events.push({
          type: 'bumper',
          x: bumper.x,
          y: bumper.y,
          points: pts,
          color: bumper.color,
          intensity: 0.9,
        })
      }
    }

    // Drop targets
    for (let i = 0; i < nextTargets.length; i++) {
      const target = nextTargets[i]
      if (target.down) continue
      const dx = ball.x - target.x
      const dy = ball.y - target.y
      const dist = Math.hypot(dx, dy)
      const minDist = ball.radius + target.radius
      if (dist < minDist) {
        const nx = dist > 1e-6 ? dx / dist : target.bank === 'left' ? 1 : -1
        const ny = dist > 1e-6 ? dy / dist : 0
        ball.x = target.x + nx * (minDist + 0.5)
        ball.y = target.y + ny * (minDist + 0.5)
        const vn = ball.vx * nx + ball.vy * ny
        if (vn < 0) {
          ball.vx -= 1.75 * vn * nx
          ball.vy -= 1.75 * vn * ny
        }
        target.down = true
        target.flashMs = 220
        combo += 1
        comboTimerMs = COMBO_WINDOW_MS
        const pts = target.points * multiplier
        score += pts
        addPopup(nextPopups, target.x + (target.bank === 'left' ? 24 : -24), target.y, `+${pts}`, '#fbbf24')
        events.push({ type: 'target', x: target.x, y: target.y, points: pts, color: '#fbbf24' })

        // Check if full bank cleared
        const bankTargets = nextTargets.filter((t) => t.bank === target.bank)
        if (bankTargets.every((t) => t.down)) {
          const bankBonus = 500 * multiplier
          score += bankBonus
          for (const bt of bankTargets) {
            bt.down = false
            bt.flashMs = 360
          }
          const prevMult = multiplier
          multiplier = Math.min(MAX_MULTIPLIER, multiplier + 1)
          addPopup(nextPopups, PLAYFIELD_CX, 340, `+${bankBonus}`, '#facc15')
          events.push({ type: 'target_bank', x: target.x, y: target.y, points: bankBonus })
          if (multiplier > prevMult) {
            events.push({ type: 'multiplier', x: PLAYFIELD_CX, y: 420, points: multiplier })
          }
        }
      }
    }

    // Top rollover lanes (sensor only, no collision bounce)
    for (let i = 0; i < nextLanes.length; i++) {
      const lane = nextLanes[i]
      if (lane.cooldownMs > 0) continue
      const dist = Math.hypot(ball.x - lane.x, ball.y - lane.y)
      if (dist < lane.radius + ball.radius * 0.5) {
        lane.cooldownMs = 450
        lane.flashMs = 260
        if (!lane.lit) {
          lane.lit = true
          const pts = 150 * multiplier
          score += pts
          addPopup(nextPopups, lane.x, lane.y - 16, `+${pts}`, '#22d3ee')
          events.push({ type: 'lane', x: lane.x, y: lane.y, points: pts, color: '#22d3ee' })
        }
        if (nextLanes.every((l) => l.lit)) {
          const laneBonus = 1000 * multiplier
          score += laneBonus
          const prevMult = multiplier
          multiplier = Math.min(MAX_MULTIPLIER, multiplier + 1)
          for (const l of nextLanes) {
            l.lit = false
            l.flashMs = 400
          }
          addPopup(nextPopups, PLAYFIELD_CX, 162, `+${laneBonus}`, '#a855f7')
          events.push({ type: 'lane_complete', x: PLAYFIELD_CX, y: 126, points: laneBonus })
          if (multiplier > prevMult) {
            events.push({ type: 'multiplier', x: PLAYFIELD_CX, y: 420, points: multiplier })
          }
        }
      }
    }

    // Safety clamp inside outer table box to avoid extreme escapes
    if (ball.x < PLAYFIELD_LEFT + ball.radius) {
      ball.x = PLAYFIELD_LEFT + ball.radius
      if (ball.vx < 0) ball.vx = -ball.vx * WALL_RESTITUTION
    }
    if (ball.x > SHOOTER_RIGHT - ball.radius) {
      ball.x = SHOOTER_RIGHT - ball.radius
      if (ball.vx > 0) ball.vx = -ball.vx * WALL_RESTITUTION
    }
    if (ball.y < ARCH_CENTER_Y - ARCH_RADIUS + ball.radius) {
      ball.y = ARCH_CENTER_Y - ARCH_RADIUS + ball.radius
      if (ball.vy < 0) ball.vy = -ball.vy * WALL_RESTITUTION
    }

    // Shooter lane bottom settle: if a weak launch falls back down shooter lane, return to ready without losing a life
    if (ball.inShooterLane && ball.y >= SHOOTER_START_Y && Math.abs(ball.vy) < 90 && ball.x >= SHOOTER_LEFT) {
      return {
        ...state,
        phase: 'ready',
        ball: createBallInShooter(),
        leftFlipper,
        rightFlipper,
        bumpers: nextBumpers,
        slingshots: nextSlingshots,
        targets: nextTargets,
        lanes: nextLanes,
        score,
        multiplier,
        combo,
        comboTimerMs,
        bumperHits,
        plungerPower: 0,
        plungerCharging: false,
        trail: [],
        popups: nextPopups,
        events,
        elapsedMs: state.elapsedMs + dtMs,
        ballSaveMs: 0,
      }
    }

    // Drain check (only in main playfield)
    if (!ball.inShooterLane && ball.y > DRAIN_Y) {
      if (ballSaveMs > 0) {
        // Ball Save rescues the ball without decrementing lives!
        return {
          ...state,
          phase: 'ready',
          ball: createBallInShooter(),
          leftFlipper,
          rightFlipper,
          bumpers: nextBumpers,
          slingshots: nextSlingshots,
          targets: nextTargets,
          lanes: nextLanes,
          score,
          multiplier,
          combo: 0,
          comboTimerMs: 0,
          bumperHits,
          plungerPower: 0,
          plungerCharging: false,
          trail: [],
          popups: nextPopups,
          events: [{ type: 'launch', x: PLAYFIELD_CX, y: 690, intensity: 0.6 }],
          elapsedMs: state.elapsedMs + dtMs,
          ballSaveMs: 0,
        }
      }

      const nextLives = Math.max(0, state.lives - 1)
      if (nextLives === 0) {
        return {
          ...state,
          phase: 'gameover',
          ball: { ...ball, vx: 0, vy: 0 },
          leftFlipper: { ...leftFlipper, pressed: false },
          rightFlipper: { ...rightFlipper, pressed: false },
          bumpers: nextBumpers,
          slingshots: nextSlingshots,
          targets: nextTargets,
          lanes: nextLanes,
          score,
          lives: 0,
          multiplier,
          combo: 0,
          comboTimerMs: 0,
          bumperHits,
          trail: [],
          popups: nextPopups,
          events: [...events, { type: 'gameover', x: PLAYFIELD_CX, y: DRAIN_Y }],
          elapsedMs: state.elapsedMs + dtMs,
          ballSaveMs: 0,
        }
      }

      return {
        ...state,
        phase: 'ball_lost',
        ball: { ...ball, vx: 0, vy: 0 },
        leftFlipper,
        rightFlipper,
        bumpers: nextBumpers,
        slingshots: nextSlingshots,
        targets: nextTargets,
        lanes: nextLanes,
        score,
        lives: nextLives,
        multiplier: 1,
        combo: 0,
        comboTimerMs: 0,
        bumperHits,
        ballLostTimerMs: BALL_LOST_DELAY_MS,
        trail: [],
        popups: nextPopups,
        events: [...events, { type: 'ball_lost', x: PLAYFIELD_CX, y: DRAIN_Y }],
        elapsedMs: state.elapsedMs + dtMs,
        ballSaveMs: 0,
      }
    }
  }

  // Update motion trail
  const nextTrail = [...state.trail, { x: ball.x, y: ball.y }]
  if (nextTrail.length > MAX_TRAIL_POINTS) {
    nextTrail.splice(0, nextTrail.length - MAX_TRAIL_POINTS)
  }

  return {
    ...state,
    ball,
    leftFlipper,
    rightFlipper,
    bumpers: nextBumpers,
    slingshots: nextSlingshots,
    targets: nextTargets,
    lanes: nextLanes,
    score,
    multiplier,
    combo,
    comboTimerMs,
    bumperHits,
    trail: nextTrail,
    popups: nextPopups,
    events,
    elapsedMs: state.elapsedMs + dtMs,
    ballSaveMs,
  }
}
