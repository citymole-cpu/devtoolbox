export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type Orientation = 'horizontal' | 'vertical'

export type ShipId = 'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer'

export interface ShipSpec {
  id: ShipId
  length: number
}

export interface Coord {
  row: number
  col: number
}

export interface PlacedShip {
  id: ShipId
  length: number
  row: number
  col: number
  orientation: Orientation
  cells: Coord[]
  hits: number
  sunk: boolean
}

export type CellShotState = 'unknown' | 'miss' | 'hit' | 'sunk'

export interface BoardData {
  size: number
  ships: PlacedShip[]
  shots: CellShotState[]
  shipMap: (ShipId | null)[]
}

export type PlayerSide = 'player' | 'enemy'

export type GamePhase = 'setup' | 'playing' | 'won' | 'lost'

export type AiDifficulty = 'easy' | 'normal'

export interface ShotRecord {
  turn: number
  shooter: PlayerSide
  coord: Coord
  result: 'miss' | 'hit' | 'sunk'
  shipId: ShipId | null
}

export type PlaceErrorCode =
  | 'INVALID_STATE'
  | 'NOT_SETUP'
  | 'INVALID_SHIP'
  | 'INVALID_COORD'
  | 'INVALID_ORIENTATION'
  | 'OUT_OF_BOUNDS'
  | 'OVERLAP'

export type FireErrorCode =
  | 'INVALID_STATE'
  | 'GAME_NOT_PLAYING'
  | 'WRONG_TURN'
  | 'INVALID_COORD'
  | 'ALREADY_SHOT'

export interface PlaceResult {
  valid: boolean
  errorCode?: PlaceErrorCode
  board: BoardData
}

export interface StatePlaceResult {
  valid: boolean
  errorCode?: PlaceErrorCode
  state: BattleshipState
}

export interface FireResult {
  valid: boolean
  errorCode?: FireErrorCode
  outcome?: 'miss' | 'hit' | 'sunk'
  shipId?: ShipId | null
  gameOver?: boolean
  winner?: PlayerSide | null
  state: BattleshipState
}

export interface BattleshipState {
  phase: GamePhase
  currentTurn: PlayerSide
  playerBoard: BoardData
  enemyBoard: BoardData
  difficulty: AiDifficulty
  turnCount: number
  playerShots: number
  playerHits: number
  enemyShots: number
  enemyHits: number
  lastPlayerShot: ShotRecord | null
  lastEnemyShot: ShotRecord | null
  history: ShotRecord[]
  winner: PlayerSide | null
}

export interface ScoreBoard {
  wins: number
  losses: number
}

export interface InitialStateOptions {
  difficulty?: AiDifficulty
  rng?: () => number
  autoPlacePlayer?: boolean
}

export type RngFn = () => number

export const BOARD_SIZE = 10
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE
export const COLUMN_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const

export const FLEET_SPEC: readonly ShipSpec[] = [
  { id: 'carrier', length: 5 },
  { id: 'battleship', length: 4 },
  { id: 'cruiser', length: 3 },
  { id: 'submarine', length: 3 },
  { id: 'destroyer', length: 2 },
] as const

export const TOTAL_SHIP_CELLS = FLEET_SPEC.reduce((sum, s) => sum + s.length, 0)

const SHIP_SPEC_MAP: ReadonlyMap<ShipId, ShipSpec> = new Map(
  FLEET_SPEC.map((spec) => [spec.id, spec]),
)

const ORTHOGONAL_DIRS: readonly Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
]

function sanitizeRng(rng: RngFn | undefined): () => number {
  const fn = typeof rng === 'function' ? rng : Math.random
  return () => {
    const raw = fn()
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
    if (raw <= 0) return 0
    if (raw >= 1) return 0.999999999
    return raw
  }
}

export function isValidShipId(id: unknown): id is ShipId {
  return typeof id === 'string' && SHIP_SPEC_MAP.has(id as ShipId)
}

