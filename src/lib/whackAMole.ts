export type DifficultyId = 'easy' | 'normal' | 'hard'
export type GameStatus = 'ready' | 'playing' | 'paused' | 'ended'
export type EntityKind = 'normal' | 'golden' | 'bomb'
export type HolePhase = 'empty' | 'rising' | 'up' | 'retreating' | 'whacked'
export type HitResult = 'hit' | 'golden' | 'bomb' | null
export type RngFn = () => number

export interface DifficultyConfig {
  id: DifficultyId
  rows: number
  cols: number
  durationMs: number
  spawnIntervalStartMs: number
  spawnIntervalEndMs: number
  upDurationStartMs: number
  upDurationEndMs: number
  riseDurationMs: number
  retreatDurationMs: number
  whackDurationMs: number
  maxConcurrentStart: number
  maxConcurrentEnd: number
  goldenChance: number
  bombChanceStart: number
  bombChanceEnd: number
  emptyPenalty: number
}

export interface HoleState {
  index: number
  phase: HolePhase
  entity: EntityKind | null
  phaseElapsedMs: number
  phaseDurationMs: number
  hitResult: HitResult
  spawnId: number
}

export interface WhackAMoleState {
  status: GameStatus
  difficulty: DifficultyId
  rows: number
  cols: number
  durationMs: number
  elapsedMs: number
  remainingMs: number
  score: number
  combo: number
  maxCombo: number
  hits: number
  goldenHits: number
  bombHits: number
  emptyWhacks: number
  missedMoles: number
  spawnCooldownMs: number
  nextSpawnId: number
  holes: HoleState[]
}

export type WhackEvent =
  | {
      kind: 'hit'
      holeIndex: number
      entity: 'normal' | 'golden'
      points: number
      combo: number
      multiplier: number
    }
  | {
      kind: 'bomb'
      holeIndex: number
      penalty: number
    }
  | {
      kind: 'miss'
      holeIndex: number
      penalty: number
    }
  | {
      kind: 'ignored'
      holeIndex: number
      reason: 'not-playing' | 'out-of-bounds' | 'already-whacked' | 'invalid-hole'
    }

export interface WhackResult {
  state: WhackAMoleState
  event: WhackEvent
}

export interface DynamicParams {
  spawnIntervalMs: number
  upDurationMs: number
  maxConcurrent: number
  bombChance: number
}

export const FIXED_STEP_MS = 20
export const MAX_STEP_MS = 100

export const SCORE_NORMAL = 10
export const SCORE_GOLDEN = 30
export const PENALTY_BOMB = 25

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard']

export const DIFFICULTY_CONFIGS: Readonly<Record<DifficultyId, DifficultyConfig>> = {
  easy: {
    id: 'easy',
    rows: 3,
    cols: 3,
    durationMs: 60_000,
    spawnIntervalStartMs: 1150,
    spawnIntervalEndMs: 700,
    upDurationStartMs: 1650,
    upDurationEndMs: 1050,
    riseDurationMs: 180,
    retreatDurationMs: 180,
    whackDurationMs: 420,
    maxConcurrentStart: 1,
    maxConcurrentEnd: 3,
    goldenChance: 0.16,
    bombChanceStart: 0.1,
    bombChanceEnd: 0.2,
    emptyPenalty: 2,
  },
  normal: {
    id: 'normal',
    rows: 3,
    cols: 3,
    durationMs: 60_000,
    spawnIntervalStartMs: 920,
    spawnIntervalEndMs: 500,
    upDurationStartMs: 1250,
    upDurationEndMs: 720,
    riseDurationMs: 150,
    retreatDurationMs: 150,
    whackDurationMs: 380,
    maxConcurrentStart: 2,
    maxConcurrentEnd: 4,
    goldenChance: 0.15,
    bombChanceStart: 0.16,
    bombChanceEnd: 0.28,
    emptyPenalty: 5,
  },
  hard: {
    id: 'hard',
    rows: 3,
    cols: 4,
    durationMs: 45_000,
    spawnIntervalStartMs: 760,
    spawnIntervalEndMs: 360,
    upDurationStartMs: 980,
    upDurationEndMs: 520,
    riseDurationMs: 120,
    retreatDurationMs: 120,
    whackDurationMs: 340,
    maxConcurrentStart: 2,
    maxConcurrentEnd: 5,
    goldenChance: 0.14,
    bombChanceStart: 0.2,
    bombChanceEnd: 0.34,
    emptyPenalty: 5,
  },
}

