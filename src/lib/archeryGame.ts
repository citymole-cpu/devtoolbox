// Pure, deterministic, JSON-serializable Archery Game physics & state machine.
// Zero dependencies, zero DOM/network/storage usage.

export const FIXED_STEP_MS = 1000 / 60

// Target geometry in normalized target units (122 cm WA-style 10-ring face).
// Outer radius = 100 units => each ring is 10 units wide; X-ring = 5 units.
export const TARGET_RADIUS = 100
export const RING_COUNT = 10
export const RING_WIDTH = TARGET_RADIUS / RING_COUNT // 10
export const X_RING_RADIUS = RING_WIDTH / 2 // 5
export const TARGET_REAL_RADIUS_M = 0.61
export const UNITS_PER_METER = TARGET_RADIUS / TARGET_REAL_RADIUS_M

// Aim & power bounds.
export const AIM_LIMIT = 148
export const MIN_POWER = 0.25
export const MAX_POWER = 1.0
export const DEFAULT_POWER = 0.9
export const DRAW_FILL_SECONDS = 0.95
export const DRAW_FATIGUE_START_MS = 2800

// Ballistic / arrow flight constants (target units & meters).
export const MIN_SPEED_MPS = 32
export const MAX_SPEED_MPS = 68
export const GRAVITY_UNIT = 48 // target-units / s^2
export const WIND_ACCEL_PER_MPS = 14 // target-units / s^2 per m/s crosswind
export const MIN_ANGLE_DEG = -35
export const MAX_ANGLE_DEG = 35
export const MAX_TRAIL_POINTS = 28
export const TARGET_SHAKE_DURATION_MS = 260
export const IMPACT_BANNER_DURATION_MS = 1200

export type ArcheryMode = 'short' | 'standard' | 'long'
export type ArcheryPhase = 'aiming' | 'drawing' | 'flying' | 'finished'
export type RatingGrade = 'S' | 'A' | 'B' | 'C' | 'D'
export type RingColor = 'gold' | 'red' | 'blue' | 'black' | 'white' | 'miss'

export interface ArcheryModeConfig {
  id: ArcheryMode
  distanceM: number
  totalArrows: number
  maxWindMps: number
  swayAmpX: number
  swayAmpY: number
  swaySpeed: number
  maxScore: number
}

export const ARCHERY_MODES: Record<ArcheryMode, ArcheryModeConfig> = {
  short: {
    id: 'short',
    distanceM: 30,
    totalArrows: 6,
    maxWindMps: 4,
    swayAmpX: 4.5,
    swayAmpY: 3.5,
    swaySpeed: 1.05,
    maxScore: 60,
  },
  standard: {
    id: 'standard',
    distanceM: 50,
    totalArrows: 10,
    maxWindMps: 7,
    swayAmpX: 7.5,
    swayAmpY: 5.5,
    swaySpeed: 1.25,
    maxScore: 100,
  },
  long: {
    id: 'long',
    distanceM: 70,
    totalArrows: 12,
    maxWindMps: 10,
    swayAmpX: 11.0,
    swayAmpY: 8.0,
    swaySpeed: 1.45,
    maxScore: 120,
  },
}

export interface RingScoreResult {
  score: number
  ring: number // 10..1, or 0 for miss
  isBullseye: boolean // ring === 10
  isX: boolean // inner X-ring (d <= 5)
  isMiss: boolean
  distance: number
  color: RingColor
}

export interface TrailPoint {
  x: number
  y: number
  z: number
}

export interface ActiveArrow {
  shotIndex: number
  distanceM: number
  windMps: number
  power: number
  speedMps: number
  aimX: number
  aimY: number
  launchX: number
  launchY: number
  vx: number // target-units / s
  vy: number // target-units / s
  vz: number // m / s
  windAccel: number // target-units / s^2
  elevationDeg: number
  yawDeg: number
  flightTimeMs: number
  totalFlightTimeS: number
  x: number
  y: number
  z: number
  impactX: number
  impactY: number
  driftX: number
  dropY: number
  trail: TrailPoint[]
}

export interface ShotRecord {
  index: number // 1-based
  distanceM: number
  windMps: number
  power: number
  aimX: number
  aimY: number
  elevationDeg: number
  yawDeg: number
  impactX: number
  impactY: number
  driftX: number
  dropY: number
  flightTimeS: number
  score: number
  ring: number
  isBullseye: boolean
  isX: boolean
  isMiss: boolean
  color: RingColor
}

