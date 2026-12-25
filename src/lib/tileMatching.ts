export type TileDifficultyId = 'easy' | 'medium' | 'hard' | 'expert'
export type TileThemeId = 'fruits' | 'animals' | 'mahjong' | 'symbols'
export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'ready' | 'playing' | 'won' | 'stuck'

export interface TileDifficultySpec {
  id: TileDifficultyId
  rows: number
  cols: number
  totalTiles: number
  totalPairs: number
  symbolCount: number
}

export interface TileCoord {
  row: number
  col: number
}

export interface TileCell {
  id: number
  kind: number
}

export interface TileVisual {
  glyph: string
  colorClass: string
  badgeClass: string
  label: string
}

export interface HintMove {
  a: TileCoord
  b: TileCoord
  path: TileCoord[]
  turns: number
  length: number
}

export interface TileMatchingGameState {
  difficulty: TileDifficultyId
  theme: TileThemeId
  rows: number
  cols: number
  board: (TileCell | null)[]
  totalPairs: number
  matchedPairs: number
  remainingTiles: number
  moves: number
  score: number
  combo: number
  maxCombo: number
  hintsUsed: number
  shufflesUsed: number
  autoShuffles: number
  selected: TileCoord | null
  lastMatchPath: TileCoord[] | null
  lastMatchPair: [TileCoord, TileCoord] | null
  lastMatchTurns: number | null
  lastMismatchPair: [TileCoord, TileCoord] | null
  hintPair: [TileCoord, TileCoord] | null
  hintPath: TileCoord[] | null
  status: GameStatus
}

export type TileSelectOutcome =
  | 'ignored'
  | 'selected'
  | 'deselected'
  | 'matched'
  | 'matched_shuffled'
  | 'mismatched'
  | 'won'
  | 'stuck'

export interface TileSelectResult {
  state: TileMatchingGameState
  changed: boolean
  outcome: TileSelectOutcome
  path: TileCoord[] | null
  turns: number | null
}

export interface TileHintResult {
  state: TileMatchingGameState
  found: boolean
  hint: HintMove | null
}

export interface TileShuffleResult {
  state: TileMatchingGameState
  shuffled: boolean
  hasMove: boolean
}

export const MATCH_FLASH_MS = 420
export const MISMATCH_FLASH_MS = 380
const MAX_SHUFFLE_ATTEMPTS = 40

export const SUPPORTED_DIFFICULTIES: readonly TileDifficultyId[] = [
  'easy',
  'medium',
  'hard',
  'expert',
]

export const SUPPORTED_THEMES: readonly TileThemeId[] = [
  'fruits',
  'animals',
  'mahjong',
  'symbols',
]

export const DIFFICULTY_SPECS: Record<TileDifficultyId, TileDifficultySpec> = {
  easy: { id: 'easy', rows: 4, cols: 6, totalTiles: 24, totalPairs: 12, symbolCount: 6 },
  medium: { id: 'medium', rows: 6, cols: 8, totalTiles: 48, totalPairs: 24, symbolCount: 12 },
  hard: { id: 'hard', rows: 6, cols: 10, totalTiles: 60, totalPairs: 30, symbolCount: 15 },
  expert: { id: 'expert', rows: 8, cols: 12, totalTiles: 96, totalPairs: 48, symbolCount: 16 },
}

const ACCENT_CLASSES: readonly string[] = [
  'text-rose-600 dark:text-rose-400',
  'text-amber-600 dark:text-amber-400',
  'text-emerald-600 dark:text-emerald-400',
  'text-sky-600 dark:text-sky-400',
  'text-violet-600 dark:text-violet-400',
  'text-pink-600 dark:text-pink-400',
  'text-orange-600 dark:text-orange-400',
  'text-teal-600 dark:text-teal-400',
  'text-indigo-600 dark:text-indigo-400',
  'text-lime-700 dark:text-lime-400',
  'text-cyan-600 dark:text-cyan-400',
  'text-fuchsia-600 dark:text-fuchsia-400',
  'text-red-600 dark:text-red-400',
  'text-blue-600 dark:text-blue-400',
  'text-yellow-700 dark:text-yellow-400',
  'text-purple-600 dark:text-purple-400',
]

