// Pure frontend Tower Defense game state machine.
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'ready' | 'playing' | 'wave_clear' | 'paused' | 'won' | 'lost'
export type TowerType = 'arrow' | 'frost' | 'cannon'
export type EnemyType = 'normal' | 'fast' | 'tank' | 'boss'
export type TargetMode = 'first' | 'strong' | 'closest'
export type RngFn = () => number

export interface GridCoord {
  col: number
  row: number
}

export interface TowerLevelSpec {
  level: number
  upgradeCost: number
  damage: number
  range: number // in grid cells
  fireRate: number // shots per second
  projectileSpeed: number // in grid cells per second
  splashRadius: number // in grid cells (0 = single target)
  slowFactor: number // multiplier applied to enemy speed (1 = no slow)
  slowDurationMs: number
}

export interface TowerSpec {
  type: TowerType
  cost: number
  color: string
  accent: string
  levels: readonly TowerLevelSpec[]
}

export interface Tower {
  id: number
  type: TowerType
  col: number
  row: number
  level: number // 1..3
  totalInvested: number
  cooldownMs: number
  angle: number // radians, for barrel/turret visual
  targetMode: TargetMode
  kills: number
  damageDealt: number
}

export interface EnemySpec {
  type: EnemyType
  baseHp: number
  speed: number // in grid cells per second
  reward: number
  score: number
  leakDamage: number
  radius: number // relative to cell size (0..0.5)
}

export interface Enemy {
  id: number
  type: EnemyType
  x: number // grid coordinate (cell center = col + 0.5)
  y: number // grid coordinate (cell center = row + 0.5)
  hp: number
  maxHp: number
  baseSpeed: number
  reward: number
  score: number
  leakDamage: number
  pathIndex: number // segment start index in PATH_CELLS
  progress: number // total distance walked in cells (for 'first' targeting)
  slowFactor: number // active multiplier (1 = normal)
  slowTimerMs: number
  hitFlashMs: number
}

export interface Projectile {
  id: number
  towerId: number
  towerType: TowerType
  targetId: number
  x: number
  y: number
  targetX: number
  targetY: number
  speed: number
  damage: number
  splashRadius: number
  slowFactor: number
  slowDurationMs: number
}

export interface SpawnQueueEntry {
  enemyType: EnemyType
  spawnAtMs: number
  hpScale: number
  rewardBonus: number
}

export interface WaveDefinition {
  wave: number
  bonusGold: number
  hpScale: number
  groups: readonly {
    type: EnemyType
    count: number
    intervalMs: number
    delayBeforeMs?: number
  }[]
}

export interface TowerDefenseEvent {
  seq: number
  type:
    | 'build'
    | 'upgrade'
    | 'sell'
    | 'shot'
    | 'hit'
    | 'kill'
    | 'leak'
    | 'wave_start'
    | 'wave_clear'
    | 'won'
    | 'lost'
  x: number
  y: number
  towerType?: TowerType
  enemyType?: EnemyType
  gold?: number
  damage?: number
  splashRadius?: number
}

export interface TowerDefenseState {
  cols: number
  rows: number
  pathCells: readonly GridCoord[]
  status: GameStatus
  previousActiveStatus: 'ready' | 'playing' | 'wave_clear'
  gold: number
  lives: number
  maxLives: number
  score: number
  wave: number // 0 before first wave starts, 1..TOTAL_WAVES
  totalWaves: number
  kills: number
  leaks: number
  speedMultiplier: 1 | 2
  waveElapsedMs: number
  totalElapsedMs: number
  towers: Tower[]
  enemies: Enemy[]
  projectiles: Projectile[]
  spawnQueue: SpawnQueueEntry[]
  selectedTowerId: number | null
  nextTowerId: number
  nextEnemyId: number
  nextProjectileId: number
  eventSeq: number
  lastEvents: TowerDefenseEvent[]
}

export const GRID_COLS = 14
export const GRID_ROWS = 9
export const CELL_SIZE = 52
export const BOARD_WIDTH = GRID_COLS * CELL_SIZE // 728
export const BOARD_HEIGHT = GRID_ROWS * CELL_SIZE // 468

