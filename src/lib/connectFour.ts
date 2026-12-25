export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Player = 'red' | 'yellow'

export type CellValue = Player | null

export type Board = readonly CellValue[]

export type GameMode = 'pvp' | 'ai'

export type GameStatus = 'playing' | 'won' | 'draw'

export interface Coord {
  row: number
  col: number
}

export type MoveErrorCode =
  | 'INVALID_STATE'
  | 'GAME_OVER'
  | 'INVALID_COLUMN'
  | 'COLUMN_FULL'
  | 'NOTHING_TO_UNDO'

export interface MoveRecord {
  player: Player
  row: number
  col: number
}

export interface GameState {
  board: CellValue[]
  mode: GameMode
  humanPlayer: Player
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  winningLine: Coord[] | null
  moveCount: number
  lastMove: Coord | null
  history: MoveRecord[]
}

export interface ScoreBoard {
  red: number
  yellow: number
  draws: number
}

export interface MoveResult {
  valid: boolean
  errorCode?: MoveErrorCode
  state: GameState
}

export interface InitialStateOptions {
  mode?: GameMode
  humanPlayer?: Player
}

export interface BoardStateOptions extends InitialStateOptions {
  currentPlayer?: Player
  history?: readonly MoveRecord[]
  lastMove?: Coord | null
}

export const COLS = 7
export const ROWS = 6
export const TOTAL_CELLS = COLS * ROWS
export const CONNECT_LENGTH = 4

export const COLUMN_LABELS = ['1', '2', '3', '4', '5', '6', '7'] as const
export const SUPPORTED_PLAYERS: readonly Player[] = ['red', 'yellow'] as const

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal down-right
  [1, -1], // diagonal down-left
]

const CENTER_ORDER_WEIGHT: readonly number[] = [0, 2, 4, 7, 4, 2, 0]

export function getOtherPlayer(player: Player): Player {
  return player === 'red' ? 'yellow' : 'red'
}

export function isPlayer(value: unknown): value is Player {
  return value === 'red' || value === 'yellow'
}

export function isGameMode(value: unknown): value is GameMode {
  return value === 'pvp' || value === 'ai'
}

export function isValidCol(col: unknown): col is number {
  return typeof col === 'number' && Number.isInteger(col) && col >= 0 && col < COLS
}

export function isValidRow(row: unknown): row is number {
  return typeof row === 'number' && Number.isInteger(row) && row >= 0 && row < ROWS
}

export function isValidCoord(row: unknown, col: unknown): boolean {
  return isValidRow(row) && isValidCol(col)
}

export function coordToIndex(row: number, col: number): number {
  if (!isValidCoord(row, col)) return -1
  return row * COLS + col
}

export function indexToCoord(index: number): Coord | null {
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= TOTAL_CELLS) {
    return null
  }
  return {
    row: Math.floor(index / COLS),
    col: index % COLS,
  }
}

export function formatCoord(row: number, col: number): string {
  if (!isValidCoord(row, col)) return '—'
  return `${COLUMN_LABELS[col]}-${ROWS - row}`
}

export function createEmptyBoard(): CellValue[] {
  return new Array<CellValue>(TOTAL_CELLS).fill(null)
}

function isValidBoard(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== TOTAL_CELLS) return false
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const cell = board[i]
    if (cell !== null && !isPlayer(cell)) return false
  }
  return true
}

function isValidState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false
  const s = state as Partial<GameState>
  if (!isValidBoard(s.board)) return false
  if (!isGameMode(s.mode)) return false
  if (!isPlayer(s.humanPlayer)) return false
  if (!isPlayer(s.currentPlayer)) return false
  if (s.status !== 'playing' && s.status !== 'won' && s.status !== 'draw') return false
  if (s.winner !== null && !isPlayer(s.winner)) return false
  if (typeof s.moveCount !== 'number' || !Number.isInteger(s.moveCount) || s.moveCount < 0 || s.moveCount > TOTAL_CELLS) {
    return false
  }
  if (!Array.isArray(s.history)) return false
  return true
}

