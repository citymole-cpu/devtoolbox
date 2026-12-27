// Pure, deterministic state machine for Fishing Game.
// Zero DOM, React, storage, or network dependencies.

export type FishingPhase =
  | 'idle'
  | 'ready'
  | 'charging'
  | 'casting'
  | 'waiting'
  | 'bite'
  | 'reeling'
  | 'feedback'
  | 'paused'
  | 'finished'

export type FishingDifficulty = 'relaxed' | 'normal' | 'pro'

export type FishingMode = 'sprint60' | 'classic90' | 'zen120'

export type FishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type FishSpeciesId =
  | 'crucian'
  | 'perch'
  | 'bass'
  | 'trout'
  | 'koi'
  | 'catfish'
  | 'pike'
  | 'moonfish'

export type FishFightState = 'calm' | 'pulling' | 'thrashing'

export type FeedbackKind = 'caught' | 'early' | 'late' | 'snapped' | 'escaped'

export type RngFn = () => number

export interface FishSpecies {
  id: FishSpeciesId
  rarity: FishRarity
  weight: number
  points: number
  minKg: number
  maxKg: number
  minDepth: number
  maxDepth: number
  minZoneX: number
  maxZoneX: number
  baseSpeed: number
  fightPower: number
  biteWindowMs: number
  sizePx: number
  bodyColor: string
  bellyColor: string
  finColor: string
  accentColor: string
}

export interface FishEntity {
  uid: number
  speciesId: FishSpeciesId
  /** Normalized horizontal coordinate in [0.16, 0.98] */
  x: number
  /** Normalized water depth in [0.12, 0.92] (0 = surface, 1 = bed) */
  y: number
  /** Horizontal swim direction: 1 = right, -1 = left */
  dir: 1 | -1
  speed: number
  /** Estimated weight in kg */
  weightKg: number
  /** Swim phase in radians for tail/fin animation */
  swimPhase: number
  /** Behavior state on the lake */
  mood: 'patrol' | 'curious' | 'biting' | 'hooked' | 'flee'
}

export interface CatchRecord {
  uid: number
  speciesId: FishSpeciesId
  rarity: FishRarity
  weightKg: number
  basePoints: number
  bonusPoints: number
  totalPoints: number
  combo: number
  caughtAtRemainingMs: number
}

export interface DifficultyConfig {
  id: FishingDifficulty
  biteWindowScale: number
  biteChanceScale: number
  tensionRiseScale: number
  tensionDropScale: number
  reelProgressScale: number
  fishPullScale: number
  scoreScale: number
}

export interface ModeConfig {
  id: FishingMode
  durationMs: number
  targetScore: number
}

export interface FeedbackInfo {
  kind: FeedbackKind
  speciesId: FishSpeciesId | null
  rarity: FishRarity | null
  weightKg: number
  points: number
  combo: number
  remainingMs: number
  durationMs: number
}

export interface BobberState {
  /** Normalized X coordinate on lake */
  x: number
  /** Normalized vertical position relative to water surface: < 0 airborne, 0 surface, > 0 submerged */
  y: number
  startX: number
  targetX: number
  castElapsedMs: number
  castDurationMs: number
  /** Vertical bobbing wave offset in radians */
  bobPhase: number
  /** Submerged depth while biting/reeling */
  sinkDepth: number
}

export interface ReelState {
  fishUid: number
  speciesId: FishSpeciesId
  rarity: FishRarity
  weightKg: number
  /** 0..100 progress toward landing the fish */
  progress: number
  /** 0..100 fishing line tension; reaching 100 snaps the line */
  tension: number
  /** Current fish fight state */
  fightState: FishFightState
  /** Remaining ms in current fight state */
  fightTimerMs: number
  /** True while player holds reel button / key */
  isReeling: boolean
  /** Accumulated ms spent in danger zone (tension >= 80) */
  dangerMs: number
}

export interface FishingGameState {
  phase: FishingPhase
  pausedFromPhase: Exclude<FishingPhase, 'paused' | 'finished'> | null
  mode: FishingMode
  difficulty: FishingDifficulty
  durationMs: number
  remainingMs: number
  score: number
  combo: number
  maxCombo: number
  casts: number
  earlyHooks: number
  lateMisses: number
  snappedCount: number
  escapedCount: number
  totalWeightKg: number
  /** Active fish entities swimming in the lake */
  fish: FishEntity[]
  nextFishUid: number
  /** Cast charging power 0..1 and oscillation direction */
  chargePower: number
  chargeDir: 1 | -1
  /** Last finalized cast power 0..1 */
  lastCastPower: number
  /** Bobber physics */
  bobber: BobberState
  /** Elapsed ms waiting on the water since landing */
  waitElapsedMs: number
  /** Accumulated ms before next bite roll */
  biteCheckCooldownMs: number
  /** Currently biting fish UID (when phase === 'bite') */
  bitingFishUid: number | null
  biteRemainingMs: number
  biteDurationMs: number
  /** Active reel battle state (when phase === 'reeling') */
  reel: ReelState | null
  /** Last feedback banner info (when phase === 'feedback') */
  feedback: FeedbackInfo | null
  /** Caught fish history (most recent last) */
  catches: CatchRecord[]
  /** Best single catch by weightKg */
  bestCatch: CatchRecord | null
  /** Ambient elapsed time in ms for water/fish animations */
  elapsedMs: number
  /** Monotonic event sequence for UI SFX triggers */
  eventSeq: number
  lastEvent:
    | 'none'
    | 'cast'
    | 'splash'
    | 'bite'
    | 'hook'
    | 'caught'
    | 'early'
    | 'late'
    | 'snapped'
    | 'escaped'
    | 'finish'
}

export const FIXED_STEP_MS = 16
export const MAX_SUBSTEP_MS = 50
export const MAX_FISH_COUNT = 10
export const CAST_MIN_X = 0.24
export const CAST_MAX_X = 0.92
export const ROD_TIP_X = 0.14
export const CHARGE_SPEED_PER_SEC = 1.15
export const FEEDBACK_CAUGHT_MS = 1200
export const FEEDBACK_MISS_MS = 850
export const BITE_CHECK_INTERVAL_MS = 450
export const DEFAULT_LAKE_MIN_X = 0.18
export const DEFAULT_LAKE_MAX_X = 0.96