export const FIXED_STEP_MS = 20 // 50 Hz fixed step
export const INITIAL_GOLD = 160
export const INITIAL_LIVES = 20
export const SELL_REFUND_RATIO = 0.7
export const MAX_TOWER_LEVEL = 3

export const PATH_WAYPOINTS: readonly GridCoord[] = [
  { col: 0, row: 1 },
  { col: 4, row: 1 },
  { col: 4, row: 4 },
  { col: 2, row: 4 },
  { col: 2, row: 7 },
  { col: 8, row: 7 },
  { col: 8, row: 2 },
  { col: 11, row: 2 },
  { col: 11, row: 6 },
  { col: 13, row: 6 },
]

function expandWaypoints(waypoints: readonly GridCoord[]): GridCoord[] {
  const cells: GridCoord[] = []
  for (let i = 0; i < waypoints.length; i++) {
    const cur = waypoints[i]
    if (i === 0) {
      cells.push({ col: cur.col, row: cur.row })
      continue
    }
    const prev = waypoints[i - 1]
    const dc = Math.sign(cur.col - prev.col)
    const dr = Math.sign(cur.row - prev.row)
    let c = prev.col
    let r = prev.row
    while (c !== cur.col || r !== cur.row) {
      c += dc
      r += dr
      cells.push({ col: c, row: r })
    }
  }
  return cells
}

export const PATH_CELLS: readonly GridCoord[] = expandWaypoints(PATH_WAYPOINTS)

const PATH_KEY_SET: ReadonlySet<string> = new Set(PATH_CELLS.map(c => `${c.col},${c.row}`))

export const TOWER_TYPES: readonly TowerType[] = ['arrow', 'frost', 'cannon']

export const TOWER_SPECS: Record<TowerType, TowerSpec> = {
  arrow: {
    type: 'arrow',
    cost: 50,
    color: '#10b981',
    accent: '#059669',
    levels: [
      {
        level: 1,
        upgradeCost: 0,
        damage: 22,
        range: 2.75,
        fireRate: 1.6,
        projectileSpeed: 9.5,
        splashRadius: 0,
        slowFactor: 1,
        slowDurationMs: 0,
      },
      {
        level: 2,
        upgradeCost: 45,
        damage: 38,
        range: 3.05,
        fireRate: 2.0,
        projectileSpeed: 10.5,
        splashRadius: 0,
        slowFactor: 1,
        slowDurationMs: 0,
      },
      {
        level: 3,
        upgradeCost: 75,
        damage: 64,
        range: 3.35,
        fireRate: 2.5,
        projectileSpeed: 11.5,
        splashRadius: 0,
        slowFactor: 1,
        slowDurationMs: 0,
      },
    ],
  },
  frost: {
    type: 'frost',
    cost: 70,
    color: '#06b6d4',
    accent: '#0284c7',
    levels: [
      {
        level: 1,
        upgradeCost: 0,
        damage: 12,
        range: 2.55,
        fireRate: 0.95,
        projectileSpeed: 8.2,
        splashRadius: 0.75,
        slowFactor: 0.55,
        slowDurationMs: 1800,
      },
      {
        level: 2,
        upgradeCost: 55,
        damage: 22,
        range: 2.85,
        fireRate: 1.15,
        projectileSpeed: 9.0,
        splashRadius: 0.95,
        slowFactor: 0.45,
        slowDurationMs: 2200,
      },
      {
        level: 3,
        upgradeCost: 85,
        damage: 36,
        range: 3.15,
        fireRate: 1.35,
        projectileSpeed: 9.8,
        splashRadius: 1.15,
        slowFactor: 0.35,
        slowDurationMs: 2600,
      },
    ],
  },
  cannon: {
    type: 'cannon',
    cost: 90,
    color: '#f59e0b',
    accent: '#d97706',
    levels: [
      {
        level: 1,
        upgradeCost: 0,
        damage: 34,
        range: 2.65,
        fireRate: 0.65,
        projectileSpeed: 6.4,
        splashRadius: 1.15,
        slowFactor: 1,
        slowDurationMs: 0,
      },
      {
        level: 2,
        upgradeCost: 70,
        damage: 58,
        range: 2.95,
        fireRate: 0.8,
        projectileSpeed: 7.2,
        splashRadius: 1.35,
        slowFactor: 1,
        slowDurationMs: 0,
      },
      {
        level: 3,
        upgradeCost: 110,
        damage: 94,
        range: 3.25,
        fireRate: 0.95,
        projectileSpeed: 8.0,
        splashRadius: 1.55,
        slowFactor: 1,
        slowDurationMs: 0,
      },
    ],
  },
}

