// Pure frontend Match Three game state machine.
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'playing' | 'won' | 'lost'
export type GemColor = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type GemGrid = Array<Array<GemColor | null>>
export type MatchThreeModeId = 'relaxed' | 'classic' | 'challenge'
export type RngFn = () => number

export interface CellCoord {
  row: number
  col: number
}

export interface GemPaletteEntry {
  id: GemColor
  fill: string
  highlight: string
  deep: string
  stroke: string
  symbol: 'circle' | 'diamond' | 'triangle' | 'square' | 'star' | 'hexagon' | 'plus'
  label: Record<SupportedLocale, string>
}

export interface ModeDefinition {
  id: MatchThreeModeId
  rows: number
  cols: number
  colorCount: number
  moves: number
  targetScore: number
}

export interface MatchRun {
  orientation: 'row' | 'col'
  color: GemColor
  cells: CellCoord[]
  length: number
}

export interface MatchDetectionResult {
  runs: MatchRun[]
  cells: Array<CellCoord & { color: GemColor }>
}

export interface ValidMove {
  from: CellCoord
  to: CellCoord
  matchCount: number
  maxRunLength: number
}

export interface GemDrop {
  color: GemColor
  fromRow: number
  toRow: number
  col: number
}

export interface GemSpawn {
  color: GemColor
  row: number
  col: number
}

export interface CascadeStep {
  combo: number
  runs: MatchRun[]
  matched: Array<CellCoord & { color: GemColor }>
  scoreGained: number
  gridAfterClear: GemGrid
  drops: GemDrop[]
  spawned: GemSpawn[]
  gridAfterRefill: GemGrid
}

export interface SwapEvent {
  seq: number
  from: CellCoord
  to: CellCoord
  steps: CascadeStep[]
  totalCleared: number
  totalScore: number
  maxCombo: number
  shuffled: boolean
  gridAfterShuffle: GemGrid | null
}

export interface MatchThreeState {
  mode: MatchThreeModeId
  rows: number
  cols: number
  colorCount: number
  grid: GemGrid
  score: number
  targetScore: number
  movesLeft: number
  movesUsed: number
  clearedTotal: number
  lastCascade: number
  maxCascade: number
  shuffleCount: number
  status: GameStatus
  eventSeq: number
  lastEvent: SwapEvent | null
}

export const BOARD_ROWS = 8
export const BOARD_COLS = 8
export const BASE_GEM_SCORE = 20
export const RUN_BONUS_PER_EXTRA_GEM = 20
export const MIN_MATCH_LENGTH = 3
const MAX_CASCADE_STEPS = 50
const MAX_SHUFFLE_ATTEMPTS = 40

export const MODE_DEFINITIONS: readonly ModeDefinition[] = [
  { id: 'relaxed', rows: 8, cols: 8, colorCount: 5, moves: 30, targetScore: 1500 },
  { id: 'classic', rows: 8, cols: 8, colorCount: 6, moves: 25, targetScore: 1800 },
  { id: 'challenge', rows: 8, cols: 8, colorCount: 7, moves: 22, targetScore: 2400 },
] as const

export const GEM_PALETTE: readonly GemPaletteEntry[] = [
  {
    id: 0,
    fill: '#ef4444',
    highlight: '#fecaca',
    deep: '#991b1b',
    stroke: '#b91c1c',
    symbol: 'diamond',
    label: { 'zh-CN': '红宝石', 'en-US': 'Ruby', 'ja-JP': 'ルビー' },
  },
  {
    id: 1,
    fill: '#3b82f6',
    highlight: '#bfdbfe',
    deep: '#1e40af',
    stroke: '#1d4ed8',
    symbol: 'circle',
    label: { 'zh-CN': '蓝宝石', 'en-US': 'Sapphire', 'ja-JP': 'サファイア' },
  },
  {
    id: 2,
    fill: '#10b981',
    highlight: '#a7f3d0',
    deep: '#065f46',
    stroke: '#047857',
    symbol: 'triangle',
    label: { 'zh-CN': '祖母绿', 'en-US': 'Emerald', 'ja-JP': 'エメラルド' },
  },
  {
    id: 3,
    fill: '#f59e0b',
    highlight: '#fde68a',
    deep: '#92400e',
    stroke: '#b45309',
    symbol: 'square',
    label: { 'zh-CN': '琥珀', 'en-US': 'Amber', 'ja-JP': 'アンバー' },
  },
  {
    id: 4,
    fill: '#a855f7',
    highlight: '#e9d5ff',
    deep: '#6b21a8',
    stroke: '#7e22ce',
    symbol: 'hexagon',
    label: { 'zh-CN': '紫水晶', 'en-US': 'Amethyst', 'ja-JP': 'アメジスト' },
  },
  {
    id: 5,
    fill: '#06b6d4',
    highlight: '#a5f3fc',
    deep: '#155e75',
    stroke: '#0e7490',
    symbol: 'star',
    label: { 'zh-CN': '海蓝宝', 'en-US': 'Aquamarine', 'ja-JP': 'アクアマリン' },
  },
  {
    id: 6,
    fill: '#ec4899',
    highlight: '#fbcfe8',
    deep: '#9d174d',
    stroke: '#be185d',
    symbol: 'plus',
    label: { 'zh-CN': '粉晶', 'en-US': 'Rose Quartz', 'ja-JP': 'ローズクォーツ' },
  },
] as const

