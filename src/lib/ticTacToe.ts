export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Player = 'X' | 'O'

export type CellValue = Player | null

export type Board = readonly CellValue[]

export type GameMode = 'pvp' | 'ai'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type GameStatus = 'playing' | 'won' | 'draw'

export type WinningLine = readonly [number, number, number]

export type MoveErrorCode =
  | 'INVALID_STATE'
  | 'GAME_OVER'
  | 'INVALID_INDEX'
  | 'CELL_OCCUPIED'

export interface WinResult {
  winner: Player
  line: WinningLine
}

export interface GameState {
  board: CellValue[]
  mode: GameMode
  difficulty: Difficulty
  humanPlayer: Player
  firstPlayer: Player
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  winningLine: WinningLine | null
  moveCount: number
  lastMove: number | null
}

export interface ScoreBoard {
  x: number
  o: number
  draws: number
}

export interface MoveResult {
  valid: boolean
  errorCode?: MoveErrorCode
  state: GameState
}

export interface InitialStateOptions {
  mode?: GameMode
  difficulty?: Difficulty
  humanPlayer?: Player
  firstPlayer?: Player
}

export const BOARD_SIZE = 3
export const CELL_COUNT = 9

export const SUPPORTED_MODES: readonly GameMode[] = ['pvp', 'ai']
export const SUPPORTED_DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard']
export const SUPPORTED_PLAYERS: readonly Player[] = ['X', 'O']

/** All 8 winning lines: 3 rows, 3 columns, 2 diagonals */
export const WIN_LINES: readonly WinningLine[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

/** Move ordering prioritizing center, then corners, then edges */
const PREFERRED_ORDER: readonly number[] = [4, 0, 2, 6, 8, 1, 3, 5, 7]

export function createEmptyBoard(): CellValue[] {
  return Array<CellValue>(CELL_COUNT).fill(null)
}

export function createEmptyScores(): ScoreBoard {
  return { x: 0, o: 0, draws: 0 }
}

export function isPlayer(value: unknown): value is Player {
  return value === 'X' || value === 'O'
}

export function isGameMode(value: unknown): value is GameMode {
  return value === 'pvp' || value === 'ai'
}

export function isDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

export function isValidBoard(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== CELL_COUNT) return false
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i]
    if (cell !== null && cell !== 'X' && cell !== 'O') return false
  }
  return true
}

export function getOtherPlayer(player: Player): Player {
  return player === 'X' ? 'O' : 'X'
}

export function getAvailableMoves(board: Board): number[] {
  if (!isValidBoard(board)) return []
  const moves: number[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === null) moves.push(i)
  }
  return moves
}

export function checkWinner(board: Board): WinResult | null {
  if (!isValidBoard(board)) return null
  for (let i = 0; i < WIN_LINES.length; i++) {
    const line = WIN_LINES[i]
    const [a, b, c] = line
    const cell = board[a]
    if (cell !== null && cell === board[b] && cell === board[c]) {
      return { winner: cell, line }
    }
  }
  return null
}

export function isDraw(board: Board): boolean {
  if (!isValidBoard(board)) return false
  if (checkWinner(board) !== null) return false
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === null) return false
  }
  return true
}

export function evaluateBoardStatus(board: Board): {
  status: GameStatus
  winner: Player | null
  winningLine: WinningLine | null
} {
  const win = checkWinner(board)
  if (win) {
    return { status: 'won', winner: win.winner, winningLine: win.line }
  }
  if (isDraw(board)) {
    return { status: 'draw', winner: null, winningLine: null }
  }
  return { status: 'playing', winner: null, winningLine: null }
}

export function isValidMove(board: Board, index: number): boolean {
  if (!isValidBoard(board)) return false
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= CELL_COUNT) {
    return false
  }
  if (evaluateBoardStatus(board).status !== 'playing') return false
  return board[index] === null
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const mode: GameMode = isGameMode(options.mode) ? options.mode : 'ai'
  const difficulty: Difficulty = isDifficulty(options.difficulty) ? options.difficulty : 'hard'
  const humanPlayer: Player = isPlayer(options.humanPlayer) ? options.humanPlayer : 'X'
  const firstPlayer: Player = isPlayer(options.firstPlayer) ? options.firstPlayer : 'X'

  return {
    board: createEmptyBoard(),
    mode,
    difficulty,
    humanPlayer,
    firstPlayer,
    currentPlayer: firstPlayer,
    status: 'playing',
    winner: null,
    winningLine: null,
    moveCount: 0,
    lastMove: null,
  }
}

export function applyMove(state: GameState, index: number): MoveResult {
  if (!state || !isValidBoard(state.board) || !isPlayer(state.currentPlayer)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing' || evaluateBoardStatus(state.board).status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= CELL_COUNT) {
    return { valid: false, errorCode: 'INVALID_INDEX', state }
  }
  if (state.board[index] !== null) {
    return { valid: false, errorCode: 'CELL_OCCUPIED', state }
  }

  const nextBoard = state.board.slice()
  nextBoard[index] = state.currentPlayer
  const evalResult = evaluateBoardStatus(nextBoard)
  const nextPlayer =
    evalResult.status === 'playing' ? getOtherPlayer(state.currentPlayer) : state.currentPlayer

  return {
    valid: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayer: nextPlayer,
      status: evalResult.status,
      winner: evalResult.winner,
      winningLine: evalResult.winningLine,
      moveCount: state.moveCount + 1,
      lastMove: index,
    },
  }
}

