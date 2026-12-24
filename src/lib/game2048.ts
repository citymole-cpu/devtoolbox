export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Direction = 'left' | 'right' | 'up' | 'down'

export type Game2048Status = 'playing' | 'won' | 'over'

export type Board = number[][]

export interface CellPosition {
  row: number
  col: number
}

export interface LineSlideResult {
  line: number[]
  scoreGained: number
  moved: boolean
  /** Indices in the resulting line that were created by merging two tiles. */
  mergedIndices: number[]
}

export interface MoveResult {
  board: Board
  scoreGained: number
  moved: boolean
  /** Cells in the resulting board that were created by merging this move. */
  mergedCells: CellPosition[]
}

export interface Game2048State {
  board: Board
  score: number
  bestScore: number
  moves: number
  maxTile: number
  targetTile: number
  hasWon: boolean
  keepPlaying: boolean
  status: Game2048Status
  lastScoreDelta: number
  spawnedCell: CellPosition | null
  mergedCells: CellPosition[]
}

export interface Game2048ActionResult {
  state: Game2048State
  moved: boolean
  spawnedCell: CellPosition | null
  mergedCells: CellPosition[]
  scoreGained: number
}

export const BOARD_SIZE = 4
export const DEFAULT_TARGET_TILE = 2048
export const FOUR_SPAWN_PROBABILITY = 0.1

export const SUPPORTED_DIRECTIONS: readonly Direction[] = ['left', 'right', 'up', 'down']

/**
 * Default cryptographically-backed RNG returning a float in [0, 1).
 */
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
 * Deterministic Mulberry32 PRNG useful for reproducible tests and simulations.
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

/**
 * Normalize an RNG output into [0, 1). Invalid outputs safely fall back to 0.
 */
function normalizeRngSample(rng?: () => number): number {
  const fn = typeof rng === 'function' ? rng : defaultRng
  let raw: number
  try {
    raw = fn()
  } catch {
    return 0
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return 0
  }
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - Number.EPSILON
  return raw
}

export function isValidDirection(direction: unknown): direction is Direction {
  return (
    direction === 'left' ||
    direction === 'right' ||
    direction === 'up' ||
    direction === 'down'
  )
}

export function isValidTileValue(value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return false
  }
  if (value === 0) return true
  // Valid non-zero tiles in 2048 are positive powers of two >= 2.
  return value >= 2 && (value & (value - 1)) === 0
}

export function isValidBoard(board: unknown, size: number = BOARD_SIZE): board is Board {
  if (!Number.isInteger(size) || size < 2 || size > 12) return false
  if (!Array.isArray(board) || board.length !== size) return false
  for (let r = 0; r < size; r++) {
    const row = board[r]
    if (!Array.isArray(row) || row.length !== size) return false
    for (let c = 0; c < size; c++) {
      const val = row[c]
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 0) {
        return false
      }
    }
  }
  return true
}

export function createEmptyBoard(size: number = BOARD_SIZE): Board {
  if (!Number.isInteger(size) || size < 2 || size > 12) {
    throw new RangeError(`Invalid board size: ${String(size)}. Expected integer between 2 and 12.`)
  }
  return Array.from({ length: size }, () => Array<number>(size).fill(0))
}

export function cloneBoard(board: Board): Board {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE)) {
    throw new TypeError('Invalid board structure.')
  }
  return board.map((row) => row.slice())
}

/**
 * Validate and sanitize a numeric tile value for line operations.
 * Negative, NaN, Infinity, or non-integer values are treated as 0.
 */
function sanitizeTile(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value) || value <= 0) {
    return 0
  }
  return value
}

/**
 * Slide a single 1D line toward index 0 (left), merging equal adjacent tiles at most once per move.
 * Example: [2, 2, 2, 2] -> { line: [4, 4, 0, 0], scoreGained: 8, moved: true, mergedIndices: [0, 1] }
 */
export function slideLineLeft(input: readonly number[]): LineSlideResult {
  if (!Array.isArray(input) || input.length === 0) {
    return { line: [], scoreGained: 0, moved: false, mergedIndices: [] }
  }

  const len = input.length
  const sanitized = input.map(sanitizeTile)
  const nonZero = sanitized.filter((v) => v > 0)

  const merged: number[] = []
  const mergedIndices: number[] = []
  let scoreGained = 0

  let i = 0
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const value = nonZero[i] * 2
      mergedIndices.push(merged.length)
      merged.push(value)
      scoreGained += value
      i += 2
    } else {
      merged.push(nonZero[i])
      i += 1
    }
  }

  while (merged.length < len) {
    merged.push(0)
  }

  let moved = false
  for (let idx = 0; idx < len; idx++) {
    if (merged[idx] !== sanitized[idx]) {
      moved = true
      break
    }
  }

  return { line: merged, scoreGained, moved, mergedIndices }
}

