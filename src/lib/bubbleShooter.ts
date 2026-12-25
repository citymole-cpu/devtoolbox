// Pure frontend Bubble Shooter state machine (hexagonal staggered odd-r grid).
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'playing' | 'won' | 'lost'
export type BubbleColor = 0 | 1 | 2 | 3 | 4 | 5
export type BubbleGrid = Array<Array<BubbleColor | null>>

export interface HexCell {
  row: number
  col: number
}

export interface Point {
  x: number
  y: number
}

export interface BubblePaletteEntry {
  id: BubbleColor
  fill: string
  highlight: string
  stroke: string
  symbol: 'circle' | 'diamond' | 'triangle' | 'square' | 'star' | 'plus'
  label: Record<SupportedLocale, string>
}

export interface LevelDefinition {
  id: number
  colorCount: number
  initialRows: number
  ceilingDropShots: number
}

export interface TrajectoryResult {
  points: Point[]
  landingCell: HexCell | null
  bounces: number
  valid: boolean
}

export interface ShotEvent {
  seq: number
  color: BubbleColor
  angle: number
  path: Point[]
  bounces: number
  landingCell: HexCell
  popped: Array<HexCell & { color: BubbleColor }>
  dropped: Array<HexCell & { color: BubbleColor }>
  ceilingDropped: boolean
  scoreGained: number
  combo: number
}

export interface BubbleShooterState {
  level: number
  rows: number
  evenCols: number
  oddCols: number
  loseRow: number
  ceilingDrops: number
  ceilingDropShots: number
  shotsWithoutPop: number
  grid: BubbleGrid
  currentColor: BubbleColor
  nextColor: BubbleColor
  score: number
  shots: number
  combo: number
  maxCombo: number
  poppedTotal: number
  droppedTotal: number
  status: GameStatus
  lastEvent: ShotEvent | null
}

export const GRID_ROWS = 12
export const EVEN_ROW_COLS = 11
export const ODD_ROW_COLS = 10
export const LOSE_ROW = 11 // 0-indexed: row + ceilingDrops >= 11 triggers loss

export const BUBBLE_RADIUS = 20
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3)
export const BOARD_WIDTH = EVEN_ROW_COLS * BUBBLE_DIAMETER // 440px
export const BOARD_HEIGHT = 560
export const SHOOTER_ORIGIN: Point = {
  x: BOARD_WIDTH / 2,
  y: BOARD_HEIGHT - 44,
}

export const MIN_AIM_ANGLE = -Math.PI + 0.16
export const MAX_AIM_ANGLE = -0.16
export const DEFAULT_AIM_ANGLE = -Math.PI / 2
export const MIN_MATCH_SIZE = 3
export const COLOR_COUNT = 6

export const SCORE_PER_POP = 10
export const SCORE_PER_DROP = 20

const COLLISION_DISTANCE = BUBBLE_DIAMETER * 0.9
const RAY_STEP_PX = 4
const MAX_RAY_STEPS = 450
const DEFAULT_MAX_BOUNCES = 3

export const LEVEL_DEFINITIONS: readonly LevelDefinition[] = [
  { id: 1, colorCount: 4, initialRows: 4, ceilingDropShots: 8 },
  { id: 2, colorCount: 5, initialRows: 5, ceilingDropShots: 7 },
  { id: 3, colorCount: 6, initialRows: 6, ceilingDropShots: 6 },
] as const

export const BUBBLE_PALETTE: readonly BubblePaletteEntry[] = [
  {
    id: 0,
    fill: '#ef4444',
    highlight: '#fecaca',
    stroke: '#b91c1c',
    symbol: 'circle',
    label: { 'zh-CN': '红', 'en-US': 'Red', 'ja-JP': '赤' },
  },
  {
    id: 1,
    fill: '#3b82f6',
    highlight: '#bfdbfe',
    stroke: '#1d4ed8',
    symbol: 'diamond',
    label: { 'zh-CN': '蓝', 'en-US': 'Blue', 'ja-JP': '青' },
  },
  {
    id: 2,
    fill: '#10b981',
    highlight: '#a7f3d0',
    stroke: '#047857',
    symbol: 'triangle',
    label: { 'zh-CN': '绿', 'en-US': 'Green', 'ja-JP': '緑' },
  },
  {
    id: 3,
    fill: '#f59e0b',
    highlight: '#fde68a',
    stroke: '#b45309',
    symbol: 'square',
    label: { 'zh-CN': '黄', 'en-US': 'Amber', 'ja-JP': '黄' },
  },
  {
    id: 4,
    fill: '#a855f7',
    highlight: '#e9d5ff',
    stroke: '#7e22ce',
    symbol: 'star',
    label: { 'zh-CN': '紫', 'en-US': 'Purple', 'ja-JP': '紫' },
  },
  {
    id: 5,
    fill: '#06b6d4',
    highlight: '#a5f3fc',
    stroke: '#0e7490',
    symbol: 'plus',
    label: { 'zh-CN': '青', 'en-US': 'Cyan', 'ja-JP': '水' },
  },
] as const