const BADGE_BG_CLASSES: readonly string[] = [
  'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60',
  'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60',
  'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60',
  'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900/60',
  'bg-violet-50/70 dark:bg-violet-950/30 border-violet-200 dark:border-violet-900/60',
  'bg-pink-50/70 dark:bg-pink-950/30 border-pink-200 dark:border-pink-900/60',
  'bg-orange-50/70 dark:bg-orange-950/30 border-orange-200 dark:border-orange-900/60',
  'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-900/60',
  'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900/60',
  'bg-lime-50/70 dark:bg-lime-950/30 border-lime-200 dark:border-lime-900/60',
  'bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-900/60',
  'bg-fuchsia-50/70 dark:bg-fuchsia-950/30 border-fuchsia-200 dark:border-fuchsia-900/60',
  'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900/60',
  'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/60',
  'bg-yellow-50/70 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-900/60',
  'bg-purple-50/70 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900/60',
]

export const THEME_GLYPHS: Record<TileThemeId, readonly { glyph: string; label: string }[]> = {
  fruits: [
    { glyph: '🍎', label: 'Apple' },
    { glyph: '🍊', label: 'Orange' },
    { glyph: '🍋', label: 'Lemon' },
    { glyph: '🍇', label: 'Grape' },
    { glyph: '🍓', label: 'Strawberry' },
    { glyph: '🍒', label: 'Cherry' },
    { glyph: '🍑', label: 'Peach' },
    { glyph: '🍍', label: 'Pineapple' },
    { glyph: '🥝', label: 'Kiwi' },
    { glyph: '🍉', label: 'Watermelon' },
    { glyph: '🍌', label: 'Banana' },
    { glyph: '🥑', label: 'Avocado' },
    { glyph: '🍐', label: 'Pear' },
    { glyph: '🥥', label: 'Coconut' },
    { glyph: '🫐', label: 'Blueberry' },
    { glyph: '🍈', label: 'Melon' },
  ],
  animals: [
    { glyph: '🐶', label: 'Dog' },
    { glyph: '🐱', label: 'Cat' },
    { glyph: '🐼', label: 'Panda' },
    { glyph: '🦊', label: 'Fox' },
    { glyph: '🐸', label: 'Frog' },
    { glyph: '🦁', label: 'Lion' },
    { glyph: '🐯', label: 'Tiger' },
    { glyph: '🐰', label: 'Rabbit' },
    { glyph: '🐨', label: 'Koala' },
    { glyph: '🐻', label: 'Bear' },
    { glyph: '🐵', label: 'Monkey' },
    { glyph: '🐷', label: 'Pig' },
    { glyph: '🐧', label: 'Penguin' },
    { glyph: '🦉', label: 'Owl' },
    { glyph: '🐢', label: 'Turtle' },
    { glyph: '🐬', label: 'Dolphin' },
  ],
  mahjong: [
    { glyph: '中', label: '中' },
    { glyph: '發', label: '發' },
    { glyph: '白', label: '白' },
    { glyph: '東', label: '東' },
    { glyph: '南', label: '南' },
    { glyph: '西', label: '西' },
    { glyph: '北', label: '北' },
    { glyph: '萬', label: '萬' },
    { glyph: '筒', label: '筒' },
    { glyph: '條', label: '條' },
    { glyph: '梅', label: '梅' },
    { glyph: '蘭', label: '蘭' },
    { glyph: '竹', label: '竹' },
    { glyph: '菊', label: '菊' },
    { glyph: '春', label: '春' },
    { glyph: '夏', label: '夏' },
  ],
  symbols: [
    { glyph: '★', label: 'Star' },
    { glyph: '♥', label: 'Heart' },
    { glyph: '♠', label: 'Spade' },
    { glyph: '♣', label: 'Club' },
    { glyph: '♦', label: 'Diamond' },
    { glyph: '●', label: 'Circle' },
    { glyph: '▲', label: 'Triangle' },
    { glyph: '◆', label: 'Rhombus' },
    { glyph: '☀', label: 'Sun' },
    { glyph: '☾', label: 'Moon' },
    { glyph: '✿', label: 'Flower' },
    { glyph: '⚡', label: 'Bolt' },
    { glyph: '♫', label: 'Music' },
    { glyph: '❄', label: 'Snow' },
    { glyph: '☂', label: 'Umbrella' },
    { glyph: '♛', label: 'Crown' },
  ],
}

