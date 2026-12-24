export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type PuzzleSize = 3 | 4 | 5

export type MoveDirection = 'up' | 'down' | 'left' | 'right'

export type GameStatus = 'idle' | 'playing' | 'solved'

export interface PuzzleDifficultyMeta {
  size: PuzzleSize
  tileCount: number
  defaultShuffleSteps: number
}

export const SUPPORTED_SIZES: readonly PuzzleSize[] = [3, 4, 5] as const

export const SUPPORTED_DIRECTIONS: readonly MoveDirection[] = [
  'up',
  'down',
  'left',
  'right',
] as const

export const DIFFICULTY_CONFIG: Record<PuzzleSize, PuzzleDifficultyMeta> = {
  3: { size: 3, tileCount: 8, defaultShuffleSteps: 60 },
  4: { size: 4, tileCount: 15, defaultShuffleSteps: 120 },
  5: { size: 5, tileCount: 24, defaultShuffleSteps: 200 },
}

export interface PuzzleState {
  size: PuzzleSize
  board: readonly number[]
  emptyIndex: number
  moves: number
  status: GameStatus
  startedAtMs: number | null
  completedAtMs: number | null
  elapsedMs: number
  shuffleSteps: number
  lastMovedTile: number | null
}

export type MoveFailureReason =
  | 'invalid_state'
  | 'solved'
  | 'invalid_index'
  | 'invalid_direction'
  | 'out_of_bounds'
  | 'empty_slot'
  | 'not_adjacent'

export interface MoveResult {
  state: PuzzleState
  moved: boolean
  tile: number | null
  reason?: MoveFailureReason
}

export interface BestRecord {
  moves: number
  elapsedMs: number
}

export type BestRecords = Record<PuzzleSize, BestRecord | null>

export interface ShuffleResult {
  board: number[]
  emptyIndex: number
  steps: number
}

export interface CreateInitialStateOptions {
  rng?: () => number
  shuffleSteps?: number
}

function sanitizeRandom(rng: () => number): number {
  const raw = rng()
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - 1e-12
  return raw
}

function sanitizeTimestamp(nowMs: unknown): number | null {
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return null
  }
  return Math.floor(nowMs)
}

export function isValidSize(size: unknown): size is PuzzleSize {
  return size === 3 || size === 4 || size === 5
}

export function isValidDirection(direction: unknown): direction is MoveDirection {
  return (
    direction === 'up' ||
    direction === 'down' ||
    direction === 'left' ||
    direction === 'right'
  )
}

export function createSolvedBoard(size: PuzzleSize): number[] {
  const safeSize: PuzzleSize = isValidSize(size) ? size : 4
  const total = safeSize * safeSize
  const board = new Array<number>(total)
  for (let i = 0; i < total - 1; i++) {
    board[i] = i + 1
  }
  board[total - 1] = 0
  return board
}

export function isValidBoard(board: unknown, size: unknown): board is number[] {
  if (!isValidSize(size) || !Array.isArray(board)) return false
  const total = size * size
  if (board.length !== total) return false
  const seen = new Uint8Array(total)
  for (let i = 0; i < total; i++) {
    const val = board[i]
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val >= total) {
      return false
    }
    if (seen[val] === 1) return false
    seen[val] = 1
  }
  return true
}

export function isValidState(state: unknown): state is PuzzleState {
  if (!state || typeof state !== 'object') return false
  const s = state as Partial<PuzzleState>
  if (!isValidSize(s.size)) return false
  if (!isValidBoard(s.board, s.size)) return false
  if (
    typeof s.emptyIndex !== 'number' ||
    !Number.isInteger(s.emptyIndex) ||
    s.emptyIndex < 0 ||
    s.emptyIndex >= s.board.length
  ) {
    return false
  }
  if (s.board[s.emptyIndex] !== 0) return false
  if (typeof s.moves !== 'number' || !Number.isInteger(s.moves) || s.moves < 0) {
    return false
  }
  if (s.status !== 'idle' && s.status !== 'playing' && s.status !== 'solved') {
    return false
  }
  if (typeof s.elapsedMs !== 'number' || !Number.isFinite(s.elapsedMs) || s.elapsedMs < 0) {
    return false
  }
  return true
}

export function countInversions(board: readonly number[]): number {
  let inversions = 0
  for (let i = 0; i < board.length; i++) {
    const a = board[i]
    if (a === 0) continue
    for (let j = i + 1; j < board.length; j++) {
      const b = board[j]
      if (b === 0) continue
      if (a > b) inversions++
    }
  }
  return inversions
}

