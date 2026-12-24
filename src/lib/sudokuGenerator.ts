export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type SudokuDifficulty = 'easy' | 'medium' | 'hard'

export type SudokuBoard = number[][]

export const GRID_SIZE = 9
export const BOX_SIZE = 3
export const CELL_COUNT = 81
export const ALL_DIGITS_MASK = 0x3fe // bits 1..9

export interface DifficultySpec {
  minClues: number
  maxClues: number
  defaultClues: number
}

export const DIFFICULTY_SPECS: Record<SudokuDifficulty, DifficultySpec> = {
  easy: { minClues: 36, maxClues: 44, defaultClues: 40 },
  medium: { minClues: 30, maxClues: 35, defaultClues: 32 },
  hard: { minClues: 24, maxClues: 29, defaultClues: 27 },
}

export const SUPPORTED_DIFFICULTIES: readonly SudokuDifficulty[] = ['easy', 'medium', 'hard']

export interface SudokuCell {
  row: number
  col: number
}

export interface SudokuHint extends SudokuCell {
  value: number
}

export interface SudokuConflict extends SudokuCell {
  reasons: ('row' | 'col' | 'box')[]
}

export interface BoardValidationResult {
  valid: boolean
  structuralError?: 'invalid_shape' | 'invalid_value'
  conflicts: SudokuConflict[]
  conflictKeys: Set<string>
  filledCount: number
  emptyCount: number
  complete: boolean
}

export interface SolveSudokuOptions {
  limit?: number
  randomize?: boolean
  rng?: () => number
  maxSteps?: number
}

export interface SolveSudokuResult {
  solvable: boolean
  unique: boolean
  solutionCount: number
  solution: SudokuBoard | null
  aborted?: boolean
  error?: 'invalid_board'
}

export interface SudokuPuzzle {
  difficulty: SudokuDifficulty
  puzzle: SudokuBoard
  solution: SudokuBoard
  givens: boolean[][]
  clueCount: number
  emptyCount: number
  unique: boolean
  attemptsUsed: number
}

export type SudokuErrorCode = 'invalid_difficulty' | 'generation_failed'

export interface GenerateSudokuOptions {
  difficulty?: SudokuDifficulty
  targetClues?: number
  maxAttempts?: number
  maxSolverSteps?: number
  rng?: () => number
}

export interface GenerateSudokuResult {
  ok: boolean
  puzzle?: SudokuPuzzle
  error?: SudokuErrorCode
}

export interface UserBoardCheckResult {
  validation: BoardValidationResult
  wrongKeys: Set<string>
  correctFilledCount: number
  isSolved: boolean
}

export function defaultCryptoRng(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    cryptoObj.getRandomValues(buf)
    return buf[0] / 0x100000000
  }
  return Math.random()
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
  }
}

function randomInt(maxExclusive: number, rng: () => number): number {
  if (maxExclusive <= 0) return 0
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.9999999999999999) : 0
  return Math.floor(clamped * maxExclusive)
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng)
    const tmp = items[i]
    items[i] = items[j]
    items[j] = tmp
  }
  return items
}

function popcount(mask: number): number {
  let n = mask
  let count = 0
  while (n !== 0) {
    n &= n - 1
    count++
  }
  return count
}

