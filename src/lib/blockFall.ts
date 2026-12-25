export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export const BOARD_COLS = 10
export const BOARD_ROWS = 20
export const MIN_BOARD_COLS = 6
export const MAX_BOARD_COLS = 20
export const MIN_BOARD_ROWS = 10
export const MAX_BOARD_ROWS = 30
export const MIN_LEVEL = 1
export const MAX_LEVEL = 15
export const LINES_PER_LEVEL = 10
export const NEXT_QUEUE_SIZE = 3

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const
export type PieceType = (typeof PIECE_TYPES)[number]
export type RotationIndex = 0 | 1 | 2 | 3
export type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover'

export type CellValue = PieceType | null
export type Board = CellValue[][]

export interface CellCoord {
  row: number
  col: number
}

export interface ActivePiece {
  type: PieceType
  rotation: RotationIndex
  row: number
  col: number
}

export interface BlockFallState {
  rows: number
  cols: number
  board: Board
  active: ActivePiece | null
  nextQueue: PieceType[]
  bag: PieceType[]
  hold: PieceType | null
  canHold: boolean
  score: number
  bestScore: number
  lines: number
  level: number
  startLevel: number
  combo: number
  piecesLocked: number
  lastClearCount: number
  lastClearedRows: number[]
  phase: GamePhase
}

export interface CreateGameOptions {
  rows?: number
  cols?: number
  startLevel?: number
  bestScore?: number
  rng?: () => number
}

export interface ClearLinesResult {
  board: Board
  clearedRows: number[]
  clearedCount: number
}

export const PIECE_COLORS: Record<PieceType, { fill: string; highlight: string; shadow: string }> = {
  I: { fill: '#06b6d4', highlight: '#67e8f9', shadow: '#0e7490' },
  O: { fill: '#eab308', highlight: '#fde047', shadow: '#a16207' },
  T: { fill: '#a855f7', highlight: '#d8b4fe', shadow: '#7e22ce' },
  S: { fill: '#22c55e', highlight: '#86efac', shadow: '#15803d' },
  Z: { fill: '#ef4444', highlight: '#fca5a5', shadow: '#b91c1c' },
  J: { fill: '#3b82f6', highlight: '#93c5fd', shadow: '#1d4ed8' },
  L: { fill: '#f97316', highlight: '#fdba74', shadow: '#c2410c' },
}

/**
 * 7 种基础方块的 4 个旋转态相对坐标 [row, col]。
 */