function safeRandom(rng: RngFn): number {
  const value = rng()
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 0.999999999999
  return value
}

function randomInt(maxExclusive: number, rng: RngFn): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) return 0
  return Math.floor(safeRandom(rng) * maxExclusive)
}

function clampColorCount(colorCount: number): number {
  if (!Number.isInteger(colorCount)) return 6
  return Math.max(4, Math.min(GEM_PALETTE.length, colorCount))
}

export function getModeDefinition(mode: MatchThreeModeId): ModeDefinition {
  return MODE_DEFINITIONS.find(item => item.id === mode) ?? MODE_DEFINITIONS[1]
}

export function cloneGrid(grid: GemGrid): GemGrid {
  return grid.map(row => row.slice())
}

export function isValidCell(grid: GemGrid, coord: CellCoord | null | undefined): coord is CellCoord {
  if (!coord || !Array.isArray(grid) || grid.length === 0) return false
  const { row, col } = coord
  if (typeof row !== 'number' || typeof col !== 'number') return false
  if (!Number.isInteger(row) || !Number.isInteger(col)) return false
  if (row < 0 || row >= grid.length) return false
  const targetRow = grid[row]
  if (!Array.isArray(targetRow)) return false
  return col >= 0 && col < targetRow.length
}

export function areAdjacent(a: CellCoord | null | undefined, b: CellCoord | null | undefined): boolean {
  if (!a || !b) return false
  if (
    typeof a.row !== 'number' ||
    typeof a.col !== 'number' ||
    typeof b.row !== 'number' ||
    typeof b.col !== 'number'
  ) {
    return false
  }
  if (!Number.isInteger(a.row) || !Number.isInteger(a.col) || !Number.isInteger(b.row) || !Number.isInteger(b.col)) {
    return false
  }
  const dr = Math.abs(a.row - b.row)
  const dc = Math.abs(a.col - b.col)
  return dr + dc === 1
}

function swapInGrid(grid: GemGrid, a: CellCoord, b: CellCoord): GemGrid {
  const next = cloneGrid(grid)
  const temp = next[a.row][a.col]
  next[a.row][a.col] = next[b.row][b.col]
  next[b.row][b.col] = temp
  return next
}

export function findMatches(grid: GemGrid): MatchDetectionResult {
  const runs: MatchRun[] = []
  if (!Array.isArray(grid) || grid.length === 0) {
    return { runs, cells: [] }
  }
  const rows = grid.length
  const cols = grid[0]?.length ?? 0

  // Horizontal runs
  for (let r = 0; r < rows; r++) {
    let c = 0
    while (c < cols) {
      const color = grid[r]?.[c] ?? null
      if (color === null) {
        c++
        continue
      }
      let end = c + 1
      while (end < cols && grid[r]?.[end] === color) {
        end++
      }
      const len = end - c
      if (len >= MIN_MATCH_LENGTH) {
        const cells: CellCoord[] = []
        for (let k = c; k < end; k++) cells.push({ row: r, col: k })
        runs.push({ orientation: 'row', color, cells, length: len })
      }
      c = end
    }
  }

  // Vertical runs
  for (let c = 0; c < cols; c++) {
    let r = 0
    while (r < rows) {
      const color = grid[r]?.[c] ?? null
      if (color === null) {
        r++
        continue
      }
      let end = r + 1
      while (end < rows && grid[end]?.[c] === color) {
        end++
      }
      const len = end - r
      if (len >= MIN_MATCH_LENGTH) {
        const cells: CellCoord[] = []
        for (let k = r; k < end; k++) cells.push({ row: k, col: c })
        runs.push({ orientation: 'col', color, cells, length: len })
      }
      r = end
    }
  }

  const seen = new Set<string>()
  const uniqueCells: Array<CellCoord & { color: GemColor }> = []
  for (const run of runs) {
    for (const cell of run.cells) {
      const key = `${cell.row},${cell.col}`
      if (!seen.has(key)) {
        seen.add(key)
        uniqueCells.push({ row: cell.row, col: cell.col, color: run.color })
      }
    }
  }

  return { runs, cells: uniqueCells }
}