/**
 * Standard N-puzzle solvability test for goal state [1, 2, ..., N^2-1, 0]:
 * - Odd width (3x3, 5x5): solvable iff inversion count is even.
 * - Even width (4x4): solvable iff (inversions + emptyRowFromBottom) is odd,
 *   where emptyRowFromBottom is 1-indexed from the bottom row.
 */
export function isSolvable(board: readonly number[], size: number): boolean {
  if (!isValidSize(size) || !isValidBoard(board, size)) return false
  const inversions = countInversions(board)
  if (size % 2 === 1) {
    return inversions % 2 === 0
  }
  const emptyIndex = board.indexOf(0)
  const emptyRowFromTop = Math.floor(emptyIndex / size)
  const emptyRowFromBottom = size - emptyRowFromTop
  return (inversions + emptyRowFromBottom) % 2 === 1
}

export function isSolvedBoard(board: readonly number[], size: number): boolean {
  if (!isValidSize(size) || !isValidBoard(board, size)) return false
  const total = size * size
  for (let i = 0; i < total - 1; i++) {
    if (board[i] !== i + 1) return false
  }
  return board[total - 1] === 0
}

export function getRowCol(index: number, size: number): { row: number; col: number } {
  return {
    row: Math.floor(index / size),
    col: index % size,
  }
}

export function getAdjacentIndices(emptyIndex: number, size: number): number[] {
  if (!isValidSize(size) || !Number.isInteger(emptyIndex)) return []
  const total = size * size
  if (emptyIndex < 0 || emptyIndex >= total) return []
  const { row, col } = getRowCol(emptyIndex, size)
  const neighbors: number[] = []
  if (row > 0) neighbors.push(emptyIndex - size)
  if (row < size - 1) neighbors.push(emptyIndex + size)
  if (col > 0) neighbors.push(emptyIndex - 1)
  if (col < size - 1) neighbors.push(emptyIndex + 1)
  return neighbors
}

export function canMoveTile(
  board: readonly number[],
  size: number,
  tileIndex: number
): boolean {
  if (!isValidSize(size) || !isValidBoard(board, size)) return false
  if (typeof tileIndex !== 'number' || !Number.isInteger(tileIndex)) return false
  if (tileIndex < 0 || tileIndex >= size * size) return false
  if (board[tileIndex] === 0) return false
  const emptyIndex = board.indexOf(0)
  const a = getRowCol(tileIndex, size)
  const b = getRowCol(emptyIndex, size)
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1
}

/**
 * Tile-centric direction mapping:
 * - 'up' moves the tile BELOW the empty slot UP into the empty slot.
 * - 'down' moves the tile ABOVE the empty slot DOWN into the empty slot.
 * - 'left' moves the tile RIGHT of the empty slot LEFT into the empty slot.
 * - 'right' moves the tile LEFT of the empty slot RIGHT into the empty slot.
 */
export function getTileIndexForDirection(
  emptyIndex: number,
  size: number,
  direction: MoveDirection
): number | null {
  if (!isValidSize(size) || !isValidDirection(direction)) return null
  if (!Number.isInteger(emptyIndex) || emptyIndex < 0 || emptyIndex >= size * size) {
    return null
  }
  const { row, col } = getRowCol(emptyIndex, size)
  switch (direction) {
    case 'up':
      return row < size - 1 ? emptyIndex + size : null
    case 'down':
      return row > 0 ? emptyIndex - size : null
    case 'left':
      return col < size - 1 ? emptyIndex + 1 : null
    case 'right':
      return col > 0 ? emptyIndex - 1 : null
  }
}

/**
 * Shuffle by performing random legal moves from the solved state.
 * This mathematically guarantees solvability without risking parity errors.
 * Immediately backtracking to the previous blank position is avoided.
 */