export const PIECE_SHAPES: Record<PieceType, Record<RotationIndex, readonly (readonly [number, number])[]>> = {
  I: {
    0: [
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    1: [
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
    ],
    2: [
      [2, 0],
      [2, 1],
      [2, 2],
      [2, 3],
    ],
    3: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
  O: {
    0: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    1: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    2: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    3: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  T: {
    0: [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    3: [
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  S: {
    0: [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
    ],
    1: [
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 2],
    ],
    2: [
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
    ],
    3: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  Z: {
    0: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
    3: [
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 0],
    ],
  },
  J: {
    0: [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [0, 2],
      [1, 1],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 2],
    ],
    3: [
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
    ],
  },
  L: {
    0: [
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
    ],
    3: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
}

const STANDARD_WALL_KICKS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -2],
  [0, 2],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

const LINE_BASE_SCORES: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
}

export function isValidPieceType(value: unknown): value is PieceType {
  return typeof value === 'string' && (PIECE_TYPES as readonly string[]).includes(value)
}

export function isValidRotation(value: unknown): value is RotationIndex {
  return value === 0 || value === 1 || value === 2 || value === 3
}

function isStrictInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function sanitizeLevel(value: unknown, fallback = MIN_LEVEL): number {
  if (!isStrictInt(value)) return fallback
  if (value < MIN_LEVEL) return MIN_LEVEL
  if (value > MAX_LEVEL) return MAX_LEVEL
  return value
}

function sanitizeDimension(value: unknown, min: number, max: number, fallback: number): number {
  if (!isStrictInt(value)) return fallback
  if (value < min || value > max) return fallback
  return value
}

function safeRandomUnit(rng: () => number): number {
  try {
    const value = rng()
    if (typeof value !== 'number' || !Number.isFinite(value)) return 0
    if (value <= 0) return 0
    if (value >= 1) return 1 - Number.EPSILON
    return value
  } catch {
    return 0
  }
}

export function createEmptyBoard(rows = BOARD_ROWS, cols = BOARD_COLS): Board {
  const safeRows = sanitizeDimension(rows, MIN_BOARD_ROWS, MAX_BOARD_ROWS, BOARD_ROWS)
  const safeCols = sanitizeDimension(cols, MIN_BOARD_COLS, MAX_BOARD_COLS, BOARD_COLS)
  return Array.from({ length: safeRows }, () => Array<CellValue>(safeCols).fill(null))
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.slice())
}

export function createBag(rng: () => number = Math.random): PieceType[] {
  const bag: PieceType[] = [...PIECE_TYPES]
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(safeRandomUnit(rng) * (i + 1))
    const tmp = bag[i]
    bag[i] = bag[j]
    bag[j] = tmp
  }
  return bag
}

function drawFromBag(
  queue: readonly PieceType[],
  bag: readonly PieceType[],
  rng: () => number,
): { piece: PieceType; nextQueue: PieceType[]; bag: PieceType[] } {
  const q = queue.slice()
  let currentBag = bag.slice()

  while (q.length < NEXT_QUEUE_SIZE + 1) {
    if (currentBag.length === 0) {
      currentBag = createBag(rng)
    }
    const drawn = currentBag.shift()!
    q.push(drawn)
  }

  const piece = q.shift()!
  while (q.length < NEXT_QUEUE_SIZE) {
    if (currentBag.length === 0) {
      currentBag = createBag(rng)
    }
    q.push(currentBag.shift()!)
  }

  return { piece, nextQueue: q, bag: currentBag }
}

export function getPieceCells(piece: ActivePiece | null | undefined): CellCoord[] {
  if (!piece || !isValidPieceType(piece.type) || !isValidRotation(piece.rotation)) {
    return []
  }
  if (!isStrictInt(piece.row) || !isStrictInt(piece.col)) {
    return []
  }
  return PIECE_SHAPES[piece.type][piece.rotation].map(([dr, dc]) => ({
    row: piece.row + dr,
    col: piece.col + dc,
  }))
}

export function getPreviewBounds(type: PieceType, rotation: RotationIndex = 0): {
  cells: CellCoord[]
  width: number
  height: number
} {
  if (!isValidPieceType(type) || !isValidRotation(rotation)) {
    return { cells: [], width: 0, height: 0 }
  }
  const raw = PIECE_SHAPES[type][rotation]
  let minR = Infinity
  let maxR = -Infinity
  let minC = Infinity
  let maxC = -Infinity
  for (const [r, c] of raw) {
    if (r < minR) minR = r
    if (r > maxR) maxR = r
    if (c < minC) minC = c
    if (c > maxC) maxC = c
  }
  return {
    cells: raw.map(([r, c]) => ({ row: r - minR, col: c - minC })),
    width: maxC - minC + 1,
    height: maxR - minR + 1,
  }
}

export function createSpawnPiece(type: PieceType, cols = BOARD_COLS): ActivePiece {
  const safeCols = sanitizeDimension(cols, MIN_BOARD_COLS, MAX_BOARD_COLS, BOARD_COLS)
  if (type === 'I') {
    return {
      type,
      rotation: 0,
      row: -1,
      col: Math.floor((safeCols - 4) / 2),
    }
  }
  if (type === 'O') {
    return {
      type,
      rotation: 0,
      row: 0,
      col: Math.floor((safeCols - 2) / 2),
    }
  }
  return {
    type,
    rotation: 0,
    row: 0,
    col: Math.floor((safeCols - 3) / 2),
  }
}

export function checkCollision(board: Board, piece: ActivePiece | null | undefined): boolean {
  if (!Array.isArray(board) || board.length === 0) return true
  const cols = Array.isArray(board[0]) ? board[0].length : 0
  if (cols === 0) return true

  const cells = getPieceCells(piece)
  if (cells.length === 0) return true

  for (const { row, col } of cells) {
    if (!isStrictInt(row) || !isStrictInt(col)) return true
    if (row < 0 || row >= board.length || col < 0 || col >= cols) return true
    const boardRow = board[row]
    if (!Array.isArray(boardRow) || boardRow[col] !== null) return true
  }
  return false
}

export function computeGhostRow(board: Board, piece: ActivePiece | null | undefined): number {
  if (!piece || !isStrictInt(piece.row) || !isStrictInt(piece.col)) {
    return 0
  }
  if (checkCollision(board, piece)) {
    return piece.row
  }
  let candidateRow = piece.row
  while (!checkCollision(board, { ...piece, row: candidateRow + 1 })) {
    candidateRow += 1
  }
  return candidateRow
}

export function getGhostPiece(state: BlockFallState): ActivePiece | null {
  if (!state || !state.active) return null
  const ghostRow = computeGhostRow(state.board, state.active)
  return {
    ...state.active,
    row: ghostRow,
  }
}

export function clearFullLines(board: Board): ClearLinesResult {
  if (!Array.isArray(board) || board.length === 0) {
    return { board: [], clearedRows: [], clearedCount: 0 }
  }
  const cols = Array.isArray(board[0]) ? board[0].length : 0
  const clearedRows: number[] = []
  const remaining: Board = []

  for (let r = 0; r < board.length; r += 1) {
    const row = board[r]
    const isFull = Array.isArray(row) && row.length === cols && cols > 0 && row.every(cell => cell !== null)
    if (isFull) {
      clearedRows.push(r)
    } else {
      remaining.push(Array.isArray(row) ? row.slice() : Array<CellValue>(cols).fill(null))
    }
  }

  if (clearedRows.length === 0) {
    return {
      board: cloneBoard(board),
      clearedRows: [],
      clearedCount: 0,
    }
  }

  const emptyRows: Board = Array.from({ length: clearedRows.length }, () =>
    Array<CellValue>(cols).fill(null),
  )

  return {
    board: [...emptyRows, ...remaining],
    clearedRows,
    clearedCount: clearedRows.length,
  }
}

export function calculateLineScore(clearedCount: number, level: number, combo = 1): number {
  if (!isStrictInt(clearedCount) || clearedCount <= 0 || clearedCount > 4) return 0
  if (!isStrictInt(level) || level < 1) return 0
  const safeLevel = Math.min(level, MAX_LEVEL)
  const base = LINE_BASE_SCORES[clearedCount] ?? 0
  const safeCombo = isStrictInt(combo) && combo > 1 ? combo : 1
  const comboBonus = safeCombo > 1 ? 50 * (safeCombo - 1) * safeLevel : 0
  return base * safeLevel + comboBonus
}

export function calculateLevel(lines: number, startLevel = MIN_LEVEL): number {
  const safeStart = sanitizeLevel(startLevel, MIN_LEVEL)
  if (!isStrictInt(lines) || lines <= 0) return safeStart
  return Math.min(MAX_LEVEL, safeStart + Math.floor(lines / LINES_PER_LEVEL))
}

export function getDropIntervalMs(level: number): number {
  const safeLevel = sanitizeLevel(level, MIN_LEVEL)
  return Math.max(80, Math.round(1000 * Math.pow(0.82, safeLevel - 1)))
}

export function createGame(options: CreateGameOptions = {}): BlockFallState {
  const rows = sanitizeDimension(options.rows, MIN_BOARD_ROWS, MAX_BOARD_ROWS, BOARD_ROWS)
  const cols = sanitizeDimension(options.cols, MIN_BOARD_COLS, MAX_BOARD_COLS, BOARD_COLS)
  const startLevel = sanitizeLevel(options.startLevel, MIN_LEVEL)
  const bestScore =
    typeof options.bestScore === 'number' && Number.isFinite(options.bestScore) && options.bestScore > 0
      ? Math.floor(options.bestScore)
      : 0
  const rng = typeof options.rng === 'function' ? options.rng : Math.random

  const { piece, nextQueue, bag } = drawFromBag([], [], rng)
  const active = createSpawnPiece(piece, cols)

  return {
    rows,
    cols,
    board: createEmptyBoard(rows, cols),
    active,
    nextQueue,
    bag,
    hold: null,
    canHold: true,
    score: 0,
    bestScore,
    lines: 0,
    level: startLevel,
    startLevel,
    combo: 0,
    piecesLocked: 0,
    lastClearCount: 0,
    lastClearedRows: [],
    phase: 'ready',
  }
}

export function startGame(state: BlockFallState): BlockFallState {
  if (!state || state.phase === 'playing') return state
  if (state.phase === 'paused') {
    return { ...state, phase: 'playing' }
  }
  if (state.phase === 'gameover') {
    return state
  }
  if (state.active && checkCollision(state.board, state.active)) {
    return { ...state, phase: 'gameover' }
  }
  return { ...state, phase: 'playing' }
}

export function pauseGame(state: BlockFallState): BlockFallState {
  if (!state || state.phase !== 'playing') return state
  return { ...state, phase: 'paused' }
}

export function resumeGame(state: BlockFallState): BlockFallState {
  if (!state || state.phase !== 'paused') return state
  return { ...state, phase: 'playing' }
}

export function togglePause(state: BlockFallState): BlockFallState {
  if (!state) return state
  if (state.phase === 'playing') return pauseGame(state)
  if (state.phase === 'paused') return resumeGame(state)
  return state
}

export function setStartLevel(state: BlockFallState, level: number): BlockFallState {
  if (!state || !isStrictInt(level)) return state
  const safeLevel = sanitizeLevel(level, state.startLevel)
  if (safeLevel === state.startLevel && (state.phase !== 'ready' || state.level === safeLevel)) {
    return state
  }
  if (state.phase === 'ready') {
    return {
      ...state,
      startLevel: safeLevel,
      level: safeLevel,
    }
  }
  return {
    ...state,
    startLevel: safeLevel,
    level: Math.max(state.level, safeLevel),
  }
}

export function restartGame(
  state: BlockFallState,
  rng: () => number = Math.random,
  startLevel?: number,
): BlockFallState {
  const bestScore = state ? Math.max(state.bestScore, state.score) : 0
  const nextStart =
    startLevel !== undefined
      ? sanitizeLevel(startLevel, state?.startLevel ?? MIN_LEVEL)
      : state?.startLevel ?? MIN_LEVEL
  const fresh = createGame({
    rows: state?.rows ?? BOARD_ROWS,
    cols: state?.cols ?? BOARD_COLS,
    startLevel: nextStart,
    bestScore,
    rng,
  })
  return {
    ...fresh,
    phase: 'playing',
  }
}

export function movePiece(
  state: BlockFallState,
  dRow: number,
  dCol: number,
  isSoftDrop = false,
): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active) return state
  if (!isStrictInt(dRow) || !isStrictInt(dCol)) return state
  if (dRow === 0 && dCol === 0) return state

  const candidate: ActivePiece = {
    ...state.active,
    row: state.active.row + dRow,
    col: state.active.col + dCol,
  }
  if (checkCollision(state.board, candidate)) {
    return state
  }

  const bonus = isSoftDrop && dRow > 0 ? dRow : 0
  const nextScore = state.score + bonus
  return {
    ...state,
    active: candidate,
    score: nextScore,
    bestScore: Math.max(state.bestScore, nextScore),
  }
}

