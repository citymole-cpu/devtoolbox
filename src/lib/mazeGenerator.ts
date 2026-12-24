export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type MazeDifficulty = 'easy' | 'medium' | 'hard' | 'expert'

export type MazeAlgorithm = 'backtracker' | 'growing-tree' | 'prim'

export type MazeDirection = 'N' | 'E' | 'S' | 'W'

export type MazeErrorCode =
  | 'INVALID_DIMENSIONS'
  | 'INVALID_POINT'
  | 'INVALID_WALLS'
  | 'INVALID_JSON'
  | 'INVALID_MAZE'

export interface MazeCellCoord {
  row: number
  col: number
}

export interface MazeDifficultySpec {
  rows: number
  cols: number
  algorithm: MazeAlgorithm
  /** Probability [0, 1] of picking a random active cell (Prim-like branching) in growing-tree mode. */
  branchProbability: number
}

export interface MazeGrid {
  rows: number
  cols: number
  /** Row-major bitmask array of length rows * cols; a set bit indicates a closed wall. */
  walls: number[]
  start: MazeCellCoord
  end: MazeCellCoord
  algorithm: MazeAlgorithm
  branchProbability: number
}

export interface GenerateMazeOptions {
  difficulty?: MazeDifficulty
  rows?: number
  cols?: number
  algorithm?: MazeAlgorithm
  branchProbability?: number
  start?: MazeCellCoord
  end?: MazeCellCoord
  rng?: () => number
}

export interface GenerateMazeResult {
  ok: boolean
  maze?: MazeGrid
  errorCode?: MazeErrorCode
}

export interface MazeSolveResult {
  ok: boolean
  found: boolean
  path: MazeCellCoord[]
  steps: number
  visitedCount: number
  errorCode?: MazeErrorCode
}

export interface MazeValidationResult {
  ok: boolean
  isPerfect: boolean
  outerWallsIntact: boolean
  symmetricWalls: boolean
  connected: boolean
  openEdgeCount: number
  expectedEdgeCount: number
  reachableCount: number
  totalCells: number
  issues: string[]
}

export interface MazeStats {
  totalCells: number
  deadEndCount: number
  junctionCount: number
  corridorCount: number
  openEdgeCount: number
  branchRatio: number
  solutionSteps: number
}

export interface SerializeAsciiOptions {
  solution?: MazeCellCoord[]
  player?: MazeCellCoord
  markStartEnd?: boolean
}

export const WALL_N = 1
export const WALL_E = 2
export const WALL_S = 4
export const WALL_W = 8
export const WALL_ALL = WALL_N | WALL_E | WALL_S | WALL_W

export const MIN_MAZE_SIZE = 5
export const MAX_MAZE_SIZE = 51

export const SUPPORTED_DIFFICULTIES: MazeDifficulty[] = ['easy', 'medium', 'hard', 'expert']

export const SUPPORTED_ALGORITHMS: MazeAlgorithm[] = ['backtracker', 'growing-tree', 'prim']

export const ALL_DIRECTIONS: MazeDirection[] = ['N', 'E', 'S', 'W']

export const DIFFICULTY_SPECS: Record<MazeDifficulty, MazeDifficultySpec> = {
  easy: {
    rows: 11,
    cols: 11,
    algorithm: 'growing-tree',
    branchProbability: 0.55,
  },
  medium: {
    rows: 17,
    cols: 17,
    algorithm: 'growing-tree',
    branchProbability: 0.3,
  },
  hard: {
    rows: 25,
    cols: 25,
    algorithm: 'growing-tree',
    branchProbability: 0.12,
  },
  expert: {
    rows: 35,
    cols: 35,
    algorithm: 'backtracker',
    branchProbability: 0,
  },
}

const DIR_BIT: Record<MazeDirection, number> = {
  N: WALL_N,
  E: WALL_E,
  S: WALL_S,
  W: WALL_W,
}

const DIR_OPPOSITE: Record<MazeDirection, MazeDirection> = {
  N: 'S',
  E: 'W',
  S: 'N',
  W: 'E',
}

