export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Player = 'black' | 'red'

export interface Piece {
  player: Player
  king: boolean
}

export type CellValue = Piece | null

export type Board = readonly CellValue[]

export type GameMode = 'pvp' | 'ai'

export type GameStatus = 'playing' | 'won' | 'draw'

export type DrawReason = 'quiet_limit' | null

export interface Coord {
  row: number
  col: number
}

export interface LegalMove {
  from: Coord
  to: Coord
  /** Captured opponent piece square, or null for a quiet diagonal step. */
  capture: Coord | null
  /** True when a regular piece reaches the far rank and gets crowned. */
  promotes: boolean
}

export type MoveErrorCode =
  | 'INVALID_STATE'
  | 'GAME_OVER'
  | 'INVALID_COORD'
  | 'NO_PIECE'
  | 'WRONG_PLAYER'
  | 'MUST_CONTINUE_JUMP'
  | 'MUST_CAPTURE'
  | 'ILLEGAL_MOVE'
  | 'NOTHING_TO_UNDO'

export interface PieceCounts {
  blackMen: number
  blackKings: number
  blackTotal: number
  redMen: number
  redKings: number
  redTotal: number
}

export interface MoveRecord {
  player: Player
  from: Coord
  to: Coord
  capture: Coord | null
  promotes: boolean
  continuedJump: boolean
}

export interface HistorySnapshot {
  board: CellValue[]
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  drawReason: DrawReason
  mustContinueFrom: Coord | null
  moveCount: number
  halfMoveClock: number
  lastMove: LegalMove | null
  lastCaptured: Coord | null
  record: MoveRecord
}

export interface GameState {
  board: CellValue[]
  mode: GameMode
  humanPlayer: Player
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  drawReason: DrawReason
  /** Non-null when the current player must continue a multi-jump sequence with this piece. */
  mustContinueFrom: Coord | null
  counts: PieceCounts
  moveCount: number
  /** Counts half-moves (steps) since the last capture or regular-piece move/promotion. */
  halfMoveClock: number
  lastMove: LegalMove | null
  lastCaptured: Coord | null
  history: HistorySnapshot[]
}

export interface ScoreBoard {
  black: number
  red: number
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
  mustContinueFrom?: Coord | null
  halfMoveClock?: number
}

export const BOARD_SIZE = 8
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE
export const QUIET_HALF_MOVE_LIMIT = 80

export const SUPPORTED_MODES: readonly GameMode[] = ['pvp', 'ai']
export const SUPPORTED_PLAYERS: readonly Player[] = ['black', 'red']

export const COLUMN_LABELS: readonly string[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

const ALL_DIAGONALS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

const BLACK_FORWARD: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
]

const RED_FORWARD: readonly [number, number][] = [
  [1, -1],
  [1, 1],
]

export function getOpponent(player: Player): Player {
  return player === 'black' ? 'red' : 'black'
}

export function isDarkSquare(row: number, col: number): boolean {
  return isValidCoord(row, col) && (row + col) % 2 === 1
}

export function isValidCoord(row: number, col: number): boolean {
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

export function coordsEqual(a: Coord | null | undefined, b: Coord | null | undefined): boolean {
  if (!a || !b) return false
  return a.row === b.row && a.col === b.col
}

export function coordToIndex(row: number, col: number): number {
  if (!isValidCoord(row, col)) return -1
  return row * BOARD_SIZE + col
}

export function indexToCoord(index: number): Coord | null {
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= CELL_COUNT) {
    return null
  }
  return {
    row: Math.floor(index / BOARD_SIZE),
    col: index % BOARD_SIZE,
  }
}

export function formatCoord(coord: Coord | null | undefined): string {
  if (!coord || !isValidCoord(coord.row, coord.col)) return ''
  const colLabel = COLUMN_LABELS[coord.col]
  const rowLabel = BOARD_SIZE - coord.row
  return `${colLabel}${rowLabel}`
}

export function clonePiece(piece: CellValue): CellValue {
  if (!piece) return null
  return { player: piece.player, king: Boolean(piece.king) }
}

export function cloneBoard(board: Board): CellValue[] {
  return board.map(clonePiece)
}

function cloneMove(move: LegalMove | null): LegalMove | null {
  if (!move) return null
  return {
    from: { row: move.from.row, col: move.from.col },
    to: { row: move.to.row, col: move.to.col },
    capture: move.capture ? { row: move.capture.row, col: move.capture.col } : null,
    promotes: move.promotes,
  }
}