export function getTileVisual(theme: TileThemeId, kind: number): TileVisual {
  const list = THEME_GLYPHS[theme] ?? THEME_GLYPHS.fruits
  const idx = Number.isInteger(kind) && kind >= 0 ? kind % list.length : 0
  const item = list[idx]
  return {
    glyph: item.glyph,
    label: item.label,
    colorClass: ACCENT_CLASSES[idx % ACCENT_CLASSES.length],
    badgeClass: BADGE_BG_CLASSES[idx % BADGE_BG_CLASSES.length],
  }
}

function normalizeRng(rng?: () => number): () => number {
  const fn = typeof rng === 'function' ? rng : Math.random
  return () => {
    const raw = fn()
    if (!Number.isFinite(raw)) return 0
    if (raw < 0) return 0
    if (raw >= 1) return 0.999999999999
    return raw
  }
}

function isValidInt(value: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value)
}

export function isInsideBoard(rows: number, cols: number, row: number, col: number): boolean {
  return (
    isValidInt(rows) &&
    isValidInt(cols) &&
    rows > 0 &&
    cols > 0 &&
    isValidInt(row) &&
    isValidInt(col) &&
    row >= 0 &&
    row < rows &&
    col >= 0 &&
    col < cols
  )
}

export function toIndex(cols: number, row: number, col: number): number {
  return row * cols + col
}

export function coordsEqual(a: TileCoord | null, b: TileCoord | null): boolean {
  if (!a || !b) return false
  return a.row === b.row && a.col === b.col
}

function isEmptyOrBorder(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number,
  row: number,
  col: number
): boolean {
  if (!isValidInt(row) || !isValidInt(col)) return false
  if (row < -1 || row > rows || col < -1 || col > cols) return false
  // Outer 1-cell border corridor is always passable in classic Tile Matching (连连看)
  if (row === -1 || row === rows || col === -1 || col === cols) return true
  return board[toIndex(cols, row, col)] === null
}

function isSegmentClear(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number,
  a: TileCoord,
  b: TileCoord
): boolean {
  if (a.row === b.row) {
    const start = Math.min(a.col, b.col) + 1
    const end = Math.max(a.col, b.col)
    for (let c = start; c < end; c++) {
      if (!isEmptyOrBorder(board, rows, cols, a.row, c)) return false
    }
    return true
  }
  if (a.col === b.col) {
    const start = Math.min(a.row, b.row) + 1
    const end = Math.max(a.row, b.row)
    for (let r = start; r < end; r++) {
      if (!isEmptyOrBorder(board, rows, cols, r, a.col)) return false
    }
    return true
  }
  return false
}

export function getPathLength(path: readonly TileCoord[]): number {
  let total = 0
  for (let i = 1; i < path.length; i++) {
    total += Math.abs(path[i].row - path[i - 1].row) + Math.abs(path[i].col - path[i - 1].col)
  }
  return total
}

export function countPathTurns(path: readonly TileCoord[]): number {
  if (path.length <= 2) return 0
  return path.length - 2
}