export interface ShootOverrides {
  aimX?: number
  aimY?: number
  angleDeg?: number // elevation angle relative to target horizon
  yawDeg?: number // horizontal azimuth angle relative to target center
  ignoreSway?: boolean
}

export interface PredictedImpact {
  aimX: number
  aimY: number
  power: number
  speedMps: number
  flightTimeS: number
  impactX: number
  impactY: number
  driftX: number
  dropY: number
  elevationDeg: number
  yawDeg: number
  result: RingScoreResult
}

export interface CreateGameOptions {
  mode?: ArcheryMode
  windEnabled?: boolean
  swayEnabled?: boolean
  fixedWindMps?: number
  rng?: () => number
}

export interface ArcheryState {
  mode: ArcheryMode
  distanceM: number
  totalArrows: number
  maxScore: number
  phase: ArcheryPhase
  windEnabled: boolean
  swayEnabled: boolean
  windSchedule: number[] // length === totalArrows, rounded to 0.1 m/s
  windMps: number // active wind for the current arrow (0 when windEnabled === false)
  aimX: number // player-controlled sight position (target units)
  aimY: number
  swayTimeMs: number
  swayOffsetX: number
  swayOffsetY: number
  drawPower: number // 0 when not drawing, or [MIN_POWER..MAX_POWER]
  drawHoldMs: number
  arrowsShot: number
  totalScore: number
  xCount: number
  bullCount: number
  missCount: number
  activeArrow: ActiveArrow | null
  landedArrows: ShotRecord[]
  shots: ShotRecord[]
  lastShot: ShotRecord | null
  rating: RatingGrade | null
  targetShakeMs: number
  impactBannerMs: number
  elapsedMs: number
}

const EPS = 1e-9

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10
}

function safeRngUnit(rng?: () => number): number {
  const fn = typeof rng === 'function' ? rng : Math.random
  const raw = fn()
  if (!Number.isFinite(raw)) return 0.5
  return clamp(raw, 0, 0.9999999999)
}

export function isArcheryMode(value: unknown): value is ArcheryMode {
  return value === 'short' || value === 'standard' || value === 'long'
}

export function scoreToRingColor(score: number): RingColor {
  if (score === 10 || score === 9) return 'gold'
  if (score === 8 || score === 7) return 'red'
  if (score === 6 || score === 5) return 'blue'
  if (score === 4 || score === 3) return 'black'
  if (score === 2 || score === 1) return 'white'
  return 'miss'
}

/**
 * Exact concentric ring scorer.
 * Outer radius of ring k (k = 10..1) is (11 - k) * RING_WIDTH:
 * - ring 10: 0 <= d <= 10 (inner X-ring: d <= 5)
 * - ring 9: 10 < d <= 20
 * ...
 * - ring 1: 90 < d <= 100
 * - miss: d > 100 or non-finite coordinates
 */
export function scoreTargetPoint(x: number, y: number): RingScoreResult {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return {
      score: 0,
      ring: 0,
      isBullseye: false,
      isX: false,
      isMiss: true,
      distance: Number.NaN,
      color: 'miss',
    }
  }

  const distance = Math.hypot(x, y)
  if (distance > TARGET_RADIUS + EPS) {
    return {
      score: 0,
      ring: 0,
      isBullseye: false,
      isX: false,
      isMiss: true,
      distance,
      color: 'miss',
    }
  }

  for (let ring = RING_COUNT; ring >= 1; ring -= 1) {
    const outerRadius = (RING_COUNT + 1 - ring) * RING_WIDTH
    if (distance <= outerRadius + EPS) {
      return {
        score: ring,
        ring,
        isBullseye: ring === 10,
        isX: ring === 10 && distance <= X_RING_RADIUS + EPS,
        isMiss: false,
        distance,
        color: scoreToRingColor(ring),
      }
    }
  }

  return {
    score: 0,
    ring: 0,
    isBullseye: false,
    isX: false,
    isMiss: true,
    distance,
    color: 'miss',
  }
}

export function getRating(totalScore: number, maxScore: number): RatingGrade {
  if (!Number.isFinite(totalScore) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 'D'
  }
  const pct = totalScore / maxScore
  if (pct >= 0.9) return 'S'
  if (pct >= 0.78) return 'A'
  if (pct >= 0.62) return 'B'
  if (pct >= 0.45) return 'C'
  return 'D'
}

