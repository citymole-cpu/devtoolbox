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
  | 'ILLEGAL_MOVE'
  | 'NOTHING_TO_UNDO'

export interface DiscCounts {
  black: number
  white: number
  empty: number
}

export interface LegalMove {
  row: number
  col: number
  flips: Coord[]
}

export interface MoveRecord {
  player: Player
  row: number
  col: number
  flipped: Coord[]
  /** True when the opponent had no legal moves after this placement and was auto-passed. */
  opponentPassed: boolean
}

export interface GameState {
  board: CellValue[]
  mode: GameMode
  humanPlayer: Player
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  counts: DiscCounts
  moveCount: number
  lastMove: Coord | null
  lastFlipped: Coord[]
  /** Set when the immediately preceding move caused the opponent to lose their turn. */
  lastPassedPlayer: Player | null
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

export interface BoardStateOptions extends InitialStateOptions {
  currentPlayer?: Player
}

export const BOARD_SIZE = 8
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE

export const SUPPORTED_MODES: readonly GameMode[] = ['pvp', 'ai']
export const SUPPORTED_PLAYERS: readonly Player[] = ['black', 'white']

export const COLUMN_LABELS: readonly string[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

/** Eight orthogonal and diagonal directions for sandwich checks. */
const DIRECTIONS: readonly [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

/**
 * Positional weight matrix for the simple Reversi AI.
 * Corners are highest; adjacent X/C squares are strongly penalized while the
 * corner is empty; edges are positive; center squares are slightly positive.
 */
export const POSITION_WEIGHTS: readonly (readonly number[])[] = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -40, -2, -2, -2, -2, -40, -20],
  [10, -2, 3, 1, 1, 3, -2, 10],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [10, -2, 3, 1, 1, 3, -2, 10],
  [-20, -40, -2, -2, -2, -2, -40, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
]

/** Corner adjacency lookup used to adjust X/C-square penalty once a corner is taken. */
const CORNER_ADJACENT: readonly { corner: Coord; squares: readonly Coord[] }[] = [
  { corner: { row: 0, col: 0 }, squares: [{ row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }] },
  { corner: { row: 0, col: 7 }, squares: [{ row: 0, col: 6 }, { row: 1, col: 7 }, { row: 1, col: 6 }] },
  { corner: { row: 7, col: 0 }, squares: [{ row: 7, col: 1 }, { row: 6, col: 0 }, { row: 6, col: 1 }] },
  { corner: { row: 7, col: 7 }, squares: [{ row: 7, col: 6 }, { row: 6, col: 7 }, { row: 6, col: 6 }] },
]

/** Flip count weight added to positional score for the simple AI. */
const FLIP_WEIGHT = 2

export function createEmptyBoard(): CellValue[] {
  return Array<CellValue>(CELL_COUNT).fill(null)
}

export function createInitialBoard(): CellValue[] {
  const board = createEmptyBoard()
  // Standard Othello / Reversi starting position: D4=W, E4=B, D5=B, E5=W
  board[coordToIndex(3, 3)] = 'white'
  board[coordToIndex(3, 4)] = 'black'
  board[coordToIndex(4, 3)] = 'black'
  board[coordToIndex(4, 4)] = 'white'
  return board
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

export function isValidBoard(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== CELL_COUNT) return false
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i]
    if (cell !== null && cell !== 'black' && cell !== 'white') return false
  }
  return true
}

export function isValidState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false
  const s = state as Partial<GameState>
  return (
    isValidBoard(s.board) &&
    isGameMode(s.mode) &&
    isPlayer(s.humanPlayer) &&
    isPlayer(s.currentPlayer) &&
    (s.status === 'playing' || s.status === 'won' || s.status === 'draw') &&
    typeof s.moveCount === 'number' &&
    Number.isInteger(s.moveCount) &&
    s.moveCount >= 0 &&
    Array.isArray(s.history)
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

export function formatCoord(coord: Coord | null | undefined): string {
  if (!coord || !isValidCoord(coord.row, coord.col)) return '—'
  return `${COLUMN_LABELS[coord.col]}${coord.row + 1}`
}

export function getOtherPlayer(player: Player): Player {
  return player === 'black' ? 'white' : 'black'
}

export function countDiscs(board: Board): DiscCounts {
  let black = 0
  let white = 0
  let empty = 0
  if (!isValidBoard(board)) {
    return { black: 0, white: 0, empty: 0 }
  }
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i]
    if (cell === 'black') black++
    else if (cell === 'white') white++
    else empty++
  }
  return { black, white, empty }
}

