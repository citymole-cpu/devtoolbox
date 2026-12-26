/**
 * Pure frontend state machine & dartboard geometry engine for 501 Darts Game.
 * Zero external dependencies, zero network access, zero persistence.
 *
 * Coordinate system (board millimeters, origin at bullseye center):
 *   +X points right (towards sector 6)
 *   +Y points down (towards sector 3) — matches HTML5 Canvas coordinates directly
 *   -Y points up (towards sector 20)
 */

export type DartsMode = 'solo' | 'vs-ai'
export type CheckoutRule = 'straight-out' | 'double-out'
export type DartsDifficulty = 'easy' | 'normal' | 'pro'
export type PlayerId = 'player' | 'ai'
export type GamePhase = 'aiming' | 'visit-end' | 'game-over'

export type DartRing =
  | 'inner-bull'
  | 'outer-bull'
  | 'single-inner'
  | 'triple'
  | 'single-outer'
  | 'double'
  | 'miss'

export type ThrowNotice =
  | 'none'
  | 'single'
  | 'double'
  | 'triple'
  | 'outer-bull'
  | 'inner-bull'
  | 'miss'
  | 'bust'
  | 'bust-need-double'
  | 'checkout'
  | 'ton-80'
  | 'ton-plus'
  | 'ai-win'
  | 'visit-complete'

export type RngFn = () => number

/** Standard WDF/PDC bristle dartboard radii in millimeters. */
export const INNER_BULL_RADIUS = 6.35
export const OUTER_BULL_RADIUS = 15.9
export const TRIPLE_INNER_RADIUS = 99
export const TRIPLE_OUTER_RADIUS = 107
export const DOUBLE_INNER_RADIUS = 162
export const DOUBLE_OUTER_RADIUS = 170
export const BOARD_RADIUS = DOUBLE_OUTER_RADIUS
export const SURROUND_RADIUS = 225
export const AIM_BOUND_RADIUS = 210

export const STARTING_SCORE = 501
export const DARTS_PER_TURN = 3
export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 250

export const MIN_POWER = 0.2
export const MAX_POWER = 1.0
export const OPTIMAL_POWER = 0.82
export const DEFAULT_POWER = 0.82

/** Clockwise sector numbers starting from 12 o'clock (sector 20). */
export const SECTOR_ORDER: readonly number[] = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
  3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
]

export const SECTOR_ANGLE_DEG = 18
export const HALF_SECTOR_ANGLE_DEG = 9

export interface DifficultyConfig {
  /** Base aim sway amplitude in board mm (X, Y). */
  swayAmpX: number
  swayAmpY: number
  /** Base throw scatter standard deviation (1 sigma) in board mm. */
  scatterSigmaMm: number
  /** Extra scatter sigma when power deviates from optimal power. */
  powerPenaltyMm: number
  /** AI throw scatter sigma in board mm. */
  aiSigmaMm: number
}

export const DIFFICULTY_CONFIGS: Readonly<Record<DartsDifficulty, DifficultyConfig>> = {
  easy: {
    swayAmpX: 5.5,
    swayAmpY: 4.5,
    scatterSigmaMm: 6.5,
    powerPenaltyMm: 14,
    aiSigmaMm: 29,
  },
  normal: {
    swayAmpX: 11.5,
    swayAmpY: 9.5,
    scatterSigmaMm: 11.5,
    powerPenaltyMm: 20,
    aiSigmaMm: 19,
  },
  pro: {
    swayAmpX: 19.5,
    swayAmpY: 16,
    scatterSigmaMm: 17.5,
    powerPenaltyMm: 28,
    aiSigmaMm: 11.5,
  },
}

export interface DartHit {
  x: number
  y: number
  radius: number
  angleDeg: number
  sector: number
  ring: DartRing
  multiplier: 0 | 1 | 2 | 3
  points: number
  label: string
}

export interface StuckDart {
  id: number
  player: PlayerId
  hit: DartHit
  targetX: number
  targetY: number
  power: number
  wasBust: boolean
  wasCheckout: boolean
}

export interface VisitRecord {
  round: number
  player: PlayerId
  darts: DartHit[]
  startScore: number
  endScore: number
  scored: number
  bust: boolean
  checkout: boolean
}

export interface PlayerStats {
  remaining: number
  dartsThrown: number
  totalScored: number
  visitsCompleted: number
  highestVisit: number
  tons: number
  ton40s: number
  max180s: number
  busts: number
  bulls: number
  doubles: number
  triples: number
}

export interface GameOptions {
  mode: DartsMode
  checkoutRule: CheckoutRule
  difficulty: DartsDifficulty
  swayEnabled: boolean
}

export interface ThrowInput {
  targetX?: number
  targetY?: number
  power?: number
  /** Optional aim angle offset in radians; defaults to 0. */
  angleOffsetRad?: number
}