function countOccupied(board: Board): number {
  let count = 0
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (board[i] !== null) count++
  }
  return count
}

function cloneWinningLine(line: readonly Coord[] | null): Coord[] | null {
  return line ? line.map((c) => ({ row: c.row, col: c.col })) : null
}

function cloneState(state: GameState): GameState {
  return {
    board: state.board.slice(),
    mode: state.mode,
    humanPlayer: state.humanPlayer,
    currentPlayer: state.currentPlayer,
    status: state.status,
    winner: state.winner,
    winningLine: cloneWinningLine(state.winningLine),
    moveCount: state.moveCount,
    lastMove: state.lastMove ? { row: state.lastMove.row, col: state.lastMove.col } : null,
    history: state.history.map((h) => ({ player: h.player, row: h.row, col: h.col })),
  }
}

/**
 * Returns the lowest unoccupied row index in the given column, or -1 if the column is invalid or full.
 */
export function getDropRow(board: Board, col: number): number {
  if (!isValidBoard(board) || !isValidCol(col)) return -1
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row * COLS + col] === null) {
      return row
    }
  }
  return -1
}

export function getLegalCols(board: Board): number[] {
  if (!isValidBoard(board)) return []
  const legal: number[] = []
  for (let col = 0; col < COLS; col++) {
    if (board[col] === null) {
      legal.push(col)
    }
  }
  return legal
}

/**
 * Checks whether the disc at (row, col) completes a horizontal, vertical, or diagonal line of >= 4.
 * Returns the full contiguous winning line (sorted consistently) or null.
 */
export function getWinningLineFromMove(board: Board, row: number, col: number): Coord[] | null {
  if (!isValidBoard(board) || !isValidCoord(row, col)) return null
  const player = board[row * COLS + col]
  if (!isPlayer(player)) return null

  for (const [dr, dc] of DIRECTIONS) {
    const line: Coord[] = [{ row, col }]

    // Backward
    let r = row - dr
    let c = col - dc
    while (isValidCoord(r, c) && board[r * COLS + c] === player) {
      line.unshift({ row: r, col: c })
      r -= dr
      c -= dc
    }

    // Forward
    r = row + dr
    c = col + dc
    while (isValidCoord(r, c) && board[r * COLS + c] === player) {
      line.push({ row: r, col: c })
      r += dr
      c += dc
    }

    if (line.length >= CONNECT_LENGTH) {
      return line
    }
  }

  return null
}

/**
 * Scans the whole board for any winning line of length >= 4 for the specified player (or either player).
 */
export function findWinningLine(board: Board, player?: Player): { winner: Player; line: Coord[] } | null {
  if (!isValidBoard(board)) return null
  const targets: readonly Player[] = player && isPlayer(player) ? [player] : SUPPORTED_PLAYERS

  for (const target of targets) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (board[row * COLS + col] !== target) continue
        for (const [dr, dc] of DIRECTIONS) {
          // Only start at the beginning of a run to return the full connected line
          const prevR = row - dr
          const prevC = col - dc
          if (isValidCoord(prevR, prevC) && board[prevR * COLS + prevC] === target) continue

          const line: Coord[] = []
          let r = row
          let c = col
          while (isValidCoord(r, c) && board[r * COLS + c] === target) {
            line.push({ row: r, col: c })
            r += dr
            c += dc
          }
          if (line.length >= CONNECT_LENGTH) {
            return { winner: target, line }
          }
        }
      }
    }
  }

  return null
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const mode: GameMode = isGameMode(options.mode) ? options.mode : 'ai'
  const humanPlayer: Player = isPlayer(options.humanPlayer) ? options.humanPlayer : 'red'
  return {
    board: createEmptyBoard(),
    mode,
    humanPlayer,
    currentPlayer: 'red',
    status: 'playing',
    winner: null,
    winningLine: null,
    moveCount: 0,
    lastMove: null,
    history: [],
  }
}

