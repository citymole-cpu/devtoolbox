export type AirHockeyDifficulty = 'easy' | 'normal' | 'pro'
export type AirHockeyPhase = 'ready' | 'playing' | 'paused' | 'goal' | 'finished'
export type AirHockeySide = 'player' | 'ai'
export type AirHockeyEventKind =
  | 'mallet-player'
  | 'mallet-ai'
  | 'wall'
  | 'post'
  | 'goal-player'
  | 'goal-ai'
  | 'win-player'
  | 'win-ai'

export interface Vec2 {
  x: number
  y: number
}

export interface MovingBody {
  x: number
  y: number
  vx: number
  vy: number
}

export interface AirHockeyEvent {
  kind: AirHockeyEventKind
  x: number
  y: number
  intensity: number
  speed?: number
}

export interface TrailPoint {
  x: number
  y: number
}

export interface AirHockeyConfig {
  difficulty?: AirHockeyDifficulty
  winScore?: number
}

export interface AirHockeyState {
  phase: AirHockeyPhase
  difficulty: AirHockeyDifficulty
  winScore: number
  score: {
    player: number
    ai: number
  }
  puck: MovingBody
  player: MovingBody
  ai: MovingBody
  playerTarget: Vec2
  trail: TrailPoint[]
  events: AirHockeyEvent[]
  lastScorer: AirHockeySide | null
  winner: AirHockeySide | null
  serveTo: AirHockeySide
  rallyHits: number
  longestRally: number
  maxPuckSpeed: number
  elapsedMs: number
  goalTimerMs: number
  stuckTimerMs: number
  aiThinkPhase: number
  goalFlashSide: AirHockeySide | null
  goalFlashMs: number
}

export const TABLE_WIDTH = 420
export const TABLE_HEIGHT = 720
export const CENTER_X = TABLE_WIDTH / 2
export const CENTER_Y = TABLE_HEIGHT / 2

export const WALL_THICKNESS = 14
export const INNER_LEFT = WALL_THICKNESS
export const INNER_RIGHT = TABLE_WIDTH - WALL_THICKNESS
export const INNER_TOP = WALL_THICKNESS
export const INNER_BOTTOM = TABLE_HEIGHT - WALL_THICKNESS

export const CORNER_RADIUS = 40
export const GOAL_WIDTH = 152
export const GOAL_LEFT = CENTER_X - GOAL_WIDTH / 2
export const GOAL_RIGHT = CENTER_X + GOAL_WIDTH / 2
export const GOAL_DEPTH = 26
export const GOAL_POST_RADIUS = 7

export const PUCK_RADIUS = 16
export const MALLET_RADIUS = 28

export const FIXED_STEP_MS = 16
export const PHYSICS_SUBSTEPS = 4
export const GOAL_CELEBRATION_MS = 1150
export const GOAL_FLASH_MS = 950

export const MAX_PUCK_SPEED = 1380
export const MAX_MALLET_SPEED = 1180
export const PUCK_DRAG_PER_SEC = 0.14
export const WALL_RESTITUTION = 0.90
export const POST_RESTITUTION = 0.88
export const MALLET_RESTITUTION = 0.82
export const TRAIL_MAX_LENGTH = 16

export const WIN_SCORE_OPTIONS = [5, 7, 11] as const
export const DEFAULT_WIN_SCORE = 7
export const DEFAULT_DIFFICULTY: AirHockeyDifficulty = 'normal'

export interface GoalBounds {
  left: number
  right: number
  topY: number
  bottomY: number
  depth: number
  width: number
  postRadius: number
}

export interface GoalPost {
  x: number
  y: number
  radius: number
  side: AirHockeySide
}

interface AiProfile {
  maxSpeed: number
  reactionX: number
  jitterPx: number
  attackMaxY: number
  retreatY: number
  aggression: number
  aimSpread: number
  cornerBreakSpeed: number
}

const AI_PROFILES: Record<AirHockeyDifficulty, AiProfile> = {
  easy: {
    maxSpeed: 330,
    reactionX: 0.72,
    jitterPx: 18,
    attackMaxY: CENTER_Y - 125,
    retreatY: INNER_TOP + 62,
    aggression: 0.45,
    aimSpread: 44,
    cornerBreakSpeed: 220,
  },
  normal: {
    maxSpeed: 540,
    reactionX: 0.90,
    jitterPx: 8,
    attackMaxY: CENTER_Y - 62,
    retreatY: INNER_TOP + 68,
    aggression: 0.72,
    aimSpread: 26,
    cornerBreakSpeed: 320,
  },
  pro: {
    maxSpeed: 760,
    reactionX: 0.98,
    jitterPx: 2.5,
    attackMaxY: CENTER_Y - MALLET_RADIUS - 4,
    retreatY: INNER_TOP + 74,
    aggression: 0.92,
    aimSpread: 14,
    cornerBreakSpeed: 420,
  },
}