const DIR_DELTA: Record<MazeDirection, { dr: number; dc: number }> = {
  N: { dr: -1, dc: 0 },
  E: { dr: 0, dc: 1 },
  S: { dr: 1, dc: 0 },
  W: { dr: 0, dc: -1 },
}

export function dirBit(direction: MazeDirection): number {
  return DIR_BIT[direction]
}

export function oppositeDir(direction: MazeDirection): MazeDirection {
  return DIR_OPPOSITE[direction]
}

export function dirDelta(direction: MazeDirection): { dr: number; dc: number } {
  return DIR_DELTA[direction]
}

export function cellIndex(cols: number, row: number, col: number): number {
  return row * cols + col
}

export function cellKey(coord: MazeCellCoord): string {
  return `${coord.row},${coord.col}`
}

export function inBounds(rows: number, cols: number, row: number, col: number): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < rows &&
    col >= 0 &&
    col < cols
  )
}

export function isValidDirection(direction: unknown): direction is MazeDirection {
  return direction === 'N' || direction === 'E' || direction === 'S' || direction === 'W'
}

export function validateDimensions(
  rows: number,
  cols: number
): { ok: true; rows: number; cols: number } | { ok: false; errorCode: MazeErrorCode } {
  if (
    typeof rows !== 'number' ||
    typeof cols !== 'number' ||
    !Number.isFinite(rows) ||
    !Number.isFinite(cols) ||
    !Number.isInteger(rows) ||
    !Number.isInteger(cols) ||
    rows < MIN_MAZE_SIZE ||
    rows > MAX_MAZE_SIZE ||
    cols < MIN_MAZE_SIZE ||
    cols > MAX_MAZE_SIZE
  ) {
    return { ok: false, errorCode: 'INVALID_DIMENSIONS' }
  }
  return { ok: true, rows, cols }
}

function safeRngUnit(rng: () => number): number {
  const raw = rng()
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - Number.EPSILON
  return raw
}

function randomInt(rng: () => number, maxExclusive: number): number {
  if (maxExclusive <= 1) return 0
  return Math.floor(safeRngUnit(rng) * maxExclusive)
}

