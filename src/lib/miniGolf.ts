/**
 * Pure frontend Mini Golf simulation, multi-hole course definitions & state machine.
 * Zero network requests, zero persistence, pure immutable transitions.
 */

export type GamePhase = 'aiming' | 'rolling' | 'hole-complete' | 'finished'

export type NoticeCode =
  | 'ready'
  | 'rolling'
  | 'sand'
  | 'water_penalty'
  | 'bumper'
  | 'max_strokes'
  | 'hole_in_one'
  | 'albatross'
  | 'eagle'
  | 'birdie'
  | 'par'
  | 'bogey'
  | 'double_bogey'
  | 'over_par'
  | 'round_complete'

export type ScoreBadge =
  | 'hole-in-one'
  | 'albatross'
  | 'eagle'
  | 'birdie'
  | 'par'
  | 'bogey'
  | 'double-bogey'
  | 'over'

export interface Vec2 {
  x: number
  y: number
}

export interface RectZone {
  x: number
  y: number
  w: number
  h: number
}

export interface WaterZone {
  x: number
  y: number
  w: number
  h: number
  /** Optional rounded corner radius for rendering & smoother edge feel. */
  radius?: number
}

export interface WallSegment {
  x1: number
  y1: number
  x2: number
  y2: number
  /** Optional restitution override (defaults to WALL_RESTITUTION). */
  restitution?: number
}

export interface BumperObstacle {
  x: number
  y: number
  radius: number
  /** Restitution multiplier (>1 gives pinball-like kick). */
  bounce?: number
}

export interface MovingWall {
  id: string
  /** Half-width and half-height of the moving block. */
  w: number
  h: number
  /** Endpoints of oscillation center. */
  x1: number
  y1: number
  x2: number
  y2: number
  /** Oscillation frequency in radians per second. */
  speed: number
  /** Phase offset in radians. */
  phase: number
}

export interface HoleDef {
  id: number
  par: number
  nameKey: string
  tee: Vec2
  cup: Vec2
  /** Playable outer fairway bounds inside the canvas frame. */
  bounds: RectZone
  /** Decorative / interior fairway shapes (drawn as crisp turf). Optional; defaults to bounds. */
  fairwayRects?: RectZone[]
  /** Solid static rectangle walls inside the course. */
  blocks: RectZone[]
  /** Angled or straight wall segments for bank shots & chamfered corners. */
  segments: WallSegment[]
  /** Sand bunker slowdown zones. */
  bunkers: RectZone[]
  /** Water hazard penalty zones. */
  waters: WaterZone[]
  /** Circular bounce bumpers. */
  bumpers: BumperObstacle[]
  /** Oscillating gate obstacles. */
  movingWalls: MovingWall[]
}

export interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  lastSafeX: number
  lastSafeY: number
  inSand: boolean
  inCup: boolean
  /** Visual scale when sinking into cup (1 -> 0.45). */
  sinkProgress: number
}

export type GolfEventKind =
  | 'putt'
  | 'wall-hit'
  | 'bumper-hit'
  | 'sand-enter'
  | 'water-splash'
  | 'lip-out'
  | 'cup-in'
  | 'max-strokes'

export interface GolfEvent {
  kind: GolfEventKind
  x: number
  y: number
  intensity: number
}

export interface HoleResult {
  holeIndex: number
  holeId: number
  par: number
  strokes: number
  diff: number
  badge: ScoreBadge
}

export interface MiniGolfState {
  phase: GamePhase
  holeIndex: number
  ball: BallState
  holeStrokes: number
  waterPenalties: number
  /** Completed hole results keyed by holeIndex order. */
  holeResults: HoleResult[]
  totalStrokes: number
  totalPar: number
  /** Elapsed simulation time in seconds (drives moving walls & water shimmer). */
  elapsedSec: number
  /** Monotonic integer tick counter. */
  tickCount: number
  /** Last shot launch angle & power (for UI feedback / replay hint). */
  lastShotAngle: number | null
  lastShotPower: number | null
  notice: NoticeCode
  events: GolfEvent[]
  /** Prevent duplicate sand enter sound/event spam during same roll. */
  sandEventCooldown: number
}

export interface AimPreviewPoint {
  x: number
  y: number
  alpha: number
  bounced: boolean
}

export interface AimPreview {
  angle: number
  power: number
  points: AimPreviewPoint[]
  firstHit: Vec2 | null
  bounced: boolean
}

// Logical playfield dimensions (aspect 16:10, crisp at desktop & mobile).
export const COURSE_WIDTH = 960
export const COURSE_HEIGHT = 600
export const FIXED_STEP_MS = 1000 / 60
export const FIXED_STEP_SEC = 1 / 60
export const PHYSICS_SUBSTEPS = 6

// Physics constants tuned for crisp, responsive mini-golf putting.
export const BALL_RADIUS = 10
export const CUP_RADIUS = 15
export const MAX_SHOT_POWER = 1
export const MIN_SHOT_POWER = 0.05
export const MAX_LAUNCH_SPEED = 860
export const WALL_RESTITUTION = 0.78
export const BUMPER_RESTITUTION = 1.12
/** Grass deceleration (units/s^2) + gentle proportional drag. */
export const GRASS_DECEL = 120
export const GRASS_DRAG = 0.55
/** Sand bunker slowdown (much stronger drag & decel). */
export const SAND_DECEL = 440
export const SAND_DRAG = 3.2
/** Speed below which ball comes to a full stop. */
export const STOP_SPEED = 7.5
/** Maximum speed at which the ball can be captured by the cup. */
export const MAX_CUP_CAPTURE_SPEED = 310
/** Slight rim lip pull when passing slowly very close to cup edge. */
export const CUP_PULL_RADIUS = CUP_RADIUS + 9
export const CUP_PULL_ACCEL = 320
/** Hard cap per hole so players never get stuck forever. */
export const MAX_STROKES_PER_HOLE = 10
/** Safety cap for ticks per single shot before auto-settling. */
export const MAX_ROLL_TICKS = 900