const VALID_DIFFICULTIES = new Set<AirHockeyDifficulty>(['easy', 'normal', 'pro'])

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function isBodyFinite(body: MovingBody | null | undefined): boolean {
  return (
    !!body &&
    isFiniteNumber(body.x) &&
    isFiniteNumber(body.y) &&
    isFiniteNumber(body.vx) &&
    isFiniteNumber(body.vy)
  )
}

function isStateFinite(state: AirHockeyState | null | undefined): boolean {
  if (!state) return false
  return (
    isBodyFinite(state.puck) &&
    isBodyFinite(state.player) &&
    isBodyFinite(state.ai) &&
    !!state.playerTarget &&
    isFiniteNumber(state.playerTarget.x) &&
    isFiniteNumber(state.playerTarget.y) &&
    !!state.score &&
    Number.isInteger(state.score.player) &&
    Number.isInteger(state.score.ai) &&
    state.score.player >= 0 &&
    state.score.ai >= 0 &&
    Number.isInteger(state.winScore) &&
    state.winScore >= 1 &&
    isFiniteNumber(state.elapsedMs) &&
    isFiniteNumber(state.goalTimerMs) &&
    isFiniteNumber(state.stuckTimerMs) &&
    isFiniteNumber(state.maxPuckSpeed) &&
    isFiniteNumber(state.aiThinkPhase) &&
    isFiniteNumber(state.goalFlashMs) &&
    VALID_DIFFICULTIES.has(state.difficulty)
  )
}

function safeRng(rng?: () => number): number {
  if (typeof rng !== 'function') return Math.random()
  const raw = rng()
  if (!isFiniteNumber(raw)) return 0.5
  return clamp(raw, 0, 1)
}

export function getGoalBounds(): GoalBounds {
  return {
    left: GOAL_LEFT,
    right: GOAL_RIGHT,
    topY: INNER_TOP,
    bottomY: INNER_BOTTOM,
    depth: GOAL_DEPTH,
    width: GOAL_WIDTH,
    postRadius: GOAL_POST_RADIUS,
  }
}

export function getGoalPosts(): GoalPost[] {
  return [
    { x: GOAL_LEFT, y: INNER_TOP, radius: GOAL_POST_RADIUS, side: 'ai' },
    { x: GOAL_RIGHT, y: INNER_TOP, radius: GOAL_POST_RADIUS, side: 'ai' },
    { x: GOAL_LEFT, y: INNER_BOTTOM, radius: GOAL_POST_RADIUS, side: 'player' },
    { x: GOAL_RIGHT, y: INNER_BOTTOM, radius: GOAL_POST_RADIUS, side: 'player' },
  ]
}

export function clampPlayerPosition(x: number, y: number): Vec2 {
  const minX = INNER_LEFT + MALLET_RADIUS
  const maxX = INNER_RIGHT - MALLET_RADIUS
  const minY = CENTER_Y + MALLET_RADIUS + 2
  const maxY = INNER_BOTTOM - MALLET_RADIUS
  let cx = clamp(x, minX, maxX)
  let cy = clamp(y, minY, maxY)

  // Respect rounded bottom corners
  const cornerMinX = INNER_LEFT + CORNER_RADIUS
  const cornerMaxX = INNER_RIGHT - CORNER_RADIUS
  const cornerMaxY = INNER_BOTTOM - CORNER_RADIUS
  const maxCornerDist = CORNER_RADIUS - MALLET_RADIUS

  if (cy > cornerMaxY && (cx < cornerMinX || cx > cornerMaxX)) {
    const anchorX = cx < cornerMinX ? cornerMinX : cornerMaxX
    const dx = cx - anchorX
    const dy = cy - cornerMaxY
    const dist = Math.hypot(dx, dy)
    if (dist > maxCornerDist && dist > 1e-6) {
      cx = anchorX + (dx / dist) * maxCornerDist
      cy = cornerMaxY + (dy / dist) * maxCornerDist
    }
  }

  return { x: cx, y: cy }
}

export function clampAiPosition(x: number, y: number): Vec2 {
  const minX = INNER_LEFT + MALLET_RADIUS
  const maxX = INNER_RIGHT - MALLET_RADIUS
  const minY = INNER_TOP + MALLET_RADIUS
  const maxY = CENTER_Y - MALLET_RADIUS - 2
  let cx = clamp(x, minX, maxX)
  let cy = clamp(y, minY, maxY)

  // Respect rounded top corners
  const cornerMinX = INNER_LEFT + CORNER_RADIUS
  const cornerMaxX = INNER_RIGHT - CORNER_RADIUS
  const cornerMinY = INNER_TOP + CORNER_RADIUS
  const maxCornerDist = CORNER_RADIUS - MALLET_RADIUS

  if (cy < cornerMinY && (cx < cornerMinX || cx > cornerMaxX)) {
    const anchorX = cx < cornerMinX ? cornerMinX : cornerMaxX
    const dx = cx - anchorX
    const dy = cy - cornerMinY
    const dist = Math.hypot(dx, dy)
    if (dist > maxCornerDist && dist > 1e-6) {
      cx = anchorX + (dx / dist) * maxCornerDist
      cy = cornerMinY + (dy / dist) * maxCornerDist
    }
  }

  return { x: cx, y: cy }
}