export function shuffleBoard(
  size: PuzzleSize,
  rng: () => number = Math.random,
  steps?: number
): ShuffleResult {
  const safeSize: PuzzleSize = isValidSize(size) ? size : 4
  const defaultSteps = DIFFICULTY_CONFIG[safeSize].defaultShuffleSteps
  const requestedSteps =
    typeof steps === 'number' && Number.isInteger(steps) && steps > 0
      ? Math.min(steps, 2000)
      : defaultSteps

  const board = createSolvedBoard(safeSize)
  let emptyIndex = board.length - 1
  let prevEmptyIndex = -1
  let performed = 0

  for (let i = 0; i < requestedSteps; i++) {
    const neighbors = getAdjacentIndices(emptyIndex, safeSize)
    const candidates =
      neighbors.length > 1
        ? neighbors.filter((idx) => idx !== prevEmptyIndex)
        : neighbors
    const pick = Math.floor(sanitizeRandom(rng) * candidates.length)
    const targetIndex = candidates[pick] ?? candidates[0]
    board[emptyIndex] = board[targetIndex]
    board[targetIndex] = 0
    prevEmptyIndex = emptyIndex
    emptyIndex = targetIndex
    performed++
  }

  // Ensure the shuffled board is never accidentally left in the solved state.
  let guard = 0
  while (isSolvedBoard(board, safeSize) && guard < 10) {
    const neighbors = getAdjacentIndices(emptyIndex, safeSize)
    const candidates =
      neighbors.length > 1
        ? neighbors.filter((idx) => idx !== prevEmptyIndex)
        : neighbors
    const pick = Math.floor(sanitizeRandom(rng) * candidates.length)
    const targetIndex = candidates[pick] ?? candidates[0]
    board[emptyIndex] = board[targetIndex]
    board[targetIndex] = 0
    prevEmptyIndex = emptyIndex
    emptyIndex = targetIndex
    performed++
    guard++
  }

  return { board, emptyIndex, steps: performed }
}

/**
 * Create a state from an explicit board (validates permutation and solvability).
 * Returns null if the board is invalid or unsolvable.
 */
export function createStateFromBoard(
  board: readonly number[],
  size: PuzzleSize,
  shuffleSteps = 0
): PuzzleState | null {
  if (!isValidSize(size) || !isValidBoard(board, size)) return null
  if (!isSolvable(board, size)) return null
  const copy = board.slice()
  const emptyIndex = copy.indexOf(0)
  const solved = isSolvedBoard(copy, size)
  return {
    size,
    board: copy,
    emptyIndex,
    moves: 0,
    status: solved ? 'solved' : 'idle',
    startedAtMs: null,
    completedAtMs: null,
    elapsedMs: 0,
    shuffleSteps:
      typeof shuffleSteps === 'number' && Number.isInteger(shuffleSteps) && shuffleSteps >= 0
        ? shuffleSteps
        : 0,
    lastMovedTile: null,
  }
}

export function createInitialState(
  size: PuzzleSize = 4,
  options: CreateInitialStateOptions = {}
): PuzzleState {
  const safeSize: PuzzleSize = isValidSize(size) ? size : 4
  const rng = typeof options.rng === 'function' ? options.rng : Math.random
  const { board, emptyIndex, steps } = shuffleBoard(
    safeSize,
    rng,
    options.shuffleSteps
  )
  return {
    size: safeSize,
    board,
    emptyIndex,
    moves: 0,
    status: 'idle',
    startedAtMs: null,
    completedAtMs: null,
    elapsedMs: 0,
    shuffleSteps: steps,
    lastMovedTile: null,
  }
}

export function applyTileMove(
  state: PuzzleState,
  tileIndex: number,
  nowMs?: number
): MoveResult {
  if (!isValidState(state)) {
    return { state, moved: false, tile: null, reason: 'invalid_state' }
  }
  if (state.status === 'solved') {
    return { state, moved: false, tile: null, reason: 'solved' }
  }
  if (typeof tileIndex !== 'number' || !Number.isInteger(tileIndex)) {
    return { state, moved: false, tile: null, reason: 'invalid_index' }
  }
  if (tileIndex < 0 || tileIndex >= state.size * state.size) {
    return { state, moved: false, tile: null, reason: 'out_of_bounds' }
  }
  if (tileIndex === state.emptyIndex || state.board[tileIndex] === 0) {
    return { state, moved: false, tile: null, reason: 'empty_slot' }
  }
  const tilePos = getRowCol(tileIndex, state.size)
  const emptyPos = getRowCol(state.emptyIndex, state.size)
  if (Math.abs(tilePos.row - emptyPos.row) + Math.abs(tilePos.col - emptyPos.col) !== 1) {
    return { state, moved: false, tile: null, reason: 'not_adjacent' }
  }

  const nextBoard = state.board.slice()
  const movedTile = nextBoard[tileIndex]
  nextBoard[state.emptyIndex] = movedTile
  nextBoard[tileIndex] = 0

  const ts = sanitizeTimestamp(nowMs)
  const nextStartedAtMs = state.startedAtMs ?? ts
  const nextElapsedMs =
    nextStartedAtMs !== null && ts !== null && ts >= nextStartedAtMs
      ? ts - nextStartedAtMs
      : state.elapsedMs
  const solved = isSolvedBoard(nextBoard, state.size)

  const nextState: PuzzleState = {
    size: state.size,
    board: nextBoard,
    emptyIndex: tileIndex,
    moves: state.moves + 1,
    status: solved ? 'solved' : 'playing',
    startedAtMs: nextStartedAtMs,
    completedAtMs: solved ? ts : null,
    elapsedMs: nextElapsedMs,
    shuffleSteps: state.shuffleSteps,
    lastMovedTile: movedTile,
  }

  return { state: nextState, moved: true, tile: movedTile }
}

