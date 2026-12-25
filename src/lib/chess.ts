export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Color = 'white' | 'black'

export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'

export type PromotionPiece = 'queen' | 'rook' | 'bishop' | 'knight'

export interface Piece {
  color: Color
  type: PieceType
}

export type CellValue = Piece | null

export type Board = readonly CellValue[]

export interface Coord {
  row: number
  col: number
}

export interface CastlingRights {
  whiteKingSide: boolean
  whiteQueenSide: boolean
  blackKingSide: boolean
  blackQueenSide: boolean
}

export type GameMode = 'pvp' | 'ai'

export type AiDifficulty = 'easy' | 'normal'

export type GameStatus = 'playing' | 'checkmate' | 'stalemate' | 'draw'

export type DrawReason = 'fifty_move' | 'insufficient_material' | 'threefold_repetition' | null

export interface LegalMove {
  from: Coord
  to: Coord
  piece: PieceType
  /** Captured piece type (equals 'pawn' for en passant), or null for quiet moves. */
  capture: PieceType | null
  /** Square of captured piece (differs from `to` for en passant). */
  captureCoord: Coord | null
  promotion: PromotionPiece | null
  castle: 'kingside' | 'queenside' | null
  enPassant: boolean
}

export type MoveErrorCode =
  | 'INVALID_STATE'
  | 'GAME_OVER'
  | 'INVALID_COORD'
  | 'NO_PIECE'
  | 'WRONG_PLAYER'
  | 'INVALID_PROMOTION'
  | 'ILLEGAL_MOVE'
  | 'NOTHING_TO_UNDO'

export interface MoveRecord {
  moveNumber: number
  color: Color
  piece: PieceType
  from: Coord
  to: Coord
  capture: PieceType | null
  promotion: PromotionPiece | null
  castle: 'kingside' | 'queenside' | null
  enPassant: boolean
  givesCheck: boolean
  givesCheckmate: boolean
  notation: string
}

export interface HistorySnapshot {
  board: CellValue[]
  currentPlayer: Color
  castlingRights: CastlingRights
  enPassantTarget: Coord | null
  halfMoveClock: number
  fullMoveNumber: number
  status: GameStatus
  winner: Color | null
  drawReason: DrawReason
  inCheck: boolean
  kingInCheckCoord: Coord | null
  lastMove: { from: Coord; to: Coord } | null
  capturedByWhite: PieceType[]
  capturedByBlack: PieceType[]
  positionCounts: Record<string, number>
  record: MoveRecord
}

export interface GameState {
  board: CellValue[]
  mode: GameMode
  humanColor: Color
  aiDifficulty: AiDifficulty
  currentPlayer: Color
  castlingRights: CastlingRights
  enPassantTarget: Coord | null
  halfMoveClock: number
  fullMoveNumber: number
  status: GameStatus
  winner: Color | null
  drawReason: DrawReason
  inCheck: boolean
  kingInCheckCoord: Coord | null
  lastMove: { from: Coord; to: Coord } | null
  /** Opponent piece types captured by White. */
  capturedByWhite: PieceType[]
  /** Opponent piece types captured by Black. */
  capturedByBlack: PieceType[]
  /** Frequency map of canonical position keys for threefold repetition detection. */
  positionCounts: Record<string, number>
  history: HistorySnapshot[]
}

export interface ScoreBoard {
  white: number
  black: number
  draws: number
}

export interface MoveResult {
  valid: boolean
  errorCode?: MoveErrorCode
  state: GameState
}

export interface InitialStateOptions {
  mode?: GameMode
  humanColor?: Color
  aiDifficulty?: AiDifficulty
}

export const BOARD_SIZE = 8
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE
export const FIFTY_MOVE_HALF_LIMIT = 100
export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const
export const SUPPORTED_COLORS: readonly Color[] = ['white', 'black']
export const PROMOTION_PIECES: readonly PromotionPiece[] = ['queen', 'rook', 'bishop', 'knight']

export const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
}

export const PIECE_ORDER: readonly PieceType[] = ['queen', 'rook', 'bishop', 'knight', 'pawn']

const PIECE_SAN: Record<PieceType, string> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: '',
}

const PIECE_FEN_LOWER: Record<PieceType, string> = {
  king: 'k',
  queen: 'q',
  rook: 'r',
  bishop: 'b',
  knight: 'n',
  pawn: 'p',
}

const FEN_TO_TYPE: Record<string, PieceType> = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
}

export const PIECE_UNICODE: Record<Color, Record<PieceType, string>> = {
  white: {
    king: '♔',
    queen: '♕',
    rook: '♖',
    bishop: '♗',
    knight: '♘',
    pawn: '♙',
  },
  black: {
    king: '♚',
    queen: '♛',
    rook: '♜',
    bishop: '♝',
    knight: '♞',
    pawn: '♟',
  },
}

// Piece-square tables from White's perspective (index 0 = a8, index 63 = h1)
const PST_PAWN: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
]

const PST_KNIGHT: readonly number[] = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
]

const PST_BISHOP: readonly number[] = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
]

const PST_ROOK: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
]

const PST_QUEEN: readonly number[] = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
]

const PST_KING_MID: readonly number[] = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
]

const PST_KING_END: readonly number[] = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
]

const KNIGHT_DELTAS: readonly [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
]

const KING_DELTAS: readonly [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
]

const BISHOP_DIRS: readonly [number, number][] = [
  [-1, -1], [-1, 1], [1, -1], [1, 1],
]

const ROOK_DIRS: readonly [number, number][] = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
]

const QUEEN_DIRS: readonly [number, number][] = [...BISHOP_DIRS, ...ROOK_DIRS]

export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export function oppositeColor(color: Color): Color {
  return color === 'white' ? 'black' : 'white'
}

