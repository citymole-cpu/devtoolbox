export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type DifficultyId = 'easy' | 'medium' | 'hard' | 'expert'

export type SceneId =
  | 'sunset-mountains'
  | 'starry-lighthouse'
  | 'geometric-mosaic'
  | 'autumn-forest'
  | 'ocean-reef'

export type EdgeType = -1 | 0 | 1

export type GameStatus = 'idle' | 'playing' | 'completed'

export type RandomFn = () => number

export interface PieceEdges {
  top: EdgeType
  right: EdgeType
  bottom: EdgeType
  left: EdgeType
}

export interface LocalizedText {
  'zh-CN': string
  'en-US': string
  'ja-JP': string
}

export interface SceneDefinition {
  id: SceneId
  name: LocalizedText
  description: LocalizedText
  accentHex: string
  previewGradient: [string, string, string]
}

export interface DifficultyConfig {
  id: DifficultyId
  rows: number
  cols: number
  totalPieces: number
  parSeconds: number
  parMoves: number
  baseBonus: number
  snapRatio: number
  trayCols: number
  label: LocalizedText
}

export interface JigsawPiece {
  id: number
  row: number
  col: number
  targetX: number
  targetY: number
  x: number
  y: number
  edges: PieceEdges
  /** True once snapped into its correct target slot */
  locked: boolean
  /** True if currently parked freely on the board (not locked, not in tray) */
  onBoard: boolean
  /** Index inside the tray layout */
  trayIndex: number
  /** Visual stack order; higher draws on top */
  zIndex: number
}

export interface DragState {
  pieceId: number
  offsetX: number
  offsetY: number
  pointerX: number
  pointerY: number
  /** Whether pointer is currently within snap threshold of target slot */
  snapPreview: boolean
}

export interface WorkspaceMetrics {
  canvasWidth: number
  canvasHeight: number
  boardX: number
  boardY: number
  boardWidth: number
  boardHeight: number
  pieceWidth: number
  pieceHeight: number
  tabDepth: number
  trayX: number
  trayY: number
  trayWidth: number
  trayHeight: number
  trayCols: number
  trayRows: number
  trayCellWidth: number
  trayCellHeight: number
  trayScale: number
}

export interface ScoreBreakdown {
  baseScore: number
  completionBonus: number
  speedBonus: number
  efficiencyBonus: number
  hintPenalty: number
  totalScore: number
  stars: 1 | 2 | 3
}

export interface DropOutcome {
  state: JigsawGameState
  result: 'invalid' | 'snapped' | 'parked' | 'returned' | 'completed'
  pieceId: number | null
}

export interface JigsawGameState {
  sceneId: SceneId
  difficultyId: DifficultyId
  status: GameStatus
  rows: number
  cols: number
  pieces: JigsawPiece[]
  drag: DragState | null
  elapsedMs: number
  moves: number
  hintsUsed: number
  lastSnappedId: number | null
  nextZIndex: number
  metrics: WorkspaceMetrics
}

export interface BestRecord {
  score: number
  elapsedMs: number
  moves: number
  stars: 1 | 2 | 3
}

export type BestRecords = Record<DifficultyId, BestRecord | null>

export interface BezierPoint {
  x: number
  y: number
}

export interface EdgeCurveCommand {
  type: 'line' | 'cubic'
  to: BezierPoint
  cp1?: BezierPoint
  cp2?: BezierPoint
}

export const BOARD_LOGICAL_WIDTH = 600
export const BOARD_LOGICAL_HEIGHT = 450
export const WORKSPACE_PADDING = 20
export const TRAY_GAP = 24
export const TAB_DEPTH_RATIO = 0.22
export const MAX_TICK_DELTA_MS = 5000