function clampBranchProbability(algorithm: MazeAlgorithm, value?: number): number {
  if (algorithm === 'backtracker') return 0
  if (algorithm === 'prim') return 1
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0.3
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

/**
 * Generates a perfect maze (spanning tree on the rectangular grid).
 * A spanning tree is always connected and acyclic, guaranteeing exactly one
 * simple path between any two cells (including start and end).
 * Uses an iterative growing-tree algorithm so large grids never overflow the stack.
 */
export function generateMaze(options: GenerateMazeOptions = {}): GenerateMazeResult {
  const difficulty: MazeDifficulty =
    options.difficulty && options.difficulty in DIFFICULTY_SPECS
      ? options.difficulty
      : 'medium'
  const spec = DIFFICULTY_SPECS[difficulty]

  const targetRows = options.rows !== undefined ? options.rows : spec.rows
  const targetCols = options.cols !== undefined ? options.cols : spec.cols
  const dimCheck = validateDimensions(targetRows, targetCols)
  if ('errorCode' in dimCheck) {
    return { ok: false, errorCode: dimCheck.errorCode }
  }

  const { rows, cols } = dimCheck
  const start: MazeCellCoord = options.start
    ? { row: options.start.row, col: options.start.col }
    : { row: 0, col: 0 }
  const end: MazeCellCoord = options.end
    ? { row: options.end.row, col: options.end.col }
    : { row: rows - 1, col: cols - 1 }

  if (!inBounds(rows, cols, start.row, start.col) || !inBounds(rows, cols, end.row, end.col)) {
    return { ok: false, errorCode: 'INVALID_POINT' }
  }
  if (start.row === end.row && start.col === end.col) {
    return { ok: false, errorCode: 'INVALID_POINT' }
  }

  const algorithm: MazeAlgorithm =
    options.algorithm && SUPPORTED_ALGORITHMS.includes(options.algorithm)
      ? options.algorithm
      : spec.algorithm
  const branchProbability = clampBranchProbability(
    algorithm,
    options.branchProbability !== undefined ? options.branchProbability : spec.branchProbability
  )
  const rng = options.rng ?? Math.random

  const total = rows * cols
  const walls = new Array<number>(total).fill(WALL_ALL)
  const visited = new Uint8Array(total)

  // Start growing tree from a deterministic/random seed cell.
  const startIdx = cellIndex(cols, start.row, start.col)
  visited[startIdx] = 1
  const active: number[] = [startIdx]
  const neighbors: { idx: number; dir: MazeDirection }[] = []

  while (active.length > 0) {
    let pickPos: number
    if (branchProbability <= 0) {
      pickPos = active.length - 1
    } else if (branchProbability >= 1) {
      pickPos = randomInt(rng, active.length)
    } else {
      pickPos =
        safeRngUnit(rng) < branchProbability
          ? randomInt(rng, active.length)
          : active.length - 1
    }

    const currentIdx = active[pickPos]
    const r = Math.floor(currentIdx / cols)
    const c = currentIdx - r * cols

    neighbors.length = 0
    if (r > 0) {
      const ni = currentIdx - cols
      if (!visited[ni]) neighbors.push({ idx: ni, dir: 'N' })
    }
    if (c + 1 < cols) {
      const ni = currentIdx + 1
      if (!visited[ni]) neighbors.push({ idx: ni, dir: 'E' })
    }
    if (r + 1 < rows) {
      const ni = currentIdx + cols
      if (!visited[ni]) neighbors.push({ idx: ni, dir: 'S' })
    }
    if (c > 0) {
      const ni = currentIdx - 1
      if (!visited[ni]) neighbors.push({ idx: ni, dir: 'W' })
    }

    if (neighbors.length === 0) {
      // O(1) swap-pop for non-tail removals; pop directly when tail (DFS hot path).
      const last = active.length - 1
      if (pickPos !== last) {
        active[pickPos] = active[last]
      }
      active.pop()
      continue
    }

    const chosen =
      neighbors.length === 1 ? neighbors[0] : neighbors[randomInt(rng, neighbors.length)]
    const bit = DIR_BIT[chosen.dir]
    const oppBit = DIR_BIT[DIR_OPPOSITE[chosen.dir]]
    walls[currentIdx] &= ~bit
    walls[chosen.idx] &= ~oppBit
    visited[chosen.idx] = 1
    active.push(chosen.idx)
  }

  return {
    ok: true,
    maze: {
      rows,
      cols,
      walls,
      start,
      end,
      algorithm,
      branchProbability,
    },
  }
}

function hasBasicMazeShape(maze: MazeGrid | null | undefined): maze is MazeGrid {
  if (!maze || typeof maze !== 'object') return false
  if (!validateDimensions(maze.rows, maze.cols).ok) return false
  if (!Array.isArray(maze.walls) || maze.walls.length !== maze.rows * maze.cols) return false
  if (!maze.start || !maze.end) return false
  if (!inBounds(maze.rows, maze.cols, maze.start.row, maze.start.col)) return false
  if (!inBounds(maze.rows, maze.cols, maze.end.row, maze.end.col)) return false
  return true
}

export function canMove(
  maze: MazeGrid,
  from: MazeCellCoord,
  direction: MazeDirection
): boolean {
  if (!hasBasicMazeShape(maze) || !from || !isValidDirection(direction)) return false
  if (!inBounds(maze.rows, maze.cols, from.row, from.col)) return false

  const idx = cellIndex(maze.cols, from.row, from.col)
  if ((maze.walls[idx] & DIR_BIT[direction]) !== 0) return false

  const { dr, dc } = DIR_DELTA[direction]
  const nr = from.row + dr
  const nc = from.col + dc
  if (!inBounds(maze.rows, maze.cols, nr, nc)) return false

  // Also ensure the opposite wall on the neighbor cell is open for strict safety.
  const nIdx = cellIndex(maze.cols, nr, nc)
  return (maze.walls[nIdx] & DIR_BIT[DIR_OPPOSITE[direction]]) === 0
}

export function movePlayer(
  maze: MazeGrid,
  from: MazeCellCoord,
  direction: MazeDirection
): { coord: MazeCellCoord; moved: boolean } {
  if (!canMove(maze, from, direction)) {
    return {
      coord: from ? { row: from.row, col: from.col } : { row: 0, col: 0 },
      moved: false,
    }
  }
  const { dr, dc } = DIR_DELTA[direction]
  return {
    coord: { row: from.row + dr, col: from.col + dc },
    moved: true,
  }
}

/**
 * Pure BFS solver. On a perfect maze the shortest path equals the unique simple path.
 */
export function solveMaze(
  maze: MazeGrid,
  start?: MazeCellCoord,
  end?: MazeCellCoord
): MazeSolveResult {
  if (!hasBasicMazeShape(maze)) {
    return { ok: false, found: false, path: [], steps: 0, visitedCount: 0, errorCode: 'INVALID_MAZE' }
  }

  const s = start ?? maze.start
  const e = end ?? maze.end
  if (!inBounds(maze.rows, maze.cols, s.row, s.col) || !inBounds(maze.rows, maze.cols, e.row, e.col)) {
    return { ok: false, found: false, path: [], steps: 0, visitedCount: 0, errorCode: 'INVALID_POINT' }
  }

  const { rows, cols, walls } = maze
  const total = rows * cols
  const startIdx = cellIndex(cols, s.row, s.col)
  const endIdx = cellIndex(cols, e.row, e.col)

  if (startIdx === endIdx) {
    return {
      ok: true,
      found: true,
      path: [{ row: s.row, col: s.col }],
      steps: 0,
      visitedCount: 1,
    }
  }

  const visited = new Uint8Array(total)
  const parent = new Int32Array(total)
  parent.fill(-1)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0

  visited[startIdx] = 1
  queue[tail++] = startIdx
  let found = false

  while (head < tail) {
    const curr = queue[head++]
    if (curr === endIdx) {
      found = true
      break
    }
    const r = Math.floor(curr / cols)
    const c = curr - r * cols
    const mask = walls[curr]

    if (r > 0 && (mask & WALL_N) === 0) {
      const ni = curr - cols
      if (!visited[ni] && (walls[ni] & WALL_S) === 0) {
        visited[ni] = 1
        parent[ni] = curr
        queue[tail++] = ni
      }
    }
    if (c + 1 < cols && (mask & WALL_E) === 0) {
      const ni = curr + 1
      if (!visited[ni] && (walls[ni] & WALL_W) === 0) {
        visited[ni] = 1
        parent[ni] = curr
        queue[tail++] = ni
      }
    }
    if (r + 1 < rows && (mask & WALL_S) === 0) {
      const ni = curr + cols
      if (!visited[ni] && (walls[ni] & WALL_N) === 0) {
        visited[ni] = 1
        parent[ni] = curr
        queue[tail++] = ni
      }
    }
    if (c > 0 && (mask & WALL_W) === 0) {
      const ni = curr - 1
      if (!visited[ni] && (walls[ni] & WALL_E) === 0) {
        visited[ni] = 1
        parent[ni] = curr
        queue[tail++] = ni
      }
    }
  }

  if (!found) {
    return { ok: true, found: false, path: [], steps: 0, visitedCount: tail }
  }

  const pathIndices: number[] = []
  let curr = endIdx
  while (curr !== -1) {
    pathIndices.push(curr)
    curr = parent[curr]
  }
  pathIndices.reverse()

  const path = pathIndices.map(idx => {
    const row = Math.floor(idx / cols)
    return { row, col: idx - row * cols }
  })

  return {
    ok: true,
    found: true,
    path,
    steps: path.length - 1,
    visitedCount: tail,
  }
}

/**
 * Validates wall integrity, outer border closure, wall symmetry, full connectivity,
 * and spanning-tree perfection (openEdgeCount === totalCells - 1).
 * A perfect maze always guarantees exactly one simple path between any two cells.
 */
export function validateMaze(maze: MazeGrid): MazeValidationResult {
  const issues: string[] = []
  if (!hasBasicMazeShape(maze)) {
    return {
      ok: false,
      isPerfect: false,
      outerWallsIntact: false,
      symmetricWalls: false,
      connected: false,
      openEdgeCount: 0,
      expectedEdgeCount: 0,
      reachableCount: 0,
      totalCells: 0,
      issues: ['Invalid maze dimensions, walls array, or start/end coordinates'],
    }
  }

  const { rows, cols, walls } = maze
  const totalCells = rows * cols
  const expectedEdgeCount = totalCells - 1

  let outerWallsIntact = true
  let symmetricWalls = true
  let openEdgeCount = 0

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = cellIndex(cols, r, c)
      const mask = walls[idx]
      if (!Number.isInteger(mask) || mask < 0 || mask > WALL_ALL) {
        issues.push(`Invalid wall bitmask at (${r},${c}): ${mask}`)
        symmetricWalls = false
        continue
      }

      if (r === 0 && (mask & WALL_N) === 0) outerWallsIntact = false
      if (r === rows - 1 && (mask & WALL_S) === 0) outerWallsIntact = false
      if (c === 0 && (mask & WALL_W) === 0) outerWallsIntact = false
      if (c === cols - 1 && (mask & WALL_E) === 0) outerWallsIntact = false

      if (c + 1 < cols) {
        const eastOpen = (mask & WALL_E) === 0
        const neighborWestOpen = (walls[idx + 1] & WALL_W) === 0
        if (eastOpen !== neighborWestOpen) {
          symmetricWalls = false
        } else if (eastOpen) {
          openEdgeCount++
        }
      }

      if (r + 1 < rows) {
        const southOpen = (mask & WALL_S) === 0
        const neighborNorthOpen = (walls[idx + cols] & WALL_N) === 0
        if (southOpen !== neighborNorthOpen) {
          symmetricWalls = false
        } else if (southOpen) {
          openEdgeCount++
        }
      }
    }
  }

  if (!outerWallsIntact) issues.push('Outer boundary wall is broken')
  if (!symmetricWalls) issues.push('Adjacent cells have asymmetric walls')

  const visited = new Uint8Array(totalCells)
  const queue = new Int32Array(totalCells)
  let head = 0
  let tail = 0
  const startIdx = cellIndex(cols, maze.start.row, maze.start.col)
  visited[startIdx] = 1
  queue[tail++] = startIdx

  while (head < tail) {
    const curr = queue[head++]
    const r = Math.floor(curr / cols)
    const c = curr - r * cols
    const mask = walls[curr]

    if (r > 0 && (mask & WALL_N) === 0) {
      const ni = curr - cols
      if (!visited[ni] && (walls[ni] & WALL_S) === 0) {
        visited[ni] = 1
        queue[tail++] = ni
      }
    }
    if (c + 1 < cols && (mask & WALL_E) === 0) {
      const ni = curr + 1
      if (!visited[ni] && (walls[ni] & WALL_W) === 0) {
        visited[ni] = 1
        queue[tail++] = ni
      }
    }
    if (r + 1 < rows && (mask & WALL_S) === 0) {
      const ni = curr + cols
      if (!visited[ni] && (walls[ni] & WALL_N) === 0) {
        visited[ni] = 1
        queue[tail++] = ni
      }
    }
    if (c > 0 && (mask & WALL_W) === 0) {
      const ni = curr - 1
      if (!visited[ni] && (walls[ni] & WALL_E) === 0) {
        visited[ni] = 1
        queue[tail++] = ni
      }
    }
  }

  const reachableCount = tail
  const connected = reachableCount === totalCells
  if (!connected) {
    issues.push(`Only ${reachableCount}/${totalCells} cells are reachable from start`)
  }

  const isPerfect =
    outerWallsIntact &&
    symmetricWalls &&
    connected &&
    openEdgeCount === expectedEdgeCount &&
    issues.length === 0

  if (!isPerfect && connected && symmetricWalls && outerWallsIntact) {
    issues.push(`Open edge count ${openEdgeCount} !== expected tree edges ${expectedEdgeCount}`)
  }

  return {
    ok: outerWallsIntact && symmetricWalls && connected && issues.length === 0,
    isPerfect,
    outerWallsIntact,
    symmetricWalls,
    connected,
    openEdgeCount,
    expectedEdgeCount,
    reachableCount,
    totalCells,
    issues,
  }
}