export function isValidCoord(coord: unknown): coord is Coord {
  if (!coord || typeof coord !== 'object') return false
  const c = coord as { row?: unknown; col?: unknown }
  return (
    typeof c.row === 'number' &&
    typeof c.col === 'number' &&
    Number.isInteger(c.row) &&
    Number.isInteger(c.col) &&
    c.row >= 0 &&
    c.row < BOARD_SIZE &&
    c.col >= 0 &&
    c.col < BOARD_SIZE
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

export function coordsEqual(a: Coord | null | undefined, b: Coord | null | undefined): boolean {
  if (!a || !b) return false
  return a.row === b.row && a.col === b.col
}

export function formatCoord(coord: Coord): string {
  if (!isValidCoord(coord)) return ''
  return `${FILES[coord.col]}${RANKS[coord.row]}`
}

export function parseCoord(str: string): Coord | null {
  if (typeof str !== 'string' || str.length !== 2) return null
  const col = FILES.indexOf(str[0].toLowerCase() as (typeof FILES)[number])
  const row = RANKS.indexOf(str[1] as (typeof RANKS)[number])
  if (col === -1 || row === -1) return null
  return { row, col }
}

export function isLightSquare(row: number, col: number): boolean {
  return (row + col) % 2 === 0
}

export function isPromotionPiece(value: unknown): value is PromotionPiece {
  return (
    value === 'queen' ||
    value === 'rook' ||
    value === 'bishop' ||
    value === 'knight'
  )
}

function clonePiece(piece: CellValue): CellValue {
  return piece ? { color: piece.color, type: piece.type } : null
}

function cloneBoard(board: Board): CellValue[] {
  return board.map(clonePiece)
}

function cloneCastlingRights(rights: CastlingRights): CastlingRights {
  return {
    whiteKingSide: rights.whiteKingSide,
    whiteQueenSide: rights.whiteQueenSide,
    blackKingSide: rights.blackKingSide,
    blackQueenSide: rights.blackQueenSide,
  }
}

function cloneCoord(coord: Coord | null): Coord | null {
  return coord ? { row: coord.row, col: coord.col } : null
}

function isValidState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false
  const s = state as GameState
  if (!Array.isArray(s.board) || s.board.length !== CELL_COUNT) return false
  if (s.currentPlayer !== 'white' && s.currentPlayer !== 'black') return false
  if (!s.castlingRights || typeof s.castlingRights !== 'object') return false
  if (!Array.isArray(s.history)) return false
  if (!Array.isArray(s.capturedByWhite) || !Array.isArray(s.capturedByBlack)) return false
  if (!s.positionCounts || typeof s.positionCounts !== 'object') return false
  if (s.enPassantTarget !== null && !isValidCoord(s.enPassantTarget)) return false
  return true
}

function createEmptyBoard(): CellValue[] {
  return Array.from({ length: CELL_COUNT }, () => null)
}

export function findKing(board: Board, color: Color): Coord | null {
  for (let i = 0; i < CELL_COUNT; i++) {
    const p = board[i]
    if (p && p.color === color && p.type === 'king') {
      return indexToCoord(i)
    }
  }
  return null
}

/**
 * Returns true if square `target` is attacked by any piece belonging to `byColor`.
 */
export function isSquareAttacked(board: Board, target: Coord, byColor: Color): boolean {
  if (!isValidCoord(target)) return false
  const { row, col } = target

  // Pawn attacks (a white pawn attacks upwards, so it sits one row BELOW target)
  const pawnRow = byColor === 'white' ? row + 1 : row - 1
  if (pawnRow >= 0 && pawnRow < BOARD_SIZE) {
    for (const dc of [-1, 1]) {
      const pc = col + dc
      if (pc >= 0 && pc < BOARD_SIZE) {
        const p = board[coordToIndex(pawnRow, pc)]
        if (p && p.color === byColor && p.type === 'pawn') return true
      }
    }
  }

  // Knight attacks
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const r = row + dr
    const c = col + dc
    if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
      const p = board[coordToIndex(r, c)]
      if (p && p.color === byColor && p.type === 'knight') return true
    }
  }

  // King attacks
  for (const [dr, dc] of KING_DELTAS) {
    const r = row + dr
    const c = col + dc
    if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
      const p = board[coordToIndex(r, c)]
      if (p && p.color === byColor && p.type === 'king') return true
    }
  }

  // Orthogonal rays (rook, queen)
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr
    let c = col + dc
    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
      const p = board[coordToIndex(r, c)]
      if (p) {
        if (p.color === byColor && (p.type === 'rook' || p.type === 'queen')) return true
        break
      }
      r += dr
      c += dc
    }
  }

  // Diagonal rays (bishop, queen)
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr
    let c = col + dc
    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
      const p = board[coordToIndex(r, c)]
      if (p) {
        if (p.color === byColor && (p.type === 'bishop' || p.type === 'queen')) return true
        break
      }
      r += dr
      c += dc
    }
  }

  return false
}

export function isKingInCheck(board: Board, color: Color): boolean {
  const king = findKing(board, color)
  if (!king) return false
  return isSquareAttacked(board, king, oppositeColor(color))
}

function applyMoveToBoard(board: Board, move: LegalMove): CellValue[] {
  const next = cloneBoard(board)
  const fromIdx = coordToIndex(move.from.row, move.from.col)
  const toIdx = coordToIndex(move.to.row, move.to.col)
  const moving = next[fromIdx]
  if (!moving) return next

  next[fromIdx] = null
  if (move.enPassant && move.captureCoord) {
    next[coordToIndex(move.captureCoord.row, move.captureCoord.col)] = null
  }
  next[toIdx] = move.promotion
    ? { color: moving.color, type: move.promotion }
    : { color: moving.color, type: moving.type }

  if (move.castle) {
    const row = move.from.row
    if (move.castle === 'kingside') {
      const rook = next[coordToIndex(row, 7)]
      next[coordToIndex(row, 7)] = null
      next[coordToIndex(row, 5)] = rook
    } else {
      const rook = next[coordToIndex(row, 0)]
      next[coordToIndex(row, 0)] = null
      next[coordToIndex(row, 3)] = rook
    }
  }

  return next
}

