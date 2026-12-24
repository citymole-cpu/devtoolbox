export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type MinesweeperDifficulty = 'beginner' | 'intermediate' | 'expert'

export type GameStatus = 'ready' | 'playing' | 'won' | 'lost'

export type MinesweeperErrorCode = 'INVALID_DIMENSIONS' | 'INVALID_MINE_COUNT' | 'INVALID_COORDINATE'

export interface MinesweeperConfig {
  rows: number
  cols: number
  mines: number
}

export interface CellCoord {
  row: number
  col: number
}

export interface MinesweeperCell {
  row: number
  col: number
  isMine: boolean
  isRevealed: boolean
  isFlagged: boolean
  /** Number of adjacent mines in the 8 surrounding cells (0-8). */
  adjacentMines: number
}

export interface MinesweeperState {
  rows: number
  cols: number
  mineCount: number
  status: GameStatus
  minesPlaced: boolean
  cells: MinesweeperCell[]
  explodedCell: CellCoord | null
  revealedSafeCount: number
  flaggedCount: number
  moves: number
}

export interface MinesweeperValidationResult {
  ok: boolean
  errorCode?: MinesweeperErrorCode
}

export interface MinesweeperActionResult {
  state: MinesweeperState
  changed: boolean
  revealedCount: number
  hitMine: boolean
  errorCode?: MinesweeperErrorCode
}

export const MIN_BOARD_SIZE = 2
export const MAX_BOARD_ROWS = 40
export const MAX_BOARD_COLS = 50

export const SUPPORTED_DIFFICULTIES: MinesweeperDifficulty[] = [
  'beginner',
  'intermediate',
  'expert',
]

export const DIFFICULTY_SPECS: Record<MinesweeperDifficulty, MinesweeperConfig> = {
  beginner: { rows: 9, cols: 9, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
}

const NEIGHBOR_OFFSETS: readonly [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

export function cellIndex(cols: number, row: number, col: number): number {
  return row * cols + col
}

export function inBounds(rows: number, cols: number, row: number, col: number): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < rows &&
    col >= 0 &&
    col < cols
  )
}

export function validateConfig(
  rows: number,
  cols: number,
  mines: number
): MinesweeperValidationResult {
  if (
    typeof rows !== 'number' ||
    typeof cols !== 'number' ||
    !Number.isFinite(rows) ||
    !Number.isFinite(cols) ||
    !Number.isInteger(rows) ||
    !Number.isInteger(cols) ||
    rows < MIN_BOARD_SIZE ||
    rows > MAX_BOARD_ROWS ||
    cols < MIN_BOARD_SIZE ||
    cols > MAX_BOARD_COLS
  ) {
    return { ok: false, errorCode: 'INVALID_DIMENSIONS' }
  }

  const totalCells = rows * cols
  if (
    typeof mines !== 'number' ||
    !Number.isFinite(mines) ||
    !Number.isInteger(mines) ||
    mines < 1 ||
    mines >= totalCells
  ) {
    return { ok: false, errorCode: 'INVALID_MINE_COUNT' }
  }

  return { ok: true }
}

function safeRngUnit(rng?: () => number): number {
  if (typeof rng !== 'function') return Math.random()
  const raw = rng()
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - Number.EPSILON
  return raw
}

function randomInt(maxExclusive: number, rng?: () => number): number {
  if (maxExclusive <= 1) return 0
  return Math.floor(safeRngUnit(rng) * maxExclusive)
}

function cloneCells(cells: MinesweeperCell[]): MinesweeperCell[] {
  return cells.map(cell => ({ ...cell }))
}

export function getNeighborCoords(
  rows: number,
  cols: number,
  row: number,
  col: number
): CellCoord[] {
  if (!inBounds(rows, cols, row, col)) return []
  const result: CellCoord[] = []
  for (const [dr, dc] of NEIGHBOR_OFFSETS) {
    const nr = row + dr
    const nc = col + dc
    if (inBounds(rows, cols, nr, nc)) {
      result.push({ row: nr, col: nc })
    }
  }
  return result
}