/**
 * Compute all opponent discs that would be flipped if `player` places a disc at `(row, col)`.
 * Returns an empty array for invalid coordinates, occupied squares, or non-sandwich moves.
 */
export function getFlips(
  board: Board,
  row: number,
  col: number,
  player: Player
): Coord[] {
  if (!isValidBoard(board) || !isPlayer(player) || !isValidCoord(row, col)) {
    return []
  }
  if (board[coordToIndex(row, col)] !== null) {
    return []
  }

  const opponent = getOtherPlayer(player)
  const flipped: Coord[] = []

  for (const [dr, dc] of DIRECTIONS) {
    const line: Coord[] = []
    let r = row + dr
    let c = col + dc

    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
      const cell = board[coordToIndex(r, c)]
      if (cell === opponent) {
        line.push({ row: r, col: c })
        r += dr
        c += dc
      } else if (cell === player) {
        if (line.length > 0) {
          for (const pos of line) flipped.push(pos)
        }
        break
      } else {
        break
      }
    }
  }

  return flipped
}

export function getLegalMoves(board: Board, player: Player): LegalMove[] {
  if (!isValidBoard(board) || !isPlayer(player)) return []
  const moves: LegalMove[] = []
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[coordToIndex(r, c)] !== null) continue
      const flips = getFlips(board, r, c, player)
      if (flips.length > 0) {
        moves.push({ row: r, col: c, flips })
      }
    }
  }
  return moves
}

export function hasLegalMove(board: Board, player: Player): boolean {
  if (!isValidBoard(board) || !isPlayer(player)) return false
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[coordToIndex(r, c)] !== null) continue
      if (getFlips(board, r, c, player).length > 0) {
        return true
      }
    }
  }
  return false
}

export function evaluateWinner(counts: DiscCounts): { status: 'won' | 'draw'; winner: Player | null } {
  if (counts.black > counts.white) return { status: 'won', winner: 'black' }
  if (counts.white > counts.black) return { status: 'won', winner: 'white' }
  return { status: 'draw', winner: null }
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const mode: GameMode = isGameMode(options?.mode) ? options.mode : 'ai'
  const humanPlayer: Player = isPlayer(options?.humanPlayer) ? options.humanPlayer : 'black'
  const board = createInitialBoard()
  return {
    board,
    mode,
    humanPlayer,
    currentPlayer: 'black',
    status: 'playing',
    winner: null,
    counts: countDiscs(board),
    moveCount: 0,
    lastMove: null,
    lastFlipped: [],
    lastPassedPlayer: null,
    history: [],
  }
}

/**
 * Construct a valid GameState from an arbitrary board snapshot (useful for testing
 * pass/endgame positions without playing a full game). Automatically resolves
 * initial pass or finished status when no legal moves remain.
 */
export function createStateFromBoard(
  board: Board,
  options: BoardStateOptions = {}
): GameState {
  if (!isValidBoard(board)) {
    return createInitialState(options)
  }
  const cloned = board.slice()
  const mode: GameMode = isGameMode(options?.mode) ? options.mode : 'pvp'
  const humanPlayer: Player = isPlayer(options?.humanPlayer) ? options.humanPlayer : 'black'
  const requestedPlayer: Player = isPlayer(options?.currentPlayer) ? options.currentPlayer : 'black'
  const counts = countDiscs(cloned)

  const currentHasMove = hasLegalMove(cloned, requestedPlayer)
  const opponent = getOtherPlayer(requestedPlayer)
  const opponentHasMove = hasLegalMove(cloned, opponent)

  let status: GameStatus = 'playing'
  let winner: Player | null = null
  let currentPlayer: Player = requestedPlayer
  let lastPassedPlayer: Player | null = null

  if (!currentHasMove && !opponentHasMove) {
    const result = evaluateWinner(counts)
    status = result.status
    winner = result.winner
  } else if (!currentHasMove && opponentHasMove) {
    currentPlayer = opponent
    lastPassedPlayer = requestedPlayer
  }

  return {
    board: cloned,
    mode,
    humanPlayer,
    currentPlayer,
    status,
    winner,
    counts,
    moveCount: counts.black + counts.white - 4 > 0 ? counts.black + counts.white - 4 : 0,
    lastMove: null,
    lastFlipped: [],
    lastPassedPlayer,
    history: [],
  }
}