function makeCornerChamfers(b: RectZone, size: number): WallSegment[] {
  return [
    { x1: b.x, y1: b.y + size, x2: b.x + size, y2: b.y },
    { x1: b.x + b.w - size, y1: b.y, x2: b.x + b.w, y2: b.y + size },
    { x1: b.x + b.w, y1: b.y + b.h - size, x2: b.x + b.w - size, y2: b.y + b.h },
    { x1: b.x + size, y1: b.y + b.h, x2: b.x, y2: b.y + b.h - size },
  ]
}

export const COURSES: readonly HoleDef[] = Object.freeze([
  // Hole 1: Warm-up straightaway with gentle chamfered corners & a side bunker.
  {
    id: 1,
    par: 2,
    nameKey: 'hole1',
    tee: { x: 165, y: 300 },
    cup: { x: 780, y: 300 },
    bounds: { x: 70, y: 120, w: 820, h: 360 },
    blocks: [],
    segments: makeCornerChamfers({ x: 70, y: 120, w: 820, h: 360 }, 42),
    bunkers: [{ x: 430, y: 345, w: 170, h: 95 }],
    waters: [],
    bumpers: [],
    movingWalls: [],
  },
  // Hole 2: Bank shot bend around a timber barrier.
  {
    id: 2,
    par: 3,
    nameKey: 'hole2',
    tee: { x: 160, y: 420 },
    cup: { x: 785, y: 195 },
    bounds: { x: 70, y: 90, w: 820, h: 420 },
    blocks: [
      { x: 420, y: 240, w: 56, h: 270 },
    ],
    segments: [
      ...makeCornerChamfers({ x: 70, y: 90, w: 820, h: 420 }, 46),
      { x1: 580, y1: 90, x2: 730, y2: 190 },
    ],
    bunkers: [{ x: 540, y: 350, w: 145, h: 105 }],
    waters: [],
    bumpers: [{ x: 300, y: 195, radius: 24, bounce: 1.05 }],
    movingWalls: [],
  },
  // Hole 3: Twin ponds split the fairway — thread the bridge or bank around.
  {
    id: 3,
    par: 3,
    nameKey: 'hole3',
    tee: { x: 150, y: 300 },
    cup: { x: 795, y: 300 },
    bounds: { x: 65, y: 95, w: 830, h: 410 },
    blocks: [
      { x: 425, y: 95, w: 110, h: 26 },
      { x: 425, y: 479, w: 110, h: 26 },
    ],
    segments: makeCornerChamfers({ x: 65, y: 95, w: 830, h: 410 }, 40),
    bunkers: [{ x: 635, y: 155, w: 95, h: 85 }],
    waters: [
      { x: 375, y: 135, w: 205, h: 112, radius: 18 },
      { x: 375, y: 353, w: 205, h: 112, radius: 18 },
    ],
    bumpers: [],
    movingWalls: [],
  },
  // Hole 4: Bumper garden — weave or ricochet through three lively posts.
  {
    id: 4,
    par: 3,
    nameKey: 'hole4',
    tee: { x: 155, y: 300 },
    cup: { x: 795, y: 300 },
    bounds: { x: 70, y: 100, w: 820, h: 400 },
    blocks: [],
    segments: [
      ...makeCornerChamfers({ x: 70, y: 100, w: 820, h: 400 }, 64),
    ],
    bunkers: [
      { x: 265, y: 145, w: 115, h: 75 },
      { x: 565, y: 380, w: 115, h: 75 },
    ],
    waters: [],
    bumpers: [
      { x: 410, y: 220, radius: 26, bounce: 1.18 },
      { x: 410, y: 380, radius: 26, bounce: 1.18 },
      { x: 565, y: 300, radius: 28, bounce: 1.2 },
    ],
    movingWalls: [],
  },
  // Hole 5: Moving windmill gate protecting a recessed cup.
  {
    id: 5,
    par: 3,
    nameKey: 'hole5',
    tee: { x: 150, y: 300 },
    cup: { x: 790, y: 300 },
    bounds: { x: 70, y: 105, w: 820, h: 390 },
    blocks: [
      { x: 500, y: 105, w: 40, h: 120 },
      { x: 500, y: 375, w: 40, h: 120 },
    ],
    segments: makeCornerChamfers({ x: 70, y: 105, w: 820, h: 390 }, 38),
    bunkers: [{ x: 265, y: 235, w: 105, h: 130 }],
    waters: [],
    bumpers: [{ x: 675, y: 185, radius: 22, bounce: 1.08 }],
    movingWalls: [
      {
        id: 'gate-5',
        w: 16,
        h: 44,
        x1: 520,
        y1: 255,
        x2: 520,
        y2: 345,
        speed: 1.85,
        phase: 0,
      },
    ],
  },
  // Hole 6: Dogleg island — skip the lagoon along the upper ridge.
  {
    id: 6,
    par: 4,
    nameKey: 'hole6',
    tee: { x: 155, y: 420 },
    cup: { x: 785, y: 410 },
    bounds: { x: 65, y: 80, w: 830, h: 440 },
    blocks: [
      { x: 325, y: 255, w: 30, h: 265 },
      { x: 605, y: 255, w: 30, h: 265 },
    ],
    segments: [
      ...makeCornerChamfers({ x: 65, y: 80, w: 830, h: 440 }, 42),
      { x1: 355, y1: 255, x2: 405, y2: 205 },
      { x1: 605, y1: 255, x2: 555, y2: 205 },
    ],
    bunkers: [
      { x: 400, y: 100, w: 160, h: 72 },
      { x: 690, y: 160, w: 110, h: 90 },
    ],
    waters: [
      { x: 375, y: 315, w: 210, h: 185, radius: 14 },
    ],
    bumpers: [
      { x: 200, y: 160, radius: 24, bounce: 1.08 },
      { x: 785, y: 145, radius: 22, bounce: 1.05 },
    ],
    movingWalls: [],
  },
  // Hole 7: Chicane canyon — double angled banks & bunker trap.
  {
    id: 7,
    par: 3,
    nameKey: 'hole7',
    tee: { x: 145, y: 185 },
    cup: { x: 800, y: 415 },
    bounds: { x: 65, y: 80, w: 830, h: 440 },
    blocks: [
      { x: 310, y: 80, w: 38, h: 250 },
      { x: 575, y: 265, w: 38, h: 255 },
    ],
    segments: [
      ...makeCornerChamfers({ x: 65, y: 80, w: 830, h: 440 }, 36),
      { x1: 120, y1: 520, x2: 310, y2: 390 },
      { x1: 613, y1: 145, x2: 790, y2: 80 },
    ],
    bunkers: [
      { x: 385, y: 140, w: 135, h: 85 },
      { x: 385, y: 375, w: 135, h: 85 },
    ],
    waters: [],
    bumpers: [{ x: 460, y: 300, radius: 25, bounce: 1.15 }],
    movingWalls: [],
  },
  // Hole 8: Twin-gate water hazard sprint.
  {
    id: 8,
    par: 4,
    nameKey: 'hole8',
    tee: { x: 135, y: 300 },
    cup: { x: 815, y: 300 },
    bounds: { x: 60, y: 85, w: 840, h: 430 },
    blocks: [
      { x: 280, y: 255, w: 28, h: 90 },
      { x: 650, y: 255, w: 28, h: 90 },
    ],
    segments: makeCornerChamfers({ x: 60, y: 85, w: 840, h: 430 }, 44),
    bunkers: [{ x: 410, y: 245, w: 135, h: 110 }],
    waters: [
      { x: 390, y: 95, w: 180, h: 86, radius: 14 },
      { x: 390, y: 419, w: 180, h: 86, radius: 14 },
    ],
    bumpers: [],
    movingWalls: [
      {
        id: 'gate-8a',
        w: 14,
        h: 40,
        x1: 294,
        y1: 140,
        x2: 294,
        y2: 210,
        speed: 1.65,
        phase: 0,
      },
      {
        id: 'gate-8b',
        w: 14,
        h: 40,
        x1: 664,
        y1: 390,
        x2: 664,
        y2: 460,
        speed: 1.65,
        phase: Math.PI,
      },
    ],
  },
  // Hole 9: Grand Finale — island green surrounded by water channels, bumpers & moving guard.
  {
    id: 9,
    par: 4,
    nameKey: 'hole9',
    tee: { x: 135, y: 300 },
    cup: { x: 785, y: 300 },
    bounds: { x: 60, y: 75, w: 840, h: 450 },
    blocks: [
      { x: 560, y: 75, w: 32, h: 115 },
      { x: 560, y: 410, w: 32, h: 115 },
    ],
    segments: [
      ...makeCornerChamfers({ x: 60, y: 75, w: 840, h: 450 }, 52),
      { x1: 720, y1: 75, x2: 900, y2: 185 },
      { x1: 720, y1: 525, x2: 900, y2: 415 },
    ],
    bunkers: [
      { x: 250, y: 120, w: 120, h: 80 },
      { x: 250, y: 400, w: 120, h: 80 },
    ],
    waters: [
      { x: 405, y: 135, w: 115, h: 95, radius: 16 },
      { x: 405, y: 370, w: 115, h: 95, radius: 16 },
    ],
    bumpers: [
      { x: 320, y: 300, radius: 24, bounce: 1.18 },
      { x: 690, y: 205, radius: 21, bounce: 1.12 },
      { x: 690, y: 395, radius: 21, bounce: 1.12 },
    ],
    movingWalls: [
      {
        id: 'gate-9',
        w: 15,
        h: 42,
        x1: 576,
        y1: 235,
        x2: 576,
        y2: 365,
        speed: 1.55,
        phase: Math.PI / 2,
      },
    ],
  },
])