function generatePseudoLegalMoves(
  board: Board,
  color: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
  onlyFrom?: Coord,
): LegalMove[] {
  const moves: LegalMove[] = []
  const opponent = oppositeColor(color)

  const startIdx = onlyFrom ? coordToIndex(onlyFrom.row, onlyFrom.col) : 0
  const endIdx = onlyFrom ? startIdx + 1 : CELL_COUNT

  for (let idx = startIdx; idx < endIdx; idx++) {
    const piece = board[idx]
    if (!piece || piece.color !== color) continue
    const from = indexToCoord(idx)
    const { row, col } = from

    if (piece.type === 'pawn') {
      const dir = color === 'white' ? -1 : 1
      const startRow = color === 'white' ? 6 : 1
      const promoRow = color === 'white' ? 0 : 7
      const oneStepRow = row + dir

      if (oneStepRow >= 0 && oneStepRow < BOARD_SIZE) {
        // Single push
        if (!board[coordToIndex(oneStepRow, col)]) {
          if (oneStepRow === promoRow) {
            for (const promo of PROMOTION_PIECES) {
              moves.push({
                from,
                to: { row: oneStepRow, col },
                piece: 'pawn',
                capture: null,
                captureCoord: null,
                promotion: promo,
                castle: null,
                enPassant: false,
              })
            }
          } else {
            moves.push({
              from,
              to: { row: oneStepRow, col },
              piece: 'pawn',
              capture: null,
              captureCoord: null,
              promotion: null,
              castle: null,
              enPassant: false,
            })

            // Double push from starting rank
            const twoStepRow = row + dir * 2
            if (row === startRow && !board[coordToIndex(twoStepRow, col)]) {
              moves.push({
                from,
                to: { row: twoStepRow, col },
                piece: 'pawn',
                capture: null,
                captureCoord: null,
                promotion: null,
                castle: null,
                enPassant: false,
              })
            }
          }
        }

        // Captures (standard & en passant)
        for (const dc of [-1, 1]) {
          const tc = col + dc
          if (tc < 0 || tc >= BOARD_SIZE) continue
          const targetPiece = board[coordToIndex(oneStepRow, tc)]
          if (targetPiece && targetPiece.color === opponent) {
            if (oneStepRow === promoRow) {
              for (const promo of PROMOTION_PIECES) {
                moves.push({
                  from,
                  to: { row: oneStepRow, col: tc },
                  piece: 'pawn',
                  capture: targetPiece.type,
                  captureCoord: { row: oneStepRow, col: tc },
                  promotion: promo,
                  castle: null,
                  enPassant: false,
                })
              }
            } else {
              moves.push({
                from,
                to: { row: oneStepRow, col: tc },
                piece: 'pawn',
                capture: targetPiece.type,
                captureCoord: { row: oneStepRow, col: tc },
                promotion: null,
                castle: null,
                enPassant: false,
              })
            }
          } else if (
            enPassantTarget &&
            enPassantTarget.row === oneStepRow &&
            enPassantTarget.col === tc
          ) {
            const epPawn = board[coordToIndex(row, tc)]
            if (epPawn && epPawn.color === opponent && epPawn.type === 'pawn') {
              moves.push({
                from,
                to: { row: oneStepRow, col: tc },
                piece: 'pawn',
                capture: 'pawn',
                captureCoord: { row, col: tc },
                promotion: null,
                castle: null,
                enPassant: true,
              })
            }
          }
        }
      }
      continue
    }

    if (piece.type === 'knight') {
      for (const [dr, dc] of KNIGHT_DELTAS) {
        const r = row + dr
        const c = col + dc
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue
        const target = board[coordToIndex(r, c)]
        if (!target || target.color === opponent) {
          moves.push({
            from,
            to: { row: r, col: c },
            piece: 'knight',
            capture: target ? target.type : null,
            captureCoord: target ? { row: r, col: c } : null,
            promotion: null,
            castle: null,
            enPassant: false,
          })
        }
      }
      continue
    }

    if (piece.type === 'bishop' || piece.type === 'rook' || piece.type === 'queen') {
      const dirs =
        piece.type === 'bishop'
          ? BISHOP_DIRS
          : piece.type === 'rook'
            ? ROOK_DIRS
            : QUEEN_DIRS
      for (const [dr, dc] of dirs) {
        let r = row + dr
        let c = col + dc
        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
          const target = board[coordToIndex(r, c)]
          if (!target) {
            moves.push({
              from,
              to: { row: r, col: c },
              piece: piece.type,
              capture: null,
              captureCoord: null,
              promotion: null,
              castle: null,
              enPassant: false,
            })
          } else {
            if (target.color === opponent) {
              moves.push({
                from,
                to: { row: r, col: c },
                piece: piece.type,
                capture: target.type,
                captureCoord: { row: r, col: c },
                promotion: null,
                castle: null,
                enPassant: false,
              })
            }
            break
          }
          r += dr
          c += dc
        }
      }
      continue
    }

    if (piece.type === 'king') {
      for (const [dr, dc] of KING_DELTAS) {
        const r = row + dr
        const c = col + dc
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue
        const target = board[coordToIndex(r, c)]
        if (!target || target.color === opponent) {
          moves.push({
            from,
            to: { row: r, col: c },
            piece: 'king',
            capture: target ? target.type : null,
            captureCoord: target ? { row: r, col: c } : null,
            promotion: null,
            castle: null,
            enPassant: false,
          })
        }
      }

      // Castling
      const homeRow = color === 'white' ? 7 : 0
      if (row === homeRow && col === 4 && !isSquareAttacked(board, from, opponent)) {
        const canKS = color === 'white' ? castlingRights.whiteKingSide : castlingRights.blackKingSide
        if (canKS) {
          const rook = board[coordToIndex(homeRow, 7)]
          if (
            rook &&
            rook.color === color &&
            rook.type === 'rook' &&
            !board[coordToIndex(homeRow, 5)] &&
            !board[coordToIndex(homeRow, 6)] &&
            !isSquareAttacked(board, { row: homeRow, col: 5 }, opponent) &&
            !isSquareAttacked(board, { row: homeRow, col: 6 }, opponent)
          ) {
            moves.push({
              from,
              to: { row: homeRow, col: 6 },
              piece: 'king',
              capture: null,
              captureCoord: null,
              promotion: null,
              castle: 'kingside',
              enPassant: false,
            })
          }
        }

        const canQS = color === 'white' ? castlingRights.whiteQueenSide : castlingRights.blackQueenSide
        if (canQS) {
          const rook = board[coordToIndex(homeRow, 0)]
          if (
            rook &&
            rook.color === color &&
            rook.type === 'rook' &&
            !board[coordToIndex(homeRow, 1)] &&
            !board[coordToIndex(homeRow, 2)] &&
            !board[coordToIndex(homeRow, 3)] &&
            !isSquareAttacked(board, { row: homeRow, col: 3 }, opponent) &&
            !isSquareAttacked(board, { row: homeRow, col: 2 }, opponent)
          ) {
            moves.push({
              from,
              to: { row: homeRow, col: 2 },
              piece: 'king',
              capture: null,
              captureCoord: null,
              promotion: null,
              castle: 'queenside',
              enPassant: false,
            })
          }
        }
      }
    }
  }

  return moves
}