function isValidPiece(cell: unknown): cell is CellValue {
  if (cell === null) return true
  if (typeof cell !== 'object') return false
  const candidate = cell as Record<string, unknown>
  return (
    (candidate.player === 'black' || candidate.player === 'red') &&
    typeof candidate.king === 'boolean'
  )
}

function isValidState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false
  const s = state as Partial<GameState>
  if (!Array.isArray(s.board) || s.board.length !== CELL_COUNT) return false
  if (s.currentPlayer !== 'black' && s.currentPlayer !== 'red') return false
  if (s.mode !== 'pvp' && s.mode !== 'ai') return false
  if (s.humanPlayer !== 'black' && s.humanPlayer !== 'red') return false
  if (s.status !== 'playing' && s.status !== 'won' && s.status !== 'draw') return false
  if (!Array.isArray(s.history)) return false
  if (s.mustContinueFrom !== null && s.mustContinueFrom !== undefined) {
    if (!isValidCoord(s.mustContinueFrom.row, s.mustContinueFrom.col)) return false
  }
  return s.board.every(isValidPiece)
}

function normalizeMode(mode: unknown): GameMode {
  return mode === 'ai' ? 'ai' : 'pvp'
}

function normalizePlayer(player: unknown, fallback: Player): Player {
  return player === 'black' || player === 'red' ? player : fallback
}

function getMoveDirections(piece: Piece): readonly [number, number][] {
  if (piece.king) return ALL_DIAGONALS
  return piece.player === 'black' ? BLACK_FORWARD : RED_FORWARD
}

function isPromotionRow(player: Player, row: number): boolean {
  return (player === 'black' && row === 0) || (player === 'red' && row === BOARD_SIZE - 1)
}

export function countPieces(board: Board): PieceCounts {
  let blackMen = 0
  let blackKings = 0
  let redMen = 0
  let redKings = 0
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i]
    if (!cell) continue
    if (cell.player === 'black') {
      if (cell.king) blackKings++
      else blackMen++
    } else if (cell.player === 'red') {
      if (cell.king) redKings++
      else redMen++
    }
  }
  return {
    blackMen,
    blackKings,
    blackTotal: blackMen + blackKings,
    redMen,
    redKings,
    redTotal: redMen + redKings,
  }
}

export function createInitialBoard(): CellValue[] {
  const board: CellValue[] = Array.from({ length: CELL_COUNT }, () => null)
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if ((row + col) % 2 !== 1) continue
      if (row <= 2) {
        board[row * BOARD_SIZE + col] = { player: 'red', king: false }
      } else if (row >= 5) {
        board[row * BOARD_SIZE + col] = { player: 'black', king: false }
      }
    }
  }
  return board
}

export function createEmptyBoard(): CellValue[] {
  return Array.from({ length: CELL_COUNT }, () => null)
}

export function createEmptyScores(): ScoreBoard {
  return { black: 0, red: 0, draws: 0 }
}

export function applyScore(scores: ScoreBoard, winner: Player | null, status: GameStatus): ScoreBoard {
  const next: ScoreBoard = {
    black: Number.isFinite(scores?.black) && scores.black >= 0 ? Math.floor(scores.black) : 0,
    red: Number.isFinite(scores?.red) && scores.red >= 0 ? Math.floor(scores.red) : 0,
    draws: Number.isFinite(scores?.draws) && scores.draws >= 0 ? Math.floor(scores.draws) : 0,
  }
  if (status === 'won' && winner === 'black') next.black += 1
  else if (status === 'won' && winner === 'red') next.red += 1
  else if (status === 'draw') next.draws += 1
  return next
}

export function getCapturesFromSquare(board: Board, row: number, col: number): LegalMove[] {
  if (!Array.isArray(board) || board.length !== CELL_COUNT || !isValidCoord(row, col)) return []
  const piece = board[row * BOARD_SIZE + col]
  if (!piece) return []
  const opponent = getOpponent(piece.player)
  const captures: LegalMove[] = []
  for (const [dr, dc] of getMoveDirections(piece)) {
    const midRow = row + dr
    const midCol = col + dc
    const endRow = row + dr * 2
    const endCol = col + dc * 2
    if (!isValidCoord(midRow, midCol) || !isValidCoord(endRow, endCol)) continue
    const midPiece = board[midRow * BOARD_SIZE + midCol]
    const endPiece = board[endRow * BOARD_SIZE + endCol]
    if (midPiece && midPiece.player === opponent && endPiece === null) {
      captures.push({
        from: { row, col },
        to: { row: endRow, col: endCol },
        capture: { row: midRow, col: midCol },
        promotes: !piece.king && isPromotionRow(piece.player, endRow),
      })
    }
  }
  return captures
}