export function hasInitialMatch(grid: GemGrid): boolean {
  return findMatches(grid).cells.length > 0
}

export function computeStepScore(match: MatchDetectionResult, combo: number): number {
  if (match.cells.length === 0) return 0
  const safeCombo = Number.isInteger(combo) && combo > 0 ? combo : 1
  const base = match.cells.length * BASE_GEM_SCORE
  let extraBonus = 0
  for (const run of match.runs) {
    if (run.length > MIN_MATCH_LENGTH) {
      extraBonus += (run.length - MIN_MATCH_LENGTH) * RUN_BONUS_PER_EXTRA_GEM
    }
  }
  return (base + extraBonus) * safeCombo
}

export function findValidMoves(grid: GemGrid): ValidMove[] {
  const moves: ValidMove[] = []
  if (!Array.isArray(grid) || grid.length === 0) return moves
  const rows = grid.length
  const cols = grid[0]?.length ?? 0

  const tryPair = (from: CellCoord, to: CellCoord) => {
    const a = grid[from.row]?.[from.col] ?? null
    const b = grid[to.row]?.[to.col] ?? null
    if (a === null || b === null || a === b) return
    const swapped = swapInGrid(grid, from, to)
    const match = findMatches(swapped)
    if (match.cells.length > 0) {
      let maxRunLength = 0
      for (const run of match.runs) {
        if (run.length > maxRunLength) maxRunLength = run.length
      }
      moves.push({
        from,
        to,
        matchCount: match.cells.length,
        maxRunLength,
      })
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols) tryPair({ row: r, col: c }, { row: r, col: c + 1 })
      if (r + 1 < rows) tryPair({ row: r, col: c }, { row: r + 1, col: c })
    }
  }

  return moves
}

export function findHint(grid: GemGrid): ValidMove | null {
  const moves = findValidMoves(grid)
  if (moves.length === 0) return null
  let best = moves[0]
  for (let i = 1; i < moves.length; i++) {
    const cur = moves[i]
    if (
      cur.matchCount > best.matchCount ||
      (cur.matchCount === best.matchCount && cur.maxRunLength > best.maxRunLength)
    ) {
      best = cur
    }
  }
  return best
}

export function canSwapCreateMatch(
  grid: GemGrid,
  from: CellCoord | null | undefined,
  to: CellCoord | null | undefined
): boolean {
  if (!isValidCell(grid, from) || !isValidCell(grid, to)) return false
  if (!areAdjacent(from, to)) return false
  const a = grid[from.row][from.col]
  const b = grid[to.row][to.col]
  if (a === null || b === null || a === b) return false
  const swapped = swapInGrid(grid, from, to)
  return findMatches(swapped).cells.length > 0
}

function wouldFormMatchAt(grid: GemGrid, row: number, col: number, color: GemColor): boolean {
  const rows = grid.length
  const cols = grid[0].length

  // Horizontal count through (row, col)
  let hCount = 1
  for (let c = col - 1; c >= 0 && grid[row][c] === color; c--) hCount++
  for (let c = col + 1; c < cols && grid[row][c] === color; c++) hCount++
  if (hCount >= MIN_MATCH_LENGTH) return true

  // Vertical count through (row, col)
  let vCount = 1
  for (let r = row - 1; r >= 0 && grid[r][col] === color; r--) vCount++
  for (let r = row + 1; r < rows && grid[r][col] === color; r++) vCount++
  return vCount >= MIN_MATCH_LENGTH
}

function ensureAtLeastOneMove(grid: GemGrid, colorCount: number): GemGrid {
  if (findValidMoves(grid).length > 0) return grid
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  if (rows < 2 || cols < 3) return grid

  const next = cloneGrid(grid)
  // Search candidate positions to implant a guaranteed 1-swap match without creating initial matches.
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 2; c++) {
      for (let color = 0 as GemColor; color < colorCount; color = (color + 1) as GemColor) {
        const trial = cloneGrid(next)
        trial[r][c] = color
        trial[r][c + 1] = color
        // Pick a different color for (r, c+2) and put `color` at (r+1, c+2)
        const blocker = ((color + 1) % colorCount) as GemColor
        trial[r][c + 2] = blocker
        trial[r + 1][c + 2] = color
        if (!hasInitialMatch(trial) && findValidMoves(trial).length > 0) {
          return trial
        }
      }
    }
  }
  return next
}