/**
 * Pure two-turn path finder for Tile Matching (连连看 / Shisen-Sho).
 * Returns simplified waypoints [{row, col}, ...] with length 2 (0 turns),
 * 3 (1 turn), or 4 (2 turns), allowing routes through the 1-cell outer border
 * (row = -1 | rows, col = -1 | cols). Chooses fewest turns, then shortest length.
 */
export function findConnectionPath(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number,
  a: TileCoord,
  b: TileCoord
): TileCoord[] | null {
  if (!Array.isArray(board) || !isValidInt(rows) || !isValidInt(cols) || rows <= 0 || cols <= 0) {
    return null
  }
  if (board.length !== rows * cols) return null
  if (!a || !b) return null
  if (!isInsideBoard(rows, cols, a.row, a.col) || !isInsideBoard(rows, cols, b.row, b.col)) {
    return null
  }
  if (a.row === b.row && a.col === b.col) return null

  const cellA = board[toIndex(cols, a.row, a.col)]
  const cellB = board[toIndex(cols, b.row, b.col)]
  if (!cellA || !cellB || cellA.kind !== cellB.kind) return null

  const pA: TileCoord = { row: a.row, col: a.col }
  const pB: TileCoord = { row: b.row, col: b.col }

  // 0 turns: direct horizontal or vertical line
  if ((pA.row === pB.row || pA.col === pB.col) && isSegmentClear(board, rows, cols, pA, pB)) {
    return [pA, pB]
  }

  // 1 turn: L-shape through either corner
  let bestPath: TileCoord[] | null = null
  let bestLen = Infinity

  const tryCandidate = (path: TileCoord[]) => {
    const len = getPathLength(path)
    if (len < bestLen) {
      bestLen = len
      bestPath = path
    }
  }

  const corner1: TileCoord = { row: pA.row, col: pB.col }
  if (
    isEmptyOrBorder(board, rows, cols, corner1.row, corner1.col) &&
    isSegmentClear(board, rows, cols, pA, corner1) &&
    isSegmentClear(board, rows, cols, corner1, pB)
  ) {
    tryCandidate([pA, corner1, pB])
  }

  const corner2: TileCoord = { row: pB.row, col: pA.col }
  if (
    isEmptyOrBorder(board, rows, cols, corner2.row, corner2.col) &&
    isSegmentClear(board, rows, cols, pA, corner2) &&
    isSegmentClear(board, rows, cols, corner2, pB)
  ) {
    tryCandidate([pA, corner2, pB])
  }

  if (bestPath) return bestPath

  // 2 turns: horizontal bridge at row r (including outer border rows -1 and rows)
  for (let r = -1; r <= rows; r++) {
    if (r === pA.row || r === pB.row) continue
    const pivot1: TileCoord = { row: r, col: pA.col }
    const pivot2: TileCoord = { row: r, col: pB.col }
    if (
      isEmptyOrBorder(board, rows, cols, pivot1.row, pivot1.col) &&
      isEmptyOrBorder(board, rows, cols, pivot2.row, pivot2.col) &&
      isSegmentClear(board, rows, cols, pA, pivot1) &&
      isSegmentClear(board, rows, cols, pivot1, pivot2) &&
      isSegmentClear(board, rows, cols, pivot2, pB)
    ) {
      tryCandidate([pA, pivot1, pivot2, pB])
    }
  }

  // 2 turns: vertical bridge at col c (including outer border cols -1 and cols)
  for (let c = -1; c <= cols; c++) {
    if (c === pA.col || c === pB.col) continue
    const pivot1: TileCoord = { row: pA.row, col: c }
    const pivot2: TileCoord = { row: pB.row, col: c }
    if (
      isEmptyOrBorder(board, rows, cols, pivot1.row, pivot1.col) &&
      isEmptyOrBorder(board, rows, cols, pivot2.row, pivot2.col) &&
      isSegmentClear(board, rows, cols, pA, pivot1) &&
      isSegmentClear(board, rows, cols, pivot1, pivot2) &&
      isSegmentClear(board, rows, cols, pivot2, pB)
    ) {
      tryCandidate([pA, pivot1, pivot2, pB])
    }
  }

  return bestPath
}