export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  normal: {
    type: 'normal',
    baseHp: 60,
    speed: 1.55,
    reward: 12,
    score: 20,
    leakDamage: 1,
    radius: 0.25,
  },
  fast: {
    type: 'fast',
    baseHp: 42,
    speed: 2.35,
    reward: 14,
    score: 25,
    leakDamage: 1,
    radius: 0.21,
  },
  tank: {
    type: 'tank',
    baseHp: 165,
    speed: 1.02,
    reward: 24,
    score: 45,
    leakDamage: 2,
    radius: 0.31,
  },
  boss: {
    type: 'boss',
    baseHp: 560,
    speed: 0.82,
    reward: 85,
    score: 220,
    leakDamage: 5,
    radius: 0.37,
  },
}

export const WAVE_DEFINITIONS: readonly WaveDefinition[] = [
  {
    wave: 1,
    bonusGold: 25,
    hpScale: 1.0,
    groups: [{ type: 'normal', count: 7, intervalMs: 950 }],
  },
  {
    wave: 2,
    bonusGold: 30,
    hpScale: 1.18,
    groups: [
      { type: 'normal', count: 6, intervalMs: 850 },
      { type: 'fast', count: 4, intervalMs: 650, delayBeforeMs: 600 },
    ],
  },
  {
    wave: 3,
    bonusGold: 35,
    hpScale: 1.38,
    groups: [
      { type: 'fast', count: 6, intervalMs: 600 },
      { type: 'tank', count: 2, intervalMs: 1400, delayBeforeMs: 700 },
    ],
  },
  {
    wave: 4,
    bonusGold: 40,
    hpScale: 1.6,
    groups: [
      { type: 'normal', count: 8, intervalMs: 720 },
      { type: 'tank', count: 3, intervalMs: 1200, delayBeforeMs: 500 },
      { type: 'fast', count: 5, intervalMs: 520, delayBeforeMs: 500 },
    ],
  },
  {
    wave: 5,
    bonusGold: 60,
    hpScale: 1.85,
    groups: [
      { type: 'tank', count: 3, intervalMs: 1150 },
      { type: 'normal', count: 6, intervalMs: 620, delayBeforeMs: 400 },
      { type: 'boss', count: 1, intervalMs: 1000, delayBeforeMs: 900 },
    ],
  },
  {
    wave: 6,
    bonusGold: 50,
    hpScale: 2.15,
    groups: [
      { type: 'fast', count: 10, intervalMs: 480 },
      { type: 'tank', count: 4, intervalMs: 1050, delayBeforeMs: 600 },
    ],
  },
  {
    wave: 7,
    bonusGold: 55,
    hpScale: 2.5,
    groups: [
      { type: 'tank', count: 5, intervalMs: 980 },
      { type: 'fast', count: 8, intervalMs: 460, delayBeforeMs: 500 },
      { type: 'normal', count: 8, intervalMs: 550, delayBeforeMs: 500 },
    ],
  },
  {
    wave: 8,
    bonusGold: 65,
    hpScale: 2.9,
    groups: [
      { type: 'boss', count: 1, intervalMs: 1200 },
      { type: 'fast', count: 10, intervalMs: 420, delayBeforeMs: 700 },
      { type: 'tank', count: 5, intervalMs: 920, delayBeforeMs: 500 },
    ],
  },
  {
    wave: 9,
    bonusGold: 75,
    hpScale: 3.35,
    groups: [
      { type: 'tank', count: 6, intervalMs: 850 },
      { type: 'fast', count: 12, intervalMs: 380, delayBeforeMs: 450 },
      { type: 'normal', count: 10, intervalMs: 480, delayBeforeMs: 450 },
    ],
  },
  {
    wave: 10,
    bonusGold: 120,
    hpScale: 3.85,
    groups: [
      { type: 'tank', count: 5, intervalMs: 880 },
      { type: 'boss', count: 1, intervalMs: 1400, delayBeforeMs: 600 },
      { type: 'fast', count: 10, intervalMs: 380, delayBeforeMs: 600 },
      { type: 'boss', count: 1, intervalMs: 1600, delayBeforeMs: 1000 },
    ],
  },
]