export function getLevelDefinition(level: number): LevelDefinition {
  const safeLevel = Number.isInteger(level)
    ? Math.max(1, Math.min(LEVEL_DEFINITIONS.length, level))
    : 1
  return LEVEL_DEFINITIONS[safeLevel - 1]
}

export function getRowCols(
  row: number,
  evenCols = EVEN_ROW_COLS,
  oddCols = ODD_ROW_COLS
): number {
  return row % 2 === 0 ? evenCols : oddCols
}

export function isValidColor(value: unknown): value is BubbleColor {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < COLOR_COUNT
}

export function isValidCell(
  row: number,
  col: number,
  rows = GRID_ROWS,
  evenCols = EVEN_ROW_COLS,
  oddCols = ODD_ROW_COLS
): boolean {
  if (!Number.isInteger(row) || !Number.isInteger(col)) return false
  if (row < 0 || row >= rows) return false
  const cols = getRowCols(row, evenCols, oddCols)
  return col >= 0 && col < cols
}

export function createEmptyGrid(
  rows = GRID_ROWS,
  evenCols = EVEN_ROW_COLS,
  oddCols = ODD_ROW_COLS
): BubbleGrid {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: getRowCols(row, evenCols, oddCols) }, () => null)
  )
}

export function cloneGrid(grid: BubbleGrid): BubbleGrid {
  return grid.map(row => [...row])
}

export function createGridFromPattern(
  pattern: Array<Array<BubbleColor | number | null>>,
  rows = GRID_ROWS,
  evenCols = EVEN_ROW_COLS,
  oddCols = ODD_ROW_COLS
): BubbleGrid {
  const grid = createEmptyGrid(rows, evenCols, oddCols)
  for (let r = 0; r < Math.min(pattern.length, rows); r++) {
    const srcRow = pattern[r]
    if (!Array.isArray(srcRow)) continue
    const cols = getRowCols(r, evenCols, oddCols)
    for (let c = 0; c < Math.min(srcRow.length, cols); c++) {
      const val = srcRow[c]
      grid[r][c] = isValidColor(val) ? val : null
    }
  }
  return grid
}

export function getCellCenter(row: number, col: number, ceilingDrops = 0): Point {
  const xOffset = row % 2 === 1 ? BUBBLE_RADIUS : 0
  return {
    x: xOffset + BUBBLE_RADIUS + col * BUBBLE_DIAMETER,
    y: (row + ceilingDrops) * ROW_HEIGHT + BUBBLE_RADIUS,
  }
}

export function getCeilingY(ceilingDrops: number): number {
  return ceilingDrops * ROW_HEIGHT
}

export function getDangerLineY(loseRow = LOSE_ROW): number {
  return loseRow * ROW_HEIGHT + 2
}

export function getHexNeighbors(
  row: number,
  col: number,
  rows = GRID_ROWS,
  evenCols = EVEN_ROW_COLS,
  oddCols = ODD_ROW_COLS
): HexCell[] {
  if (!isValidCell(row, col, rows, evenCols, oddCols)) return []

  const isOdd = row % 2 === 1
  const deltas: ReadonlyArray<[number, number]> = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ]

  const result: HexCell[] = []
  for (const [dr, dc] of deltas) {
    const nr = row + dr
    const nc = col + dc
    if (isValidCell(nr, nc, rows, evenCols, oddCols)) {
      result.push({ row: nr, col: nc })
    }
  }
  return result
}