export function getShipSpec(id: ShipId): ShipSpec | undefined {
  return SHIP_SPEC_MAP.get(id)
}

export function isValidOrientation(orientation: unknown): orientation is Orientation {
  return orientation === 'horizontal' || orientation === 'vertical'
}

export function isValidCoord(coord: unknown): coord is Coord {
  if (!coord || typeof coord !== 'object') return false
  const { row, col } = coord as { row: unknown; col: unknown }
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

export function coordToIndex(coord: Coord): number {
  return coord.row * BOARD_SIZE + coord.col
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
  if (!isValidCoord(coord)) return '?'
  return `${COLUMN_LABELS[coord.col]}${coord.row + 1}`
}

export function getShipCells(
  row: number,
  col: number,
  length: number,
  orientation: Orientation,
): Coord[] | null {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    !Number.isInteger(length) ||
    length < 1 ||
    length > BOARD_SIZE ||
    !isValidOrientation(orientation)
  ) {
    return null
  }
  const dr = orientation === 'vertical' ? 1 : 0
  const dc = orientation === 'horizontal' ? 1 : 0
  const endRow = row + dr * (length - 1)
  const endCol = col + dc * (length - 1)
  if (row < 0 || col < 0 || endRow >= BOARD_SIZE || endCol >= BOARD_SIZE) {
    return null
  }
  const cells: Coord[] = []
  for (let i = 0; i < length; i++) {
    cells.push({ row: row + dr * i, col: col + dc * i })
  }
  return cells
}

export function createEmptyBoard(): BoardData {
  return {
    size: BOARD_SIZE,
    ships: [],
    shots: Array<CellShotState>(CELL_COUNT).fill('unknown'),
    shipMap: Array<ShipId | null>(CELL_COUNT).fill(null),
  }
}

function cloneBoard(board: BoardData): BoardData {
  return {
    size: board.size,
    ships: board.ships.map((s) => ({
      ...s,
      cells: s.cells.map((c) => ({ ...c })),
    })),
    shots: board.shots.slice(),
    shipMap: board.shipMap.slice(),
  }
}

function isValidBoard(board: unknown): board is BoardData {
  if (!board || typeof board !== 'object') return false
  const b = board as BoardData
  return (
    b.size === BOARD_SIZE &&
    Array.isArray(b.ships) &&
    Array.isArray(b.shots) &&
    b.shots.length === CELL_COUNT &&
    Array.isArray(b.shipMap) &&
    b.shipMap.length === CELL_COUNT
  )
}

function isValidState(state: unknown): state is BattleshipState {
  if (!state || typeof state !== 'object') return false
  const s = state as BattleshipState
  return (
    (s.phase === 'setup' || s.phase === 'playing' || s.phase === 'won' || s.phase === 'lost') &&
    (s.currentTurn === 'player' || s.currentTurn === 'enemy') &&
    isValidBoard(s.playerBoard) &&
    isValidBoard(s.enemyBoard) &&
    Array.isArray(s.history)
  )
}

export function validateShipPlacement(
  board: BoardData,
  shipId: ShipId,
  row: number,
  col: number,
  orientation: Orientation,
  allowReplace = true,
): PlaceErrorCode | null {
  if (!isValidBoard(board)) return 'INVALID_STATE'
  if (!isValidShipId(shipId)) return 'INVALID_SHIP'
  if (
    typeof row !== 'number' ||
    typeof col !== 'number' ||
    !Number.isInteger(row) ||
    !Number.isInteger(col)
  ) {
    return 'INVALID_COORD'
  }
  if (!isValidOrientation(orientation)) return 'INVALID_ORIENTATION'

  const spec = SHIP_SPEC_MAP.get(shipId)!
  const cells = getShipCells(row, col, spec.length, orientation)
  if (!cells) return 'OUT_OF_BOUNDS'

  for (const cell of cells) {
    const occupant = board.shipMap[coordToIndex(cell)]
    if (occupant !== null && !(allowReplace && occupant === shipId)) {
      return 'OVERLAP'
    }
  }
  return null
}

