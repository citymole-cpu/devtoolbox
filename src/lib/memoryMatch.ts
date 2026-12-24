export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type MemoryThemeId = 'emoji' | 'animals' | 'symbols' | 'numbers'

export type MemoryDifficultyId = 'easy' | 'medium' | 'hard' | 'expert'

export type MemoryGameStatus = 'ready' | 'playing' | 'won'

export type MemoryErrorCode =
  | 'INVALID_THEME'
  | 'INVALID_DIFFICULTY'
  | 'INVALID_CARD_INDEX'
  | 'INVALID_PAIR_COUNT'

export type MemoryFlipOutcome =
  | 'first_flipped'
  | 'matched'
  | 'mismatched'
  | 'won'
  | 'resolved'
  | 'ignored'
  | 'invalid'

export interface MemoryDifficultySpec {
  id: MemoryDifficultyId
  cols: number
  rows: number
  pairs: number
}

export interface MemoryCard {
  index: number
  pairId: number
  value: string
  isFlipped: boolean
  isMatched: boolean
}

export interface MemoryGameState {
  theme: MemoryThemeId
  difficulty: MemoryDifficultyId
  rows: number
  cols: number
  totalPairs: number
  cards: MemoryCard[]
  flippedIndices: number[]
  locked: boolean
  moves: number
  matches: number
  mismatchCount: number
  status: MemoryGameStatus
}

export interface MemoryActionResult {
  state: MemoryGameState
  changed: boolean
  outcome: MemoryFlipOutcome
  errorCode?: MemoryErrorCode
}

export const MISMATCH_FLIP_BACK_MS = 800

export const SUPPORTED_THEMES: readonly MemoryThemeId[] = [
  'emoji',
  'animals',
  'symbols',
  'numbers',
]

export const SUPPORTED_DIFFICULTIES: readonly MemoryDifficultyId[] = [
  'easy',
  'medium',
  'hard',
  'expert',
]

export const DIFFICULTY_SPECS: Record<MemoryDifficultyId, MemoryDifficultySpec> = {
  easy: { id: 'easy', cols: 4, rows: 3, pairs: 6 },
  medium: { id: 'medium', cols: 4, rows: 4, pairs: 8 },
  hard: { id: 'hard', cols: 6, rows: 4, pairs: 12 },
  expert: { id: 'expert', cols: 6, rows: 6, pairs: 18 },
}

export const THEME_SYMBOLS: Record<MemoryThemeId, readonly string[]> = {
  emoji: [
    '🚀', '🎨', '🎧', '⚡', '🌈', '🍕',
    '🎯', '🎲', '🎸', '🏆', '🌙', '🔥',
    '🧩', '💎', '🎈', '🍀', '🎪', '🎮',
  ],
  animals: [
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊',
    '🐻', '🐼', '🐨', '🐯', '🦁', '🐸',
    '🐵', '🐧', '🦉', '🦄', '🐙', '🐢',
  ],
  symbols: [
    '♠', '♥', '♦', '♣', '★', '☀',
    '☾', '✿', '◆', '▲', '●', '■',
    '♫', '♛', '✦', '❖', '◈', '✚',
  ],
  numbers: [
    '1', '2', '3', '4', '5', '6',
    '7', '8', '9', '10', '11', '12',
    '13', '14', '15', '16', '17', '18',
  ],
}

export function isValidTheme(theme: string): theme is MemoryThemeId {
  return Object.prototype.hasOwnProperty.call(THEME_SYMBOLS, theme)
}

export function isValidDifficulty(difficulty: string): difficulty is MemoryDifficultyId {
  return Object.prototype.hasOwnProperty.call(DIFFICULTY_SPECS, difficulty)
}

export function defaultRng(): number {
  const g = globalThis as { crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array } }
  if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    g.crypto.getRandomValues(buf)
    return buf[0] / 4294967296
  }
  return Math.random()
}

/**
 * Deterministic Mulberry32 PRNG for reproducible shuffles and tests.
 */