export function getAverageScore(state: ArcheryState): number {
  if (state.arrowsShot <= 0) return 0
  return Math.round((state.totalScore / state.arrowsShot) * 10) / 10
}

export function getRemainingArrows(state: ArcheryState): number {
  return Math.max(0, state.totalArrows - state.arrowsShot)
}

export function targetUnitToAngleDeg(targetUnit: number, distanceM: number): number {
  if (!Number.isFinite(targetUnit) || !Number.isFinite(distanceM) || distanceM <= 0) return 0
  const meters = targetUnit / UNITS_PER_METER
  return (Math.atan2(meters, distanceM) * 180) / Math.PI
}

export function angleDegToTargetUnit(angleDeg: number, distanceM: number): number {
  if (!Number.isFinite(angleDeg) || !Number.isFinite(distanceM) || distanceM <= 0) return 0
  const rad = (angleDeg * Math.PI) / 180
  return Math.tan(rad) * distanceM * UNITS_PER_METER
}

export function powerToSpeedMps(power: number): number {
  const p = clamp(power, MIN_POWER, MAX_POWER)
  return MIN_SPEED_MPS + (MAX_SPEED_MPS - MIN_SPEED_MPS) * p
}

export function computeSwayOffset(
  swayTimeMs: number,
  mode: ArcheryMode,
  swayEnabled: boolean,
  drawHoldMs = 0,
): { x: number; y: number } {
  if (!swayEnabled) return { x: 0, y: 0 }
  const cfg = ARCHERY_MODES[mode]
  const t = swayTimeMs / 1000
  const fatigueExtra =
    drawHoldMs > DRAW_FATIGUE_START_MS
      ? clamp((drawHoldMs - DRAW_FATIGUE_START_MS) / 3000, 0, 1.35)
      : 0
  const scale = 1 + fatigueExtra
  const x =
    (Math.sin(t * cfg.swaySpeed * 1.15) * 0.72 + Math.sin(t * cfg.swaySpeed * 2.43 + 0.8) * 0.28) *
    cfg.swayAmpX *
    scale
  const y =
    (Math.cos(t * cfg.swaySpeed * 0.91 + 0.4) * 0.68 + Math.sin(t * cfg.swaySpeed * 1.97 + 1.5) * 0.32) *
    cfg.swayAmpY *
    scale
  return { x, y }
}

export function getEffectiveAim(state: ArcheryState): { x: number; y: number } {
  return {
    x: state.aimX + (state.swayEnabled ? state.swayOffsetX : 0),
    y: state.aimY + (state.swayEnabled ? state.swayOffsetY : 0),
  }
}

export function generateWindSchedule(
  mode: ArcheryMode,
  rng?: () => number,
  fixedWindMps?: number,
): number[] {
  const cfg = ARCHERY_MODES[mode]
  const out: number[] = []
  if (fixedWindMps !== undefined && Number.isFinite(fixedWindMps)) {
    const clamped = roundTo1(clamp(fixedWindMps, -cfg.maxWindMps, cfg.maxWindMps))
    for (let i = 0; i < cfg.totalArrows; i += 1) {
      out.push(clamped)
    }
    return out
  }

  // First arrow uses a symmetric uniform draw; subsequent arrows mix drift & fresh gusts.
  let prev = 0
  for (let i = 0; i < cfg.totalArrows; i += 1) {
    const u = safeRngUnit(rng) * 2 - 1 // [-1, 1)
    const fresh = u * cfg.maxWindMps
    const raw = i === 0 ? fresh : prev * 0.35 + fresh * 0.65
    const rounded = roundTo1(clamp(raw, -cfg.maxWindMps, cfg.maxWindMps))
    // Avoid -0
    out.push(rounded === 0 ? 0 : rounded)
    prev = rounded
  }
  return out
}