export interface DartsGameState {
  options: GameOptions
  phase: GamePhase
  round: number
  activePlayer: PlayerId
  winner: PlayerId | null
  dartsRemaining: number
  visitStartScore: number
  visitDarts: StuckDart[]
  boardDarts: StuckDart[]
  history: VisitRecord[]
  players: Record<PlayerId, PlayerStats>
  /** Raw pointer/keyboard aim point in board mm (before sway). */
  aimX: number
  aimY: number
  /** Active sway offset in board mm. */
  swayX: number
  swayY: number
  /** Internal clock for smooth aim sway in milliseconds. */
  clockMs: number
  /** Sequence id for darts thrown. */
  nextDartId: number
  lastHit: DartHit | null
  lastNotice: ThrowNotice
  lastThrowPlayer: PlayerId | null
  lastScoredInVisit: number
}

function createPlayerStats(): PlayerStats {
  return {
    remaining: STARTING_SCORE,
    dartsThrown: 0,
    totalScored: 0,
    visitsCompleted: 0,
    highestVisit: 0,
    tons: 0,
    ton40s: 0,
    max180s: 0,
    busts: 0,
    bulls: 0,
    doubles: 0,
    triples: 0,
  }
}

export function isValidDifficulty(value: unknown): value is DartsDifficulty {
  return value === 'easy' || value === 'normal' || value === 'pro'
}

export function isValidMode(value: unknown): value is DartsMode {
  return value === 'solo' || value === 'vs-ai'
}

export function isValidCheckoutRule(value: unknown): value is CheckoutRule {
  return value === 'straight-out' || value === 'double-out'
}

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export function clampAimPoint(x: number, y: number, maxRadius = AIM_BOUND_RADIUS): { x: number; y: number } {
  const r = Math.hypot(x, y)
  if (r <= maxRadius) return { x, y }
  const scale = maxRadius / r
  return { x: x * scale, y: y * scale }
}

function normalizeRngSample(rng: RngFn): number {
  const raw = rng()
  if (!Number.isFinite(raw)) return 0.5
  return clamp(raw, 1e-7, 1 - 1e-7)
}

/** Deterministic standard normal sample via Box-Muller transform using injectable RNG. */
export function sampleStandardNormal(rng: RngFn): number {
  const u1 = normalizeRngSample(rng)
  const u2 = normalizeRngSample(rng)
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

/**
 * Compute clockwise angle in degrees in [0, 360) where 0° is 12 o'clock (0, -r)
 * and 90° is 3 o'clock (+r, 0).
 */
export function pointToClockAngleDeg(x: number, y: number): number {
  if (x === 0 && y === 0) return 0
  const deg = (Math.atan2(x, -y) * 180) / Math.PI
  return ((deg % 360) + 360) % 360
}

/**
 * Convert a clockwise angle in degrees (0° = 12 o'clock) to the standard dartboard sector.
 * Each sector spans 18°, centered at i * 18°. Sector 20 covers [351°, 360°) ∪ [0°, 9°).
 */
export function angleDegToSector(angleDeg: number): number {
  const norm = ((angleDeg % 360) + 360) % 360
  const shifted = (norm + HALF_SECTOR_ANGLE_DEG) % 360
  const index = Math.floor(shifted / SECTOR_ANGLE_DEG) % SECTOR_ORDER.length
  return SECTOR_ORDER[index]
}

/**
 * Score a dart landing at board coordinates (x, y) in millimeters.
 * Non-finite coordinates are safely treated as a miss at (0, 0) without throwing.
 */
export function scoreDartHit(x: number, y: number): DartHit {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return {
      x: 0,
      y: 0,
      radius: Number.POSITIVE_INFINITY,
      angleDeg: 0,
      sector: 0,
      ring: 'miss',
      multiplier: 0,
      points: 0,
      label: 'MISS',
    }
  }

  const radius = Math.hypot(x, y)
  const angleDeg = pointToClockAngleDeg(x, y)

  if (radius <= INNER_BULL_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector: 25,
      ring: 'inner-bull',
      multiplier: 2,
      points: 50,
      label: 'BULL',
    }
  }

  if (radius <= OUTER_BULL_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector: 25,
      ring: 'outer-bull',
      multiplier: 1,
      points: 25,
      label: '25',
    }
  }

  if (radius > BOARD_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector: 0,
      ring: 'miss',
      multiplier: 0,
      points: 0,
      label: 'MISS',
    }
  }

  const sector = angleDegToSector(angleDeg)

  if (radius <= TRIPLE_INNER_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector,
      ring: 'single-inner',
      multiplier: 1,
      points: sector,
      label: `${sector}`,
    }
  }

  if (radius <= TRIPLE_OUTER_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector,
      ring: 'triple',
      multiplier: 3,
      points: sector * 3,
      label: `T${sector}`,
    }
  }

  if (radius <= DOUBLE_INNER_RADIUS) {
    return {
      x,
      y,
      radius,
      angleDeg,
      sector,
      ring: 'single-outer',
      multiplier: 1,
      points: sector,
      label: `${sector}`,
    }
  }

  return {
    x,
    y,
    radius,
    angleDeg,
    sector,
    ring: 'double',
    multiplier: 2,
    points: sector * 2,
    label: `D${sector}`,
  }
}