export function generatePlayableGrid(
  rows = BOARD_ROWS,
  cols = BOARD_COLS,
  colorCount = 6,
  rng: RngFn = Math.random
): GemGrid {
  const safeRows = Number.isInteger(rows) && rows >= 3 ? rows : BOARD_ROWS
  const safeCols = Number.isInteger(cols) && cols >= 3 ? cols : BOARD_COLS
  const safeColors = clampColorCount(colorCount)

  for (let attempt = 0; attempt < 20; attempt++) {
    const grid: GemGrid = Array.from({ length: safeRows }, () => Array<GemColor | null>(safeCols).fill(null))
    for (let r = 0; r < safeRows; r++) {
      for (let c = 0; c < safeCols; c++) {
        const start = randomInt(safeColors, rng)
        let chosen: GemColor = start as GemColor
        for (let offset = 0; offset < safeColors; offset++) {
          const candidate = ((start + offset) % safeColors) as GemColor
          if (!wouldFormMatchAt(grid, r, c, candidate)) {
            chosen = candidate
            break
          }
        }
        grid[r][c] = chosen
      }
    }
    if (!hasInitialMatch(grid) && findValidMoves(grid).length > 0) {
      return grid
    }
    const fixed = ensureAtLeastOneMove(grid, safeColors)
    if (!hasInitialMatch(fixed) && findValidMoves(fixed).length > 0) {
      return fixed
    }
  }

  // Deterministic fallback pattern guaranteed match-free and with valid moves for >= 4 colors.
  const fallback: GemGrid = Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (_, c) => ((r * 2 + c) % safeColors) as GemColor)
  )
  return ensureAtLeastOneMove(fallback, safeColors)
}

export function shuffleGridPreservingCounts(
  grid: GemGrid,
  colorCount: number,
  rng: RngFn = Math.random
): GemGrid {
  if (!Array.isArray(grid) || grid.length === 0) return grid
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  const safeColors = clampColorCount(colorCount)

  const pool: GemColor[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const value = grid[r]?.[c]
      if (value !== null && value !== undefined) {
        pool.push(value)
      }
    }
  }

  if (pool.length === rows * cols) {
    for (let attempt = 0; attempt < MAX_SHUFFLE_ATTEMPTS; attempt++) {
      const copy = pool.slice()
      for (let i = copy.length - 1; i > 0; i--) {
        const j = randomInt(i + 1, rng)
        const tmp = copy[i]
        copy[i] = copy[j]
        copy[j] = tmp
      }
      const candidate: GemGrid = Array.from({ length: rows }, (_, r) =>
        copy.slice(r * cols, (r + 1) * cols)
      )
      if (!hasInitialMatch(candidate) && findValidMoves(candidate).length > 0) {
        return candidate
      }
    }
  }

  // Guaranteed playable fallback if multiset cannot form a valid match-free board.
  return generatePlayableGrid(rows, cols, safeColors, rng)
}

export function applyGravityAndRefill(
  grid: GemGrid,
  colorCount: number,
  rng: RngFn = Math.random
): { grid: GemGrid; drops: GemDrop[]; spawned: GemSpawn[] } {
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  const safeColors = clampColorCount(colorCount)
  const next = Array.from({ length: rows }, () => Array<GemColor | null>(cols).fill(null))
  const drops: GemDrop[] = []
  const spawned: GemSpawn[] = []

  for (let c = 0; c < cols; c++) {
    let writeRow = rows - 1
    for (let r = rows - 1; r >= 0; r--) {
      const color = grid[r]?.[c] ?? null
      if (color !== null) {
        next[writeRow][c] = color
        if (writeRow !== r) {
          drops.push({ color, fromRow: r, toRow: writeRow, col: c })
        }
        writeRow--
      }
    }
    for (let r = writeRow; r >= 0; r--) {
      const color = randomInt(safeColors, rng) as GemColor
      next[r][c] = color
      spawned.push({ color, row: r, col: c })
    }
  }

  return { grid: next, drops, spawned }
}