function normalizeRng(rng?: () => number): number {
  const raw = typeof rng === 'function' ? rng() : Math.random()
  if (!Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 0.999999999
  return raw
}

export function getRemainingColors(grid: BubbleGrid): BubbleColor[] {
  const seen = new Set<BubbleColor>()
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) seen.add(cell)
    }
  }
  return [...seen].sort((a, b) => a - b)
}

export function countBubbles(grid: BubbleGrid): number {
  let count = 0
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) count++
    }
  }
  return count
}

export function pickColorFromPool(pool: readonly BubbleColor[], rng?: () => number): BubbleColor {
  if (pool.length === 0) return 0
  const idx = Math.floor(normalizeRng(rng) * pool.length)
  return pool[Math.max(0, Math.min(pool.length - 1, idx))]
}

function generateLevelGrid(levelDef: LevelDefinition, rng?: () => number): BubbleGrid {
  const grid = createEmptyGrid(GRID_ROWS, EVEN_ROW_COLS, ODD_ROW_COLS)
  const palette: BubbleColor[] = []
  for (let c = 0; c < levelDef.colorCount; c++) {
    palette.push(c as BubbleColor)
  }

  for (let r = 0; r < levelDef.initialRows; r++) {
    const cols = getRowCols(r)
    for (let c = 0; c < cols; c++) {
      // Sculpt clean openings on lower rows for visual rhythm while anchoring row 0 completely.
      if (levelDef.id === 2 && r === levelDef.initialRows - 1 && (c === 0 || c === cols - 1)) {
        continue
      }
      if (levelDef.id === 3 && r >= 4 && (c === 0 || c === cols - 1)) {
        continue
      }
      grid[r][c] = pickColorFromPool(palette, rng)
    }
  }

  // Ensure every row in row 0..initialRows-1 has at least some variety.
  if (countBubbles(grid) === 0) {
    grid[0][Math.floor(EVEN_ROW_COLS / 2)] = 0
  }

  return grid
}

export function createGame(options?: {
  level?: number
  rng?: () => number
  grid?: BubbleGrid
  ceilingDrops?: number
  currentColor?: BubbleColor
  nextColor?: BubbleColor
  ceilingDropShots?: number
}): BubbleShooterState {
  const levelDef = getLevelDefinition(options?.level ?? 1)
  const grid = options?.grid ? cloneGrid(options.grid) : generateLevelGrid(levelDef, options?.rng)
  const ceilingDrops =
    typeof options?.ceilingDrops === 'number' &&
    Number.isInteger(options.ceilingDrops) &&
    options.ceilingDrops >= 0
      ? options.ceilingDrops
      : 0

  const pool = getRemainingColors(grid)
  const safePool: BubbleColor[] = pool.length > 0 ? pool : [0]

  const currentColor =
    options?.currentColor !== undefined && isValidColor(options.currentColor)
      ? options.currentColor
      : pickColorFromPool(safePool, options?.rng)
  const nextColor =
    options?.nextColor !== undefined && isValidColor(options.nextColor)
      ? options.nextColor
      : pickColorFromPool(safePool, options?.rng)

  const ceilingDropShots =
    typeof options?.ceilingDropShots === 'number' &&
    Number.isInteger(options.ceilingDropShots) &&
    options.ceilingDropShots >= 0
      ? options.ceilingDropShots
      : levelDef.ceilingDropShots

  const status = evaluateBoardStatus(grid, ceilingDrops, LOSE_ROW)

  return {
    level: levelDef.id,
    rows: GRID_ROWS,
    evenCols: EVEN_ROW_COLS,
    oddCols: ODD_ROW_COLS,
    loseRow: LOSE_ROW,
    ceilingDrops,
    ceilingDropShots,
    shotsWithoutPop: 0,
    grid,
    currentColor,
    nextColor,
    score: 0,
    shots: 0,
    combo: 0,
    maxCombo: 0,
    poppedTotal: 0,
    droppedTotal: 0,
    status,
    lastEvent: null,
  }
}

export function isValidAimAngle(angleRad: number): boolean {
  if (typeof angleRad !== 'number' || !Number.isFinite(angleRad)) return false
  return angleRad >= MIN_AIM_ANGLE && angleRad <= MAX_AIM_ANGLE
}

