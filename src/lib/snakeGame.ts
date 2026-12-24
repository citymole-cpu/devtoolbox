export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Direction = 'up' | 'down' | 'left' | 'right'

export type SnakeSpeedId = 'slow' | 'normal' | 'fast' | 'turbo'

export type SnakeGameStatus = 'ready' | 'playing' | 'paused' | 'over' | 'won'

export type CollisionReason = 'wall' | 'self' | null

export interface GridPoint {
  row: number
  col: number
}

export interface SpeedConfig {
  id: SnakeSpeedId
  tickMs: number
  pointsPerFood: number
}

export interface SnakeGameState {
  rows: number
  cols: number
  snake: GridPoint[]
  direction: Direction
  directionQueue: Direction[]
  food: GridPoint | null
  score: number
  bestScore: number
  foodsEaten: number
  speed: SnakeSpeedId
  status: SnakeGameStatus
  collisionReason: CollisionReason
  ticks: number
}

export interface SnakeGameOptions {
  rows?: number
  cols?: number
  speed?: SnakeSpeedId
  bestScore?: number
  initialLength?: number
  rng?: () => number
}

export interface SnakeStepResult {
  state: SnakeGameState
  moved: boolean
  ateFood: boolean
  collided: boolean
  collisionReason: CollisionReason
  won: boolean
}

export const DEFAULT_GRID_ROWS = 20
export const DEFAULT_GRID_COLS = 20
export const MIN_GRID_SIZE = 6
export const MAX_GRID_SIZE = 40
export const DEFAULT_INITIAL_LENGTH = 3
export const DEFAULT_SPEED: SnakeSpeedId = 'normal'
export const MAX_DIRECTION_QUEUE = 2
export const POINTS_PER_FOOD = 10

export const SUPPORTED_DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right']

export const SPEED_CONFIGS: Readonly<Record<SnakeSpeedId, SpeedConfig>> = {
  slow: { id: 'slow', tickMs: 210, pointsPerFood: POINTS_PER_FOOD },
  normal: { id: 'normal', tickMs: 135, pointsPerFood: POINTS_PER_FOOD },
  fast: { id: 'fast', tickMs: 88, pointsPerFood: POINTS_PER_FOOD },
  turbo: { id: 'turbo', tickMs: 58, pointsPerFood: POINTS_PER_FOOD },
}

export const SPEED_ORDER: readonly SnakeSpeedId[] = ['slow', 'normal', 'fast', 'turbo']

const DIRECTION_DELTAS: Readonly<Record<Direction, GridPoint>> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
}

const OPPOSITE_DIRECTIONS: Readonly<Record<Direction, Direction>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
}

/**
 * Default cryptographically-backed RNG returning a float in [0, 1).
 * Falls back to Math.random if Web Crypto is unavailable.
 */
export function defaultRng(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    cryptoObj.getRandomValues(buf)
    return buf[0] / 0x100000000
  }
  return Math.random()
}

/**
 * Deterministic Mulberry32 PRNG for reproducible tests and replays.
 */
export function createSeededRng(seed: number): () => number {
  let state = Number.isFinite(seed) ? seed >>> 0 : 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function isValidDirection(value: unknown): value is Direction {
  return value === 'up' || value === 'down' || value === 'left' || value === 'right'
}

export function isValidSpeed(value: unknown): value is SnakeSpeedId {
  return value === 'slow' || value === 'normal' || value === 'fast' || value === 'turbo'
}

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return OPPOSITE_DIRECTIONS[a] === b
}

export function normalizeGridDimension(value: unknown, fallback = DEFAULT_GRID_ROWS): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  const rounded = Math.floor(value)
  if (rounded < MIN_GRID_SIZE) return MIN_GRID_SIZE
  if (rounded > MAX_GRID_SIZE) return MAX_GRID_SIZE
  return rounded
}

export function normalizeSpeed(value: unknown, fallback: SnakeSpeedId = DEFAULT_SPEED): SnakeSpeedId {
  return isValidSpeed(value) ? value : fallback
}