function getKickoffPositions(serveTo: AirHockeySide | 'center'): {
  puck: MovingBody
  player: MovingBody
  ai: MovingBody
} {
  const puckY =
    serveTo === 'player'
      ? CENTER_Y + 72
      : serveTo === 'ai'
        ? CENTER_Y - 72
        : CENTER_Y

  return {
    puck: { x: CENTER_X, y: puckY, vx: 0, vy: 0 },
    player: { x: CENTER_X, y: INNER_BOTTOM - 86, vx: 0, vy: 0 },
    ai: { x: CENTER_X, y: INNER_TOP + 86, vx: 0, vy: 0 },
  }
}

export function createGame(config: AirHockeyConfig = {}): AirHockeyState {
  const difficulty: AirHockeyDifficulty =
    config.difficulty && VALID_DIFFICULTIES.has(config.difficulty)
      ? config.difficulty
      : DEFAULT_DIFFICULTY

  const winScore =
    typeof config.winScore === 'number' &&
    Number.isInteger(config.winScore) &&
    config.winScore >= 1 &&
    config.winScore <= 99
      ? config.winScore
      : DEFAULT_WIN_SCORE

  const pos = getKickoffPositions('center')
  return {
    phase: 'ready',
    difficulty,
    winScore,
    score: { player: 0, ai: 0 },
    puck: pos.puck,
    player: pos.player,
    ai: pos.ai,
    playerTarget: { x: pos.player.x, y: pos.player.y },
    trail: [],
    events: [],
    lastScorer: null,
    winner: null,
    serveTo: 'player',
    rallyHits: 0,
    longestRally: 0,
    maxPuckSpeed: 0,
    elapsedMs: 0,
    goalTimerMs: 0,
    stuckTimerMs: 0,
    aiThinkPhase: 0,
    goalFlashSide: null,
    goalFlashMs: 0,
  }
}

export function startGame(state: AirHockeyState): AirHockeyState {
  if (!isStateFinite(state) || state.phase !== 'ready') return state
  return {
    ...state,
    phase: 'playing',
    events: [],
  }
}

export function restartGame(
  state: AirHockeyState,
  overrides: AirHockeyConfig = {}
): AirHockeyState {
  const difficulty =
    overrides.difficulty && VALID_DIFFICULTIES.has(overrides.difficulty)
      ? overrides.difficulty
      : state && VALID_DIFFICULTIES.has(state.difficulty)
        ? state.difficulty
        : DEFAULT_DIFFICULTY

  const winScore =
    typeof overrides.winScore === 'number' &&
    Number.isInteger(overrides.winScore) &&
    overrides.winScore >= 1 &&
    overrides.winScore <= 99
      ? overrides.winScore
      : state && Number.isInteger(state.winScore) && state.winScore >= 1
        ? state.winScore
        : DEFAULT_WIN_SCORE

  return {
    ...createGame({ difficulty, winScore }),
    phase: 'playing',
  }
}

export function togglePause(state: AirHockeyState): AirHockeyState {
  if (!isStateFinite(state)) return state
  if (state.phase === 'playing') {
    return { ...state, phase: 'paused', events: [] }
  }
  if (state.phase === 'paused') {
    return { ...state, phase: 'playing', events: [] }
  }
  return state
}

export function setDifficulty(
  state: AirHockeyState,
  difficulty: AirHockeyDifficulty
): AirHockeyState {
  if (!isStateFinite(state) || state.phase === 'finished') return state
  if (!VALID_DIFFICULTIES.has(difficulty)) return state
  if (state.difficulty === difficulty) return state
  return { ...state, difficulty }
}

export function setWinScore(
  state: AirHockeyState,
  winScore: number
): AirHockeyState {
  if (!isStateFinite(state) || state.phase === 'finished') return state
  if (!Number.isInteger(winScore) || winScore < 1 || winScore > 99) return state
  if (state.winScore === winScore) return state
  return { ...state, winScore }
}

export function setPlayerTarget(
  state: AirHockeyState,
  x: number,
  y: number
): AirHockeyState {
  if (!isStateFinite(state) || state.phase === 'finished') return state
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) return state

  const clamped = clampPlayerPosition(x, y)
  if (clamped.x === state.playerTarget.x && clamped.y === state.playerTarget.y) {
    return state
  }

  return {
    ...state,
    playerTarget: clamped,
  }
}

export function nudgePlayerMallet(
  state: AirHockeyState,
  dx: number,
  dy: number
): AirHockeyState {
  if (!isStateFinite(state) || state.phase === 'finished') return state
  if (!isFiniteNumber(dx) || !isFiniteNumber(dy)) return state
  return setPlayerTarget(state, state.playerTarget.x + dx, state.playerTarget.y + dy)
}