export function createGame(options: CreateGameOptions = {}): ArcheryState {
  const mode: ArcheryMode = isArcheryMode(options.mode) ? options.mode : 'standard'
  const cfg = ARCHERY_MODES[mode]
  const windEnabled = options.windEnabled ?? true
  const swayEnabled = options.swayEnabled ?? true
  const windSchedule = generateWindSchedule(mode, options.rng, options.fixedWindMps)
  const windMps = windEnabled ? windSchedule[0] ?? 0 : 0

  return {
    mode,
    distanceM: cfg.distanceM,
    totalArrows: cfg.totalArrows,
    maxScore: cfg.maxScore,
    phase: 'aiming',
    windEnabled,
    swayEnabled,
    windSchedule,
    windMps,
    aimX: 0,
    aimY: 0,
    swayTimeMs: 0,
    swayOffsetX: 0,
    swayOffsetY: 0,
    drawPower: 0,
    drawHoldMs: 0,
    arrowsShot: 0,
    totalScore: 0,
    xCount: 0,
    bullCount: 0,
    missCount: 0,
    activeArrow: null,
    landedArrows: [],
    shots: [],
    lastShot: null,
    rating: null,
    targetShakeMs: 0,
    impactBannerMs: 0,
    elapsedMs: 0,
  }
}

export function resetRound(state: ArcheryState, options: CreateGameOptions = {}): ArcheryState {
  const mode = options.mode ?? state.mode
  const windEnabled = options.windEnabled ?? state.windEnabled
  const swayEnabled = options.swayEnabled ?? state.swayEnabled
  return createGame({
    mode,
    windEnabled,
    swayEnabled,
    fixedWindMps: options.fixedWindMps,
    rng: options.rng,
  })
}

export function setMode(
  state: ArcheryState,
  mode: ArcheryMode,
  options: Omit<CreateGameOptions, 'mode'> = {},
): ArcheryState {
  if (!isArcheryMode(mode)) return state
  return createGame({
    mode,
    windEnabled: options.windEnabled ?? state.windEnabled,
    swayEnabled: options.swayEnabled ?? state.swayEnabled,
    fixedWindMps: options.fixedWindMps,
    rng: options.rng,
  })
}

export function toggleWind(state: ArcheryState): ArcheryState {
  const nextEnabled = !state.windEnabled
  const nextWind = nextEnabled ? state.windSchedule[state.arrowsShot] ?? 0 : 0
  return {
    ...state,
    windEnabled: nextEnabled,
    windMps: nextWind,
  }
}

export function toggleSway(state: ArcheryState): ArcheryState {
  const nextEnabled = !state.swayEnabled
  const sway = computeSwayOffset(state.swayTimeMs, state.mode, nextEnabled, state.drawHoldMs)
  return {
    ...state,
    swayEnabled: nextEnabled,
    swayOffsetX: sway.x,
    swayOffsetY: sway.y,
  }
}

export function setAim(state: ArcheryState, aimX: number, aimY: number): ArcheryState {
  if (state.phase === 'flying' || state.phase === 'finished') return state
  if (!Number.isFinite(aimX) || !Number.isFinite(aimY)) return state
  const nx = clamp(aimX, -AIM_LIMIT, AIM_LIMIT)
  const ny = clamp(aimY, -AIM_LIMIT, AIM_LIMIT)
  if (nx === state.aimX && ny === state.aimY) return state
  return {
    ...state,
    aimX: nx,
    aimY: ny,
  }
}

export function nudgeAim(state: ArcheryState, dx: number, dy: number): ArcheryState {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return state
  return setAim(state, state.aimX + dx, state.aimY + dy)
}

export function startDraw(state: ArcheryState, initialPower = MIN_POWER): ArcheryState {
  if (state.phase !== 'aiming') return state
  if (!Number.isFinite(initialPower)) return state
  const p = clamp(initialPower, MIN_POWER, MAX_POWER)
  return {
    ...state,
    phase: 'drawing',
    drawPower: p,
    drawHoldMs: 0,
  }
}

export function setDrawPower(state: ArcheryState, power: number): ArcheryState {
  if (state.phase !== 'drawing') return state
  if (!Number.isFinite(power)) return state
  const p = clamp(power, MIN_POWER, MAX_POWER)
  if (p === state.drawPower) return state
  return {
    ...state,
    drawPower: p,
  }
}

export function cancelDraw(state: ArcheryState): ArcheryState {
  if (state.phase !== 'drawing') return state
  const sway = computeSwayOffset(state.swayTimeMs, state.mode, state.swayEnabled, 0)
  return {
    ...state,
    phase: 'aiming',
    drawPower: 0,
    drawHoldMs: 0,
    swayOffsetX: sway.x,
    swayOffsetY: sway.y,
  }
}