export const SCENES: readonly SceneDefinition[] = [
  {
    id: 'sunset-mountains',
    name: {
      'zh-CN': '日落雪山',
      'en-US': 'Alpine Sunset',
      'ja-JP': '夕暮れの雪山',
    },
    description: {
      'zh-CN': '晚霞、雪峰、松林与湖面倒影',
      'en-US': 'Glowing dusk sky, snowy peaks, pines & mirror lake',
      'ja-JP': '夕焼け空と雪峰、松林、湖面の映り込み',
    },
    accentHex: '#f97316',
    previewGradient: ['#312e81', '#db2777', '#fb923c'],
  },
  {
    id: 'starry-lighthouse',
    name: {
      'zh-CN': '星空灯塔',
      'en-US': 'Starry Lighthouse',
      'ja-JP': '星空の灯台',
    },
    description: {
      'zh-CN': '夜空弯月、海岸悬崖、红白灯塔与光束',
      'en-US': 'Crescent moon, coastal cliff, striped beacon & waves',
      'ja-JP': '三日月と星空、岬の紅白灯台と光条',
    },
    accentHex: '#38bdf8',
    previewGradient: ['#0f172a', '#1e3a8a', '#38bdf8'],
  },
  {
    id: 'geometric-mosaic',
    name: {
      'zh-CN': '几何构成',
      'en-US': 'Geometric Mosaic',
      'ja-JP': 'ジオメトリック',
    },
    description: {
      'zh-CN': '高对比色块、拱门与同心圆拼接图案',
      'en-US': 'High-contrast Bauhaus blocks, arches & rings',
      'ja-JP': '高コントラストの色面・アーチ・円形構成',
    },
    accentHex: '#eab308',
    previewGradient: ['#0f766e', '#f59e0b', '#e11d48'],
  },
  {
    id: 'autumn-forest',
    name: {
      'zh-CN': '秋日枫林',
      'en-US': 'Autumn Valley',
      'ja-JP': '秋の紅葉谷',
    },
    description: {
      'zh-CN': '金红树冠、起伏山丘与溪流石桥',
      'en-US': 'Crimson & golden canopy, rolling hills & brook',
      'ja-JP': '金と紅の樹冠、なだらかな丘と小川の石橋',
    },
    accentHex: '#dc2626',
    previewGradient: ['#fef08a', '#f97316', '#991b1b'],
  },
  {
    id: 'ocean-reef',
    name: {
      'zh-CN': '珊瑚海湾',
      'en-US': 'Coral Lagoon',
      'ja-JP': 'サンゴの入江',
    },
    description: {
      'zh-CN': '透亮海光、缤纷珊瑚与几何鱼群',
      'en-US': 'Sunlit lagoon rays, coral fans & bright fish',
      'ja-JP': '差し込む海中光と彩り豊かなサンゴと魚群',
    },
    accentHex: '#14b8a6',
    previewGradient: ['#0284c7', '#0d9488', '#fde68a'],
  },
] as const

export const DIFFICULTIES: readonly DifficultyConfig[] = [
  {
    id: 'easy',
    rows: 3,
    cols: 3,
    totalPieces: 9,
    parSeconds: 45,
    parMoves: 14,
    baseBonus: 300,
    snapRatio: 0.42,
    trayCols: 5,
    label: { 'zh-CN': '简单 (3×3)', 'en-US': 'Easy (3×3)', 'ja-JP': '初級 (3×3)' },
  },
  {
    id: 'medium',
    rows: 4,
    cols: 4,
    totalPieces: 16,
    parSeconds: 90,
    parMoves: 26,
    baseBonus: 600,
    snapRatio: 0.38,
    trayCols: 6,
    label: { 'zh-CN': '中等 (4×4)', 'en-US': 'Medium (4×4)', 'ja-JP': '中級 (4×4)' },
  },
  {
    id: 'hard',
    rows: 5,
    cols: 5,
    totalPieces: 25,
    parSeconds: 180,
    parMoves: 45,
    baseBonus: 1000,
    snapRatio: 0.35,
    trayCols: 7,
    label: { 'zh-CN': '困难 (5×5)', 'en-US': 'Hard (5×5)', 'ja-JP': '上級 (5×5)' },
  },
  {
    id: 'expert',
    rows: 6,
    cols: 6,
    totalPieces: 36,
    parSeconds: 300,
    parMoves: 70,
    baseBonus: 1500,
    snapRatio: 0.33,
    trayCols: 9,
    label: { 'zh-CN': '专家 (6×6)', 'en-US': 'Expert (6×6)', 'ja-JP': '達人 (6×6)' },
  },
] as const

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTIES.find(d => d.id === id) ?? DIFFICULTIES[1]
}