export function createSeededRng(seed: number): () => number {
  let state = Number.isFinite(seed) ? seed >>> 0 : 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normalizeRngSample(raw: number): number {
  if (!Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - Number.EPSILON
  return raw
}

/**
 * Returns a new Fisher-Yates shuffled copy of the input array.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = defaultRng): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const sample = normalizeRngSample(rng())
    const j = Math.floor(sample * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

/**
 * Generates a shuffled deck where each pairId appears exactly twice.
 */
export function generateDeck(
  theme: MemoryThemeId,
  pairCount: number,
  rng: () => number = defaultRng
): MemoryCard[] {
  if (!isValidTheme(theme)) {
    throw new Error(`INVALID_THEME: ${String(theme)}`)
  }
  const pool = THEME_SYMBOLS[theme]
  if (
    typeof pairCount !== 'number' ||
    !Number.isInteger(pairCount) ||
    pairCount < 1 ||
    pairCount > pool.length
  ) {
    throw new Error(`INVALID_PAIR_COUNT: ${String(pairCount)}`)
  }

  const chosen = pool.slice(0, pairCount)
  const rawPairs: Array<{ pairId: number; value: string }> = []
  for (let pairId = 0; pairId < chosen.length; pairId++) {
    rawPairs.push({ pairId, value: chosen[pairId] })
    rawPairs.push({ pairId, value: chosen[pairId] })
  }

  const shuffled = shuffleArray(rawPairs, rng)
  return shuffled.map((item, index) => ({
    index,
    pairId: item.pairId,
    value: item.value,
    isFlipped: false,
    isMatched: false,
  }))
}

/**
 * Verifies deck invariants: exact size, sequential indices, exactly two cards per pairId,
 * matching symbol values per pair, and distinct symbols across pairs.
 */
export function verifyDeckIntegrity(
  cards: readonly MemoryCard[],
  expectedPairs: number
): boolean {
  if (!Array.isArray(cards) || !Number.isInteger(expectedPairs) || expectedPairs < 1) {
    return false
  }
  if (cards.length !== expectedPairs * 2) return false

  const counts = new Map<number, number>()
  const valuesByPair = new Map<number, string>()
  const pairsByValue = new Map<string, number>()

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]
    if (!card || card.index !== i) return false
    if (!Number.isInteger(card.pairId) || card.pairId < 0 || card.pairId >= expectedPairs) {
      return false
    }
    if (typeof card.value !== 'string' || card.value.length === 0) return false

    const prevValue = valuesByPair.get(card.pairId)
    if (prevValue !== undefined && prevValue !== card.value) return false
    valuesByPair.set(card.pairId, card.value)

    const prevPair = pairsByValue.get(card.value)
    if (prevPair !== undefined && prevPair !== card.pairId) return false
    pairsByValue.set(card.value, card.pairId)

    counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1)
  }

  if (counts.size !== expectedPairs) return false
  for (let pairId = 0; pairId < expectedPairs; pairId++) {
    if (counts.get(pairId) !== 2) return false
  }
  return true
}

/**
 * Creates a fresh memory match game state.
 */
export function createGame(
  difficulty: MemoryDifficultyId = 'medium',
  theme: MemoryThemeId = 'emoji',
  rng: () => number = defaultRng
): MemoryGameState {
  if (!isValidDifficulty(difficulty)) {
    throw new Error(`INVALID_DIFFICULTY: ${String(difficulty)}`)
  }
  if (!isValidTheme(theme)) {
    throw new Error(`INVALID_THEME: ${String(theme)}`)
  }
  const spec = DIFFICULTY_SPECS[difficulty]
  return {
    theme,
    difficulty,
    rows: spec.rows,
    cols: spec.cols,
    totalPairs: spec.pairs,
    cards: generateDeck(theme, spec.pairs, rng),
    flippedIndices: [],
    locked: false,
    moves: 0,
    matches: 0,
    mismatchCount: 0,
    status: 'ready',
  }
}

/**
 * Flips a card by index according to the 2-card match state machine.
 * Illegal or duplicate clicks are ignored safely without mutating the input state.
 */