function resolveLaunchKinematics(
  state: ArcheryState,
  powerInput: number,
  overrides?: ShootOverrides,
): {
  aimX: number
  aimY: number
  power: number
  speedMps: number
  flightTimeS: number
  vx: number
  vy: number
  vz: number
  windAccel: number
  driftX: number
  dropY: number
  impactX: number
  impactY: number
  elevationDeg: number
  yawDeg: number
} | null {
  if (!Number.isFinite(powerInput)) return null
  if (powerInput < MIN_POWER - EPS || powerInput > MAX_POWER + EPS) return null
  const power = clamp(powerInput, MIN_POWER, MAX_POWER)

  let aimX: number
  let aimY: number

  if (overrides?.angleDeg !== undefined || overrides?.yawDeg !== undefined) {
    const elev = overrides.angleDeg ?? targetUnitToAngleDeg(state.aimY, state.distanceM)
    const yaw = overrides.yawDeg ?? targetUnitToAngleDeg(state.aimX, state.distanceM)
    if (!Number.isFinite(elev) || !Number.isFinite(yaw)) return null
    if (elev < MIN_ANGLE_DEG || elev > MAX_ANGLE_DEG) return null
    if (yaw < MIN_ANGLE_DEG || yaw > MAX_ANGLE_DEG) return null
    aimX = angleDegToTargetUnit(yaw, state.distanceM)
    aimY = angleDegToTargetUnit(elev, state.distanceM)
  } else if (overrides?.aimX !== undefined || overrides?.aimY !== undefined) {
    const rawX = overrides.aimX ?? state.aimX
    const rawY = overrides.aimY ?? state.aimY
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return null
    aimX = rawX
    aimY = rawY
  } else {
    aimX = state.aimX
    aimY = state.aimY
  }

  if (!overrides?.ignoreSway && state.swayEnabled) {
    aimX += state.swayOffsetX
    aimY += state.swayOffsetY
  }

  if (!Number.isFinite(aimX) || !Number.isFinite(aimY)) return null

  const speedMps = powerToSpeedMps(power)
  const flightTimeS = state.distanceM / speedMps
  const vx = aimX / flightTimeS
  const vy = aimY / flightTimeS
  const windAccel = state.windEnabled ? state.windMps * WIND_ACCEL_PER_MPS : 0

  // Analytical parabola + crosswind drift at z = distanceM.
  const driftX = 0.5 * windAccel * flightTimeS * flightTimeS
  const dropY = -0.5 * GRAVITY_UNIT * flightTimeS * flightTimeS
  const impactX = aimX + driftX
  const impactY = aimY + dropY

  return {
    aimX,
    aimY,
    power,
    speedMps,
    flightTimeS,
    vx,
    vy,
    vz: speedMps,
    windAccel,
    driftX,
    dropY,
    impactX,
    impactY,
    elevationDeg: targetUnitToAngleDeg(aimY, state.distanceM),
    yawDeg: targetUnitToAngleDeg(aimX, state.distanceM),
  }
}

export function predictImpact(
  state: ArcheryState,
  power?: number,
  overrides?: ShootOverrides,
): PredictedImpact | null {
  const effectivePower =
    power !== undefined ? power : state.phase === 'drawing' ? state.drawPower : DEFAULT_POWER
  const kin = resolveLaunchKinematics(state, effectivePower, overrides)
  if (!kin) return null
  return {
    aimX: kin.aimX,
    aimY: kin.aimY,
    power: kin.power,
    speedMps: kin.speedMps,
    flightTimeS: kin.flightTimeS,
    impactX: kin.impactX,
    impactY: kin.impactY,
    driftX: kin.driftX,
    dropY: kin.dropY,
    elevationDeg: kin.elevationDeg,
    yawDeg: kin.yawDeg,
    result: scoreTargetPoint(kin.impactX, kin.impactY),
  }
}

/**
 * Sample the exact analytical arrow position at time `t` seconds into flight.
 */