export const TOTAL_HOLES = COURSES.length
export const TOTAL_COURSE_PAR = COURSES.reduce((acc, h) => acc + h.par, 0)

export function getHoleDef(holeIndex: number): HoleDef {
  const safeIdx = Math.max(0, Math.min(COURSES.length - 1, Math.floor(holeIndex)))
  return COURSES[safeIdx]
}

export function getMovingWallRect(wall: MovingWall, elapsedSec: number): RectZone {
  const raw = 0.5 + 0.5 * Math.sin(elapsedSec * wall.speed + wall.phase)
  const cx = wall.x1 + (wall.x2 - wall.x1) * raw
  const cy = wall.y1 + (wall.y2 - wall.y1) * raw
  return {
    x: cx - wall.w,
    y: cy - wall.h,
    w: wall.w * 2,
    h: wall.h * 2,
  }
}

export function pointInRect(x: number, y: number, r: RectZone): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
}

export function pointInWater(x: number, y: number, w: WaterZone): boolean {
  const rad = Math.max(0, Math.min(w.radius ?? 0, w.w / 2, w.h / 2))
  if (x < w.x || x > w.x + w.w || y < w.y || y > w.y + w.h) return false
  if (rad <= 0) return true
  const innerX1 = w.x + rad
  const innerX2 = w.x + w.w - rad
  const innerY1 = w.y + rad
  const innerY2 = w.y + w.h - rad
  if (x >= innerX1 && x <= innerX2) return true
  if (y >= innerY1 && y <= innerY2) return true
  const cx = x < innerX1 ? innerX1 : innerX2
  const cy = y < innerY1 ? innerY1 : innerY2
  return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= rad * rad
}