/**
 * Get the center coordinates (board mm) of a specific target segment.
 * Useful for AI targeting and UI calibration/tests.
 */
export function getSegmentCenter(
  sector: number,
  ring: 'inner-bull' | 'outer-bull' | 'single-inner' | 'triple' | 'single-outer' | 'double'
): { x: number; y: number } {
  if (ring === 'inner-bull' || ring === 'outer-bull') {
    if (ring === 'inner-bull') return { x: 0, y: 0 }
    return { x: 0, y: -((INNER_BULL_RADIUS + OUTER_BULL_RADIUS) / 2) }
  }

  const idx = SECTOR_ORDER.indexOf(sector)
  const angleDeg = idx >= 0 ? idx * SECTOR_ANGLE_DEG : 0
  const angleRad = (angleDeg * Math.PI) / 180

  let r = (TRIPLE_OUTER_RADIUS + DOUBLE_INNER_RADIUS) / 2
  if (ring === 'single-inner') r = (OUTER_BULL_RADIUS + TRIPLE_INNER_RADIUS) / 2
  else if (ring === 'triple') r = (TRIPLE_INNER_RADIUS + TRIPLE_OUTER_RADIUS) / 2
  else if (ring === 'double') r = (DOUBLE_INNER_RADIUS + DOUBLE_OUTER_RADIUS) / 2

  return {
    x: Math.sin(angleRad) * r,
    y: -Math.cos(angleRad) * r,
  }
}

/** Compute smooth breathing sway offset in board millimeters. */
export function computeAimSway(
  clockMs: number,
  difficulty: DartsDifficulty,
  enabled: boolean
): { x: number; y: number } {
  if (!enabled || !Number.isFinite(clockMs)) {
    return { x: 0, y: 0 }
  }
  const cfg = DIFFICULTY_CONFIGS[difficulty]
  const t = clockMs / 1000
  const x = cfg.swayAmpX * (0.68 * Math.sin(t * 1.45) + 0.32 * Math.sin(t * 2.9 + 0.9))
  const y = cfg.swayAmpY * (0.64 * Math.cos(t * 1.18 + 0.35) + 0.36 * Math.sin(t * 2.35 + 1.4))
  return { x, y }
}

/** Compute effective scatter radius (1 sigma, mm) for a given power and difficulty. */
export function getScatterSigmaMm(power: number, difficulty: DartsDifficulty): number {
  const cfg = DIFFICULTY_CONFIGS[difficulty]
  const safePower = clamp(Number.isFinite(power) ? power : DEFAULT_POWER, MIN_POWER, MAX_POWER)
  const deviation = Math.abs(safePower - OPTIMAL_POWER)
  return cfg.scatterSigmaMm + deviation * cfg.powerPenaltyMm
}

/** Compute vertical drop bias in board mm when throw power is too weak or too strong. */
export function getPowerVerticalBiasMm(power: number): number {
  const safePower = clamp(Number.isFinite(power) ? power : DEFAULT_POWER, MIN_POWER, MAX_POWER)
  // Low power drops below aim (+Y); slight high power rides slightly high (-Y).
  return (OPTIMAL_POWER - safePower) * 28
}

/**
 * Compute final dart landing coordinate with injectable RNG scatter.
 * Returns null if any numeric parameter is invalid.
 */
export function computeThrowPoint(
  targetX: number,
  targetY: number,
  power: number,
  difficulty: DartsDifficulty,
  rng: RngFn = Math.random,
  angleOffsetRad = 0
): { x: number; y: number } | null {
  if (
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY) ||
    !Number.isFinite(power) ||
    !Number.isFinite(angleOffsetRad) ||
    !isValidDifficulty(difficulty)
  ) {
    return null
  }

  const safePower = clamp(power, MIN_POWER, MAX_POWER)
  const sigma = getScatterSigmaMm(safePower, difficulty)
  const dropY = getPowerVerticalBiasMm(safePower)

  const rawDx = sampleStandardNormal(rng) * sigma
  const rawDy = sampleStandardNormal(rng) * sigma
  // Cap extreme Gaussian outliers at 3.2 sigma for predictable gameplay feel
  const dx = clamp(rawDx, -sigma * 3.2, sigma * 3.2)
  const dy = clamp(rawDy, -sigma * 3.2, sigma * 3.2)

  // Slight angular deflection if caller supplies an angleOffsetRad
  const angleShiftX = Math.sin(angleOffsetRad) * 24
  const angleShiftY = (1 - Math.cos(angleOffsetRad)) * 12

  return {
    x: targetX + dx + angleShiftX,
    y: targetY + dy + dropY + angleShiftY,
  }
}

