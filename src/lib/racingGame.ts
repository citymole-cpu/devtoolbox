// Pure, deterministic state machine for the Pseudo-3D Racing Game.
// Zero DOM, React, storage, or network dependencies.

export type RacingPhase = 'idle' | 'playing' | 'paused' | 'finished'

export type RacingMode = 'classic' | 'endless' | 'timeattack'

export type RacingDifficulty = 'easy' | 'normal' | 'hard'

export type TrafficVehicleType = 'sedan' | 'suv' | 'sports' | 'truck'

export type RacingFinishReason = 'crashed' | 'time_up'

export type RngFn = () => number

export type LaneIndex = 0 | 1 | 2

export interface RacingInput {
  /** Steering axis in [-1, 1]: -1 = left, 0 = straight, 1 = right */
  steer?: number
  accelerate?: boolean
  brake?: boolean
  nitro?: boolean
}

export interface TrafficVehicleSpec {
  type: TrafficVehicleType
  /** Normalized width across road coordinates (road spans [-1, 1]) */
  width: number
  /** World length in meters */
  length: number
  /** Height scale for pseudo-3D rendering */
  heightScale: number
  /** Relative speed range in m/s before difficulty/level scaling */
  minSpeed: number
  maxSpeed: number
  /** Relative spawn probability weight */
  weight: number
  /** Body color palette (no copyrighted liveries) */
  colors: readonly string[]
}

export interface TrafficCar {
  id: number
  type: TrafficVehicleType
  lane: LaneIndex
  /** Normalized horizontal center on road ([-1, 1]) */
  x: number
  /** Distance ahead of player camera in meters (0 = player plane) */
  z: number
  /** Forward speed in m/s */
  speed: number
  width: number
  length: number
  heightScale: number
  color: string
  overtaken: boolean
  nearMissed: boolean
  collided: boolean
}

export interface DifficultyConfig {
  id: RacingDifficulty
  maxSpeedMps: number
  nitroBonusMps: number
  minCruiseMps: number
  trafficSpeedScale: number
  baseSpawnIntervalMs: number
  minSpawnIntervalMs: number
  curveStrengthScale: number
  scoreScale: number
  playerAccelMps2: number
  steerRate: number
}

export interface ModeConfig {
  id: RacingMode
  initialLives: number
  timeLimitMs: number | null
  scoreScale: number
}

export type RacingEvent =
  | { kind: 'overtake'; points: number; combo: number; lane: LaneIndex }
  | { kind: 'near_miss'; points: number; combo: number; side: -1 | 1 }
  | { kind: 'crash'; remainingLives: number; x: number }
  | { kind: 'level_up'; level: number }
  | { kind: 'nitro_start' }
  | { kind: 'finish'; reason: RacingFinishReason }

export interface RacingGameState {
  phase: RacingPhase
  mode: RacingMode
  difficulty: RacingDifficulty
  /** Elapsed active play time in ms */
  elapsedMs: number
  /** Remaining time in ms for timeattack mode, else null */
  remainingMs: number | null
  /** Player horizontal position: road is [-1, 1], shoulder extends to +-MAX_PLAYER_X */
  playerX: number
  /** Smoothed visual steering angle in [-1, 1] */
  steerVisual: number
  /** Forward speed in m/s */
  playerSpeed: number
  /** Whether player is currently burning nitro */
  isNitroActive: boolean
  /** Nitro charge in [0, 100] */
  nitro: number
  /** Whether player wheels are off the asphalt */
  isOffRoad: boolean
  /** Current road curvature in [-1, 1] (negative = left bend, positive = right bend) */
  roadCurve: number
  /** Target road curvature for the active segment */
  curveTarget: number
  /** Remaining distance (meters) before next road curvature change */
  curveSegmentRemainingM: number
  /** Total distance traveled in meters */
  distanceM: number
  /** Accumulated scrolling offset for lane dashes & scenery in meters */
  trackOffsetM: number
  /** Current raw floating score (floor to integer for display) */
  scoreRaw: number
  /** Integer score for UI & ranking */
  score: number
  /** Difficulty level starting at 1 */
  level: number
  /** Current overtake/near-miss combo multiplier (1..MAX_COMBO) */
  combo: number
  /** Time remaining in ms before combo resets */
  comboTimerMs: number
  /** Best combo reached this run */
  maxCombo: number
  /** Count of clean overtakes */
  overtakes: number
  /** Count of close near-miss passes */
  nearMisses: number
  /** Count of collisions */
  crashes: number
  /** Remaining shields/lives */
  lives: number
  /** Max shields/lives for this mode */
  maxLives: number
  /** Remaining post-crash invulnerability timer in ms */
  invulnerableMs: number
  /** Active screen shake timer in ms */
  shakeMs: number
  /** Top speed recorded this run in m/s */
  topSpeedMps: number
  /** Time until next traffic spawn attempt in ms */
  spawnCooldownMs: number
  /** Next unique vehicle ID */
  nextCarId: number
  /** Active traffic vehicles sorted or kept in spawn order */
  traffic: readonly TrafficCar[]
  /** Reason the game ended, or null if still active */
  finishReason: RacingFinishReason | null
  /** Events generated during the most recent step */
  lastEvents: readonly RacingEvent[]
}