export function isPointInSand(hole: HoleDef, x: number, y: number): boolean {
  for (const b of hole.bunkers) {
    if (pointInRect(x, y, b)) return true
  }
  return false
}

export function isPointInWater(hole: HoleDef, x: number, y: number): boolean {
  for (const w of hole.waters) {
    if (pointInWater(x, y, w)) return true
  }
  return false
}

export function classifyScore(strokes: number, par: number): { badge: ScoreBadge; notice: NoticeCode } {
  const diff = strokes - par
  if (strokes === 1) return { badge: 'hole-in-one', notice: 'hole_in_one' }
  if (diff <= -3) return { badge: 'albatross', notice: 'albatross' }
  if (diff === -2) return { badge: 'eagle', notice: 'eagle' }
  if (diff === -1) return { badge: 'birdie', notice: 'birdie' }
  if (diff === 0) return { badge: 'par', notice: 'par' }
  if (diff === 1) return { badge: 'bogey', notice: 'bogey' }
  if (diff === 2) return { badge: 'double-bogey', notice: 'double_bogey' }
  return { badge: 'over', notice: 'over_par' }
}

function createBallForHole(hole: HoleDef): BallState {
  return {
    x: hole.tee.x,
    y: hole.tee.y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    lastSafeX: hole.tee.x,
    lastSafeY: hole.tee.y,
    inSand: isPointInSand(hole, hole.tee.x, hole.tee.y),
    inCup: false,
    sinkProgress: 0,
  }
}

export function createGame(startHoleIndex = 0): MiniGolfState {
  const safeIdx = Number.isInteger(startHoleIndex) && startHoleIndex >= 0 && startHoleIndex < COURSES.length
    ? startHoleIndex
    : 0
  const hole = COURSES[safeIdx]
  return {
    phase: 'aiming',
    holeIndex: safeIdx,
    ball: createBallForHole(hole),
    holeStrokes: 0,
    waterPenalties: 0,
    holeResults: [],
    totalStrokes: 0,
    totalPar: 0,
    elapsedSec: 0,
    tickCount: 0,
    lastShotAngle: null,
    lastShotPower: null,
    notice: 'ready',
    events: [],
    sandEventCooldown: 0,
  }
}

export function restartRound(): MiniGolfState {
  return createGame(0)
}

export function restartCurrentHole(state: MiniGolfState): MiniGolfState {
  const hole = getHoleDef(state.holeIndex)
  const existing = state.holeResults.filter((r) => r.holeIndex !== state.holeIndex)
  const totalStrokes = existing.reduce((sum, r) => sum + r.strokes, 0)
  const totalPar = existing.reduce((sum, r) => sum + r.par, 0)
  return {
    ...state,
    phase: 'aiming',
    ball: createBallForHole(hole),
    holeStrokes: 0,
    waterPenalties: 0,
    holeResults: existing,
    totalStrokes,
    totalPar,
    lastShotAngle: null,
    lastShotPower: null,
    notice: 'ready',
    events: [],
    sandEventCooldown: 0,
  }
}

export function selectHole(state: MiniGolfState, holeIndex: number): MiniGolfState {
  if (!Number.isInteger(holeIndex) || holeIndex < 0 || holeIndex >= COURSES.length) {
    return state
  }
  const hole = COURSES[holeIndex]
  return {
    ...state,
    phase: 'aiming',
    holeIndex,
    ball: createBallForHole(hole),
    holeStrokes: 0,
    waterPenalties: 0,
    lastShotAngle: null,
    lastShotPower: null,
    notice: 'ready',
    events: [],
    sandEventCooldown: 0,
  }
}

export function nextHole(state: MiniGolfState): MiniGolfState {
  if (state.phase !== 'hole-complete') return state
  if (state.holeIndex + 1 >= COURSES.length) {
    return {
      ...state,
      phase: 'finished',
      notice: 'round_complete',
      events: [],
    }
  }
  const nextIdx = state.holeIndex + 1
  const hole = COURSES[nextIdx]
  return {
    ...state,
    phase: 'aiming',
    holeIndex: nextIdx,
    ball: createBallForHole(hole),
    holeStrokes: 0,
    waterPenalties: 0,
    lastShotAngle: null,
    lastShotPower: null,
    notice: 'ready',
    events: [],
    sandEventCooldown: 0,
  }
}