export function sampleArrowAtTime(
  arrow: Pick<ActiveArrow, 'launchX' | 'launchY' | 'vx' | 'vy' | 'vz' | 'windAccel' | 'totalFlightTimeS' | 'distanceM'>,
  tSeconds: number,
): { x: number; y: number; z: number } {
  const t = clamp(tSeconds, 0, arrow.totalFlightTimeS)
  return {
    x: arrow.launchX + arrow.vx * t + 0.5 * arrow.windAccel * t * t,
    y: arrow.launchY + arrow.vy * t - 0.5 * GRAVITY_UNIT * t * t,
    z: Math.min(arrow.distanceM, arrow.vz * t),
  }
}

/**
 * Launch an arrow. Returns the exact original `state` reference on invalid
 * state or invalid (non-finite / out-of-range) arguments.
 */
export function shootArrow(
  state: ArcheryState,
  power?: number,
  overrides?: ShootOverrides,
): ArcheryState {
  if (state.phase !== 'aiming' && state.phase !== 'drawing') return state
  if (state.arrowsShot >= state.totalArrows) return state

  const effectivePower =
    power !== undefined ? power : state.phase === 'drawing' ? state.drawPower : DEFAULT_POWER
  const kin = resolveLaunchKinematics(state, effectivePower, overrides)
  if (!kin) return state

  const activeArrow: ActiveArrow = {
    shotIndex: state.arrowsShot + 1,
    distanceM: state.distanceM,
    windMps: state.windEnabled ? state.windMps : 0,
    power: kin.power,
    speedMps: kin.speedMps,
    aimX: kin.aimX,
    aimY: kin.aimY,
    launchX: 0,
    launchY: 0,
    vx: kin.vx,
    vy: kin.vy,
    vz: kin.vz,
    windAccel: kin.windAccel,
    elevationDeg: kin.elevationDeg,
    yawDeg: kin.yawDeg,
    flightTimeMs: 0,
    totalFlightTimeS: kin.flightTimeS,
    x: 0,
    y: 0,
    z: 0,
    impactX: kin.impactX,
    impactY: kin.impactY,
    driftX: kin.driftX,
    dropY: kin.dropY,
    trail: [{ x: 0, y: 0, z: 0 }],
  }

  return {
    ...state,
    phase: 'flying',
    drawPower: 0,
    drawHoldMs: 0,
    activeArrow,
  }
}