function boxIndex(row: number, col: number): number {
  return Math.floor(row / BOX_SIZE) * BOX_SIZE + Math.floor(col / BOX_SIZE)
}

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`
}

export function createEmptyBoard(): SudokuBoard {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0))
}

export function cloneBoard(board: readonly (readonly number[])[]): SudokuBoard {
  return board.map(row => [...row])
}

export function boardsEqual(a: SudokuBoard, b: SudokuBoard): boolean {
  if (a.length !== GRID_SIZE || b.length !== GRID_SIZE) return false
  for (let r = 0; r < GRID_SIZE; r++) {
    if (!Array.isArray(a[r]) || !Array.isArray(b[r]) || a[r].length !== GRID_SIZE || b[r].length !== GRID_SIZE) {
      return false
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      if (a[r][c] !== b[r][c]) return false
    }
  }
  return true
}

export function countClues(board: SudokuBoard): number {
  let clues = 0
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] !== 0) clues++
    }
  }
  return clues
}

export function validateBoardStructure(
  board: unknown
): { ok: boolean; board?: SudokuBoard; error?: 'invalid_shape' | 'invalid_value' } {
  if (!Array.isArray(board) || board.length !== GRID_SIZE) {
    return { ok: false, error: 'invalid_shape' }
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = board[r]
    if (!Array.isArray(row) || row.length !== GRID_SIZE) {
      return { ok: false, error: 'invalid_shape' }
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = row[c]
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 9) {
        return { ok: false, error: 'invalid_value' }
      }
    }
  }
  return { ok: true, board: board as SudokuBoard }
}

export function isValidBoardStructure(board: unknown): board is SudokuBoard {
  return validateBoardStructure(board).ok
}

export function validateBoard(board: unknown): BoardValidationResult {
  const structure = validateBoardStructure(board)
  if (!structure.ok || !structure.board) {
    return {
      valid: false,
      structuralError: structure.error,
      conflicts: [],
      conflictKeys: new Set<string>(),
      filledCount: 0,
      emptyCount: CELL_COUNT,
      complete: false,
    }
  }

  const grid = structure.board
  const reasonMap = new Map<string, Set<'row' | 'col' | 'box'>>()
  let filledCount = 0

  const addConflict = (r: number, c: number, reason: 'row' | 'col' | 'box') => {
    const k = cellKey(r, c)
    let set = reasonMap.get(k)
    if (!set) {
      set = new Set()
      reasonMap.set(k, set)
    }
    set.add(reason)
  }

  // Rows
  for (let r = 0; r < GRID_SIZE; r++) {
    const positions = new Map<number, number[]>()
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c]
      if (val === 0) continue
      filledCount++
      const list = positions.get(val)
      if (list) list.push(c)
      else positions.set(val, [c])
    }
    for (const cols of positions.values()) {
      if (cols.length > 1) {
        for (const c of cols) addConflict(r, c, 'row')
      }
    }
  }

  // Columns
  for (let c = 0; c < GRID_SIZE; c++) {
    const positions = new Map<number, number[]>()
    for (let r = 0; r < GRID_SIZE; r++) {
      const val = grid[r][c]
      if (val === 0) continue
      const list = positions.get(val)
      if (list) list.push(r)
      else positions.set(val, [r])
    }
    for (const rows of positions.values()) {
      if (rows.length > 1) {
        for (const r of rows) addConflict(r, c, 'col')
      }
    }
  }

  // 3x3 Boxes
  for (let br = 0; br < BOX_SIZE; br++) {
    for (let bc = 0; bc < BOX_SIZE; bc++) {
      const positions = new Map<number, SudokuCell[]>()
      for (let dr = 0; dr < BOX_SIZE; dr++) {
        for (let dc = 0; dc < BOX_SIZE; dc++) {
          const r = br * BOX_SIZE + dr
          const c = bc * BOX_SIZE + dc
          const val = grid[r][c]
          if (val === 0) continue
          const list = positions.get(val)
          if (list) list.push({ row: r, col: c })
          else positions.set(val, [{ row: r, col: c }])
        }
      }
      for (const cells of positions.values()) {
        if (cells.length > 1) {
          for (const cell of cells) addConflict(cell.row, cell.col, 'box')
        }
      }
    }
  }

  const conflicts: SudokuConflict[] = []
  const conflictKeys = new Set<string>()
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const k = cellKey(r, c)
      const reasons = reasonMap.get(k)
      if (reasons) {
        conflictKeys.add(k)
        conflicts.push({ row: r, col: c, reasons: Array.from(reasons) })
      }
    }
  }

  const emptyCount = CELL_COUNT - filledCount
  const valid = conflicts.length === 0
  return {
    valid,
    conflicts,
    conflictKeys,
    filledCount,
    emptyCount,
    complete: valid && emptyCount === 0,
  }
}

export function isPlacementValid(board: SudokuBoard, row: number, col: number, value: number): boolean {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= GRID_SIZE ||
    col < 0 ||
    col >= GRID_SIZE ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 9
  ) {
    return false
  }
  for (let i = 0; i < GRID_SIZE; i++) {
    if (i !== col && board[row][i] === value) return false
    if (i !== row && board[i][col] === value) return false
  }
  const startRow = Math.floor(row / BOX_SIZE) * BOX_SIZE
  const startCol = Math.floor(col / BOX_SIZE) * BOX_SIZE
  for (let dr = 0; dr < BOX_SIZE; dr++) {
    for (let dc = 0; dc < BOX_SIZE; dc++) {
      const r = startRow + dr
      const c = startCol + dc
      if ((r !== row || c !== col) && board[r][c] === value) return false
    }
  }
  return true
}

function buildMasks(grid: Int8Array): { rowMask: Int32Array; colMask: Int32Array; boxMask: Int32Array; ok: boolean } {
  const rowMask = new Int32Array(GRID_SIZE)
  const colMask = new Int32Array(GRID_SIZE)
  const boxMask = new Int32Array(GRID_SIZE)

  for (let idx = 0; idx < CELL_COUNT; idx++) {
    const val = grid[idx]
    if (val === 0) continue
    const r = Math.floor(idx / GRID_SIZE)
    const c = idx % GRID_SIZE
    const b = boxIndex(r, c)
    const bit = 1 << val
    if ((rowMask[r] & bit) !== 0 || (colMask[c] & bit) !== 0 || (boxMask[b] & bit) !== 0) {
      return { rowMask, colMask, boxMask, ok: false }
    }
    rowMask[r] |= bit
    colMask[c] |= bit
    boxMask[b] |= bit
  }

  return { rowMask, colMask, boxMask, ok: true }
}

function toFlatGrid(board: SudokuBoard): Int8Array {
  const flat = new Int8Array(CELL_COUNT)
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      flat[r * GRID_SIZE + c] = board[r][c]
    }
  }
  return flat
}

function fromFlatGrid(flat: Int8Array): SudokuBoard {
  const board: SudokuBoard = []
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: number[] = []
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push(flat[r * GRID_SIZE + c])
    }
    board.push(row)
  }
  return board
}

function solveInternal(
  flat: Int8Array,
  limit: number,
  randomize: boolean,
  rng: () => number,
  maxSteps: number
): { count: number; firstSolution: Int8Array | null; aborted: boolean } {
  const { rowMask, colMask, boxMask, ok } = buildMasks(flat)
  if (!ok) {
    return { count: 0, firstSolution: null, aborted: false }
  }

  const empties: number[] = []
  for (let idx = 0; idx < CELL_COUNT; idx++) {
    if (flat[idx] === 0) empties.push(idx)
  }

  let count = 0
  let firstSolution: Int8Array | null = null
  let steps = 0
  let aborted = false
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9]

  function dfs(remaining: number): void {
    if (count >= limit || aborted) return
    if (remaining === 0) {
      count++
      if (firstSolution === null) {
        firstSolution = new Int8Array(flat)
      }
      return
    }

    steps++
    if (steps > maxSteps) {
      aborted = true
      return
    }

    // MRV: pick the empty cell with the fewest legal candidates
    let bestPos = -1
    let bestIdx = -1
    let bestMask = 0
    let bestCount = 10

    for (let pos = 0; pos < remaining; pos++) {
      const idx = empties[pos]
      const r = Math.floor(idx / GRID_SIZE)
      const c = idx % GRID_SIZE
      const b = boxIndex(r, c)
      const mask = ALL_DIGITS_MASK & ~(rowMask[r] | colMask[c] | boxMask[b])
      const candCount = popcount(mask)
      if (candCount === 0) return
      if (candCount < bestCount) {
        bestCount = candCount
        bestMask = mask
        bestIdx = idx
        bestPos = pos
        if (candCount === 1) break
      }
    }

    // Swap selected cell to end of active slice
    const lastPos = remaining - 1
    empties[bestPos] = empties[lastPos]
    empties[lastPos] = bestIdx

    const r = Math.floor(bestIdx / GRID_SIZE)
    const c = bestIdx % GRID_SIZE
    const b = boxIndex(r, c)

    const order = randomize ? shuffleInPlace([...digits], rng) : digits
    for (let i = 0; i < 9; i++) {
      const d = order[i]
      const bit = 1 << d
      if ((bestMask & bit) === 0) continue

      flat[bestIdx] = d
      rowMask[r] |= bit
      colMask[c] |= bit
      boxMask[b] |= bit

      dfs(lastPos)

      flat[bestIdx] = 0
      rowMask[r] &= ~bit
      colMask[c] &= ~bit
      boxMask[b] &= ~bit

      if (count >= limit || aborted) break
    }

    // Restore swap
    empties[lastPos] = empties[bestPos]
    empties[bestPos] = bestIdx
  }

  dfs(empties.length)
  return { count, firstSolution, aborted }
}

export function solveSudoku(
  board: unknown,
  options: SolveSudokuOptions = {}
): SolveSudokuResult {
  const structure = validateBoardStructure(board)
  if (!structure.ok || !structure.board) {
    return {
      solvable: false,
      unique: false,
      solutionCount: 0,
      solution: null,
      error: 'invalid_board',
    }
  }

  const rawLimit = options.limit ?? 2
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 2
  const rawMaxSteps = options.maxSteps ?? 200_000
  const maxSteps = Number.isFinite(rawMaxSteps) && rawMaxSteps > 0 ? Math.floor(rawMaxSteps) : 200_000
  const rng = options.rng ?? defaultCryptoRng

  const flat = toFlatGrid(structure.board)
  const { count, firstSolution, aborted } = solveInternal(
    flat,
    limit,
    Boolean(options.randomize),
    rng,
    maxSteps
  )

  return {
    solvable: count > 0,
    unique: !aborted && count === 1,
    solutionCount: count,
    solution: firstSolution ? fromFlatGrid(firstSolution) : null,
    aborted: aborted || undefined,
  }
}

export function generateCompleteBoard(rng: () => number = defaultCryptoRng): SudokuBoard {
  const board = createEmptyBoard()

  // Seed the three independent diagonal 3x3 boxes randomly for speed & variety
  for (let box = 0; box < BOX_SIZE; box++) {
    const nums = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)
    const startR = box * BOX_SIZE
    const startC = box * BOX_SIZE
    let k = 0
    for (let dr = 0; dr < BOX_SIZE; dr++) {
      for (let dc = 0; dc < BOX_SIZE; dc++) {
        board[startR + dr][startC + dc] = nums[k++]
      }
    }
  }

  const solved = solveSudoku(board, { limit: 1, randomize: true, rng, maxSteps: 100_000 })
  if (!solved.solvable || !solved.solution) {
    // Fallback deterministic solve (should never happen for valid diagonal boxes)
    const fallback = solveSudoku(createEmptyBoard(), { limit: 1, randomize: true, rng, maxSteps: 200_000 })
    if (!fallback.solution) {
      throw new Error('Failed to generate a complete Sudoku board')
    }
    return fallback.solution
  }
  return solved.solution
}

export function generateSudoku(options: GenerateSudokuOptions = {}): GenerateSudokuResult {
  const difficulty: SudokuDifficulty = options.difficulty ?? 'medium'
  if (!(difficulty in DIFFICULTY_SPECS)) {
    return { ok: false, error: 'invalid_difficulty' }
  }

  const spec = DIFFICULTY_SPECS[difficulty]
  const rng = options.rng ?? defaultCryptoRng
  const maxAttempts = Math.max(1, Math.min(Math.floor(options.maxAttempts ?? 40), 100))
  const maxSolverSteps = Math.max(5_000, Math.floor(options.maxSolverSteps ?? 60_000))

  const desiredClues =
    options.targetClues !== undefined && Number.isInteger(options.targetClues)
      ? Math.max(spec.minClues, Math.min(spec.maxClues, options.targetClues))
      : spec.minClues + randomInt(spec.maxClues - spec.minClues + 1, rng)

  const cellIndices = Array.from({ length: CELL_COUNT }, (_, i) => i)

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const solution = generateCompleteBoard(rng)
    const puzzle = cloneBoard(solution)
    const flat = toFlatGrid(puzzle)
    let clueCount = CELL_COUNT

    const order = shuffleInPlace([...cellIndices], rng)

    for (let i = 0; i < CELL_COUNT; i++) {
      if (clueCount <= desiredClues) break
      const idx = order[i]
      const r = Math.floor(idx / GRID_SIZE)
      const c = idx % GRID_SIZE
      const backup = flat[idx]
      flat[idx] = 0

      // Fast pruning: if we can't possibly reach spec.maxClues even removing all remaining cells, break early
      const remainingToTry = CELL_COUNT - 1 - i
      const check = solveInternal(new Int8Array(flat), 2, false, rng, maxSolverSteps)
      if (!check.aborted && check.count === 1) {
        puzzle[r][c] = 0
        clueCount--
      } else {
        flat[idx] = backup
        if (clueCount - remainingToTry > spec.maxClues) {
          break
        }
      }
    }

    if (clueCount >= spec.minClues && clueCount <= spec.maxClues) {
      const verify = solveSudoku(puzzle, { limit: 2, maxSteps: 200_000 })
      if (verify.unique && verify.solution && boardsEqual(verify.solution, solution)) {
        const givens = puzzle.map(row => row.map(v => v !== 0))
        return {
          ok: true,
          puzzle: {
            difficulty,
            puzzle,
            solution,
            givens,
            clueCount,
            emptyCount: CELL_COUNT - clueCount,
            unique: true,
            attemptsUsed: attempt,
          },
        }
      }
    }
  }

  return { ok: false, error: 'generation_failed' }
}

export function checkUserBoard(
  puzzle: SudokuBoard,
  userBoard: SudokuBoard,
  solution: SudokuBoard
): UserBoardCheckResult {
  const validation = validateBoard(userBoard)
  const wrongKeys = new Set<string>()
  let correctFilledCount = 0

  if (validation.structuralError) {
    return {
      validation,
      wrongKeys,
      correctFilledCount: 0,
      isSolved: false,
    }
  }

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = userBoard[r][c]
      if (val === 0) continue
      if (val === solution[r][c]) {
        correctFilledCount++
      } else if (puzzle[r][c] === 0) {
        wrongKeys.add(cellKey(r, c))
      }
    }
  }

  const isSolved = validation.complete && wrongKeys.size === 0 && boardsEqual(userBoard, solution)
  return {
    validation,
    wrongKeys,
    correctFilledCount,
    isSolved,
  }
}

export function getHint(
  puzzle: SudokuBoard,
  userBoard: SudokuBoard,
  solution: SudokuBoard,
  selectedCell?: SudokuCell | null,
  rng: () => number = defaultCryptoRng
): SudokuHint | null {
  if (!isValidBoardStructure(puzzle) || !isValidBoardStructure(userBoard) || !isValidBoardStructure(solution)) {
    return null
  }

  if (
    selectedCell &&
    selectedCell.row >= 0 &&
    selectedCell.row < GRID_SIZE &&
    selectedCell.col >= 0 &&
    selectedCell.col < GRID_SIZE &&
    puzzle[selectedCell.row][selectedCell.col] === 0 &&
    userBoard[selectedCell.row][selectedCell.col] !== solution[selectedCell.row][selectedCell.col]
  ) {
    return {
      row: selectedCell.row,
      col: selectedCell.col,
      value: solution[selectedCell.row][selectedCell.col],
    }
  }

  const candidates: SudokuCell[] = []
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (puzzle[r][c] === 0 && userBoard[r][c] !== solution[r][c]) {
        candidates.push({ row: r, col: c })
      }
    }
  }
  if (candidates.length === 0) return null
  const picked = candidates[randomInt(candidates.length, rng)]
  return {
    row: picked.row,
    col: picked.col,
    value: solution[picked.row][picked.col],
  }
}

export function serializeBoard(board: SudokuBoard, format: 'grid' | 'line' = 'grid'): string {
  if (!isValidBoardStructure(board)) return ''
  if (format === 'line') {
    return board.map(row => row.join('')).join('')
  }

  const sep = '+-------+-------+-------+'
  const lines: string[] = [sep]
  for (let r = 0; r < GRID_SIZE; r++) {
    const parts: string[] = []
    for (let b = 0; b < BOX_SIZE; b++) {
      const slice = board[r].slice(b * BOX_SIZE, b * BOX_SIZE + BOX_SIZE).map(v => (v === 0 ? '.' : String(v)))
      parts.push(slice.join(' '))
    }
    lines.push(`| ${parts.join(' | ')} |`)
    if ((r + 1) % BOX_SIZE === 0) {
      lines.push(sep)
    }
  }
  return lines.join('\n')
}

export function parseBoardString(input: string): SudokuBoard | null {
  if (typeof input !== 'string') return null
  const cleaned = input.replace(/[\s|+\-_]+/g, '')
  if (cleaned.length !== CELL_COUNT) return null
  if (!/^[0-9.]+$/.test(cleaned)) return null

  const board = createEmptyBoard()
  for (let i = 0; i < CELL_COUNT; i++) {
    const ch = cleaned[i]
    const val = ch === '.' ? 0 : Number(ch)
    board[Math.floor(i / GRID_SIZE)][i % GRID_SIZE] = val
  }
  return board
}