export function canPlaceShip(
  board: BoardData,
  shipId: ShipId,
  row: number,
  col: number,
  orientation: Orientation,
  allowReplace = true,
): boolean {
  return validateShipPlacement(board, shipId, row, col, orientation, allowReplace) === null
}

export function removeShip(board: BoardData, shipId: ShipId): BoardData {
  if (!isValidBoard(board) || !isValidShipId(shipId)) return board
  if (!board.ships.some((s) => s.id === shipId)) return board

  const next = cloneBoard(board)
  next.ships = next.ships.filter((s) => s.id !== shipId)
  for (let i = 0; i < next.shipMap.length; i++) {
    if (next.shipMap[i] === shipId) {
      next.shipMap[i] = null
    }
  }
  return next
}

export function placeShip(
  board: BoardData,
  shipId: ShipId,
  row: number,
  col: number,
  orientation: Orientation,
  allowReplace = true,
): PlaceResult {
  const error = validateShipPlacement(board, shipId, row, col, orientation, allowReplace)
  if (error) {
    return { valid: false, errorCode: error, board }
  }
  const spec = SHIP_SPEC_MAP.get(shipId)!
  const cells = getShipCells(row, col, spec.length, orientation)!
  const base = allowReplace ? removeShip(board, shipId) : cloneBoard(board)
  const next = cloneBoard(base)

  const placed: PlacedShip = {
    id: shipId,
    length: spec.length,
    row,
    col,
    orientation,
    cells,
    hits: 0,
    sunk: false,
  }
  next.ships.push(placed)
  for (const cell of cells) {
    next.shipMap[coordToIndex(cell)] = shipId
  }
  return { valid: true, board: next }
}

export function isFleetComplete(board: BoardData): boolean {
  if (!isValidBoard(board)) return false
  if (board.ships.length !== FLEET_SPEC.length) return false
  const seen = new Set<ShipId>()
  let cellCount = 0
  for (const ship of board.ships) {
    if (!isValidShipId(ship.id) || seen.has(ship.id)) return false
    const spec = SHIP_SPEC_MAP.get(ship.id)!
    if (ship.length !== spec.length || ship.cells.length !== spec.length) return false
    seen.add(ship.id)
    cellCount += ship.cells.length
  }
  return cellCount === TOTAL_SHIP_CELLS
}

export function getShipById(board: BoardData, shipId: ShipId): PlacedShip | undefined {
  if (!isValidBoard(board)) return undefined
  return board.ships.find((s) => s.id === shipId)
}

export function getRemainingShipsCount(board: BoardData): number {
  if (!isValidBoard(board)) return 0
  return board.ships.filter((s) => !s.sunk).length
}

export function getSunkShipsCount(board: BoardData): number {
  if (!isValidBoard(board)) return 0
  return board.ships.filter((s) => s.sunk).length
}

export function createRandomFleetBoard(rng?: RngFn): BoardData {
  const rand = sanitizeRng(rng)
  let board = createEmptyBoard()

  for (const spec of FLEET_SPEC) {
    let placed = false
    for (let attempt = 0; attempt < 250; attempt++) {
      const orientation: Orientation = rand() < 0.5 ? 'horizontal' : 'vertical'
      const maxRow = orientation === 'vertical' ? BOARD_SIZE - spec.length : BOARD_SIZE - 1
      const maxCol = orientation === 'horizontal' ? BOARD_SIZE - spec.length : BOARD_SIZE - 1
      const row = Math.floor(rand() * (maxRow + 1))
      const col = Math.floor(rand() * (maxCol + 1))
      const result = placeShip(board, spec.id, row, col, orientation, false)
      if (result.valid) {
        board = result.board
        placed = true
        break
      }
    }
    if (!placed) {
      // Deterministic fallback so degenerate RNG can never loop or fail.
      for (const orientation of ['horizontal', 'vertical'] as const) {
        for (let r = 0; r < BOARD_SIZE && !placed; r++) {
          for (let c = 0; c < BOARD_SIZE && !placed; c++) {
            const result = placeShip(board, spec.id, r, c, orientation, false)
            if (result.valid) {
              board = result.board
              placed = true
            }
          }
        }
      }
    }
  }

  return board
}