function predictPuckXAtY(puck: MovingBody, targetY: number): number {
  if (Math.abs(puck.vy) < 12) return puck.x
  const dt = (targetY - puck.y) / puck.vy
  if (dt <= 0 || dt > 1.8) return puck.x

  const minX = INNER_LEFT + PUCK_RADIUS
  const maxX = INNER_RIGHT - PUCK_RADIUS
  const span = maxX - minX
  if (span <= 0) return CENTER_X

  const raw = puck.x + puck.vx * dt - minX
  const period = span * 2
  const mod = ((raw % period) + period) % period
  return mod <= span ? minX + mod : minX + (period - mod)
}

function computeAiTarget(
  state: AirHockeyState,
  rng?: () => number
): Vec2 {
  const profile = AI_PROFILES[state.difficulty]
  const puck = state.puck
  const ai = state.ai
  const r1 = safeRng(rng)
  const r2 = safeRng(rng)
  const jitterX = (r1 * 2 - 1) * profile.jitterPx
  const swayX = Math.sin(state.aiThinkPhase * 2.1) * (profile.jitterPx * 0.35)

  let targetX = CENTER_X
  let targetY = profile.retreatY

  const puckSpeed = Math.hypot(puck.vx, puck.vy)
  const inAiHalf = puck.y < CENTER_Y + 8
  const puckNearEdge =
    puck.x < INNER_LEFT + PUCK_RADIUS + 26 || puck.x > INNER_RIGHT - PUCK_RADIUS - 26

  if (inAiHalf) {
    // Avoid accidentally bumping puck upward into own goal if puck is behind AI mallet
    if (puck.y < ai.y - 6) {
      const sideOffset = puck.x < CENTER_X ? MALLET_RADIUS + 22 : -(MALLET_RADIUS + 22)
      targetX = puck.x + sideOffset
      targetY = Math.max(INNER_TOP + MALLET_RADIUS + 6, puck.y - MALLET_RADIUS - 14)
    } else if (puckSpeed < 75 && !puckNearEdge) {
      // Ready to strike a slow/stationary puck toward the player goal
      const goalAimX = CENTER_X + (r2 * 2 - 1) * (GOAL_WIDTH * 0.38)
      const dxToGoal = goalAimX - puck.x
      const dyToGoal = INNER_BOTTOM - puck.y
      const len = Math.hypot(dxToGoal, dyToGoal) || 1
      const standOff = (MALLET_RADIUS + PUCK_RADIUS) * (puck.y > ai.y ? -0.35 : 0.85)
      targetX = puck.x - (dxToGoal / len) * standOff
      targetY = Math.min(profile.attackMaxY, puck.y + 8)
    } else if (puck.vy < -25) {
      // Incoming fast shot: intercept along its predicted bounce path
      const interceptY = clamp(
        puck.y - 24,
        profile.retreatY - 8,
        Math.min(profile.attackMaxY, CENTER_Y - 70)
      )
      const predictedX = predictPuckXAtY(puck, interceptY)
      targetX = CENTER_X + (predictedX - CENTER_X) * profile.reactionX
      targetY = interceptY
    } else if (puck.y < profile.attackMaxY + 34) {
      // Attack / push puck forward slightly angled away from centerline
      const aimOffset = (r2 * 2 - 1) * profile.aimSpread
      const dx = puck.x - ai.x
      const dist = Math.hypot(dx, puck.y - ai.y)
      if (dist < 140 && profile.aggression >= 0.45) {
        targetX = puck.x + aimOffset * 0.25
        targetY = Math.min(profile.attackMaxY, puck.y + 16)
      } else {
        targetX = CENTER_X + (puck.x - CENTER_X) * profile.reactionX
        targetY = Math.min(profile.attackMaxY, Math.max(profile.retreatY, puck.y - 36))
      }
    } else {
      // Guard line directly between puck and goal center
      targetX = CENTER_X + (puck.x - CENTER_X) * (0.58 * profile.reactionX)
      targetY = profile.retreatY + (puck.y - CENTER_Y) * 0.14
    }
  } else {
    // Puck is in player's half: play smart defense along the goal arc
    const t = clamp((puck.y - CENTER_Y) / (INNER_BOTTOM - CENTER_Y), 0, 1)
    const guardRatio = 0.62 - t * 0.18
    const basePredictX = puck.vy < -150 ? predictPuckXAtY(puck, profile.retreatY) : puck.x
    targetX = CENTER_X + (basePredictX - CENTER_X) * guardRatio * profile.reactionX
    targetY = profile.retreatY - t * 14

    // If puck sits right at center line, pro/normal AI will step up to contest
    if (puck.y < CENTER_Y + 32 && puckSpeed < 40 && state.difficulty !== 'easy') {
      targetX = puck.x
      targetY = Math.min(profile.attackMaxY, CENTER_Y - MALLET_RADIUS - 12)
    }
  }

  return clampAiPosition(targetX + jitterX + swayX, targetY)
}

function clampSpeed(body: MovingBody, maxSpeed: number): void {
  const speed = Math.hypot(body.vx, body.vy)
  if (speed > maxSpeed && speed > 1e-6) {
    const scale = maxSpeed / speed
    body.vx *= scale
    body.vy *= scale
  }
}