function stepOnce(state: ArcheryState): ArcheryState {
  const nextElapsedMs = state.elapsedMs + FIXED_STEP_MS
  const nextTargetShakeMs = Math.max(0, state.targetShakeMs - FIXED_STEP_MS)
  const nextImpactBannerMs = Math.max(0, state.impactBannerMs - FIXED_STEP_MS)

  if (state.phase === 'finished') {
    if (nextTargetShakeMs === state.targetShakeMs && nextImpactBannerMs === state.impactBannerMs) {
      return { ...state, elapsedMs: nextElapsedMs }
    }
    return {
      ...state,
      elapsedMs: nextElapsedMs,
      targetShakeMs: nextTargetShakeMs,
      impactBannerMs: nextImpactBannerMs,
    }
  }

  if (state.phase === 'aiming') {
    const nextSwayTimeMs = state.swayTimeMs + FIXED_STEP_MS
    const sway = computeSwayOffset(nextSwayTimeMs, state.mode, state.swayEnabled, 0)
    return {
      ...state,
      elapsedMs: nextElapsedMs,
      swayTimeMs: nextSwayTimeMs,
      swayOffsetX: sway.x,
      swayOffsetY: sway.y,
      targetShakeMs: nextTargetShakeMs,
      impactBannerMs: nextImpactBannerMs,
    }
  }

  if (state.phase === 'drawing') {
    const nextSwayTimeMs = state.swayTimeMs + FIXED_STEP_MS
    const nextDrawHoldMs = state.drawHoldMs + FIXED_STEP_MS
    const drawIncrement = (MAX_POWER - MIN_POWER) * (FIXED_STEP_MS / 1000 / DRAW_FILL_SECONDS)
    const nextDrawPower = clamp(state.drawPower + drawIncrement, MIN_POWER, MAX_POWER)
    const sway = computeSwayOffset(nextSwayTimeMs, state.mode, state.swayEnabled, nextDrawHoldMs)
    return {
      ...state,
      elapsedMs: nextElapsedMs,
      swayTimeMs: nextSwayTimeMs,
      swayOffsetX: sway.x,
      swayOffsetY: sway.y,
      drawHoldMs: nextDrawHoldMs,
      drawPower: nextDrawPower,
      targetShakeMs: nextTargetShakeMs,
      impactBannerMs: nextImpactBannerMs,
    }
  }

  // phase === 'flying'
  const arrow = state.activeArrow
  if (!arrow) {
    return {
      ...state,
      phase: state.arrowsShot >= state.totalArrows ? 'finished' : 'aiming',
      elapsedMs: nextElapsedMs,
      targetShakeMs: nextTargetShakeMs,
      impactBannerMs: nextImpactBannerMs,
    }
  }

  const nextFlightTimeMs = arrow.flightTimeMs + FIXED_STEP_MS
  const tSec = nextFlightTimeMs / 1000
  const pos = sampleArrowAtTime(arrow, tSec)

  if (tSec >= arrow.totalFlightTimeS - EPS) {
    const result = scoreTargetPoint(arrow.impactX, arrow.impactY)
    const record: ShotRecord = {
      index: arrow.shotIndex,
      distanceM: arrow.distanceM,
      windMps: arrow.windMps,
      power: arrow.power,
      aimX: arrow.aimX,
      aimY: arrow.aimY,
      elevationDeg: arrow.elevationDeg,
      yawDeg: arrow.yawDeg,
      impactX: arrow.impactX,
      impactY: arrow.impactY,
      driftX: arrow.driftX,
      dropY: arrow.dropY,
      flightTimeS: arrow.totalFlightTimeS,
      score: result.score,
      ring: result.ring,
      isBullseye: result.isBullseye,
      isX: result.isX,
      isMiss: result.isMiss,
      color: result.color,
    }

    const nextArrowsShot = state.arrowsShot + 1
    const nextTotalScore = state.totalScore + result.score
    const nextXCount = state.xCount + (result.isX ? 1 : 0)
    const nextBullCount = state.bullCount + (result.isBullseye ? 1 : 0)
    const nextMissCount = state.missCount + (result.isMiss ? 1 : 0)
    const finished = nextArrowsShot >= state.totalArrows
    const nextWind = finished
      ? state.windMps
      : state.windEnabled
        ? state.windSchedule[nextArrowsShot] ?? 0
        : 0

    return {
      ...state,
      elapsedMs: nextElapsedMs,
      phase: finished ? 'finished' : 'aiming',
      arrowsShot: nextArrowsShot,
      totalScore: nextTotalScore,
      xCount: nextXCount,
      bullCount: nextBullCount,
      missCount: nextMissCount,
      windMps: nextWind,
      activeArrow: null,
      landedArrows: [...state.landedArrows, record],
      shots: [...state.shots, record],
      lastShot: record,
      rating: finished ? getRating(nextTotalScore, state.maxScore) : null,
      targetShakeMs: TARGET_SHAKE_DURATION_MS,
      impactBannerMs: IMPACT_BANNER_DURATION_MS,
    }
  }

  const nextTrail =
    arrow.trail.length >= MAX_TRAIL_POINTS
      ? [...arrow.trail.slice(arrow.trail.length - MAX_TRAIL_POINTS + 1), pos]
      : [...arrow.trail, pos]

  return {
    ...state,
    elapsedMs: nextElapsedMs,
    targetShakeMs: nextTargetShakeMs,
    impactBannerMs: nextImpactBannerMs,
    activeArrow: {
      ...arrow,
      flightTimeMs: nextFlightTimeMs,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      trail: nextTrail,
    },
  }
}

/**
 * Advance simulation by an exact integer count of fixed-timestep ticks.
 * Non-integer, negative, or non-finite step counts safely return the original state unchanged.
 */
export function stepGame(state: ArcheryState, steps = 1): ArcheryState {
  if (!Number.isInteger(steps) || steps < 0) return state
  if (steps === 0) return state
  let current = state
  for (let i = 0; i < steps; i += 1) {
    current = stepOnce(current)
  }
  return current
}

/**
 * Step a flying arrow directly until it lands (or maxSteps reached).
 * Returns the exact state if invalid maxSteps or not currently flying.
 */
export function stepUntilLanded(state: ArcheryState, maxSteps = 600): ArcheryState {
  if (!Number.isInteger(maxSteps) || maxSteps <= 0) return state
  if (state.phase !== 'flying') return state
  let current = state
  for (let i = 0; i < maxSteps && current.phase === 'flying'; i += 1) {
    current = stepOnce(current)
  }
  return current
}
