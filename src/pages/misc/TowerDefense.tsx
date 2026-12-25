import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpCircle,
  Award,
  Coins,
  Crosshair,
  FastForward,
  Flame,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Snowflake,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  CELL_SIZE,
  FIXED_STEP_MS,
  GRID_COLS,
  GRID_ROWS,
  MAX_TOWER_LEVEL,
  PATH_CELLS,
  TOWER_SPECS,
  TOWER_TYPES,
  canPlaceTower,
  createGame,
  getSellValue,
  getTowerLevelSpec,
  getUpgradeCost,
  getWaveEnemySummary,
  isPathCell,
  placeTower,
  restartGame,
  selectTower,
  sellTower,
  setSpeedMultiplier,
  setTowerTargetMode,
  startNextWave,
  stepGame,
  togglePause,
  upgradeTower,
  type Enemy,
  type EnemyType,
  type Projectile,
  type SupportedLocale,
  type TargetMode,
  type Tower,
  type TowerDefenseEvent,
  type TowerDefenseState,
  type TowerType,
} from '../../lib/towerDefense'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface Shockwave {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  color: string
}

interface FloatingText {
  x: number
  y: number
  vy: number
  life: number
  maxLife: number
  text: string
  color: string
}

interface TowerCopy {
  name: string
  shortRole: string
  desc: string
}

interface TowerDefenseCopy {
  privacyBadge: string
  privacyNote: string
  waveLabel: string
  goldLabel: string
  livesLabel: string
  scoreLabel: string
  bestScoreLabel: string
  killsLabel: string
  winsLabel: string
  startWaveBtn: (nextWave: number) => string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  speedLabel: string
  shopTitle: string
  shopHint: string
  cancelSelectBtn: string
  towers: Record<TowerType, TowerCopy>
  enemyNames: Record<EnemyType, string>
  upcomingWaveLabel: (wave: number) => string
  allWavesCleared: string
  selectedTitle: string
  levelBadge: (level: number) => string
  damageLabel: string
  rangeLabel: string
  rateLabel: string
  splashLabel: string
  slowLabel: string
  towerKillsLabel: string
  targetModeLabel: string
  targetModes: Record<TargetMode, string>
  upgradeBtn: (cost: number) => string
  maxLevelLabel: string
  sellBtn: (refund: number) => string
  readyHint: string
  waveClearTitle: (wave: number) => string
  waveClearDesc: (nextWave: number) => string
  pausedTitle: string
  pausedHint: string
  wonTitle: string
  wonDesc: (score: number, kills: number, lives: number) => string
  lostTitle: string
  lostDesc: (wave: number, score: number, kills: number) => string
  statusReady: string
  statusPlaying: string
  statusWaveClear: string
  statusPaused: string
  statusWon: string
  statusLost: string
  howToTitle: string
  howToItems: string[]
  canvasAria: (wave: number, total: number, gold: number, lives: number, status: string) => string
  costUnit: string
  cellsUnit: string
  perSecUnit: string
  secUnit: string
}