export function getSpeedConfig(speed: unknown): SpeedConfig {
  return SPEED_CONFIGS[normalizeSpeed(speed)]
}

function normalizeRngSample(rng?: () => number): number {
  let raw = 0
  try {
    raw = typeof rng === 'function' ? rng() : defaultRng()
  } catch {
    raw = 0
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 1 - Number.EPSILON
  return raw
}

function normalizeBestScore(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0
  return Math.floor(value)
}

export function isSamePoint(a: GridPoint, b: GridPoint): boolean {
  return a.row === b.row && a.col === b.col
}

export function isPointInsideGrid(point: GridPoint, rows: number, cols: number): boolean {
  return (
    Number.isInteger(point.row) &&
    Number.isInteger(point.col) &&
    point.row >= 0 &&
    point.row < rows &&
    point.col >= 0 &&
    point.col < cols
  )
}

export function pointKey(point: GridPoint): string {
  return `${point.row},${point.col}`
}

export function createInitialSnake(rows: number, cols: number, initialLength = DEFAULT_INITIAL_LENGTH): GridPoint[] {
  const safeRows = normalizeGridDimension(rows, DEFAULT_GRID_ROWS)
  const safeCols = normalizeGridDimension(cols, DEFAULT_GRID_COLS)
  const rawLen = typeof initialLength === 'number' && Number.isFinite(initialLength)
    ? Math.floor(initialLength)
    : DEFAULT_INITIAL_LENGTH
  const maxLen = Math.max(1, Math.min(safeCols - 2, Math.floor(safeCols / 2) + 1))
  const length = Math.max(1, Math.min(rawLen, maxLen))

  const centerRow = Math.floor(safeRows / 2)
  const headCol = Math.min(safeCols - 2, Math.floor(safeCols / 2))

  const snake: GridPoint[] = []
  for (let i = 0; i < length; i++) {
    snake.push({ row: centerRow, col: headCol - i })
  }
  return snake
}

/**
 * Returns all unoccupied grid cells for the given snake and board dimensions.
 */
export function getEmptyCells(snake: readonly GridPoint[], rows: number, cols: number): GridPoint[] {
  const safeRows = normalizeGridDimension(rows, DEFAULT_GRID_ROWS)
  const safeCols = normalizeGridDimension(cols, DEFAULT_GRID_COLS)
  const occupied = new Set<string>()
  for (const seg of snake) {
    if (isPointInsideGrid(seg, safeRows, safeCols)) {
      occupied.add(pointKey(seg))
    }
  }
  const empty: GridPoint[] = []
  for (let r = 0; r < safeRows; r++) {
    for (let c = 0; c < safeCols; c++) {
      if (!occupied.has(`${r},${c}`)) {
        empty.push({ row: r, col: c })
      }
    }
  }
  return empty
}

/**
 * Spawns food on a random empty cell guaranteed not to overlap the snake body.
 * Returns null if the board is completely full.
 */
export function spawnFood(
  snake: readonly GridPoint[],
  rows: number,
  cols: number,
  rng?: () => number,
): GridPoint | null {
  const empty = getEmptyCells(snake, rows, cols)
  if (empty.length === 0) return null
  const sample = normalizeRngSample(rng)
  const index = Math.floor(sample * empty.length)
  return empty[Math.min(index, empty.length - 1)]
}

/**
 * Creates a fresh SnakeGameState in 'ready' status.
 */
export function createGame(options: SnakeGameOptions = {}): SnakeGameState {
  const rows = normalizeGridDimension(options.rows, DEFAULT_GRID_ROWS)
  const cols = normalizeGridDimension(options.cols, DEFAULT_GRID_COLS)
  const speed = normalizeSpeed(options.speed, DEFAULT_SPEED)
  const bestScore = normalizeBestScore(options.bestScore)
  const snake = createInitialSnake(rows, cols, options.initialLength)
  const food = spawnFood(snake, rows, cols, options.rng)

  return {
    rows,
    cols,
    snake,
    direction: 'right',
    directionQueue: [],
    food,
    score: 0,
    bestScore,
    foodsEaten: 0,
    speed,
    status: 'ready',
    collisionReason: null,
    ticks: 0,
  }
}

export function cloneSnake(snake: readonly GridPoint[]): GridPoint[] {
  return snake.map(seg => ({ row: seg.row, col: seg.col }))
}

export function startGame(state: SnakeGameState): SnakeGameState {
  if (!state || state.status === 'playing') return state
  if (state.status === 'ready' || state.status === 'paused') {
    return {
      ...state,
      status: 'playing',
    }
  }
  return state
}

export function pauseGame(state: SnakeGameState): SnakeGameState {
  if (!state || state.status !== 'playing') return state
  return {
    ...state,
    status: 'paused',
  }
}

export function resumeGame(state: SnakeGameState): SnakeGameState {
  if (!state || state.status !== 'paused') return state
  return {
    ...state,
    status: 'playing',
  }
}

export function togglePause(state: SnakeGameState): SnakeGameState {
  if (!state) return state
  if (state.status === 'playing') return pauseGame(state)
  if (state.status === 'paused' || state.status === 'ready') return startGame(state)
  return state
}

export function restartGame(
  state: SnakeGameState,
  options: SnakeGameOptions = {},
): SnakeGameState {
  const baseRows = state ? state.rows : DEFAULT_GRID_ROWS
  const baseCols = state ? state.cols : DEFAULT_GRID_COLS
  const baseSpeed = state ? state.speed : DEFAULT_SPEED
  const baseBest = state ? Math.max(state.bestScore, state.score) : 0
  const incomingBest = normalizeBestScore(options.bestScore)

  const next = createGame({
    rows: options.rows ?? baseRows,
    cols: options.cols ?? baseCols,
    speed: options.speed ?? baseSpeed,
    bestScore: Math.max(baseBest, incomingBest),
    initialLength: options.initialLength,
    rng: options.rng,
  })
  return {
    ...next,
    status: 'playing',
  }
}

export function setSpeed(state: SnakeGameState, speed: unknown): SnakeGameState {
  if (!state || !isValidSpeed(speed) || state.speed === speed) return state
  return {
    ...state,
    speed,
  }
}

/**
 * Queues a direction change, preventing 180-degree instant reversals and ignoring invalid inputs.
 * Supports buffering up to MAX_DIRECTION_QUEUE turns so rapid corner presses feel responsive.
 */
export function queueDirection(state: SnakeGameState, nextDir: unknown): SnakeGameState {
  if (!state || !isValidDirection(nextDir)) return state
  if (state.status === 'over' || state.status === 'won') return state

  const queue = state.directionQueue
  const referenceDir = queue.length > 0 ? queue[queue.length - 1] : state.direction

  if (nextDir === referenceDir || isOppositeDirection(referenceDir, nextDir)) {
    return state
  }

  // If the game hasn't started yet, update facing direction directly without queuing.
  if (state.status === 'ready') {
    if (isOppositeDirection(state.direction, nextDir)) return state
    return {
      ...state,
      direction: nextDir,
      directionQueue: [],
    }
  }

  if (queue.length >= MAX_DIRECTION_QUEUE) {
    return state
  }

  return {
    ...state,
    directionQueue: [...queue, nextDir],
  }
}

export function getNextHead(head: GridPoint, direction: Direction): GridPoint {
  const delta = DIRECTION_DELTAS[direction]
  return {
    row: head.row + delta.row,
    col: head.col + delta.col,
  }
}

/**
 * Advances the simulation by one discrete tick.
 * Strictly pure: never mutates the input state or its snake array.
 */
export function stepGame(state: SnakeGameState, rng?: () => number): SnakeStepResult {
  if (!state || !Array.isArray(state.snake) || state.snake.length === 0) {
    return {
      state,
      moved: false,
      ateFood: false,
      collided: false,
      collisionReason: null,
      won: false,
    }
  }

  if (state.status !== 'playing') {
    return {
      state,
      moved: false,
      ateFood: false,
      collided: false,
      collisionReason: state.collisionReason,
      won: state.status === 'won',
    }
  }

  let nextDirection = state.direction
  let remainingQueue = state.directionQueue

  if (state.directionQueue.length > 0) {
    const candidate = state.directionQueue[0]
    remainingQueue = state.directionQueue.slice(1)
    if (isValidDirection(candidate) && !isOppositeDirection(state.direction, candidate)) {
      nextDirection = candidate
    }
  }

  const head = state.snake[0]
  const nextHead = getNextHead(head, nextDirection)

  // Wall collision
  if (!isPointInsideGrid(nextHead, state.rows, state.cols)) {
    const bestScore = Math.max(state.bestScore, state.score)
    return {
      state: {
        ...state,
        direction: nextDirection,
        directionQueue: [],
        bestScore,
        status: 'over',
        collisionReason: 'wall',
        ticks: state.ticks + 1,
      },
      moved: false,
      ateFood: false,
      collided: true,
      collisionReason: 'wall',
      won: false,
    }
  }

  const willEatFood = state.food !== null && isSamePoint(nextHead, state.food)

  // Self collision: when not eating, the tail vacates its cell on this tick.
  const collisionBody = willEatFood
    ? state.snake
    : state.snake.slice(0, state.snake.length - 1)

  if (collisionBody.some(seg => isSamePoint(seg, nextHead))) {
    const bestScore = Math.max(state.bestScore, state.score)
    return {
      state: {
        ...state,
        direction: nextDirection,
        directionQueue: [],
        bestScore,
        status: 'over',
        collisionReason: 'self',
        ticks: state.ticks + 1,
      },
      moved: false,
      ateFood: false,
      collided: true,
      collisionReason: 'self',
      won: false,
    }
  }

  const nextSnake: GridPoint[] = willEatFood
    ? [nextHead, ...cloneSnake(state.snake)]
    : [nextHead, ...cloneSnake(state.snake.slice(0, state.snake.length - 1))]

  if (willEatFood) {
    const points = getSpeedConfig(state.speed).pointsPerFood
    const nextScore = state.score + points
    const nextBest = Math.max(state.bestScore, nextScore)
    const nextFoods = state.foodsEaten + 1
    const nextFood = spawnFood(nextSnake, state.rows, state.cols, rng)
    const won = nextFood === null

    return {
      state: {
        ...state,
        snake: nextSnake,
        direction: nextDirection,
        directionQueue: won ? [] : remainingQueue,
        food: nextFood,
        score: nextScore,
        bestScore: nextBest,
        foodsEaten: nextFoods,
        status: won ? 'won' : 'playing',
        collisionReason: null,
        ticks: state.ticks + 1,
      },
      moved: true,
      ateFood: true,
      collided: false,
      collisionReason: null,
      won,
    }
  }

  return {
    state: {
      ...state,
      snake: nextSnake,
      direction: nextDirection,
      directionQueue: remainingQueue,
      ticks: state.ticks + 1,
    },
    moved: true,
    ateFood: false,
    collided: false,
    collisionReason: null,
    won: false,
  }
}

/**
 * Helper for keyboard events -> Direction mapping.
 */
export function mapKeyToDirection(key: unknown): Direction | null {
  if (typeof key !== 'string') return null
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up'
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down'
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left'
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right'
    default:
      return null
  }
}

/**
 * Computes swipe direction from pointer/touch delta. Returns null if shorter than threshold.
 */
export function resolveSwipeDirection(dx: number, dy: number, minDistance = 20): Direction | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null
  const threshold = Number.isFinite(minDistance) && minDistance > 0 ? minDistance : 20
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)
  if (Math.max(absX, absY) < threshold) return null
  if (absX >= absY) {
    return dx > 0 ? 'right' : 'left'
  }
  return dy > 0 ? 'down' : 'up'
}