export function rotatePiece(state: BlockFallState, direction: 1 | -1): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active) return state
  if (direction !== 1 && direction !== -1) return state

  const nextRotation = (((state.active.rotation + direction) % 4) + 4) % 4 as RotationIndex
  if (state.active.type === 'O') {
    return state
  }

  for (const [dRow, dCol] of STANDARD_WALL_KICKS) {
    const candidate: ActivePiece = {
      ...state.active,
      rotation: nextRotation,
      row: state.active.row + dRow,
      col: state.active.col + dCol,
    }
    if (!checkCollision(state.board, candidate)) {
      return {
        ...state,
        active: candidate,
      }
    }
  }

  return state
}

export function lockActivePiece(
  state: BlockFallState,
  rng: () => number = Math.random,
  extraScore = 0,
): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active) return state
  const safeExtra = isStrictInt(extraScore) && extraScore > 0 ? extraScore : 0

  const nextBoard = cloneBoard(state.board)
  const cells = getPieceCells(state.active)
  if (cells.length === 0) return state

  let toppedOut = false
  for (const { row, col } of cells) {
    if (row < 0 || row >= state.rows || col < 0 || col >= state.cols) {
      toppedOut = true
      continue
    }
    nextBoard[row][col] = state.active.type
  }

  if (toppedOut) {
    const nextScore = state.score + safeExtra
    return {
      ...state,
      board: nextBoard,
      active: null,
      score: nextScore,
      bestScore: Math.max(state.bestScore, nextScore),
      lastClearCount: 0,
      lastClearedRows: [],
      phase: 'gameover',
    }
  }

  const { board: clearedBoard, clearedRows, clearedCount } = clearFullLines(nextBoard)
  const nextCombo = clearedCount > 0 ? state.combo + 1 : 0
  const lineScore = calculateLineScore(clearedCount, state.level, nextCombo)
  const nextLines = state.lines + clearedCount
  const nextLevel = calculateLevel(nextLines, state.startLevel)
  const nextScore = state.score + safeExtra + lineScore

  const { piece, nextQueue, bag } = drawFromBag(state.nextQueue, state.bag, rng)
  const spawn = createSpawnPiece(piece, state.cols)
  const gameOver = checkCollision(clearedBoard, spawn)

  return {
    ...state,
    board: clearedBoard,
    active: gameOver ? null : spawn,
    nextQueue,
    bag,
    canHold: true,
    score: nextScore,
    bestScore: Math.max(state.bestScore, nextScore),
    lines: nextLines,
    level: nextLevel,
    combo: nextCombo,
    piecesLocked: state.piecesLocked + 1,
    lastClearCount: clearedCount,
    lastClearedRows: clearedRows,
    phase: gameOver ? 'gameover' : 'playing',
  }
}