export function createStateFromBoard(board: Board, options: BoardStateOptions = {}): GameState {
  if (!isValidBoard(board)) {
    throw new Error('Invalid Connect Four board: expected array of length 42 with null | "red" | "yellow".')
  }
  const cloned = board.slice()
  const mode: GameMode = isGameMode(options.mode) ? options.mode : 'pvp'
  const humanPlayer: Player = isPlayer(options.humanPlayer) ? options.humanPlayer : 'red'
  const currentPlayer: Player = isPlayer(options.currentPlayer) ? options.currentPlayer : 'red'
  const moveCount = countOccupied(cloned)
  const found = findWinningLine(cloned)
  const status: GameStatus = found ? 'won' : moveCount >= TOTAL_CELLS ? 'draw' : 'playing'
  const history = Array.isArray(options.history)
    ? options.history
        .filter((h) => h && isPlayer(h.player) && isValidCoord(h.row, h.col))
        .map((h) => ({ player: h.player, row: h.row, col: h.col }))
    : []
  const lastMove =
    options.lastMove && isValidCoord(options.lastMove.row, options.lastMove.col)
      ? { row: options.lastMove.row, col: options.lastMove.col }
      : history.length > 0
        ? { row: history[history.length - 1].row, col: history[history.length - 1].col }
        : null

  return {
    board: cloned,
    mode,
    humanPlayer,
    currentPlayer,
    status,
    winner: found ? found.winner : null,
    winningLine: found ? found.line : null,
    moveCount,
    lastMove,
    history,
  }
}

export function isAiTurn(state: GameState): boolean {
  if (!isValidState(state)) return false
  return state.mode === 'ai' && state.status === 'playing' && state.currentPlayer !== state.humanPlayer
}

/**
 * Pure gravity drop move. Never mutates the passed state; on invalid input returns valid: false with the original state.
 */
export function applyMove(state: GameState, col: number): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (!isValidCol(col)) {
    return { valid: false, errorCode: 'INVALID_COLUMN', state }
  }
  const dropRow = getDropRow(state.board, col)
  if (dropRow < 0) {
    return { valid: false, errorCode: 'COLUMN_FULL', state }
  }

  const nextBoard = state.board.slice()
  nextBoard[dropRow * COLS + col] = state.currentPlayer

  const winningLine = getWinningLineFromMove(nextBoard, dropRow, col)
  const nextMoveCount = state.moveCount + 1
  const nextHistory = [...state.history, { player: state.currentPlayer, row: dropRow, col }]
  const lastMove: Coord = { row: dropRow, col }

  if (winningLine) {
    return {
      valid: true,
      state: {
        board: nextBoard,
        mode: state.mode,
        humanPlayer: state.humanPlayer,
        currentPlayer: state.currentPlayer,
        status: 'won',
        winner: state.currentPlayer,
        winningLine,
        moveCount: nextMoveCount,
        lastMove,
        history: nextHistory,
      },
    }
  }

  if (nextMoveCount >= TOTAL_CELLS) {
    return {
      valid: true,
      state: {
        board: nextBoard,
        mode: state.mode,
        humanPlayer: state.humanPlayer,
        currentPlayer: state.currentPlayer,
        status: 'draw',
        winner: null,
        winningLine: null,
        moveCount: nextMoveCount,
        lastMove,
        history: nextHistory,
      },
    }
  }

  return {
    valid: true,
    state: {
      board: nextBoard,
      mode: state.mode,
      humanPlayer: state.humanPlayer,
      currentPlayer: getOtherPlayer(state.currentPlayer),
      status: 'playing',
      winner: null,
      winningLine: null,
      moveCount: nextMoveCount,
      lastMove,
      history: nextHistory,
    },
  }
}