export function flipCard(
  state: MemoryGameState,
  cardIndex: number
): MemoryActionResult {
  if (
    !state ||
    !Array.isArray(state.cards) ||
    typeof cardIndex !== 'number' ||
    !Number.isInteger(cardIndex) ||
    cardIndex < 0 ||
    cardIndex >= state.cards.length
  ) {
    return {
      state,
      changed: false,
      outcome: 'invalid',
      errorCode: 'INVALID_CARD_INDEX',
    }
  }

  if (state.status === 'won' || state.locked || state.flippedIndices.length >= 2) {
    return { state, changed: false, outcome: 'ignored' }
  }

  const target = state.cards[cardIndex]
  if (!target || target.isMatched || target.isFlipped) {
    return { state, changed: false, outcome: 'ignored' }
  }

  const nextCards = state.cards.slice()
  nextCards[cardIndex] = { ...target, isFlipped: true }

  // First card of the pair
  if (state.flippedIndices.length === 0) {
    return {
      state: {
        ...state,
        cards: nextCards,
        flippedIndices: [cardIndex],
        status: 'playing',
      },
      changed: true,
      outcome: 'first_flipped',
    }
  }

  // Second card of the pair
  const firstIndex = state.flippedIndices[0]
  if (firstIndex === cardIndex) {
    return { state, changed: false, outcome: 'ignored' }
  }

  const firstCard = nextCards[firstIndex]
  if (!firstCard || firstCard.isMatched) {
    return { state, changed: false, outcome: 'ignored' }
  }

  const nextMoves = state.moves + 1

  if (firstCard.pairId === target.pairId) {
    nextCards[firstIndex] = { ...firstCard, isFlipped: true, isMatched: true }
    nextCards[cardIndex] = { ...nextCards[cardIndex], isFlipped: true, isMatched: true }
    const nextMatches = state.matches + 1
    const won = nextMatches >= state.totalPairs
    return {
      state: {
        ...state,
        cards: nextCards,
        flippedIndices: [],
        locked: false,
        moves: nextMoves,
        matches: nextMatches,
        status: won ? 'won' : 'playing',
      },
      changed: true,
      outcome: won ? 'won' : 'matched',
    }
  }

  return {
    state: {
      ...state,
      cards: nextCards,
      flippedIndices: [firstIndex, cardIndex],
      locked: true,
      moves: nextMoves,
      mismatchCount: state.mismatchCount + 1,
      status: 'playing',
    },
    changed: true,
    outcome: 'mismatched',
  }
}

/**
 * Flips back two mismatched cards and unlocks input.
 * Safe no-op when the board is not currently locked with two flipped cards.
 */
export function resolveMismatch(state: MemoryGameState): MemoryActionResult {
  if (
    !state ||
    !state.locked ||
    !Array.isArray(state.flippedIndices) ||
    state.flippedIndices.length !== 2
  ) {
    return { state, changed: false, outcome: 'ignored' }
  }

  const nextCards = state.cards.slice()
  for (const idx of state.flippedIndices) {
    const card = nextCards[idx]
    if (card && !card.isMatched) {
      nextCards[idx] = { ...card, isFlipped: false }
    }
  }

  return {
    state: {
      ...state,
      cards: nextCards,
      flippedIndices: [],
      locked: false,
    },
    changed: true,
    outcome: 'resolved',
  }
}

export function isGameWon(state: MemoryGameState): boolean {
  if (!state || !Array.isArray(state.cards) || state.cards.length === 0) return false
  return state.matches === state.totalPairs && state.cards.every((c) => c.isMatched)
}

export function getProgressPercent(state: MemoryGameState): number {
  if (!state || state.totalPairs <= 0) return 0
  const pct = (state.matches / state.totalPairs) * 100
  return Math.max(0, Math.min(100, Math.round(pct)))
}

export function getAccuracyPercent(moves: number, matches: number): number {
  if (
    typeof moves !== 'number' ||
    typeof matches !== 'number' ||
    !Number.isFinite(moves) ||
    !Number.isFinite(matches) ||
    moves <= 0 ||
    matches <= 0
  ) {
    return 0
  }
  return Math.max(0, Math.min(100, Math.round((matches / moves) * 100)))
}

export function getMoveRating(moves: number, totalPairs: number): 1 | 2 | 3 {
  if (
    typeof moves !== 'number' ||
    typeof totalPairs !== 'number' ||
    !Number.isFinite(moves) ||
    !Number.isFinite(totalPairs) ||
    totalPairs <= 0
  ) {
    return 1
  }
  if (moves <= Math.ceil(totalPairs * 1.5)) return 3
  if (moves <= Math.ceil(totalPairs * 2.2)) return 2
  return 1
}

export function getElapsedSeconds(startedAtMs: number | null, nowMs: number): number {
  if (
    startedAtMs === null ||
    typeof startedAtMs !== 'number' ||
    typeof nowMs !== 'number' ||
    !Number.isFinite(startedAtMs) ||
    !Number.isFinite(nowMs)
  ) {
    return 0
  }
  return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000))
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe =
    typeof totalSeconds === 'number' && Number.isFinite(totalSeconds) && totalSeconds > 0
      ? Math.floor(totalSeconds)
      : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