export function getSceneDefinition(id: SceneId): SceneDefinition {
  return SCENES.find(s => s.id === id) ?? SCENES[0]
}

export function createEmptyBestRecords(): BestRecords {
  return { easy: null, medium: null, hard: null, expert: null }
}

/** Deterministic PRNG (Mulberry32) useful for reproducible shuffles and tests. */
export function createSeededRandom(seed: number): RandomFn {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clampRng(rng: RandomFn): number {
  const val = rng()
  if (!Number.isFinite(val)) return 0
  if (val < 0) return 0
  if (val >= 1) return 0.999999999
  return val
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function computeWorkspaceMetrics(difficultyId: DifficultyId): WorkspaceMetrics {
  const diff = getDifficultyConfig(difficultyId)
  const pieceWidth = BOARD_LOGICAL_WIDTH / diff.cols
  const pieceHeight = BOARD_LOGICAL_HEIGHT / diff.rows
  const tabDepth = Math.min(pieceWidth, pieceHeight) * TAB_DEPTH_RATIO

  const boardX = WORKSPACE_PADDING
  const boardY = WORKSPACE_PADDING
  const trayX = WORKSPACE_PADDING
  const trayY = boardY + BOARD_LOGICAL_HEIGHT + TRAY_GAP
  const trayWidth = BOARD_LOGICAL_WIDTH

  const trayCols = diff.trayCols
  const trayRows = Math.ceil(diff.totalPieces / trayCols)
  const trayInnerPad = 14
  const trayCellWidth = (trayWidth - trayInnerPad * 2) / trayCols

  const availW = trayCellWidth * 0.78
  const rawScale = availW / (pieceWidth + tabDepth * 2)
  const trayScale = clamp(rawScale, 0.34, 0.68)

  const cellContentH = (pieceHeight + tabDepth * 2) * trayScale
  const trayCellHeight = Math.max(54, cellContentH + 14)
  const trayHeight = trayRows * trayCellHeight + trayInnerPad * 2

  const canvasWidth = BOARD_LOGICAL_WIDTH + WORKSPACE_PADDING * 2
  const canvasHeight = Math.ceil(trayY + trayHeight + WORKSPACE_PADDING)

  return {
    canvasWidth,
    canvasHeight,
    boardX,
    boardY,
    boardWidth: BOARD_LOGICAL_WIDTH,
    boardHeight: BOARD_LOGICAL_HEIGHT,
    pieceWidth,
    pieceHeight,
    tabDepth,
    trayX,
    trayY,
    trayWidth,
    trayHeight,
    trayCols,
    trayRows,
    trayCellWidth,
    trayCellHeight,
    trayScale,
  }
}

/** Returns top-left corner of a piece's body rectangle when seated inside its tray slot. */
export function getTraySlotPosition(
  trayIndex: number,
  metrics: WorkspaceMetrics
): { x: number; y: number; centerX: number; centerY: number } {
  const safeIndex = Math.max(0, Math.floor(trayIndex))
  const col = safeIndex % metrics.trayCols
  const row = Math.floor(safeIndex / metrics.trayCols)
  const trayInnerPad = 14
  const centerX = metrics.trayX + trayInnerPad + (col + 0.5) * metrics.trayCellWidth
  const centerY = metrics.trayY + trayInnerPad + (row + 0.5) * metrics.trayCellHeight
  const x = centerX - (metrics.pieceWidth * metrics.trayScale) / 2
  const y = centerY - (metrics.pieceHeight * metrics.trayScale) / 2
  return { x, y, centerX, centerY }
}

/**
 * Generates complementary interlocking edge tabs for every piece in a rows x cols grid.
 * Border edges are always flat (0). Interior pairs satisfy right === -neighbor.left
 * and bottom === -neighbor.top.
 */
export function generateEdgeMap(
  rows: number,
  cols: number,
  rng: RandomFn = Math.random
): PieceEdges[] {
  const rCount = Math.max(1, Math.floor(rows))
  const cCount = Math.max(1, Math.floor(cols))

  const horizontal: EdgeType[][] = Array.from({ length: rCount + 1 }, (_, r) =>
    Array.from({ length: cCount }, () =>
      r === 0 || r === rCount ? 0 : clampRng(rng) < 0.5 ? 1 : -1
    )
  )
  const vertical: EdgeType[][] = Array.from({ length: rCount }, () =>
    Array.from({ length: cCount + 1 }, (_, c) =>
      c === 0 || c === cCount ? 0 : clampRng(rng) < 0.5 ? 1 : -1
    )
  )

  const edges: PieceEdges[] = []
  for (let r = 0; r < rCount; r++) {
    for (let c = 0; c < cCount; c++) {
      edges.push({
        top: (horizontal[r][c] === 0 ? 0 : -horizontal[r][c]) as EdgeType,
        right: vertical[r][c + 1],
        bottom: horizontal[r + 1][c],
        left: (vertical[r][c] === 0 ? 0 : -vertical[r][c]) as EdgeType,
      })
    }
  }
  return edges
}

/**
 * Computes symmetric cubic-Bezier commands for a single piece edge traversed
 * from (x1, y1) to (x2, y2). Because the tab profile is symmetric around u=0.5,
 * opposing edges of adjacent pieces match geometrically with zero gaps.
 */
export function buildEdgeCommands(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  edgeType: EdgeType,
  tabDepth: number
): EdgeCurveCommand[] {
  if (edgeType === 0 || tabDepth <= 0) {
    return [{ type: 'line', to: { x: x2, y: y2 } }]
  }

  const dx = x2 - x1
  const dy = y2 - y1
  const length = Math.hypot(dx, dy)
  if (length <= 0) {
    return [{ type: 'line', to: { x: x2, y: y2 } }]
  }

  const tx = dx / length
  const ty = dy / length
  // Outward normal for clockwise traversal in screen coordinates (Y-down):
  // top (1,0)->(0,-1), right (0,1)->(1,0), bottom (-1,0)->(0,1), left (0,-1)->(-1,0).
  const nx = ty
  const ny = -tx
  const d = edgeType * tabDepth

  const pt = (u: number, v: number): BezierPoint => ({
    x: x1 + dx * u + nx * (d * v),
    y: y1 + dy * u + ny * (d * v),
  })

  return [
    { type: 'line', to: pt(0.35, 0) },
    { type: 'cubic', cp1: pt(0.38, 0), cp2: pt(0.42, 0.08), to: pt(0.39, 0.3) },
    { type: 'cubic', cp1: pt(0.34, 0.62), cp2: pt(0.36, 1.0), to: pt(0.5, 1.0) },
    { type: 'cubic', cp1: pt(0.64, 1.0), cp2: pt(0.66, 0.62), to: pt(0.61, 0.3) },
    { type: 'cubic', cp1: pt(0.58, 0.08), cp2: pt(0.62, 0), to: pt(0.65, 0) },
    { type: 'line', to: { x: x2, y: y2 } },
  ]
}

/**
 * Generates a shuffled permutation of [0 .. length-1] using Fisher-Yates,
 * then enforces a true derangement (zero elements left in their original index)
 * whenever length >= 2.
 */
export function shuffleDerangement(length: number, rng: RandomFn = Math.random): number[] {
  const n = Math.max(0, Math.floor(length))
  const arr = Array.from({ length: n }, (_, i) => i)
  if (n <= 1) return arr

  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(clampRng(rng) * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }

  // Fix any fixed points so 100% of items are out of their original index
  for (let i = 0; i < n; i++) {
    if (arr[i] === i) {
      const swapIdx = (i + 1) % n
      const tmp = arr[i]
      arr[i] = arr[swapIdx]
      arr[swapIdx] = tmp
    }
  }
  return arr
}

/** Returns fraction [0..1] of indices that are NOT in their original position. */
export function getOutOfPlaceRatio(order: readonly number[]): number {
  if (order.length === 0) return 0
  let outOfPlace = 0
  for (let i = 0; i < order.length; i++) {
    if (order[i] !== i) outOfPlace++
  }
  return outOfPlace / order.length
}

export function getSnapThreshold(difficultyId: DifficultyId, metrics: WorkspaceMetrics): number {
  const diff = getDifficultyConfig(difficultyId)
  return Math.min(metrics.pieceWidth, metrics.pieceHeight) * diff.snapRatio
}

export function isWithinSnapRange(
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  threshold: number
): boolean {
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(threshold) || threshold <= 0) {
    return false
  }
  return Math.hypot(x - targetX, y - targetY) <= threshold
}

export function isPointInBoard(x: number, y: number, metrics: WorkspaceMetrics): boolean {
  return (
    isFiniteNumber(x) &&
    isFiniteNumber(y) &&
    x >= metrics.boardX &&
    x <= metrics.boardX + metrics.boardWidth &&
    y >= metrics.boardY &&
    y <= metrics.boardY + metrics.boardHeight
  )
}

export function createInitialState(
  sceneId: SceneId = 'sunset-mountains',
  difficultyId: DifficultyId = 'medium',
  rng: RandomFn = Math.random
): JigsawGameState {
  const diff = getDifficultyConfig(difficultyId)
  const metrics = computeWorkspaceMetrics(difficultyId)
  const edgeMap = generateEdgeMap(diff.rows, diff.cols, rng)
  const order = shuffleDerangement(diff.totalPieces, rng)

  const trayIndexByPiece = new Array<number>(diff.totalPieces)
  order.forEach((pieceId, trayIndex) => {
    trayIndexByPiece[pieceId] = trayIndex
  })

  const pieces: JigsawPiece[] = []
  for (let r = 0; r < diff.rows; r++) {
    for (let c = 0; c < diff.cols; c++) {
      const id = r * diff.cols + c
      const trayIndex = trayIndexByPiece[id]
      const slot = getTraySlotPosition(trayIndex, metrics)
      pieces.push({
        id,
        row: r,
        col: c,
        targetX: metrics.boardX + c * metrics.pieceWidth,
        targetY: metrics.boardY + r * metrics.pieceHeight,
        x: slot.x,
        y: slot.y,
        edges: edgeMap[id],
        locked: false,
        onBoard: false,
        trayIndex,
        zIndex: trayIndex + 1,
      })
    }
  }

  return {
    sceneId: getSceneDefinition(sceneId).id,
    difficultyId: diff.id,
    status: 'idle',
    rows: diff.rows,
    cols: diff.cols,
    pieces,
    drag: null,
    elapsedMs: 0,
    moves: 0,
    hintsUsed: 0,
    lastSnappedId: null,
    nextZIndex: diff.totalPieces + 1,
    metrics,
  }
}

export function countLockedPieces(state: JigsawGameState): number {
  let count = 0
  for (const p of state.pieces) {
    if (p.locked) count++
  }
  return count
}

export function isPuzzleCompleted(state: JigsawGameState): boolean {
  return state.pieces.length > 0 && state.pieces.every(p => p.locked)
}

/** Hit-tests unlocked pieces in top-to-bottom zIndex order at logical canvas coords (px, py). */
export function hitTestPiece(
  state: JigsawGameState,
  px: number,
  py: number
): JigsawPiece | null {
  if (!isFiniteNumber(px) || !isFiniteNumber(py)) return null
  const { metrics } = state
  if (px < 0 || py < 0 || px > metrics.canvasWidth || py > metrics.canvasHeight) {
    return null
  }

  const candidates = state.pieces
    .filter(p => !p.locked)
    .sort((a, b) => b.zIndex - a.zIndex)

  for (const p of candidates) {
    const scale = p.onBoard ? 1 : metrics.trayScale
    const w = metrics.pieceWidth * scale
    const h = metrics.pieceHeight * scale
    const pad = metrics.tabDepth * scale * 0.65
    if (px >= p.x - pad && px <= p.x + w + pad && py >= p.y - pad && py <= p.y + h + pad) {
      return p
    }
  }
  return null
}

/** Starts dragging a specific unlocked piece. Rejects invalid inputs without mutating state. */
export function startDrag(
  state: JigsawGameState,
  pieceId: number,
  pointerX: number,
  pointerY: number
): JigsawGameState {
  if (state.status === 'completed') return state
  if (!Number.isInteger(pieceId) || pieceId < 0 || pieceId >= state.pieces.length) return state
  if (!isFiniteNumber(pointerX) || !isFiniteNumber(pointerY)) return state

  const { metrics } = state
  if (
    pointerX < 0 ||
    pointerY < 0 ||
    pointerX > metrics.canvasWidth ||
    pointerY > metrics.canvasHeight
  ) {
    return state
  }

  const target = state.pieces.find(p => p.id === pieceId)
  if (!target || target.locked) return state

  // When grabbing from tray, center the full-scale piece gently under the pointer
  const prevScale = target.onBoard ? 1 : metrics.trayScale
  const offsetX = target.onBoard
    ? clamp(pointerX - target.x, 0, metrics.pieceWidth)
    : metrics.pieceWidth / 2
  const offsetY = target.onBoard
    ? clamp(pointerY - target.y, 0, metrics.pieceHeight)
    : metrics.pieceHeight / 2

  void prevScale

  const nextX = clamp(pointerX - offsetX, 0, metrics.canvasWidth - metrics.pieceWidth)
  const nextY = clamp(pointerY - offsetY, 0, metrics.canvasHeight - metrics.pieceHeight)
  const threshold = getSnapThreshold(state.difficultyId, metrics)
  const snapPreview = isWithinSnapRange(nextX, nextY, target.targetX, target.targetY, threshold)

  const pieces = state.pieces.map(p =>
    p.id === pieceId
      ? { ...p, x: nextX, y: nextY, onBoard: true, zIndex: state.nextZIndex }
      : p
  )

  return {
    ...state,
    status: state.status === 'idle' ? 'playing' : state.status,
    pieces,
    drag: {
      pieceId,
      offsetX,
      offsetY,
      pointerX,
      pointerY,
      snapPreview,
    },
    nextZIndex: state.nextZIndex + 1,
  }
}

/** Updates active dragged piece position. Clamps cleanly inside workspace bounds. */
export function moveDrag(
  state: JigsawGameState,
  pointerX: number,
  pointerY: number
): JigsawGameState {
  if (state.status === 'completed' || !state.drag) return state
  if (!isFiniteNumber(pointerX) || !isFiniteNumber(pointerY)) return state

  const { metrics, drag } = state
  const target = state.pieces.find(p => p.id === drag.pieceId)
  if (!target || target.locked) return state

  const safePX = clamp(pointerX, 0, metrics.canvasWidth)
  const safePY = clamp(pointerY, 0, metrics.canvasHeight)
  const nextX = clamp(safePX - drag.offsetX, 0, metrics.canvasWidth - metrics.pieceWidth)
  const nextY = clamp(safePY - drag.offsetY, 0, metrics.canvasHeight - metrics.pieceHeight)
  const threshold = getSnapThreshold(state.difficultyId, metrics)
  const snapPreview = isWithinSnapRange(nextX, nextY, target.targetX, target.targetY, threshold)

  const pieces = state.pieces.map(p =>
    p.id === drag.pieceId ? { ...p, x: nextX, y: nextY } : p
  )

  return {
    ...state,
    pieces,
    drag: {
      ...drag,
      pointerX: safePX,
      pointerY: safePY,
      snapPreview,
    },
  }
}

/**
 * Releases the currently dragged piece and evaluates snapping, free board parking,
 * or returning to the tray. Safe on invalid/inactive states.
 */
export function dropPiece(
  state: JigsawGameState,
  overrideX?: number,
  overrideY?: number
): DropOutcome {
  if (state.status === 'completed' || !state.drag) {
    return { state, result: 'invalid', pieceId: null }
  }

  // If explicit coordinates are provided, validate them strictly
  let working = state
  if (overrideX !== undefined || overrideY !== undefined) {
    if (!isFiniteNumber(overrideX) || !isFiniteNumber(overrideY)) {
      return { state, result: 'invalid', pieceId: null }
    }
    const { metrics } = state
    if (
      overrideX < -metrics.pieceWidth ||
      overrideY < -metrics.pieceHeight ||
      overrideX > metrics.canvasWidth + metrics.pieceWidth ||
      overrideY > metrics.canvasHeight + metrics.pieceHeight
    ) {
      return { state, result: 'invalid', pieceId: null }
    }
    working = moveDrag(state, overrideX, overrideY)
  }

  const drag = working.drag!
  const piece = working.pieces.find(p => p.id === drag.pieceId)
  if (!piece || piece.locked) {
    return { state, result: 'invalid', pieceId: null }
  }

  const { metrics } = working
  const threshold = getSnapThreshold(working.difficultyId, metrics)
  const snapped = isWithinSnapRange(piece.x, piece.y, piece.targetX, piece.targetY, threshold)
  const centerX = piece.x + metrics.pieceWidth / 2
  const centerY = piece.y + metrics.pieceHeight / 2
  const droppedOnBoard = isPointInBoard(centerX, centerY, metrics)

  const moves = working.moves + 1

  if (snapped) {
    const pieces = working.pieces.map(p =>
      p.id === piece.id
        ? {
            ...p,
            x: p.targetX,
            y: p.targetY,
            locked: true,
            onBoard: true,
            zIndex: 0,
          }
        : p
    )
    const completed = pieces.every(p => p.locked)
    const nextState: JigsawGameState = {
      ...working,
      pieces,
      drag: null,
      moves,
      status: completed ? 'completed' : 'playing',
      lastSnappedId: piece.id,
    }
    return {
      state: nextState,
      result: completed ? 'completed' : 'snapped',
      pieceId: piece.id,
    }
  }

  if (droppedOnBoard) {
    const clampedX = clamp(piece.x, metrics.boardX, metrics.boardX + metrics.boardWidth - metrics.pieceWidth)
    const clampedY = clamp(piece.y, metrics.boardY, metrics.boardY + metrics.boardHeight - metrics.pieceHeight)
    const pieces = working.pieces.map(p =>
      p.id === piece.id ? { ...p, x: clampedX, y: clampedY, onBoard: true } : p
    )
    return {
      state: {
        ...working,
        pieces,
        drag: null,
        moves,
        lastSnappedId: null,
      },
      result: 'parked',
      pieceId: piece.id,
    }
  }

  // Return to its assigned tray slot
  const slot = getTraySlotPosition(piece.trayIndex, metrics)
  const pieces = working.pieces.map(p =>
    p.id === piece.id ? { ...p, x: slot.x, y: slot.y, onBoard: false } : p
  )
  return {
    state: {
      ...working,
      pieces,
      drag: null,
      moves,
      lastSnappedId: null,
    },
    result: 'returned',
    pieceId: piece.id,
  }
}

/** Cancels an active drag and returns the dragged piece safely to its tray slot. */
export function cancelDrag(state: JigsawGameState): JigsawGameState {
  if (!state.drag) return state
  const dragId = state.drag.pieceId
  const pieces = state.pieces.map(p => {
    if (p.id !== dragId || p.locked) return p
    const slot = getTraySlotPosition(p.trayIndex, state.metrics)
    return { ...p, x: slot.x, y: slot.y, onBoard: false }
  })
  return { ...state, pieces, drag: null }
}

/** Places one unlocked piece accurately using a hint (counts as 1 move + 1 hint). */
export function applyHint(
  state: JigsawGameState,
  rng: RandomFn = Math.random
): DropOutcome {
  if (state.status === 'completed') {
    return { state, result: 'invalid', pieceId: null }
  }
  const unlocked = state.pieces.filter(p => !p.locked)
  if (unlocked.length === 0) {
    return { state, result: 'invalid', pieceId: null }
  }

  const pick = unlocked[Math.floor(clampRng(rng) * unlocked.length)]
  const pieces = state.pieces.map(p =>
    p.id === pick.id
      ? {
          ...p,
          x: p.targetX,
          y: p.targetY,
          locked: true,
          onBoard: true,
          zIndex: 0,
        }
      : p
  )
  const completed = pieces.every(p => p.locked)
  const nextState: JigsawGameState = {
    ...state,
    pieces,
    drag: null,
    moves: state.moves + 1,
    hintsUsed: state.hintsUsed + 1,
    status: completed ? 'completed' : 'playing',
    lastSnappedId: pick.id,
  }
  return {
    state: nextState,
    result: completed ? 'completed' : 'snapped',
    pieceId: pick.id,
  }
}

/** Re-shuffles all unlocked pieces neatly into the tray (leaves locked pieces untouched). */
export function shuffleUnplaced(
  state: JigsawGameState,
  rng: RandomFn = Math.random
): JigsawGameState {
  if (state.status === 'completed') return state
  const unlocked = state.pieces.filter(p => !p.locked)
  if (unlocked.length === 0) return state

  const slotIndices = unlocked.map(p => p.trayIndex)
  const perm = shuffleDerangement(unlocked.length, rng)
  const newSlotByPieceId = new Map<number, number>()
  unlocked.forEach((p, idx) => {
    newSlotByPieceId.set(p.id, slotIndices[perm[idx]])
  })

  const pieces = state.pieces.map(p => {
    if (p.locked) return p
    const nextSlot = newSlotByPieceId.get(p.id) ?? p.trayIndex
    const pos = getTraySlotPosition(nextSlot, state.metrics)
    return {
      ...p,
      trayIndex: nextSlot,
      x: pos.x,
      y: pos.y,
      onBoard: false,
      zIndex: nextSlot + 1,
    }
  })

  return {
    ...state,
    pieces,
    drag: null,
    lastSnappedId: null,
  }
}

/** Advances elapsed timer only while game is actively playing. */
export function tickElapsed(state: JigsawGameState, deltaMs: number): JigsawGameState {
  if (state.status !== 'playing') return state
  if (!isFiniteNumber(deltaMs) || deltaMs <= 0) return state
  const safeDelta = Math.min(deltaMs, MAX_TICK_DELTA_MS)
  return { ...state, elapsedMs: state.elapsedMs + safeDelta }
}

/** Computes transparent, deterministic score and star rating. */
export function calculateScore(state: JigsawGameState): ScoreBreakdown {
  const diff = getDifficultyConfig(state.difficultyId)
  const locked = countLockedPieces(state)
  const completed = state.status === 'completed'
  const baseScore = locked * 100
  const completionBonus = completed ? diff.baseBonus : 0

  const elapsedSeconds = state.elapsedMs / 1000
  const speedBonus = completed
    ? Math.max(0, Math.round((diff.parSeconds - elapsedSeconds) * 5))
    : 0
  const efficiencyBonus = completed
    ? Math.max(0, (diff.parMoves - state.moves) * 20)
    : 0
  const hintPenalty = state.hintsUsed * 80

  const rawTotal = baseScore + completionBonus + speedBonus + efficiencyBonus - hintPenalty
  const minFloor = completed ? diff.totalPieces * 50 : 0
  const totalScore = Math.max(minFloor, rawTotal)

  let stars: 1 | 2 | 3 = 1
  if (completed) {
    if (state.hintsUsed === 0 && elapsedSeconds <= diff.parSeconds * 1.2 && state.moves <= diff.parMoves * 1.35) {
      stars = 3
    } else if (state.hintsUsed <= 2 && elapsedSeconds <= diff.parSeconds * 2.2) {
      stars = 2
    }
  }

  return {
    baseScore,
    completionBonus,
    speedBonus,
    efficiencyBonus,
    hintPenalty,
    totalScore,
    stars,
  }
}

export function updateBestRecords(
  records: BestRecords,
  state: JigsawGameState
): { records: BestRecords; isNewRecord: boolean } {
  if (state.status !== 'completed') {
    return { records, isNewRecord: false }
  }
  const breakdown = calculateScore(state)
  const prev = records[state.difficultyId]
  const isBetter =
    !prev ||
    breakdown.totalScore > prev.score ||
    (breakdown.totalScore === prev.score && state.elapsedMs < prev.elapsedMs)

  if (!isBetter) {
    return { records, isNewRecord: false }
  }
  return {
    records: {
      ...records,
      [state.difficultyId]: {
        score: breakdown.totalScore,
        elapsedMs: state.elapsedMs,
        moves: state.moves,
        stars: breakdown.stars,
      },
    },
    isNewRecord: true,
  }
}

export function formatDuration(ms: number): string {
  const safe = isFiniteNumber(ms) && ms > 0 ? Math.floor(ms / 1000) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