function getLegalMovesInternal(
  board: Board,
  color: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
  onlyFrom?: Coord,
): LegalMove[] {
  const pseudo = generatePseudoLegalMoves(board, color, castlingRights, enPassantTarget, onlyFrom)
  return pseudo.filter((move) => {
    const nextBoard = applyMoveToBoard(board, move)
    return !isKingInCheck(nextBoard, color)
  })
}

export function getLegalMoves(state: GameState): LegalMove[] {
  if (!isValidState(state) || state.status !== 'playing') return []
  return getLegalMovesInternal(
    state.board,
    state.currentPlayer,
    state.castlingRights,
    state.enPassantTarget,
  )
}

export function getLegalMovesFrom(state: GameState, from: Coord): LegalMove[] {
  if (!isValidState(state) || state.status !== 'playing' || !isValidCoord(from)) return []
  const piece = state.board[coordToIndex(from.row, from.col)]
  if (!piece || piece.color !== state.currentPlayer) return []
  return getLegalMovesInternal(
    state.board,
    state.currentPlayer,
    state.castlingRights,
    state.enPassantTarget,
    from,
  )
}

export function isInsufficientMaterial(board: Board): boolean {
  const nonKing: { color: Color; type: PieceType; light: boolean }[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    const p = board[i]
    if (!p || p.type === 'king') continue
    if (p.type === 'pawn' || p.type === 'rook' || p.type === 'queen') return false
    const coord = indexToCoord(i)
    nonKing.push({ color: p.color, type: p.type, light: isLightSquare(coord.row, coord.col) })
  }
  if (nonKing.length === 0) return true // K vs K
  if (nonKing.length === 1) return true // K+B vs K or K+N vs K
  if (
    nonKing.length === 2 &&
    nonKing[0].type === 'bishop' &&
    nonKing[1].type === 'bishop' &&
    nonKing[0].color !== nonKing[1].color &&
    nonKing[0].light === nonKing[1].light
  ) {
    return true // K+B vs K+B same color bishops
  }
  return false
}

function boardToFenPlacement(board: Board): string {
  const rows: string[] = []
  for (let r = 0; r < BOARD_SIZE; r++) {
    let empty = 0
    let line = ''
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[coordToIndex(r, c)]
      if (!p) {
        empty++
      } else {
        if (empty > 0) {
          line += String(empty)
          empty = 0
        }
        const ch = PIECE_FEN_LOWER[p.type]
        line += p.color === 'white' ? ch.toUpperCase() : ch
      }
    }
    if (empty > 0) line += String(empty)
    rows.push(line)
  }
  return rows.join('/')
}

function castlingRightsToString(rights: CastlingRights): string {
  let s = ''
  if (rights.whiteKingSide) s += 'K'
  if (rights.whiteQueenSide) s += 'Q'
  if (rights.blackKingSide) s += 'k'
  if (rights.blackQueenSide) s += 'q'
  return s || '-'
}

function hasLegalEnPassantCapture(
  board: Board,
  color: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
): boolean {
  if (!enPassantTarget) return false
  const pawnRow = color === 'white' ? enPassantTarget.row + 1 : enPassantTarget.row - 1
  if (pawnRow < 0 || pawnRow >= BOARD_SIZE) return false
  for (const dc of [-1, 1]) {
    const c = enPassantTarget.col + dc
    if (c < 0 || c >= BOARD_SIZE) continue
    const p = board[coordToIndex(pawnRow, c)]
    if (p && p.color === color && p.type === 'pawn') {
      const legal = getLegalMovesInternal(board, color, castlingRights, enPassantTarget, {
        row: pawnRow,
        col: c,
      })
      if (legal.some((m) => m.enPassant)) return true
    }
  }
  return false
}