const COPY: Record<SupportedLocale, TowerDefenseCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '地图寻路、防御塔索敌、波次生成与经济结算全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最高分与胜场仅暂存在当前页面，刷新即重置。',
    waveLabel: '波次',
    goldLabel: '金币',
    livesLabel: '生命',
    scoreLabel: '分数',
    bestScoreLabel: '本页最佳',
    killsLabel: '击杀',
    winsLabel: '通关',
    startWaveBtn: w => (w === 1 ? '开始第 1 波' : `下一波 (${w})`),
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    speedLabel: '速度',
    shopTitle: '建造防御塔',
    shopHint: '选中塔后点击草地建造（快捷键 1/2/3）',
    cancelSelectBtn: '取消建造',
    towers: {
      arrow: {
        name: '箭塔',
        shortRole: '单体·高射速',
        desc: '造价低、射速快，适合稳定清理单体步兵与疾行怪。',
      },
      frost: {
        name: '冰塔',
        shortRole: '减速·控场',
        desc: '小范围冰霜伤害并大幅减速，放在拐角收益最高。',
      },
      cannon: {
        name: '炮塔',
        shortRole: '范围·高伤',
        desc: '发射爆裂炮弹造成范围溅射，克制密集敌群与重甲。',
      },
    },
    enemyNames: {
      normal: '步兵',
      fast: '疾行',
      tank: '重甲',
      boss: '首领',
    },
    upcomingWaveLabel: w => `第 ${w} 波预告`,
    allWavesCleared: '全部波次已清除',
    selectedTitle: '已选防御塔',
    levelBadge: lvl => `Lv.${lvl}`,
    damageLabel: '伤害',
    rangeLabel: '射程',
    rateLabel: '射速',
    splashLabel: '溅射',
    slowLabel: '减速',
    towerKillsLabel: '击杀数',
    targetModeLabel: '索敌策略',
    targetModes: {
      first: '最前',
      strong: '最肉',
      closest: '最近',
    },
    upgradeBtn: cost => `升级 (${cost} 金)`,
    maxLevelLabel: '已满级',
    sellBtn: refund => `出售 (+${refund} 金)`,
    readyHint: '可先在草地上布防，再点击「开始第 1 波」',
    waveClearTitle: w => `第 ${w} 波守住！`,
    waveClearDesc: nextW => `趁间隙建造或升级防御塔，准备迎接第 ${nextW} 波`,
    pausedTitle: '游戏已暂停',
    pausedHint: '暂停期间仍可查看、建造、升级或出售防御塔',
    wonTitle: '防御成功！全部波次已击退',
    wonDesc: (score, kills, lives) => `最终得分 ${score}，击杀 ${kills} 名敌人，剩余生命 ${lives}。`,
    lostTitle: '防线失守',
    lostDesc: (wave, score, kills) => `坚持至第 ${wave} 波，得分 ${score}，击杀 ${kills} 名敌人。`,
    statusReady: '布防中',
    statusPlaying: '战斗中',
    statusWaveClear: '波次间隙',
    statusPaused: '已暂停',
    statusWon: '胜利',
    statusLost: '失败',
    howToTitle: '玩法说明',
    howToItems: [
      '点击下方或左侧塔种（或按 1/2/3），再点击地图绿色草地格子即可建塔。',
      '点击已有防御塔可查看射程、切换索敌策略（最前/最肉/最近）、升级（最高 Lv.3）或出售（返还 70% 总投入）。',
      '在拐角处布置冰塔减速配合炮塔范围溅射，是守住后期重甲与首领波次的关键。',
      '共 10 波敌人，第 5、8、10 波有强力首领出现；支持 1×/2× 倍速与空格键暂停/开始。',
    ],
    canvasAria: (w, total, gold, lives, status) =>
      `塔防游戏地图，当前第 ${w}/${total} 波，金币 ${gold}，生命 ${lives}，状态：${status}`,
    costUnit: '金',
    cellsUnit: '格',
    perSecUnit: '/秒',
    secUnit: '秒',
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Pathfinding, tower targeting, wave spawning, and economy run entirely in browser memory with zero network requests and no localStorage writes. Best score and wins persist only for this page session.',
    waveLabel: 'Wave',
    goldLabel: 'Gold',
    livesLabel: 'Lives',
    scoreLabel: 'Score',
    bestScoreLabel: 'Best',
    killsLabel: 'Kills',
    winsLabel: 'Wins',
    startWaveBtn: w => (w === 1 ? 'Start Wave 1' : `Next Wave (${w})`),
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    speedLabel: 'Speed',
    shopTitle: 'Build Towers',
    shopHint: 'Select a tower then click a grass tile (keys 1/2/3)',
    cancelSelectBtn: 'Cancel',
    towers: {
      arrow: {
        name: 'Arrow',
        shortRole: 'Single · Fast',
        desc: 'Affordable and rapid-firing; great for clearing grunts and runners.',
      },
      frost: {
        name: 'Frost',
        shortRole: 'Slow · Control',
        desc: 'Chills enemies in a small radius and strongly slows them near corners.',
      },
      cannon: {
        name: 'Cannon',
        shortRole: 'AoE · Heavy',
        desc: 'Fires explosive splash shells that punish tight groups and armored foes.',
      },
    },
    enemyNames: {
      normal: 'Grunt',
      fast: 'Runner',
      tank: 'Armored',
      boss: 'Boss',
    },
    upcomingWaveLabel: w => `Wave ${w} Preview`,
    allWavesCleared: 'All waves cleared',
    selectedTitle: 'Selected Tower',
    levelBadge: lvl => `Lv.${lvl}`,
    damageLabel: 'Damage',
    rangeLabel: 'Range',
    rateLabel: 'Rate',
    splashLabel: 'Splash',
    slowLabel: 'Slow',
    towerKillsLabel: 'Kills',
    targetModeLabel: 'Target',
    targetModes: {
      first: 'First',
      strong: 'Strong',
      closest: 'Closest',
    },
    upgradeBtn: cost => `Upgrade (${cost}g)`,
    maxLevelLabel: 'Max Level',
    sellBtn: refund => `Sell (+${refund}g)`,
    readyHint: 'Place your starting towers, then press "Start Wave 1"',
    waveClearTitle: w => `Wave ${w} Cleared!`,
    waveClearDesc: nextW => `Build or upgrade towers before launching Wave ${nextW}`,
    pausedTitle: 'Paused',
    pausedHint: 'You can still inspect, build, upgrade, or sell towers while paused',
    wonTitle: 'Victory! All Waves Defeated',
    wonDesc: (score, kills, lives) => `Final score ${score}, ${kills} kills, ${lives} lives remaining.`,
    lostTitle: 'Defense Breached',
    lostDesc: (wave, score, kills) => `Reached Wave ${wave}, score ${score}, ${kills} kills.`,
    statusReady: 'Prep',
    statusPlaying: 'Active',
    statusWaveClear: 'Break',
    statusPaused: 'Paused',
    statusWon: 'Won',
    statusLost: 'Lost',
    howToTitle: 'How to Play',
    howToItems: [
      'Pick a tower below (or press 1/2/3) and click any empty grass tile to build.',
      'Click a placed tower to inspect its range, switch target priority (First/Strong/Closest), upgrade to Lv.3, or sell for 70% refund.',
      'Combine Frost towers at corners with Cannon splash damage to stop late armored waves and bosses.',
      'Survive 10 escalating waves (bosses on waves 5, 8, and 10). Toggle 1×/2× speed or press Space to start/pause.',
    ],
    canvasAria: (w, total, gold, lives, status) =>
      `Tower defense map, wave ${w} of ${total}, ${gold} gold, ${lives} lives, status: ${status}`,
    costUnit: 'g',
    cellsUnit: 'tiles',
    perSecUnit: '/s',
    secUnit: 's',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル・送信なし・保存なし',
    privacyNote:
      '経路移動・タワー索敵・ウェーブ生成・経済計算はすべてブラウザのメモリ上で動作し、通信や localStorage への保存は一切行いません。ベストスコアと勝利数はページを閉じるとリセットされます。',
    waveLabel: 'ウェーブ',
    goldLabel: 'ゴールド',
    livesLabel: 'ライフ',
    scoreLabel: 'スコア',
    bestScoreLabel: 'ベスト',
    killsLabel: '撃破',
    winsLabel: 'クリア',
    startWaveBtn: w => (w === 1 ? 'ウェーブ 1 開始' : `次のウェーブ (${w})`),
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    speedLabel: '速度',
    shopTitle: 'タワー建設',
    shopHint: 'タワーを選んで草地マスをクリック（キー 1/2/3）',
    cancelSelectBtn: '選択解除',
    towers: {
      arrow: {
        name: 'アロー',
        shortRole: '単体・連射',
        desc: '低コストで連射が速く、通常敵や高速敵の処理に最適。',
      },
      frost: {
        name: 'フロスト',
        shortRole: '減速・妨害',
        desc: '小範囲に氷結ダメージと減速を付与。角への配置が効果的。',
      },
      cannon: {
        name: 'キャノン',
        shortRole: '範囲・高火力',
        desc: '着弾時に爆風で範囲攻撃。密集した敵や重装甲に強力。',
      },
    },
    enemyNames: {
      normal: '歩兵',
      fast: '高速',
      tank: '重装',
      boss: 'ボス',
    },
    upcomingWaveLabel: w => `ウェーブ ${w} 予告`,
    allWavesCleared: '全ウェーブ撃退完了',
    selectedTitle: '選択中のタワー',
    levelBadge: lvl => `Lv.${lvl}`,
    damageLabel: '威力',
    rangeLabel: '射程',
    rateLabel: '速度',
    splashLabel: '範囲',
    slowLabel: '減速',
    towerKillsLabel: '撃破数',
    targetModeLabel: '優先対象',
    targetModes: {
      first: '先頭',
      strong: '高HP',
      closest: '至近',
    },
    upgradeBtn: cost => `強化 (${cost}G)`,
    maxLevelLabel: '最大レベル',
    sellBtn: refund => `売却 (+${refund}G)`,
    readyHint: '草地にタワーを配置して「ウェーブ 1 開始」を押してください',
    waveClearTitle: w => `ウェーブ ${w} クリア！`,
    waveClearDesc: nextW => `今のうちに建設・強化してウェーブ ${nextW} に備えましょう`,
    pausedTitle: '一時停止中',
    pausedHint: '停止中でもタワーの確認・建設・強化・売却ができます',
    wonTitle: '防衛成功！全ウェーブ撃破',
    wonDesc: (score, kills, lives) => `スコア ${score}・撃破 ${kills}・残りライフ ${lives}。`,
    lostTitle: '防衛ライン突破',
    lostDesc: (wave, score, kills) => `ウェーブ ${wave} まで到達。スコア ${score}・撃破 ${kills}。`,
    statusReady: '準備中',
    statusPlaying: '戦闘中',
    statusWaveClear: 'インターバル',
    statusPaused: '停止中',
    statusWon: '勝利',
    statusLost: '敗北',
    howToTitle: '遊び方',
    howToItems: [
      'タワーの種類を選び（キー 1/2/3 対応）、空いている草地マスをクリックして建設します。',
      '設置済みタワーをクリックすると射程確認、ターゲット切替（先頭/高HP/至近）、強化（最大 Lv.3）、売却（70% 返金）が可能です。',
      'カーブにフロストを置いて減速させ、キャノンの範囲攻撃を合わせると終盤の重装・ボス戦が有利になります。',
      '全 10 ウェーブ（5・8・10 にボス出現）。1×/2× 倍速切替とスペースキーでの一時停止に対応しています。',
    ],
    canvasAria: (w, total, gold, lives, status) =>
      `タワーディフェンス盤面、ウェーブ ${w}/${total}、ゴールド ${gold}、ライフ ${lives}、状態：${status}`,
    costUnit: 'G',
    cellsUnit: 'マス',
    perSecUnit: '/秒',
    secUnit: '秒',
  },
}

