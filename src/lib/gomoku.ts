export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Player = 'black' | 'white'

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
  | 'INVALID_COORD'
  | 'CELL_OCCUPIED'
  | 'NOTHING_TO_UNDO'

export interface WinResult {
  winner: Player
  line: Coord[]
}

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
  black: number
  white: number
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

export const BOARD_SIZE = 15
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE
export const WIN_LENGTH = 5

export const SUPPORTED_MODES: readonly GameMode[] = ['pvp', 'ai']
export const SUPPORTED_PLAYERS: readonly Player[] = ['black', 'white']

export const COLUMN_LABELS: readonly string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O',
]

/** Standard 15×15 star points (hoshi) including center tengen (H8) */
export const STAR_POINTS: readonly Coord[] = [
  { row: 3, col: 3 },
  { row: 3, col: 11 },
  { row: 7, col: 7 },
  { row: 11, col: 3 },
  { row: 11, col: 11 },
]

/** Four primary line directions: horizontal, vertical, diagonal (\), anti-diagonal (/) */
const DIRECTIONS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
]

export function createEmptyBoard(): CellValue[] {
  return Array<CellValue>(CELL_COUNT).fill(null)
}

export function createEmptyScores(): ScoreBoard {
  return { black: 0, white: 0, draws: 0 }
}

export function isPlayer(value: unknown): value is Player {
  return value === 'black' || value === 'white'
}

export function isGameMode(value: unknown): value is GameMode {
  return value === 'pvp' || value === 'ai'
}

export function isValidCoord(row: unknown, col: unknown): row is number {
  return (
    typeof row === 'number' &&
    typeof col === 'number' &&
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < BOARD_SIZE &&
    col >= 0 &&
    col < BOARD_SIZE
  )
}

export function coordToIndex(row: number, col: number): number {
  return row * BOARD_SIZE + col
}

export function indexToCoord(index: number): Coord {
  return {
    row: Math.floor(index / BOARD_SIZE),
    col: index % BOARD_SIZE,
  }
}

export function formatCoord(coord: Coord): string {
  if (!isValidCoord(coord.row, coord.col)) return ''
  return `${COLUMN_LABELS[coord.col]}${coord.row + 1}`
}

export function isValidBoard(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== CELL_COUNT) return false
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i]
    if (cell !== null && cell !== 'black' && cell !== 'white') return false
  }
  return true
}

export function getOtherPlayer(player: Player): Player {
  return player === 'black' ? 'white' : 'black'
}

export function getAvailableMoves(board: Board): Coord[] {
  if (!isValidBoard(board)) return []
  const moves: Coord[] = []
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[coordToIndex(row, col)] === null) {
        moves.push({ row, col })
      }
    }
  }
  return moves
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE
}

/**
 * Checks whether placing or having a stone at `(row, col)` forms 5 or more
 * consecutive stones (free-style rules, no forbidden moves).
 */
export function checkWinnerAt(board: Board, row: number, col: number): WinResult | null {
  if (!isValidBoard(board) || !isValidCoord(row, col)) return null
  const player = board[coordToIndex(row, col)]
  if (player === null) return null

  for (let d = 0; d < DIRECTIONS.length; d++) {
    const [dr, dc] = DIRECTIONS[d]
    const line: Coord[] = [{ row, col }]

    // Walk backward along direction
    let r = row - dr
    let c = col - dc
    while (inBounds(r, c) && board[coordToIndex(r, c)] === player) {
      line.unshift({ row: r, col: c })
      r -= dr
      c -= dc
    }

    // Walk forward along direction
    r = row + dr
    c = col + dc
    while (inBounds(r, c) && board[coordToIndex(r, c)] === player) {
      line.push({ row: r, col: c })
      r += dr
      c += dc
    }

    if (line.length >= WIN_LENGTH) {
      return { winner: player, line }
    }
  }

  return null
}