export interface CreateRacingOptions {
  mode?: RacingMode
  difficulty?: RacingDifficulty
}

export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 100

/** Normalized road bounds: asphalt spans [-ROAD_HALF_WIDTH, ROAD_HALF_WIDTH] */
export const ROAD_HALF_WIDTH = 1.0
/** Maximum lateral position before guardrail clamps the car */
export const MAX_PLAYER_X = 1.44
/** Lane centers for the 3-lane highway */
export const LANE_CENTERS: readonly [number, number, number] = [-0.66, 0, 0.66]
/** Player car collision width in normalized road coordinates */
export const PLAYER_WIDTH = 0.36
/** Player car collision length in meters */
export const PLAYER_LENGTH_M = 4.3
/** Distance ahead of camera where traffic spawns (meters) */
export const SPAWN_DISTANCE_M = 148
/** Distance behind camera where traffic is despawned (meters) */
export const DESPAWN_DISTANCE_M = -16
/** Minimum longitudinal gap required in any lane to prevent impossible 3-lane walls */
export const SAFE_WALL_GAP_M = 28
/** Distance window from player center for triggering a near-miss bonus */
export const NEAR_MISS_MARGIN_X = 0.24
/** Duration before combo resets if no new overtake occurs */
export const COMBO_TIMEOUT_MS = 5500
/** Maximum combo multiplier */
export const MAX_COMBO = 10
/** Invulnerability window after a crash in classic/timeattack mode */
export const CRASH_INVULN_MS = 1800
/** Distance interval per level increase */
export const LEVEL_DISTANCE_M = 550
/** Maximum level cap */
export const MAX_LEVEL = 15
/** Maximum simultaneous active traffic cars */
export const MAX_TRAFFIC_CARS = 12
/** Base curve centrifugal push rate */
export const CURVE_DRIFT_RATE = 0.52

export const TRAFFIC_SPECS: Record<TrafficVehicleType, TrafficVehicleSpec> = {
  sedan: {
    type: 'sedan',
    width: 0.34,
    length: 4.3,
    heightScale: 1.0,
    minSpeed: 18,
    maxSpeed: 28,
    weight: 42,
    colors: ['#3b82f6', '#10b981', '#eab308', '#a855f7', '#06b6d4', '#f97316'],
  },
  suv: {
    type: 'suv',
    width: 0.38,
    length: 4.8,
    heightScale: 1.32,
    minSpeed: 16,
    maxSpeed: 25,
    weight: 26,
    colors: ['#64748b', '#0f766e', '#d97706', '#4f46e5', '#475569'],
  },
  sports: {
    type: 'sports',
    width: 0.35,
    length: 4.2,
    heightScale: 0.84,
    minSpeed: 24,
    maxSpeed: 36,
    weight: 18,
    colors: ['#ec4899', '#14b8a6', '#f43f5e', '#8b5cf6', '#facc15'],
  },
  truck: {
    type: 'truck',
    width: 0.42,
    length: 7.4,
    heightScale: 1.9,
    minSpeed: 12,
    maxSpeed: 19,
    weight: 14,
    colors: ['#94a3b8', '#cbd5e1', '#fb923c', '#38bdf8'],
  },
}