export function createGame(partial?: Partial<GameOptions>): DartsGameState {
  const options: GameOptions = {
    mode: partial && isValidMode(partial.mode) ? partial.mode : 'solo',
    checkoutRule: partial && isValidCheckoutRule(partial.checkoutRule) ? partial.checkoutRule : 'straight-out',
    difficulty: partial && isValidDifficulty(partial.difficulty) ? partial.difficulty : 'normal',
    swayEnabled: partial && typeof partial.swayEnabled === 'boolean' ? partial.swayEnabled : true,
  }
  const sway = computeAimSway(0, options.difficulty, options.swayEnabled)

  return {
    options,
    phase: 'aiming',
    round: 1,
    activePlayer: 'player',
    winner: null,
    dartsRemaining: DARTS_PER_TURN,
    visitStartScore: STARTING_SCORE,
    visitDarts: [],
    boardDarts: [],
    history: [],
    players: {
      player: createPlayerStats(),
      ai: createPlayerStats(),
    },
    aimX: 0,
    aimY: -103, // Default aim near Triple 20
    swayX: sway.x,
    swayY: sway.y,
    clockMs: 0,
    nextDartId: 1,
    lastHit: null,
    lastNotice: 'none',
    lastThrowPlayer: null,
    lastScoredInVisit: 0,
  }
}

export function restartGame(state: DartsGameState, override?: Partial<GameOptions>): DartsGameState {
  return createGame({
    ...state.options,
    ...(override ?? {}),
  })
}

/** Update raw aim point safely. Ignores non-finite coordinates or game-over states. */
export function setAim(state: DartsGameState, x: number, y: number): DartsGameState {
  if (state.phase === 'game-over') return state
  if (!Number.isFinite(x) || !Number.isFinite(y)) return state
  const clamped = clampAimPoint(x, y)
  if (clamped.x === state.aimX && clamped.y === state.aimY) return state
  return {
    ...state,
    aimX: clamped.x,
    aimY: clamped.y,
  }
}

/** Nudge aim point by a delta (for keyboard controls). */
export function nudgeAim(state: DartsGameState, dx: number, dy: number): DartsGameState {
  if (state.phase === 'game-over') return state
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return state
  return setAim(state, state.aimX + dx, state.aimY + dy)
}

/**
 * Advance simulation clock by an integer step in milliseconds.
 * Safely rejects non-integer, non-finite, non-positive steps, or game-over states without mutation.
 */
export function stepGame(state: DartsGameState, dtMs: number): DartsGameState {
  if (state.phase === 'game-over') return state
  if (!Number.isInteger(dtMs) || dtMs <= 0) return state

  const clampedDt = Math.min(dtMs, MAX_STEP_MS)
  const nextClock = state.clockMs + clampedDt
  const sway = computeAimSway(nextClock, state.options.difficulty, state.options.swayEnabled)

  return {
    ...state,
    clockMs: nextClock,
    swayX: sway.x,
    swayY: sway.y,
  }
}

/** Determine whether a score deduction is valid, bust, or checkout under 501 rules. */
export function evaluate501Outcome(
  currentRemaining: number,
  hit: DartHit,
  checkoutRule: CheckoutRule
): { outcome: 'valid' | 'bust' | 'bust-need-double' | 'checkout'; nextRemaining: number } {
  const next = currentRemaining - hit.points
  if (next < 0) {
    return { outcome: 'bust', nextRemaining: currentRemaining }
  }
  if (checkoutRule === 'double-out') {
    if (next === 1) {
      return { outcome: 'bust-need-double', nextRemaining: currentRemaining }
    }
    if (next === 0) {
      const isDoubleFinish = hit.ring === 'double' || hit.ring === 'inner-bull'
      if (isDoubleFinish) {
        return { outcome: 'checkout', nextRemaining: 0 }
      }
      return { outcome: 'bust-need-double', nextRemaining: currentRemaining }
    }
  } else if (next === 0) {
    return { outcome: 'checkout', nextRemaining: 0 }
  }

  return { outcome: 'valid', nextRemaining: next }
}

/**
 * Apply a known dart landing coordinate (x, y) to the active player's turn.
 * Validates phase and finite coordinates; returns original state unchanged on invalid input.
 */