export function applyMove(state: GameState, row: number, col: number): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (!isValidCoord(row, col)) {
    return { valid: false, errorCode: 'INVALID_COORD', state }
  }

  const idx = coordToIndex(row, col)
  if (state.board[idx] !== null) {
    return { valid: false, errorCode: 'CELL_OCCUPIED', state }
  }

  const player = state.currentPlayer
  const flips = getFlips(state.board, row, col, player)
  if (flips.length === 0) {
    return { valid: false, errorCode: 'ILLEGAL_MOVE', state }
  }

  const nextBoard = state.board.slice()
  nextBoard[idx] = player
  for (const pos of flips) {
    nextBoard[coordToIndex(pos.row, pos.col)] = player
  }

  const counts = countDiscs(nextBoard)
  const opponent = getOtherPlayer(player)
  const opponentCanMove = counts.empty > 0 && hasLegalMove(nextBoard, opponent)
  const currentCanMove = counts.empty > 0 && !opponentCanMove && hasLegalMove(nextBoard, player)

  let status: GameStatus = 'playing'
  let winner: Player | null = null
  let nextPlayer: Player = opponent
  let opponentPassed = false
  let lastPassedPlayer: Player | null = null

  if (opponentCanMove) {
    nextPlayer = opponent
  } else if (currentCanMove) {
    // Opponent has no legal move: auto-pass back to current player
    nextPlayer = player
    opponentPassed = true
    lastPassedPlayer = opponent
  } else {
    // Neither player can move (or board is full): game ends
    const result = evaluateWinner(counts)
    status = result.status
    winner = result.winner
    nextPlayer = opponent
  }

  const record: MoveRecord = {
    player,
    row,
    col,
    flipped: flips.map((f) => ({ row: f.row, col: f.col })),
    opponentPassed,
  }

  const nextState: GameState = {
    board: nextBoard,
    mode: state.mode,
    humanPlayer: state.humanPlayer,
    currentPlayer: nextPlayer,
    status,
    winner,
    counts,
    moveCount: state.moveCount + 1,
    lastMove: { row, col },
    lastFlipped: flips.map((f) => ({ row: f.row, col: f.col })),
    lastPassedPlayer,
    history: [...state.history, record],
  }

  return { valid: true, state: nextState }
}

export function canUndo(state: GameState): boolean {
  if (!isValidState(state)) return false
  return state.history.length > 0
}

function undoSingleRecord(board: CellValue[], record: MoveRecord): CellValue[] {
  const next = board.slice()
  const opponent = getOtherPlayer(record.player)
  next[coordToIndex(record.row, record.col)] = null
  for (const pos of record.flipped) {
    next[coordToIndex(pos.row, pos.col)] = opponent
  }
  return next
}

/**
 * Undo the last move. In PvP mode, rolls back 1 move. In AI mode, rolls back
 * AI moves until the previous human move is also undone (stopping cleanly if the
 * board runs out of history). Does not mutate the input state.
 */
export function undoMove(state: GameState): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.history.length === 0) {
    return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
  }

  const nextHistory = state.history.slice()
  let nextBoard = state.board.slice()
  let nextMoveCount = state.moveCount
  let restoredPlayer: Player = state.currentPlayer

  if (state.mode === 'ai') {
    while (nextHistory.length > 0) {
      const rec = nextHistory.pop()!
      nextBoard = undoSingleRecord(nextBoard, rec)
      nextMoveCount = Math.max(0, nextMoveCount - 1)
      restoredPlayer = rec.player
      if (rec.player === state.humanPlayer) {
        break
      }
    }
  } else {
    const rec = nextHistory.pop()!
    nextBoard = undoSingleRecord(nextBoard, rec)
    nextMoveCount = Math.max(0, nextMoveCount - 1)
    restoredPlayer = rec.player
  }

  const lastRec = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null
  const counts = countDiscs(nextBoard)
  const lastPassedPlayer = lastRec && lastRec.opponentPassed ? getOtherPlayer(lastRec.player) : null

  return {
    valid: true,
    state: {
      board: nextBoard,
      mode: state.mode,
      humanPlayer: state.humanPlayer,
      currentPlayer: restoredPlayer,
      status: 'playing',
      winner: null,
      counts,
      moveCount: nextMoveCount,
      lastMove: lastRec ? { row: lastRec.row, col: lastRec.col } : null,
      lastFlipped: lastRec ? lastRec.flipped.map((f) => ({ row: f.row, col: f.col })) : [],
      lastPassedPlayer,
      history: nextHistory,
    },
  }
}