/**
 * Counts simple paths between start and end up to `limit` using iterative backtracking DFS.
 * Intended for verification and testing (use validateMaze for O(V) tree uniqueness on huge mazes).
 */
export function countSimplePaths(
  maze: MazeGrid,
  start?: MazeCellCoord,
  end?: MazeCellCoord,
  limit = 2
): number {
  if (!hasBasicMazeShape(maze) || limit <= 0) return 0
  const s = start ?? maze.start
  const e = end ?? maze.end
  if (!inBounds(maze.rows, maze.cols, s.row, s.col) || !inBounds(maze.rows, maze.cols, e.row, e.col)) {
    return 0
  }

  const { rows, cols, walls } = maze
  const startIdx = cellIndex(cols, s.row, s.col)
  const endIdx = cellIndex(cols, e.row, e.col)
  if (startIdx === endIdx) return 1

  const visited = new Uint8Array(rows * cols)
  const stackNode: number[] = [startIdx]
  const stackNextDir: number[] = [0]
  visited[startIdx] = 1
  let count = 0

  while (stackNode.length > 0) {
    const depth = stackNode.length - 1
    const curr = stackNode[depth]
    const dirIdx = stackNextDir[depth]

    if (dirIdx >= 4) {
      visited[curr] = 0
      stackNode.pop()
      stackNextDir.pop()
      continue
    }

    stackNextDir[depth] = dirIdx + 1
    const dir = ALL_DIRECTIONS[dirIdx]
    const r = Math.floor(curr / cols)
    const c = curr - r * cols
    const { dr, dc } = DIR_DELTA[dir]
    const nr = r + dr
    const nc = c + dc

    if ((walls[curr] & DIR_BIT[dir]) !== 0) continue
    if (!inBounds(rows, cols, nr, nc)) continue
    const ni = cellIndex(cols, nr, nc)
    if ((walls[ni] & DIR_BIT[DIR_OPPOSITE[dir]]) !== 0) continue
    if (visited[ni]) continue

    if (ni === endIdx) {
      count++
      if (count >= limit) return count
      continue
    }

    visited[ni] = 1
    stackNode.push(ni)
    stackNextDir.push(0)
  }

  return count
}