export const TOTAL_WAVES = WAVE_DEFINITIONS.length

export function isValidGridCoord(col: number, row: number, cols = GRID_COLS, rows = GRID_ROWS): boolean {
  return (
    Number.isInteger(col) &&
    Number.isInteger(row) &&
    col >= 0 &&
    col < cols &&
    row >= 0 &&
    row < rows
  )
}

export function isPathCell(col: number, row: number): boolean {
  if (!Number.isInteger(col) || !Number.isInteger(row)) return false
  return PATH_KEY_SET.has(`${col},${row}`)
}

export function isValidTowerType(type: unknown): type is TowerType {
  return typeof type === 'string' && (type === 'arrow' || type === 'frost' || type === 'cannon')
}

export function getTowerLevelSpec(type: TowerType, level: number): TowerLevelSpec {
  const spec = TOWER_SPECS[type]
  const clamped = Math.max(1, Math.min(MAX_TOWER_LEVEL, Math.floor(level)))
  return spec.levels[clamped - 1]
}

export function getUpgradeCost(tower: Tower): number | null {
  if (tower.level >= MAX_TOWER_LEVEL) return null
  return TOWER_SPECS[tower.type].levels[tower.level].upgradeCost
}

export function getSellValue(tower: Tower): number {
  return Math.floor(tower.totalInvested * SELL_REFUND_RATIO)
}

export function canPlaceTower(state: TowerDefenseState, type: TowerType, col: number, row: number): boolean {
  if (state.status === 'won' || state.status === 'lost') return false
  if (!isValidTowerType(type)) return false
  if (!isValidGridCoord(col, row, state.cols, state.rows)) return false
  if (isPathCell(col, row)) return false
  if (state.gold < TOWER_SPECS[type].cost) return false
  if (state.towers.some(t => t.col === col && t.row === row)) return false
  return true
}

export function buildSpawnQueue(waveDef: WaveDefinition): SpawnQueueEntry[] {
  const queue: SpawnQueueEntry[] = []
  let t = 0
  for (const group of waveDef.groups) {
    if (group.delayBeforeMs && group.delayBeforeMs > 0) {
      t += group.delayBeforeMs
    }
    const rewardBonus = Math.max(0, waveDef.wave - 1) * 1
    for (let i = 0; i < group.count; i++) {
      queue.push({
        enemyType: group.type,
        spawnAtMs: t,
        hpScale: waveDef.hpScale,
        rewardBonus,
      })
      t += group.intervalMs
    }
  }
  return queue
}

export function createGame(): TowerDefenseState {
  return {
    cols: GRID_COLS,
    rows: GRID_ROWS,
    pathCells: PATH_CELLS,
    status: 'ready',
    previousActiveStatus: 'ready',
    gold: INITIAL_GOLD,
    lives: INITIAL_LIVES,
    maxLives: INITIAL_LIVES,
    score: 0,
    wave: 0,
    totalWaves: TOTAL_WAVES,
    kills: 0,
    leaks: 0,
    speedMultiplier: 1,
    waveElapsedMs: 0,
    totalElapsedMs: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    spawnQueue: [],
    selectedTowerId: null,
    nextTowerId: 1,
    nextEnemyId: 1,
    nextProjectileId: 1,
    eventSeq: 0,
    lastEvents: [],
  }
}

export function restartGame(): TowerDefenseState {
  return createGame()
}