/** Checks the entire 15×15 board for any 5-in-a-row win across all 4 directions. */
export function checkWinner(board: Board): WinResult | null {
  if (!isValidBoard(board)) return null

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const player = board[coordToIndex(row, col)]
      if (player === null) continue

      for (let d = 0; d < DIRECTIONS.length; d++) {
        const [dr, dc] = DIRECTIONS[d]
        const prevR = row - dr
        const prevC = col - dc
        // Skip middle of a run so each contiguous line is checked once from its start
        if (inBounds(prevR, prevC) && board[coordToIndex(prevR, prevC)] === player) {
          continue
        }

        const line: Coord[] = [{ row, col }]
        let r = row + dr
        let c = col + dc
        while (inBounds(r, c) && board[coordToIndex(r, c)] === player) {
          line.push({ row: r, col: c })
          r += dr
          c += dc
        }

        if (line.length >= WIN_LENGTH) {
          return { winner: player, line }
        }
      }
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
  winningLine: Coord[] | null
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

export function isValidMove(board: Board, row: number, col: number): boolean {
  if (!isValidBoard(board) || !isValidCoord(row, col)) return false
  if (evaluateBoardStatus(board).status !== 'playing') return false
  return board[coordToIndex(row, col)] === null
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const mode: GameMode = isGameMode(options.mode) ? options.mode : 'ai'
  const humanPlayer: Player = isPlayer(options.humanPlayer) ? options.humanPlayer : 'black'

  return {
    board: createEmptyBoard(),
    mode,
    humanPlayer,
    currentPlayer: 'black', // Black always goes first in Gomoku
    status: 'playing',
    winner: null,
    winningLine: null,
    moveCount: 0,
    lastMove: null,
    history: [],
  }
}

export function applyMove(state: GameState, row: number, col: number): MoveResult {
  if (
    !state ||
    !isValidBoard(state.board) ||
    !isPlayer(state.currentPlayer) ||
    !Array.isArray(state.history)
  ) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing' || evaluateBoardStatus(state.board).status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (!isValidCoord(row, col)) {
    return { valid: false, errorCode: 'INVALID_COORD', state }
  }
  const idx = coordToIndex(row, col)
  if (state.board[idx] !== null) {
    return { valid: false, errorCode: 'CELL_OCCUPIED', state }
  }

  const nextBoard = state.board.slice()
  nextBoard[idx] = state.currentPlayer

  const win = checkWinnerAt(nextBoard, row, col)
  let status: GameStatus = 'playing'
  let winner: Player | null = null
  let winningLine: Coord[] | null = null

  if (win) {
    status = 'won'
    winner = win.winner
    winningLine = win.line
  } else if (state.moveCount + 1 >= CELL_COUNT || nextBoard.every((cell) => cell !== null)) {
    status = 'draw'
  }

  const nextPlayer = status === 'playing' ? getOtherPlayer(state.currentPlayer) : state.currentPlayer
  const move: MoveRecord = { player: state.currentPlayer, row, col }

  return {
    valid: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayer: nextPlayer,
      status,
      winner,
      winningLine,
      moveCount: state.moveCount + 1,
      lastMove: { row, col },
      history: [...state.history, move],
    },
  }
}

export function canUndo(state: GameState): boolean {
  if (!state || !Array.isArray(state.history) || state.history.length === 0) return false
  if (state.mode === 'ai') {
    // If human plays white, the AI made move 1 — don't undo only move 1 into another AI auto-move
    if (state.humanPlayer === 'white' && state.history.length <= 1) return false
    return state.history.length >= 1
  }
  return state.history.length >= 1
}

/**
 * Pure undo transition. Never mutates `state`.
 * In `pvp` mode, pops 1 move.
 * In `ai` mode, pops 2 moves (AI + human) when the last move was made by AI,
 * or 1 move when the last move was made by the human (e.g. human just won).
 */