export function computeMazeStats(maze: MazeGrid, solution?: MazeCellCoord[]): MazeStats {
  if (!hasBasicMazeShape(maze)) {
    return {
      totalCells: 0,
      deadEndCount: 0,
      junctionCount: 0,
      corridorCount: 0,
      openEdgeCount: 0,
      branchRatio: 0,
      solutionSteps: 0,
    }
  }

  const { rows, cols, walls } = maze
  const totalCells = rows * cols
  let deadEndCount = 0
  let junctionCount = 0
  let corridorCount = 0
  let degreeSum = 0

  for (let i = 0; i < totalCells; i++) {
    const mask = walls[i]
    let openCount = 0
    if ((mask & WALL_N) === 0) openCount++
    if ((mask & WALL_E) === 0) openCount++
    if ((mask & WALL_S) === 0) openCount++
    if ((mask & WALL_W) === 0) openCount++
    degreeSum += openCount
    if (openCount === 1) deadEndCount++
    else if (openCount === 2) corridorCount++
    else if (openCount >= 3) junctionCount++
  }

  const resolvedSolution = solution ?? solveMaze(maze).path
  const solutionSteps = resolvedSolution.length > 0 ? resolvedSolution.length - 1 : 0

  return {
    totalCells,
    deadEndCount,
    junctionCount,
    corridorCount,
    openEdgeCount: Math.floor(degreeSum / 2),
    branchRatio: totalCells > 0 ? Number((junctionCount / totalCells).toFixed(4)) : 0,
    solutionSteps,
  }
}