export function applyDirectionMove(
  state: PuzzleState,
  direction: MoveDirection,
  nowMs?: number
): MoveResult {
  if (!isValidState(state)) {
    return { state, moved: false, tile: null, reason: 'invalid_state' }
  }
  if (state.status === 'solved') {
    return { state, moved: false, tile: null, reason: 'solved' }
  }
  if (!isValidDirection(direction)) {
    return { state, moved: false, tile: null, reason: 'invalid_direction' }
  }
  const tileIndex = getTileIndexForDirection(state.emptyIndex, state.size, direction)
  if (tileIndex === null) {
    return { state, moved: false, tile: null, reason: 'out_of_bounds' }
  }
  return applyTileMove(state, tileIndex, nowMs)
}

export function getElapsedMs(state: PuzzleState, nowMs: number): number {
  if (!isValidState(state)) return 0
  if (state.status !== 'playing' || state.startedAtMs === null) {
    return state.elapsedMs
  }
  const ts = sanitizeTimestamp(nowMs)
  if (ts === null || ts < state.startedAtMs) return state.elapsedMs
  return Math.max(state.elapsedMs, ts - state.startedAtMs)
}

export function tickElapsed(state: PuzzleState, nowMs: number): PuzzleState {
  if (!isValidState(state) || state.status !== 'playing' || state.startedAtMs === null) {
    return state
  }
  const nextElapsed = getElapsedMs(state, nowMs)
  if (nextElapsed === state.elapsedMs) return state
  return { ...state, elapsedMs: nextElapsed }
}

export function countCorrectTiles(board: readonly number[], size: number): number {
  if (!isValidSize(size) || !isValidBoard(board, size)) return 0
  let correct = 0
  const total = size * size
  for (let i = 0; i < total - 1; i++) {
    if (board[i] === i + 1) correct++
  }
  return correct
}

export function countMisplacedTiles(board: readonly number[], size: number): number {
  if (!isValidSize(size) || !isValidBoard(board, size)) return 0
  return size * size - 1 - countCorrectTiles(board, size)
}

export function getManhattanDistance(board: readonly number[], size: number): number {
  if (!isValidSize(size) || !isValidBoard(board, size)) return 0
  let distance = 0
  for (let i = 0; i < board.length; i++) {
    const val = board[i]
    if (val === 0) continue
    const goalIndex = val - 1
    const cur = getRowCol(i, size)
    const goal = getRowCol(goalIndex, size)
    distance += Math.abs(cur.row - goal.row) + Math.abs(cur.col - goal.col)
  }
  return distance
}

export function formatDuration(ms: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) {
    return '00:00'
  }
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function createEmptyBestRecords(): BestRecords {
  return {
    3: null,
    4: null,
    5: null,
  }
}

export function updateBestRecords(
  records: BestRecords,
  size: PuzzleSize,
  moves: number,
  elapsedMs: number
): BestRecords {
  if (!isValidSize(size)) return records
  if (typeof moves !== 'number' || !Number.isInteger(moves) || moves < 0) {
    return records
  }
  if (typeof elapsedMs !== 'number' || !Number.isFinite(elapsedMs) || elapsedMs < 0) {
    return records
  }
  const current = records[size]
  if (
    current &&
    (moves > current.moves || (moves === current.moves && elapsedMs >= current.elapsedMs))
  ) {
    return records
  }
  return {
    ...records,
    [size]: { moves, elapsedMs: Math.floor(elapsedMs) },
  }
}