function resolveMalletPuckCollision(
  puck: MovingBody,
  mallet: MovingBody,
  side: AirHockeySide,
  events: AirHockeyEvent[]
): boolean {
  const dx = puck.x - mallet.x
  const dy = puck.y - mallet.y
  const minDist = PUCK_RADIUS + MALLET_RADIUS
  const distSq = dx * dx + dy * dy

  if (distSq >= minDist * minDist) return false

  const dist = Math.sqrt(distSq)
  let nx = 0
  let ny = side === 'player' ? -1 : 1
  if (dist > 1e-6) {
    nx = dx / dist
    ny = dy / dist
  }

  // Separate puck strictly outside mallet
  const overlap = minDist - dist + 0.08
  puck.x += nx * overlap
  puck.y += ny * overlap

  // Relative velocity along contact normal
  const relVx = puck.vx - mallet.vx
  const relVy = puck.vy - mallet.vy
  const relVn = relVx * nx + relVy * ny

  let impactSpeed = Math.abs(relVn)

  if (relVn < 0) {
    const impulse = -(1 + MALLET_RESTITUTION) * relVn
    puck.vx += impulse * nx
    puck.vy += impulse * ny

    // Subtle tangential friction transfers mallet slice angle
    const tx = -ny
    const ty = nx
    const relVt = relVx * tx + relVy * ty
    puck.vx -= relVt * 0.14 * tx
    puck.vy -= relVt * 0.14 * ty

    // Extra crisp drive impulse when player/AI actively swings forward
    const malletForward = mallet.vx * nx + mallet.vy * ny
    if (malletForward > 0) {
      const driveBoost = malletForward * 0.24
      puck.vx += driveBoost * nx
      puck.vy += driveBoost * ny
      impactSpeed = Math.max(impactSpeed, malletForward)
    }

    // Ensure minimum bounce separation velocity on clean contact
    const afterVn = (puck.vx - mallet.vx) * nx + (puck.vy - mallet.vy) * ny
    if (afterVn < 35) {
      puck.vx += (35 - afterVn) * nx
      puck.vy += (35 - afterVn) * ny
    }
  } else if (overlap > 0.5) {
    // Gentle push even if already separating slowly
    puck.vx += nx * 30
    puck.vy += ny * 30
  }

  clampSpeed(puck, MAX_PUCK_SPEED)

  const intensity = clamp(impactSpeed / 850, 0.18, 1)
  events.push({
    kind: side === 'player' ? 'mallet-player' : 'mallet-ai',
    x: mallet.x + nx * MALLET_RADIUS,
    y: mallet.y + ny * MALLET_RADIUS,
    intensity,
    speed: Math.hypot(puck.vx, puck.vy),
  })
  return true
}

function resolvePuckCircleCollision(
  puck: MovingBody,
  cx: number,
  cy: number,
  radius: number,
  restitution: number,
  eventKind: AirHockeyEventKind,
  events: AirHockeyEvent[]
): boolean {
  const dx = puck.x - cx
  const dy = puck.y - cy
  const minDist = PUCK_RADIUS + radius
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist) return false

  const dist = Math.sqrt(distSq)
  let nx = 0
  let ny = 1
  if (dist > 1e-6) {
    nx = dx / dist
    ny = dy / dist
  }

  puck.x = cx + nx * (minDist + 0.05)
  puck.y = cy + ny * (minDist + 0.05)

  const vn = puck.vx * nx + puck.vy * ny
  if (vn < 0) {
    puck.vx -= (1 + restitution) * vn * nx
    puck.vy -= (1 + restitution) * vn * ny
    events.push({
      kind: eventKind,
      x: cx + nx * radius,
      y: cy + ny * radius,
      intensity: clamp(Math.abs(vn) / 800, 0.15, 1),
    })
  }
  return true
}