export function applyDartLanding(
  state: DartsGameState,
  x: number,
  y: number,
  meta?: { targetX?: number; targetY?: number; power?: number }
): DartsGameState {
  if (state.phase !== 'aiming') return state
  if (state.dartsRemaining <= 0) return state
  if (!Number.isFinite(x) || !Number.isFinite(y)) return state

  const targetX = meta && meta.targetX !== undefined ? meta.targetX : x
  const targetY = meta && meta.targetY !== undefined ? meta.targetY : y
  const power = meta && meta.power !== undefined ? meta.power : DEFAULT_POWER
  if (!Number.isFinite(targetX) || !Number.isFinite(targetY) || !Number.isFinite(power)) {
    return state
  }

  const hit = scoreDartHit(x, y)
  const player = state.activePlayer
  const stats = state.players[player]
  const evalResult = evaluate501Outcome(stats.remaining, hit, state.options.checkoutRule)

  const wasBust = evalResult.outcome === 'bust' || evalResult.outcome === 'bust-need-double'
  const wasCheckout = evalResult.outcome === 'checkout'

  const stuck: StuckDart = {
    id: state.nextDartId,
    player,
    hit,
    targetX,
    targetY,
    power: clamp(power, MIN_POWER, MAX_POWER),
    wasBust,
    wasCheckout,
  }

  const newVisitDarts = [...state.visitDarts, stuck]
  const newBoardDarts = [...state.boardDarts, stuck]
  const nextDartsRemaining = wasBust || wasCheckout ? 0 : state.dartsRemaining - 1

  let updatedStats: PlayerStats = {
    ...stats,
    dartsThrown: stats.dartsThrown + 1,
    bulls: stats.bulls + (hit.ring === 'inner-bull' || hit.ring === 'outer-bull' ? 1 : 0),
    doubles: stats.doubles + (hit.ring === 'double' ? 1 : 0),
    triples: stats.triples + (hit.ring === 'triple' ? 1 : 0),
  }

  let notice: ThrowNotice = 'single'
  if (hit.ring === 'miss') notice = 'miss'
  else if (hit.ring === 'inner-bull') notice = 'inner-bull'
  else if (hit.ring === 'outer-bull') notice = 'outer-bull'
  else if (hit.ring === 'triple') notice = 'triple'
  else if (hit.ring === 'double') notice = 'double'

  let nextPhase: GamePhase = 'aiming'
  let winner: PlayerId | null = null
  let nextHistory = state.history
  let lastScoredInVisit = newVisitDarts.reduce((acc, d) => acc + d.hit.points, 0)

  if (wasBust) {
    updatedStats = {
      ...updatedStats,
      remaining: state.visitStartScore,
      visitsCompleted: updatedStats.visitsCompleted + 1,
      busts: updatedStats.busts + 1,
    }
    notice = evalResult.outcome === 'bust-need-double' ? 'bust-need-double' : 'bust'
    lastScoredInVisit = 0
    nextPhase = 'visit-end'
    nextHistory = [
      ...state.history,
      {
        round: state.round,
        player,
        darts: newVisitDarts.map(d => d.hit),
        startScore: state.visitStartScore,
        endScore: state.visitStartScore,
        scored: 0,
        bust: true,
        checkout: false,
      },
    ]
  } else if (wasCheckout) {
    const scored = state.visitStartScore
    updatedStats = {
      ...updatedStats,
      remaining: 0,
      totalScored: updatedStats.totalScored + scored,
      visitsCompleted: updatedStats.visitsCompleted + 1,
      highestVisit: Math.max(updatedStats.highestVisit, scored),
      tons: updatedStats.tons + (scored >= 100 && scored < 140 ? 1 : 0),
      ton40s: updatedStats.ton40s + (scored >= 140 && scored < 180 ? 1 : 0),
      max180s: updatedStats.max180s + (scored === 180 ? 1 : 0),
    }
    notice = player === 'ai' ? 'ai-win' : 'checkout'
    lastScoredInVisit = scored
    nextPhase = 'game-over'
    winner = player
    nextHistory = [
      ...state.history,
      {
        round: state.round,
        player,
        darts: newVisitDarts.map(d => d.hit),
        startScore: state.visitStartScore,
        endScore: 0,
        scored,
        bust: false,
        checkout: true,
      },
    ]
  } else {
    updatedStats = {
      ...updatedStats,
      remaining: evalResult.nextRemaining,
    }
    if (nextDartsRemaining === 0) {
      const scored = state.visitStartScore - evalResult.nextRemaining
      updatedStats = {
        ...updatedStats,
        totalScored: updatedStats.totalScored + scored,
        visitsCompleted: updatedStats.visitsCompleted + 1,
        highestVisit: Math.max(updatedStats.highestVisit, scored),
        tons: updatedStats.tons + (scored >= 100 && scored < 140 ? 1 : 0),
        ton40s: updatedStats.ton40s + (scored >= 140 && scored < 180 ? 1 : 0),
        max180s: updatedStats.max180s + (scored === 180 ? 1 : 0),
      }
      if (scored === 180) notice = 'ton-80'
      else if (scored >= 100) notice = 'ton-plus'
      else notice = 'visit-complete'
      lastScoredInVisit = scored
      nextPhase = 'visit-end'
      nextHistory = [
        ...state.history,
        {
          round: state.round,
          player,
          darts: newVisitDarts.map(d => d.hit),
          startScore: state.visitStartScore,
          endScore: evalResult.nextRemaining,
          scored,
          bust: false,
          checkout: false,
        },
      ]
    }
  }

  return {
    ...state,
    phase: nextPhase,
    winner,
    dartsRemaining: nextDartsRemaining,
    visitDarts: newVisitDarts,
    boardDarts: newBoardDarts,
    history: nextHistory,
    players: {
      ...state.players,
      [player]: updatedStats,
    },
    nextDartId: state.nextDartId + 1,
    lastHit: hit,
    lastNotice: notice,
    lastThrowPlayer: player,
    lastScoredInVisit,
  }
}

