// Pure frontend Space Shooter state machine & physics engine.
// Zero external dependencies, zero network requests, zero persistence.

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type GameStatus = 'ready' | 'playing' | 'paused' | 'won' | 'lost'
export type EnemyKind = 'scout' | 'striker' | 'gunship' | 'boss'
export type PowerUpKind = 'weapon' | 'shield' | 'life' | 'score'
export type BossPhase = 1 | 2 | 3
export type RngFn = () => number

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface PlayerBullet {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  damage: number
  width: number
  height: number
  kind: 'laser' | 'plasma'
}

export interface EnemyBullet {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  kind: 'orb' | 'bolt' | 'ring'
}

export interface Enemy {
  id: number
  kind: EnemyKind
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  hp: number
  maxHp: number
  scoreValue: number
  fireCooldownMs: number
  ageMs: number
  baseX: number
  waveAmp: number
  waveFreq: number
  phase?: BossPhase
  targetY?: number
  patternStep?: number
  escortCooldownMs?: number
  hitFlashMs: number
}

export interface PowerUp {
  id: number
  kind: PowerUpKind
  x: number
  y: number
  vy: number
  radius: number
  ageMs: number
}

export type SpaceShooterEventType =
  | 'start'
  | 'shoot'
  | 'hit'
  | 'enemy_destroyed'
  | 'wave_clear'
  | 'boss_spawn'
  | 'boss_phase'
  | 'powerup'
  | 'player_hit'
  | 'shield_break'
  | 'victory'
  | 'game_over'

export interface SpaceShooterEvent {
  seq: number
  type: SpaceShooterEventType
  x?: number
  y?: number
  enemyKind?: EnemyKind
  powerUpKind?: PowerUpKind
  scoreDelta?: number
  wave?: number
  bossPhase?: BossPhase
}

export interface StepInput {
  /** Normalized horizontal intent in [-1, 1] (-1 left, +1 right). */
  moveX?: number
  /** Normalized vertical intent in [-1, 1] (-1 up, +1 down). */
  moveY?: number
  /** Whether fire is held this step. */
  shoot?: boolean
}

export interface CreateGameOptions {
  spawnEnabled?: boolean
  startPlaying?: boolean
  initialWave?: number
  initialLives?: number
  initialWeaponLevel?: number
  initialShield?: boolean
}

export interface SpaceShooterState {
  worldWidth: number
  worldHeight: number
  playerX: number
  playerY: number
  playerWidth: number
  playerHeight: number
  lives: number
  maxLives: number
  shield: boolean
  weaponLevel: number
  maxWeaponLevel: number
  invincibleMs: number
  fireCooldownMs: number
  score: number
  wave: number
  totalWaves: number
  waveKills: number
  waveQuota: number
  waveBannerMs: number
  kills: number
  killsSincePowerUp: number
  spawnCooldownMs: number
  spawnEnabled: boolean
  elapsedMs: number
  scrollOffset: number
  nextEntityId: number
  playerBullets: PlayerBullet[]
  enemyBullets: EnemyBullet[]
  enemies: Enemy[]
  powerUps: PowerUp[]
  status: GameStatus
  eventSeq: number
  lastEvents: SpaceShooterEvent[]
}

export const WORLD_WIDTH = 480
export const WORLD_HEIGHT = 640

export const PLAYER_WIDTH = 40
export const PLAYER_HEIGHT = 44
export const PLAYER_HALF_W = PLAYER_WIDTH / 2
export const PLAYER_HALF_H = PLAYER_HEIGHT / 2
export const PLAYER_START_X = WORLD_WIDTH / 2
export const PLAYER_START_Y = WORLD_HEIGHT - 84
export const PLAYER_MIN_Y = 120
export const PLAYER_MAX_Y = WORLD_HEIGHT - PLAYER_HALF_H - 12
export const PLAYER_SPEED = 290 // px/s

// Forgiving inner hitbox so edge grazes feel fair like classic arcade shmups.
export const PLAYER_HITBOX_W = 18
export const PLAYER_HITBOX_H = 22

export const INITIAL_LIVES = 3
export const MAX_LIVES = 5
export const MAX_WEAPON_LEVEL = 4
export const INVINCIBLE_DURATION_MS = 1800
export const SHIELD_BREAK_INVINCIBLE_MS = 1000

export const FIXED_STEP_MS = 16
export const MAX_STEP_MS = 200
export const STAR_SCROLL_SPEED = 58 // px/s

export const TOTAL_WAVES = 5
export const BOSS_WAVE = TOTAL_WAVES
export const WAVE_BANNER_MS = 1800
export const MIN_SPAWN_GAP_X = 52

export const SCORE_VALUES = {
  scout: 100,
  striker: 200,
  gunship: 400,
  boss: 2000,
  powerUpWeaponOverflow: 300,
  powerUpShieldOverflow: 200,
  powerUpLifeOverflow: 400,
  powerUpScore: 250,
  waveClearUnit: 200,
} as const