export function undoMove(state: GameState, explicitSteps?: number): MoveResult {
  if (
    !state ||
    !isValidBoard(state.board) ||
    !isPlayer(state.currentPlayer) ||
    !Array.isArray(state.history)
  ) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (!canUndo(state)) {
    return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
  }

  let steps: number
  if (typeof explicitSteps === 'number' && Number.isInteger(explicitSteps) && explicitSteps > 0) {
    steps = Math.min(explicitSteps, state.history.length)
  } else if (state.mode === 'ai') {
    const lastRecord = state.history[state.history.length - 1]
    if (lastRecord && lastRecord.player !== state.humanPlayer && state.history.length >= 2) {
      steps = 2
    } else if (lastRecord && lastRecord.player !== state.humanPlayer) {
      return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
    } else {
      steps = 1
    }
  } else {
    steps = 1
  }

  const nextHistory = state.history.slice(0, state.history.length - steps)
  const nextBoard = createEmptyBoard()
  for (let i = 0; i < nextHistory.length; i++) {
    const rec = nextHistory[i]
    if (!isValidCoord(rec.row, rec.col) || !isPlayer(rec.player)) {
      return { valid: false, errorCode: 'INVALID_STATE', state }
    }
    nextBoard[coordToIndex(rec.row, rec.col)] = rec.player
  }

  const lastRec = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null
  const nextCurrent: Player = lastRec ? getOtherPlayer(lastRec.player) : 'black'
  const evalResult = evaluateBoardStatus(nextBoard)

  return {
    valid: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayer: nextCurrent,
      status: evalResult.status,
      winner: evalResult.winner,
      winningLine: evalResult.winningLine,
      moveCount: nextHistory.length,
      lastMove: lastRec ? { row: lastRec.row, col: lastRec.col } : null,
      history: nextHistory,
    },
  }
}

export function applyScore(
  scores: ScoreBoard,
  status: GameStatus,
  winner: Player | null
): ScoreBoard {
  if (status === 'won' && winner === 'black') {
    return { ...scores, black: scores.black + 1 }
  }
  if (status === 'won' && winner === 'white') {
    return { ...scores, white: scores.white + 1 }
  }
  if (status === 'draw') {
    return { ...scores, draws: scores.draws + 1 }
  }
  return scores
}

export function isAiTurn(state: GameState): boolean {
  return (
    state.mode === 'ai' &&
    state.status === 'playing' &&
    state.currentPlayer !== state.humanPlayer
  )
}

function pickRandomCoord(moves: readonly Coord[], rng: () => number): Coord {
  if (moves.length === 1) return moves[0]
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0
  return moves[Math.floor(clamped * moves.length)]
}

/**
 * Evaluates a single direction for a hypothetical stone of `player` placed at `(row, col)`.
 * Uses a fast contiguous run + open-ends analysis plus gap-1 pattern checks.
 */