export const MODE_CONFIGS: Record<FishingMode, ModeConfig> = {
  sprint60: { id: 'sprint60', durationMs: 60_000, targetScore: 1200 },
  classic90: { id: 'classic90', durationMs: 90_000, targetScore: 2000 },
  zen120: { id: 'zen120', durationMs: 120_000, targetScore: 2800 },
}

export const DIFFICULTY_CONFIGS: Record<FishingDifficulty, DifficultyConfig> = {
  relaxed: {
    id: 'relaxed',
    biteWindowScale: 1.35,
    biteChanceScale: 1.25,
    tensionRiseScale: 0.78,
    tensionDropScale: 1.2,
    reelProgressScale: 1.18,
    fishPullScale: 0.78,
    scoreScale: 0.85,
  },
  normal: {
    id: 'normal',
    biteWindowScale: 1.0,
    biteChanceScale: 1.0,
    tensionRiseScale: 1.0,
    tensionDropScale: 1.0,
    reelProgressScale: 1.0,
    fishPullScale: 1.0,
    scoreScale: 1.0,
  },
  pro: {
    id: 'pro',
    biteWindowScale: 0.74,
    biteChanceScale: 0.92,
    tensionRiseScale: 1.28,
    tensionDropScale: 0.88,
    reelProgressScale: 0.9,
    fishPullScale: 1.25,
    scoreScale: 1.3,
  },
}

export const FISH_SPECIES: FishSpecies[] = [
  {
    id: 'crucian',
    rarity: 'common',
    weight: 28,
    points: 100,
    minKg: 0.3,
    maxKg: 1.2,
    minDepth: 0.16,
    maxDepth: 0.45,
    minZoneX: 0.2,
    maxZoneX: 0.72,
    baseSpeed: 0.065,
    fightPower: 0.72,
    biteWindowMs: 1900,
    sizePx: 30,
    bodyColor: '#9fb4b0',
    bellyColor: '#e2ece9',
    finColor: '#758f8a',
    accentColor: '#c8d6d3',
  },
  {
    id: 'perch',
    rarity: 'common',
    weight: 22,
    points: 140,
    minKg: 0.5,
    maxKg: 1.9,
    minDepth: 0.22,
    maxDepth: 0.55,
    minZoneX: 0.24,
    maxZoneX: 0.82,
    baseSpeed: 0.075,
    fightPower: 0.84,
    biteWindowMs: 1750,
    sizePx: 34,
    bodyColor: '#d2b454',
    bellyColor: '#f6ecc4',
    finColor: '#c86f38',
    accentColor: '#58643a',
  },
  {
    id: 'bass',
    rarity: 'uncommon',
    weight: 16,
    points: 220,
    minKg: 0.9,
    maxKg: 3.6,
    minDepth: 0.3,
    maxDepth: 0.68,
    minZoneX: 0.32,
    maxZoneX: 0.9,
    baseSpeed: 0.088,
    fightPower: 1.0,
    biteWindowMs: 1550,
    sizePx: 40,
    bodyColor: '#4e7c59',
    bellyColor: '#dbe9dc',
    finColor: '#36583e',
    accentColor: '#2c4632',
  },
  {
    id: 'trout',
    rarity: 'uncommon',
    weight: 14,
    points: 260,
    minKg: 1.1,
    maxKg: 4.2,
    minDepth: 0.26,
    maxDepth: 0.62,
    minZoneX: 0.34,
    maxZoneX: 0.92,
    baseSpeed: 0.1,
    fightPower: 1.08,
    biteWindowMs: 1450,
    sizePx: 42,
    bodyColor: '#5f8f99',
    bellyColor: '#f4edf0',
    finColor: '#88687a',
    accentColor: '#e07a9a',
  },
  {
    id: 'koi',
    rarity: 'rare',
    weight: 7,
    points: 420,
    minKg: 1.6,
    maxKg: 5.5,
    minDepth: 0.38,
    maxDepth: 0.78,
    minZoneX: 0.42,
    maxZoneX: 0.94,
    baseSpeed: 0.072,
    fightPower: 1.18,
    biteWindowMs: 1350,
    sizePx: 46,
    bodyColor: '#f4f1ea',
    bellyColor: '#fffdf8',
    finColor: '#f5a14c',
    accentColor: '#e04f32',
  },
  {
    id: 'catfish',
    rarity: 'rare',
    weight: 6,
    points: 380,
    minKg: 2.2,
    maxKg: 8.5,
    minDepth: 0.62,
    maxDepth: 0.9,
    minZoneX: 0.38,
    maxZoneX: 0.94,
    baseSpeed: 0.056,
    fightPower: 1.32,
    biteWindowMs: 1500,
    sizePx: 50,
    bodyColor: '#4c5966',
    bellyColor: '#b7c0c8',
    finColor: '#36414b',
    accentColor: '#6d7b8a',
  },
  {
    id: 'pike',
    rarity: 'epic',
    weight: 4.5,
    points: 560,
    minKg: 3.2,
    maxKg: 10.2,
    minDepth: 0.45,
    maxDepth: 0.84,
    minZoneX: 0.52,
    maxZoneX: 0.96,
    baseSpeed: 0.112,
    fightPower: 1.44,
    biteWindowMs: 1200,
    sizePx: 54,
    bodyColor: '#3f6d5e',
    bellyColor: '#d9e6df',
    finColor: '#9c6844',
    accentColor: '#d6e38f',
  },
  {
    id: 'moonfish',
    rarity: 'legendary',
    weight: 2.5,
    points: 900,
    minKg: 4.8,
    maxKg: 12.0,
    minDepth: 0.52,
    maxDepth: 0.88,
    minZoneX: 0.62,
    maxZoneX: 0.96,
    baseSpeed: 0.095,
    fightPower: 1.62,
    biteWindowMs: 1100,
    sizePx: 58,
    bodyColor: '#5c7ce6',
    bellyColor: '#e8efff',
    finColor: '#a8d1ff',
    accentColor: '#ffd466',
  },
]