/**
 * Pure board move without spawning a new random tile.
 * Never mutates the input board. Invalid board or direction safely returns an unchanged result.
 */
export function moveBoard(board: Board, direction: Direction): MoveResult {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE) || !isValidDirection(direction)) {
    const safeBoard = Array.isArray(board) && board.every((row) => Array.isArray(row))
      ? board.map((row) => row.map(sanitizeTile))
      : createEmptyBoard(BOARD_SIZE)
    return { board: safeBoard, scoreGained: 0, moved: false, mergedCells: [] }
  }

  const size = board.length
  const next = createEmptyBoard(size)
  const mergedCells: CellPosition[] = []
  let scoreGained = 0
  let moved = false

  if (direction === 'left' || direction === 'right') {
    for (let r = 0; r < size; r++) {
      const row = direction === 'left' ? board[r].slice() : board[r].slice().reverse()
      const res = slideLineLeft(row)
      const outRow = direction === 'left' ? res.line : res.line.slice().reverse()
      next[r] = outRow
      scoreGained += res.scoreGained
      if (res.moved) moved = true
      for (const mIdx of res.mergedIndices) {
        const col = direction === 'left' ? mIdx : size - 1 - mIdx
        mergedCells.push({ row: r, col })
      }
    }
  } else {
    for (let c = 0; c < size; c++) {
      const colValues: number[] = []
      for (let r = 0; r < size; r++) {
        colValues.push(board[r][c])
      }
      const line = direction === 'up' ? colValues : colValues.reverse()
      const res = slideLineLeft(line)
      const outCol = direction === 'up' ? res.line : res.line.slice().reverse()
      for (let r = 0; r < size; r++) {
        next[r][c] = outCol[r]
      }
      scoreGained += res.scoreGained
      if (res.moved) moved = true
      for (const mIdx of res.mergedIndices) {
        const row = direction === 'up' ? mIdx : size - 1 - mIdx
        mergedCells.push({ row, col: c })
      }
    }
  }

  return { board: next, scoreGained, moved, mergedCells }
}

export function getEmptyCells(board: Board): CellPosition[] {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE)) {
    return []
  }
  const empty: CellPosition[] = []
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) {
        empty.push({ row: r, col: c })
      }
    }
  }
  return empty
}

/**
 * Spawn a single tile (2 with 90% probability, 4 with 10% probability) in a random empty cell.
 * Never mutates the input board.
 */
export function spawnRandomTile(
  board: Board,
  rng?: () => number,
): { board: Board; spawnedCell: CellPosition | null; value: number | null } {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE)) {
    return { board: createEmptyBoard(BOARD_SIZE), spawnedCell: null, value: null }
  }
  const empty = getEmptyCells(board)
  if (empty.length === 0) {
    return { board: cloneBoard(board), spawnedCell: null, value: null }
  }
  const pickIdx = Math.min(empty.length - 1, Math.floor(normalizeRngSample(rng) * empty.length))
  const value = normalizeRngSample(rng) < FOUR_SPAWN_PROBABILITY ? 4 : 2
  const pos = empty[pickIdx]
  const next = cloneBoard(board)
  next[pos.row][pos.col] = value
  return { board: next, spawnedCell: pos, value }
}

export function getMaxTile(board: Board): number {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE)) {
    return 0
  }
  let max = 0
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] > max) max = board[r][c]
    }
  }
  return max
}

export function hasReachedTarget(board: Board, target: number = DEFAULT_TARGET_TILE): boolean {
  if (!Number.isFinite(target) || target <= 0) return false
  return getMaxTile(board) >= target
}

/**
 * Returns true if at least one empty cell exists or two orthogonally adjacent tiles can merge.
 */
export function canMove(board: Board): boolean {
  if (!isValidBoard(board, Array.isArray(board) ? board.length : BOARD_SIZE)) {
    return false
  }
  const size = board.length
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = board[r][c]
      if (val === 0) return true
      if (c + 1 < size && board[r][c + 1] === val) return true
      if (r + 1 < size && board[r + 1][c] === val) return true
    }
  }
  return false
}