export function canConnect(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number,
  a: TileCoord,
  b: TileCoord
): boolean {
  return findConnectionPath(board, rows, cols, a, b) !== null
}

/**
 * Finds the best available matching pair (fewest turns, then shortest path).
 */
export function findHintMove(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number
): HintMove | null {
  if (!Array.isArray(board) || !isValidInt(rows) || !isValidInt(cols) || rows <= 0 || cols <= 0) {
    return null
  }
  if (board.length !== rows * cols) return null

  const groups = new Map<number, TileCoord[]>()
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[toIndex(cols, r, c)]
      if (!cell) continue
      const list = groups.get(cell.kind)
      if (list) list.push({ row: r, col: c })
      else groups.set(cell.kind, [{ row: r, col: c }])
    }
  }

  let best: HintMove | null = null
  for (const coords of groups.values()) {
    for (let i = 0; i < coords.length; i++) {
      for (let j = i + 1; j < coords.length; j++) {
        const path = findConnectionPath(board, rows, cols, coords[i], coords[j])
        if (!path) continue
        const turns = countPathTurns(path)
        const length = getPathLength(path)
        if (!best || turns < best.turns || (turns === best.turns && length < best.length)) {
          best = { a: coords[i], b: coords[j], path, turns, length }
          if (turns === 0 && length === 1) return best
        }
      }
    }
  }
  return best
}

export function hasAvailableMove(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number
): boolean {
  return findHintMove(board, rows, cols) !== null
}

function fisherYatesShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

function ensurePlayableWithConstructiveFallback(
  board: (TileCell | null)[],
  rows: number,
  cols: number
): boolean {
  if (hasAvailableMove(board, rows, cols)) return true

  const occupied: number[] = []
  const byKind = new Map<number, number[]>()
  for (let i = 0; i < board.length; i++) {
    const cell = board[i]
    if (!cell) continue
    occupied.push(i)
    const list = byKind.get(cell.kind)
    if (list) list.push(i)
    else byKind.set(cell.kind, [i])
  }

  let pairIndices: [number, number] | null = null
  for (const list of byKind.values()) {
    if (list.length >= 2) {
      pairIndices = [list[0], list[1]]
      break
    }
  }
  if (!pairIndices) return false

  // Try swapping the second tile of a matching pair with another occupied slot
  const [anchorIdx, partnerIdx] = pairIndices
  for (const candidateIdx of occupied) {
    if (candidateIdx === anchorIdx || candidateIdx === partnerIdx) continue
    const tmp = board[partnerIdx]
    board[partnerIdx] = board[candidateIdx]
    board[candidateIdx] = tmp
    if (hasAvailableMove(board, rows, cols)) return true
    // Swap back if still blocked
    board[candidateIdx] = board[partnerIdx]
    board[partnerIdx] = tmp
  }

  // Try placing the pair into two adjacent/nearest occupied slots
  for (let i = 0; i < occupied.length; i++) {
    const idxA = occupied[i]
    for (let j = i + 1; j < occupied.length; j++) {
      const idxB = occupied[j]
      const rA = Math.floor(idxA / cols)
      const cA = idxA % cols
      const rB = Math.floor(idxB / cols)
      const cB = idxB % cols
      if (Math.abs(rA - rB) + Math.abs(cA - cB) === 1) {
        // Move anchorIdx->idxA and partnerIdx->idxB
        const swap = (p: number, q: number) => {
          const t = board[p]
          board[p] = board[q]
          board[q] = t
        }
        swap(anchorIdx, idxA)
        const partnerNow =
          partnerIdx === idxA ? anchorIdx : partnerIdx
        swap(partnerNow, idxB)
        return hasAvailableMove(board, rows, cols)
      }
    }
  }

  return hasAvailableMove(board, rows, cols)
}