export function getPositionKey(
  board: Board,
  currentPlayer: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
): string {
  const ep = hasLegalEnPassantCapture(board, currentPlayer, castlingRights, enPassantTarget)
    ? formatCoord(enPassantTarget!)
    : '-'
  return `${boardToFenPlacement(board)} ${currentPlayer === 'white' ? 'w' : 'b'} ${castlingRightsToString(castlingRights)} ${ep}`
}

export function toFen(state: GameState): string {
  const ep = state.enPassantTarget ? formatCoord(state.enPassantTarget) : '-'
  return `${boardToFenPlacement(state.board)} ${state.currentPlayer === 'white' ? 'w' : 'b'} ${castlingRightsToString(state.castlingRights)} ${ep} ${state.halfMoveClock} ${state.fullMoveNumber}`
}

function updateCastlingRights(rights: CastlingRights, move: LegalMove, movingColor: Color): CastlingRights {
  const next = cloneCastlingRights(rights)
  if (move.piece === 'king') {
    if (movingColor === 'white') {
      next.whiteKingSide = false
      next.whiteQueenSide = false
    } else {
      next.blackKingSide = false
      next.blackQueenSide = false
    }
  }
  // Moving rook off its home square
  if (move.from.row === 7 && move.from.col === 0) next.whiteQueenSide = false
  if (move.from.row === 7 && move.from.col === 7) next.whiteKingSide = false
  if (move.from.row === 0 && move.from.col === 0) next.blackQueenSide = false
  if (move.from.row === 0 && move.from.col === 7) next.blackKingSide = false
  // Capturing rook on its home square
  if (move.to.row === 7 && move.to.col === 0) next.whiteQueenSide = false
  if (move.to.row === 7 && move.to.col === 7) next.whiteKingSide = false
  if (move.to.row === 0 && move.to.col === 0) next.blackQueenSide = false
  if (move.to.row === 0 && move.to.col === 7) next.blackKingSide = false
  return next
}

function buildSanNotation(
  allLegalMoves: LegalMove[],
  move: LegalMove,
  givesCheck: boolean,
  givesCheckmate: boolean,
): string {
  const suffix = givesCheckmate ? '#' : givesCheck ? '+' : ''
  if (move.castle === 'kingside') return `O-O${suffix}`
  if (move.castle === 'queenside') return `O-O-O${suffix}`

  const fromStr = formatCoord(move.from)
  const toStr = formatCoord(move.to)

  if (move.piece === 'pawn') {
    const capturePrefix = move.capture ? `${fromStr[0]}x` : ''
    const promoSuffix = move.promotion ? `=${PIECE_SAN[move.promotion]}` : ''
    return `${capturePrefix}${toStr}${promoSuffix}${suffix}`
  }

  let disambig = ''
  const ambiguous = allLegalMoves.filter(
    (m) =>
      m.piece === move.piece &&
      coordsEqual(m.to, move.to) &&
      !coordsEqual(m.from, move.from),
  )
  if (ambiguous.length > 0) {
    const sameFile = ambiguous.some((m) => m.from.col === move.from.col)
    const sameRank = ambiguous.some((m) => m.from.row === move.from.row)
    if (!sameFile) {
      disambig = fromStr[0]
    } else if (!sameRank) {
      disambig = fromStr[1]
    } else {
      disambig = fromStr
    }
  }

  const captureMark = move.capture ? 'x' : ''
  return `${PIECE_SAN[move.piece]}${disambig}${captureMark}${toStr}${suffix}`
}

function evaluateTerminalState(
  board: Board,
  nextPlayer: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
  halfMoveClock: number,
  positionCounts: Record<string, number>,
  posKey: string,
): {
  status: GameStatus
  winner: Color | null
  drawReason: DrawReason
  inCheck: boolean
  kingInCheckCoord: Coord | null
} {
  const kingCoord = findKing(board, nextPlayer)
  const inCheck = kingCoord ? isSquareAttacked(board, kingCoord, oppositeColor(nextPlayer)) : false
  const legal = getLegalMovesInternal(board, nextPlayer, castlingRights, enPassantTarget)

  if (legal.length === 0) {
    if (inCheck) {
      return {
        status: 'checkmate',
        winner: oppositeColor(nextPlayer),
        drawReason: null,
        inCheck: true,
        kingInCheckCoord: kingCoord,
      }
    }
    return {
      status: 'stalemate',
      winner: null,
      drawReason: null,
      inCheck: false,
      kingInCheckCoord: null,
    }
  }

  if (halfMoveClock >= FIFTY_MOVE_HALF_LIMIT) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'fifty_move',
      inCheck,
      kingInCheckCoord: inCheck ? kingCoord : null,
    }
  }

  if ((positionCounts[posKey] ?? 0) >= 3) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'threefold_repetition',
      inCheck,
      kingInCheckCoord: inCheck ? kingCoord : null,
    }
  }

  if (isInsufficientMaterial(board)) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'insufficient_material',
      inCheck,
      kingInCheckCoord: inCheck ? kingCoord : null,
    }
  }

  return {
    status: 'playing',
    winner: null,
    drawReason: null,
    inCheck,
    kingInCheckCoord: inCheck ? kingCoord : null,
  }
}