function resolvePuckWallsAndCorners(
  puck: MovingBody,
  events: AirHockeyEvent[]
): void {
  const posts = getGoalPosts()
  for (const post of posts) {
    resolvePuckCircleCollision(
      puck,
      post.x,
      post.y,
      post.radius,
      POST_RESTITUTION,
      'post',
      events
    )
  }

  const inGoalMouthX =
    puck.x > GOAL_LEFT + PUCK_RADIUS * 0.2 &&
    puck.x < GOAL_RIGHT - PUCK_RADIUS * 0.2

  // Left and right main rink walls (or goal recess side walls when inside goal depth)
  const minX =
    puck.y < INNER_TOP || puck.y > INNER_BOTTOM
      ? GOAL_LEFT + PUCK_RADIUS
      : INNER_LEFT + PUCK_RADIUS
  const maxX =
    puck.y < INNER_TOP || puck.y > INNER_BOTTOM
      ? GOAL_RIGHT - PUCK_RADIUS
      : INNER_RIGHT - PUCK_RADIUS

  if (puck.x < minX) {
    puck.x = minX
    if (puck.vx < 0) {
      const intensity = clamp(Math.abs(puck.vx) / 800, 0.12, 1)
      puck.vx = -puck.vx * WALL_RESTITUTION
      events.push({ kind: 'wall', x: minX - PUCK_RADIUS, y: puck.y, intensity })
    }
  } else if (puck.x > maxX) {
    puck.x = maxX
    if (puck.vx > 0) {
      const intensity = clamp(Math.abs(puck.vx) / 800, 0.12, 1)
      puck.vx = -puck.vx * WALL_RESTITUTION
      events.push({ kind: 'wall', x: maxX + PUCK_RADIUS, y: puck.y, intensity })
    }
  }

  // Top & bottom walls outside the goal mouth
  if (!inGoalMouthX) {
    if (puck.y < INNER_TOP + PUCK_RADIUS) {
      puck.y = INNER_TOP + PUCK_RADIUS
      if (puck.vy < 0) {
        const intensity = clamp(Math.abs(puck.vy) / 800, 0.12, 1)
        puck.vy = -puck.vy * WALL_RESTITUTION
        events.push({ kind: 'wall', x: puck.x, y: INNER_TOP, intensity })
      }
    } else if (puck.y > INNER_BOTTOM - PUCK_RADIUS) {
      puck.y = INNER_BOTTOM - PUCK_RADIUS
      if (puck.vy > 0) {
        const intensity = clamp(Math.abs(puck.vy) / 800, 0.12, 1)
        puck.vy = -puck.vy * WALL_RESTITUTION
        events.push({ kind: 'wall', x: puck.x, y: INNER_BOTTOM, intensity })
      }
    }
  }

  // Rounded inner corner arcs (only when inside main rink)
  const cornerLeft = INNER_LEFT + CORNER_RADIUS
  const cornerRight = INNER_RIGHT - CORNER_RADIUS
  const cornerTop = INNER_TOP + CORNER_RADIUS
  const cornerBottom = INNER_BOTTOM - CORNER_RADIUS
  const maxCornerDist = CORNER_RADIUS - PUCK_RADIUS

  const checkCorner = (anchorX: number, anchorY: number) => {
    const dx = puck.x - anchorX
    const dy = puck.y - anchorY
    const dist = Math.hypot(dx, dy)
    if (dist > maxCornerDist && dist > 1e-6) {
      const nx = dx / dist
      const ny = dy / dist
      puck.x = anchorX + nx * maxCornerDist
      puck.y = anchorY + ny * maxCornerDist
      const vn = puck.vx * nx + puck.vy * ny
      if (vn > 0) {
        puck.vx -= (1 + WALL_RESTITUTION) * vn * nx
        puck.vy -= (1 + WALL_RESTITUTION) * vn * ny
        events.push({
          kind: 'wall',
          x: anchorX + nx * CORNER_RADIUS,
          y: anchorY + ny * CORNER_RADIUS,
          intensity: clamp(vn / 800, 0.14, 1),
        })
      }
    }
  }

  if (puck.y >= INNER_TOP && puck.y <= INNER_BOTTOM) {
    if (puck.x < cornerLeft && puck.y < cornerTop) checkCorner(cornerLeft, cornerTop)
    else if (puck.x > cornerRight && puck.y < cornerTop) checkCorner(cornerRight, cornerTop)
    else if (puck.x < cornerLeft && puck.y > cornerBottom) checkCorner(cornerLeft, cornerBottom)
    else if (puck.x > cornerRight && puck.y > cornerBottom) checkCorner(cornerRight, cornerBottom)
  }
}