export function getSimpleMovesFromSquare(board: Board, row: number, col: number): LegalMove[] {
  if (!Array.isArray(board) || board.length !== CELL_COUNT || !isValidCoord(row, col)) return []
  const piece = board[row * BOARD_SIZE + col]
  if (!piece) return []
  const moves: LegalMove[] = []
  for (const [dr, dc] of getMoveDirections(piece)) {
    const toRow = row + dr
    const toCol = col + dc
    if (!isValidCoord(toRow, toCol)) continue
    if (board[toRow * BOARD_SIZE + toCol] !== null) continue
    moves.push({
      from: { row, col },
      to: { row: toRow, col: toCol },
      capture: null,
      promotes: !piece.king && isPromotionRow(piece.player, toRow),
    })
  }
  return moves
}

export function getLegalMovesForBoard(
  board: Board,
  player: Player,
  mustContinueFrom: Coord | null = null
): LegalMove[] {
  if (!Array.isArray(board) || board.length !== CELL_COUNT) return []
  if (player !== 'black' && player !== 'red') return []

  if (mustContinueFrom) {
    if (!isValidCoord(mustContinueFrom.row, mustContinueFrom.col)) return []
    const piece = board[mustContinueFrom.row * BOARD_SIZE + mustContinueFrom.col]
    if (!piece || piece.player !== player) return []
    return getCapturesFromSquare(board, mustContinueFrom.row, mustContinueFrom.col)
  }

  const captures: LegalMove[] = []
  const quietMoves: LegalMove[] = []

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row * BOARD_SIZE + col]
      if (!piece || piece.player !== player) continue
      const sqCaptures = getCapturesFromSquare(board, row, col)
      if (sqCaptures.length > 0) {
        captures.push(...sqCaptures)
      } else if (captures.length === 0) {
        quietMoves.push(...getSimpleMovesFromSquare(board, row, col))
      }
    }
  }

  return captures.length > 0 ? captures : quietMoves
}

export function getLegalMoves(state: GameState): LegalMove[] {
  if (!isValidState(state) || state.status !== 'playing') return []
  return getLegalMovesForBoard(state.board, state.currentPlayer, state.mustContinueFrom)
}

export function hasMandatoryCapture(state: GameState): boolean {
  const moves = getLegalMoves(state)
  return moves.length > 0 && moves[0].capture !== null
}

function resolveStatus(
  board: Board,
  currentPlayer: Player,
  mustContinueFrom: Coord | null,
  halfMoveClock: number
): { status: GameStatus; winner: Player | null; drawReason: DrawReason } {
  const counts = countPieces(board)
  if (counts.blackTotal === 0) {
    return { status: 'won', winner: 'red', drawReason: null }
  }
  if (counts.redTotal === 0) {
    return { status: 'won', winner: 'black', drawReason: null }
  }
  const legal = getLegalMovesForBoard(board, currentPlayer, mustContinueFrom)
  if (legal.length === 0) {
    return { status: 'won', winner: getOpponent(currentPlayer), drawReason: null }
  }
  if (halfMoveClock >= QUIET_HALF_MOVE_LIMIT) {
    return { status: 'draw', winner: null, drawReason: 'quiet_limit' }
  }
  return { status: 'playing', winner: null, drawReason: null }
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const board = createInitialBoard()
  return {
    board,
    mode: normalizeMode(options.mode),
    humanPlayer: normalizePlayer(options.humanPlayer, 'black'),
    currentPlayer: 'black',
    status: 'playing',
    winner: null,
    drawReason: null,
    mustContinueFrom: null,
    counts: countPieces(board),
    moveCount: 0,
    halfMoveClock: 0,
    lastMove: null,
    lastCaptured: null,
    history: [],
  }
}