export function serializeMazeAscii(
  maze: MazeGrid,
  options: SerializeAsciiOptions = {}
): string {
  if (!hasBasicMazeShape(maze)) return ''

  const { rows, cols, walls, start, end } = maze
  const markStartEnd = options.markStartEnd !== false
  const solutionSet = new Set<string>()
  if (options.solution) {
    for (const pt of options.solution) {
      solutionSet.add(cellKey(pt))
    }
  }
  const playerKey = options.player ? cellKey(options.player) : null

  const lines: string[] = []

  // Top border
  let top = ''
  for (let c = 0; c < cols; c++) {
    top += '+' + ((walls[cellIndex(cols, 0, c)] & WALL_N) !== 0 ? '---' : '   ')
  }
  top += '+'
  lines.push(top)

  for (let r = 0; r < rows; r++) {
    let mid = ''
    let bot = ''

    for (let c = 0; c < cols; c++) {
      const idx = cellIndex(cols, r, c)
      const mask = walls[idx]
      const key = `${r},${c}`
      const isStart = r === start.row && c === start.col
      const isEnd = r === end.row && c === end.col

      // Leave visual entrance gap on the left of start cell when markStartEnd is true.
      const leftClosed = (mask & WALL_W) !== 0
      if (c === 0 && isStart && markStartEnd) {
        mid += ' '
      } else {
        mid += leftClosed ? '|' : ' '
      }

      let cellChar = ' '
      if (playerKey === key) cellChar = '@'
      else if (markStartEnd && isStart) cellChar = 'S'
      else if (markStartEnd && isEnd) cellChar = 'E'
      else if (solutionSet.has(key)) cellChar = '*'

      mid += ` ${cellChar} `
      bot += '+' + ((mask & WALL_S) !== 0 ? '---' : '   ')
    }

    const lastMask = walls[cellIndex(cols, r, cols - 1)]
    const isEndRight = r === end.row && cols - 1 === end.col
    if (isEndRight && markStartEnd) {
      mid += ' '
    } else {
      mid += (lastMask & WALL_E) !== 0 ? '|' : ' '
    }
    bot += '+'

    lines.push(mid)
    lines.push(bot)
  }

  return lines.join('\n')
}