const TRAFFIC_TYPES: readonly TrafficVehicleType[] = ['sedan', 'suv', 'sports', 'truck']

export const DIFFICULTY_CONFIGS: Record<RacingDifficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    maxSpeedMps: 58, // ~209 km/h
    nitroBonusMps: 15,
    minCruiseMps: 24, // ~86 km/h
    trafficSpeedScale: 0.88,
    baseSpawnIntervalMs: 1350,
    minSpawnIntervalMs: 680,
    curveStrengthScale: 0.65,
    scoreScale: 0.9,
    playerAccelMps2: 19,
    steerRate: 2.35,
  },
  normal: {
    id: 'normal',
    maxSpeedMps: 68, // ~245 km/h
    nitroBonusMps: 18,
    minCruiseMps: 28, // ~101 km/h
    trafficSpeedScale: 1.0,
    baseSpawnIntervalMs: 1050,
    minSpawnIntervalMs: 480,
    curveStrengthScale: 1.0,
    scoreScale: 1.0,
    playerAccelMps2: 22,
    steerRate: 2.6,
  },
  hard: {
    id: 'hard',
    maxSpeedMps: 78, // ~281 km/h
    nitroBonusMps: 20,
    minCruiseMps: 33, // ~119 km/h
    trafficSpeedScale: 1.14,
    baseSpawnIntervalMs: 820,
    minSpawnIntervalMs: 360,
    curveStrengthScale: 1.28,
    scoreScale: 1.35,
    playerAccelMps2: 25,
    steerRate: 2.9,
  },
}

export const MODE_CONFIGS: Record<RacingMode, ModeConfig> = {
  classic: {
    id: 'classic',
    initialLives: 3,
    timeLimitMs: null,
    scoreScale: 1.0,
  },
  endless: {
    id: 'endless',
    initialLives: 1,
    timeLimitMs: null,
    scoreScale: 1.25,
  },
  timeattack: {
    id: 'timeattack',
    initialLives: 3,
    timeLimitMs: 90_000,
    scoreScale: 1.1,
  },
}

const VALID_MODES: readonly RacingMode[] = ['classic', 'endless', 'timeattack']
const VALID_DIFFICULTIES: readonly RacingDifficulty[] = ['easy', 'normal', 'hard']

function isValidMode(value: unknown): value is RacingMode {
  return typeof value === 'string' && VALID_MODES.includes(value as RacingMode)
}