export function applyScore(
  scores: ScoreBoard,
  status: GameStatus,
  winner: Player | null
): ScoreBoard {
  if (status === 'won' && winner === 'X') {
    return { ...scores, x: scores.x + 1 }
  }
  if (status === 'won' && winner === 'O') {
    return { ...scores, o: scores.o + 1 }
  }
  if (status === 'draw') {
    return { ...scores, draws: scores.draws + 1 }
  }
  return scores
}

/** Find a move that immediately wins the game for `player`, or null if none exists. */
export function findImmediateWinningMove(board: Board, player: Player): number | null {
  if (!isValidBoard(board) || !isPlayer(player)) return null
  if (evaluateBoardStatus(board).status !== 'playing') return null

  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i]
    const cells = [board[a], board[b], board[c]]
    let playerCount = 0
    let emptyIndex: number | null = null
    const indices = [a, b, c]

    for (let j = 0; j < 3; j++) {
      if (cells[j] === player) playerCount++
      else if (cells[j] === null) emptyIndex = indices[j]
    }

    if (playerCount === 2 && emptyIndex !== null) {
      return emptyIndex
    }
  }
  return null
}

function minimaxScore(
  board: CellValue[],
  currentPlayer: Player,
  maximizingPlayer: Player,
  depth: number,
  alpha: number,
  beta: number
): number {
  const win = checkWinner(board)
  if (win !== null) {
    return win.winner === maximizingPlayer ? 10 - depth : depth - 10
  }

  let hasEmpty = false
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === null) {
      hasEmpty = true
      break
    }
  }
  if (!hasEmpty) return 0

  const isMaximizing = currentPlayer === maximizingPlayer
  const nextPlayer = getOtherPlayer(currentPlayer)
  let best = isMaximizing ? -Infinity : Infinity

  for (let k = 0; k < PREFERRED_ORDER.length; k++) {
    const idx = PREFERRED_ORDER[k]
    if (board[idx] !== null) continue

    board[idx] = currentPlayer
    const score = minimaxScore(board, nextPlayer, maximizingPlayer, depth + 1, alpha, beta)
    board[idx] = null

    if (isMaximizing) {
      if (score > best) best = score
      if (best > alpha) alpha = best
    } else {
      if (score < best) best = score
      if (best < beta) beta = best
    }

    if (beta <= alpha) break
  }

  return best
}

/**
 * Computes an optimal (unbeatable) move for `aiPlayer` using Minimax with alpha-beta pruning.
 * Returns null if the board is invalid or the game has already ended.
 */
export function getBestMove(board: Board, aiPlayer: Player): number | null {
  if (!isValidBoard(board) || !isPlayer(aiPlayer)) return null
  if (evaluateBoardStatus(board).status !== 'playing') return null

  const workingBoard = board.slice()
  const opponent = getOtherPlayer(aiPlayer)
  let bestScore = -Infinity
  let bestMove: number | null = null

  for (let k = 0; k < PREFERRED_ORDER.length; k++) {
    const idx = PREFERRED_ORDER[k]
    if (workingBoard[idx] !== null) continue

    workingBoard[idx] = aiPlayer
    const score = minimaxScore(workingBoard, opponent, aiPlayer, 0, -Infinity, Infinity)
    workingBoard[idx] = null

    if (score > bestScore) {
      bestScore = score
      bestMove = idx
    }
  }

  return bestMove
}

function pickRandomIndex(moves: readonly number[], rng: () => number): number {
  if (moves.length === 1) return moves[0]
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0
  return moves[Math.floor(clamped * moves.length)]
}

/**
 * Selects an AI move according to difficulty:
 * - easy: random legal move
 * - medium: take immediate win, block immediate threat, prefer center, otherwise random
 * - hard: optimal Minimax (unbeatable)
 */
export function chooseAiMove(
  board: Board,
  aiPlayer: Player,
  difficulty: Difficulty,
  rng: () => number = Math.random
): number | null {
  if (!isValidBoard(board) || !isPlayer(aiPlayer) || !isDifficulty(difficulty)) return null
  if (evaluateBoardStatus(board).status !== 'playing') return null

  const available = getAvailableMoves(board)
  if (available.length === 0) return null

  if (difficulty === 'easy') {
    return pickRandomIndex(available, rng)
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(board, aiPlayer)
    if (winMove !== null) return winMove

    const blockMove = findImmediateWinningMove(board, getOtherPlayer(aiPlayer))
    if (blockMove !== null) return blockMove

    if (board[4] === null) return 4

    const corners = [0, 2, 6, 8].filter(i => board[i] === null)
    if (corners.length > 0) {
      return pickRandomIndex(corners, rng)
    }

    return pickRandomIndex(available, rng)
  }

  return getBestMove(board, aiPlayer)
}

/** Returns SVG percentage coordinates for the strike-through winning line. */
export function getWinningLineCoords(line: WinningLine): {
  x1: number
  y1: number
  x2: number
  y2: number
} {
  const cellCenter = (index: number) => ({
    x: ((index % 3) + 0.5) * (100 / 3),
    y: (Math.floor(index / 3) + 0.5) * (100 / 3),
  })
  const start = cellCenter(line[0])
  const end = cellCenter(line[2])
  return { x1: start.x, y1: start.y, x2: end.x, y2: end.y }
}

export function isAiTurn(state: GameState): boolean {
  return (
    state.mode === 'ai' &&
    state.status === 'playing' &&
    state.currentPlayer !== state.humanPlayer
  )
}