export function shoot(state: MiniGolfState, angleRad: number, power: number): MiniGolfState {
  if (state.phase !== 'aiming') return state
  if (!Number.isFinite(angleRad) || !Number.isFinite(power)) return state
  if (power <= 0) return state

  const clampedPower = Math.max(MIN_SHOT_POWER, Math.min(MAX_SHOT_POWER, power))
  const speed = clampedPower * MAX_LAUNCH_SPEED
  const vx = Math.cos(angleRad) * speed
  const vy = Math.sin(angleRad) * speed
  if (!Number.isFinite(vx) || !Number.isFinite(vy)) return state

  return {
    ...state,
    phase: 'rolling',
    ball: {
      ...state.ball,
      lastSafeX: state.ball.x,
      lastSafeY: state.ball.y,
      vx,
      vy,
    },
    holeStrokes: state.holeStrokes + 1,
    lastShotAngle: angleRad,
    lastShotPower: clampedPower,
    notice: 'rolling',
    events: [{ kind: 'putt', x: state.ball.x, y: state.ball.y, intensity: clampedPower }],
  }
}

/** Convenience wrapper: shoot directly from a drag vector (dx, dy) in logical coords. */
export function shootFromVector(state: MiniGolfState, dx: number, dy: number, maxDragDistance = 160): MiniGolfState {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(maxDragDistance) || maxDragDistance <= 0) {
    return state
  }
  const dist = Math.hypot(dx, dy)
  if (!Number.isFinite(dist) || dist < 1e-3) return state
  const power = Math.min(MAX_SHOT_POWER, dist / maxDragDistance)
  if (power < MIN_SHOT_POWER) return state
  const angle = Math.atan2(dy, dx)
  return shoot(state, angle, power)
}

/** Reflect velocity across a unit normal (nx, ny) with restitution. */
function reflectBallVelocity(ball: BallState, nx: number, ny: number, restitution: number): number {
  const vn = ball.vx * nx + ball.vy * ny
  if (vn >= 0) return 0
  const impulse = -(1 + restitution) * vn
  ball.vx += impulse * nx
  ball.vy += impulse * ny
  return Math.abs(vn)
}

function resolveSegmentCollision(
  ball: BallState,
  seg: WallSegment,
  events: GolfEvent[],
): void {
  const sx = seg.x2 - seg.x1
  const sy = seg.y2 - seg.y1
  const lenSq = sx * sx + sy * sy
  if (lenSq < 1e-9) return

  const t = Math.max(0, Math.min(1, ((ball.x - seg.x1) * sx + (ball.y - seg.y1) * sy) / lenSq))
  const cx = seg.x1 + sx * t
  const cy = seg.y1 + sy * t
  const dx = ball.x - cx
  const dy = ball.y - cy
  const distSq = dx * dx + dy * dy
  if (distSq >= ball.radius * ball.radius) return

  const dist = Math.sqrt(distSq)
  let nx = 0
  let ny = 0
  if (dist > 1e-6) {
    nx = dx / dist
    ny = dy / dist
  } else {
    // Fallback to segment perpendicular normal.
    const len = Math.sqrt(lenSq)
    nx = -sy / len
    ny = sx / len
    if (ball.vx * nx + ball.vy * ny > 0) {
      nx = -nx
      ny = -ny
    }
  }

  const overlap = ball.radius - dist
  ball.x += nx * overlap
  ball.y += ny * overlap

  const rest = seg.restitution ?? WALL_RESTITUTION
  const hitSpeed = reflectBallVelocity(ball, nx, ny, rest)
  if (hitSpeed > 25) {
    events.push({ kind: 'wall-hit', x: cx, y: cy, intensity: Math.min(1, hitSpeed / MAX_LAUNCH_SPEED) })
  }
}

function resolveRectCollision(
  ball: BallState,
  rect: RectZone,
  events: GolfEvent[],
  restitution = WALL_RESTITUTION,
): void {
  const closestX = Math.max(rect.x, Math.min(rect.x + rect.w, ball.x))
  const closestY = Math.max(rect.y, Math.min(rect.y + rect.h, ball.y))
  const dx = ball.x - closestX
  const dy = ball.y - closestY
  const distSq = dx * dx + dy * dy
  if (distSq >= ball.radius * ball.radius) return

  let nx = 0
  let ny = 0
  let overlap = 0

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq)
    nx = dx / dist
    ny = dy / dist
    overlap = ball.radius - dist
  } else {
    // Ball center inside rectangle (e.g., swept by moving wall): push out along shallowest axis.
    const left = ball.x - rect.x
    const right = rect.x + rect.w - ball.x
    const top = ball.y - rect.y
    const bottom = rect.y + rect.h - ball.y
    const minPen = Math.min(left, right, top, bottom)
    if (minPen === left) {
      nx = -1
      overlap = left + ball.radius
    } else if (minPen === right) {
      nx = 1
      overlap = right + ball.radius
    } else if (minPen === top) {
      ny = -1
      overlap = top + ball.radius
    } else {
      ny = 1
      overlap = bottom + ball.radius
    }
  }

  ball.x += nx * overlap
  ball.y += ny * overlap
  const hitSpeed = reflectBallVelocity(ball, nx, ny, restitution)
  if (hitSpeed > 25) {
    events.push({ kind: 'wall-hit', x: closestX, y: closestY, intensity: Math.min(1, hitSpeed / MAX_LAUNCH_SPEED) })
  }
}