export function createStateFromBoard(board: Board, options: BoardStateOptions = {}): GameState {
  if (!Array.isArray(board) || board.length !== CELL_COUNT || !board.every(isValidPiece)) {
    throw new Error('Board must be an array of 64 valid cells.')
  }
  const cloned = cloneBoard(board)
  const currentPlayer = normalizePlayer(options.currentPlayer, 'black')
  const mustContinueFrom =
    options.mustContinueFrom && isValidCoord(options.mustContinueFrom.row, options.mustContinueFrom.col)
      ? { row: options.mustContinueFrom.row, col: options.mustContinueFrom.col }
      : null
  const halfMoveClock =
    typeof options.halfMoveClock === 'number' &&
    Number.isInteger(options.halfMoveClock) &&
    options.halfMoveClock >= 0
      ? options.halfMoveClock
      : 0

  const resolved = resolveStatus(cloned, currentPlayer, mustContinueFrom, halfMoveClock)

  return {
    board: cloned,
    mode: normalizeMode(options.mode),
    humanPlayer: normalizePlayer(options.humanPlayer, 'black'),
    currentPlayer,
    status: resolved.status,
    winner: resolved.winner,
    drawReason: resolved.drawReason,
    mustContinueFrom: resolved.status === 'playing' ? mustContinueFrom : null,
    counts: countPieces(cloned),
    moveCount: 0,
    halfMoveClock,
    lastMove: null,
    lastCaptured: null,
    history: [],
  }
}

export function isAiTurn(state: GameState): boolean {
  if (!isValidState(state)) return false
  return state.status === 'playing' && state.mode === 'ai' && state.currentPlayer !== state.humanPlayer
}

export function applyMove(state: GameState, from: Coord, to: Coord): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (!from || !to || !isValidCoord(from.row, from.col) || !isValidCoord(to.row, to.col)) {
    return { valid: false, errorCode: 'INVALID_COORD', state }
  }

  const fromIdx = from.row * BOARD_SIZE + from.col
  const piece = state.board[fromIdx]
  if (!piece) {
    return { valid: false, errorCode: 'NO_PIECE', state }
  }
  if (piece.player !== state.currentPlayer) {
    return { valid: false, errorCode: 'WRONG_PLAYER', state }
  }
  if (state.mustContinueFrom && !coordsEqual(from, state.mustContinueFrom)) {
    return { valid: false, errorCode: 'MUST_CONTINUE_JUMP', state }
  }

  const legalMoves = getLegalMovesForBoard(state.board, state.currentPlayer, state.mustContinueFrom)
  const matched = legalMoves.find(
    (m) =>
      m.from.row === from.row &&
      m.from.col === from.col &&
      m.to.row === to.row &&
      m.to.col === to.col
  )

  if (!matched) {
    const anyCapture = legalMoves.length > 0 && legalMoves[0].capture !== null
    if (anyCapture && Math.abs(to.row - from.row) === 1 && Math.abs(to.col - from.col) === 1) {
      return { valid: false, errorCode: 'MUST_CAPTURE', state }
    }
    return { valid: false, errorCode: 'ILLEGAL_MOVE', state }
  }

  const nextBoard = cloneBoard(state.board)
  const movedPiece: Piece = {
    player: piece.player,
    king: piece.king || matched.promotes,
  }
  nextBoard[fromIdx] = null
  nextBoard[to.row * BOARD_SIZE + to.col] = movedPiece

  if (matched.capture) {
    nextBoard[matched.capture.row * BOARD_SIZE + matched.capture.col] = null
  }

  // Standard American Checkers rule: promotion immediately ends the turn (no continuing jump as a new king).
  const canContinue =
    matched.capture !== null &&
    !matched.promotes &&
    getCapturesFromSquare(nextBoard, to.row, to.col).length > 0

  const nextPlayer = canContinue ? state.currentPlayer : getOpponent(state.currentPlayer)
  const nextMustContinueFrom: Coord | null = canContinue ? { row: to.row, col: to.col } : null
  const resetsClock = matched.capture !== null || !piece.king
  const nextHalfMoveClock = resetsClock ? 0 : state.halfMoveClock + 1
  const resolved = resolveStatus(nextBoard, nextPlayer, nextMustContinueFrom, nextHalfMoveClock)

  const record: MoveRecord = {
    player: state.currentPlayer,
    from: { row: from.row, col: from.col },
    to: { row: to.row, col: to.col },
    capture: matched.capture ? { row: matched.capture.row, col: matched.capture.col } : null,
    promotes: matched.promotes,
    continuedJump: canContinue,
  }

  const snapshot: HistorySnapshot = {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    status: state.status,
    winner: state.winner,
    drawReason: state.drawReason,
    mustContinueFrom: state.mustContinueFrom
      ? { row: state.mustContinueFrom.row, col: state.mustContinueFrom.col }
      : null,
    moveCount: state.moveCount,
    halfMoveClock: state.halfMoveClock,
    lastMove: cloneMove(state.lastMove),
    lastCaptured: state.lastCaptured
      ? { row: state.lastCaptured.row, col: state.lastCaptured.col }
      : null,
    record,
  }

  const nextState: GameState = {
    board: nextBoard,
    mode: state.mode,
    humanPlayer: state.humanPlayer,
    currentPlayer: nextPlayer,
    status: resolved.status,
    winner: resolved.winner,
    drawReason: resolved.drawReason,
    mustContinueFrom: resolved.status === 'playing' ? nextMustContinueFrom : null,
    counts: countPieces(nextBoard),
    moveCount: state.moveCount + 1,
    halfMoveClock: nextHalfMoveClock,
    lastMove: cloneMove(matched),
    lastCaptured: matched.capture ? { row: matched.capture.row, col: matched.capture.col } : null,
    history: [...state.history, snapshot],
  }

  return { valid: true, state: nextState }
}