const SPECIES_MAP: Record<FishSpeciesId, FishSpecies> = FISH_SPECIES.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<FishSpeciesId, FishSpecies>,
)

export function getSpeciesById(id: FishSpeciesId): FishSpecies {
  return SPECIES_MAP[id]
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

export function safeRng(rng?: RngFn): number {
  if (typeof rng !== 'function') return Math.random()
  try {
    const v = rng()
    if (!Number.isFinite(v)) return 0.5
    if (v <= 0) return 0
    if (v >= 1) return 0.999999999
    return v
  } catch {
    return 0.5
  }
}

export function roundTo2(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100) / 100
}

export function isValidMode(mode: unknown): mode is FishingMode {
  return mode === 'sprint60' || mode === 'classic90' || mode === 'zen120'
}

export function isValidDifficulty(difficulty: unknown): difficulty is FishingDifficulty {
  return difficulty === 'relaxed' || difficulty === 'normal' || difficulty === 'pro'
}

export function pickSpeciesForZone(castX: number, rng?: RngFn): FishSpecies {
  const normalizedZone = clamp((castX - CAST_MIN_X) / (CAST_MAX_X - CAST_MIN_X), 0, 1)
  const weighted = FISH_SPECIES.map(sp => {
    // Slightly boost rarer fish further from the bank
    const rarityBoost =
      sp.rarity === 'legendary'
        ? 0.4 + normalizedZone * 2.2
        : sp.rarity === 'epic'
          ? 0.5 + normalizedZone * 1.6
          : sp.rarity === 'rare'
            ? 0.7 + normalizedZone * 1.1
            : sp.rarity === 'uncommon'
              ? 0.9 + normalizedZone * 0.4
              : 1.2 - normalizedZone * 0.4
    return {
      species: sp,
      w: Math.max(0.1, sp.weight * rarityBoost),
    }
  })

  const total = weighted.reduce((sum, entry) => sum + entry.w, 0)
  let roll = safeRng(rng) * total
  for (const entry of weighted) {
    roll -= entry.w
    if (roll <= 0) return entry.species
  }
  return weighted[0].species
}

export function pickFishEntity(uid: number, rng?: RngFn): FishEntity {
  const rollZone = safeRng(rng)
  const targetX = CAST_MIN_X + rollZone * (CAST_MAX_X - CAST_MIN_X)
  const sp = pickSpeciesForZone(targetX, rng)
  const spanX = sp.maxZoneX - sp.minZoneX
  const x = clamp(sp.minZoneX + safeRng(rng) * spanX, DEFAULT_LAKE_MIN_X, DEFAULT_LAKE_MAX_X)
  const y = clamp(
    sp.minDepth + safeRng(rng) * (sp.maxDepth - sp.minDepth),
    0.14,
    0.9,
  )
  const dir: 1 | -1 = safeRng(rng) < 0.5 ? 1 : -1
  const speedJitter = 0.8 + safeRng(rng) * 0.45
  const weightKg = roundTo2(sp.minKg + safeRng(rng) * (sp.maxKg - sp.minKg))
  return {
    uid,
    speciesId: sp.id,
    x,
    y,
    dir,
    speed: sp.baseSpeed * speedJitter,
    weightKg,
    swimPhase: safeRng(rng) * Math.PI * 2,
    mood: 'patrol',
  }
}

export function populateLakeFish(startUid: number, count: number, rng?: RngFn): {
  fish: FishEntity[]
  nextUid: number
} {
  const safeCount = Number.isInteger(count) && count > 0 ? Math.min(count, 20) : MAX_FISH_COUNT
  const fish: FishEntity[] = []
  let uid = startUid
  for (let i = 0; i < safeCount; i++) {
    fish.push(pickFishEntity(uid, rng))
    uid += 1
  }
  return { fish, nextUid: uid }
}

export function createBobber(x: number = ROD_TIP_X): BobberState {
  const clampedX = clamp(x, 0, 1)
  return {
    x: clampedX,
    y: 0,
    startX: clampedX,
    targetX: clampedX,
    castElapsedMs: 0,
    castDurationMs: 500,
    bobPhase: 0,
    sinkDepth: 0,
  }
}

export function calculateLandingX(power: number): number {
  const p = clamp(power, 0, 1)
  return clamp(CAST_MIN_X + p * (CAST_MAX_X - CAST_MIN_X), CAST_MIN_X, CAST_MAX_X)
}

export function getComboMultiplier(combo: number): number {
  if (!Number.isFinite(combo) || combo <= 1) return 1
  return roundTo2(Math.min(2.5, 1 + (Math.floor(combo) - 1) * 0.25))
}

export function calculateCatchPoints(
  speciesId: FishSpeciesId,
  weightKg: number,
  combo: number,
  difficulty: FishingDifficulty,
): { basePoints: number; bonusPoints: number; totalPoints: number } {
  const sp = getSpeciesById(speciesId)
  const diff = DIFFICULTY_CONFIGS[difficulty]
  const ratio =
    sp.maxKg > sp.minKg ? clamp((weightKg - sp.minKg) / (sp.maxKg - sp.minKg), 0, 1) : 0
  const weightMultiplier = 1 + ratio * 0.5
  const basePoints = Math.round(sp.points * weightMultiplier * diff.scoreScale)
  const comboMult = getComboMultiplier(combo)
  const totalPoints = Math.round(basePoints * comboMult)
  return {
    basePoints,
    bonusPoints: Math.max(0, totalPoints - basePoints),
    totalPoints,
  }
}