function scoreDirectionForStone(
  board: readonly CellValue[],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: Player
): number {
  // Collect a window of 9 cells centered on (row, col): indices -4..+4
  const idxAt = (offset: number): CellValue | 'WALL' => {
    const r = row + offset * dr
    const c = col + offset * dc
    if (!inBounds(r, c)) return 'WALL'
    if (offset === 0) return player
    return board[coordToIndex(r, c)]
  }

  // Contiguous run length including (row, col)
  let negCount = 0
  while (negCount < 4 && idxAt(-(negCount + 1)) === player) negCount++
  let posCount = 0
  while (posCount < 4 && idxAt(posCount + 1) === player) posCount++

  const runLen = negCount + 1 + posCount
  const negEnd = idxAt(-(negCount + 1))
  const posEnd = idxAt(posCount + 1)
  const openEnds = (negEnd === null ? 1 : 0) + (posEnd === null ? 1 : 0)

  if (runLen >= 5) return 1_000_000
  if (runLen === 4) {
    if (openEnds === 2) return 100_000 // Open four (live four)
    if (openEnds === 1) return 12_000  // Half-open four (rush four)
    return 0
  }

  // Check if a single empty gap adjacent to the run completes a 4 or 5 threat
  let hasGapFour = false
  let hasGapOpenThree = false

  if (negEnd === null) {
    let extraNeg = 0
    while (extraNeg < 4 && idxAt(-(negCount + 2 + extraNeg)) === player) extraNeg++
    if (extraNeg > 0) {
      const gapRun = runLen + extraNeg
      if (gapRun >= 4) {
        hasGapFour = true
      } else if (gapRun === 3) {
        const farNegEnd = idxAt(-(negCount + 2 + extraNeg))
        if (farNegEnd === null && posEnd === null) {
          hasGapOpenThree = true
        }
      }
    }
  }

  if (posEnd === null) {
    let extraPos = 0
    while (extraPos < 4 && idxAt(posCount + 2 + extraPos) === player) extraPos++
    if (extraPos > 0) {
      const gapRun = runLen + extraPos
      if (gapRun >= 4) {
        hasGapFour = true
      } else if (gapRun === 3) {
        const farPosEnd = idxAt(posCount + 2 + extraPos)
        if (farPosEnd === null && negEnd === null) {
          hasGapOpenThree = true
        }
      }
    }
  }

  // Check whether the line even has room for 5 stones around this run
  let span = runLen
  let step = negCount + 1
  while (step <= 4 && idxAt(-step) !== getOtherPlayer(player) && idxAt(-step) !== 'WALL') {
    span++
    step++
  }
  step = posCount + 1
  while (step <= 4 && idxAt(step) !== getOtherPlayer(player) && idxAt(step) !== 'WALL') {
    span++
    step++
  }

  if (hasGapFour) return 10_000

  if (span < 5) return 0

  if (runLen === 3) {
    if (openEnds === 2) return 4_500 // Live three
    if (openEnds === 1) return 450   // Blocked three
  }

  if (hasGapOpenThree) return 3_800 // Broken live three (e.g. _X_XX_)

  if (runLen === 2) {
    if (openEnds === 2) return 180 // Live two
    if (openEnds === 1) return 35
  }

  if (runLen === 1 && openEnds === 2) return 10

  return 0
}

function evaluateCandidateScore(
  board: readonly CellValue[],
  row: number,
  col: number,
  player: Player
): number {
  let total = 0
  let liveThrees = 0
  let rushFours = 0

  for (let d = 0; d < DIRECTIONS.length; d++) {
    const [dr, dc] = DIRECTIONS[d]
    const s = scoreDirectionForStone(board, row, col, dr, dc, player)
    total += s
    if (s >= 10_000 && s < 100_000) rushFours++
    else if (s >= 3_800 && s < 10_000) liveThrees++
  }

  // Double-threat bonuses (fork: double three, four+three, double four)
  if (rushFours >= 2) total += 95_000
  else if (rushFours >= 1 && liveThrees >= 1) total += 85_000
  else if (liveThrees >= 2) total += 40_000

  return total
}

function getCandidateMoves(board: Board): Coord[] {
  const seen = new Uint8Array(CELL_COUNT)
  let hasStone = false

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[coordToIndex(row, col)] === null) continue
      hasStone = true
      const rMin = Math.max(0, row - 2)
      const rMax = Math.min(BOARD_SIZE - 1, row + 2)
      const cMin = Math.max(0, col - 2)
      const cMax = Math.min(BOARD_SIZE - 1, col + 2)
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const idx = coordToIndex(r, c)
          if (board[idx] === null) seen[idx] = 1
        }
      }
    }
  }

  if (!hasStone) {
    return [{ row: 7, col: 7 }]
  }

  const candidates: Coord[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    if (seen[i] === 1) candidates.push(indexToCoord(i))
  }
  return candidates
}

/**
 * Finds all empty cells that immediately complete 5-in-a-row for `player`.
 */