const INITIAL_SPAWN_DELAY_MS = 240
const FULL_BOARD_RETRY_MS = 140

function isValidDifficulty(value: unknown): value is DifficultyId {
  return value === 'easy' || value === 'normal' || value === 'hard'
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1
  return value
}

function sampleRng(rng: RngFn): number {
  const raw = rng()
  if (!Number.isFinite(raw) || raw <= 0) return 0
  if (raw >= 1) return 0.999999999
  return raw
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * clamp01(t)
}

function createEmptyHole(index: number): HoleState {
  return {
    index,
    phase: 'empty',
    entity: null,
    phaseElapsedMs: 0,
    phaseDurationMs: 0,
    hitResult: null,
    spawnId: 0,
  }
}

function createEmptyHoles(count: number): HoleState[] {
  const holes: HoleState[] = []
  for (let i = 0; i < count; i += 1) {
    holes.push(createEmptyHole(i))
  }
  return holes
}

export function getDifficultyConfig(difficulty: DifficultyId): DifficultyConfig {
  return isValidDifficulty(difficulty) ? DIFFICULTY_CONFIGS[difficulty] : DIFFICULTY_CONFIGS.normal
}

export function getComboMultiplier(combo: number): number {
  if (!Number.isFinite(combo) || combo < 3) return 1
  if (combo < 6) return 1.5
  if (combo < 10) return 2
  if (combo < 15) return 2.5
  return 3
}

export function getDifficultyProgress(state: WhackAMoleState): number {
  if (state.durationMs <= 0) return 1
  return clamp01(state.elapsedMs / state.durationMs)
}

export function getCurrentParams(config: DifficultyConfig, progress: number): DynamicParams {
  const t = clamp01(progress)
  return {
    spawnIntervalMs: Math.round(lerp(config.spawnIntervalStartMs, config.spawnIntervalEndMs, t)),
    upDurationMs: Math.round(lerp(config.upDurationStartMs, config.upDurationEndMs, t)),
    maxConcurrent: Math.max(1, Math.round(lerp(config.maxConcurrentStart, config.maxConcurrentEnd, t))),
    bombChance: clamp01(lerp(config.bombChanceStart, config.bombChanceEnd, t)),
  }
}

export function calculateAccuracy(state: WhackAMoleState): number {
  const totalClicks = state.hits + state.bombHits + state.emptyWhacks
  if (totalClicks <= 0) return 0
  return Math.round((state.hits / totalClicks) * 100)
}

export function getHolePopProgress(hole: HoleState): number {
  if (hole.phase === 'empty' || hole.entity === null) return 0
  if (hole.phase === 'up' || hole.phase === 'whacked') return 1
  if (hole.phaseDurationMs <= 0) return hole.phase === 'rising' ? 1 : 0
  const t = clamp01(hole.phaseElapsedMs / hole.phaseDurationMs)
  if (hole.phase === 'rising') {
    // Smooth ease-out pop-up
    return 1 - (1 - t) * (1 - t)
  }
  // Smooth ease-in retreat
  return 1 - t * t
}

export function createGame(difficulty: DifficultyId = 'normal'): WhackAMoleState {
  const config = getDifficultyConfig(difficulty)
  return {
    status: 'ready',
    difficulty: config.id,
    rows: config.rows,
    cols: config.cols,
    durationMs: config.durationMs,
    elapsedMs: 0,
    remainingMs: config.durationMs,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    goldenHits: 0,
    bombHits: 0,
    emptyWhacks: 0,
    missedMoles: 0,
    spawnCooldownMs: INITIAL_SPAWN_DELAY_MS,
    nextSpawnId: 1,
    holes: createEmptyHoles(config.rows * config.cols),
  }
}

export function setDifficulty(state: WhackAMoleState, difficulty: DifficultyId): WhackAMoleState {
  const safeDifficulty = isValidDifficulty(difficulty) ? difficulty : state.difficulty
  return createGame(safeDifficulty)
}