export function createFishingGame(
  options?: {
    mode?: FishingMode
    difficulty?: FishingDifficulty
    startImmediately?: boolean
  },
  rng?: RngFn,
): FishingGameState {
  const mode: FishingMode = isValidMode(options?.mode) ? options.mode : 'classic90'
  const difficulty: FishingDifficulty = isValidDifficulty(options?.difficulty)
    ? options.difficulty
    : 'normal'
  const durationMs = MODE_CONFIGS[mode].durationMs
  const { fish, nextUid } = populateLakeFish(1, MAX_FISH_COUNT, rng)
  return {
    phase: options?.startImmediately ? 'ready' : 'idle',
    pausedFromPhase: null,
    mode,
    difficulty,
    durationMs,
    remainingMs: durationMs,
    score: 0,
    combo: 0,
    maxCombo: 0,
    casts: 0,
    earlyHooks: 0,
    lateMisses: 0,
    snappedCount: 0,
    escapedCount: 0,
    totalWeightKg: 0,
    fish,
    nextFishUid: nextUid,
    chargePower: 0,
    chargeDir: 1,
    lastCastPower: 0,
    bobber: createBobber(ROD_TIP_X),
    waitElapsedMs: 0,
    biteCheckCooldownMs: BITE_CHECK_INTERVAL_MS,
    bitingFishUid: null,
    biteRemainingMs: 0,
    biteDurationMs: 0,
    reel: null,
    feedback: null,
    catches: [],
    bestCatch: null,
    elapsedMs: 0,
    eventSeq: 0,
    lastEvent: 'none',
  }
}

export function setFishingMode(
  state: FishingGameState,
  mode: FishingMode,
  rng?: RngFn,
): FishingGameState {
  if (!isValidMode(mode)) return state
  if (state.mode === mode) return state
  if (state.phase === 'idle' || state.phase === 'finished') {
    return createFishingGame({ mode, difficulty: state.difficulty, startImmediately: false }, rng)
  }
  return state
}

export function setFishingDifficulty(
  state: FishingGameState,
  difficulty: FishingDifficulty,
  rng?: RngFn,
): FishingGameState {
  if (!isValidDifficulty(difficulty)) return state
  if (state.difficulty === difficulty) return state
  if (state.phase === 'idle' || state.phase === 'finished') {
    return createFishingGame({ mode: state.mode, difficulty, startImmediately: false }, rng)
  }
  return state
}

export function startFishingGame(state: FishingGameState, rng?: RngFn): FishingGameState {
  if (state.phase === 'finished') {
    return createFishingGame(
      { mode: state.mode, difficulty: state.difficulty, startImmediately: true },
      rng,
    )
  }
  if (state.phase !== 'idle') return state
  return {
    ...state,
    phase: 'ready',
    remainingMs: state.durationMs,
  }
}

export function resetFishingGame(state: FishingGameState, rng?: RngFn): FishingGameState {
  return createFishingGame(
    { mode: state.mode, difficulty: state.difficulty, startImmediately: true },
    rng,
  )
}

export function togglePauseFishing(state: FishingGameState): FishingGameState {
  if (state.phase === 'paused') {
    const resumePhase = state.pausedFromPhase ?? 'ready'
    return {
      ...state,
      phase: resumePhase,
      pausedFromPhase: null,
    }
  }
  if (state.phase === 'idle' || state.phase === 'finished') {
    return state
  }
  return {
    ...state,
    phase: 'paused',
    pausedFromPhase: state.phase,
    reel: state.reel ? { ...state.reel, isReeling: false } : null,
  }
}

export function beginCharge(state: FishingGameState): FishingGameState {
  if (state.phase === 'idle') {
    return {
      ...state,
      phase: 'charging',
      chargePower: 0.08,
      chargeDir: 1,
    }
  }
  if (state.phase !== 'ready') return state
  return {
    ...state,
    phase: 'charging',
    chargePower: 0.08,
    chargeDir: 1,
  }
}

export function releaseCast(state: FishingGameState, explicitPower?: number): FishingGameState {
  if (state.phase !== 'charging' && state.phase !== 'ready') return state
  if (explicitPower !== undefined && !Number.isFinite(explicitPower)) {
    return state
  }
  const power = clamp(explicitPower !== undefined ? explicitPower : state.chargePower, 0.05, 1)
  const targetX = calculateLandingX(power)
  const castDurationMs = Math.round(380 + power * 280)
  return {
    ...state,
    phase: 'casting',
    casts: state.casts + 1,
    lastCastPower: power,
    waitElapsedMs: 0,
    biteCheckCooldownMs: BITE_CHECK_INTERVAL_MS,
    bitingFishUid: null,
    biteRemainingMs: 0,
    biteDurationMs: 0,
    bobber: {
      x: ROD_TIP_X,
      y: -0.04,
      startX: ROD_TIP_X,
      targetX,
      castElapsedMs: 0,
      castDurationMs,
      bobPhase: 0,
      sinkDepth: 0,
    },
    eventSeq: state.eventSeq + 1,
    lastEvent: 'cast',
  }
}

export function hookFish(state: FishingGameState, rng?: RngFn): FishingGameState {
  if (state.phase === 'waiting') {
    // Pulled too early — spook nearby fish and brief feedback
    const fish = state.fish.map(f =>
      f.mood === 'curious' ? { ...f, mood: 'flee' as const, speed: f.speed * 1.6 } : f,
    )
    return {
      ...state,
      phase: 'feedback',
      combo: 0,
      earlyHooks: state.earlyHooks + 1,
      fish,
      bitingFishUid: null,
      bobber: { ...state.bobber, sinkDepth: 0, x: ROD_TIP_X, y: 0 },
      feedback: {
        kind: 'early',
        speciesId: null,
        rarity: null,
        weightKg: 0,
        points: 0,
        combo: 0,
        remainingMs: FEEDBACK_MISS_MS,
        durationMs: FEEDBACK_MISS_MS,
      },
      eventSeq: state.eventSeq + 1,
      lastEvent: 'early',
    }
  }

  if (state.phase !== 'bite' || state.bitingFishUid === null) {
    return state
  }

  const target = state.fish.find(f => f.uid === state.bitingFishUid)
  if (!target) {
    return {
      ...state,
      phase: 'waiting',
      bitingFishUid: null,
      biteRemainingMs: 0,
      biteDurationMs: 0,
    }
  }

  const sp = getSpeciesById(target.speciesId)
  const initialFightState: FishFightState = safeRng(rng) < 0.45 ? 'pulling' : 'calm'
  const fightTimerMs = Math.round(700 + safeRng(rng) * 900)
  const fish = state.fish.map(f =>
    f.uid === target.uid
      ? { ...f, mood: 'hooked' as const, x: state.bobber.x }
      : f.mood === 'curious'
        ? { ...f, mood: 'patrol' as const }
        : f,
  )

  return {
    ...state,
    phase: 'reeling',
    fish,
    bitingFishUid: null,
    biteRemainingMs: 0,
    biteDurationMs: 0,
    bobber: { ...state.bobber, sinkDepth: 0.45 },
    reel: {
      fishUid: target.uid,
      speciesId: target.speciesId,
      rarity: sp.rarity,
      weightKg: target.weightKg,
      progress: 22,
      tension: 26,
      fightState: initialFightState,
      fightTimerMs,
      isReeling: false,
      dangerMs: 0,
    },
    eventSeq: state.eventSeq + 1,
    lastEvent: 'hook',
  }
}