export function clampAimAngle(angleRad: number): number | null {
  if (typeof angleRad !== 'number' || !Number.isFinite(angleRad)) return null
  if (angleRad >= 0 || angleRad <= -Math.PI) return null
  return Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, angleRad))
}

export function computeAimAngle(
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number
): number | null {
  if (
    !Number.isFinite(fromX) ||
    !Number.isFinite(fromY) ||
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY)
  ) {
    return null
  }
  const dx = targetX - fromX
  const dy = targetY - fromY
  if (dx === 0 && dy === 0) return DEFAULT_AIM_ANGLE
  // Only allow aiming upward (negative dy in canvas coordinates).
  if (dy >= -4) {
    return dx < 0 ? MIN_AIM_ANGLE : MAX_AIM_ANGLE
  }
  const angle = Math.atan2(dy, dx)
  return clampAimAngle(angle)
}

export function findNearestEmptyCell(
  grid: BubbleGrid,
  x: number,
  y: number,
  ceilingDrops = 0,
  preferredNeighbors?: HexCell[]
): HexCell | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  const rows = grid.length
  const evenCols = grid[0]?.length ?? EVEN_ROW_COLS
  const oddCols = grid[1]?.length ?? ODD_ROW_COLS

  if (preferredNeighbors && preferredNeighbors.length > 0) {
    let best: HexCell | null = null
    let bestDistSq = Infinity
    for (const n of preferredNeighbors) {
      if (!isValidCell(n.row, n.col, rows, evenCols, oddCols)) continue
      if (grid[n.row][n.col] !== null) continue
      const c = getCellCenter(n.row, n.col, ceilingDrops)
      const dx = c.x - x
      const dy = c.y - y
      const dSq = dx * dx + dy * dy
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        best = { row: n.row, col: n.col }
      }
    }
    if (best) return best
  }

  let best: HexCell | null = null
  let bestDistSq = Infinity
  for (let r = 0; r < rows; r++) {
    const cols = grid[r].length
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== null) continue
      const center = getCellCenter(r, c, ceilingDrops)
      const dx = center.x - x
      const dy = center.y - y
      const dSq = dx * dx + dy * dy
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        best = { row: r, col: c }
      }
    }
  }
  return best
}

export function traceShotPath(
  state: BubbleShooterState,
  angleRad: number,
  maxBounces = DEFAULT_MAX_BOUNCES
): TrajectoryResult {
  if (state.status !== 'playing' || !isValidAimAngle(angleRad)) {
    return { points: [], landingCell: null, bounces: 0, valid: false }
  }

  const ceilingLimitY = getCeilingY(state.ceilingDrops) + BUBBLE_RADIUS
  const leftWall = BUBBLE_RADIUS
  const rightWall = BOARD_WIDTH - BUBBLE_RADIUS
  const collisionSq = COLLISION_DISTANCE * COLLISION_DISTANCE

  let x = SHOOTER_ORIGIN.x
  let y = SHOOTER_ORIGIN.y
  let vx = Math.cos(angleRad) * RAY_STEP_PX
  let vy = Math.sin(angleRad) * RAY_STEP_PX
  let bounces = 0

  const points: Point[] = [{ x, y }]
  let hitBubble: HexCell | null = null
  let hitCeiling = false

  for (let step = 0; step < MAX_RAY_STEPS; step++) {
    let nx = x + vx
    let ny = y + vy

    // Wall reflection
    if (nx < leftWall) {
      const over = leftWall - nx
      nx = leftWall + over
      vx = Math.abs(vx)
      bounces++
      points.push({ x: leftWall, y: ny })
      if (bounces > maxBounces + 2) break
    } else if (nx > rightWall) {
      const over = nx - rightWall
      nx = rightWall - over
      vx = -Math.abs(vx)
      bounces++
      points.push({ x: rightWall, y: ny })
      if (bounces > maxBounces + 2) break
    }

    x = nx
    y = ny

    // Bubble collision check
    let collided: HexCell | null = null
    for (let r = 0; r < state.rows; r++) {
      const row = state.grid[r]
      for (let c = 0; c < row.length; c++) {
        if (row[c] === null) continue
        const center = getCellCenter(r, c, state.ceilingDrops)
        const dx = x - center.x
        const dy = y - center.y
        if (dx * dx + dy * dy <= collisionSq) {
          collided = { row: r, col: c }
          break
        }
      }
      if (collided) break
    }

    if (collided) {
      hitBubble = collided
      points.push({ x, y })
      break
    }

    // Ceiling collision check
    if (y <= ceilingLimitY) {
      y = ceilingLimitY
      hitCeiling = true
      points.push({ x, y })
      break
    }
  }

  if (!hitBubble && !hitCeiling) {
    points.push({ x, y })
  }

  let landingCell: HexCell | null = null
  if (hitBubble) {
    const neighbors = getHexNeighbors(
      hitBubble.row,
      hitBubble.col,
      state.rows,
      state.evenCols,
      state.oddCols
    )
    landingCell = findNearestEmptyCell(state.grid, x, y, state.ceilingDrops, neighbors)
  } else if (hitCeiling) {
    // Prefer row 0 cells along the ceiling contact X.
    const row0Cells: HexCell[] = []
    for (let c = 0; c < state.grid[0].length; c++) {
      row0Cells.push({ row: 0, col: c })
    }
    landingCell = findNearestEmptyCell(state.grid, x, y, state.ceilingDrops, row0Cells)
  } else {
    landingCell = findNearestEmptyCell(state.grid, x, y, state.ceilingDrops)
  }

  if (!landingCell) {
    return { points, landingCell: null, bounces, valid: false }
  }

  return { points, landingCell, bounces, valid: true }
}