function resolveBumperCollision(
  ball: BallState,
  bumper: BumperObstacle,
  events: GolfEvent[],
): void {
  const dx = ball.x - bumper.x
  const dy = ball.y - bumper.y
  const minDist = ball.radius + bumper.radius
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist) return

  const dist = Math.sqrt(distSq)
  const nx = dist > 1e-6 ? dx / dist : 1
  const ny = dist > 1e-6 ? dy / dist : 0
  const overlap = minDist - dist
  ball.x += nx * overlap
  ball.y += ny * overlap

  const rest = bumper.bounce ?? BUMPER_RESTITUTION
  const hitSpeed = reflectBallVelocity(ball, nx, ny, rest)
  // Minimum lively pop off bumper so slow rolls still feel tactile.
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed < 140 && hitSpeed > 15) {
    const scale = 140 / Math.max(speed, 1e-4)
    ball.vx *= scale
    ball.vy *= scale
  }
  if (hitSpeed > 12) {
    events.push({
      kind: 'bumper-hit',
      x: bumper.x + nx * bumper.radius,
      y: bumper.y + ny * bumper.radius,
      intensity: Math.min(1, Math.max(0.25, hitSpeed / MAX_LAUNCH_SPEED)),
    })
  }
}

function resolveBoundsCollision(ball: BallState, b: RectZone, events: GolfEvent[]): void {
  const minX = b.x + ball.radius
  const maxX = b.x + b.w - ball.radius
  const minY = b.y + ball.radius
  const maxY = b.y + b.h - ball.radius

  if (ball.x < minX) {
    ball.x = minX
    const hit = reflectBallVelocity(ball, 1, 0, WALL_RESTITUTION)
    if (hit > 25) events.push({ kind: 'wall-hit', x: b.x, y: ball.y, intensity: Math.min(1, hit / MAX_LAUNCH_SPEED) })
  } else if (ball.x > maxX) {
    ball.x = maxX
    const hit = reflectBallVelocity(ball, -1, 0, WALL_RESTITUTION)
    if (hit > 25) events.push({ kind: 'wall-hit', x: b.x + b.w, y: ball.y, intensity: Math.min(1, hit / MAX_LAUNCH_SPEED) })
  }

  if (ball.y < minY) {
    ball.y = minY
    const hit = reflectBallVelocity(ball, 0, 1, WALL_RESTITUTION)
    if (hit > 25) events.push({ kind: 'wall-hit', x: ball.x, y: b.y, intensity: Math.min(1, hit / MAX_LAUNCH_SPEED) })
  } else if (ball.y > maxY) {
    ball.y = maxY
    const hit = reflectBallVelocity(ball, 0, -1, WALL_RESTITUTION)
    if (hit > 25) events.push({ kind: 'wall-hit', x: ball.x, y: b.y + b.h, intensity: Math.min(1, hit / MAX_LAUNCH_SPEED) })
  }
}

function recordHoleComplete(
  state: MiniGolfState,
  hole: HoleDef,
  strokes: number,
  ball: BallState,
  events: GolfEvent[],
  forcedMax = false,
): MiniGolfState {
  const { badge, notice } = classifyScore(strokes, hole.par)
  const result: HoleResult = {
    holeIndex: state.holeIndex,
    holeId: hole.id,
    par: hole.par,
    strokes,
    diff: strokes - hole.par,
    badge,
  }
  const holeResults = [...state.holeResults.filter((r) => r.holeIndex !== state.holeIndex), result]
  holeResults.sort((a, b) => a.holeIndex - b.holeIndex)
  const totalStrokes = holeResults.reduce((s, r) => s + r.strokes, 0)
  const totalPar = holeResults.reduce((s, r) => s + r.par, 0)
  const isFinalHole = state.holeIndex === COURSES.length - 1 && holeResults.length === COURSES.length

  return {
    ...state,
    phase: isFinalHole ? 'finished' : 'hole-complete',
    ball,
    holeResults,
    totalStrokes,
    totalPar,
    notice: forcedMax ? 'max_strokes' : isFinalHole ? 'round_complete' : notice,
    events,
  }
}