function advanceSingleTick(
  state: AirHockeyState,
  rng?: () => number
): AirHockeyState {
  const events: AirHockeyEvent[] = []
  let goalFlashSide = state.goalFlashSide
  let goalFlashMs = Math.max(0, state.goalFlashMs - FIXED_STEP_MS)
  if (goalFlashMs === 0) goalFlashSide = null

  // Handle brief goal celebration phase before kickoff reset
  if (state.phase === 'goal') {
    const nextGoalTimer = Math.max(0, state.goalTimerMs - FIXED_STEP_MS)
    if (nextGoalTimer > 0) {
      return {
        ...state,
        goalTimerMs: nextGoalTimer,
        goalFlashSide,
        goalFlashMs,
        events,
      }
    }
    const kickoff = getKickoffPositions(state.serveTo)
    return {
      ...state,
      phase: 'playing',
      puck: kickoff.puck,
      player: kickoff.player,
      ai: kickoff.ai,
      playerTarget: { x: kickoff.player.x, y: kickoff.player.y },
      trail: [],
      events,
      rallyHits: 0,
      goalTimerMs: 0,
      stuckTimerMs: 0,
      goalFlashSide,
      goalFlashMs,
    }
  }

  // Playing phase
  const aiProfile = AI_PROFILES[state.difficulty]
  const puck: MovingBody = { ...state.puck }
  const player: MovingBody = { ...state.player }
  const ai: MovingBody = { ...state.ai }
  const playerTarget = clampPlayerPosition(state.playerTarget.x, state.playerTarget.y)
  const aiTarget = computeAiTarget(state, rng)

  const totalDtSec = FIXED_STEP_MS / 1000
  const subDt = totalDtSec / PHYSICS_SUBSTEPS
  const dragFactor = Math.exp(-PUCK_DRAG_PER_SEC * subDt)

  let rallyHits = state.rallyHits
  let longestRally = state.longestRally
  let maxPuckSpeed = state.maxPuckSpeed
  let scoredBy: AirHockeySide | null = null

  // Prevent repeated hit increments inside the same single tick
  let playerHitThisTick = false
  let aiHitThisTick = false

  for (let s = 0; s < PHYSICS_SUBSTEPS; s++) {
    // 1. Move player mallet smoothly toward playerTarget (capped speed)
    const pDx = playerTarget.x - player.x
    const pDy = playerTarget.y - player.y
    const pDist = Math.hypot(pDx, pDy)
    const pMaxStep = MAX_MALLET_SPEED * subDt
    if (pDist > 1e-4) {
      const move = Math.min(pDist, pMaxStep)
      const nextP = clampPlayerPosition(
        player.x + (pDx / pDist) * move,
        player.y + (pDy / pDist) * move
      )
      player.vx = (nextP.x - player.x) / subDt
      player.vy = (nextP.y - player.y) / subDt
      player.x = nextP.x
      player.y = nextP.y
    } else {
      player.vx = 0
      player.vy = 0
    }

    // 2. Move AI mallet toward aiTarget (capped by difficulty maxSpeed)
    const aDx = aiTarget.x - ai.x
    const aDy = aiTarget.y - ai.y
    const aDist = Math.hypot(aDx, aDy)
    const aMaxStep = aiProfile.maxSpeed * subDt
    if (aDist > 1e-4) {
      const move = Math.min(aDist, aMaxStep)
      const nextA = clampAiPosition(
        ai.x + (aDx / aDist) * move,
        ai.y + (aDy / aDist) * move
      )
      ai.vx = (nextA.x - ai.x) / subDt
      ai.vy = (nextA.y - ai.y) / subDt
      ai.x = nextA.x
      ai.y = nextA.y
    } else {
      ai.vx = 0
      ai.vy = 0
    }

    // 3. Integrate puck motion with very low ice-cushion drag
    puck.vx *= dragFactor
    puck.vy *= dragFactor
    const rawSpeed = Math.hypot(puck.vx, puck.vy)
    if (rawSpeed < 4) {
      puck.vx = 0
      puck.vy = 0
    } else if (rawSpeed > MAX_PUCK_SPEED) {
      clampSpeed(puck, MAX_PUCK_SPEED)
    }

    puck.x += puck.vx * subDt
    puck.y += puck.vy * subDt

    // 4. Collisions: mallet-puck, then walls/corners/posts, then quick re-separate if wedged
    const hitPlayer = resolveMalletPuckCollision(puck, player, 'player', events)
    if (hitPlayer && !playerHitThisTick) {
      playerHitThisTick = true
      rallyHits += 1
      if (rallyHits > longestRally) longestRally = rallyHits
    }

    const hitAi = resolveMalletPuckCollision(puck, ai, 'ai', events)
    if (hitAi && !aiHitThisTick) {
      aiHitThisTick = true
      rallyHits += 1
      if (rallyHits > longestRally) longestRally = rallyHits
    }

    resolvePuckWallsAndCorners(puck, events)

    // Anti-wedge guard: if puck got shoved back onto a mallet by a wall, gently push inward
    if (hitPlayer || hitAi) {
      const checkWedge = (m: MovingBody) => {
        const dx = puck.x - m.x
        const dy = puck.y - m.y
        const dist = Math.hypot(dx, dy)
        const minDist = PUCK_RADIUS + MALLET_RADIUS
        if (dist < minDist - 0.5) {
          const pushX = CENTER_X - puck.x
          const pushY = CENTER_Y - puck.y
          const pushLen = Math.hypot(pushX, pushY) || 1
          puck.x += (pushX / pushLen) * 2.5
          puck.y += (pushY / pushLen) * 2.5
          puck.vx += (pushX / pushLen) * 45
          puck.vy += (pushY / pushLen) * 45
        }
      }
      if (hitPlayer) checkWedge(player)
      if (hitAi) checkWedge(ai)
    }

    // 5. Goal check (puck fully enters top or bottom goal mouth)
    const inGoalX =
      puck.x > GOAL_LEFT + PUCK_RADIUS * 0.15 &&
      puck.x < GOAL_RIGHT - PUCK_RADIUS * 0.15

    if (inGoalX && puck.y < INNER_TOP - PUCK_RADIUS * 0.45) {
      scoredBy = 'player'
      break
    }
    if (inGoalX && puck.y > INNER_BOTTOM + PUCK_RADIUS * 0.45) {
      scoredBy = 'ai'
      break
    }
  }

  const finalSpeed = Math.hypot(puck.vx, puck.vy)
  if (finalSpeed > maxPuckSpeed) {
    maxPuckSpeed = finalSpeed
  }

  // Record puck trail
  const nextTrail =
    finalSpeed > 40
      ? [...state.trail.slice(-(TRAIL_MAX_LENGTH - 1)), { x: puck.x, y: puck.y }]
      : state.trail.slice(1)

  // Anti-deadlock soft nudge if puck sits frozen against outer side walls
  let stuckTimerMs = state.stuckTimerMs
  const againstSideWall =
    puck.x <= INNER_LEFT + PUCK_RADIUS + 2 || puck.x >= INNER_RIGHT - PUCK_RADIUS - 2
  if (finalSpeed < 18 && againstSideWall) {
    stuckTimerMs += FIXED_STEP_MS
    if (stuckTimerMs > 1800) {
      const inwardX = puck.x < CENTER_X ? 1 : -1
      puck.vx = inwardX * 120
      puck.vy = (puck.y < CENTER_Y ? 1 : -1) * 60
      stuckTimerMs = 0
    }
  } else {
    stuckTimerMs = 0
  }

  const nextElapsed = state.elapsedMs + FIXED_STEP_MS
  const nextAiThinkPhase = state.aiThinkPhase + totalDtSec

  if (scoredBy) {
    const nextScore = {
      player: state.score.player + (scoredBy === 'player' ? 1 : 0),
      ai: state.score.ai + (scoredBy === 'ai' ? 1 : 0),
    }
    const goalY = scoredBy === 'player' ? INNER_TOP : INNER_BOTTOM
    events.push({
      kind: scoredBy === 'player' ? 'goal-player' : 'goal-ai',
      x: clamp(puck.x, GOAL_LEFT + 12, GOAL_RIGHT - 12),
      y: goalY,
      intensity: 1,
    })

    const reachedTarget =
      scoredBy === 'player'
        ? nextScore.player >= state.winScore
        : nextScore.ai >= state.winScore

    if (reachedTarget) {
      events.push({
        kind: scoredBy === 'player' ? 'win-player' : 'win-ai',
        x: CENTER_X,
        y: CENTER_Y,
        intensity: 1,
      })
      return {
        ...state,
        phase: 'finished',
        score: nextScore,
        puck,
        player,
        ai,
        playerTarget,
        trail: nextTrail,
        events,
        lastScorer: scoredBy,
        winner: scoredBy,
        serveTo: scoredBy === 'player' ? 'ai' : 'player',
        rallyHits,
        longestRally,
        maxPuckSpeed,
        elapsedMs: nextElapsed,
        goalTimerMs: 0,
        stuckTimerMs: 0,
        aiThinkPhase: nextAiThinkPhase,
        goalFlashSide: scoredBy,
        goalFlashMs: GOAL_FLASH_MS,
      }
    }

    return {
      ...state,
      phase: 'goal',
      score: nextScore,
      puck,
      player,
      ai,
      playerTarget,
      trail: nextTrail,
      events,
      lastScorer: scoredBy,
      winner: null,
      serveTo: scoredBy === 'player' ? 'ai' : 'player',
      rallyHits,
      longestRally,
      maxPuckSpeed,
      elapsedMs: nextElapsed,
      goalTimerMs: GOAL_CELEBRATION_MS,
      stuckTimerMs: 0,
      aiThinkPhase: nextAiThinkPhase,
      goalFlashSide: scoredBy,
      goalFlashMs: GOAL_FLASH_MS,
    }
  }

  return {
    ...state,
    puck,
    player,
    ai,
    playerTarget,
    trail: nextTrail,
    events,
    rallyHits,
    longestRally,
    maxPuckSpeed,
    elapsedMs: nextElapsed,
    stuckTimerMs,
    aiThinkPhase: nextAiThinkPhase,
    goalFlashSide,
    goalFlashMs,
  }
}

/**
 * Advance the game state by an exact positive integer number of fixed steps (16ms each).
 * Safely returns the original state reference unchanged on invalid inputs, non-finite values,
 * or non-active phases (ready, paused, finished).
 */
export function tickAirHockey(
  state: AirHockeyState,
  steps: number,
  rng?: () => number
): AirHockeyState {
  if (!isStateFinite(state)) return state
  if (typeof steps !== 'number' || !Number.isInteger(steps) || steps <= 0) {
    return state
  }
  if (state.phase !== 'playing' && state.phase !== 'goal') {
    return state
  }

  let current = state
  const allEvents: AirHockeyEvent[] = []
  for (let i = 0; i < steps; i++) {
    if (current.phase !== 'playing' && current.phase !== 'goal') break
    current = advanceSingleTick(current, rng)
    if (current.events.length > 0) {
      allEvents.push(...current.events)
    }
  }

  return allEvents.length === current.events.length
    ? current
    : { ...current, events: allEvents }
}

export function stepGame(
  state: AirHockeyState,
  rng?: () => number
): AirHockeyState {
  return tickAirHockey(state, 1, rng)
}