/**
 * Pure shuffle of remaining tiles in place, guaranteeing at least one valid move
 * whenever a solvable pairing exists.
 */
export function shuffleRemainingTiles(
  board: readonly (TileCell | null)[],
  rows: number,
  cols: number,
  rng?: () => number
): { board: (TileCell | null)[]; shuffled: boolean; hasMove: boolean } {
  const safeRng = normalizeRng(rng)
  const slots: number[] = []
  const cells: TileCell[] = []

  for (let i = 0; i < board.length; i++) {
    const cell = board[i]
    if (cell) {
      slots.push(i)
      cells.push({ ...cell })
    }
  }

  if (cells.length < 2) {
    return { board: board.map((c) => (c ? { ...c } : null)), shuffled: false, hasMove: false }
  }

  let nextBoard: (TileCell | null)[] = board.map((c) => (c ? { ...c } : null))
  for (let attempt = 0; attempt < MAX_SHUFFLE_ATTEMPTS; attempt++) {
    const shuffledCells = fisherYatesShuffle(cells, safeRng)
    nextBoard = new Array<TileCell | null>(rows * cols).fill(null)
    for (let i = 0; i < slots.length; i++) {
      nextBoard[slots[i]] = shuffledCells[i]
    }
    if (hasAvailableMove(nextBoard, rows, cols)) {
      return { board: nextBoard, shuffled: true, hasMove: true }
    }
  }

  const hasMove = ensurePlayableWithConstructiveFallback(nextBoard, rows, cols)
  return { board: nextBoard, shuffled: true, hasMove }
}

export function countRemainingTiles(board: readonly (TileCell | null)[]): number {
  let count = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== null) count++
  }
  return count
}

export function createGame(
  difficulty: TileDifficultyId = 'medium',
  theme: TileThemeId = 'fruits',
  rng?: () => number
): TileMatchingGameState {
  const safeDifficulty: TileDifficultyId = DIFFICULTY_SPECS[difficulty] ? difficulty : 'medium'
  const safeTheme: TileThemeId = THEME_GLYPHS[theme] ? theme : 'fruits'
  const spec = DIFFICULTY_SPECS[safeDifficulty]
  const safeRng = normalizeRng(rng)

  const cells: TileCell[] = []
  let nextId = 1
  for (let pairIdx = 0; pairIdx < spec.totalPairs; pairIdx++) {
    const kind = pairIdx % spec.symbolCount
    cells.push({ id: nextId++, kind })
    cells.push({ id: nextId++, kind })
  }

  const initialBoard: (TileCell | null)[] = fisherYatesShuffle(cells, safeRng)
  let finalBoard = initialBoard
  if (!hasAvailableMove(finalBoard, spec.rows, spec.cols)) {
    finalBoard = shuffleRemainingTiles(finalBoard, spec.rows, spec.cols, safeRng).board
  }

  const playable = hasAvailableMove(finalBoard, spec.rows, spec.cols)

  return {
    difficulty: safeDifficulty,
    theme: safeTheme,
    rows: spec.rows,
    cols: spec.cols,
    board: finalBoard,
    totalPairs: spec.totalPairs,
    matchedPairs: 0,
    remainingTiles: spec.totalTiles,
    moves: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hintsUsed: 0,
    shufflesUsed: 0,
    autoShuffles: 0,
    selected: null,
    lastMatchPath: null,
    lastMatchPair: null,
    lastMatchTurns: null,
    lastMismatchPair: null,
    hintPair: null,
    hintPath: null,
    status: playable ? 'ready' : 'stuck',
  }
}