/**
 * Execute a player throw using the current aim (+ sway) or explicit target overrides,
 * applying difficulty/power scatter via an injectable RNG.
 */
export function throwDart(
  state: DartsGameState,
  input?: ThrowInput,
  rng: RngFn = Math.random
): DartsGameState {
  if (state.phase !== 'aiming') return state

  const targetX = input && input.targetX !== undefined ? input.targetX : state.aimX + state.swayX
  const targetY = input && input.targetY !== undefined ? input.targetY : state.aimY + state.swayY
  const power = input && input.power !== undefined ? input.power : DEFAULT_POWER
  const angleOffsetRad = input && input.angleOffsetRad !== undefined ? input.angleOffsetRad : 0

  if (
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY) ||
    !Number.isFinite(power) ||
    !Number.isFinite(angleOffsetRad) ||
    power < 0 ||
    power > 2
  ) {
    return state
  }

  const landing = computeThrowPoint(targetX, targetY, power, state.options.difficulty, rng, angleOffsetRad)
  if (!landing) return state

  return applyDartLanding(state, landing.x, landing.y, { targetX, targetY, power })
}

/**
 * Transition from `visit-end` to the next 3-dart visit, clearing darts from the board
 * and switching players in `vs-ai` mode. Safe no-op in other phases.
 */
export function startNextVisit(state: DartsGameState): DartsGameState {
  if (state.phase !== 'visit-end') return state

  let nextPlayer: PlayerId = 'player'
  let nextRound = state.round

  if (state.options.mode === 'vs-ai') {
    if (state.activePlayer === 'player') {
      nextPlayer = 'ai'
    } else {
      nextPlayer = 'player'
      nextRound = state.round + 1
    }
  } else {
    nextPlayer = 'player'
    nextRound = state.round + 1
  }

  return {
    ...state,
    phase: 'aiming',
    round: nextRound,
    activePlayer: nextPlayer,
    dartsRemaining: DARTS_PER_TURN,
    visitStartScore: state.players[nextPlayer].remaining,
    visitDarts: [],
    boardDarts: [],
    lastNotice: 'none',
    lastScoredInVisit: 0,
  }
}

/** Compute an AI throw target + landing coordinate based on current 501 remaining score. */
export function computeAiThrow(
  state: DartsGameState,
  rng: RngFn = Math.random
): { targetX: number; targetY: number; landingX: number; landingY: number } {
  const remaining = state.players.ai.remaining
  const doubleOut = state.options.checkoutRule === 'double-out'
  const sigma = DIFFICULTY_CONFIGS[state.options.difficulty].aiSigmaMm

  let target = getSegmentCenter(20, 'triple')

  if (doubleOut) {
    if (remaining === 50) {
      target = getSegmentCenter(25, 'inner-bull')
    } else if (remaining <= 40 && remaining >= 2 && remaining % 2 === 0) {
      target = getSegmentCenter(remaining / 2, 'double')
    } else if (remaining <= 40 && remaining >= 3 && remaining % 2 === 1) {
      target = getSegmentCenter(1, 'single-outer')
    } else if (remaining > 40 && remaining <= 60) {
      target = getSegmentCenter(remaining - 40, 'single-outer')
    } else if (remaining > 60 && remaining <= 100) {
      const hint = getCheckoutSuggestion(remaining, state.dartsRemaining, true)
      if (hint && hint.length > 0) {
        target = parseLabelToPoint(hint[0])
      }
    } else if (remaining > 100 && remaining <= 170) {
      const hint = getCheckoutSuggestion(remaining, state.dartsRemaining, true)
      if (hint && hint.length > 0) {
        target = parseLabelToPoint(hint[0])
      }
    }
  } else {
    if (remaining === 50) {
      target = getSegmentCenter(25, 'inner-bull')
    } else if (remaining <= 20) {
      target = getSegmentCenter(remaining, 'single-outer')
    } else if (remaining <= 40 && remaining % 2 === 0) {
      target = getSegmentCenter(remaining / 2, 'double')
    } else if (remaining <= 60 && remaining % 3 === 0) {
      target = getSegmentCenter(remaining / 3, 'triple')
    } else if (remaining <= 60) {
      target = getSegmentCenter(20, 'single-outer')
    }
  }

  const dx = clamp(sampleStandardNormal(rng) * sigma, -sigma * 2.8, sigma * 2.8)
  const dy = clamp(sampleStandardNormal(rng) * sigma, -sigma * 2.8, sigma * 2.8)

  return {
    targetX: target.x,
    targetY: target.y,
    landingX: target.x + dx,
    landingY: target.y + dy,
  }
}