export function stepGame(state: BlockFallState, rng: () => number = Math.random): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active) return state
  const moved = movePiece(state, 1, 0, false)
  if (moved !== state) {
    return moved
  }
  return lockActivePiece(state, rng, 0)
}

export function hardDrop(state: BlockFallState, rng: () => number = Math.random): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active) return state
  const ghostRow = computeGhostRow(state.board, state.active)
  const distance = Math.max(0, ghostRow - state.active.row)
  const dropped: BlockFallState = {
    ...state,
    active: {
      ...state.active,
      row: ghostRow,
    },
  }
  return lockActivePiece(dropped, rng, distance * 2)
}

export function holdPiece(state: BlockFallState, rng: () => number = Math.random): BlockFallState {
  if (!state || state.phase !== 'playing' || !state.active || !state.canHold) return state
  const currentType = state.active.type

  if (state.hold === null) {
    const { piece, nextQueue, bag } = drawFromBag(state.nextQueue, state.bag, rng)
    const spawn = createSpawnPiece(piece, state.cols)
    const gameOver = checkCollision(state.board, spawn)
    return {
      ...state,
      hold: currentType,
      canHold: false,
      active: gameOver ? null : spawn,
      nextQueue,
      bag,
      phase: gameOver ? 'gameover' : 'playing',
    }
  }

  const swapSpawn = createSpawnPiece(state.hold, state.cols)
  if (checkCollision(state.board, swapSpawn)) {
    return {
      ...state,
      hold: currentType,
      canHold: false,
      active: null,
      phase: 'gameover',
    }
  }

  return {
    ...state,
    hold: currentType,
    canHold: false,
    active: swapSpawn,
  }
}

export type BlockFallAction =
  | 'left'
  | 'right'
  | 'softDrop'
  | 'hardDrop'
  | 'rotateCW'
  | 'rotateCCW'
  | 'hold'
  | 'pause'
  | 'restart'

export function mapKeyToAction(key: string): BlockFallAction | null {
  switch (key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left'
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right'
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'softDrop'
    case ' ':
      return 'hardDrop'
    case 'ArrowUp':
    case 'w':
    case 'W':
    case 'x':
    case 'X':
      return 'rotateCW'
    case 'z':
    case 'Z':
    case 'q':
    case 'Q':
      return 'rotateCCW'
    case 'c':
    case 'C':
    case 'Shift':
      return 'hold'
    case 'p':
    case 'P':
      return 'pause'
    case 'r':
    case 'R':
      return 'restart'
    default:
      return null
  }
}