export function canUndo(state: GameState): boolean {
  if (!isValidState(state)) return false
  if (state.history.length === 0) return false
  if (state.mode === 'ai') {
    return state.history.some((snap) => snap.currentPlayer === state.humanPlayer)
  }
  return true
}

export function undoMove(state: GameState): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.history.length === 0) {
    return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
  }

  let targetIndex = state.history.length - 1
  if (state.mode === 'ai') {
    // Rewind back to the start of the most recent human step.
    while (targetIndex > 0 && state.history[targetIndex].currentPlayer !== state.humanPlayer) {
      targetIndex--
    }
    if (state.history[targetIndex].currentPlayer !== state.humanPlayer) {
      return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
    }
  }

  const snap = state.history[targetIndex]
  const nextState: GameState = {
    board: cloneBoard(snap.board),
    mode: state.mode,
    humanPlayer: state.humanPlayer,
    currentPlayer: snap.currentPlayer,
    status: snap.status,
    winner: snap.winner,
    drawReason: snap.drawReason,
    mustContinueFrom: snap.mustContinueFrom
      ? { row: snap.mustContinueFrom.row, col: snap.mustContinueFrom.col }
      : null,
    counts: countPieces(snap.board),
    moveCount: snap.moveCount,
    halfMoveClock: snap.halfMoveClock,
    lastMove: cloneMove(snap.lastMove),
    lastCaptured: snap.lastCaptured ? { row: snap.lastCaptured.row, col: snap.lastCaptured.col } : null,
    history: state.history.slice(0, targetIndex),
  }

  return { valid: true, state: nextState }
}

interface SearchPosition {
  board: CellValue[]
  currentPlayer: Player
  mustContinueFrom: Coord | null
  halfMoveClock: number
}

function applySearchMove(pos: SearchPosition, move: LegalMove): SearchPosition {
  const nextBoard = cloneBoard(pos.board)
  const fromIdx = move.from.row * BOARD_SIZE + move.from.col
  const piece = nextBoard[fromIdx]!
  nextBoard[fromIdx] = null
  nextBoard[move.to.row * BOARD_SIZE + move.to.col] = {
    player: piece.player,
    king: piece.king || move.promotes,
  }
  if (move.capture) {
    nextBoard[move.capture.row * BOARD_SIZE + move.capture.col] = null
  }
  const canContinue =
    move.capture !== null &&
    !move.promotes &&
    getCapturesFromSquare(nextBoard, move.to.row, move.to.col).length > 0

  return {
    board: nextBoard,
    currentPlayer: canContinue ? pos.currentPlayer : getOpponent(pos.currentPlayer),
    mustContinueFrom: canContinue ? { row: move.to.row, col: move.to.col } : null,
    halfMoveClock: move.capture !== null || !piece.king ? 0 : pos.halfMoveClock + 1,
  }
}