export function createStateFromFen(fen: string, options: InitialStateOptions = {}): GameState {
  const parts = fen.trim().split(/\s+/)
  if (parts.length < 4) {
    throw new Error('Invalid FEN: expected at least 4 space-separated fields')
  }
  const [placement, activeColor, castlingStr, epStr, halfStr, fullStr] = parts
  const board = createEmptyBoard()
  const ranks = placement.split('/')
  if (ranks.length !== BOARD_SIZE) {
    throw new Error('Invalid FEN: expected 8 ranks')
  }
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0
    for (const ch of ranks[r]) {
      if (ch >= '1' && ch <= '8') {
        c += Number(ch)
      } else {
        const lower = ch.toLowerCase()
        const type = FEN_TO_TYPE[lower]
        if (!type || c >= BOARD_SIZE) {
          throw new Error(`Invalid FEN character '${ch}' in rank ${r + 1}`)
        }
        board[coordToIndex(r, c)] = {
          color: ch === lower ? 'black' : 'white',
          type,
        }
        c++
      }
    }
    if (c !== BOARD_SIZE) {
      throw new Error(`Invalid FEN: rank ${r + 1} does not have 8 squares`)
    }
  }

  if (activeColor !== 'w' && activeColor !== 'b') {
    throw new Error('Invalid FEN: active color must be w or b')
  }
  const currentPlayer: Color = activeColor === 'w' ? 'white' : 'black'
  const castlingRights: CastlingRights = {
    whiteKingSide: castlingStr.includes('K'),
    whiteQueenSide: castlingStr.includes('Q'),
    blackKingSide: castlingStr.includes('k'),
    blackQueenSide: castlingStr.includes('q'),
  }
  const enPassantTarget = epStr === '-' ? null : parseCoord(epStr)
  if (epStr !== '-' && !enPassantTarget) {
    throw new Error(`Invalid FEN en passant square: ${epStr}`)
  }
  const halfMoveClock = halfStr ? Math.max(0, Number.parseInt(halfStr, 10) || 0) : 0
  const fullMoveNumber = fullStr ? Math.max(1, Number.parseInt(fullStr, 10) || 1) : 1

  const posKey = getPositionKey(board, currentPlayer, castlingRights, enPassantTarget)
  const positionCounts: Record<string, number> = { [posKey]: 1 }
  const terminal = evaluateTerminalState(
    board,
    currentPlayer,
    castlingRights,
    enPassantTarget,
    halfMoveClock,
    positionCounts,
    posKey,
  )

  return {
    board,
    mode: options.mode ?? 'ai',
    humanColor: options.humanColor ?? 'white',
    aiDifficulty: options.aiDifficulty ?? 'normal',
    currentPlayer,
    castlingRights,
    enPassantTarget,
    halfMoveClock,
    fullMoveNumber,
    status: terminal.status,
    winner: terminal.winner,
    drawReason: terminal.drawReason,
    inCheck: terminal.inCheck,
    kingInCheckCoord: terminal.kingInCheckCoord,
    lastMove: null,
    capturedByWhite: [],
    capturedByBlack: [],
    positionCounts,
    history: [],
  }
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  return createStateFromFen(STARTING_FEN, options)
}

export function applyMove(
  state: GameState,
  from: Coord,
  to: Coord,
  promotion?: PromotionPiece,
): MoveResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  if (!isValidCoord(from) || !isValidCoord(to)) {
    return { valid: false, errorCode: 'INVALID_COORD', state }
  }
  if (promotion !== undefined && !isPromotionPiece(promotion)) {
    return { valid: false, errorCode: 'INVALID_PROMOTION', state }
  }

  const piece = state.board[coordToIndex(from.row, from.col)]
  if (!piece) {
    return { valid: false, errorCode: 'NO_PIECE', state }
  }
  if (piece.color !== state.currentPlayer) {
    return { valid: false, errorCode: 'WRONG_PLAYER', state }
  }

  const allLegalMoves = getLegalMovesInternal(
    state.board,
    state.currentPlayer,
    state.castlingRights,
    state.enPassantTarget,
  )
  const candidates = allLegalMoves.filter(
    (m) => coordsEqual(m.from, from) && coordsEqual(m.to, to),
  )
  if (candidates.length === 0) {
    return { valid: false, errorCode: 'ILLEGAL_MOVE', state }
  }

  const matched =
    candidates[0].promotion !== null
      ? candidates.find((m) => m.promotion === (promotion ?? 'queen'))
      : candidates[0]

  if (!matched) {
    return { valid: false, errorCode: 'INVALID_PROMOTION', state }
  }

  const nextBoard = applyMoveToBoard(state.board, matched)
  const nextPlayer = oppositeColor(state.currentPlayer)
  const nextCastling = updateCastlingRights(state.castlingRights, matched, state.currentPlayer)
  const nextEnPassant: Coord | null =
    matched.piece === 'pawn' && Math.abs(matched.to.row - matched.from.row) === 2
      ? { row: (matched.from.row + matched.to.row) / 2, col: matched.from.col }
      : null

  const nextHalfMoveClock = matched.piece === 'pawn' || matched.capture ? 0 : state.halfMoveClock + 1
  const nextFullMoveNumber =
    state.currentPlayer === 'black' ? state.fullMoveNumber + 1 : state.fullMoveNumber

  const nextCapturedByWhite = [...state.capturedByWhite]
  const nextCapturedByBlack = [...state.capturedByBlack]
  if (matched.capture) {
    if (state.currentPlayer === 'white') {
      nextCapturedByWhite.push(matched.capture)
    } else {
      nextCapturedByBlack.push(matched.capture)
    }
  }

  const posKey = getPositionKey(nextBoard, nextPlayer, nextCastling, nextEnPassant)
  const nextPositionCounts: Record<string, number> = {
    ...state.positionCounts,
    [posKey]: (state.positionCounts[posKey] ?? 0) + 1,
  }

  const terminal = evaluateTerminalState(
    nextBoard,
    nextPlayer,
    nextCastling,
    nextEnPassant,
    nextHalfMoveClock,
    nextPositionCounts,
    posKey,
  )

  const record: MoveRecord = {
    moveNumber: state.fullMoveNumber,
    color: state.currentPlayer,
    piece: matched.piece,
    from: { row: matched.from.row, col: matched.from.col },
    to: { row: matched.to.row, col: matched.to.col },
    capture: matched.capture,
    promotion: matched.promotion,
    castle: matched.castle,
    enPassant: matched.enPassant,
    givesCheck: terminal.inCheck,
    givesCheckmate: terminal.status === 'checkmate',
    notation: buildSanNotation(
      allLegalMoves,
      matched,
      terminal.inCheck,
      terminal.status === 'checkmate',
    ),
  }

  const snapshot: HistorySnapshot = {
    board: cloneBoard(state.board),
    currentPlayer: state.currentPlayer,
    castlingRights: cloneCastlingRights(state.castlingRights),
    enPassantTarget: cloneCoord(state.enPassantTarget),
    halfMoveClock: state.halfMoveClock,
    fullMoveNumber: state.fullMoveNumber,
    status: state.status,
    winner: state.winner,
    drawReason: state.drawReason,
    inCheck: state.inCheck,
    kingInCheckCoord: cloneCoord(state.kingInCheckCoord),
    lastMove: state.lastMove
      ? { from: { ...state.lastMove.from }, to: { ...state.lastMove.to } }
      : null,
    capturedByWhite: [...state.capturedByWhite],
    capturedByBlack: [...state.capturedByBlack],
    positionCounts: { ...state.positionCounts },
    record,
  }

  const nextState: GameState = {
    board: nextBoard,
    mode: state.mode,
    humanColor: state.humanColor,
    aiDifficulty: state.aiDifficulty,
    currentPlayer: nextPlayer,
    castlingRights: nextCastling,
    enPassantTarget: nextEnPassant,
    halfMoveClock: nextHalfMoveClock,
    fullMoveNumber: nextFullMoveNumber,
    status: terminal.status,
    winner: terminal.winner,
    drawReason: terminal.drawReason,
    inCheck: terminal.inCheck,
    kingInCheckCoord: terminal.kingInCheckCoord,
    lastMove: {
      from: { row: matched.from.row, col: matched.from.col },
      to: { row: matched.to.row, col: matched.to.col },
    },
    capturedByWhite: nextCapturedByWhite,
    capturedByBlack: nextCapturedByBlack,
    positionCounts: nextPositionCounts,
    history: [...state.history, snapshot],
  }

  return { valid: true, state: nextState }
}