export function selectTile(
  state: TileMatchingGameState,
  row: number,
  col: number,
  rng?: () => number
): TileSelectResult {
  if (
    !state ||
    state.status === 'won' ||
    state.status === 'stuck' ||
    !isInsideBoard(state.rows, state.cols, row, col)
  ) {
    return { state, changed: false, outcome: 'ignored', path: null, turns: null }
  }

  const clickedCell = state.board[toIndex(state.cols, row, col)]
  if (!clickedCell) {
    return { state, changed: false, outcome: 'ignored', path: null, turns: null }
  }

  const clickedCoord: TileCoord = { row, col }

  // Deselect if clicking the already-selected tile
  if (coordsEqual(state.selected, clickedCoord)) {
    return {
      state: {
        ...state,
        selected: null,
        lastMismatchPair: null,
      },
      changed: true,
      outcome: 'deselected',
      path: null,
      turns: null,
    }
  }

  // First tile selection
  if (!state.selected) {
    return {
      state: {
        ...state,
        selected: clickedCoord,
        lastMismatchPair: null,
        status: state.status === 'ready' ? 'playing' : state.status,
      },
      changed: true,
      outcome: 'selected',
      path: null,
      turns: null,
    }
  }

  // Second tile selection -> attempt match
  const firstCoord = state.selected
  const path = findConnectionPath(state.board, state.rows, state.cols, firstCoord, clickedCoord)

  if (!path) {
    // Not connectable: switch focus to the newly clicked tile for fluid play
    return {
      state: {
        ...state,
        moves: state.moves + 1,
        combo: 0,
        selected: clickedCoord,
        lastMismatchPair: [{ ...firstCoord }, clickedCoord],
        lastMatchPath: null,
        lastMatchPair: null,
        lastMatchTurns: null,
        status: 'playing',
      },
      changed: true,
      outcome: 'mismatched',
      path: null,
      turns: null,
    }
  }

  // Matched!
  const turns = countPathTurns(path)
  const nextBoard = state.board.slice()
  nextBoard[toIndex(state.cols, firstCoord.row, firstCoord.col)] = null
  nextBoard[toIndex(state.cols, clickedCoord.row, clickedCoord.col)] = null

  const nextMatchedPairs = state.matchedPairs + 1
  const nextRemaining = state.remainingTiles - 2
  const nextCombo = state.combo + 1
  const nextMaxCombo = Math.max(state.maxCombo, nextCombo)
  const turnBonus = Math.max(0, 2 - turns) * 10
  const comboBonus = Math.max(0, nextCombo - 1) * 25
  const nextScore = state.score + 100 + turnBonus + comboBonus

  if (nextRemaining <= 0) {
    return {
      state: {
        ...state,
        board: nextBoard,
        matchedPairs: nextMatchedPairs,
        remainingTiles: 0,
        moves: state.moves + 1,
        score: nextScore,
        combo: nextCombo,
        maxCombo: nextMaxCombo,
        selected: null,
        lastMatchPath: path,
        lastMatchPair: [{ ...firstCoord }, clickedCoord],
        lastMatchTurns: turns,
        lastMismatchPair: null,
        hintPair: null,
        hintPath: null,
        status: 'won',
      },
      changed: true,
      outcome: 'won',
      path,
      turns,
    }
  }

  // Check for deadlock and auto-shuffle when no valid move remains
  if (!hasAvailableMove(nextBoard, state.rows, state.cols)) {
    const reshuffled = shuffleRemainingTiles(nextBoard, state.rows, state.cols, rng)
    return {
      state: {
        ...state,
        board: reshuffled.board,
        matchedPairs: nextMatchedPairs,
        remainingTiles: nextRemaining,
        moves: state.moves + 1,
        score: nextScore,
        combo: nextCombo,
        maxCombo: nextMaxCombo,
        autoShuffles: state.autoShuffles + 1,
        selected: null,
        lastMatchPath: path,
        lastMatchPair: [{ ...firstCoord }, clickedCoord],
        lastMatchTurns: turns,
        lastMismatchPair: null,
        hintPair: null,
        hintPath: null,
        status: reshuffled.hasMove ? 'playing' : 'stuck',
      },
      changed: true,
      outcome: reshuffled.hasMove ? 'matched_shuffled' : 'stuck',
      path,
      turns,
    }
  }

  return {
    state: {
      ...state,
      board: nextBoard,
      matchedPairs: nextMatchedPairs,
      remainingTiles: nextRemaining,
      moves: state.moves + 1,
      score: nextScore,
      combo: nextCombo,
      maxCombo: nextMaxCombo,
      selected: null,
      lastMatchPath: path,
      lastMatchPair: [{ ...firstCoord }, clickedCoord],
      lastMatchTurns: turns,
      lastMismatchPair: null,
      hintPair: null,
      hintPath: null,
      status: 'playing',
    },
    changed: true,
    outcome: 'matched',
    path,
    turns,
  }
}