export function findSameColorCluster(
  grid: BubbleGrid,
  startRow: number,
  startCol: number
): HexCell[] {
  const rows = grid.length
  const evenCols = grid[0]?.length ?? EVEN_ROW_COLS
  const oddCols = grid[1]?.length ?? ODD_ROW_COLS
  if (!isValidCell(startRow, startCol, rows, evenCols, oddCols)) return []
  const targetColor = grid[startRow][startCol]
  if (targetColor === null) return []

  const visited = new Set<string>()
  const queue: HexCell[] = [{ row: startRow, col: startCol }]
  visited.add(`${startRow},${startCol}`)
  const cluster: HexCell[] = []

  while (queue.length > 0) {
    const cur = queue.shift()!
    cluster.push(cur)
    const neighbors = getHexNeighbors(cur.row, cur.col, rows, evenCols, oddCols)
    for (const n of neighbors) {
      const key = `${n.row},${n.col}`
      if (visited.has(key)) continue
      if (grid[n.row][n.col] === targetColor) {
        visited.add(key)
        queue.push(n)
      }
    }
  }

  return cluster
}

export function findFloatingBubbles(grid: BubbleGrid): HexCell[] {
  const rows = grid.length
  if (rows === 0) return []
  const evenCols = grid[0]?.length ?? EVEN_ROW_COLS
  const oddCols = grid[1]?.length ?? ODD_ROW_COLS

  const anchored = new Set<string>()
  const queue: HexCell[] = []

  for (let c = 0; c < grid[0].length; c++) {
    if (grid[0][c] !== null) {
      anchored.add(`0,${c}`)
      queue.push({ row: 0, col: c })
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!
    const neighbors = getHexNeighbors(cur.row, cur.col, rows, evenCols, oddCols)
    for (const n of neighbors) {
      const key = `${n.row},${n.col}`
      if (anchored.has(key)) continue
      if (grid[n.row][n.col] !== null) {
        anchored.add(key)
        queue.push(n)
      }
    }
  }

  const floating: HexCell[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
        floating.push({ row: r, col: c })
      }
    }
  }
  return floating
}

export function evaluateBoardStatus(
  grid: BubbleGrid,
  ceilingDrops = 0,
  loseRow = LOSE_ROW
): GameStatus {
  let remaining = 0
  let maxEffectiveRow = -1
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null) {
        remaining++
        const effRow = r + ceilingDrops
        if (effRow > maxEffectiveRow) maxEffectiveRow = effRow
      }
    }
  }
  if (remaining === 0) return 'won'
  if (maxEffectiveRow >= loseRow) return 'lost'
  return 'playing'
}