export function startGame(state: WhackAMoleState): WhackAMoleState {
  const fresh = createGame(state.difficulty)
  return {
    ...fresh,
    status: 'playing',
  }
}

export function restartGame(state: WhackAMoleState, difficulty?: DifficultyId): WhackAMoleState {
  const target = difficulty && isValidDifficulty(difficulty) ? difficulty : state.difficulty
  const fresh = createGame(target)
  return {
    ...fresh,
    status: 'playing',
  }
}

export function togglePause(state: WhackAMoleState): WhackAMoleState {
  if (state.status === 'playing') {
    return { ...state, status: 'paused' }
  }
  if (state.status === 'paused') {
    return { ...state, status: 'playing' }
  }
  return state
}

function advanceHole(
  hole: HoleState,
  dtMs: number,
  config: DifficultyConfig,
  upDurationMs: number
): { hole: HoleState; escapedMole: boolean } {
  if (hole.phase === 'empty') {
    return { hole, escapedMole: false }
  }

  let phase: HolePhase = hole.phase
  let entity = hole.entity
  let phaseElapsedMs = hole.phaseElapsedMs + dtMs
  let phaseDurationMs = hole.phaseDurationMs
  let hitResult = hole.hitResult
  let escapedMole = false

  while (phase !== 'empty' && phaseElapsedMs >= phaseDurationMs) {
    phaseElapsedMs -= phaseDurationMs
    if (phase === 'rising') {
      phase = 'up'
      phaseDurationMs = entity === 'golden' ? Math.max(260, Math.round(upDurationMs * 0.78)) : upDurationMs
    } else if (phase === 'up') {
      phase = 'retreating'
      phaseDurationMs = config.retreatDurationMs
    } else if (phase === 'retreating') {
      if (entity === 'normal' || entity === 'golden') {
        escapedMole = true
      }
      phase = 'empty'
      entity = null
      phaseElapsedMs = 0
      phaseDurationMs = 0
      hitResult = null
    } else if (phase === 'whacked') {
      phase = 'empty'
      entity = null
      phaseElapsedMs = 0
      phaseDurationMs = 0
      hitResult = null
    }
  }

  return {
    hole: {
      index: hole.index,
      phase,
      entity,
      phaseElapsedMs,
      phaseDurationMs,
      hitResult,
      spawnId: hole.spawnId,
    },
    escapedMole,
  }
}

function pickEntity(params: DynamicParams, config: DifficultyConfig, rng: RngFn): EntityKind {
  const roll = sampleRng(rng)
  if (roll < params.bombChance) {
    return 'bomb'
  }
  if (roll < params.bombChance + config.goldenChance) {
    return 'golden'
  }
  return 'normal'
}

export function stepGame(
  state: WhackAMoleState,
  dtMs: number,
  rng: RngFn = Math.random
): WhackAMoleState {
  if (!Number.isInteger(dtMs) || dtMs <= 0) {
    return state
  }
  if (state.status !== 'playing') {
    return state
  }

  const config = getDifficultyConfig(state.difficulty)
  const effectiveDt = Math.min(dtMs, state.remainingMs)
  const elapsedMs = state.elapsedMs + effectiveDt
  const remainingMs = Math.max(0, state.durationMs - elapsedMs)
  const progress = state.durationMs > 0 ? clamp01(elapsedMs / state.durationMs) : 1
  const params = getCurrentParams(config, progress)

  let missedMoles = state.missedMoles
  let combo = state.combo

  const holes = state.holes.map((hole) => {
    const result = advanceHole(hole, effectiveDt, config, params.upDurationMs)
    if (result.escapedMole) {
      missedMoles += 1
      combo = 0
    }
    return result.hole
  })

  if (remainingMs === 0) {
    return {
      ...state,
      status: 'ended',
      elapsedMs,
      remainingMs: 0,
      combo,
      missedMoles,
      holes,
    }
  }

  let spawnCooldownMs = state.spawnCooldownMs - effectiveDt
  let nextSpawnId = state.nextSpawnId

  if (spawnCooldownMs <= 0) {
    const activeCount = holes.filter(
      (h) => h.phase === 'rising' || h.phase === 'up' || h.phase === 'retreating'
    ).length
    const emptyIndices = holes.filter((h) => h.phase === 'empty').map((h) => h.index)

    if (activeCount < params.maxConcurrent && emptyIndices.length > 0) {
      const pickPos = Math.floor(sampleRng(rng) * emptyIndices.length)
      const targetIndex = emptyIndices[Math.min(pickPos, emptyIndices.length - 1)]
      const entity = pickEntity(params, config, rng)
      holes[targetIndex] = {
        index: targetIndex,
        phase: 'rising',
        entity,
        phaseElapsedMs: 0,
        phaseDurationMs: config.riseDurationMs,
        hitResult: null,
        spawnId: nextSpawnId,
      }
      nextSpawnId += 1
      const jitter = 0.85 + sampleRng(rng) * 0.3
      spawnCooldownMs = Math.max(180, Math.round(params.spawnIntervalMs * jitter))
    } else {
      spawnCooldownMs = FULL_BOARD_RETRY_MS
    }
  }

  return {
    ...state,
    elapsedMs,
    remainingMs,
    combo,
    missedMoles,
    spawnCooldownMs,
    nextSpawnId,
    holes,
  }
}