export function placeTower(
  state: TowerDefenseState,
  type: TowerType,
  col: number,
  row: number
): TowerDefenseState {
  if (!canPlaceTower(state, type, col, row)) return state

  const cost = TOWER_SPECS[type].cost
  const newTower: Tower = {
    id: state.nextTowerId,
    type,
    col,
    row,
    level: 1,
    totalInvested: cost,
    cooldownMs: 0,
    angle: 0,
    targetMode: 'first',
    kills: 0,
    damageDealt: 0,
  }
  const eventSeq = state.eventSeq + 1
  return {
    ...state,
    gold: state.gold - cost,
    towers: [...state.towers, newTower],
    selectedTowerId: newTower.id,
    nextTowerId: state.nextTowerId + 1,
    eventSeq,
    lastEvents: [
      {
        seq: eventSeq,
        type: 'build',
        x: col + 0.5,
        y: row + 0.5,
        towerType: type,
        gold: -cost,
      },
    ],
  }
}

export function upgradeTower(state: TowerDefenseState, towerId: number): TowerDefenseState {
  if (state.status === 'won' || state.status === 'lost') return state
  if (!Number.isInteger(towerId)) return state

  const idx = state.towers.findIndex(t => t.id === towerId)
  if (idx === -1) return state

  const tower = state.towers[idx]
  const cost = getUpgradeCost(tower)
  if (cost === null || state.gold < cost) return state

  const upgraded: Tower = {
    ...tower,
    level: tower.level + 1,
    totalInvested: tower.totalInvested + cost,
  }
  const towers = state.towers.slice()
  towers[idx] = upgraded
  const eventSeq = state.eventSeq + 1
  return {
    ...state,
    gold: state.gold - cost,
    towers,
    eventSeq,
    lastEvents: [
      {
        seq: eventSeq,
        type: 'upgrade',
        x: tower.col + 0.5,
        y: tower.row + 0.5,
        towerType: tower.type,
        gold: -cost,
      },
    ],
  }
}

export function sellTower(state: TowerDefenseState, towerId: number): TowerDefenseState {
  if (state.status === 'won' || state.status === 'lost') return state
  if (!Number.isInteger(towerId)) return state

  const tower = state.towers.find(t => t.id === towerId)
  if (!tower) return state

  const refund = getSellValue(tower)
  const eventSeq = state.eventSeq + 1
  return {
    ...state,
    gold: state.gold + refund,
    towers: state.towers.filter(t => t.id !== towerId),
    selectedTowerId: state.selectedTowerId === towerId ? null : state.selectedTowerId,
    eventSeq,
    lastEvents: [
      {
        seq: eventSeq,
        type: 'sell',
        x: tower.col + 0.5,
        y: tower.row + 0.5,
        towerType: tower.type,
        gold: refund,
      },
    ],
  }
}

export function selectTower(state: TowerDefenseState, towerId: number | null): TowerDefenseState {
  if (towerId === null) {
    if (state.selectedTowerId === null) return state
    return { ...state, selectedTowerId: null }
  }
  if (!Number.isInteger(towerId)) return state
  if (!state.towers.some(t => t.id === towerId)) return state
  return { ...state, selectedTowerId: towerId }
}

export function setTowerTargetMode(
  state: TowerDefenseState,
  towerId: number,
  mode: TargetMode
): TowerDefenseState {
  if (state.status === 'won' || state.status === 'lost') return state
  if (!Number.isInteger(towerId)) return state
  if (mode !== 'first' && mode !== 'strong' && mode !== 'closest') return state

  const idx = state.towers.findIndex(t => t.id === towerId)
  if (idx === -1) return state
  if (state.towers[idx].targetMode === mode) return state

  const towers = state.towers.slice()
  towers[idx] = { ...towers[idx], targetMode: mode }
  return { ...state, towers }
}

export function startNextWave(state: TowerDefenseState): TowerDefenseState {
  if (state.status !== 'ready' && state.status !== 'wave_clear') return state
  if (state.wave >= state.totalWaves) return state

  const nextWaveNum = state.wave + 1
  const waveDef = WAVE_DEFINITIONS[nextWaveNum - 1]
  const spawnQueue = buildSpawnQueue(waveDef)
  const eventSeq = state.eventSeq + 1
  const startCell = state.pathCells[0]

  return {
    ...state,
    status: 'playing',
    previousActiveStatus: 'playing',
    wave: nextWaveNum,
    waveElapsedMs: 0,
    spawnQueue,
    eventSeq,
    lastEvents: [
      {
        seq: eventSeq,
        type: 'wave_start',
        x: startCell.col + 0.5,
        y: startCell.row + 0.5,
      },
    ],
  }
}