function stepSingleTick(state: MiniGolfState): MiniGolfState {
  const hole = getHoleDef(state.holeIndex)
  const elapsedSec = state.elapsedSec + FIXED_STEP_SEC
  const tickCount = state.tickCount + 1

  // Keep moving walls & shimmer advancing even while aiming or celebrating.
  if (state.phase !== 'rolling') {
    if (state.phase === 'hole-complete' && state.ball.inCup && state.ball.sinkProgress < 1) {
      return {
        ...state,
        elapsedSec,
        tickCount,
        ball: {
          ...state.ball,
          sinkProgress: Math.min(1, state.ball.sinkProgress + FIXED_STEP_SEC * 4),
        },
        events: [],
      }
    }
    return {
      ...state,
      elapsedSec,
      tickCount,
      events: [],
    }
  }

  const ball: BallState = { ...state.ball }
  const events: GolfEvent[] = []
  let sandCooldown = Math.max(0, state.sandEventCooldown - FIXED_STEP_SEC)
  let notice: NoticeCode = 'rolling'
  const subDt = FIXED_STEP_SEC / PHYSICS_SUBSTEPS
  let capturedInCup = false
  let fellInWater = false

  for (let sub = 0; sub < PHYSICS_SUBSTEPS; sub += 1) {
    const subTime = state.elapsedSec + (sub + 1) * subDt

    // Move ball
    ball.x += ball.vx * subDt
    ball.y += ball.vy * subDt

    // Outer bounds, static blocks, angled segments, moving gates, bumpers.
    resolveBoundsCollision(ball, hole.bounds, events)
    for (const block of hole.blocks) {
      resolveRectCollision(ball, block, events)
    }
    for (const seg of hole.segments) {
      resolveSegmentCollision(ball, seg, events)
    }
    for (const mw of hole.movingWalls) {
      resolveRectCollision(ball, getMovingWallRect(mw, subTime), events, WALL_RESTITUTION)
    }
    for (const bumper of hole.bumpers) {
      resolveBumperCollision(ball, bumper, events)
    }

    // Cup lip pull & capture判定 (with speed threshold).
    const cdx = hole.cup.x - ball.x
    const cdy = hole.cup.y - ball.y
    const cDist = Math.hypot(cdx, cdy)
    const speed = Math.hypot(ball.vx, ball.vy)

    if (cDist <= CUP_RADIUS) {
      if (speed <= MAX_CUP_CAPTURE_SPEED) {
        ball.x = hole.cup.x
        ball.y = hole.cup.y
        ball.vx = 0
        ball.vy = 0
        ball.inCup = true
        ball.sinkProgress = 0.25
        events.push({ kind: 'cup-in', x: hole.cup.x, y: hole.cup.y, intensity: 1 })
        capturedInCup = true
        break
      } else {
        // High-speed flyover: ball skips over the cup with a brief lip deflection feel.
        events.push({ kind: 'lip-out', x: hole.cup.x, y: hole.cup.y, intensity: Math.min(1, speed / MAX_LAUNCH_SPEED) })
      }
    } else if (cDist <= CUP_PULL_RADIUS && speed > 0 && speed <= MAX_CUP_CAPTURE_SPEED * 0.92) {
      const pullFactor = 1 - (cDist - CUP_RADIUS) / (CUP_PULL_RADIUS - CUP_RADIUS)
      const inv = 1 / Math.max(cDist, 1e-4)
      ball.vx += cdx * inv * CUP_PULL_ACCEL * pullFactor * subDt
      ball.vy += cdy * inv * CUP_PULL_ACCEL * pullFactor * subDt
    }

    // Water hazard check -> immediate penalty & reset to lastSafe.
    if (isPointInWater(hole, ball.x, ball.y)) {
      events.push({ kind: 'water-splash', x: ball.x, y: ball.y, intensity: 1 })
      ball.x = ball.lastSafeX
      ball.y = ball.lastSafeY
      ball.vx = 0
      ball.vy = 0
      ball.inSand = isPointInSand(hole, ball.x, ball.y)
      fellInWater = true
      break
    }

    // Surface friction (fairway vs sand bunker).
    const nowInSand = isPointInSand(hole, ball.x, ball.y)
    if (nowInSand && !ball.inSand && sandCooldown <= 0) {
      events.push({ kind: 'sand-enter', x: ball.x, y: ball.y, intensity: Math.min(1, speed / MAX_LAUNCH_SPEED) })
      sandCooldown = 0.35
    }
    ball.inSand = nowInSand
    if (nowInSand) notice = 'sand'

    if (speed > 0) {
      const decel = nowInSand ? SAND_DECEL : GRASS_DECEL
      const drag = nowInSand ? SAND_DRAG : GRASS_DRAG
      const newSpeed = Math.max(0, speed * Math.max(0, 1 - drag * subDt) - decel * subDt)
      if (newSpeed <= 0) {
        ball.vx = 0
        ball.vy = 0
      } else {
        const scale = newSpeed / speed
        ball.vx *= scale
        ball.vy *= scale
      }
    }
  }

  if (capturedInCup) {
    return recordHoleComplete(
      { ...state, elapsedSec, tickCount, sandEventCooldown: sandCooldown },
      hole,
      state.holeStrokes,
      ball,
      events,
    )
  }

  if (fellInWater) {
    const newStrokes = state.holeStrokes + 1
    const newPenalties = state.waterPenalties + 1
    if (newStrokes >= MAX_STROKES_PER_HOLE) {
      events.push({ kind: 'max-strokes', x: ball.x, y: ball.y, intensity: 1 })
      return recordHoleComplete(
        {
          ...state,
          elapsedSec,
          tickCount,
          holeStrokes: newStrokes,
          waterPenalties: newPenalties,
          sandEventCooldown: sandCooldown,
        },
        hole,
        newStrokes,
        ball,
        events,
        true,
      )
    }
    return {
      ...state,
      phase: 'aiming',
      ball,
      holeStrokes: newStrokes,
      waterPenalties: newPenalties,
      elapsedSec,
      tickCount,
      notice: 'water_penalty',
      events,
      sandEventCooldown: sandCooldown,
    }
  }

  const finalSpeed = Math.hypot(ball.vx, ball.vy)
  if (finalSpeed <= STOP_SPEED) {
    ball.vx = 0
    ball.vy = 0
    ball.lastSafeX = ball.x
    ball.lastSafeY = ball.y
    if (state.holeStrokes >= MAX_STROKES_PER_HOLE) {
      events.push({ kind: 'max-strokes', x: ball.x, y: ball.y, intensity: 1 })
      return recordHoleComplete(
        { ...state, elapsedSec, tickCount, sandEventCooldown: sandCooldown },
        hole,
        state.holeStrokes,
        ball,
        events,
        true,
      )
    }
    return {
      ...state,
      phase: 'aiming',
      ball,
      elapsedSec,
      tickCount,
      notice: ball.inSand ? 'sand' : 'ready',
      events,
      sandEventCooldown: sandCooldown,
    }
  }

  return {
    ...state,
    ball,
    elapsedSec,
    tickCount,
    notice,
    events,
    sandEventCooldown: sandCooldown,
  }
}