export function whackHole(state: WhackAMoleState, holeIndex: number): WhackResult {
  if (state.status !== 'playing') {
    return {
      state,
      event: { kind: 'ignored', holeIndex, reason: 'not-playing' },
    }
  }
  if (!Number.isInteger(holeIndex)) {
    return {
      state,
      event: { kind: 'ignored', holeIndex, reason: 'invalid-hole' },
    }
  }
  if (holeIndex < 0 || holeIndex >= state.holes.length) {
    return {
      state,
      event: { kind: 'ignored', holeIndex, reason: 'out-of-bounds' },
    }
  }

  const hole = state.holes[holeIndex]
  if (hole.phase === 'whacked') {
    return {
      state,
      event: { kind: 'ignored', holeIndex, reason: 'already-whacked' },
    }
  }

  const config = getDifficultyConfig(state.difficulty)

  if (hole.phase === 'empty' || hole.entity === null) {
    const nextScore = Math.max(0, state.score - config.emptyPenalty)
    const appliedPenalty = state.score - nextScore
    return {
      state: {
        ...state,
        score: nextScore,
        combo: 0,
        emptyWhacks: state.emptyWhacks + 1,
      },
      event: {
        kind: 'miss',
        holeIndex,
        penalty: appliedPenalty,
      },
    }
  }

  const holes = state.holes.slice()

  if (hole.entity === 'bomb') {
    const nextScore = Math.max(0, state.score - PENALTY_BOMB)
    const appliedPenalty = state.score - nextScore
    holes[holeIndex] = {
      ...hole,
      phase: 'whacked',
      phaseElapsedMs: 0,
      phaseDurationMs: config.whackDurationMs,
      hitResult: 'bomb',
    }
    return {
      state: {
        ...state,
        score: nextScore,
        combo: 0,
        bombHits: state.bombHits + 1,
        holes,
      },
      event: {
        kind: 'bomb',
        holeIndex,
        penalty: appliedPenalty,
      },
    }
  }

  const combo = state.combo + 1
  const multiplier = getComboMultiplier(combo)
  const basePoints = hole.entity === 'golden' ? SCORE_GOLDEN : SCORE_NORMAL
  const points = Math.round(basePoints * multiplier)
  const hitEntity = hole.entity

  holes[holeIndex] = {
    ...hole,
    phase: 'whacked',
    phaseElapsedMs: 0,
    phaseDurationMs: config.whackDurationMs,
    hitResult: hitEntity === 'golden' ? 'golden' : 'hit',
  }

  return {
    state: {
      ...state,
      score: state.score + points,
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      hits: state.hits + 1,
      goldenHits: state.goldenHits + (hitEntity === 'golden' ? 1 : 0),
      holes,
    },
    event: {
      kind: 'hit',
      holeIndex,
      entity: hitEntity,
      points,
      combo,
      multiplier,
    },
  }
}