export function isGameOver(board: Board): boolean {
  return !canMove(board)
}

export function updateBestScore(score: number, bestScore: number): number {
  const safeScore = typeof score === 'number' && Number.isFinite(score) && score > 0 ? Math.floor(score) : 0
  const safeBest = typeof bestScore === 'number' && Number.isFinite(bestScore) && bestScore > 0 ? Math.floor(bestScore) : 0
  return safeScore > safeBest ? safeScore : safeBest
}

/**
 * Create a fresh 2048 game state with 2 initial tiles spawned.
 * Preserves the provided in-memory bestScore when restarting.
 */
export function createGame(options?: {
  size?: number
  targetTile?: number
  bestScore?: number
  rng?: () => number
}): Game2048State {
  const size = options?.size ?? BOARD_SIZE
  const targetTile =
    typeof options?.targetTile === 'number' && Number.isInteger(options.targetTile) && options.targetTile >= 4
      ? options.targetTile
      : DEFAULT_TARGET_TILE
  const bestScore = updateBestScore(0, options?.bestScore ?? 0)
  const rng = options?.rng

  let board = createEmptyBoard(size)
  const first = spawnRandomTile(board, rng)
  board = first.board
  const second = spawnRandomTile(board, rng)
  board = second.board

  return {
    board,
    score: 0,
    bestScore,
    moves: 0,
    maxTile: getMaxTile(board),
    targetTile,
    hasWon: false,
    keepPlaying: false,
    status: 'playing',
    lastScoreDelta: 0,
    spawnedCell: second.spawnedCell,
    mergedCells: [],
  }
}

/**
 * Apply a directional move to the current game state.
 * Safe against invalid directions, game-over states, and paused win overlays.
 */
export function applyMove(
  state: Game2048State,
  direction: Direction,
  rng?: () => number,
): Game2048ActionResult {
  if (!state || !isValidBoard(state.board, Array.isArray(state.board) ? state.board.length : BOARD_SIZE)) {
    const fallback = createGame({ rng })
    return {
      state: fallback,
      moved: false,
      spawnedCell: null,
      mergedCells: [],
      scoreGained: 0,
    }
  }

  if (!isValidDirection(direction) || state.status === 'over' || state.status === 'won') {
    return {
      state,
      moved: false,
      spawnedCell: null,
      mergedCells: [],
      scoreGained: 0,
    }
  }

  const moveResult = moveBoard(state.board, direction)
  if (!moveResult.moved) {
    return {
      state,
      moved: false,
      spawnedCell: null,
      mergedCells: [],
      scoreGained: 0,
    }
  }

  const spawned = spawnRandomTile(moveResult.board, rng)
  const nextBoard = spawned.board
  const nextScore = state.score + moveResult.scoreGained
  const nextBest = updateBestScore(nextScore, state.bestScore)
  const maxTile = getMaxTile(nextBoard)
  const reachedTarget = maxTile >= state.targetTile
  const hasWon = state.hasWon || reachedTarget
  const stuck = !canMove(nextBoard)

  let nextStatus: Game2048Status = 'playing'
  if (reachedTarget && !state.hasWon && !state.keepPlaying) {
    nextStatus = 'won'
  } else if (stuck) {
    nextStatus = 'over'
  }

  const nextState: Game2048State = {
    board: nextBoard,
    score: nextScore,
    bestScore: nextBest,
    moves: state.moves + 1,
    maxTile,
    targetTile: state.targetTile,
    hasWon,
    keepPlaying: state.keepPlaying,
    status: nextStatus,
    lastScoreDelta: moveResult.scoreGained,
    spawnedCell: spawned.spawnedCell,
    mergedCells: moveResult.mergedCells,
  }

  return {
    state: nextState,
    moved: true,
    spawnedCell: spawned.spawnedCell,
    mergedCells: moveResult.mergedCells,
    scoreGained: moveResult.scoreGained,
  }
}

/**
 * Resume play after reaching the 2048 target tile.
 */
export function continueAfterWin(state: Game2048State): Game2048State {
  if (!state || state.status !== 'won') return state
  const stuck = !canMove(state.board)
  return {
    ...state,
    keepPlaying: true,
    status: stuck ? 'over' : 'playing',
  }
}

export function isCellInList(cells: readonly CellPosition[], row: number, col: number): boolean {
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].row === row && cells[i].col === col) return true
  }
  return false
}