/**
 * Advance simulation by an integer number of fixed 60 Hz ticks.
 * Non-integer, negative, NaN or non-finite step counts are safely ignored
 * and return the original state reference unchanged.
 */
export function stepGame(state: MiniGolfState, steps = 1): MiniGolfState {
  if (!Number.isInteger(steps) || steps < 0) return state
  if (steps === 0) return state
  const safeSteps = Math.min(steps, MAX_ROLL_TICKS * 2)
  let current = state
  let aggregatedEvents: GolfEvent[] = []
  for (let i = 0; i < safeSteps; i += 1) {
    current = stepSingleTick(current)
    if (current.events.length > 0) {
      aggregatedEvents = aggregatedEvents.length > 0
        ? aggregatedEvents.concat(current.events)
        : current.events
    }
  }
  return aggregatedEvents === current.events ? current : { ...current, events: aggregatedEvents }
}

/**
 * Compute a lightweight preview dotted trajectory (with up to 1 bounce reflection)
 * for aiming clarity. Pure function — never mutates state.
 */
export function computeAimPreview(
  state: MiniGolfState,
  angleRad: number,
  power: number,
  maxPoints = 18,
): AimPreview | null {
  if (state.phase !== 'aiming') return null
  if (!Number.isFinite(angleRad) || !Number.isFinite(power) || power < MIN_SHOT_POWER) return null

  const hole = getHoleDef(state.holeIndex)
  const clampedPower = Math.max(MIN_SHOT_POWER, Math.min(MAX_SHOT_POWER, power))
  const simBall: BallState = {
    x: state.ball.x,
    y: state.ball.y,
    vx: Math.cos(angleRad) * clampedPower * MAX_LAUNCH_SPEED,
    vy: Math.sin(angleRad) * clampedPower * MAX_LAUNCH_SPEED,
    radius: BALL_RADIUS,
    lastSafeX: state.ball.x,
    lastSafeY: state.ball.y,
    inSand: state.ball.inSand,
    inCup: false,
    sinkProgress: 0,
  }

  const points: AimPreviewPoint[] = []
  let firstHit: Vec2 | null = null
  let bounced = false
  const dummyEvents: GolfEvent[] = []
  const sampleTicks = Math.max(10, Math.min(54, Math.round(14 + clampedPower * 36)))
  const sampleStride = Math.max(1, Math.floor(sampleTicks / maxPoints))

  for (let t = 0; t < sampleTicks && points.length < maxPoints; t += 1) {
    const dt = FIXED_STEP_SEC / 2
    for (let s = 0; s < 2; s += 1) {
      simBall.x += simBall.vx * dt
      simBall.y += simBall.vy * dt
      const prevEvents = dummyEvents.length
      resolveBoundsCollision(simBall, hole.bounds, dummyEvents)
      for (const block of hole.blocks) {
        resolveRectCollision(simBall, block, dummyEvents)
      }
      for (const seg of hole.segments) {
        resolveSegmentCollision(simBall, seg, dummyEvents)
      }
      for (const bumper of hole.bumpers) {
        resolveBumperCollision(simBall, bumper, dummyEvents)
      }
      if (dummyEvents.length > prevEvents && !bounced) {
        bounced = true
        firstHit = { x: dummyEvents[prevEvents].x, y: dummyEvents[prevEvents].y }
      }
      const speed = Math.hypot(simBall.vx, simBall.vy)
      if (speed > 0) {
        const inSand = isPointInSand(hole, simBall.x, simBall.y)
        const decel = inSand ? SAND_DECEL : GRASS_DECEL
        const drag = inSand ? SAND_DRAG : GRASS_DRAG
        const nextSpeed = Math.max(0, speed * Math.max(0, 1 - drag * dt) - decel * dt)
        const scale = speed > 0 ? nextSpeed / speed : 0
        simBall.vx *= scale
        simBall.vy *= scale
      }
    }

    if ((t + 1) % sampleStride === 0) {
      const progress = points.length / Math.max(1, maxPoints)
      points.push({
        x: simBall.x,
        y: simBall.y,
        alpha: Math.max(0.18, 1 - progress * 0.78),
        bounced,
      })
    }
    if (Math.hypot(simBall.vx, simBall.vy) < STOP_SPEED * 2) break
  }

  return {
    angle: angleRad,
    power: clampedPower,
    points,
    firstHit,
    bounced,
  }
}

export function formatScoreVsPar(diff: number): string {
  if (diff === 0) return 'E'
  return diff > 0 ? `+${diff}` : `${diff}`
}