export function canUndo(state: GameState): boolean {
  if (!isValidState(state)) return false
  if (state.history.length === 0) return false
  if (state.mode === 'ai') {
    return state.history.some((snap) => snap.currentPlayer === state.humanColor)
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
    while (targetIndex > 0 && state.history[targetIndex].currentPlayer !== state.humanColor) {
      targetIndex--
    }
    if (state.history[targetIndex].currentPlayer !== state.humanColor) {
      return { valid: false, errorCode: 'NOTHING_TO_UNDO', state }
    }
  }

  const snap = state.history[targetIndex]
  const nextState: GameState = {
    board: cloneBoard(snap.board),
    mode: state.mode,
    humanColor: state.humanColor,
    aiDifficulty: state.aiDifficulty,
    currentPlayer: snap.currentPlayer,
    castlingRights: cloneCastlingRights(snap.castlingRights),
    enPassantTarget: cloneCoord(snap.enPassantTarget),
    halfMoveClock: snap.halfMoveClock,
    fullMoveNumber: snap.fullMoveNumber,
    status: snap.status,
    winner: snap.winner,
    drawReason: snap.drawReason,
    inCheck: snap.inCheck,
    kingInCheckCoord: cloneCoord(snap.kingInCheckCoord),
    lastMove: snap.lastMove
      ? { from: { ...snap.lastMove.from }, to: { ...snap.lastMove.to } }
      : null,
    capturedByWhite: [...snap.capturedByWhite],
    capturedByBlack: [...snap.capturedByBlack],
    positionCounts: { ...snap.positionCounts },
    history: state.history.slice(0, targetIndex),
  }

  return { valid: true, state: nextState }
}

export function getMoveHistoryRecords(state: GameState): MoveRecord[] {
  if (!isValidState(state)) return []
  return state.history.map((snap) => snap.record)
}

export function isAiTurn(state: GameState): boolean {
  return (
    isValidState(state) &&
    state.status === 'playing' &&
    state.mode === 'ai' &&
    state.currentPlayer !== state.humanColor
  )
}

export function createEmptyScores(): ScoreBoard {
  return { white: 0, black: 0, draws: 0 }
}

export function applyScore(scores: ScoreBoard, state: GameState): ScoreBoard {
  if (!isValidState(state)) return scores
  if (state.status === 'checkmate') {
    if (state.winner === 'white') return { ...scores, white: scores.white + 1 }
    if (state.winner === 'black') return { ...scores, black: scores.black + 1 }
  }
  if (state.status === 'stalemate' || state.status === 'draw') {
    return { ...scores, draws: scores.draws + 1 }
  }
  return scores
}

export function getMaterialAdvantage(board: Board): {
  whiteMaterial: number
  blackMaterial: number
  diff: number
} {
  let whiteMaterial = 0
  let blackMaterial = 0
  for (let i = 0; i < CELL_COUNT; i++) {
    const p = board[i]
    if (!p || p.type === 'king') continue
    const disp = p.type === 'pawn' ? 1 : p.type === 'queen' ? 9 : p.type === 'rook' ? 5 : 3
    if (p.color === 'white') whiteMaterial += disp
    else blackMaterial += disp
  }
  return { whiteMaterial, blackMaterial, diff: whiteMaterial - blackMaterial }
}

export function sortCapturedPieces(pieces: readonly PieceType[]): PieceType[] {
  return [...pieces].sort((a, b) => PIECE_ORDER.indexOf(a) - PIECE_ORDER.indexOf(b))
}