export function createInitialState(options: InitialStateOptions = {}): BattleshipState {
  const difficulty: AiDifficulty = options.difficulty === 'easy' ? 'easy' : 'normal'
  const rng = sanitizeRng(options.rng)
  const autoPlacePlayer = options.autoPlacePlayer === true

  return {
    phase: 'setup',
    currentTurn: 'player',
    playerBoard: autoPlacePlayer ? createRandomFleetBoard(rng) : createEmptyBoard(),
    enemyBoard: createRandomFleetBoard(rng),
    difficulty,
    turnCount: 0,
    playerShots: 0,
    playerHits: 0,
    enemyShots: 0,
    enemyHits: 0,
    lastPlayerShot: null,
    lastEnemyShot: null,
    history: [],
    winner: null,
  }
}

export function setDifficulty(state: BattleshipState, difficulty: AiDifficulty): BattleshipState {
  if (!isValidState(state)) return state
  const nextDiff: AiDifficulty = difficulty === 'easy' ? 'easy' : 'normal'
  if (state.difficulty === nextDiff) return state
  return { ...state, difficulty: nextDiff }
}

export function placePlayerShip(
  state: BattleshipState,
  shipId: ShipId,
  row: number,
  col: number,
  orientation: Orientation,
): StatePlaceResult {
  if (!isValidState(state)) return { valid: false, errorCode: 'INVALID_STATE', state }
  if (state.phase !== 'setup') return { valid: false, errorCode: 'NOT_SETUP', state }
  const result = placeShip(state.playerBoard, shipId, row, col, orientation, true)
  if (!result.valid) {
    return { valid: false, errorCode: result.errorCode, state }
  }
  return {
    valid: true,
    state: { ...state, playerBoard: result.board },
  }
}

export function removePlayerShip(state: BattleshipState, shipId: ShipId): BattleshipState {
  if (!isValidState(state) || state.phase !== 'setup') return state
  const nextBoard = removeShip(state.playerBoard, shipId)
  if (nextBoard === state.playerBoard) return state
  return { ...state, playerBoard: nextBoard }
}

export function randomizePlayerFleet(state: BattleshipState, rng?: RngFn): BattleshipState {
  if (!isValidState(state) || state.phase !== 'setup') return state
  return { ...state, playerBoard: createRandomFleetBoard(rng) }
}

export function clearPlayerFleet(state: BattleshipState): BattleshipState {
  if (!isValidState(state) || state.phase !== 'setup') return state
  return { ...state, playerBoard: createEmptyBoard() }
}

export function startBattle(state: BattleshipState): {
  valid: boolean
  state: BattleshipState
} {
  if (!isValidState(state) || state.phase !== 'setup') {
    return { valid: false, state }
  }
  if (!isFleetComplete(state.playerBoard) || !isFleetComplete(state.enemyBoard)) {
    return { valid: false, state }
  }
  return {
    valid: true,
    state: {
      ...state,
      phase: 'playing',
      currentTurn: 'player',
      turnCount: 0,
      playerShots: 0,
      playerHits: 0,
      enemyShots: 0,
      enemyHits: 0,
      lastPlayerShot: null,
      lastEnemyShot: null,
      history: [],
      winner: null,
    },
  }
}

export function areAllShipsSunk(board: BoardData): boolean {
  if (!isValidBoard(board) || board.ships.length === 0) return false
  return board.ships.every((s) => s.sunk)
}