export function togglePause(state: TowerDefenseState): TowerDefenseState {
  if (state.status === 'won' || state.status === 'lost') return state
  if (state.status === 'paused') {
    return {
      ...state,
      status: state.previousActiveStatus,
    }
  }
  return {
    ...state,
    status: 'paused',
    previousActiveStatus: state.status,
  }
}

export function setSpeedMultiplier(state: TowerDefenseState, speed: 1 | 2): TowerDefenseState {
  if (speed !== 1 && speed !== 2) return state
  if (state.speedMultiplier === speed) return state
  return { ...state, speedMultiplier: speed }
}

function chooseTarget(tower: Tower, enemies: readonly Enemy[], range: number): Enemy | null {
  const tx = tower.col + 0.5
  const ty = tower.row + 0.5
  const rangeSq = range * range
  let best: Enemy | null = null
  let bestMetric = -Infinity

  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue
    const dx = enemy.x - tx
    const dy = enemy.y - ty
    const distSq = dx * dx + dy * dy
    if (distSq > rangeSq) continue

    let metric: number
    if (tower.targetMode === 'strong') {
      metric = enemy.hp * 1000 + enemy.progress
    } else if (tower.targetMode === 'closest') {
      metric = -distSq
    } else {
      metric = enemy.progress
    }

    if (metric > bestMetric) {
      bestMetric = metric
      best = enemy
    }
  }
  return best
}

function createEnemy(
  id: number,
  entry: SpawnQueueEntry,
  pathCells: readonly GridCoord[],
  rng: RngFn
): Enemy {
  const spec = ENEMY_SPECS[entry.enemyType]
  const start = pathCells[0]
  // Slight bounded speed jitter when custom rng varies (0.97..1.03)
  const r = Math.max(0, Math.min(1, rng()))
  const speedJitter = 0.97 + r * 0.06
  const maxHp = Math.max(1, Math.round(spec.baseHp * entry.hpScale))
  return {
    id,
    type: entry.enemyType,
    x: start.col + 0.5,
    y: start.row + 0.5,
    hp: maxHp,
    maxHp,
    baseSpeed: spec.speed * speedJitter,
    reward: spec.reward + entry.rewardBonus,
    score: spec.score,
    leakDamage: spec.leakDamage,
    pathIndex: 0,
    progress: 0,
    slowFactor: 1,
    slowTimerMs: 0,
    hitFlashMs: 0,
  }
}