export function isAiTurn(state: GameState): boolean {
  return (
    isValidState(state) &&
    state.status === 'playing' &&
    state.mode === 'ai' &&
    state.currentPlayer !== state.humanPlayer
  )
}

export function applyScore(scores: ScoreBoard, state: GameState): ScoreBoard {
  const safeScores: ScoreBoard = {
    black: typeof scores?.black === 'number' && Number.isFinite(scores.black) && scores.black >= 0 ? scores.black : 0,
    white: typeof scores?.white === 'number' && Number.isFinite(scores.white) && scores.white >= 0 ? scores.white : 0,
    draws: typeof scores?.draws === 'number' && Number.isFinite(scores.draws) && scores.draws >= 0 ? scores.draws : 0,
  }
  if (!isValidState(state)) return safeScores
  if (state.status === 'won' && state.winner === 'black') {
    return { ...safeScores, black: safeScores.black + 1 }
  }
  if (state.status === 'won' && state.winner === 'white') {
    return { ...safeScores, white: safeScores.white + 1 }
  }
  if (state.status === 'draw') {
    return { ...safeScores, draws: safeScores.draws + 1 }
  }
  return safeScores
}

/**
 * Get positional weight for `(row, col)` on `board`, relaxing penalties on
 * C-squares and X-squares when their adjacent corner is already occupied.
 */
export function getPositionWeight(board: Board, row: number, col: number, player?: Player): number {
  if (!isValidCoord(row, col)) return 0
  let weight = POSITION_WEIGHTS[row][col]
  if (weight < 0 && isValidBoard(board)) {
    for (const group of CORNER_ADJACENT) {
      const matches = group.squares.some((s) => s.row === row && s.col === col)
      if (!matches) continue
      const cornerOwner = board[coordToIndex(group.corner.row, group.corner.col)]
      if (cornerOwner !== null) {
        // Once the corner is occupied, the adjacent square is no longer a gift
        weight = player && cornerOwner === player ? 12 : 4
      }
      break
    }
  }
  return weight
}

/**
 * Score a legal move by positional weight (corners / edges / C & X squares)
 * combined with flipped disc count.
 */
export function scoreMoveForAi(
  board: Board,
  move: LegalMove,
  player: Player
): number {
  if (!isValidBoard(board) || !isPlayer(player) || !move || !isValidCoord(move.row, move.col)) {
    return -Infinity
  }
  const posScore = getPositionWeight(board, move.row, move.col, player)
  const flipScore = Array.isArray(move.flips) ? move.flips.length * FLIP_WEIGHT : 0
  return posScore + flipScore
}

function sanitizeRng(rng: (() => number) | undefined): number {
  try {
    const raw = typeof rng === 'function' ? rng() : Math.random()
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
    if (raw <= 0) return 0
    if (raw >= 1) return 0.999999999
    return raw
  } catch {
    return 0
  }
}

/**
 * Choose a move for the current player using flip count + corner/edge positional
 * weights. Accepts an injectable RNG to break ties deterministically in tests.
 * Returns null if the state is invalid, already ended, or has no legal moves.
 */
export function chooseAiMove(
  state: GameState,
  rng: () => number = Math.random
): Coord | null {
  if (!isValidState(state) || state.status !== 'playing') return null
  const moves = getLegalMoves(state.board, state.currentPlayer)
  if (moves.length === 0) return null

  let bestScore = -Infinity
  let bestMoves: LegalMove[] = []

  for (const move of moves) {
    const score = scoreMoveForAi(state.board, move, state.currentPlayer)
    if (score > bestScore) {
      bestScore = score
      bestMoves = [move]
    } else if (score === bestScore) {
      bestMoves.push(move)
    }
  }

  const pickIndex = Math.floor(sanitizeRng(rng) * bestMoves.length)
  const chosen = bestMoves[pickIndex] ?? bestMoves[0]
  return { row: chosen.row, col: chosen.col }
}