export function setReeling(state: FishingGameState, active: boolean): FishingGameState {
  if (state.phase !== 'reeling' || !state.reel) return state
  if (typeof active !== 'boolean') return state
  if (state.reel.isReeling === active) return state
  return {
    ...state,
    reel: {
      ...state.reel,
      isReeling: active,
    },
  }
}

function advanceFishPool(
  fish: FishEntity[],
  dtSec: number,
  bobberX: number | null,
  phase: FishingPhase,
  rng?: RngFn,
): FishEntity[] {
  return fish.map(f => {
    const sp = getSpeciesById(f.speciesId)
    const swimPhase = f.swimPhase + dtSec * (f.mood === 'hooked' ? 18 : f.mood === 'flee' ? 14 : 5.5)

    if (f.mood === 'hooked' && bobberX !== null) {
      const targetX = clamp(bobberX + Math.sin(swimPhase * 0.4) * 0.025, DEFAULT_LAKE_MIN_X, DEFAULT_LAKE_MAX_X)
      const dir: 1 | -1 = targetX < f.x ? -1 : 1
      return { ...f, x: targetX, dir, swimPhase }
    }

    if (f.mood === 'biting' && bobberX !== null) {
      const diff = bobberX - f.x
      const step = Math.sign(diff) * Math.min(Math.abs(diff), dtSec * 0.25)
      const dir: 1 | -1 = diff < -0.002 ? -1 : diff > 0.002 ? 1 : f.dir
      return { ...f, x: f.x + step, y: Math.max(0.08, f.y - dtSec * 0.35), dir, swimPhase }
    }

    if (f.mood === 'flee') {
      const nx = f.x + f.dir * sp.baseSpeed * 2.4 * dtSec
      if (nx > DEFAULT_LAKE_MAX_X + 0.06 || nx < DEFAULT_LAKE_MIN_X - 0.06) {
        const reboundDir: 1 | -1 = nx > DEFAULT_LAKE_MAX_X ? -1 : 1
        return {
          ...f,
          x: clamp(nx, DEFAULT_LAKE_MIN_X, DEFAULT_LAKE_MAX_X),
          dir: reboundDir,
          speed: sp.baseSpeed * (0.85 + safeRng(rng) * 0.3),
          mood: 'patrol',
          swimPhase,
        }
      }
      return { ...f, x: nx, swimPhase }
    }

    // Curious fish gently drift toward the bobber while waiting
    if (f.mood === 'curious' && phase === 'waiting' && bobberX !== null) {
      const dx = bobberX - f.x
      const absDx = Math.abs(dx)
      const moveX = absDx > 0.02 ? Math.sign(dx) * Math.min(absDx, f.speed * 1.15 * dtSec) : 0
      const dir: 1 | -1 = dx < -0.005 ? -1 : dx > 0.005 ? 1 : f.dir
      const targetY = 0.14
      const moveY = (targetY - f.y) * Math.min(1, dtSec * 1.4)
      return { ...f, x: f.x + moveX, y: f.y + moveY, dir, swimPhase }
    }

    // Patrol horizontally within species zone
    let nx = f.x + f.dir * f.speed * dtSec
    let dir: 1 | -1 = f.dir
    const minX = Math.max(DEFAULT_LAKE_MIN_X, sp.minZoneX - 0.05)
    const maxX = Math.min(DEFAULT_LAKE_MAX_X, sp.maxZoneX + 0.03)
    if (nx <= minX) {
      nx = minX
      dir = 1
    } else if (nx >= maxX) {
      nx = maxX
      dir = -1
    }
    const baseDepth = (sp.minDepth + sp.maxDepth) * 0.5
    const yDrift = (baseDepth - f.y) * Math.min(1, dtSec * 0.25) + Math.sin(swimPhase * 0.3) * dtSec * 0.015
    const ny = clamp(f.y + yDrift, sp.minDepth, sp.maxDepth)
    return {
      ...f,
      x: nx,
      y: ny,
      dir,
      mood: phase === 'waiting' ? f.mood : 'patrol',
      swimPhase,
    }
  })
}

function nextFightState(current: FishFightState, rng?: RngFn): { state: FishFightState; durationMs: number } {
  const r = safeRng(rng)
  if (current === 'calm') {
    if (r < 0.6) return { state: 'pulling', durationMs: Math.round(900 + safeRng(rng) * 900) }
    return { state: 'thrashing', durationMs: Math.round(650 + safeRng(rng) * 700) }
  }
  if (current === 'pulling') {
    if (r < 0.45) return { state: 'calm', durationMs: Math.round(1050 + safeRng(rng) * 950) }
    if (r < 0.78) return { state: 'thrashing', durationMs: Math.round(650 + safeRng(rng) * 650) }
    return { state: 'pulling', durationMs: Math.round(750 + safeRng(rng) * 700) }
  }
  // thrashing
  if (r < 0.65) return { state: 'calm', durationMs: Math.round(1150 + safeRng(rng) * 850) }
  return { state: 'pulling', durationMs: Math.round(800 + safeRng(rng) * 700) }
}

function finalizeFinishedState(state: FishingGameState): FishingGameState {
  return {
    ...state,
    phase: 'finished',
    pausedFromPhase: null,
    remainingMs: 0,
    bitingFishUid: null,
    biteRemainingMs: 0,
    reel: null,
    feedback: null,
    eventSeq: state.eventSeq + 1,
    lastEvent: 'finish',
  }
}