const ENEMY_COLORS: Record<EnemyType, { fill: string; stroke: string }> = {
  normal: { fill: '#ef4444', stroke: '#991b1b' },
  fast: { fill: '#a855f7', stroke: '#6b21a8' },
  tank: { fill: '#f97316', stroke: '#9a3412' },
  boss: { fill: '#dc2626', stroke: '#fbbf24' },
}

const TOWER_ICONS: Record<TowerType, typeof Crosshair> = {
  arrow: Crosshair,
  frost: Snowflake,
  cannon: Flame,
}

const PATH_KEY_SET = new Set(PATH_CELLS.map(c => `${c.col},${c.row}`))

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sides: number,
  radius: number,
  rotation = 0
) {
  ctx.beginPath()
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides
    const px = cx + Math.cos(a) * radius
    const py = cy + Math.sin(a) * radius
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawTower(ctx: CanvasRenderingContext2D, tower: Tower, selected: boolean) {
  const cx = (tower.col + 0.5) * CELL_SIZE
  const cy = (tower.row + 0.5) * CELL_SIZE
  const spec = TOWER_SPECS[tower.type]

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 5, 19, 15, 0, 0, Math.PI * 2)
  ctx.fill()

  // Selection ring
  if (selected) {
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(cx, cy, 22, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Base platform
  if (tower.type === 'arrow') {
    drawPolygon(ctx, cx, cy, 8, 18, Math.PI / 8)
    ctx.fillStyle = '#064e3b'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = spec.color
    ctx.stroke()
  } else if (tower.type === 'frost') {
    drawPolygon(ctx, cx, cy, 6, 18, -Math.PI / 2)
    ctx.fillStyle = '#0c4a6e'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#38bdf8'
    ctx.stroke()
  } else {
    drawRoundedRect(ctx, cx - 17, cy - 17, 34, 34, 8)
    ctx.fillStyle = '#451a03'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = spec.color
    ctx.stroke()
  }

  // Rotating turret
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(tower.angle)

  if (tower.type === 'arrow') {
    // Bow / crossbow turret
    ctx.fillStyle = spec.color
    ctx.beginPath()
    ctx.arc(0, 0, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ecfdf5'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(4, -10)
    ctx.quadraticCurveTo(11, 0, 4, 10)
    ctx.stroke()
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    ctx.lineTo(15, 0)
    ctx.stroke()
  } else if (tower.type === 'frost') {
    // Rotating ice crystal prism
    ctx.fillStyle = '#67e8f9'
    drawPolygon(ctx, 0, 0, 4, 10, 0)
    ctx.fill()
    ctx.strokeStyle = '#e0f2fe'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#0284c7'
    ctx.beginPath()
    ctx.arc(0, 0, 4, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Heavy cannon barrel
    ctx.fillStyle = '#1e293b'
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 1.6
    drawRoundedRect(ctx, -2, -5.5, 20, 11, 3)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = spec.color
    ctx.beginPath()
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fef3c7'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.restore()

  // Level pips
  const pipSpacing = 7
  const startX = cx - ((tower.level - 1) * pipSpacing) / 2
  for (let i = 0; i < tower.level; i++) {
    ctx.fillStyle = '#fde047'
    ctx.strokeStyle = '#78350f'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(startX + i * pipSpacing, cy + 16, 2.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const cx = enemy.x * CELL_SIZE
  const cy = enemy.y * CELL_SIZE
  const palette = ENEMY_COLORS[enemy.type]
  const radius =
    enemy.type === 'boss' ? 19 : enemy.type === 'tank' ? 15 : enemy.type === 'fast' ? 11 : 13

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + radius * 0.65, radius * 0.9, radius * 0.45, 0, 0, Math.PI * 2)
  ctx.fill()

  // Slow aura ring
  if (enemy.slowTimerMs > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Body shape
  ctx.fillStyle = enemy.hitFlashMs > 0 ? '#ffffff' : palette.fill
  ctx.strokeStyle = enemy.slowTimerMs > 0 ? '#7dd3fc' : palette.stroke
  ctx.lineWidth = enemy.type === 'boss' ? 3 : 2

  if (enemy.type === 'fast') {
    drawPolygon(ctx, cx, cy, 4, radius + 1.5, 0)
    ctx.fill()
    ctx.stroke()
  } else if (enemy.type === 'tank') {
    drawRoundedRect(ctx, cx - radius + 1, cy - radius + 1, (radius - 1) * 2, (radius - 1) * 2, 5)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    drawRoundedRect(ctx, cx - radius + 6, cy - radius + 6, (radius - 6) * 2, (radius - 6) * 2, 2)
    ctx.fill()
  } else if (enemy.type === 'boss') {
    drawPolygon(ctx, cx, cy, 6, radius, Math.PI / 6)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.arc(cx, cy, 6, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // HP bar
  const barW = enemy.type === 'boss' ? 38 : 26
  const barH = enemy.type === 'boss' ? 5 : 4
  const bx = cx - barW / 2
  const by = cy - radius - 9
  const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp))
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2)
  ctx.fillStyle = ratio > 0.55 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444'
  ctx.fillRect(bx, by, barW * ratio, barH)
}

function drawProjectile(ctx: CanvasRenderingContext2D, proj: Projectile) {
  const px = proj.x * CELL_SIZE
  const py = proj.y * CELL_SIZE
  const angle = Math.atan2(proj.targetY - proj.y, proj.targetX - proj.x)

  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(angle)
  if (proj.towerType === 'arrow') {
    ctx.strokeStyle = '#6ee7b7'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.lineTo(6, 0)
    ctx.stroke()
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(5, 0, 2, 0, Math.PI * 2)
    ctx.fill()
  } else if (proj.towerType === 'frost') {
    ctx.fillStyle = '#67e8f9'
    drawPolygon(ctx, 0, 0, 4, 5.5, 0)
    ctx.fill()
    ctx.strokeStyle = '#e0f2fe'
    ctx.lineWidth = 1.2
    ctx.stroke()
  } else {
    ctx.fillStyle = '#1f2937'
    ctx.beginPath()
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fb923c'
    ctx.lineWidth = 1.8
    ctx.stroke()
  }
  ctx.restore()
}

export default function TowerDefense() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [gameState, setGameState] = useState<TowerDefenseState>(() => createGame())
  const [buildType, setBuildType] = useState<TowerType | null>('arrow')
  const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null)
  const [bestScore, setBestScore] = useState(0)
  const [wins, setWins] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<TowerDefenseState>(gameState)
  const buildTypeRef = useRef<TowerType | null>(buildType)
  const hoverCellRef = useRef<{ col: number; row: number } | null>(hoverCell)
  const particlesRef = useRef<Particle[]>([])
  const shockwavesRef = useRef<Shockwave[]>([])
  const floatingTextsRef = useRef<FloatingText[]>([])
  const lastEventSeqRef = useRef<number>(0)
  const recordedOutcomeRef = useRef<boolean>(false)

  stateRef.current = gameState
  buildTypeRef.current = buildType
  hoverCellRef.current = hoverCell

  const pushEventsFx = useCallback((events: TowerDefenseEvent[]) => {
    for (const ev of events) {
      if (ev.seq <= lastEventSeqRef.current) continue
      lastEventSeqRef.current = ev.seq
      const px = ev.x * CELL_SIZE
      const py = ev.y * CELL_SIZE

      if (ev.type === 'hit') {
        if (ev.towerType === 'cannon') {
          shockwavesRef.current.push({
            x: px,
            y: py,
            radius: 6,
            maxRadius: (ev.splashRadius ?? 1.15) * CELL_SIZE,
            life: 240,
            maxLife: 240,
            color: '#f59e0b',
          })
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4
            const spd = 45 + Math.random() * 75
            particlesRef.current.push({
              x: px,
              y: py,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              life: 260,
              maxLife: 260,
              size: 3 + Math.random() * 2,
              color: i % 2 === 0 ? '#fde047' : '#f97316',
            })
          }
        } else if (ev.towerType === 'frost') {
          shockwavesRef.current.push({
            x: px,
            y: py,
            radius: 4,
            maxRadius: (ev.splashRadius ?? 0.75) * CELL_SIZE,
            life: 240,
            maxLife: 240,
            color: '#38bdf8',
          })
        } else {
          for (let i = 0; i < 4; i++) {
            const a = Math.random() * Math.PI * 2
            particlesRef.current.push({
              x: px,
              y: py,
              vx: Math.cos(a) * 40,
              vy: Math.sin(a) * 40,
              life: 140,
              maxLife: 140,
              size: 2,
              color: '#a7f3d0',
            })
          }
        }
      } else if (ev.type === 'kill') {
        const col = ev.enemyType ? ENEMY_COLORS[ev.enemyType].fill : '#ef4444'
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2
          const spd = 35 + Math.random() * 80
          particlesRef.current.push({
            x: px,
            y: py,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 320,
            maxLife: 320,
            size: 2.5 + Math.random() * 2.5,
            color: col,
          })
        }
        if (ev.gold) {
          floatingTextsRef.current.push({
            x: px,
            y: py - 8,
            vy: -32,
            life: 700,
            maxLife: 700,
            text: `+${ev.gold}`,
            color: '#fde047',
          })
        }
      } else if (ev.type === 'leak') {
        floatingTextsRef.current.push({
          x: px - 12,
          y: py - 10,
          vy: -28,
          life: 850,
          maxLife: 850,
          text: `-${ev.damage ?? 1}♥`,
          color: '#f87171',
        })
      } else if (ev.type === 'build' || ev.type === 'upgrade') {
        shockwavesRef.current.push({
          x: px,
          y: py,
          radius: 8,
          maxRadius: 34,
          life: 260,
          maxLife: 260,
          color: ev.type === 'upgrade' ? '#fde047' : '#34d399',
        })
      } else if (ev.type === 'sell' && ev.gold) {
        floatingTextsRef.current.push({
          x: px,
          y: py - 8,
          vy: -28,
          life: 750,
          maxLife: 750,
          text: `+${ev.gold}`,
          color: '#fde047',
        })
      } else if (ev.type === 'wave_clear' && ev.gold) {
        floatingTextsRef.current.push({
          x: BOARD_WIDTH / 2,
          y: BOARD_HEIGHT / 2 - 20,
          vy: -20,
          life: 1100,
          maxLife: 1100,
          text: `+${ev.gold}`,
          color: '#fde047',
        })
      }
    }
  }, [])

  // Track best score & wins in memory only (no localStorage)
  useEffect(() => {
    if (gameState.score > bestScore) {
      setBestScore(gameState.score)
    }
    if (gameState.status === 'won' && !recordedOutcomeRef.current) {
      recordedOutcomeRef.current = true
      setWins(w => w + 1)
    }
    if (gameState.status === 'ready') {
      recordedOutcomeRef.current = false
    }
  }, [gameState.score, gameState.status, bestScore])

  // Animation & fixed-step simulation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const renderFrame = (now: number) => {
      const rawDt = Math.min(100, Math.max(0, now - lastTime))
      lastTime = now

      let current = stateRef.current
      if (current.status === 'playing') {
        accumulator += rawDt * current.speedMultiplier
        let stepped = false
        while (accumulator >= FIXED_STEP_MS && current.status === 'playing') {
          const next = stepGame(current, FIXED_STEP_MS)
          accumulator -= FIXED_STEP_MS
          if (next.lastEvents.length > 0) {
            pushEventsFx(next.lastEvents)
          }
          current = next
          stepped = true
        }
        if (stepped) {
          stateRef.current = current
          setGameState(current)
        }
      } else {
        accumulator = 0
      }

      // Advance visual FX
      particlesRef.current = particlesRef.current
        .map(p => ({
          ...p,
          x: p.x + (p.vx * rawDt) / 1000,
          y: p.y + (p.vy * rawDt) / 1000,
          vx: p.vx * 0.94,
          vy: p.vy * 0.94,
          life: p.life - rawDt,
        }))
        .filter(p => p.life > 0)

      shockwavesRef.current = shockwavesRef.current
        .map(sw => {
          const life = sw.life - rawDt
          const t = 1 - Math.max(0, life) / sw.maxLife
          return { ...sw, life, radius: sw.maxRadius * (0.2 + 0.8 * t) }
        })
        .filter(sw => sw.life > 0)

      floatingTextsRef.current = floatingTextsRef.current
        .map(ft => ({
          ...ft,
          y: ft.y + (ft.vy * rawDt) / 1000,
          life: ft.life - rawDt,
        }))
        .filter(ft => ft.life > 0)

      // Draw canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const targetW = BOARD_WIDTH * dpr
        const targetH = BOARD_HEIGHT * dpr
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

          // 1. Grass checkerboard background
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
              const x = c * CELL_SIZE
              const y = r * CELL_SIZE
              const isPath = PATH_KEY_SET.has(`${c},${r}`)
              if (isPath) {
                ctx.fillStyle = '#334155'
              } else {
                ctx.fillStyle = (r + c) % 2 === 0 ? '#14532d' : '#166534'
              }
              ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)
              if (!isPath) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
                ctx.lineWidth = 1
                ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1)
              }
            }
          }

          // 2. Smooth stone path center & borders
          if (PATH_CELLS.length > 1) {
            ctx.save()
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.strokeStyle = '#1e293b'
            ctx.lineWidth = CELL_SIZE - 4
            ctx.beginPath()
            PATH_CELLS.forEach((cell, idx) => {
              const px = (cell.col + 0.5) * CELL_SIZE
              const py = (cell.row + 0.5) * CELL_SIZE
              if (idx === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            })
            ctx.stroke()

            ctx.strokeStyle = '#475569'
            ctx.lineWidth = CELL_SIZE - 14
            ctx.stroke()

            // Dashed center line
            ctx.setLineDash([8, 12])
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)'
            ctx.lineWidth = 2
            ctx.stroke()
            ctx.restore()
          }

          // Spawn portal (start) & Base core (end)
          const pulse = 0.85 + Math.sin(now * 0.005) * 0.15
          const start = PATH_CELLS[0]
          const sx = (start.col + 0.5) * CELL_SIZE
          const sy = (start.row + 0.5) * CELL_SIZE
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)'
          ctx.beginPath()
          ctx.arc(sx, sy, 20 * pulse, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = '#f87171'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(sx, sy, 13, 0, Math.PI * 2)
          ctx.stroke()
          // Arrow chevron indicating entry direction
          ctx.fillStyle = '#fecaca'
          ctx.beginPath()
          ctx.moveTo(sx + 6, sy)
          ctx.lineTo(sx - 4, sy - 6)
          ctx.lineTo(sx - 4, sy + 6)
          ctx.closePath()
          ctx.fill()

          const end = PATH_CELLS[PATH_CELLS.length - 1]
          const ex = (end.col + 0.5) * CELL_SIZE
          const ey = (end.row + 0.5) * CELL_SIZE
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)'
          ctx.beginPath()
          ctx.arc(ex, ey, 21 * pulse, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#0ea5e9'
          drawPolygon(ctx, ex, ey, 6, 14, -Math.PI / 2)
          ctx.fill()
          ctx.strokeStyle = '#e0f2fe'
          ctx.lineWidth = 2
          ctx.stroke()

          // 3. Selected tower range ring
          if (current.selectedTowerId !== null) {
            const selTower = current.towers.find(t => t.id === current.selectedTowerId)
            if (selTower) {
              const tSpec = getTowerLevelSpec(selTower.type, selTower.level)
              const tcx = (selTower.col + 0.5) * CELL_SIZE
              const tcy = (selTower.row + 0.5) * CELL_SIZE
              ctx.fillStyle = 'rgba(253, 224, 71, 0.12)'
              ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)'
              ctx.lineWidth = 1.8
              ctx.beginPath()
              ctx.arc(tcx, tcy, tSpec.range * CELL_SIZE, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
            }
          }

          // 4. Placement hover preview
          const hover = hoverCellRef.current
          const activeBuild = buildTypeRef.current
          if (
            hover &&
            activeBuild &&
            current.status !== 'won' &&
            current.status !== 'lost' &&
            !current.towers.some(t => t.col === hover.col && t.row === hover.row)
          ) {
            const valid = canPlaceTower(current, activeBuild, hover.col, hover.row)
            const hcx = (hover.col + 0.5) * CELL_SIZE
            const hcy = (hover.row + 0.5) * CELL_SIZE
            const rangePx = TOWER_SPECS[activeBuild].levels[0].range * CELL_SIZE

            ctx.fillStyle = valid ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.28)'
            ctx.fillRect(hover.col * CELL_SIZE, hover.row * CELL_SIZE, CELL_SIZE, CELL_SIZE)
            ctx.strokeStyle = valid ? '#34d399' : '#f87171'
            ctx.lineWidth = 2
            ctx.strokeRect(
              hover.col * CELL_SIZE + 1,
              hover.row * CELL_SIZE + 1,
              CELL_SIZE - 2,
              CELL_SIZE - 2
            )

            ctx.fillStyle = valid ? 'rgba(52, 211, 153, 0.10)' : 'rgba(248, 113, 113, 0.10)'
            ctx.strokeStyle = valid ? 'rgba(52, 211, 153, 0.65)' : 'rgba(248, 113, 113, 0.55)'
            ctx.lineWidth = 1.5
            ctx.setLineDash([5, 5])
            ctx.beginPath()
            ctx.arc(hcx, hcy, rangePx, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
            ctx.setLineDash([])
          } else if (hover) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
            ctx.lineWidth = 1.5
            ctx.strokeRect(
              hover.col * CELL_SIZE + 1,
              hover.row * CELL_SIZE + 1,
              CELL_SIZE - 2,
              CELL_SIZE - 2
            )
          }

          // 5. Shockwaves (under enemies/projectiles)
          for (const sw of shockwavesRef.current) {
            const alpha = Math.max(0, sw.life / sw.maxLife)
            ctx.strokeStyle = sw.color
            ctx.globalAlpha = alpha * 0.75
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2)
            ctx.stroke()
            ctx.globalAlpha = 1
          }

          // 6. Towers
          for (const tower of current.towers) {
            drawTower(ctx, tower, tower.id === current.selectedTowerId)
          }

          // 7. Enemies
          for (const enemy of current.enemies) {
            drawEnemy(ctx, enemy)
          }

          // 8. Projectiles
          for (const proj of current.projectiles) {
            drawProjectile(ctx, proj)
          }

          // 9. Particles
          for (const p of particlesRef.current) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // 10. Floating texts
          ctx.font = 'bold 13px Inter, system-ui, sans-serif'
          ctx.textAlign = 'center'
          for (const ft of floatingTextsRef.current) {
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)'
            ctx.fillText(ft.text, ft.x + 1, ft.y + 1)
            ctx.fillStyle = ft.color
            ctx.fillText(ft.text, ft.x, ft.y)
          }
          ctx.globalAlpha = 1
        }
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [pushEventsFx])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === '1') setBuildType('arrow')
      else if (e.key === '2') setBuildType('frost')
      else if (e.key === '3') setBuildType('cannon')
      else if (e.key === 'Escape') {
        setBuildType(null)
        setGameState(prev => selectTower(prev, null))
      } else if (e.key === ' ') {
        e.preventDefault()
        setGameState(prev => {
          if (prev.status === 'ready' || prev.status === 'wave_clear') {
            return startNextWave(prev)
          }
          if (prev.status === 'playing' || prev.status === 'paused') {
            return togglePause(prev)
          }
          return prev
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const cellFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    const col = Math.floor(((clientX - rect.left) / rect.width) * GRID_COLS)
    const row = Math.floor(((clientY - rect.top) / rect.height) * GRID_ROWS)
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null
    return { col, row }
  }

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = cellFromPointer(e.clientX, e.clientY)
    setHoverCell(cell)
  }

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = cellFromPointer(e.clientX, e.clientY)
    if (!cell) return

    const current = stateRef.current
    const existing = current.towers.find(t => t.col === cell.col && t.row === cell.row)
    if (existing) {
      setGameState(prev => selectTower(prev, existing.id))
      return
    }

    if (buildType && !isPathCell(cell.col, cell.row)) {
      const next = placeTower(current, buildType, cell.col, cell.row)
      if (next !== current) {
        pushEventsFx(next.lastEvents)
        setGameState(next)
      }
      return
    }

    setGameState(prev => selectTower(prev, null))
  }

  const handleStartWave = () => {
    setGameState(prev => {
      const next = startNextWave(prev)
      if (next !== prev) pushEventsFx(next.lastEvents)
      return next
    })
  }

  const handlePauseToggle = () => {
    setGameState(prev => togglePause(prev))
  }

  const handleSpeedToggle = () => {
    setGameState(prev => setSpeedMultiplier(prev, prev.speedMultiplier === 1 ? 2 : 1))
  }

  const handleRestart = () => {
    particlesRef.current = []
    shockwavesRef.current = []
    floatingTextsRef.current = []
    lastEventSeqRef.current = 0
    recordedOutcomeRef.current = false
    setBuildType('arrow')
    setGameState(restartGame())
  }

  const handleUpgrade = (towerId: number) => {
    setGameState(prev => {
      const next = upgradeTower(prev, towerId)
      if (next !== prev) pushEventsFx(next.lastEvents)
      return next
    })
  }

  const handleSell = (towerId: number) => {
    setGameState(prev => {
      const next = sellTower(prev, towerId)
      if (next !== prev) pushEventsFx(next.lastEvents)
      return next
    })
  }

  const handleTargetMode = (towerId: number, mode: TargetMode) => {
    setGameState(prev => setTowerTargetMode(prev, towerId, mode))
  }

  const selectedTower = useMemo(
    () => gameState.towers.find(t => t.id === gameState.selectedTowerId) ?? null,
    [gameState.towers, gameState.selectedTowerId]
  )

  const upcomingWaveNum =
    gameState.status === 'playing' || gameState.status === 'paused'
      ? gameState.wave
      : Math.min(gameState.totalWaves, gameState.wave + 1)
  const upcomingSummary = useMemo(
    () => (gameState.status === 'won' ? [] : getWaveEnemySummary(upcomingWaveNum)),
    [gameState.status, upcomingWaveNum]
  )

  const statusLabel =
    gameState.status === 'ready'
      ? copy.statusReady
      : gameState.status === 'playing'
        ? copy.statusPlaying
        : gameState.status === 'wave_clear'
          ? copy.statusWaveClear
          : gameState.status === 'paused'
            ? copy.statusPaused
            : gameState.status === 'won'
              ? copy.statusWon
              : copy.statusLost

  const canStartWave = gameState.status === 'ready' || gameState.status === 'wave_clear'
  const canPause = gameState.status === 'playing' || gameState.status === 'paused'

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 font-medium text-white">
            <ShieldCheck className="h-3.5 w-3.5" />
            {copy.privacyBadge}
          </span>
          <span className="leading-relaxed">{copy.privacyNote}</span>
        </div>

        {/* HUD stat strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Shield className="h-3.5 w-3.5 text-indigo-500" />
              {copy.waveLabel}
            </div>
            <div className="font-mono text-base font-bold text-gray-900 dark:text-gray-100">
              {gameState.wave}/{gameState.totalWaves}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              {copy.goldLabel}
            </div>
            <div className="font-mono text-base font-bold text-amber-600 dark:text-amber-400">
              {gameState.gold}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              {copy.livesLabel}
            </div>
            <div className="font-mono text-base font-bold text-rose-600 dark:text-rose-400">
              {gameState.lives}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
            <div className="font-mono text-base font-bold text-gray-900 dark:text-gray-100">
              {gameState.score}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Award className="h-3.5 w-3.5 text-emerald-500" />
              {copy.bestScoreLabel}
            </div>
            <div className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
              {bestScore}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.killsLabel}</div>
            <div className="font-mono text-base font-bold text-gray-900 dark:text-gray-100">
              {gameState.kills}
            </div>
          </div>

          <div className="col-span-2 rounded-xl border border-gray-200 bg-white px-3 py-2 sm:col-span-1 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Trophy className="h-3.5 w-3.5 text-yellow-500" />
              {copy.winsLabel}
            </div>
            <div className="font-mono text-base font-bold text-gray-900 dark:text-gray-100">
              {wins}
            </div>
          </div>
        </div>

        {/* Action controls + wave preview */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleStartWave}
              disabled={!canStartWave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Play className="h-4 w-4" />
              {copy.startWaveBtn(Math.min(gameState.totalWaves, gameState.wave + 1))}
            </button>

            <button
              type="button"
              onClick={handlePauseToggle}
              disabled={!canPause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              {gameState.status === 'paused' ? (
                <>
                  <Play className="h-4 w-4" />
                  {copy.resumeBtn}
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4" />
                  {copy.pauseBtn}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSpeedToggle}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                gameState.speedMultiplier === 2
                  ? 'border-amber-500 bg-amber-50 text-amber-700 dark:border-amber-500/70 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <FastForward className="h-4 w-4" />
              {copy.speedLabel} {gameState.speedMultiplier}×
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.restartBtn}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-medium text-gray-500 dark:text-gray-400">
              {gameState.status === 'won'
                ? copy.allWavesCleared
                : `${copy.upcomingWaveLabel(upcomingWaveNum)}:`}
            </span>
            {upcomingSummary.map(item => (
              <span
                key={item.type}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: ENEMY_COLORS[item.type].fill }}
                />
                {copy.enemyNames[item.type]} ×{item.count}
              </span>
            ))}
          </div>
        </div>

        {/* Main layout: Canvas + Sidebar */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
          {/* Canvas board container */}
          <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-slate-900 shadow-sm dark:border-gray-800">
            <canvas
              ref={canvasRef}
              onPointerMove={handleCanvasMove}
              onPointerLeave={() => setHoverCell(null)}
              onClick={handleCanvasClick}
              aria-label={copy.canvasAria(
                gameState.wave,
                gameState.totalWaves,
                gameState.gold,
                gameState.lives,
                statusLabel
              )}
              className="block h-auto w-full cursor-crosshair select-none touch-manipulation"
              style={{ aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}` }}
            />

            {/* Status banner inside bottom-left when ready/wave_clear/paused */}
            {(gameState.status === 'ready' ||
              gameState.status === 'wave_clear' ||
              gameState.status === 'paused') && (
              <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
                <div className="rounded-full border border-white/15 bg-slate-950/75 px-3.5 py-1.5 text-center text-xs font-medium text-slate-100 backdrop-blur-sm">
                  {gameState.status === 'ready'
                    ? copy.readyHint
                    : gameState.status === 'wave_clear'
                      ? `${copy.waveClearTitle(gameState.wave)} ${copy.waveClearDesc(gameState.wave + 1)}`
                      : `${copy.pausedTitle} · ${copy.pausedHint}`}
                </div>
              </div>
            )}

            {/* End-game overlay */}
            {(gameState.status === 'won' || gameState.status === 'lost') && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-[2px]">
                <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6 text-center text-white shadow-2xl">
                  <div
                    className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${
                      gameState.status === 'won' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {gameState.status === 'won' ? (
                      <Trophy className="h-6 w-6" />
                    ) : (
                      <Shield className="h-6 w-6" />
                    )}
                  </div>
                  <h3 className="text-lg font-bold">
                    {gameState.status === 'won' ? copy.wonTitle : copy.lostTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {gameState.status === 'won'
                      ? copy.wonDesc(gameState.score, gameState.kills, gameState.lives)
                      : copy.lostDesc(gameState.wave, gameState.score, gameState.kills)}
                  </p>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.playAgainBtn}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar: Shop + Inspector */}
          <div className="flex flex-col gap-3">
            {/* Build shop */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {copy.shopTitle}
                </h3>
                {buildType && (
                  <button
                    type="button"
                    onClick={() => setBuildType(null)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    <X className="h-3 w-3" />
                    {copy.cancelSelectBtn}
                  </button>
                )}
              </div>
              <p className="mb-2.5 text-[11px] text-gray-500 dark:text-gray-400">{copy.shopHint}</p>

              <div className="space-y-2">
                {TOWER_TYPES.map((tType, idx) => {
                  const spec = TOWER_SPECS[tType]
                  const lv1 = spec.levels[0]
                  const Icon = TOWER_ICONS[tType]
                  const affordable = gameState.gold >= spec.cost
                  const active = buildType === tType
                  const meta = copy.towers[tType]

                  return (
                    <button
                      key={tType}
                      type="button"
                      onClick={() => setBuildType(active ? null : tType)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/40 dark:border-emerald-500 dark:bg-emerald-950/35'
                          : 'border-gray-200 bg-gray-50/50 hover:border-gray-300 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-gray-700'
                      } ${!affordable ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: spec.color }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                              <span>{meta.name}</span>
                              <span className="rounded bg-gray-200 px-1 py-0.2 font-mono text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                {idx + 1}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {meta.shortRole}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-sm font-bold ${
                            affordable
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-500 dark:text-rose-400'
                          }`}
                        >
                          {spec.cost}
                          {copy.costUnit}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-gray-600 dark:text-gray-300">
                        {meta.desc}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-gray-500 dark:text-gray-400">
                        <span>
                          {copy.damageLabel}:{lv1.damage}
                        </span>
                        <span>
                          {copy.rangeLabel}:{lv1.range}
                        </span>
                        <span>
                          {copy.rateLabel}:{lv1.fireRate}
                          {copy.perSecUnit}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Selected tower inspector */}
            {selectedTower && (() => {
              const curSpec = getTowerLevelSpec(selectedTower.type, selectedTower.level)
              const nextSpec =
                selectedTower.level < MAX_TOWER_LEVEL
                  ? getTowerLevelSpec(selectedTower.type, selectedTower.level + 1)
                  : null
              const upCost = getUpgradeCost(selectedTower)
              const refund = getSellValue(selectedTower)
              const canUpgrade =
                upCost !== null &&
                gameState.gold >= upCost &&
                gameState.status !== 'won' &&
                gameState.status !== 'lost'
              const canSell = gameState.status !== 'won' && gameState.status !== 'lost'
              const Icon = TOWER_ICONS[selectedTower.type]

              return (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: TOWER_SPECS[selectedTower.type].color }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {copy.towers[selectedTower.type].name}{' '}
                          <span className="font-mono text-xs text-amber-600 dark:text-amber-400">
                            {copy.levelBadge(selectedTower.level)}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {copy.towerKillsLabel}: {selectedTower.kills}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGameState(prev => selectTower(prev, null))}
                      className="rounded p-1 text-gray-400 hover:bg-gray-200/70 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mb-2.5 grid grid-cols-2 gap-1.5 text-xs">
                    <div className="rounded-lg bg-white/80 px-2 py-1 dark:bg-gray-900/70">
                      <div className="text-[10px] text-gray-500">{copy.damageLabel}</div>
                      <div className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {curSpec.damage}
                        {nextSpec && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {' '}
                            → {nextSpec.damage}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/80 px-2 py-1 dark:bg-gray-900/70">
                      <div className="text-[10px] text-gray-500">{copy.rangeLabel}</div>
                      <div className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {curSpec.range}
                        {nextSpec && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {' '}
                            → {nextSpec.range}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/80 px-2 py-1 dark:bg-gray-900/70">
                      <div className="text-[10px] text-gray-500">{copy.rateLabel}</div>
                      <div className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {curSpec.fireRate}
                        {copy.perSecUnit}
                        {nextSpec && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {' '}
                            → {nextSpec.fireRate}
                          </span>
                        )}
                      </div>
                    </div>
                    {curSpec.splashRadius > 0 && (
                      <div className="rounded-lg bg-white/80 px-2 py-1 dark:bg-gray-900/70">
                        <div className="text-[10px] text-gray-500">
                          {curSpec.slowFactor < 1 ? copy.slowLabel : copy.splashLabel}
                        </div>
                        <div className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {curSpec.slowFactor < 1
                            ? `${Math.round((1 - curSpec.slowFactor) * 100)}%`
                            : `${curSpec.splashRadius}${copy.cellsUnit}`}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Target mode selector */}
                  <div className="mb-2.5">
                    <div className="mb-1 text-[10px] font-medium text-gray-500 dark:text-gray-400">
                      {copy.targetModeLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['first', 'strong', 'closest'] as TargetMode[]).map(mode => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => handleTargetMode(selectedTower.id, mode)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            selectedTower.targetMode === mode
                              ? 'border-amber-500 bg-amber-500 text-white'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {copy.targetModes[mode]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => handleUpgrade(selectedTower.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" />
                      {upCost !== null ? copy.upgradeBtn(upCost) : copy.maxLevelLabel}
                    </button>
                    <button
                      type="button"
                      disabled={!canSell}
                      onClick={() => handleSell(selectedTower.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-900/60 dark:bg-gray-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {copy.sellBtn(refund)}
                    </button>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>

        {/* How to play */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="h-4 w-4 text-blue-500" />
            {copy.howToTitle}
          </div>
          <ul className="space-y-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
            {copy.howToItems.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono text-gray-400">{idx + 1}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