function isValidDifficulty(value: unknown): value is RacingDifficulty {
  return typeof value === 'string' && VALID_DIFFICULTIES.includes(value as RacingDifficulty)
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function safeRng(rng?: RngFn): number {
  const fn = typeof rng === 'function' ? rng : Math.random
  const raw = fn()
  if (!Number.isFinite(raw)) return 0.5
  if (raw < 0) return 0
  if (raw >= 1) return 0.9999999
  return raw
}

function isFiniteState(state: RacingGameState): boolean {
  return (
    Number.isFinite(state.elapsedMs) &&
    (state.remainingMs === null || Number.isFinite(state.remainingMs)) &&
    Number.isFinite(state.playerX) &&
    Number.isFinite(state.steerVisual) &&
    Number.isFinite(state.playerSpeed) &&
    Number.isFinite(state.nitro) &&
    Number.isFinite(state.roadCurve) &&
    Number.isFinite(state.curveTarget) &&
    Number.isFinite(state.curveSegmentRemainingM) &&
    Number.isFinite(state.distanceM) &&
    Number.isFinite(state.trackOffsetM) &&
    Number.isFinite(state.scoreRaw) &&
    Number.isFinite(state.score) &&
    Number.isFinite(state.level) &&
    Number.isFinite(state.combo) &&
    Number.isFinite(state.comboTimerMs) &&
    Number.isFinite(state.invulnerableMs) &&
    Number.isFinite(state.shakeMs) &&
    Number.isFinite(state.topSpeedMps) &&
    Number.isFinite(state.spawnCooldownMs) &&
    state.traffic.every(
      car =>
        Number.isFinite(car.x) &&
        Number.isFinite(car.z) &&
        Number.isFinite(car.speed) &&
        Number.isFinite(car.width) &&
        Number.isFinite(car.length)
    )
  )
}

export function getSpeedKmh(speedMps: number): number {
  if (!Number.isFinite(speedMps) || speedMps <= 0) return 0
  return Math.round(speedMps * 3.6)
}

export function getTrafficSpeedRange(
  difficulty: RacingDifficulty,
  level: number,
  type: TrafficVehicleType = 'sedan'
): { min: number; max: number } {
  const diff = DIFFICULTY_CONFIGS[difficulty]
  const spec = TRAFFIC_SPECS[type]
  const safeLevel = clamp(Math.floor(Number.isFinite(level) ? level : 1), 1, MAX_LEVEL)
  const levelScale = 1 + (safeLevel - 1) * 0.032
  return {
    min: spec.minSpeed * diff.trafficSpeedScale * levelScale,
    max: spec.maxSpeed * diff.trafficSpeedScale * levelScale,
  }
}

export function getRacingGrade(score: number, mode: RacingMode = 'classic'): 'S' | 'A' | 'B' | 'C' | 'D' {
  const safeScore = Number.isFinite(score) && score > 0 ? score : 0
  const factor = mode === 'timeattack' ? 0.85 : mode === 'endless' ? 1.15 : 1.0
  if (safeScore >= 12000 * factor) return 'S'
  if (safeScore >= 7500 * factor) return 'A'
  if (safeScore >= 4200 * factor) return 'B'
  if (safeScore >= 1800 * factor) return 'C'
  return 'D'
}

/**
 * Pure helper computing horizontal screen curve deflection at normalized depth t in [0, 1].
 * t = 0 is bottom (player), t = 1 is horizon.
 */
export function computeHorizonOffset(roadCurve: number, depthRatio: number): number {
  if (!Number.isFinite(roadCurve) || !Number.isFinite(depthRatio)) return 0
  const t = clamp(depthRatio, 0, 1)
  return roadCurve * t * t
}

/**
 * Axis-aligned collision test between player car (at z = 0) and a traffic vehicle.
 * Uses slight forgiving margin so grazing looks fair on perspective canvas.
 */
export function checkCarCollision(playerX: number, car: TrafficCar): boolean {
  if (
    !Number.isFinite(playerX) ||
    !Number.isFinite(car.x) ||
    !Number.isFinite(car.z) ||
    !Number.isFinite(car.width) ||
    !Number.isFinite(car.length)
  ) {
    return false
  }
  const halfWidthX = (PLAYER_WIDTH + car.width) * 0.44
  const dx = Math.abs(playerX - car.x)
  if (dx >= halfWidthX) return false

  // Car longitudinal body spans [car.z - car.length * 0.5, car.z + car.length * 0.5]
  // Player longitudinal body spans [-PLAYER_LENGTH_M * 0.45, PLAYER_LENGTH_M * 0.45]
  const minOverlapZ = -(PLAYER_LENGTH_M * 0.42 + car.length * 0.45)
  const maxOverlapZ = PLAYER_LENGTH_M * 0.42 + car.length * 0.45
  return car.z >= minOverlapZ && car.z <= maxOverlapZ
}

function pickVehicleType(rng?: RngFn): TrafficVehicleType {
  const totalWeight = TRAFFIC_TYPES.reduce((sum, type) => sum + TRAFFIC_SPECS[type].weight, 0)
  let roll = safeRng(rng) * totalWeight
  for (const type of TRAFFIC_TYPES) {
    roll -= TRAFFIC_SPECS[type].weight
    if (roll <= 0) return type
  }
  return 'sedan'
}

function pickSpawnLane(traffic: readonly TrafficCar[], rng?: RngFn): LaneIndex | null {
  const blocked = new Set<LaneIndex>()
  for (const car of traffic) {
    // Only block lanes that currently have a car near the spawn window
    if (car.z >= SPAWN_DISTANCE_M - SAFE_WALL_GAP_M) {
      blocked.add(car.lane)
    }
  }
  // Never fill all 3 lanes in the same longitudinal band (anti-wall guarantee)
  if (blocked.size >= 2) return null

  const available: LaneIndex[] = ([0, 1, 2] as const).filter(lane => !blocked.has(lane))
  if (available.length === 0) return null
  const idx = Math.floor(safeRng(rng) * available.length)
  return available[clamp(idx, 0, available.length - 1)]
}

export function spawnTrafficCar(
  state: RacingGameState,
  rng?: RngFn,
  forcedLane?: LaneIndex,
  forcedType?: TrafficVehicleType,
  forcedZ?: number
): TrafficCar | null {
  const lane = forcedLane ?? pickSpawnLane(state.traffic, rng)
  if (lane === null) return null

  const type = forcedType ?? pickVehicleType(rng)
  const spec = TRAFFIC_SPECS[type]
  const speedRange = getTrafficSpeedRange(state.difficulty, state.level, type)
  const speed = speedRange.min + safeRng(rng) * (speedRange.max - speedRange.min)
  const colorIdx = Math.floor(safeRng(rng) * spec.colors.length)
  const color = spec.colors[clamp(colorIdx, 0, spec.colors.length - 1)]
  const z = forcedZ !== undefined && Number.isFinite(forcedZ) ? forcedZ : SPAWN_DISTANCE_M

  return {
    id: state.nextCarId,
    type,
    lane,
    x: LANE_CENTERS[lane],
    z,
    speed,
    width: spec.width,
    length: spec.length,
    heightScale: spec.heightScale,
    color,
    overtaken: false,
    nearMissed: false,
    collided: false,
  }
}

export function createRacingGame(options?: CreateRacingOptions): RacingGameState {
  const mode: RacingMode = isValidMode(options?.mode) ? options.mode : 'classic'
  const difficulty: RacingDifficulty = isValidDifficulty(options?.difficulty) ? options.difficulty : 'normal'
  const modeCfg = MODE_CONFIGS[mode]
  const diffCfg = DIFFICULTY_CONFIGS[difficulty]

  return {
    phase: 'idle',
    mode,
    difficulty,
    elapsedMs: 0,
    remainingMs: modeCfg.timeLimitMs,
    playerX: 0,
    steerVisual: 0,
    playerSpeed: diffCfg.minCruiseMps,
    isNitroActive: false,
    nitro: 60,
    isOffRoad: false,
    roadCurve: 0,
    curveTarget: 0,
    curveSegmentRemainingM: 220,
    distanceM: 0,
    trackOffsetM: 0,
    scoreRaw: 0,
    score: 0,
    level: 1,
    combo: 1,
    comboTimerMs: 0,
    maxCombo: 1,
    overtakes: 0,
    nearMisses: 0,
    crashes: 0,
    lives: modeCfg.initialLives,
    maxLives: modeCfg.initialLives,
    invulnerableMs: 0,
    shakeMs: 0,
    topSpeedMps: diffCfg.minCruiseMps,
    spawnCooldownMs: 650,
    nextCarId: 1,
    traffic: [],
    finishReason: null,
    lastEvents: [],
  }
}

export function setRacingMode(state: RacingGameState, mode: RacingMode): RacingGameState {
  if (!isValidMode(mode)) return state
  if (state.phase === 'playing' || state.phase === 'paused') return state
  if (state.mode === mode && state.phase === 'idle') return state
  return createRacingGame({ mode, difficulty: state.difficulty })
}

export function setRacingDifficulty(state: RacingGameState, difficulty: RacingDifficulty): RacingGameState {
  if (!isValidDifficulty(difficulty)) return state
  if (state.phase === 'playing' || state.phase === 'paused') return state
  if (state.difficulty === difficulty && state.phase === 'idle') return state
  return createRacingGame({ mode: state.mode, difficulty })
}

export function startRacingGame(state: RacingGameState, rng?: RngFn): RacingGameState {
  if (state.phase === 'playing') return state
  const fresh = createRacingGame({ mode: state.mode, difficulty: state.difficulty })
  const firstLane = Math.floor(safeRng(rng) * 3) as LaneIndex
  const openingCar = spawnTrafficCar(fresh, rng, firstLane, 'sedan', 96)
  const secondLane = ((firstLane + 1 + Math.floor(safeRng(rng) * 2)) % 3) as LaneIndex
  const secondBase: RacingGameState = openingCar
    ? { ...fresh, traffic: [openingCar], nextCarId: fresh.nextCarId + 1 }
    : fresh
  const secondCar = spawnTrafficCar(secondBase, rng, secondLane, 'suv', 132)

  return {
    ...fresh,
    phase: 'playing',
    traffic: openingCar && secondCar ? [openingCar, secondCar] : openingCar ? [openingCar] : [],
    nextCarId: openingCar && secondCar ? fresh.nextCarId + 2 : openingCar ? fresh.nextCarId + 1 : fresh.nextCarId,
    spawnCooldownMs: 900,
    lastEvents: [],
  }
}

export function pauseRacingGame(state: RacingGameState): RacingGameState {
  if (state.phase !== 'playing') return state
  return { ...state, phase: 'paused', lastEvents: [] }
}

export function resumeRacingGame(state: RacingGameState): RacingGameState {
  if (state.phase !== 'paused') return state
  return { ...state, phase: 'playing', lastEvents: [] }
}

export function togglePauseRacingGame(state: RacingGameState): RacingGameState {
  if (state.phase === 'playing') return pauseRacingGame(state)
  if (state.phase === 'paused') return resumeRacingGame(state)
  return state
}

export function resetRacingGame(state: RacingGameState): RacingGameState {
  return createRacingGame({ mode: state.mode, difficulty: state.difficulty })
}

export function stepRacingGame(
  state: RacingGameState,
  dtMs: number,
  input: RacingInput = {},
  rng?: RngFn
): RacingGameState {
  // Reject non-integer, zero, negative, or excessively large timesteps
  if (!Number.isInteger(dtMs) || dtMs <= 0 || dtMs > MAX_STEP_MS) {
    return state
  }
  // Ignore ticks when not actively playing
  if (state.phase !== 'playing') {
    return state
  }
  // Guard against corrupted non-finite numeric state
  if (!isFiniteState(state)) {
    return state
  }
  // Guard against non-finite steering input
  if (input.steer !== undefined && !Number.isFinite(input.steer)) {
    return state
  }

  const dt = dtMs / 1000
  const diff = DIFFICULTY_CONFIGS[state.difficulty]
  const modeCfg = MODE_CONFIGS[state.mode]
  const events: RacingEvent[] = []

  const rawSteer = input.steer !== undefined ? clamp(input.steer, -1, 1) : 0
  const accelerate = Boolean(input.accelerate)
  const brake = Boolean(input.brake)
  const wantsNitro = Boolean(input.nitro)

  // Nitro consumption & recharge
  let nitro = state.nitro
  let isNitroActive = false
  if (wantsNitro && !brake && nitro >= (state.isNitroActive ? 1 : 10)) {
    isNitroActive = true
    nitro = Math.max(0, nitro - 34 * dt)
    if (!state.isNitroActive) {
      events.push({ kind: 'nitro_start' })
    }
  } else {
    nitro = Math.min(100, nitro + (state.playerSpeed >= diff.maxSpeedMps * 0.65 ? 5.5 : 3.2) * dt)
  }

  // Speed dynamics
  const levelBoost = (state.level - 1) * 1.4
  const roadMaxSpeed = diff.maxSpeedMps + levelBoost + (isNitroActive ? diff.nitroBonusMps : 0)
  const targetMax = state.isOffRoad ? roadMaxSpeed * 0.62 : roadMaxSpeed
  const cruiseSpeed = diff.minCruiseMps + (state.level - 1) * 0.9

  let playerSpeed = state.playerSpeed
  if (isNitroActive) {
    playerSpeed += diff.playerAccelMps2 * 1.8 * dt
  } else if (accelerate && !brake) {
    playerSpeed += diff.playerAccelMps2 * dt
  } else if (brake && !accelerate) {
    playerSpeed -= diff.playerAccelMps2 * 1.75 * dt
  } else {
    // Gently drift toward natural highway cruise speed
    const cruiseTarget = Math.max(cruiseSpeed, targetMax * 0.64)
    if (playerSpeed < cruiseTarget) {
      playerSpeed += diff.playerAccelMps2 * 0.65 * dt
    } else if (playerSpeed > cruiseTarget) {
      playerSpeed -= diff.playerAccelMps2 * 0.45 * dt
    }
  }

  if (state.isOffRoad && playerSpeed > targetMax) {
    playerSpeed -= diff.playerAccelMps2 * 1.3 * dt
  }
  playerSpeed = clamp(playerSpeed, diff.minCruiseMps * 0.55, targetMax)

  // Steering + curve centrifugal drift
  const speedRatio = clamp(playerSpeed / diff.maxSpeedMps, 0.25, 1.35)
  const steerDelta = rawSteer * diff.steerRate * clamp(0.75 + speedRatio * 0.35, 0.75, 1.2) * dt
  const driftDelta = -state.roadCurve * speedRatio * speedRatio * CURVE_DRIFT_RATE * diff.curveStrengthScale * dt
  const playerX = clamp(state.playerX + steerDelta + driftDelta, -MAX_PLAYER_X, MAX_PLAYER_X)
  const steerVisual = state.steerVisual + (rawSteer - state.steerVisual) * Math.min(1, dt * 11)
  const isOffRoad = Math.abs(playerX) > ROAD_HALF_WIDTH

  // Road distance & curvature progression
  const distDelta = playerSpeed * dt
  const distanceM = state.distanceM + distDelta
  const trackOffsetM = state.trackOffsetM + distDelta
  const topSpeedMps = Math.max(state.topSpeedMps, playerSpeed)

  let curveSegmentRemainingM = state.curveSegmentRemainingM - distDelta
  let curveTarget = state.curveTarget
  if (curveSegmentRemainingM <= 0) {
    const roll = safeRng(rng)
    const maxCurve = Math.min(1.0, (0.45 + (state.level - 1) * 0.045) * diff.curveStrengthScale)
    if (roll < 0.3) {
      curveTarget = 0
    } else if (roll < 0.65) {
      curveTarget = -(0.3 + safeRng(rng) * (maxCurve - 0.25))
    } else {
      curveTarget = 0.3 + safeRng(rng) * (maxCurve - 0.25)
    }
    curveTarget = clamp(curveTarget, -1, 1)
    curveSegmentRemainingM = 200 + safeRng(rng) * 260
  }
  const roadCurve = clamp(state.roadCurve + (curveTarget - state.roadCurve) * Math.min(1, dt * 1.45), -1, 1)

  // Level up check
  const nextLevel = clamp(1 + Math.floor(distanceM / LEVEL_DISTANCE_M), 1, MAX_LEVEL)
  if (nextLevel > state.level) {
    events.push({ kind: 'level_up', level: nextLevel })
  }

  // Timers
  const elapsedMs = state.elapsedMs + dtMs
  const remainingMs = state.remainingMs !== null ? Math.max(0, state.remainingMs - dtMs) : null
  let invulnerableMs = Math.max(0, state.invulnerableMs - dtMs)
  let shakeMs = Math.max(0, state.shakeMs - dtMs)

  let combo = state.combo
  let comboTimerMs = state.comboTimerMs
  if (combo > 1) {
    comboTimerMs -= dtMs
    if (comboTimerMs <= 0) {
      combo = 1
      comboTimerMs = 0
    }
  }
  let maxCombo = state.maxCombo
  let overtakes = state.overtakes
  let nearMisses = state.nearMisses
  let crashes = state.crashes
  let lives = state.lives
  let finishReason: RacingFinishReason | null = null

  // Distance score (rewards faster driving and nitro)
  const speedBonusMult = 0.8 + clamp(playerSpeed / diff.maxSpeedMps, 0, 1.3) * 0.65
  let scoreRaw = state.scoreRaw + distDelta * 0.55 * speedBonusMult * diff.scoreScale * modeCfg.scoreScale

  // Move traffic & resolve collisions/overtakes
  const nextTraffic: TrafficCar[] = []
  let speedAfterCollision = playerSpeed

  for (const car of state.traffic) {
    const relSpeed = playerSpeed - car.speed
    const nextZ = car.z - relSpeed * dt
    let overtaken = car.overtaken
    let nearMissed = car.nearMissed
    let collided = car.collided

    const updatedCar: TrafficCar = {
      ...car,
      z: nextZ,
      overtaken,
      nearMissed,
      collided,
    }

    // Collision detection (only when not invulnerable and not already collided with this car)
    if (!collided && invulnerableMs <= 0 && checkCarCollision(playerX, updatedCar)) {
      updatedCar.collided = true
      collided = true
      crashes += 1
      combo = 1
      comboTimerMs = 0
      shakeMs = 420
      invulnerableMs = CRASH_INVULN_MS
      lives = Math.max(0, lives - 1)
      speedAfterCollision = Math.max(diff.minCruiseMps * 0.55, speedAfterCollision * 0.48)
      isNitroActive = false
      events.push({ kind: 'crash', remainingLives: lives, x: playerX })

      if (lives <= 0) {
        finishReason = 'crashed'
      }
    }

    // Overtake & near-miss check once car clears player's tail
    if (!overtaken && !collided && nextZ < -(PLAYER_LENGTH_M * 0.5)) {
      updatedCar.overtaken = true
      overtaken = true
      overtakes += 1
      combo = Math.min(MAX_COMBO, combo + 1)
      comboTimerMs = COMBO_TIMEOUT_MS
      maxCombo = Math.max(maxCombo, combo)

      const overtakePts = Math.round(100 * combo * diff.scoreScale * modeCfg.scoreScale)
      scoreRaw += overtakePts
      nitro = Math.min(100, nitro + 8)
      events.push({ kind: 'overtake', points: overtakePts, combo, lane: car.lane })

      // Near miss bonus when passing close laterally without colliding
      const minCollisionX = (PLAYER_WIDTH + car.width) * 0.44
      const dx = Math.abs(playerX - car.x)
      if (!nearMissed && dx >= minCollisionX && dx <= minCollisionX + NEAR_MISS_MARGIN_X) {
        updatedCar.nearMissed = true
        nearMisses += 1
        const nearMissPts = Math.round(150 * combo * diff.scoreScale * modeCfg.scoreScale)
        scoreRaw += nearMissPts
        nitro = Math.min(100, nitro + 14)
        events.push({
          kind: 'near_miss',
          points: nearMissPts,
          combo,
          side: playerX >= car.x ? 1 : -1,
        })
      }
    }

    if (nextZ >= DESPAWN_DISTANCE_M) {
      nextTraffic.push(updatedCar)
    }
  }

  // Spawn new traffic vehicles (with anti-wall guarantee)
  let spawnCooldownMs = state.spawnCooldownMs - dtMs
  let nextCarId = state.nextCarId
  if (finishReason === null && spawnCooldownMs <= 0 && nextTraffic.length < MAX_TRAFFIC_CARS) {
    const tempState: RacingGameState = {
      ...state,
      level: nextLevel,
      traffic: nextTraffic,
      nextCarId,
    }
    const spawned = spawnTrafficCar(tempState, rng)
    if (spawned) {
      nextTraffic.push(spawned)
      nextCarId += 1
      const progressFactor = clamp((nextLevel - 1) / (MAX_LEVEL - 1), 0, 1)
      const interval =
        diff.baseSpawnIntervalMs - (diff.baseSpawnIntervalMs - diff.minSpawnIntervalMs) * progressFactor
      const jitter = 0.8 + safeRng(rng) * 0.42
      spawnCooldownMs = Math.max(diff.minSpawnIntervalMs * 0.85, Math.round(interval * jitter))
    } else {
      spawnCooldownMs = 240
    }
  }

  // Check time attack expiration
  if (finishReason === null && remainingMs !== null && remainingMs <= 0) {
    finishReason = 'time_up'
  }

  if (finishReason !== null) {
    events.push({ kind: 'finish', reason: finishReason })
  }

  return {
    ...state,
    phase: finishReason !== null ? 'finished' : 'playing',
    elapsedMs,
    remainingMs,
    playerX,
    steerVisual,
    playerSpeed: speedAfterCollision,
    isNitroActive,
    nitro,
    isOffRoad,
    roadCurve,
    curveTarget,
    curveSegmentRemainingM,
    distanceM,
    trackOffsetM,
    scoreRaw,
    score: Math.floor(scoreRaw),
    level: nextLevel,
    combo,
    comboTimerMs,
    maxCombo,
    overtakes,
    nearMisses,
    crashes,
    lives,
    invulnerableMs,
    shakeMs,
    topSpeedMps,
    spawnCooldownMs,
    nextCarId,
    traffic: nextTraffic,
    finishReason,
    lastEvents: events,
  }
}