/**
 * Pure helper to calculate adjacent mine counts for a row-major mine boolean mask.
 * Returns null if dimensions or mask length are invalid.
 */
export function computeAdjacentCounts(
  rows: number,
  cols: number,
  mines: readonly boolean[]
): number[] | null {
  if (
    typeof rows !== 'number' ||
    typeof cols !== 'number' ||
    !Number.isInteger(rows) ||
    !Number.isInteger(cols) ||
    rows < 1 ||
    cols < 1 ||
    !Array.isArray(mines) ||
    mines.length !== rows * cols
  ) {
    return null
  }

  const counts = new Array<number>(rows * cols).fill(0)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = cellIndex(cols, r, c)
      if (!mines[idx]) continue
      for (const [dr, dc] of NEIGHBOR_OFFSETS) {
        const nr = r + dr
        const nc = c + dc
        if (inBounds(rows, cols, nr, nc)) {
          counts[cellIndex(cols, nr, nc)]++
        }
      }
    }
  }
  return counts
}

/**
 * Creates a fresh uninitialized game board (mines are placed on first click for guaranteed safety).
 * Throws an Error only if called with invalid dimensions/mines; prefer `tryCreateGame` for untrusted inputs.
 */
export function createGame(
  difficultyOrConfig: MinesweeperDifficulty | MinesweeperConfig = 'beginner'
): MinesweeperState {
  const config =
    typeof difficultyOrConfig === 'string'
      ? DIFFICULTY_SPECS[difficultyOrConfig] ?? DIFFICULTY_SPECS.beginner
      : difficultyOrConfig

  const check = validateConfig(config?.rows, config?.cols, config?.mines)
  if (!check.ok) {
    throw new Error(`Invalid Minesweeper configuration: ${check.errorCode}`)
  }

  const { rows, cols, mines } = config
  const cells: MinesweeperCell[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        row: r,
        col: c,
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        adjacentMines: 0,
      })
    }
  }

  return {
    rows,
    cols,
    mineCount: mines,
    status: 'ready',
    minesPlaced: false,
    cells,
    explodedCell: null,
    revealedSafeCount: 0,
    flaggedCount: 0,
    moves: 0,
  }
}

export function tryCreateGame(
  rows: number,
  cols: number,
  mines: number
): { ok: true; state: MinesweeperState } | { ok: false; errorCode: MinesweeperErrorCode } {
  const check = validateConfig(rows, cols, mines)
  if (!check.ok) {
    return { ok: false, errorCode: check.errorCode! }
  }
  return { ok: true, state: createGame({ rows, cols, mines }) }
}

/**
 * Pure mine placement that guarantees (safeRow, safeCol) is never a mine.
 * When space permits, also excludes the 3x3 neighborhood so the first click opens a clear zone.
 */
export function placeMines(
  state: MinesweeperState,
  safeRow: number,
  safeCol: number,
  rng?: () => number
): MinesweeperState {
  if (!state || !inBounds(state.rows, state.cols, safeRow, safeCol)) {
    return state
  }
  if (state.minesPlaced) {
    return state
  }

  const { rows, cols, mineCount } = state
  const totalCells = rows * cols
  const safeIdx = cellIndex(cols, safeRow, safeCol)

  const protectedZone = new Set<number>([safeIdx])
  for (const n of getNeighborCoords(rows, cols, safeRow, safeCol)) {
    protectedZone.add(cellIndex(cols, n.row, n.col))
  }

  // Use the full 3x3 safe zone when enough candidate cells remain; otherwise protect only the first-click cell.
  const useFullSafeZone = totalCells - protectedZone.size >= mineCount
  const candidates: number[] = []
  for (let i = 0; i < totalCells; i++) {
    if (useFullSafeZone) {
      if (!protectedZone.has(i)) candidates.push(i)
    } else if (i !== safeIdx) {
      candidates.push(i)
    }
  }

  // Fisher-Yates shuffle on candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng)
    const tmp = candidates[i]
    candidates[i] = candidates[j]
    candidates[j] = tmp
  }

  const mineMask = new Array<boolean>(totalCells).fill(false)
  for (let i = 0; i < mineCount; i++) {
    mineMask[candidates[i]] = true
  }

  const counts = computeAdjacentCounts(rows, cols, mineMask) ?? new Array<number>(totalCells).fill(0)
  const cells: MinesweeperCell[] = state.cells.map((cell, idx) => ({
    ...cell,
    isMine: mineMask[idx],
    adjacentMines: counts[idx],
  }))

  return {
    ...state,
    minesPlaced: true,
    cells,
  }
}