export function evaluateBoard(board: Board, perspective: Player): number {
  let score = 0
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row * BOARD_SIZE + col]
      if (!piece) continue

      const sign = piece.player === perspective ? 1 : -1
      if (piece.king) {
        // Kings are worth significantly more, with mild center preference.
        const centerDist = Math.abs(row - 3.5) + Math.abs(col - 3.5)
        score += sign * (175 + (7 - centerDist) * 2)
      } else {
        const advancement = piece.player === 'black' ? BOARD_SIZE - 1 - row : row
        const isBackRow =
          (piece.player === 'black' && row === BOARD_SIZE - 1) ||
          (piece.player === 'red' && row === 0)
        const isCenterCol = col >= 2 && col <= 5
        const isCenterRow = row >= 2 && row <= 5
        let val = 100 + advancement * 4
        if (isBackRow) val += 10
        if (isCenterCol && isCenterRow) val += 8
        else if (col === 0 || col === BOARD_SIZE - 1) val += 2
        score += sign * val
      }
    }
  }
  return score
}

const WIN_SCORE = 100000

function minimax(
  pos: SearchPosition,
  depth: number,
  alpha: number,
  beta: number,
  aiPlayer: Player
): number {
  if (pos.halfMoveClock >= QUIET_HALF_MOVE_LIMIT) return 0

  const moves = getLegalMovesForBoard(pos.board, pos.currentPlayer, pos.mustContinueFrom)
  if (moves.length === 0) {
    return pos.currentPlayer === aiPlayer ? -WIN_SCORE - depth : WIN_SCORE + depth
  }

  if (depth <= 0 && !pos.mustContinueFrom) {
    const mobility = pos.currentPlayer === aiPlayer ? moves.length * 2 : -moves.length * 2
    return evaluateBoard(pos.board, aiPlayer) + mobility
  }

  const maximizing = pos.currentPlayer === aiPlayer
  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      const next = applySearchMove(pos, move)
      // Do not burn full turn depth on forced continuation steps of a multi-jump.
      const nextDepth = next.mustContinueFrom ? depth : depth - 1
      const val = minimax(next, Math.max(0, nextDepth), alpha, beta, aiPlayer)
      if (val > best) best = val
      if (val > alpha) alpha = val
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const move of moves) {
      const next = applySearchMove(pos, move)
      const nextDepth = next.mustContinueFrom ? depth : depth - 1
      const val = minimax(next, Math.max(0, nextDepth), alpha, beta, aiPlayer)
      if (val < best) best = val
      if (val < beta) beta = val
      if (beta <= alpha) break
    }
    return best
  }
}

export function chooseAiMove(
  state: GameState,
  rng: () => number = Math.random,
  searchDepth = 4
): LegalMove | null {
  if (!isValidState(state) || state.status !== 'playing') return null
  const moves = getLegalMoves(state)
  if (moves.length === 0) return null
  if (moves.length === 1) return cloneMove(moves[0])

  const aiPlayer = state.currentPlayer
  const depth = Number.isInteger(searchDepth) && searchDepth >= 1 ? Math.min(searchDepth, 6) : 4
  const rootPos: SearchPosition = {
    board: state.board,
    currentPlayer: state.currentPlayer,
    mustContinueFrom: state.mustContinueFrom,
    halfMoveClock: state.halfMoveClock,
  }

  let bestScore = -Infinity
  const scored: { move: LegalMove; score: number }[] = []

  for (const move of moves) {
    const next = applySearchMove(rootPos, move)
    const nextDepth = next.mustContinueFrom ? depth : depth - 1
    let score = minimax(next, Math.max(0, nextDepth), -Infinity, Infinity, aiPlayer)
    // Slight preference for immediate promotion / captures when tactical scores tie.
    if (move.capture) score += 0.5
    if (move.promotes) score += 0.4
    scored.push({ move, score })
    if (score > bestScore) bestScore = score
  }

  const tied = scored.filter((item) => Math.abs(item.score - bestScore) <= 0.05)
  const rawRand = typeof rng === 'function' ? rng() : Math.random()
  const clampedRand = Number.isFinite(rawRand) ? Math.min(Math.max(rawRand, 0), 0.999999) : 0
  const pickIndex = Math.floor(clampedRand * tied.length)
  return cloneMove(tied[pickIndex].move)
}

export function getMoveHistoryRecords(state: GameState): MoveRecord[] {
  if (!isValidState(state)) return []
  return state.history.map((snap) => ({
    ...snap.record,
    from: { ...snap.record.from },
    to: { ...snap.record.to },
    capture: snap.record.capture ? { ...snap.record.capture } : null,
  }))
}