function replaceCaughtFish(
  fish: FishEntity[],
  removedUid: number,
  nextUid: number,
  rng?: RngFn,
): { fish: FishEntity[]; nextUid: number } {
  const remaining = fish.filter(f => f.uid !== removedUid)
  remaining.push(pickFishEntity(nextUid, rng))
  return { fish: remaining, nextUid: nextUid + 1 }
}

function stepSingle(state: FishingGameState, dtMs: number, rng?: RngFn): FishingGameState {
  const dtSec = dtMs / 1000
  const elapsedMs = state.elapsedMs + dtMs

  if (state.phase === 'idle') {
    return {
      ...state,
      elapsedMs,
      fish: advanceFishPool(state.fish, dtSec, null, 'idle', rng),
      bobber: { ...state.bobber, bobPhase: state.bobber.bobPhase + dtSec * 3.2 },
    }
  }

  if (state.phase === 'paused' || state.phase === 'finished') {
    return state
  }

  // Countdown game timer across active phases
  const nextRemainingMs = Math.max(0, state.remainingMs - dtMs)
  if (nextRemainingMs === 0) {
    return finalizeFinishedState({ ...state, elapsedMs })
  }

  const diff = DIFFICULTY_CONFIGS[state.difficulty]

  // Ready phase: idle rod waiting for next cast
  if (state.phase === 'ready') {
    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      fish: advanceFishPool(state.fish, dtSec, null, 'ready', rng),
      bobber: { ...state.bobber, x: ROD_TIP_X, y: 0, sinkDepth: 0, bobPhase: state.bobber.bobPhase + dtSec * 3.2 },
    }
  }

  // Charging cast power oscillation
  if (state.phase === 'charging') {
    let power = state.chargePower + state.chargeDir * CHARGE_SPEED_PER_SEC * dtSec
    let dir: 1 | -1 = state.chargeDir
    if (power >= 1) {
      power = 1
      dir = -1
    } else if (power <= 0.05) {
      power = 0.05
      dir = 1
    }
    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      chargePower: power,
      chargeDir: dir,
      fish: advanceFishPool(state.fish, dtSec, null, 'charging', rng),
      bobber: { ...state.bobber, bobPhase: state.bobber.bobPhase + dtSec * 3.6 },
    }
  }

  // Bobber airborne arc
  if (state.phase === 'casting') {
    const castElapsedMs = state.bobber.castElapsedMs + dtMs
    const t = clamp(castElapsedMs / state.bobber.castDurationMs, 0, 1)
    const x = state.bobber.startX + (state.bobber.targetX - state.bobber.startX) * t
    // Parabolic height (< 0 means above water surface)
    const peakHeight = 0.42 + state.lastCastPower * 0.25
    const y = -4 * peakHeight * t * (1 - t)

    if (t >= 1) {
      // Bobber lands on water -> waiting phase
      return {
        ...state,
        phase: 'waiting',
        elapsedMs,
        remainingMs: nextRemainingMs,
        waitElapsedMs: 0,
        biteCheckCooldownMs: BITE_CHECK_INTERVAL_MS,
        fish: advanceFishPool(state.fish, dtSec, state.bobber.targetX, 'waiting', rng),
        bobber: {
          ...state.bobber,
          x: state.bobber.targetX,
          y: 0,
          castElapsedMs: state.bobber.castDurationMs,
          sinkDepth: 0.08,
          bobPhase: 0,
        },
        eventSeq: state.eventSeq + 1,
        lastEvent: 'splash',
      }
    }

    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      fish: advanceFishPool(state.fish, dtSec, null, 'casting', rng),
      bobber: {
        ...state.bobber,
        x,
        y,
        castElapsedMs,
      },
    }
  }

  // Waiting for fish to notice & bite
  if (state.phase === 'waiting') {
    const waitElapsedMs = state.waitElapsedMs + dtMs
    const bobberX = state.bobber.x
    const fish = advanceFishPool(state.fish, dtSec, bobberX, 'waiting', rng)
    const bobPhase = state.bobber.bobPhase + dtSec * 3.8
    const sinkDepth = Math.max(0, state.bobber.sinkDepth * Math.exp(-dtSec * 4.5))

    let biteCheckCooldownMs = state.biteCheckCooldownMs - dtMs
    if (biteCheckCooldownMs <= 0 && waitElapsedMs >= 500) {
      biteCheckCooldownMs = BITE_CHECK_INTERVAL_MS

      // Find nearest patrol/curious fish
      const candidates = fish
        .filter(f => f.mood === 'patrol' || f.mood === 'curious')
        .map(f => ({ f, dist: Math.abs(f.x - bobberX) }))
        .sort((a, b) => a.dist - b.dist)

      // Mark close fish curious
      const attractionRadius = 0.24
      const nearest = candidates[0]
      if (nearest && nearest.dist <= attractionRadius) {
        const proximityFactor = 1 - nearest.dist / attractionRadius
        const waitBonus = Math.min(0.35, waitElapsedMs / 6500)
        const biteChance = clamp((0.18 + proximityFactor * 0.34 + waitBonus) * diff.biteChanceScale, 0.08, 0.92)

        const roll = safeRng(rng)
        if (roll < biteChance) {
          const sp = getSpeciesById(nearest.f.speciesId)
          const biteDurationMs = Math.round(sp.biteWindowMs * diff.biteWindowScale)
          const updatedFish = fish.map(f =>
            f.uid === nearest.f.uid ? { ...f, mood: 'biting' as const } : f,
          )
          return {
            ...state,
            phase: 'bite',
            elapsedMs,
            remainingMs: nextRemainingMs,
            waitElapsedMs,
            biteCheckCooldownMs,
            bitingFishUid: nearest.f.uid,
            biteRemainingMs: biteDurationMs,
            biteDurationMs,
            fish: updatedFish,
            bobber: {
              ...state.bobber,
              y: 0,
              bobPhase,
              sinkDepth: 0.75,
            },
            eventSeq: state.eventSeq + 1,
            lastEvent: 'bite',
          }
        }

        // Attract the nearest fish so the player sees it approaching
        const attractedFish = fish.map(f =>
          f.uid === nearest.f.uid ? { ...f, mood: 'curious' as const } : f,
        )
        return {
          ...state,
          elapsedMs,
          remainingMs: nextRemainingMs,
          waitElapsedMs,
          biteCheckCooldownMs,
          fish: attractedFish,
          bobber: { ...state.bobber, y: 0, bobPhase, sinkDepth: Math.max(sinkDepth, 0.14) },
        }
      }

      // Guaranteed fallback bite if player has waited long enough and lake has fish
      if (waitElapsedMs >= 3200 && candidates.length > 0) {
        const chosen = candidates[0].f
        const sp = getSpeciesById(chosen.speciesId)
        const biteDurationMs = Math.round(sp.biteWindowMs * diff.biteWindowScale)
        const updatedFish = fish.map(f =>
          f.uid === chosen.uid ? { ...f, mood: 'biting' as const, x: bobberX + 0.04 } : f,
        )
        return {
          ...state,
          phase: 'bite',
          elapsedMs,
          remainingMs: nextRemainingMs,
          waitElapsedMs,
          biteCheckCooldownMs,
          bitingFishUid: chosen.uid,
          biteRemainingMs: biteDurationMs,
          biteDurationMs,
          fish: updatedFish,
          bobber: {
            ...state.bobber,
            y: 0,
            bobPhase,
            sinkDepth: 0.75,
          },
          eventSeq: state.eventSeq + 1,
          lastEvent: 'bite',
        }
      }
    }

    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      waitElapsedMs,
      biteCheckCooldownMs,
      fish,
      bobber: { ...state.bobber, y: 0, bobPhase, sinkDepth },
    }
  }

  // Fish is biting! Waiting for player hook
  if (state.phase === 'bite') {
    const biteRemainingMs = Math.max(0, state.biteRemainingMs - dtMs)
    const fish = advanceFishPool(state.fish, dtSec, state.bobber.x, 'bite', rng)
    const bobPhase = state.bobber.bobPhase + dtSec * 14
    const sinkDepth = 0.65 + Math.abs(Math.sin(bobPhase)) * 0.35

    if (biteRemainingMs === 0) {
      const fledFish = fish.map(f =>
        f.uid === state.bitingFishUid ? { ...f, mood: 'flee' as const } : f,
      )
      return {
        ...state,
        phase: 'feedback',
        elapsedMs,
        remainingMs: nextRemainingMs,
        combo: 0,
        lateMisses: state.lateMisses + 1,
        bitingFishUid: null,
        biteRemainingMs: 0,
        biteDurationMs: 0,
        fish: fledFish,
        bobber: { ...state.bobber, x: ROD_TIP_X, y: 0, sinkDepth: 0, bobPhase },
        feedback: {
          kind: 'late',
          speciesId: null,
          rarity: null,
          weightKg: 0,
          points: 0,
          combo: 0,
          remainingMs: FEEDBACK_MISS_MS,
          durationMs: FEEDBACK_MISS_MS,
        },
        eventSeq: state.eventSeq + 1,
        lastEvent: 'late',
      }
    }

    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      biteRemainingMs,
      fish,
      bobber: { ...state.bobber, y: 0, bobPhase, sinkDepth },
    }
  }

  // Reeling tension mini-game
  if (state.phase === 'reeling' && state.reel) {
    const r = state.reel
    const sp = getSpeciesById(r.speciesId)
    let fightState = r.fightState
    let fightTimerMs = r.fightTimerMs - dtMs
    if (fightTimerMs <= 0) {
      const nextFight = nextFightState(fightState, rng)
      fightState = nextFight.state
      fightTimerMs = nextFight.durationMs
    }

    const powerFactor = sp.fightPower * diff.fishPullScale
    let progress = r.progress
    let tension = r.tension

    if (r.isReeling) {
      const reelGain =
        fightState === 'calm' ? 38 : fightState === 'pulling' ? 23 : 10
      const tensionGain =
        fightState === 'calm' ? 14 : fightState === 'pulling' ? 36 : 64
      progress += (reelGain * diff.reelProgressScale) / (0.65 + sp.fightPower * 0.35) * dtSec
      tension += tensionGain * powerFactor * diff.tensionRiseScale * dtSec
    } else {
      const slackDrop =
        fightState === 'calm' ? 48 : fightState === 'pulling' ? 33 : 20
      const fishPullBack =
        fightState === 'calm' ? 4 : fightState === 'pulling' ? 15 : 27
      tension -= slackDrop * diff.tensionDropScale * dtSec
      progress -= fishPullBack * diff.fishPullScale * dtSec
    }

    tension = clamp(tension, 0, 100)
    progress = clamp(progress, 0, 100)
    const dangerMs = tension >= 80 ? r.dangerMs + dtMs : 0

    // Slide bobber horizontally toward shore proportional to progress
    const progressRatio = progress / 100
    const bobberX = clamp(
      ROD_TIP_X + (state.bobber.targetX - ROD_TIP_X) * (1 - progressRatio * 0.92),
      ROD_TIP_X,
      CAST_MAX_X,
    )
    const fish = advanceFishPool(state.fish, dtSec, bobberX, 'reeling', rng)
    const bobPhase = state.bobber.bobPhase + dtSec * (r.isReeling ? 11 : 6)

    // Line snapped!
    if (tension >= 100) {
      const fledFish = fish.map(f =>
        f.uid === r.fishUid ? { ...f, mood: 'flee' as const } : f,
      )
      return {
        ...state,
        phase: 'feedback',
        elapsedMs,
        remainingMs: nextRemainingMs,
        combo: 0,
        snappedCount: state.snappedCount + 1,
        fish: fledFish,
        bobber: { ...state.bobber, x: ROD_TIP_X, y: 0, sinkDepth: 0, bobPhase },
        reel: null,
        feedback: {
          kind: 'snapped',
          speciesId: r.speciesId,
          rarity: r.rarity,
          weightKg: r.weightKg,
          points: 0,
          combo: 0,
          remainingMs: FEEDBACK_MISS_MS,
          durationMs: FEEDBACK_MISS_MS,
        },
        eventSeq: state.eventSeq + 1,
        lastEvent: 'snapped',
      }
    }

    // Fish escaped!
    if (progress <= 0) {
      const fledFish = fish.map(f =>
        f.uid === r.fishUid ? { ...f, mood: 'flee' as const } : f,
      )
      return {
        ...state,
        phase: 'feedback',
        elapsedMs,
        remainingMs: nextRemainingMs,
        combo: 0,
        escapedCount: state.escapedCount + 1,
        fish: fledFish,
        bobber: { ...state.bobber, x: ROD_TIP_X, y: 0, sinkDepth: 0, bobPhase },
        reel: null,
        feedback: {
          kind: 'escaped',
          speciesId: r.speciesId,
          rarity: r.rarity,
          weightKg: r.weightKg,
          points: 0,
          combo: 0,
          remainingMs: FEEDBACK_MISS_MS,
          durationMs: FEEDBACK_MISS_MS,
        },
        eventSeq: state.eventSeq + 1,
        lastEvent: 'escaped',
      }
    }

    // Fish caught!
    if (progress >= 100) {
      const nextCombo = state.combo + 1
      const maxCombo = Math.max(state.maxCombo, nextCombo)
      const scored = calculateCatchPoints(r.speciesId, r.weightKg, nextCombo, state.difficulty)
      const record: CatchRecord = {
        uid: r.fishUid,
        speciesId: r.speciesId,
        rarity: r.rarity,
        weightKg: r.weightKg,
        basePoints: scored.basePoints,
        bonusPoints: scored.bonusPoints,
        totalPoints: scored.totalPoints,
        combo: nextCombo,
        caughtAtRemainingMs: nextRemainingMs,
      }
      const bestCatch =
        !state.bestCatch || record.weightKg > state.bestCatch.weightKg
          ? record
          : state.bestCatch
      const replaced = replaceCaughtFish(fish, r.fishUid, state.nextFishUid, rng)

      return {
        ...state,
        phase: 'feedback',
        elapsedMs,
        remainingMs: nextRemainingMs,
        score: state.score + record.totalPoints,
        combo: nextCombo,
        maxCombo,
        totalWeightKg: roundTo2(state.totalWeightKg + record.weightKg),
        fish: replaced.fish,
        nextFishUid: replaced.nextUid,
        bobber: { ...state.bobber, x: ROD_TIP_X, y: 0, sinkDepth: 0, bobPhase },
        reel: null,
        catches: [...state.catches, record],
        bestCatch,
        feedback: {
          kind: 'caught',
          speciesId: record.speciesId,
          rarity: record.rarity,
          weightKg: record.weightKg,
          points: record.totalPoints,
          combo: nextCombo,
          remainingMs: FEEDBACK_CAUGHT_MS,
          durationMs: FEEDBACK_CAUGHT_MS,
        },
        eventSeq: state.eventSeq + 1,
        lastEvent: 'caught',
      }
    }

    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      fish,
      bobber: {
        ...state.bobber,
        x: bobberX,
        y: 0,
        bobPhase,
        sinkDepth: 0.35 + (fightState === 'thrashing' ? 0.45 : fightState === 'pulling' ? 0.25 : 0.1),
      },
      reel: {
        ...r,
        progress,
        tension,
        fightState,
        fightTimerMs,
        dangerMs,
      },
    }
  }

  // Brief feedback flash before returning to ready
  if (state.phase === 'feedback' && state.feedback) {
    const fbRemaining = Math.max(0, state.feedback.remainingMs - dtMs)
    const fish = advanceFishPool(state.fish, dtSec, null, 'feedback', rng)
    if (fbRemaining === 0) {
      return {
        ...state,
        phase: 'ready',
        elapsedMs,
        remainingMs: nextRemainingMs,
        fish,
        feedback: null,
        bobber: createBobber(ROD_TIP_X),
      }
    }
    return {
      ...state,
      elapsedMs,
      remainingMs: nextRemainingMs,
      fish,
      feedback: {
        ...state.feedback,
        remainingMs: fbRemaining,
      },
    }
  }

  return {
    ...state,
    elapsedMs,
    remainingMs: nextRemainingMs,
  }
}