export function getRemainingMines(state: MinesweeperState): number {
  if (!state) return 0
  return state.mineCount - state.flaggedCount
}

export function getSafeCellTotal(state: MinesweeperState): number {
  if (!state) return 0
  return state.rows * state.cols - state.mineCount
}

/**
 * Computes game status from board cells without mutating input.
 */
export function evaluateBoardStatus(
  rows: number,
  cols: number,
  mineCount: number,
  cells: readonly MinesweeperCell[]
): GameStatus {
  let hasRevealedSafe = false
  let revealedSafe = 0
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]
    if (cell.isRevealed) {
      if (cell.isMine) return 'lost'
      hasRevealedSafe = true
      revealedSafe++
    }
  }
  const safeTotal = rows * cols - mineCount
  if (revealedSafe === safeTotal && safeTotal > 0) return 'won'
  return hasRevealedSafe ? 'playing' : 'ready'
}

function finalizeWin(cells: MinesweeperCell[]): number {
  let flaggedCount = 0
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]
    if (cell.isMine && !cell.isFlagged) {
      cells[i] = { ...cell, isFlagged: true }
    }
    if (cells[i].isFlagged) flaggedCount++
  }
  return flaggedCount
}

function finalizeLoss(cells: MinesweeperCell[]): void {
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]
    if (cell.isMine && !cell.isFlagged && !cell.isRevealed) {
      cells[i] = { ...cell, isRevealed: true }
    }
  }
}

/**
 * Iterative BFS flood-fill reveal starting from (startRow, startCol).
 * Guarantees first-click safety when mines have not yet been placed.
 */