export function findImmediateWinningMoves(board: Board, player: Player): Coord[] {
  if (!isValidBoard(board) || !isPlayer(player)) return []
  if (evaluateBoardStatus(board).status !== 'playing') return []

  const working = board.slice()
  const wins: Coord[] = []
  const candidates = getCandidateMoves(board)

  for (let i = 0; i < candidates.length; i++) {
    const { row, col } = candidates[i]
    const idx = coordToIndex(row, col)
    working[idx] = player
    if (checkWinnerAt(working, row, col) !== null) {
      wins.push({ row, col })
    }
    working[idx] = null
  }

  return wins
}

/**
 * Simple tactical Gomoku AI (pure, does not mutate `board`):
 * 1. Take an immediate 5-in-a-row win.
 * 2. Block the opponent's immediate 5-in-a-row win (4-in-a-row / rush four).
 * 3. Create an open four or fork (double three / four-three).
 * 4. Block the opponent's open three / open four threat.
 * 5. Otherwise pick the highest-scoring attack + defense move with slight center preference.
 * Ties are broken via the injectable `rng`.
 */
export function chooseAiMove(
  board: Board,
  aiPlayer: Player,
  rng: () => number = Math.random
): Coord | null {
  if (!isValidBoard(board) || !isPlayer(aiPlayer)) return null
  if (evaluateBoardStatus(board).status !== 'playing') return null

  const candidates = getCandidateMoves(board)
  if (candidates.length === 0) return null

  // First move on an empty board: center tengen (H8)
  if (candidates.length === 1) {
    return candidates[0]
  }

  const opponent = getOtherPlayer(aiPlayer)
  const working = board.slice()

  // Priority 1: Immediate winning move (form 5)
  const winMoves: Coord[] = []
  for (let i = 0; i < candidates.length; i++) {
    const move = candidates[i]
    const idx = coordToIndex(move.row, move.col)
    working[idx] = aiPlayer
    if (checkWinnerAt(working, move.row, move.col) !== null) {
      winMoves.push(move)
    }
    working[idx] = null
  }
  if (winMoves.length > 0) {
    return pickRandomCoord(winMoves, rng)
  }

  // Priority 2: Block opponent's immediate winning move (block 4)
  const blockWinMoves: Coord[] = []
  for (let i = 0; i < candidates.length; i++) {
    const move = candidates[i]
    const idx = coordToIndex(move.row, move.col)
    working[idx] = opponent
    if (checkWinnerAt(working, move.row, move.col) !== null) {
      blockWinMoves.push(move)
    }
    working[idx] = null
  }
  if (blockWinMoves.length > 0) {
    return pickRandomCoord(blockWinMoves, rng)
  }

  // Priority 3-5: Heuristic scoring (attack + defense + center proximity)
  let bestScore = -Infinity
  let bestMoves: Coord[] = []

  for (let i = 0; i < candidates.length; i++) {
    const move = candidates[i]
    const attack = evaluateCandidateScore(board, move.row, move.col, aiPlayer)
    const defense = evaluateCandidateScore(board, move.row, move.col, opponent)
    const distFromCenter = Math.abs(move.row - 7) + Math.abs(move.col - 7)
    const centerBonus = Math.max(0, 14 - distFromCenter)

    // Prioritize winning threats (open 4 / forks) slightly above blocking equal threats,
    // and ensure blocking opponent open 3 / open 4 strongly outweighs minor buildup.
    const total = attack + defense * 0.92 + centerBonus

    if (total > bestScore) {
      bestScore = total
      bestMoves = [move]
    } else if (total === bestScore) {
      bestMoves.push(move)
    }
  }

  return bestMoves.length > 0 ? pickRandomCoord(bestMoves, rng) : null
}

/** Returns SVG viewBox (0..BOARD_SIZE) coordinates for winning line highlight */
export function getWinningLineEndpoints(line: readonly Coord[]): {
  x1: number
  y1: number
  x2: number
  y2: number
} | null {
  if (!line || line.length < 2) return null
  const start = line[0]
  const end = line[line.length - 1]
  return {
    x1: start.col + 0.5,
    y1: start.row + 0.5,
    x2: end.col + 0.5,
    y2: end.row + 0.5,
  }
}