export function stepGame(
  state: TowerDefenseState,
  dtMs: number = FIXED_STEP_MS,
  rng: RngFn = Math.random
): TowerDefenseState {
  if (state.status !== 'playing') return state
  if (!Number.isFinite(dtMs) || dtMs <= 0) return state

  // Clamp single step to avoid tunneling on large dt
  const stepMs = Math.min(dtMs, 200)
  const dtSec = stepMs / 1000

  let gold = state.gold
  let lives = state.lives
  let score = state.score
  let kills = state.kills
  let leaks = state.leaks
  let nextEnemyId = state.nextEnemyId
  let nextProjectileId = state.nextProjectileId
  let eventSeq = state.eventSeq
  const events: TowerDefenseEvent[] = []
  const waveElapsedMs = state.waveElapsedMs + stepMs
  const totalElapsedMs = state.totalElapsedMs + stepMs

  const pathCells = state.pathCells
  const lastPathIdx = pathCells.length - 1

  // Clone active collections (strict immutability)
  const enemies: Enemy[] = state.enemies.map(e => ({ ...e }))
  const towers: Tower[] = state.towers.map(t => ({ ...t }))
  const remainingQueue: SpawnQueueEntry[] = []

  // 1. Spawn enemies due by waveElapsedMs
  for (const entry of state.spawnQueue) {
    if (entry.spawnAtMs <= waveElapsedMs) {
      enemies.push(createEnemy(nextEnemyId++, entry, pathCells, rng))
    } else {
      remainingQueue.push(entry)
    }
  }

  // 2. Move enemies along fixed path & handle leaks
  const aliveEnemies: Enemy[] = []
  for (const enemy of enemies) {
    if (enemy.slowTimerMs > 0) {
      enemy.slowTimerMs = Math.max(0, enemy.slowTimerMs - stepMs)
      if (enemy.slowTimerMs === 0) enemy.slowFactor = 1
    }
    if (enemy.hitFlashMs > 0) {
      enemy.hitFlashMs = Math.max(0, enemy.hitFlashMs - stepMs)
    }

    let moveLeft = enemy.baseSpeed * enemy.slowFactor * dtSec
    let leaked = false

    while (moveLeft > 0) {
      if (enemy.pathIndex >= lastPathIdx) {
        leaked = true
        break
      }
      const nextNode = pathCells[enemy.pathIndex + 1]
      const targetX = nextNode.col + 0.5
      const targetY = nextNode.row + 0.5
      const dx = targetX - enemy.x
      const dy = targetY - enemy.y
      const dist = Math.hypot(dx, dy)

      if (dist <= moveLeft || dist < 1e-9) {
        enemy.x = targetX
        enemy.y = targetY
        enemy.progress += dist
        enemy.pathIndex += 1
        moveLeft -= dist
        if (enemy.pathIndex >= lastPathIdx) {
          leaked = true
          break
        }
      } else {
        enemy.x += (dx / dist) * moveLeft
        enemy.y += (dy / dist) * moveLeft
        enemy.progress += moveLeft
        moveLeft = 0
      }
    }

    if (leaked) {
      lives = Math.max(0, lives - enemy.leakDamage)
      leaks += 1
      eventSeq += 1
      events.push({
        seq: eventSeq,
        type: 'leak',
        x: enemy.x,
        y: enemy.y,
        enemyType: enemy.type,
        damage: enemy.leakDamage,
      })
    } else {
      aliveEnemies.push(enemy)
    }
  }

  // 3. Towers acquire targets & fire projectiles
  const projectiles: Projectile[] = state.projectiles.map(p => ({ ...p }))
  for (const tower of towers) {
    if (tower.cooldownMs > 0) {
      tower.cooldownMs = Math.max(0, tower.cooldownMs - stepMs)
    }
    const spec = getTowerLevelSpec(tower.type, tower.level)
    const target = chooseTarget(tower, aliveEnemies, spec.range)
    if (target) {
      const tx = tower.col + 0.5
      const ty = tower.row + 0.5
      tower.angle = Math.atan2(target.y - ty, target.x - tx)

      if (tower.cooldownMs <= 0) {
        const cooldownInterval = 1000 / spec.fireRate
        tower.cooldownMs = cooldownInterval
        const proj: Projectile = {
          id: nextProjectileId++,
          towerId: tower.id,
          towerType: tower.type,
          targetId: target.id,
          x: tx,
          y: ty,
          targetX: target.x,
          targetY: target.y,
          speed: spec.projectileSpeed,
          damage: spec.damage,
          splashRadius: spec.splashRadius,
          slowFactor: spec.slowFactor,
          slowDurationMs: spec.slowDurationMs,
        }
        projectiles.push(proj)
        eventSeq += 1
        events.push({
          seq: eventSeq,
          type: 'shot',
          x: tx,
          y: ty,
          towerType: tower.type,
        })
      }
    }
  }

  // 4. Advance projectiles & apply damage / slow / splash
  const enemyById = new Map<number, Enemy>()
  for (const e of aliveEnemies) enemyById.set(e.id, e)
  const towerById = new Map<number, Tower>()
  for (const t of towers) towerById.set(t.id, t)

  const activeProjectiles: Projectile[] = []
  for (const proj of projectiles) {
    const tracked = enemyById.get(proj.targetId)
    if (tracked && tracked.hp > 0) {
      proj.targetX = tracked.x
      proj.targetY = tracked.y
    }
    const dx = proj.targetX - proj.x
    const dy = proj.targetY - proj.y
    const dist = Math.hypot(dx, dy)
    const travel = proj.speed * dtSec

    if (dist <= travel || dist <= 0.14) {
      const impactX = proj.targetX
      const impactY = proj.targetY
      const shooter = towerById.get(proj.towerId)

      const hitTargets: Enemy[] = []
      if (proj.splashRadius > 0) {
        const rSq = proj.splashRadius * proj.splashRadius
        for (const e of aliveEnemies) {
          if (e.hp <= 0) continue
          const ex = e.x - impactX
          const ey = e.y - impactY
          if (ex * ex + ey * ey <= rSq) {
            hitTargets.push(e)
          }
        }
      } else if (tracked && tracked.hp > 0) {
        hitTargets.push(tracked)
      }

      eventSeq += 1
      events.push({
        seq: eventSeq,
        type: 'hit',
        x: impactX,
        y: impactY,
        towerType: proj.towerType,
        damage: proj.damage,
        splashRadius: proj.splashRadius,
      })

      for (const e of hitTargets) {
        const dealt = Math.min(e.hp, proj.damage)
        e.hp -= proj.damage
        e.hitFlashMs = 110
        if (shooter) shooter.damageDealt += dealt
        if (proj.slowFactor < 1) {
          if (proj.slowFactor <= e.slowFactor || e.slowTimerMs === 0) {
            e.slowFactor = Math.min(e.slowFactor, proj.slowFactor)
            e.slowTimerMs = Math.max(e.slowTimerMs, proj.slowDurationMs)
          } else {
            e.slowTimerMs = Math.max(e.slowTimerMs, proj.slowDurationMs)
          }
        }
        if (e.hp <= 0) {
          gold += e.reward
          score += e.score
          kills += 1
          if (shooter) shooter.kills += 1
          eventSeq += 1
          events.push({
            seq: eventSeq,
            type: 'kill',
            x: e.x,
            y: e.y,
            enemyType: e.type,
            gold: e.reward,
          })
        }
      }
    } else {
      proj.x += (dx / dist) * travel
      proj.y += (dy / dist) * travel
      activeProjectiles.push(proj)
    }
  }

  const survivingEnemies = aliveEnemies.filter(e => e.hp > 0)

  // 5. Determine win/loss/wave-clear status
  let status: GameStatus = state.status
  let previousActiveStatus: 'ready' | 'playing' | 'wave_clear' = 'playing'
  let finalProjectiles = activeProjectiles

  if (lives <= 0) {
    status = 'lost'
    finalProjectiles = []
    eventSeq += 1
    events.push({
      seq: eventSeq,
      type: 'lost',
      x: pathCells[lastPathIdx].col + 0.5,
      y: pathCells[lastPathIdx].row + 0.5,
    })
  } else if (remainingQueue.length === 0 && survivingEnemies.length === 0) {
    const waveDef = WAVE_DEFINITIONS[state.wave - 1]
    const bonus = waveDef ? waveDef.bonusGold : 0
    gold += bonus
    score += state.wave * 50
    finalProjectiles = []
    if (state.wave >= state.totalWaves) {
      status = 'won'
      score += lives * 25
      eventSeq += 1
      events.push({
        seq: eventSeq,
        type: 'won',
        x: state.cols / 2,
        y: state.rows / 2,
        gold: bonus,
      })
    } else {
      status = 'wave_clear'
      previousActiveStatus = 'wave_clear'
      eventSeq += 1
      events.push({
        seq: eventSeq,
        type: 'wave_clear',
        x: state.cols / 2,
        y: state.rows / 2,
        gold: bonus,
      })
    }
  }

  return {
    ...state,
    status,
    previousActiveStatus,
    gold,
    lives,
    score,
    kills,
    leaks,
    waveElapsedMs,
    totalElapsedMs,
    towers,
    enemies: survivingEnemies,
    projectiles: finalProjectiles,
    spawnQueue: remainingQueue,
    nextEnemyId,
    nextProjectileId,
    eventSeq,
    lastEvents: events,
  }
}

export function getWaveEnemySummary(waveNumber: number): { type: EnemyType; count: number }[] {
  if (!Number.isInteger(waveNumber) || waveNumber < 1 || waveNumber > TOTAL_WAVES) return []
  const def = WAVE_DEFINITIONS[waveNumber - 1]
  const counts = new Map<EnemyType, number>()
  for (const g of def.groups) {
    counts.set(g.type, (counts.get(g.type) ?? 0) + g.count)
  }
  return Array.from(counts.entries()).map(([type, count]) => ({ type, count }))
}