export function shootBubble(
  state: BubbleShooterState,
  angleRad: number,
  rng?: () => number
): BubbleShooterState {
  if (state.status !== 'playing' || !isValidAimAngle(angleRad)) {
    return state
  }

  const trajectory = traceShotPath(state, angleRad)
  if (!trajectory.valid || !trajectory.landingCell) {
    return state
  }

  const landing = trajectory.landingCell
  if (
    !isValidCell(landing.row, landing.col, state.rows, state.evenCols, state.oddCols) ||
    state.grid[landing.row][landing.col] !== null
  ) {
    return state
  }

  const nextGrid = cloneGrid(state.grid)
  const shotColor = state.currentColor
  nextGrid[landing.row][landing.col] = shotColor

  const popped: Array<HexCell & { color: BubbleColor }> = []
  const dropped: Array<HexCell & { color: BubbleColor }> = []

  const cluster = findSameColorCluster(nextGrid, landing.row, landing.col)
  let nextCombo = 0
  let nextShotsWithoutPop = state.shotsWithoutPop
  let nextCeilingDrops = state.ceilingDrops
  let ceilingDropped = false
  let scoreGained = 0

  if (cluster.length >= MIN_MATCH_SIZE) {
    for (const cell of cluster) {
      const col = nextGrid[cell.row][cell.col]
      if (col !== null) {
        popped.push({ row: cell.row, col: cell.col, color: col })
        nextGrid[cell.row][cell.col] = null
      }
    }

    const floating = findFloatingBubbles(nextGrid)
    for (const cell of floating) {
      const col = nextGrid[cell.row][cell.col]
      if (col !== null) {
        dropped.push({ row: cell.row, col: cell.col, color: col })
        nextGrid[cell.row][cell.col] = null
      }
    }

    nextCombo = state.combo + 1
    nextShotsWithoutPop = 0
    const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 15 : 0
    scoreGained = popped.length * SCORE_PER_POP + dropped.length * SCORE_PER_DROP + comboBonus
  } else {
    nextCombo = 0
    nextShotsWithoutPop = state.shotsWithoutPop + 1
    if (state.ceilingDropShots > 0 && nextShotsWithoutPop >= state.ceilingDropShots) {
      nextCeilingDrops = state.ceilingDrops + 1
      nextShotsWithoutPop = 0
      ceilingDropped = true
    }
  }

  const status = evaluateBoardStatus(nextGrid, nextCeilingDrops, state.loseRow)
  const remainingColors = getRemainingColors(nextGrid)
  const fallbackPool: BubbleColor[] = remainingColors.length > 0 ? remainingColors : [shotColor]

  const nextCurrent =
    remainingColors.length > 0 && !remainingColors.includes(state.nextColor)
      ? pickColorFromPool(fallbackPool, rng)
      : state.nextColor
  const nextQueued = pickColorFromPool(fallbackPool, rng)

  const seq = (state.lastEvent?.seq ?? 0) + 1
  const event: ShotEvent = {
    seq,
    color: shotColor,
    angle: angleRad,
    path: trajectory.points,
    bounces: trajectory.bounces,
    landingCell: landing,
    popped,
    dropped,
    ceilingDropped,
    scoreGained,
    combo: nextCombo,
  }

  return {
    ...state,
    grid: nextGrid,
    ceilingDrops: nextCeilingDrops,
    shotsWithoutPop: nextShotsWithoutPop,
    currentColor: nextCurrent,
    nextColor: nextQueued,
    score: state.score + scoreGained,
    shots: state.shots + 1,
    combo: nextCombo,
    maxCombo: Math.max(state.maxCombo, nextCombo),
    poppedTotal: state.poppedTotal + popped.length,
    droppedTotal: state.droppedTotal + dropped.length,
    status,
    lastEvent: event,
  }
}

export function swapCurrentAndNext(state: BubbleShooterState): BubbleShooterState {
  if (state.status !== 'playing') return state
  if (state.currentColor === state.nextColor) return state
  return {
    ...state,
    currentColor: state.nextColor,
    nextColor: state.currentColor,
  }
}

export function restartGame(
  state: BubbleShooterState,
  rng?: () => number
): BubbleShooterState {
  return createGame({ level: state.level, rng })
}

export function setLevel(
  level: number,
  rng?: () => number
): BubbleShooterState {
  return createGame({ level, rng })
}