export const BOSS_WIDTH = 128
export const BOSS_HEIGHT = 76
export const BOSS_MAX_HP = 120
export const BOSS_TARGET_Y = 108

const POWERUP_DROP_CHANCE = 0.22
const GUARANTEED_DROP_KILLS = 7
const POWERUP_FALL_SPEED = 96 // px/s
const POWERUP_RADIUS = 13

const ENEMY_SPECS: Record<Exclude<EnemyKind, 'boss'>, { width: number; height: number; hp: number; vy: number }> = {
  scout: { width: 32, height: 28, hp: 1, vy: 122 },
  striker: { width: 36, height: 32, hp: 2, vy: 92 },
  gunship: { width: 52, height: 42, hp: 5, vy: 58 },
}

const WAVE_CONFIGS: Record<
  number,
  { quota: number; spawnIntervalMs: number; strikerChance: number; gunshipChance: number }
> = {
  1: { quota: 10, spawnIntervalMs: 920, strikerChance: 0.15, gunshipChance: 0 },
  2: { quota: 14, spawnIntervalMs: 820, strikerChance: 0.4, gunshipChance: 0.08 },
  3: { quota: 18, spawnIntervalMs: 740, strikerChance: 0.42, gunshipChance: 0.2 },
  4: { quota: 22, spawnIntervalMs: 650, strikerChance: 0.45, gunshipChance: 0.28 },
  5: { quota: 1, spawnIntervalMs: 1200, strikerChance: 0, gunshipChance: 0 },
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

function safeRng(rng: RngFn | undefined): number {
  const raw = rng ? rng() : Math.random()
  if (!Number.isFinite(raw)) return 0.5
  return clamp(raw, 0, 0.999999)
}

function safeWave(wave: number | undefined): number {
  if (typeof wave !== 'number' || !Number.isInteger(wave)) return 1
  return clamp(wave, 1, TOTAL_WAVES)
}

function pushEvent(
  events: SpaceShooterEvent[],
  nextSeq: { value: number },
  event: Omit<SpaceShooterEvent, 'seq'>,
): void {
  nextSeq.value += 1
  events.push({ seq: nextSeq.value, ...event })
}

export function getWaveQuota(wave: number): number {
  const cfg = WAVE_CONFIGS[clamp(Math.floor(wave) || 1, 1, TOTAL_WAVES)]
  return cfg ? cfg.quota : WAVE_CONFIGS[1].quota
}

export function getBossPhaseForHp(hp: number, maxHp: number = BOSS_MAX_HP): BossPhase {
  const ratio = maxHp > 0 ? hp / maxHp : 0
  if (ratio <= 1 / 3) return 3
  if (ratio <= 2 / 3) return 2
  return 1
}

export function getPlayerHitbox(state: Pick<SpaceShooterState, 'playerX' | 'playerY'>): Rect {
  return {
    x: state.playerX - PLAYER_HITBOX_W / 2,
    y: state.playerY - PLAYER_HITBOX_H / 2,
    width: PLAYER_HITBOX_W,
    height: PLAYER_HITBOX_H,
  }
}

export function getPlayerPickupBox(state: Pick<SpaceShooterState, 'playerX' | 'playerY'>): Rect {
  return {
    x: state.playerX - PLAYER_HALF_W - 4,
    y: state.playerY - PLAYER_HALF_H - 4,
    width: PLAYER_WIDTH + 8,
    height: PLAYER_HEIGHT + 8,
  }
}

export function getEnemyHitbox(enemy: Pick<Enemy, 'x' | 'y' | 'width' | 'height' | 'kind'>): Rect {
  const trimX = enemy.kind === 'boss' ? 10 : 2
  const trimY = enemy.kind === 'boss' ? 8 : 2
  return {
    x: enemy.x - enemy.width / 2 + trimX,
    y: enemy.y - enemy.height / 2 + trimY,
    width: Math.max(4, enemy.width - trimX * 2),
    height: Math.max(4, enemy.height - trimY * 2),
  }
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

export function circleRectOverlap(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = clamp(cx, rect.x, rect.x + rect.width)
  const closestY = clamp(cy, rect.y, rect.y + rect.height)
  const dx = cx - closestX
  const dy = cy - closestY
  return dx * dx + dy * dy <= r * r
}

export function createEnemy(
  id: number,
  kind: EnemyKind,
  x: number,
  y: number,
  rng?: RngFn,
): Enemy {
  if (kind === 'boss') {
    return {
      id,
      kind: 'boss',
      x: WORLD_WIDTH / 2,
      y: -BOSS_HEIGHT,
      vx: 78,
      vy: 64,
      width: BOSS_WIDTH,
      height: BOSS_HEIGHT,
      hp: BOSS_MAX_HP,
      maxHp: BOSS_MAX_HP,
      scoreValue: SCORE_VALUES.boss,
      fireCooldownMs: 1100,
      ageMs: 0,
      baseX: WORLD_WIDTH / 2,
      waveAmp: 0,
      waveFreq: 0,
      phase: 1,
      targetY: BOSS_TARGET_Y,
      patternStep: 0,
      escortCooldownMs: 5200,
      hitFlashMs: 0,
    }
  }

  const spec = ENEMY_SPECS[kind]
  const clampedX = clamp(x, spec.width / 2 + 12, WORLD_WIDTH - spec.width / 2 - 12)
  const waveAmp = kind === 'striker' ? 38 + safeRng(rng) * 28 : 0
  const waveFreq = kind === 'striker' ? 0.0024 + safeRng(rng) * 0.0008 : 0
  return {
    id,
    kind,
    x: clampedX,
    y,
    vx: 0,
    vy: spec.vy,
    width: spec.width,
    height: spec.height,
    hp: spec.hp,
    maxHp: spec.hp,
    scoreValue: SCORE_VALUES[kind],
    fireCooldownMs:
      kind === 'gunship' ? 950 + Math.round(safeRng(rng) * 450) : kind === 'striker' ? 1150 + Math.round(safeRng(rng) * 500) : 999999,
    ageMs: 0,
    baseX: clampedX,
    waveAmp,
    waveFreq,
    hitFlashMs: 0,
  }
}

export function createGame(options: CreateGameOptions = {}): SpaceShooterState {
  const wave = safeWave(options.initialWave)
  const maxLives = MAX_LIVES
  const lives =
    typeof options.initialLives === 'number' && Number.isInteger(options.initialLives)
      ? clamp(options.initialLives, 1, maxLives)
      : INITIAL_LIVES
  const weaponLevel =
    typeof options.initialWeaponLevel === 'number' && Number.isInteger(options.initialWeaponLevel)
      ? clamp(options.initialWeaponLevel, 1, MAX_WEAPON_LEVEL)
      : 1

  const startPlaying = Boolean(options.startPlaying)
  const state: SpaceShooterState = {
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
    playerX: PLAYER_START_X,
    playerY: PLAYER_START_Y,
    playerWidth: PLAYER_WIDTH,
    playerHeight: PLAYER_HEIGHT,
    lives,
    maxLives,
    shield: Boolean(options.initialShield),
    weaponLevel,
    maxWeaponLevel: MAX_WEAPON_LEVEL,
    invincibleMs: 0,
    fireCooldownMs: 0,
    score: 0,
    wave,
    totalWaves: TOTAL_WAVES,
    waveKills: 0,
    waveQuota: getWaveQuota(wave),
    waveBannerMs: startPlaying ? WAVE_BANNER_MS : 0,
    kills: 0,
    killsSincePowerUp: 0,
    spawnCooldownMs: 320,
    spawnEnabled: options.spawnEnabled ?? true,
    elapsedMs: 0,
    scrollOffset: 0,
    nextEntityId: 1,
    playerBullets: [],
    enemyBullets: [],
    enemies: [],
    powerUps: [],
    status: startPlaying ? 'playing' : 'ready',
    eventSeq: startPlaying ? 1 : 0,
    lastEvents: startPlaying ? [{ seq: 1, type: 'start', wave }] : [],
  }
  return state
}

export function startGame(state: SpaceShooterState): SpaceShooterState {
  if (state.status !== 'ready') return state
  const eventSeq = state.eventSeq + 1
  return {
    ...state,
    status: 'playing',
    waveBannerMs: WAVE_BANNER_MS,
    eventSeq,
    lastEvents: [{ seq: eventSeq, type: 'start', wave: state.wave }],
  }
}

export function togglePause(state: SpaceShooterState): SpaceShooterState {
  if (state.status === 'playing') {
    return { ...state, status: 'paused', lastEvents: [] }
  }
  if (state.status === 'paused') {
    return { ...state, status: 'playing', lastEvents: [] }
  }
  return state
}

export function restartGame(
  _state: SpaceShooterState,
  options: CreateGameOptions = {},
): SpaceShooterState {
  return createGame({
    ...options,
    startPlaying: options.startPlaying ?? true,
  })
}

export function movePlayerTo(
  state: SpaceShooterState,
  x: number,
  y: number,
): SpaceShooterState {
  if (state.status !== 'playing') return state
  if (!Number.isFinite(x) || !Number.isFinite(y)) return state
  const nextX = clamp(x, PLAYER_HALF_W, state.worldWidth - PLAYER_HALF_W)
  const nextY = clamp(y, PLAYER_MIN_Y, PLAYER_MAX_Y)
  if (nextX === state.playerX && nextY === state.playerY) return state
  return {
    ...state,
    playerX: nextX,
    playerY: nextY,
  }
}

function getFireCooldownForLevel(weaponLevel: number): number {
  switch (weaponLevel) {
    case 4:
      return 125
    case 3:
      return 140
    case 2:
      return 152
    default:
      return 168
  }
}

function spawnPlayerVolley(
  nextId: { value: number },
  x: number,
  y: number,
  weaponLevel: number,
): PlayerBullet[] {
  const bullets: PlayerBullet[] = []
  const muzzleY = y - PLAYER_HALF_H + 2
  const speed = 560

  const add = (ox: number, vx: number, vy: number, damage: number, kind: 'laser' | 'plasma') => {
    nextId.value += 1
    bullets.push({
      id: nextId.value,
      x: x + ox,
      y: muzzleY,
      vx,
      vy,
      damage,
      width: kind === 'plasma' ? 8 : 5,
      height: kind === 'plasma' ? 18 : 14,
      kind,
    })
  }

  if (weaponLevel <= 1) {
    add(0, 0, -speed, 1, 'laser')
  } else if (weaponLevel === 2) {
    add(-9, 0, -speed, 1, 'laser')
    add(9, 0, -speed, 1, 'laser')
  } else if (weaponLevel === 3) {
    add(0, 0, -speed, 1, 'laser')
    add(-10, -88, -speed * 0.98, 1, 'laser')
    add(10, 88, -speed * 0.98, 1, 'laser')
  } else {
    add(0, 0, -speed * 1.05, 2, 'plasma')
    add(-12, -102, -speed * 0.97, 1, 'laser')
    add(12, 102, -speed * 0.97, 1, 'laser')
  }
  return bullets
}

function pickPowerUpKind(state: SpaceShooterState, rng?: RngFn): PowerUpKind {
  const r = safeRng(rng)
  if (state.weaponLevel < state.maxWeaponLevel && r < 0.42) return 'weapon'
  if (!state.shield && r < 0.68) return 'shield'
  if (state.lives < state.maxLives && r < 0.84) return 'life'
  return 'score'
}

function applyPlayerHit(
  lives: { value: number },
  shield: { value: boolean },
  weaponLevel: { value: number },
  invincibleMs: { value: number },
  playerX: number,
  playerY: number,
  events: SpaceShooterEvent[],
  nextSeq: { value: number },
): boolean {
  if (invincibleMs.value > 0) return false
  if (shield.value) {
    shield.value = false
    invincibleMs.value = SHIELD_BREAK_INVINCIBLE_MS
    pushEvent(events, nextSeq, { type: 'shield_break', x: playerX, y: playerY })
    return false
  }
  lives.value = Math.max(0, lives.value - 1)
  weaponLevel.value = Math.max(1, weaponLevel.value - 1)
  invincibleMs.value = INVINCIBLE_DURATION_MS
  pushEvent(events, nextSeq, { type: 'player_hit', x: playerX, y: playerY })
  return lives.value <= 0
}

function chooseSpawnX(
  enemies: Enemy[],
  width: number,
  rng?: RngFn,
): number {
  const minX = width / 2 + 18
  const maxX = WORLD_WIDTH - width / 2 - 18
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = minX + safeRng(rng) * (maxX - minX)
    const tooClose = enemies.some(
      e => e.y < 120 && Math.abs(e.x - candidate) < Math.max(MIN_SPAWN_GAP_X, (e.width + width) * 0.65),
    )
    if (!tooClose) return candidate
  }
  return minX + safeRng(rng) * (maxX - minX)
}

function stepSingleTick(
  state: SpaceShooterState,
  dtMs: number,
  input: StepInput,
  rng?: RngFn,
): SpaceShooterState {
  const dt = dtMs / 1000
  const nextId = { value: state.nextEntityId }
  const nextSeq = { value: state.eventSeq }
  const events: SpaceShooterEvent[] = []

  const moveX = Number.isFinite(input.moveX) ? clamp(input.moveX as number, -1, 1) : 0
  const moveY = Number.isFinite(input.moveY) ? clamp(input.moveY as number, -1, 1) : 0
  // Normalize diagonal velocity so diagonal travel isn't faster than cardinal travel.
  const mag = Math.hypot(moveX, moveY)
  const dirX = mag > 1 ? moveX / mag : moveX
  const dirY = mag > 1 ? moveY / mag : moveY

  const playerX = clamp(
    state.playerX + dirX * PLAYER_SPEED * dt,
    PLAYER_HALF_W,
    state.worldWidth - PLAYER_HALF_W,
  )
  const playerY = clamp(
    state.playerY + dirY * PLAYER_SPEED * dt,
    PLAYER_MIN_Y,
    PLAYER_MAX_Y,
  )

  const lives = { value: state.lives }
  const shield = { value: state.shield }
  const weaponLevel = { value: state.weaponLevel }
  const invincibleMs = { value: Math.max(0, state.invincibleMs - dtMs) }
  let fireCooldownMs = Math.max(0, state.fireCooldownMs - dtMs)
  let waveBannerMs = Math.max(0, state.waveBannerMs - dtMs)
  let spawnCooldownMs = Math.max(0, state.spawnCooldownMs - dtMs)
  let score = state.score
  let wave = state.wave
  let waveKills = state.waveKills
  let waveQuota = state.waveQuota
  let kills = state.kills
  let killsSincePowerUp = state.killsSincePowerUp
  let status: GameStatus = state.status

  let playerBullets: PlayerBullet[] = state.playerBullets.map(b => ({
    ...b,
    x: b.x + b.vx * dt,
    y: b.y + b.vy * dt,
  }))
  let enemyBullets: EnemyBullet[] = state.enemyBullets.map(b => ({
    ...b,
    x: b.x + b.vx * dt,
    y: b.y + b.vy * dt,
  }))
  let enemies: Enemy[] = state.enemies.map(e => ({ ...e }))
  let powerUps: PowerUp[] = state.powerUps.map(p => ({
    ...p,
    y: p.y + p.vy * dt,
    ageMs: p.ageMs + dtMs,
  }))

  // 1. Player firing
  if (input.shoot && fireCooldownMs <= 0) {
    const volley = spawnPlayerVolley(nextId, playerX, playerY, weaponLevel.value)
    playerBullets.push(...volley)
    fireCooldownMs = getFireCooldownForLevel(weaponLevel.value)
    pushEvent(events, nextSeq, { type: 'shoot', x: playerX, y: playerY - PLAYER_HALF_H })
  }

  // 2. Spawning enemies / boss
  if (state.spawnEnabled) {
    const hasBoss = enemies.some(e => e.kind === 'boss')
    if (wave === BOSS_WAVE) {
      if (!hasBoss) {
        nextId.value += 1
        const boss = createEnemy(nextId.value, 'boss', WORLD_WIDTH / 2, -BOSS_HEIGHT, rng)
        enemies.push(boss)
        pushEvent(events, nextSeq, { type: 'boss_spawn', wave, x: boss.x, y: boss.targetY })
      }
    } else {
      const remainingToSpawn = waveQuota - waveKills - enemies.length
      if (remainingToSpawn > 0 && spawnCooldownMs <= 0 && enemies.length < 7) {
        const cfg = WAVE_CONFIGS[clamp(wave, 1, TOTAL_WAVES)]
        const r = safeRng(rng)
        let kind: Exclude<EnemyKind, 'boss'> = 'scout'
        if (r < cfg.gunshipChance) {
          kind = 'gunship'
        } else if (r < cfg.gunshipChance + cfg.strikerChance) {
          kind = 'striker'
        }
        const spec = ENEMY_SPECS[kind]
        const spawnX = chooseSpawnX(enemies, spec.width, rng)
        nextId.value += 1
        enemies.push(createEnemy(nextId.value, kind, spawnX, -spec.height / 2 - 4, rng))
        spawnCooldownMs = Math.round(cfg.spawnIntervalMs * (0.85 + safeRng(rng) * 0.3))
      }
    }
  }

  // 3. Move enemies & enemy fire
  const spawnedEscorts: Enemy[] = []
  for (const enemy of enemies) {
    enemy.ageMs += dtMs
    enemy.hitFlashMs = Math.max(0, enemy.hitFlashMs - dtMs)

    if (enemy.kind === 'boss') {
      const targetY = enemy.targetY ?? BOSS_TARGET_Y
      if (enemy.y < targetY) {
        enemy.y = Math.min(targetY, enemy.y + enemy.vy * dt)
      } else {
        const phase = getBossPhaseForHp(enemy.hp, enemy.maxHp)
        const speedMult = phase === 3 ? 1.55 : phase === 2 ? 1.25 : 1
        enemy.x += enemy.vx * speedMult * dt
        const minX = enemy.width / 2 + 16
        const maxX = WORLD_WIDTH - enemy.width / 2 - 16
        if (enemy.x <= minX) {
          enemy.x = minX
          enemy.vx = Math.abs(enemy.vx)
        } else if (enemy.x >= maxX) {
          enemy.x = maxX
          enemy.vx = -Math.abs(enemy.vx)
        }
        enemy.y = targetY + Math.sin(enemy.ageMs * 0.0022) * (phase === 3 ? 16 : 9)

        enemy.fireCooldownMs -= dtMs
        if (enemy.fireCooldownMs <= 0) {
          const step = (enemy.patternStep ?? 0) + 1
          enemy.patternStep = step
          if (phase === 1) {
            // 3-way fan downward
            for (const angleDeg of [-22, 0, 22]) {
              const rad = (angleDeg * Math.PI) / 180
              nextId.value += 1
              enemyBullets.push({
                id: nextId.value,
                x: enemy.x,
                y: enemy.y + enemy.height * 0.36,
                vx: Math.sin(rad) * 165,
                vy: Math.cos(rad) * 165,
                radius: 6,
                kind: 'orb',
              })
            }
            enemy.fireCooldownMs = 1150
          } else if (phase === 2) {
            if (step % 2 === 0) {
              // 5-way fan
              for (const angleDeg of [-36, -18, 0, 18, 36]) {
                const rad = (angleDeg * Math.PI) / 180
                nextId.value += 1
                enemyBullets.push({
                  id: nextId.value,
                  x: enemy.x,
                  y: enemy.y + enemy.height * 0.38,
                  vx: Math.sin(rad) * 182,
                  vy: Math.cos(rad) * 182,
                  radius: 6,
                  kind: 'bolt',
                })
              }
            } else {
              // Twin aimed bolts
              for (const ox of [-28, 28]) {
                const sx = enemy.x + ox
                const sy = enemy.y + enemy.height * 0.3
                const dx = playerX - sx
                const dy = playerY - sy
                const len = Math.max(1, Math.hypot(dx, dy))
                nextId.value += 1
                enemyBullets.push({
                  id: nextId.value,
                  x: sx,
                  y: sy,
                  vx: (dx / len) * 215,
                  vy: (dy / len) * 215,
                  radius: 6,
                  kind: 'bolt',
                })
              }
            }
            enemy.fireCooldownMs = 880
          } else {
            // Phase 3: radial ring burst alternating with fast aimed burst
            if (step % 2 === 0) {
              const count = 8
              const baseAngle = step * 0.35
              for (let i = 0; i < count; i++) {
                const ang = baseAngle + (i / count) * Math.PI * 2
                nextId.value += 1
                enemyBullets.push({
                  id: nextId.value,
                  x: enemy.x,
                  y: enemy.y + 10,
                  vx: Math.cos(ang) * 155,
                  vy: Math.sin(ang) * 155,
                  radius: 5.5,
                  kind: 'ring',
                })
              }
            } else {
              for (const angleDeg of [-28, -10, 10, 28]) {
                const rad = (angleDeg * Math.PI) / 180
                nextId.value += 1
                enemyBullets.push({
                  id: nextId.value,
                  x: enemy.x,
                  y: enemy.y + enemy.height * 0.38,
                  vx: Math.sin(rad) * 215,
                  vy: Math.cos(rad) * 215,
                  radius: 6,
                  kind: 'bolt',
                })
              }
            }
            enemy.fireCooldownMs = 740
          }
        }

        if (state.spawnEnabled && phase === 3) {
          enemy.escortCooldownMs = (enemy.escortCooldownMs ?? 5200) - dtMs
          if (enemy.escortCooldownMs <= 0 && enemies.length < 4) {
            nextId.value += 1
            const sx = enemy.x < WORLD_WIDTH / 2 ? WORLD_WIDTH - 64 : 64
            spawnedEscorts.push(createEnemy(nextId.value, 'scout', sx, -24, rng))
            enemy.escortCooldownMs = 5600
          }
        }
      }
      continue
    }

    enemy.y += enemy.vy * dt
    if (enemy.kind === 'striker') {
      enemy.x = clamp(
        enemy.baseX + Math.sin(enemy.ageMs * enemy.waveFreq) * enemy.waveAmp,
        enemy.width / 2 + 8,
        WORLD_WIDTH - enemy.width / 2 - 8,
      )
    }

    if (enemy.y > 16 && enemy.y < WORLD_HEIGHT - 120) {
      enemy.fireCooldownMs -= dtMs
      if (enemy.fireCooldownMs <= 0) {
        if (enemy.kind === 'striker') {
          const dx = playerX - enemy.x
          const dy = playerY - enemy.y
          const len = Math.max(1, Math.hypot(dx, dy))
          nextId.value += 1
          enemyBullets.push({
            id: nextId.value,
            x: enemy.x,
            y: enemy.y + enemy.height / 2,
            vx: (dx / len) * 168,
            vy: (dy / len) * 168,
            radius: 5,
            kind: 'orb',
          })
          enemy.fireCooldownMs = 1550
        } else if (enemy.kind === 'gunship') {
          for (const angleDeg of [-18, 0, 18]) {
            const rad = (angleDeg * Math.PI) / 180
            nextId.value += 1
            enemyBullets.push({
              id: nextId.value,
              x: enemy.x,
              y: enemy.y + enemy.height / 2,
              vx: Math.sin(rad) * 148,
              vy: Math.cos(rad) * 148,
              radius: 5.5,
              kind: 'bolt',
            })
          }
          enemy.fireCooldownMs = 1900
        }
      }
    }
  }
  if (spawnedEscorts.length > 0) {
    enemies.push(...spawnedEscorts)
  }

  // 4. Player bullets vs enemies
  const remainingPlayerBullets: PlayerBullet[] = []
  let bossDefeated = false

  for (const bullet of playerBullets) {
    if (bullet.y < -30 || bullet.y > WORLD_HEIGHT + 30 || bullet.x < -30 || bullet.x > WORLD_WIDTH + 30) {
      continue
    }
    const bulletRect: Rect = {
      x: bullet.x - bullet.width / 2,
      y: bullet.y - bullet.height / 2,
      width: bullet.width,
      height: bullet.height,
    }
    let hit = false
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue
      if (rectsOverlap(bulletRect, getEnemyHitbox(enemy))) {
        hit = true
        const prevPhase = enemy.phase
        enemy.hp = Math.max(0, enemy.hp - bullet.damage)
        enemy.hitFlashMs = 90
        pushEvent(events, nextSeq, {
          type: 'hit',
          x: bullet.x,
          y: bullet.y,
          enemyKind: enemy.kind,
        })

        if (enemy.kind === 'boss' && enemy.hp > 0) {
          const nextPhase = getBossPhaseForHp(enemy.hp, enemy.maxHp)
          if (nextPhase !== prevPhase) {
            enemy.phase = nextPhase
            pushEvent(events, nextSeq, {
              type: 'boss_phase',
              x: enemy.x,
              y: enemy.y,
              bossPhase: nextPhase,
            })
          }
        }

        if (enemy.hp <= 0) {
          score += enemy.scoreValue
          kills += 1
          killsSincePowerUp += 1
          if (enemy.kind === 'boss') {
            bossDefeated = true
            waveKills += 1
            pushEvent(events, nextSeq, {
              type: 'enemy_destroyed',
              x: enemy.x,
              y: enemy.y,
              enemyKind: 'boss',
              scoreDelta: enemy.scoreValue,
            })
          } else {
            if (wave < BOSS_WAVE) {
              waveKills += 1
            }
            pushEvent(events, nextSeq, {
              type: 'enemy_destroyed',
              x: enemy.x,
              y: enemy.y,
              enemyKind: enemy.kind,
              scoreDelta: enemy.scoreValue,
            })
            const shouldDrop =
              enemy.kind === 'gunship' ||
              killsSincePowerUp >= GUARANTEED_DROP_KILLS ||
              safeRng(rng) < POWERUP_DROP_CHANCE
            if (shouldDrop) {
              killsSincePowerUp = 0
              nextId.value += 1
              powerUps.push({
                id: nextId.value,
                kind: pickPowerUpKind(
                  { ...state, lives: lives.value, shield: shield.value, weaponLevel: weaponLevel.value },
                  rng,
                ),
                x: clamp(enemy.x, 24, WORLD_WIDTH - 24),
                y: enemy.y,
                vy: POWERUP_FALL_SPEED,
                radius: POWERUP_RADIUS,
                ageMs: 0,
              })
            }
          }
        }
        break
      }
    }
    if (!hit) {
      remainingPlayerBullets.push(bullet)
    }
  }
  playerBullets = remainingPlayerBullets
  enemies = enemies.filter(e => e.hp > 0 && e.y < WORLD_HEIGHT + e.height + 30)

  // Check boss victory immediately
  if (bossDefeated) {
    status = 'won'
    enemyBullets = []
    enemies = []
    pushEvent(events, nextSeq, { type: 'victory', wave, scoreDelta: SCORE_VALUES.boss })
    return {
      ...state,
      playerX,
      playerY,
      lives: lives.value,
      shield: shield.value,
      weaponLevel: weaponLevel.value,
      invincibleMs: invincibleMs.value,
      fireCooldownMs,
      score,
      wave,
      waveKills,
      waveQuota,
      waveBannerMs,
      kills,
      killsSincePowerUp,
      spawnCooldownMs,
      elapsedMs: state.elapsedMs + dtMs,
      scrollOffset: state.scrollOffset + STAR_SCROLL_SPEED * dt,
      nextEntityId: nextId.value,
      playerBullets,
      enemyBullets,
      enemies,
      powerUps,
      status,
      eventSeq: nextSeq.value,
      lastEvents: events,
    }
  }

  // 5. Power-up pickups
  const pickupBox = getPlayerPickupBox({ playerX, playerY })
  const remainingPowerUps: PowerUp[] = []
  for (const p of powerUps) {
    if (p.y > WORLD_HEIGHT + 30) continue
    if (circleRectOverlap(p.x, p.y, p.radius, pickupBox)) {
      let scoreDelta = 0
      if (p.kind === 'weapon') {
        if (weaponLevel.value < state.maxWeaponLevel) {
          weaponLevel.value += 1
        } else {
          scoreDelta = SCORE_VALUES.powerUpWeaponOverflow
        }
      } else if (p.kind === 'shield') {
        if (!shield.value) {
          shield.value = true
        } else {
          scoreDelta = SCORE_VALUES.powerUpShieldOverflow
        }
      } else if (p.kind === 'life') {
        if (lives.value < state.maxLives) {
          lives.value += 1
        } else {
          scoreDelta = SCORE_VALUES.powerUpLifeOverflow
        }
      } else {
        scoreDelta = SCORE_VALUES.powerUpScore
      }
      score += scoreDelta
      pushEvent(events, nextSeq, {
        type: 'powerup',
        x: p.x,
        y: p.y,
        powerUpKind: p.kind,
        scoreDelta,
      })
    } else {
      remainingPowerUps.push(p)
    }
  }
  powerUps = remainingPowerUps

  // 6. Enemy bullets vs player
  const playerBox = getPlayerHitbox({ playerX, playerY })
  const remainingEnemyBullets: EnemyBullet[] = []
  let playerDefeated = false

  for (const b of enemyBullets) {
    if (b.y < -30 || b.y > WORLD_HEIGHT + 30 || b.x < -30 || b.x > WORLD_WIDTH + 30) {
      continue
    }
    if (!playerDefeated && circleRectOverlap(b.x, b.y, b.radius - 1, playerBox)) {
      if (invincibleMs.value <= 0) {
        playerDefeated = applyPlayerHit(
          lives,
          shield,
          weaponLevel,
          invincibleMs,
          playerX,
          playerY,
          events,
          nextSeq,
        )
        continue
      }
    }
    remainingEnemyBullets.push(b)
  }
  enemyBullets = remainingEnemyBullets

  // 7. Enemy bodies vs player
  if (!playerDefeated) {
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue
      if (rectsOverlap(playerBox, getEnemyHitbox(enemy))) {
        if (invincibleMs.value <= 0) {
          playerDefeated = applyPlayerHit(
            lives,
            shield,
            weaponLevel,
            invincibleMs,
            playerX,
            playerY,
            events,
            nextSeq,
          )
          if (enemy.kind !== 'boss') {
            enemy.hp = 0
            pushEvent(events, nextSeq, {
              type: 'enemy_destroyed',
              x: enemy.x,
              y: enemy.y,
              enemyKind: enemy.kind,
            })
          }
          if (playerDefeated) break
        }
      }
    }
    enemies = enemies.filter(e => e.hp > 0)
  }

  if (playerDefeated) {
    status = 'lost'
    pushEvent(events, nextSeq, { type: 'game_over', x: playerX, y: playerY, wave })
  } else if (wave < BOSS_WAVE && waveKills >= waveQuota && enemies.length === 0) {
    // 8. Wave progression
    const clearBonus = wave * SCORE_VALUES.waveClearUnit
    score += clearBonus
    pushEvent(events, nextSeq, { type: 'wave_clear', wave, scoreDelta: clearBonus })
    wave += 1
    waveKills = 0
    waveQuota = getWaveQuota(wave)
    waveBannerMs = WAVE_BANNER_MS
    spawnCooldownMs = 650
  }

  return {
    ...state,
    playerX,
    playerY,
    lives: lives.value,
    shield: shield.value,
    weaponLevel: weaponLevel.value,
    invincibleMs: invincibleMs.value,
    fireCooldownMs,
    score,
    wave,
    waveKills,
    waveQuota,
    waveBannerMs,
    kills,
    killsSincePowerUp,
    spawnCooldownMs,
    elapsedMs: state.elapsedMs + dtMs,
    scrollOffset: state.scrollOffset + STAR_SCROLL_SPEED * dt,
    nextEntityId: nextId.value,
    playerBullets,
    enemyBullets,
    enemies,
    powerUps,
    status,
    eventSeq: nextSeq.value,
    lastEvents: events,
  }
}

/**
 * Advances the Space Shooter simulation by a positive integer step in milliseconds.
 * Non-integer, non-finite, or non-positive dtMs — or stepping while not 'playing' —
 * safely returns the original state reference unchanged without mutation.
 */
export function stepGame(
  state: SpaceShooterState,
  dtMs: number,
  input: StepInput = {},
  rng?: RngFn,
): SpaceShooterState {
  if (state.status !== 'playing') return state
  if (typeof dtMs !== 'number' || !Number.isInteger(dtMs) || dtMs <= 0) {
    return state
  }

  let remaining = Math.min(dtMs, MAX_STEP_MS)
  let current = state
  const allEvents: SpaceShooterEvent[] = []

  while (remaining > 0 && current.status === 'playing') {
    const chunk = Math.min(remaining, FIXED_STEP_MS)
    current = stepSingleTick(current, chunk, input, rng)
    if (current.lastEvents.length > 0) {
      allEvents.push(...current.lastEvents)
    }
    remaining -= chunk
  }

  return {
    ...current,
    lastEvents: allEvents,
  }
}