function parseLabelToPoint(label: string): { x: number; y: number } {
  if (label === 'BULL') return getSegmentCenter(25, 'inner-bull')
  if (label === '25') return getSegmentCenter(25, 'outer-bull')
  if (label.startsWith('T')) {
    const n = Number(label.slice(1))
    if (Number.isInteger(n) && n >= 1 && n <= 20) return getSegmentCenter(n, 'triple')
  }
  if (label.startsWith('D')) {
    const n = Number(label.slice(1))
    if (Number.isInteger(n) && n >= 1 && n <= 20) return getSegmentCenter(n, 'double')
  }
  const n = Number(label)
  if (Number.isInteger(n) && n >= 1 && n <= 20) return getSegmentCenter(n, 'single-outer')
  return getSegmentCenter(20, 'triple')
}

export function performAiThrow(state: DartsGameState, rng: RngFn = Math.random): DartsGameState {
  if (state.phase !== 'aiming' || state.options.mode !== 'vs-ai' || state.activePlayer !== 'ai') {
    return state
  }
  const shot = computeAiThrow(state, rng)
  return applyDartLanding(state, shot.landingX, shot.landingY, {
    targetX: shot.targetX,
    targetY: shot.targetY,
    power: OPTIMAL_POWER,
  })
}

export function getThreeDartAverage(stats: PlayerStats): number {
  if (stats.dartsThrown === 0) return 0
  return ((STARTING_SCORE - stats.remaining) / stats.dartsThrown) * 3
}

/** Classic 501 checkout guide for common finishes (2..170). */
const DOUBLE_OUT_ROUTES: Readonly<Record<number, readonly string[]>> = {
  170: ['T20', 'T20', 'BULL'],
  167: ['T20', 'T19', 'BULL'],
  164: ['T20', 'T18', 'BULL'],
  161: ['T20', 'T17', 'BULL'],
  160: ['T20', 'T20', 'D20'],
  158: ['T20', 'T20', 'D19'],
  157: ['T20', 'T19', 'D20'],
  156: ['T20', 'T20', 'D18'],
  155: ['T20', 'T19', 'D19'],
  154: ['T20', 'T18', 'D20'],
  153: ['T20', 'T19', 'D18'],
  152: ['T20', 'T20', 'D16'],
  151: ['T20', 'T17', 'D20'],
  150: ['T20', 'T18', 'D18'],
  149: ['T20', 'T19', 'D16'],
  148: ['T20', 'T16', 'D20'],
  147: ['T20', 'T17', 'D18'],
  146: ['T20', 'T18', 'D16'],
  145: ['T20', 'T15', 'D20'],
  144: ['T20', 'T20', 'D12'],
  143: ['T20', 'T17', 'D16'],
  142: ['T20', 'T14', 'D20'],
  141: ['T20', 'T19', 'D12'],
  140: ['T20', 'T16', 'D16'],
  139: ['T19', 'T14', 'D20'],
  138: ['T20', 'T18', 'D12'],
  137: ['T19', 'T16', 'D16'],
  136: ['T20', 'T20', 'D8'],
  135: ['BULL', 'T15', 'D20'],
  134: ['T20', 'T14', 'D16'],
  133: ['T20', 'T19', 'D8'],
  132: ['BULL', 'BULL', 'D16'],
  131: ['T20', 'T13', 'D16'],
  130: ['T20', 'T18', 'D8'],
  129: ['T19', 'T16', 'D12'],
  128: ['T18', 'T14', 'D16'],
  127: ['T20', 'T17', 'D8'],
  126: ['T19', 'T19', 'D6'],
  125: ['25', 'T20', 'D20'],
  124: ['T20', 'T16', 'D8'],
  123: ['T19', 'T16', 'D9'],
  122: ['T18', 'T20', 'D4'],
  121: ['T20', 'T11', 'D14'],
  120: ['T20', '20', 'D20'],
  119: ['T19', 'T12', 'D13'],
  118: ['T20', '18', 'D20'],
  117: ['T20', '17', 'D20'],
  116: ['T20', '16', 'D20'],
  115: ['T20', '15', 'D20'],
  114: ['T20', '14', 'D20'],
  113: ['T20', '13', 'D20'],
  112: ['T20', '12', 'D20'],
  111: ['T20', '19', 'D16'],
  110: ['T20', '18', 'D16'],
  109: ['T20', '17', 'D16'],
  108: ['T20', '16', 'D16'],
  107: ['T19', '18', 'D16'],
  106: ['T20', '14', 'D16'],
  105: ['T20', '13', 'D16'],
  104: ['T18', '18', 'D16'],
  103: ['T20', '11', 'D16'],
  102: ['T20', '10', 'D16'],
  101: ['T20', '9', 'D16'],
  100: ['T20', 'D20'],
  99: ['T19', '10', 'D16'],
  98: ['T20', 'D19'],
  97: ['T19', 'D20'],
  96: ['T20', 'D18'],
  95: ['T19', 'D19'],
  94: ['T18', 'D20'],
  93: ['T19', 'D18'],
  92: ['T20', 'D16'],
  91: ['T17', 'D20'],
  90: ['T20', 'D15'],
  89: ['T19', 'D16'],
  88: ['T16', 'D20'],
  87: ['T17', 'D18'],
  86: ['T18', 'D16'],
  85: ['T15', 'D20'],
  84: ['T20', 'D12'],
  83: ['T17', 'D16'],
  82: ['BULL', 'D16'],
  81: ['T19', 'D12'],
  80: ['T20', 'D10'],
  79: ['T19', 'D11'],
  78: ['T18', 'D12'],
  77: ['T19', 'D10'],
  76: ['T20', 'D8'],
  75: ['T17', 'D12'],
  74: ['T14', 'D16'],
  73: ['T19', 'D8'],
  72: ['T16', 'D12'],
  71: ['T13', 'D16'],
  70: ['T18', 'D8'],
  69: ['T19', 'D6'],
  68: ['T20', 'D4'],
  67: ['T17', 'D8'],
  66: ['T10', 'D18'],
  65: ['25', 'D20'],
  64: ['T16', 'D8'],
  63: ['T13', 'D12'],
  62: ['T10', 'D16'],
  61: ['25', 'D18'],
  60: ['20', 'D20'],
  59: ['19', 'D20'],
  58: ['18', 'D20'],
  57: ['17', 'D20'],
  56: ['16', 'D20'],
  55: ['15', 'D20'],
  54: ['14', 'D20'],
  53: ['13', 'D20'],
  52: ['20', 'D16'],
  51: ['19', 'D16'],
  50: ['BULL'],
  49: ['17', 'D16'],
  48: ['16', 'D16'],
  47: ['15', 'D16'],
  46: ['14', 'D16'],
  45: ['13', 'D16'],
  44: ['12', 'D16'],
  43: ['11', 'D16'],
  42: ['10', 'D16'],
  41: ['9', 'D16'],
}