export function revealCell(
  state: MinesweeperState,
  startRow: number,
  startCol: number,
  rng?: () => number
): MinesweeperActionResult {
  if (!state || !inBounds(state.rows, state.cols, startRow, startCol)) {
    return {
      state,
      changed: false,
      revealedCount: 0,
      hitMine: false,
      errorCode: 'INVALID_COORDINATE',
    }
  }

  if (state.status === 'won' || state.status === 'lost') {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const startIdx = cellIndex(state.cols, startRow, startCol)
  const initialTarget = state.cells[startIdx]
  if (!initialTarget || initialTarget.isRevealed || initialTarget.isFlagged) {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const prepared = state.minesPlaced ? state : placeMines(state, startRow, startCol, rng)
  const { rows, cols, mineCount } = prepared
  const cells = cloneCells(prepared.cells)
  const target = cells[startIdx]

  if (target.isMine) {
    cells[startIdx] = { ...target, isRevealed: true }
    finalizeLoss(cells)
    return {
      state: {
        ...prepared,
        status: 'lost',
        cells,
        explodedCell: { row: startRow, col: startCol },
        moves: prepared.moves + 1,
      },
      changed: true,
      revealedCount: 1,
      hitMine: true,
    }
  }

  // Iterative BFS flood fill for blank (adjacentMines === 0) regions
  const totalCells = rows * cols
  const visited = new Uint8Array(totalCells)
  const queue: number[] = [startIdx]
  visited[startIdx] = 1
  let head = 0
  let revealedNow = 0

  while (head < queue.length) {
    const idx = queue[head++]
    const cell = cells[idx]
    if (cell.isRevealed || cell.isFlagged || cell.isMine) continue

    cells[idx] = { ...cell, isRevealed: true }
    revealedNow++

    if (cell.adjacentMines === 0) {
      for (const [dr, dc] of NEIGHBOR_OFFSETS) {
        const nr = cell.row + dr
        const nc = cell.col + dc
        if (!inBounds(rows, cols, nr, nc)) continue
        const ni = cellIndex(cols, nr, nc)
        if (!visited[ni] && !cells[ni].isRevealed && !cells[ni].isFlagged && !cells[ni].isMine) {
          visited[ni] = 1
          queue.push(ni)
        }
      }
    }
  }

  const revealedSafeCount = prepared.revealedSafeCount + revealedNow
  const safeTotal = rows * cols - mineCount
  const won = revealedSafeCount >= safeTotal
  const flaggedCount = won ? finalizeWin(cells) : prepared.flaggedCount

  return {
    state: {
      ...prepared,
      status: won ? 'won' : 'playing',
      cells,
      revealedSafeCount,
      flaggedCount,
      moves: prepared.moves + 1,
    },
    changed: revealedNow > 0,
    revealedCount: revealedNow,
    hitMine: false,
  }
}

/**
 * Toggles a flag on an unrevealed cell. Returns unchanged state on invalid coords or finished games.
 */
export function toggleFlag(
  state: MinesweeperState,
  row: number,
  col: number
): MinesweeperActionResult {
  if (!state || !inBounds(state.rows, state.cols, row, col)) {
    return {
      state,
      changed: false,
      revealedCount: 0,
      hitMine: false,
      errorCode: 'INVALID_COORDINATE',
    }
  }

  if (state.status === 'won' || state.status === 'lost') {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const idx = cellIndex(state.cols, row, col)
  const cell = state.cells[idx]
  if (!cell || cell.isRevealed) {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const nextFlagged = !cell.isFlagged
  const cells = cloneCells(state.cells)
  cells[idx] = { ...cell, isFlagged: nextFlagged }

  return {
    state: {
      ...state,
      cells,
      flaggedCount: state.flaggedCount + (nextFlagged ? 1 : -1),
    },
    changed: true,
    revealedCount: 0,
    hitMine: false,
  }
}

/**
 * Classic chord reveal: when clicking a revealed numbered cell whose surrounding flags match
 * its adjacentMines count, reveals all unflagged neighbors.
 */
export function chordReveal(
  state: MinesweeperState,
  row: number,
  col: number
): MinesweeperActionResult {
  if (!state || !inBounds(state.rows, state.cols, row, col)) {
    return {
      state,
      changed: false,
      revealedCount: 0,
      hitMine: false,
      errorCode: 'INVALID_COORDINATE',
    }
  }

  if (state.status !== 'playing') {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const idx = cellIndex(state.cols, row, col)
  const cell = state.cells[idx]
  if (!cell || !cell.isRevealed || cell.adjacentMines <= 0) {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  const neighbors = getNeighborCoords(state.rows, state.cols, row, col)
  let surroundingFlags = 0
  for (const n of neighbors) {
    if (state.cells[cellIndex(state.cols, n.row, n.col)].isFlagged) {
      surroundingFlags++
    }
  }

  if (surroundingFlags !== cell.adjacentMines) {
    return { state, changed: false, revealedCount: 0, hitMine: false }
  }

  let current = state
  let totalRevealed = 0
  let hitMine = false
  let anyChanged = false

  for (const n of neighbors) {
    if (current.status === 'lost' || current.status === 'won') break
    const neighborCell = current.cells[cellIndex(current.cols, n.row, n.col)]
    if (!neighborCell.isRevealed && !neighborCell.isFlagged) {
      const res = revealCell(current, n.row, n.col)
      if (res.changed) {
        anyChanged = true
        totalRevealed += res.revealedCount
        current = res.state
        if (res.hitMine) {
          hitMine = true
          break
        }
      }
    }
  }

  return {
    state: current,
    changed: anyChanged,
    revealedCount: totalRevealed,
    hitMine,
  }
}

export function formatElapsedTime(seconds: number): string {
  const safe = typeof seconds === 'number' && Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatCounter(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '000'
  const rounded = Math.trunc(value)
  if (rounded < 0) {
    return `-${String(Math.min(99, Math.abs(rounded))).padStart(2, '0')}`
  }
  return String(Math.min(999, rounded)).padStart(3, '0')
}