export function createGame(
  mode: MatchThreeModeId = 'classic',
  rng: RngFn = Math.random,
  customGrid?: GemGrid
): MatchThreeState {
  const def = getModeDefinition(mode)
  const grid = customGrid
    ? cloneGrid(customGrid)
    : generatePlayableGrid(def.rows, def.cols, def.colorCount, rng)
  const rows = grid.length
  const cols = grid[0]?.length ?? def.cols

  return {
    mode: def.id,
    rows,
    cols,
    colorCount: def.colorCount,
    grid,
    score: 0,
    targetScore: def.targetScore,
    movesLeft: def.moves,
    movesUsed: 0,
    clearedTotal: 0,
    lastCascade: 0,
    maxCascade: 0,
    shuffleCount: 0,
    status: 'playing',
    eventSeq: 0,
    lastEvent: null,
  }
}

export function restartGame(state: MatchThreeState, rng: RngFn = Math.random): MatchThreeState {
  return createGame(state.mode, rng)
}

export function setMode(mode: MatchThreeModeId, rng: RngFn = Math.random): MatchThreeState {
  return createGame(mode, rng)
}

export function manualShuffle(state: MatchThreeState, rng: RngFn = Math.random): MatchThreeState {
  if (!state || state.status !== 'playing') return state
  const grid = shuffleGridPreservingCounts(state.grid, state.colorCount, rng)
  return {
    ...state,
    grid,
    shuffleCount: state.shuffleCount + 1,
  }
}

export function swapGems(
  state: MatchThreeState,
  from: CellCoord | null | undefined,
  to: CellCoord | null | undefined,
  rng: RngFn = Math.random
): MatchThreeState {
  if (!state || state.status !== 'playing') return state
  if (!isValidCell(state.grid, from) || !isValidCell(state.grid, to)) return state
  if (!areAdjacent(from, to)) return state

  const colorA = state.grid[from.row][from.col]
  const colorB = state.grid[to.row][to.col]
  if (colorA === null || colorB === null || colorA === colorB) return state

  let workingGrid = swapInGrid(state.grid, from, to)
  const firstMatch = findMatches(workingGrid)
  if (firstMatch.cells.length === 0) {
    // No match formed -> revert swap without consuming move or altering state.
    return state
  }

  const steps: CascadeStep[] = []
  let combo = 0
  let totalCleared = 0
  let totalScore = 0
  let currentMatch: MatchDetectionResult | null = firstMatch

  while (currentMatch && currentMatch.cells.length > 0 && combo < MAX_CASCADE_STEPS) {
    combo++
    const scoreGained = computeStepScore(currentMatch, combo)
    const gridAfterClear = cloneGrid(workingGrid)
    for (const cell of currentMatch.cells) {
      gridAfterClear[cell.row][cell.col] = null
    }
    const { grid: gridAfterRefill, drops, spawned } = applyGravityAndRefill(
      gridAfterClear,
      state.colorCount,
      rng
    )
    steps.push({
      combo,
      runs: currentMatch.runs,
      matched: currentMatch.cells,
      scoreGained,
      gridAfterClear,
      drops,
      spawned,
      gridAfterRefill,
    })
    totalCleared += currentMatch.cells.length
    totalScore += scoreGained
    workingGrid = gridAfterRefill
    currentMatch = findMatches(workingGrid)
  }

  const movesLeft = Math.max(0, state.movesLeft - 1)
  const movesUsed = state.movesUsed + 1
  const score = state.score + totalScore
  const status: GameStatus =
    score >= state.targetScore ? 'won' : movesLeft <= 0 ? 'lost' : 'playing'

  let shuffled = false
  let gridAfterShuffle: GemGrid | null = null
  let shuffleCount = state.shuffleCount
  if (status === 'playing' && findValidMoves(workingGrid).length === 0) {
    workingGrid = shuffleGridPreservingCounts(workingGrid, state.colorCount, rng)
    shuffled = true
    gridAfterShuffle = cloneGrid(workingGrid)
    shuffleCount++
  }

  const eventSeq = state.eventSeq + 1
  return {
    ...state,
    grid: workingGrid,
    score,
    movesLeft,
    movesUsed,
    clearedTotal: state.clearedTotal + totalCleared,
    lastCascade: combo,
    maxCascade: Math.max(state.maxCascade, combo),
    shuffleCount,
    status,
    eventSeq,
    lastEvent: {
      seq: eventSeq,
      from: { row: from.row, col: from.col },
      to: { row: to.row, col: to.col },
      steps,
      totalCleared,
      totalScore,
      maxCombo: combo,
      shuffled,
      gridAfterShuffle,
    },
  }
}