export function fireAt(state: BattleshipState, shooter: PlayerSide, coord: Coord): FireResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.phase !== 'playing') {
    return { valid: false, errorCode: 'GAME_NOT_PLAYING', state }
  }
  if (shooter !== 'player' && shooter !== 'enemy') {
    return { valid: false, errorCode: 'WRONG_TURN', state }
  }
  if (state.currentTurn !== shooter) {
    return { valid: false, errorCode: 'WRONG_TURN', state }
  }
  if (!isValidCoord(coord)) {
    return { valid: false, errorCode: 'INVALID_COORD', state }
  }

  const targetBoard = shooter === 'player' ? state.enemyBoard : state.playerBoard
  const idx = coordToIndex(coord)
  if (targetBoard.shots[idx] !== 'unknown') {
    return { valid: false, errorCode: 'ALREADY_SHOT', state }
  }

  const nextTarget = cloneBoard(targetBoard)
  const hitShipId = nextTarget.shipMap[idx]
  let outcome: 'miss' | 'hit' | 'sunk' = 'miss'

  if (hitShipId === null) {
    nextTarget.shots[idx] = 'miss'
  } else {
    nextTarget.shots[idx] = 'hit'
    const ship = nextTarget.ships.find((s) => s.id === hitShipId)
    if (ship) {
      ship.hits += 1
      if (ship.hits >= ship.length) {
        ship.sunk = true
        outcome = 'sunk'
        for (const c of ship.cells) {
          nextTarget.shots[coordToIndex(c)] = 'sunk'
        }
      } else {
        outcome = 'hit'
      }
    } else {
      outcome = 'hit'
    }
  }

  const nextTurnCount = state.turnCount + 1
  const record: ShotRecord = {
    turn: nextTurnCount,
    shooter,
    coord: { row: coord.row, col: coord.col },
    result: outcome,
    shipId: hitShipId,
  }

  const gameOver = areAllShipsSunk(nextTarget)
  const winner: PlayerSide | null = gameOver ? shooter : null
  const nextPhase: GamePhase = gameOver
    ? shooter === 'player'
      ? 'won'
      : 'lost'
    : 'playing'
  const nextTurn: PlayerSide = gameOver
    ? shooter
    : shooter === 'player'
      ? 'enemy'
      : 'player'

  const nextState: BattleshipState = {
    ...state,
    phase: nextPhase,
    currentTurn: nextTurn,
    playerBoard: shooter === 'enemy' ? nextTarget : state.playerBoard,
    enemyBoard: shooter === 'player' ? nextTarget : state.enemyBoard,
    turnCount: nextTurnCount,
    playerShots: state.playerShots + (shooter === 'player' ? 1 : 0),
    playerHits: state.playerHits + (shooter === 'player' && outcome !== 'miss' ? 1 : 0),
    enemyShots: state.enemyShots + (shooter === 'enemy' ? 1 : 0),
    enemyHits: state.enemyHits + (shooter === 'enemy' && outcome !== 'miss' ? 1 : 0),
    lastPlayerShot: shooter === 'player' ? record : state.lastPlayerShot,
    lastEnemyShot: shooter === 'enemy' ? record : state.lastEnemyShot,
    history: [...state.history, record],
    winner,
  }

  return {
    valid: true,
    outcome,
    shipId: hitShipId,
    gameOver,
    winner,
    state: nextState,
  }
}

export function firePlayerShot(state: BattleshipState, coord: Coord): FireResult {
  return fireAt(state, 'player', coord)
}

function getUnshotCells(board: BoardData): Coord[] {
  const result: Coord[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board.shots[i] === 'unknown') {
      result.push(indexToCoord(i))
    }
  }
  return result
}

function addUniqueCandidate(list: Coord[], seen: Set<number>, row: number, col: number, board: BoardData) {
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return
  const idx = row * BOARD_SIZE + col
  if (seen.has(idx) || board.shots[idx] !== 'unknown') return
  seen.add(idx)
  list.push({ row, col })
}