export function clearMatchFeedback(state: TileMatchingGameState): TileMatchingGameState {
  if (!state.lastMatchPath && !state.lastMatchPair && state.lastMatchTurns === null) {
    return state
  }
  return {
    ...state,
    lastMatchPath: null,
    lastMatchPair: null,
    lastMatchTurns: null,
  }
}

export function clearMismatchFeedback(state: TileMatchingGameState): TileMatchingGameState {
  if (!state.lastMismatchPair) return state
  return {
    ...state,
    lastMismatchPair: null,
  }
}

export function requestHint(state: TileMatchingGameState): TileHintResult {
  if (!state || state.status === 'won' || state.status === 'stuck') {
    return { state, found: false, hint: null }
  }
  const hint = findHintMove(state.board, state.rows, state.cols)
  if (!hint) {
    return { state, found: false, hint: null }
  }
  return {
    state: {
      ...state,
      hintsUsed: state.hintsUsed + 1,
      selected: null,
      hintPair: [hint.a, hint.b],
      hintPath: hint.path,
      lastMismatchPair: null,
      status: state.status === 'ready' ? 'playing' : state.status,
    },
    found: true,
    hint,
  }
}

export function shuffleBoard(
  state: TileMatchingGameState,
  rng?: () => number
): TileShuffleResult {
  if (!state || state.status === 'won' || state.remainingTiles < 2) {
    return { state, shuffled: false, hasMove: false }
  }
  const result = shuffleRemainingTiles(state.board, state.rows, state.cols, rng)
  if (!result.shuffled) {
    return { state, shuffled: false, hasMove: result.hasMove }
  }
  return {
    state: {
      ...state,
      board: result.board,
      combo: 0,
      shufflesUsed: state.shufflesUsed + 1,
      selected: null,
      hintPair: null,
      hintPath: null,
      lastMatchPath: null,
      lastMatchPair: null,
      lastMatchTurns: null,
      lastMismatchPair: null,
      status: result.hasMove ? (state.status === 'stuck' ? 'playing' : state.status) : 'stuck',
    },
    shuffled: true,
    hasMove: result.hasMove,
  }
}

export function setTheme(state: TileMatchingGameState, theme: TileThemeId): TileMatchingGameState {
  if (!THEME_GLYPHS[theme] || state.theme === theme) return state
  return {
    ...state,
    theme,
  }
}

export function getProgressPercent(state: TileMatchingGameState): number {
  if (state.totalPairs <= 0) return 0
  return Math.min(100, Math.round((state.matchedPairs / state.totalPairs) * 100))
}

export function getElapsedSeconds(startedAt: number | null, now: number): number {
  if (startedAt === null || !Number.isFinite(startedAt) || !Number.isFinite(now)) return 0
  return Math.max(0, Math.floor((now - startedAt) / 1000))
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function getStarRating(state: TileMatchingGameState): 1 | 2 | 3 {
  const assists = state.hintsUsed + state.shufflesUsed
  if (assists === 0) return 3
  if (assists <= 2) return 2
  return 1
}