export function serializeMazeJson(maze: MazeGrid): string {
  if (!hasBasicMazeShape(maze)) return ''
  return JSON.stringify({
    version: 1,
    rows: maze.rows,
    cols: maze.cols,
    start: maze.start,
    end: maze.end,
    algorithm: maze.algorithm,
    branchProbability: maze.branchProbability,
    walls: maze.walls,
  })
}

export function parseMazeJson(raw: string): GenerateMazeResult {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, errorCode: 'INVALID_JSON' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, errorCode: 'INVALID_JSON' }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, errorCode: 'INVALID_MAZE' }
  }

  const obj = parsed as Partial<MazeGrid>
  const candidate: MazeGrid = {
    rows: obj.rows as number,
    cols: obj.cols as number,
    walls: obj.walls as number[],
    start: obj.start as MazeCellCoord,
    end: obj.end as MazeCellCoord,
    algorithm:
      obj.algorithm && SUPPORTED_ALGORITHMS.includes(obj.algorithm)
        ? obj.algorithm
        : 'growing-tree',
    branchProbability:
      typeof obj.branchProbability === 'number' && Number.isFinite(obj.branchProbability)
        ? Math.max(0, Math.min(1, obj.branchProbability))
        : 0.3,
  }

  const check = validateMaze(candidate)
  if (!check.ok) {
    return { ok: false, errorCode: 'INVALID_MAZE' }
  }

  return { ok: true, maze: candidate }
}