export function canUndo(state: GameState): boolean {
  if (!isValidState(state)) return false
  if (state.history.length === 0) return false
  if (state.mode === 'ai') {
    // Allow undo if the human has made at least one move
    return state.history.some((m) => m.player === state.humanPlayer)
  }
  return true
}

export function undoMove(state: GameState): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (!canUndo(state)) {
    return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
  }

  let stepsToUndo = 1
  if (state.mode === 'ai') {
    const last = state.history[state.history.length - 1]
    if (last.player !== state.humanPlayer && state.history.length >= 2) {
      stepsToUndo = 2
    } else if (last.player === state.humanPlayer) {
      stepsToUndo = 1
    } else {
      return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
    }
  }

  const nextHistory = state.history.slice(0, state.history.length - stepsToUndo)
  const nextBoard = createEmptyBoard()
  for (const record of nextHistory) {
    nextBoard[record.row * COLS + record.col] = record.player
  }
  const lastRecord = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null
  const nextPlayer: Player = lastRecord ? getOtherPlayer(lastRecord.player) : 'red'

  return {
    valid: true,
    state: {
      board: nextBoard,
      mode: state.mode,
      humanPlayer: state.humanPlayer,
      currentPlayer: nextPlayer,
      status: 'playing',
      winner: null,
      winningLine: null,
      moveCount: nextHistory.length,
      lastMove: lastRecord ? { row: lastRecord.row, col: lastRecord.col } : null,
      history: nextHistory,
    },
  }
}

function evaluateWindow(windowCells: readonly CellValue[], aiPlayer: Player): number {
  const oppPlayer = getOtherPlayer(aiPlayer)
  let aiCount = 0
  let oppCount = 0
  let emptyCount = 0

  for (let i = 0; i < CONNECT_LENGTH; i++) {
    const cell = windowCells[i]
    if (cell === aiPlayer) aiCount++
    else if (cell === oppPlayer) oppCount++
    else emptyCount++
  }

  if (aiCount === 4) return 10000
  if (oppCount === 4) return -10000
  if (aiCount === 3 && emptyCount === 1) return 18
  if (aiCount === 2 && emptyCount === 2) return 5
  if (oppCount === 3 && emptyCount === 1) return -22
  if (oppCount === 2 && emptyCount === 2) return -4
  return 0
}

function scoreBoard(board: Board, aiPlayer: Player): number {
  let score = 0

  // Center column preference
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row * COLS + col]
      if (cell === aiPlayer) {
        score += CENTER_ORDER_WEIGHT[col]
      } else if (cell !== null) {
        score -= CENTER_ORDER_WEIGHT[col] * 0.5
      }
    }
  }

  // Horizontal windows
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col <= COLS - CONNECT_LENGTH; col++) {
      const idx = row * COLS + col
      score += evaluateWindow([board[idx], board[idx + 1], board[idx + 2], board[idx + 3]], aiPlayer)
    }
  }

  // Vertical windows
  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row <= ROWS - CONNECT_LENGTH; row++) {
      const idx = row * COLS + col
      score += evaluateWindow(
        [board[idx], board[idx + COLS], board[idx + COLS * 2], board[idx + COLS * 3]],
        aiPlayer,
      )
    }
  }

  // Diagonal down-right windows
  for (let row = 0; row <= ROWS - CONNECT_LENGTH; row++) {
    for (let col = 0; col <= COLS - CONNECT_LENGTH; col++) {
      const idx = row * COLS + col
      score += evaluateWindow(
        [board[idx], board[idx + COLS + 1], board[idx + (COLS + 1) * 2], board[idx + (COLS + 1) * 3]],
        aiPlayer,
      )
    }
  }

  // Diagonal down-left windows
  for (let row = 0; row <= ROWS - CONNECT_LENGTH; row++) {
    for (let col = CONNECT_LENGTH - 1; col < COLS; col++) {
      const idx = row * COLS + col
      score += evaluateWindow(
        [board[idx], board[idx + COLS - 1], board[idx + (COLS - 1) * 2], board[idx + (COLS - 1) * 3]],
        aiPlayer,
      )
    }
  }

  return score
}