/**
 * Advance the game state by `dtMs` milliseconds (strictly positive integer).
 * Invalid step inputs return the exact original state reference unchanged.
 */
export function stepFishingGame(
  state: FishingGameState,
  dtMs: number,
  rng?: RngFn,
): FishingGameState {
  if (!Number.isInteger(dtMs) || dtMs <= 0) {
    return state
  }
  if (state.phase === 'finished' || state.phase === 'paused') {
    return state
  }

  let current = state
  let remaining = dtMs
  while (remaining > 0) {
    const chunk = remaining > MAX_SUBSTEP_MS ? MAX_SUBSTEP_MS : remaining
    current = stepSingle(current, chunk, rng)
    remaining -= chunk
    if (current.phase === 'finished') break
  }
  return current
}

export function getCatchSummary(catches: CatchRecord[]): Array<{
  speciesId: FishSpeciesId
  rarity: FishRarity
  count: number
  totalWeightKg: number
  maxWeightKg: number
  totalPoints: number
}> {
  const map = new Map<
    FishSpeciesId,
    {
      speciesId: FishSpeciesId
      rarity: FishRarity
      count: number
      totalWeightKg: number
      maxWeightKg: number
      totalPoints: number
    }
  >()
  for (const c of catches) {
    const existing = map.get(c.speciesId)
    if (existing) {
      existing.count += 1
      existing.totalWeightKg = roundTo2(existing.totalWeightKg + c.weightKg)
      existing.maxWeightKg = Math.max(existing.maxWeightKg, c.weightKg)
      existing.totalPoints += c.totalPoints
    } else {
      map.set(c.speciesId, {
        speciesId: c.speciesId,
        rarity: c.rarity,
        count: 1,
        totalWeightKg: c.weightKg,
        maxWeightKg: c.weightKg,
        totalPoints: c.totalPoints,
      })
    }
  }
  return [...map.values()].sort((a, b) => b.totalPoints - a.totalPoints)
}

export function getFishingGrade(score: number, mode: FishingMode): 'S' | 'A' | 'B' | 'C' | 'D' {
  const target = MODE_CONFIGS[mode].targetScore
  const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0
  if (safeScore >= target * 1.4) return 'S'
  if (safeScore >= target) return 'A'
  if (safeScore >= target * 0.65) return 'B'
  if (safeScore >= target * 0.3) return 'C'
  return 'D'
}