function getPstValue(type: PieceType, color: Color, index: number, isEndgame: boolean): number {
  const tableIdx = color === 'white' ? index : 63 - index
  switch (type) {
    case 'pawn':
      return PST_PAWN[tableIdx]
    case 'knight':
      return PST_KNIGHT[tableIdx]
    case 'bishop':
      return PST_BISHOP[tableIdx]
    case 'rook':
      return PST_ROOK[tableIdx]
    case 'queen':
      return PST_QUEEN[tableIdx]
    case 'king':
      return isEndgame ? PST_KING_END[tableIdx] : PST_KING_MID[tableIdx]
  }
}

/**
 * Static board evaluation from White's perspective (positive = White advantage).
 */
export function evaluateBoard(board: Board): number {
  let nonPawnMaterial = 0
  for (let i = 0; i < CELL_COUNT; i++) {
    const p = board[i]
    if (p && p.type !== 'pawn' && p.type !== 'king') {
      nonPawnMaterial += PIECE_VALUES[p.type]
    }
  }
  const isEndgame = nonPawnMaterial <= 2600

  let score = 0
  for (let i = 0; i < CELL_COUNT; i++) {
    const p = board[i]
    if (!p) continue
    const val = PIECE_VALUES[p.type] + getPstValue(p.type, p.color, i, isEndgame)
    score += p.color === 'white' ? val : -val
  }
  return score
}

function orderMoves(moves: LegalMove[]): LegalMove[] {
  return [...moves].sort((a, b) => {
    const scoreA =
      (a.capture ? 10 * PIECE_VALUES[a.capture] - PIECE_VALUES[a.piece] : 0) +
      (a.promotion ? PIECE_VALUES[a.promotion] : 0) +
      (a.castle ? 60 : 0)
    const scoreB =
      (b.capture ? 10 * PIECE_VALUES[b.capture] - PIECE_VALUES[b.piece] : 0) +
      (b.promotion ? PIECE_VALUES[b.promotion] : 0) +
      (b.castle ? 60 : 0)
    return scoreB - scoreA
  })
}

const MATE_SCORE = 100000

function minimax(
  board: Board,
  turn: Color,
  castlingRights: CastlingRights,
  enPassantTarget: Coord | null,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
): number {
  const legal = getLegalMovesInternal(board, turn, castlingRights, enPassantTarget)
  if (legal.length === 0) {
    if (isKingInCheck(board, turn)) {
      return turn === 'white' ? -MATE_SCORE + ply : MATE_SCORE - ply
    }
    return 0
  }
  if (depth <= 0) {
    return evaluateBoard(board)
  }

  const ordered = orderMoves(legal)
  const nextTurn = oppositeColor(turn)

  if (turn === 'white') {
    let best = -Infinity
    for (const move of ordered) {
      const nextBoard = applyMoveToBoard(board, move)
      const nextCastling = updateCastlingRights(castlingRights, move, turn)
      const nextEp =
        move.piece === 'pawn' && Math.abs(move.to.row - move.from.row) === 2
          ? { row: (move.from.row + move.to.row) / 2, col: move.from.col }
          : null
      const score = minimax(nextBoard, nextTurn, nextCastling, nextEp, depth - 1, alpha, beta, ply + 1)
      if (score > best) best = score
      if (score > alpha) alpha = score
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const move of ordered) {
      const nextBoard = applyMoveToBoard(board, move)
      const nextCastling = updateCastlingRights(castlingRights, move, turn)
      const nextEp =
        move.piece === 'pawn' && Math.abs(move.to.row - move.from.row) === 2
          ? { row: (move.from.row + move.to.row) / 2, col: move.from.col }
          : null
      const score = minimax(nextBoard, nextTurn, nextCastling, nextEp, depth - 1, alpha, beta, ply + 1)
      if (score < best) best = score
      if (score < beta) beta = score
      if (beta <= alpha) break
    }
    return best
  }
}

/**
 * Selects a legal move for the current side using material + piece-square tables.
 * - 'easy': 1-ply evaluation with deterministic/injectable RNG tie-breaking.
 * - 'normal': 2-ply Alpha-Beta minimax search with capture/promotion move ordering.
 */
export function chooseAiMove(
  state: GameState,
  rng: () => number = Math.random,
): LegalMove | null {
  if (!isValidState(state) || state.status !== 'playing') return null
  const legal = getLegalMoves(state)
  if (legal.length === 0) return null
  if (legal.length === 1) return legal[0]

  const isWhite = state.currentPlayer === 'white'
  const depth = state.aiDifficulty === 'easy' ? 0 : 1 // +1 ply at root => 1-ply easy, 2-ply normal
  const ordered = orderMoves(legal)
  const nextTurn = oppositeColor(state.currentPlayer)

  let bestScore = isWhite ? -Infinity : Infinity
  let bestMoves: LegalMove[] = []

  for (const move of ordered) {
    const nextBoard = applyMoveToBoard(state.board, move)
    const nextCastling = updateCastlingRights(state.castlingRights, move, state.currentPlayer)
    const nextEp =
      move.piece === 'pawn' && Math.abs(move.to.row - move.from.row) === 2
        ? { row: (move.from.row + move.to.row) / 2, col: move.from.col }
        : null
    const score = minimax(nextBoard, nextTurn, nextCastling, nextEp, depth, -Infinity, Infinity, 1)

    if (isWhite) {
      if (score > bestScore) {
        bestScore = score
        bestMoves = [move]
      } else if (score === bestScore) {
        bestMoves.push(move)
      }
    } else {
      if (score < bestScore) {
        bestScore = score
        bestMoves = [move]
      } else if (score === bestScore) {
        bestMoves.push(move)
      }
    }
  }

  const pickIndex = Math.min(
    bestMoves.length - 1,
    Math.max(0, Math.floor(rng() * bestMoves.length)),
  )
  return bestMoves[pickIndex]
}