function findImmediateWinningCols(board: Board, player: Player, legalCols: readonly number[]): number[] {
  const winners: number[] = []
  for (const col of legalCols) {
    const row = getDropRow(board, col)
    if (row < 0) continue
    const next = board.slice()
    next[row * COLS + col] = player
    if (getWinningLineFromMove(next, row, col)) {
      winners.push(col)
    }
  }
  return winners
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const raw = typeof rng === 'function' ? rng() : Math.random()
  const safe = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.9999999) : 0
  return items[Math.floor(safe * items.length)]
}

/**
 * Simple tactical AI for Connect Four:
 * 1. Win immediately if any column completes 4 in a row.
 * 2. Block opponent's immediate 4-in-a-row threat.
 * 3. Score remaining columns by tactical windows, center control, and avoiding gifting an immediate win above.
 * Accepts an injectable RNG for deterministic testing.
 */
export function chooseAiMove(state: GameState, rng: () => number = Math.random): number | null {
  if (!isValidState(state) || state.status !== 'playing') return null
  const legalCols = getLegalCols(state.board)
  if (legalCols.length === 0) return null

  const aiPlayer = state.currentPlayer
  const oppPlayer = getOtherPlayer(aiPlayer)

  // 1. Immediate win
  const winningCols = findImmediateWinningCols(state.board, aiPlayer, legalCols)
  if (winningCols.length > 0) {
    return pickRandom(winningCols, rng)
  }

  // 2. Immediate block
  const blockingCols = findImmediateWinningCols(state.board, oppPlayer, legalCols)
  if (blockingCols.length > 0) {
    return pickRandom(blockingCols, rng)
  }

  // 3. Heuristic scoring (with 1-ply blunder guard)
  let bestScore = -Infinity
  let bestCols: number[] = []

  for (const col of legalCols) {
    const row = getDropRow(state.board, col)
    const nextBoard = state.board.slice()
    nextBoard[row * COLS + col] = aiPlayer

    let score = scoreBoard(nextBoard, aiPlayer) + CENTER_ORDER_WEIGHT[col] * 0.5

    // Penalize moves that allow opponent to win immediately on the very next drop
    const oppLegal = getLegalCols(nextBoard)
    const oppImmediateWins = findImmediateWinningCols(nextBoard, oppPlayer, oppLegal)
    if (oppImmediateWins.length > 0) {
      score -= 1000 * oppImmediateWins.length
    }

    if (score > bestScore) {
      bestScore = score
      bestCols = [col]
    } else if (score === bestScore) {
      bestCols.push(col)
    }
  }

  return bestCols.length > 0 ? pickRandom(bestCols, rng) : null
}

export function createEmptyScores(): ScoreBoard {
  return { red: 0, yellow: 0, draws: 0 }
}

export function applyScore(scores: ScoreBoard, state: GameState): ScoreBoard {
  if (!isValidState(state)) return { ...scores }
  if (state.status === 'won' && state.winner === 'red') {
    return { ...scores, red: scores.red + 1 }
  }
  if (state.status === 'won' && state.winner === 'yellow') {
    return { ...scores, yellow: scores.yellow + 1 }
  }
  if (state.status === 'draw') {
    return { ...scores, draws: scores.draws + 1 }
  }
  return { ...scores }
}

export function isStateUnchanged(a: GameState, b: GameState): boolean {
  return (
    a.status === b.status &&
    a.winner === b.winner &&
    a.currentPlayer === b.currentPlayer &&
    a.moveCount === b.moveCount &&
    a.history.length === b.history.length &&
    a.board.every((cell, i) => cell === b.board[i])
  )
}

export function cloneGameState(state: GameState): GameState {
  return cloneState(state)
}