export function chooseAiTarget(
  playerBoard: BoardData,
  difficulty: AiDifficulty = 'normal',
  rng?: RngFn,
): Coord | null {
  if (!isValidBoard(playerBoard)) return null
  const rand = sanitizeRng(rng)
  const unshot = getUnshotCells(playerBoard)
  if (unshot.length === 0) return null

  if (difficulty === 'easy') {
    return unshot[Math.floor(rand() * unshot.length)]
  }

  // Target mode: find all unsunk hits.
  const activeHits: Coord[] = []
  for (let i = 0; i < CELL_COUNT; i++) {
    if (playerBoard.shots[i] === 'hit') {
      activeHits.push(indexToCoord(i))
    }
  }

  if (activeHits.length > 0) {
    // 1. Prioritize line extensions when 2+ hits share a row or column.
    const lineCandidates: Coord[] = []
    const lineSeen = new Set<number>()
    const hitSet = new Set(activeHits.map((c) => coordToIndex(c)))

    for (const hit of activeHits) {
      const leftHit = hit.col > 0 && hitSet.has(hit.row * BOARD_SIZE + (hit.col - 1))
      const rightHit = hit.col < BOARD_SIZE - 1 && hitSet.has(hit.row * BOARD_SIZE + (hit.col + 1))
      if (leftHit || rightHit) {
        addUniqueCandidate(lineCandidates, lineSeen, hit.row, hit.col - 1, playerBoard)
        addUniqueCandidate(lineCandidates, lineSeen, hit.row, hit.col + 1, playerBoard)
      }
      const upHit = hit.row > 0 && hitSet.has((hit.row - 1) * BOARD_SIZE + hit.col)
      const downHit = hit.row < BOARD_SIZE - 1 && hitSet.has((hit.row + 1) * BOARD_SIZE + hit.col)
      if (upHit || downHit) {
        addUniqueCandidate(lineCandidates, lineSeen, hit.row - 1, hit.col, playerBoard)
        addUniqueCandidate(lineCandidates, lineSeen, hit.row + 1, hit.col, playerBoard)
      }
    }

    if (lineCandidates.length > 0) {
      return lineCandidates[Math.floor(rand() * lineCandidates.length)]
    }

    // 2. Otherwise chase orthogonal neighbors around any active hit.
    const neighborCandidates: Coord[] = []
    const neighborSeen = new Set<number>()
    for (const hit of activeHits) {
      for (const dir of ORTHOGONAL_DIRS) {
        addUniqueCandidate(neighborCandidates, neighborSeen, hit.row + dir.row, hit.col + dir.col, playerBoard)
      }
    }
    if (neighborCandidates.length > 0) {
      return neighborCandidates[Math.floor(rand() * neighborCandidates.length)]
    }
  }

  // Hunt mode: checkerboard parity (minimum ship length is 2).
  const parityCells = unshot.filter((c) => (c.row + c.col) % 2 === 0)
  const pool = parityCells.length > 0 ? parityCells : unshot
  return pool[Math.floor(rand() * pool.length)]
}

export function playAiTurn(state: BattleshipState, rng?: RngFn): FireResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.phase !== 'playing') {
    return { valid: false, errorCode: 'GAME_NOT_PLAYING', state }
  }
  if (state.currentTurn !== 'enemy') {
    return { valid: false, errorCode: 'WRONG_TURN', state }
  }
  const target = chooseAiTarget(state.playerBoard, state.difficulty, rng)
  if (!target) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  return fireAt(state, 'enemy', target)
}

export function computeAccuracy(shots: number, hits: number): number {
  if (!Number.isFinite(shots) || !Number.isFinite(hits) || shots <= 0 || hits <= 0) {
    return 0
  }
  return Math.min(100, Math.round((hits / shots) * 100))
}

export function createEmptyScores(): ScoreBoard {
  return { wins: 0, losses: 0 }
}

export function applyScore(scores: ScoreBoard, winner: PlayerSide): ScoreBoard {
  if (winner === 'player') {
    return { wins: scores.wins + 1, losses: scores.losses }
  }
  return { wins: scores.wins, losses: scores.losses + 1 }
}