export function getCheckoutSuggestion(
  remaining: number,
  dartsLeft: number,
  doubleOut: boolean
): readonly string[] | null {
  if (!Number.isInteger(remaining) || remaining <= 0 || dartsLeft <= 0) return null

  if (!doubleOut) {
    if (remaining <= 20) return [`${remaining}`]
    if (remaining === 25) return ['25']
    if (remaining === 50) return ['BULL']
    if (remaining <= 40 && remaining % 2 === 0) return [`D${remaining / 2}`]
    if (remaining <= 60 && remaining % 3 === 0) return [`T${remaining / 3}`]
    if (remaining <= 60) {
      const rem = remaining - 20
      return dartsLeft >= 2 ? ['20', rem <= 20 ? `${rem}` : `D${Math.floor(rem / 2)}`] : null
    }
    if (remaining <= 120 && dartsLeft >= 2) {
      const rem = remaining - 60
      if (rem <= 20) return ['T20', `${rem}`]
      if (rem === 25) return ['T20', '25']
      if (rem === 50) return ['T20', 'BULL']
      if (rem <= 40 && rem % 2 === 0) return ['T20', `D${rem / 2}`]
      if (rem <= 60 && rem % 3 === 0) return ['T20', `T${rem / 3}`]
    }
    if (remaining === 180 && dartsLeft === 3) return ['T20', 'T20', 'T20']
    return null
  }

  // Double-out rules
  if (remaining < 2 || remaining > 170) return null
  if (remaining <= 40 && remaining % 2 === 0) return [`D${remaining / 2}`]
  if (remaining === 50) return ['BULL']

  const route = DOUBLE_OUT_ROUTES[remaining]
  if (route && route.length <= dartsLeft) return route

  if (remaining <= 40 && remaining % 2 === 1 && dartsLeft >= 2) {
    return ['1', `D${(remaining - 1) / 2}`]
  }

  return null
}

/** Precomputed geometry list for Canvas drawing and external verification. */
export interface SectorGeometry {
  sector: number
  index: number
  startAngleRad: number
  endAngleRad: number
  centerAngleRad: number
}

export function getSectorGeometries(): SectorGeometry[] {
  return SECTOR_ORDER.map((sector, index) => {
    const centerDeg = index * SECTOR_ANGLE_DEG
    // Canvas angle: 0 rad is +X (3 o'clock), -PI/2 is 12 o'clock
    const centerAngleRad = ((centerDeg - 90) * Math.PI) / 180
    const halfRad = (HALF_SECTOR_ANGLE_DEG * Math.PI) / 180
    return {
      sector,
      index,
      startAngleRad: centerAngleRad - halfRad,
      endAngleRad: centerAngleRad + halfRad,
      centerAngleRad,
    }
  })
}
