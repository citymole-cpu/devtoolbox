import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Activity,
  Bot,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_RADIUS,
  DARTS_PER_TURN,
  DEFAULT_POWER,
  DOUBLE_INNER_RADIUS,
  DOUBLE_OUTER_RADIUS,
  FIXED_STEP_MS,
  INNER_BULL_RADIUS,
  MAX_POWER,
  MIN_POWER,
  OPTIMAL_POWER,
  OUTER_BULL_RADIUS,
  STARTING_SCORE,
  SURROUND_RADIUS,
  TRIPLE_INNER_RADIUS,
  TRIPLE_OUTER_RADIUS,
  createGame,
  getCheckoutSuggestion,
  getScatterSigmaMm,
  getSectorGeometries,
  getThreeDartAverage,
  nudgeAim,
  performAiThrow,
  restartGame,
  setAim,
  startNextVisit,
  stepGame,
  throwDart,
  type CheckoutRule,
  type DartsDifficulty,
  type DartsGameState,
  type DartsMode,
  type PlayerId,
  type StuckDart,
  type ThrowNotice,
} from '../../lib/dartsGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface FloatingBadge {
  text: string
  subText?: string
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface RippleEffect {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface FlyingDart {
  fromX: number
  fromY: number
  toX: number
  toY: number
  elapsedMs: number
  durationMs: number
  player: PlayerId
  pendingState: DartsGameState
}

interface SessionStats {
  gamesPlayed: number
  wins: number
  bestDarts: number | null
  bestAvg: number | null
  total180s: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modeSolo: string
  modeVsAi: string
  ruleLabel: string
  ruleStraight: string
  ruleDouble: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  diffPro: string
  swayOn: string
  swayOff: string
  soundOn: string
  soundOff: string
  restartBtn: string
  playAgainBtn: string
  throwBtn: string
  nextVisitBtn: string
  remainingLabel: string
  playerLabel: string
  aiLabel: string
  roundLabel: string
  dartsLeftLabel: string
  visitScoreLabel: string
  avgLabel: string
  powerLabel: string
  sweetSpot: string
  checkoutHintLabel: string
  historyTitle: string
  noHistory: string
  bustTag: string
  checkoutTag: string
  sessionTitle: string
  gamesLabel: string
  winsLabel: string
  bestDartsLabel: string
  bestAvgLabel: string
  total180Label: string
  controlsTitle: string
  rulesTitle: string
  controlsList: string[]
  rulesList: string[]
  canvasHint: string
  aiThinking: string
  gameOverWin: string
  gameOverAiWin: string
  gameOverSub: string
  dartsUsedLabel: string
  notices: Record<ThrowNotice, string>
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传 · 不保存',
    privacyNote: '所有计算与对局状态仅保留在当前页面内存中，零网络请求，不写入 localStorage。',
    modeLabel: '模式',
    modeSolo: '单人 501',
    modeVsAi: '人机对战',
    ruleLabel: '收尾规则',
    ruleStraight: '自由收尾',
    ruleDouble: '双倍收尾',
    difficultyLabel: '难度',
    diffEasy: '轻松',
    diffNormal: '标准',
    diffPro: '大师',
    swayOn: '晃动：开',
    swayOff: '晃动：关',
    soundOn: '音效：开',
    soundOff: '音效：关',
    restartBtn: '重新开局',
    playAgainBtn: '再来一局',
    throwBtn: '投掷飞镖',
    nextVisitBtn: '下一回合',
    remainingLabel: '剩余分数',
    playerLabel: '玩家',
    aiLabel: '电脑 AI',
    roundLabel: '回合',
    dartsLeftLabel: '剩余飞镖',
    visitScoreLabel: '本轮得分',
    avgLabel: '三镖均分',
    powerLabel: '力度蓄力',
    sweetSpot: '最佳甜点',
    checkoutHintLabel: '推荐收尾',
    historyTitle: '回合记录',
    noHistory: '投完第一回合后将在这里显示计分明细',
    bustTag: '爆分',
    checkoutTag: '收尾',
    sessionTitle: '本页战绩（内存）',
    gamesLabel: '局数',
    winsLabel: '胜场',
    bestDartsLabel: '最少镖数',
    bestAvgLabel: '最高均分',
    total180Label: '180 次数',
    controlsTitle: '操作说明',
    rulesTitle: '501 计分规则',
    controlsList: [
      '鼠标/触屏在靶面上移动瞄准；单击立即投掷，按住蓄力松开可控制投掷力度（82% 左右散布最小）。',
      '键盘支持：方向键 / WASD 微调准星，空格 / Enter 投掷或进入下一回合，R 重新开局。',
      '虚线圆圈代表当前难度与力度下的预计落点散布范围，关闭「晃动」可降低难度。',
    ],
    rulesList: [
      '双方从 501 分起，每回合投掷 3 镖，依次扣除得分，最先恰好归零者获胜。',
      '红心（内靶心）50 分，绿心（外靶心）25 分，窄内圈为三倍区（如 T20=60），窄外圈为双倍区。',
      '爆分（Bust）：扣分低于 0 会重置回本回合起始分；开启「双倍收尾」时必须用双倍区或红心归零，且不能留 1 分。',
    ],
    canvasHint: '移动瞄准 · 单击快投 / 按住蓄力松开投掷 · 靶心 50 / 三倍 20 = 60',
    aiThinking: '电脑正在瞄准投掷…',
    gameOverWin: '恭喜收尾获胜！',
    gameOverAiWin: '电脑率先收尾',
    gameOverSub: '战绩仅保留在当前页面内存，刷新后自动清空',
    dartsUsedLabel: '总镖数',
    notices: {
      none: '',
      single: '命中单倍区',
      double: '双倍命中！',
      triple: '三倍高分！',
      'outer-bull': '外靶心 25 分！',
      'inner-bull': '正中红心 50 分！',
      miss: '脱靶',
      bust: '爆分！已重置回本轮起始分',
      'bust-need-double': '爆分！双倍收尾需双倍区/红心且不能剩 1 分',
      checkout: '漂亮收尾！',
      'ton-80': '满分 180！！',
      'ton-plus': '单轮破百！',
      'ai-win': '电脑完成收尾',
      'visit-complete': '本回合结束',
    },
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload · No Storage',
    privacyNote: 'All calculations and match state stay strictly in page memory. Zero network requests and no localStorage.',
    modeLabel: 'Mode',
    modeSolo: 'Solo 501',
    modeVsAi: 'vs AI',
    ruleLabel: 'Checkout',
    ruleStraight: 'Straight Out',
    ruleDouble: 'Double Out',
    difficultyLabel: 'Difficulty',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffPro: 'Pro',
    swayOn: 'Sway: On',
    swayOff: 'Sway: Off',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    throwBtn: 'Throw Dart',
    nextVisitBtn: 'Next Visit',
    remainingLabel: 'Remaining',
    playerLabel: 'Player',
    aiLabel: 'Bot AI',
    roundLabel: 'Round',
    dartsLeftLabel: 'Darts Left',
    visitScoreLabel: 'Visit Score',
    avgLabel: '3-Dart Avg',
    powerLabel: 'Throw Power',
    sweetSpot: 'Sweet Spot',
    checkoutHintLabel: 'Checkout Route',
    historyTitle: 'Visit History',
    noHistory: 'Complete your first visit to see score details here',
    bustTag: 'BUST',
    checkoutTag: 'OUT',
    sessionTitle: 'Session Stats (Memory)',
    gamesLabel: 'Games',
    winsLabel: 'Wins',
    bestDartsLabel: 'Best Darts',
    bestAvgLabel: 'Best Avg',
    total180Label: '180s',
    controlsTitle: 'Controls',
    rulesTitle: '501 Rules',
    controlsList: [
      'Move mouse/touch over the dartboard to aim. Quick click throws immediately, or hold and release to tune power (~82% is tightest).',
      'Keyboard: Arrow keys / WASD nudge aim, Space / Enter throws or advances, R restarts.',
      'The dashed ring shows predicted scatter for current difficulty and power. Toggle Sway off for steadier aiming.',
    ],
    rulesList: [
      'Start at 501 and throw 3 darts per visit. First to reach exactly 0 wins.',
      'Inner bull scores 50, outer bull 25, inner narrow ring is Triple (e.g. T20 = 60), outer narrow ring is Double.',
      'Bust: dropping below 0 resets your score to the start of the visit. In Double Out mode, finish on a Double or Bull and never leave 1.',
    ],
    canvasHint: 'Move to aim · Click to throw / hold to charge · Bull 50 · T20 = 60',
    aiThinking: 'AI is lining up a shot…',
    gameOverWin: 'Game Shot — You Win!',
    gameOverAiWin: 'AI Checked Out First',
    gameOverSub: 'Session stats live in page memory only and clear on reload',
    dartsUsedLabel: 'Darts Used',
    notices: {
      none: '',
      single: 'Single hit',
      double: 'Double hit!',
      triple: 'Triple hit!',
      'outer-bull': 'Outer Bull · 25!',
      'inner-bull': 'Bullseye · 50!',
      miss: 'Miss',
      bust: 'BUST! Reset to visit start score',
      'bust-need-double': 'BUST! Double Out requires Double/Bull and no 1 left',
      checkout: 'Checkout!',
      'ton-80': 'ONE HUNDRED AND EIGHTY!!',
      'ton-plus': 'Ton+ Visit!',
      'ai-win': 'AI finished 501',
      'visit-complete': 'Visit complete',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル · 送信なし · 保存なし',
    privacyNote: 'すべての計算と対戦データは現在のページメモリ内のみに保持され、通信や localStorage 保存は行いません。',
    modeLabel: 'モード',
    modeSolo: 'ソロ 501',
    modeVsAi: 'AI 対戦',
    ruleLabel: '上がり条件',
    ruleStraight: 'ストレートアウト',
    ruleDouble: 'ダブルアウト',
    difficultyLabel: '難易度',
    diffEasy: 'イージー',
    diffNormal: 'ノーマル',
    diffPro: 'プロ',
    swayOn: 'ブレ：ON',
    swayOff: 'ブレ：OFF',
    soundOn: '効果音：ON',
    soundOff: '効果音：OFF',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一戦',
    throwBtn: 'ダーツを投げる',
    nextVisitBtn: '次のラウンド',
    remainingLabel: '残りスコア',
    playerLabel: 'プレイヤー',
    aiLabel: 'AI',
    roundLabel: 'ラウンド',
    dartsLeftLabel: '残りダーツ',
    visitScoreLabel: 'ラウンド得点',
    avgLabel: '3投平均',
    powerLabel: 'パワーゲージ',
    sweetSpot: '最適ゾーン',
    checkoutHintLabel: 'おすすめ上がり',
    historyTitle: 'ラウンド履歴',
    noHistory: '最初のラウンドを終えると履歴が表示されます',
    bustTag: 'バースト',
    checkoutTag: '上がり',
    sessionTitle: 'セッション成績（メモリ）',
    gamesLabel: '試合数',
    winsLabel: '勝利',
    bestDartsLabel: '最少ダーツ',
    bestAvgLabel: '最高平均',
    total180Label: '180 回数',
    controlsTitle: '操作方法',
    rulesTitle: '501 ルール',
    controlsList: [
      'ボード上でマウス／タッチ移動して狙い、クリックで即投擲。長押しして離すとパワー調整（約 82% が最も精密）。',
      'キーボード：矢印 / WASD で微調整、Space / Enter で投擲・次ラウンド、R でリスタート。',
      '破線円は難易度とパワーに応じた予想ばらつき範囲。「ブレ」を OFF にすると安定して狙えます。',
    ],
    rulesList: [
      '501 点スタート、1 ラウンド 3 投で減点していき、ちょうど 0 にした方が勝利です。',
      'インブル 50 点、アウターブル 25 点、内側の細い帯はトリプル（T20=60）、外側の細い帯はダブル。',
      'バースト：0 未満になるとラウンド開始時の点数に戻ります。ダブルアウト時はダブルかブルで上がり、残り 1 点もバーストです。',
    ],
    canvasHint: '移動で照準 · クリック即投 / 長押しで調整 · ブル 50 · T20 = 60',
    aiThinking: 'AI が狙っています…',
    gameOverWin: 'チェックアウト勝利！',
    gameOverAiWin: 'AI が先にフィニッシュ',
    gameOverSub: '成績はページメモリ内のみに保持され、リロードで消去されます',
    dartsUsedLabel: '使用ダーツ',
    notices: {
      none: '',
      single: 'シングルヒット',
      double: 'ダブル！',
      triple: 'トリプル！',
      'outer-bull': 'アウターブル 25！',
      'inner-bull': 'インブル 50！',
      miss: 'ボード外',
      bust: 'バースト！ラウンド開始点に戻りました',
      'bust-need-double': 'バースト！ダブルアウトはダブル／ブル必須（残り1不可）',
      checkout: 'チェックアウト！',
      'ton-80': '180！！',
      'ton-plus': '100点超え！',
      'ai-win': 'AI チェックアウト',
      'visit-complete': 'ラウンド終了',
    },
  },
}

const CANVAS_LOGICAL_SIZE = 540
const BOARD_SCALE = 1.07
const SECTOR_GEOMS = getSectorGeometries()

// Precompute classic dartboard colors
const BLACK_SECTOR = '#18181b'
const CREAM_SECTOR = '#f1e7d0'
const CRIMSON = '#c92a2a'
const EMERALD = '#1b7a46'
const WIRE_COLOR = 'rgba(226, 232, 240, 0.72)'

function playDartSfx(kind: 'hit' | 'triple' | 'double' | 'bull' | 'miss' | 'bust' | 'win' | 'ton180', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    if (kind === 'miss') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(110, now)
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.08)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.1)
    } else if (kind === 'hit') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(190, now)
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.07)
      gain.gain.setValueAtTime(0.16, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
      osc.start(now)
      osc.stop(now + 0.09)
    } else if (kind === 'double') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(380, now)
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
      osc.start(now)
      osc.stop(now + 0.15)
    } else if (kind === 'triple') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.055)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
      osc.start(now)
      osc.stop(now + 0.2)
    } else if (kind === 'bull') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(659.25, now)
      osc.frequency.setValueAtTime(880, now + 0.06)
      gain.gain.setValueAtTime(0.16, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (kind === 'bust') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(175, now)
      osc.frequency.linearRampToValueAtTime(110, now + 0.24)
      gain.gain.setValueAtTime(0.09, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26)
      osc.start(now)
      osc.stop(now + 0.28)
    } else if (kind === 'win' || kind === 'ton180') {
      const notes = kind === 'win' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 783.99, 987.77]
      notes.forEach((freq, i) => {
        const nOsc = ctx.createOscillator()
        const nGain = ctx.createGain()
        nOsc.type = 'triangle'
        nOsc.frequency.setValueAtTime(freq, now + i * 0.085)
        nGain.gain.setValueAtTime(0.12, now + i * 0.085)
        nGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.26)
        nOsc.connect(nGain)
        nGain.connect(ctx.destination)
        nOsc.start(now + i * 0.085)
        nOsc.stop(now + i * 0.085 + 0.28)
      })
      osc.disconnect()
      gain.disconnect()
    }

    window.setTimeout(() => {
      ctx.close().catch(() => undefined)
    }, 550)
  } catch {
    // Ignore blocked audio context errors
  }
}

function drawDartboard(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save()
  ctx.translate(cx, cy)

  // Outer cabinet dark backdrop vignette
  const outerGrad = ctx.createRadialGradient(0, 0, BOARD_RADIUS * scale * 0.8, 0, 0, SURROUND_RADIUS * scale * 1.15)
  outerGrad.addColorStop(0, '#1e293b')
  outerGrad.addColorStop(1, '#090f1a')
  ctx.fillStyle = outerGrad
  ctx.beginPath()
  ctx.arc(0, 0, SURROUND_RADIUS * scale * 1.15, 0, Math.PI * 2)
  ctx.fill()

  // Catch surround ring
  const surroundGrad = ctx.createRadialGradient(-20, -25, 30, 0, 0, SURROUND_RADIUS * scale)
  surroundGrad.addColorStop(0, '#1f2937')
  surroundGrad.addColorStop(0.76, '#111827')
  surroundGrad.addColorStop(1, '#030712')
  ctx.fillStyle = surroundGrad
  ctx.beginPath()
  ctx.arc(0, 0, SURROUND_RADIUS * scale, 0, Math.PI * 2)
  ctx.fill()

  // Subtle brass outer bevel ring
  ctx.strokeStyle = 'rgba(217, 179, 98, 0.35)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, SURROUND_RADIUS * scale - 2, 0, Math.PI * 2)
  ctx.stroke()

  // Drop shadow under bristle board
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.65)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#09090b'
  ctx.beginPath()
  ctx.arc(0, 0, (BOARD_RADIUS + 10) * scale, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Draw 20 sectors
  const rInnerSingle = TRIPLE_INNER_RADIUS * scale
  const rTripleOuter = TRIPLE_OUTER_RADIUS * scale
  const rDoubleInner = DOUBLE_INNER_RADIUS * scale
  const rDoubleOuter = DOUBLE_OUTER_RADIUS * scale
  const rOuterBull = OUTER_BULL_RADIUS * scale
  const rInnerBull = INNER_BULL_RADIUS * scale

  const drawAnnularWedge = (
    r0: number,
    r1: number,
    a0: number,
    a1: number,
    fill: string
  ) => {
    ctx.beginPath()
    ctx.arc(0, 0, r1, a0, a1, false)
    ctx.arc(0, 0, r0, a1, a0, true)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }

  SECTOR_GEOMS.forEach((geom, idx) => {
    const isEven = idx % 2 === 0
    const singleFill = isEven ? BLACK_SECTOR : CREAM_SECTOR
    const multFill = isEven ? CRIMSON : EMERALD
    const a0 = geom.startAngleRad
    const a1 = geom.endAngleRad

    drawAnnularWedge(rOuterBull, rInnerSingle, a0, a1, singleFill)
    drawAnnularWedge(rInnerSingle, rTripleOuter, a0, a1, multFill)
    drawAnnularWedge(rTripleOuter, rDoubleInner, a0, a1, singleFill)
    drawAnnularWedge(rDoubleInner, rDoubleOuter, a0, a1, multFill)
  })

  // Subtle bristle lighting sheen
  const sheen = ctx.createRadialGradient(-45 * scale, -60 * scale, 10, 0, 0, rDoubleOuter)
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)')
  sheen.addColorStop(0.65, 'rgba(255, 255, 255, 0.01)')
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.2)')
  ctx.fillStyle = sheen
  ctx.beginPath()
  ctx.arc(0, 0, rDoubleOuter, 0, Math.PI * 2)
  ctx.fill()

  // Spider radial wires
  ctx.strokeStyle = WIRE_COLOR
  ctx.lineWidth = 1.15
  for (const geom of SECTOR_GEOMS) {
    ctx.beginPath()
    ctx.moveTo(Math.cos(geom.startAngleRad) * rOuterBull, Math.sin(geom.startAngleRad) * rOuterBull)
    ctx.lineTo(Math.cos(geom.startAngleRad) * rDoubleOuter, Math.sin(geom.startAngleRad) * rDoubleOuter)
    ctx.stroke()
  }

  // Spider circular wires
  const ringRadii = [rInnerSingle, rTripleOuter, rDoubleInner, rDoubleOuter]
  for (const r of ringRadii) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Outer bull (25)
  ctx.fillStyle = EMERALD
  ctx.beginPath()
  ctx.arc(0, 0, rOuterBull, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = WIRE_COLOR
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Inner bull / Bullseye (50)
  ctx.fillStyle = CRIMSON
  ctx.beginPath()
  ctx.arc(0, 0, rInnerBull, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = WIRE_COLOR
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Outer number ring wire
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, 0, (BOARD_RADIUS + 42) * scale, 0, Math.PI * 2)
  ctx.stroke()

  // Crisp classic numbers around board
  const numRadius = (BOARD_RADIUS + 26) * scale
  ctx.fillStyle = '#f8fafc'
  ctx.font = `700 ${Math.round(16 * scale)}px Inter, ui-sans-serif, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const geom of SECTOR_GEOMS) {
    const nx = Math.cos(geom.centerAngleRad) * numRadius
    const ny = Math.sin(geom.centerAngleRad) * numRadius
    ctx.fillText(String(geom.sector), nx, ny)
  }

  ctx.restore()
}

function drawStuckDart(
  ctx: CanvasRenderingContext2D,
  dart: StuckDart,
  cx: number,
  cy: number,
  scale: number
) {
  const x = cx + dart.hit.x * scale
  const y = cy + dart.hit.y * scale
  const isAi = dart.player === 'ai'
  const flightPrimary = isAi ? '#f43f5e' : '#38bdf8'
  const flightAccent = isAi ? '#fda4af' : '#e0f2fe'

  // Slight deterministic tilt angle per dart id so clustered darts read distinctly
  const angle = -0.68 + ((dart.id * 37) % 10) * 0.032 - 0.14
  const shaftLen = 28 * scale

  ctx.save()
  ctx.translate(x, y)

  // Soft shadow cast downward-right onto the bristle surface
  ctx.save()
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.cos(angle + 0.55) * shaftLen * 0.72, Math.sin(angle + 0.55) * shaftLen * 0.72)
  ctx.stroke()
  ctx.restore()

  // Tiny pin puncture dot at exact landing coordinate
  ctx.fillStyle = dart.wasBust ? '#ef4444' : dart.wasCheckout ? '#fbbf24' : '#f8fafc'
  ctx.beginPath()
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.rotate(angle)

  // Steel point
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(5 * scale, 0)
  ctx.stroke()

  // Knurled barrel
  const barrelGrad = ctx.createLinearGradient(5 * scale, -3, 5 * scale, 3)
  barrelGrad.addColorStop(0, '#f1f5f9')
  barrelGrad.addColorStop(0.5, '#64748b')
  barrelGrad.addColorStop(1, '#334155')
  ctx.strokeStyle = barrelGrad
  ctx.lineWidth = 4.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(5 * scale, 0)
  ctx.lineTo(15 * scale, 0)
  ctx.stroke()

  // Shaft
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(15 * scale, 0)
  ctx.lineTo(25 * scale, 0)
  ctx.stroke()

  // Flights (diamond fins)
  ctx.fillStyle = flightPrimary
  ctx.beginPath()
  ctx.moveTo(21 * scale, 0)
  ctx.lineTo(28 * scale, -7.5 * scale)
  ctx.lineTo(35 * scale, -5 * scale)
  ctx.lineTo(32 * scale, 0)
  ctx.lineTo(35 * scale, 5 * scale)
  ctx.lineTo(28 * scale, 7.5 * scale)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = flightAccent
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(21 * scale, 0)
  ctx.lineTo(33 * scale, 0)
  ctx.stroke()

  ctx.restore()
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  aimX: number,
  aimY: number,
  sigmaMm: number,
  charging: boolean,
  chargePower: number
) {
  const x = cx + aimX * scale
  const y = cy + aimY * scale
  const scatterR = Math.max(4, sigmaMm * scale)

  ctx.save()
  ctx.translate(x, y)

  // Predicted scatter ring (dashed)
  ctx.strokeStyle = charging ? 'rgba(251, 191, 36, 0.72)' : 'rgba(56, 189, 248, 0.55)'
  ctx.lineWidth = 1.4
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(0, 0, scatterR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Power charging arc when holding pointer
  if (charging) {
    const pct = (chargePower - MIN_POWER) / (MAX_POWER - MIN_POWER)
    const isSweet = Math.abs(chargePower - OPTIMAL_POWER) <= 0.08
    ctx.strokeStyle = isSweet ? '#10b981' : '#f59e0b'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.arc(0, 0, scatterR + 7, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2)
    ctx.stroke()
  }

  // Crisp precision crosshair
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  const gap = 4
  const arm = 11
  ctx.beginPath()
  ctx.moveTo(-arm, 0)
  ctx.lineTo(-gap, 0)
  ctx.moveTo(gap, 0)
  ctx.lineTo(arm, 0)
  ctx.moveTo(0, -arm)
  ctx.lineTo(0, -gap)
  ctx.moveTo(0, gap)
  ctx.lineTo(0, arm)
  ctx.stroke()

  ctx.fillStyle = charging ? '#fbbf24' : '#38bdf8'
  ctx.beginPath()
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export default function DartsGame() {
  const { language } = useI18n()
  const locale: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<DartsGameState>(() =>
    createGame({ mode: 'solo', checkoutRule: 'straight-out', difficulty: 'normal', swayEnabled: true })
  )
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [powerDisplay, setPowerDisplay] = useState(DEFAULT_POWER)
  const [isCharging, setIsCharging] = useState(false)
  const [session, setSession] = useState<SessionStats>({
    gamesPlayed: 0,
    wins: 0,
    bestDarts: null,
    bestAvg: null,
    total180s: 0,
  })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<DartsGameState>(game)
  const soundRef = useRef(soundEnabled)
  const flyingRef = useRef<FlyingDart | null>(null)
  const badgesRef = useRef<FloatingBadge[]>([])
  const ripplesRef = useRef<RippleEffect[]>([])
  const chargingRef = useRef(false)
  const chargeStartMsRef = useRef(0)
  const chargePowerRef = useRef(DEFAULT_POWER)
  const chargeDirRef = useRef(1)
  const shakeRef = useRef(0)
  const visitAutoTimerRef = useRef<number | null>(null)
  const aiTimerRef = useRef<number | null>(null)
  const countedGameIdRef = useRef(0)
  const gameCounterRef = useRef(1)

  useEffect(() => {
    gameRef.current = game
  }, [game])

  useEffect(() => {
    soundRef.current = soundEnabled
  }, [soundEnabled])

  const clearTimers = useCallback(() => {
    if (visitAutoTimerRef.current !== null) {
      window.clearTimeout(visitAutoTimerRef.current)
      visitAutoTimerRef.current = null
    }
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current)
      aiTimerRef.current = null
    }
  }, [])

  const recordSessionCompletion = useCallback((finalState: DartsGameState) => {
    if (finalState.phase !== 'game-over') return
    if (countedGameIdRef.current === gameCounterRef.current) return
    countedGameIdRef.current = gameCounterRef.current

    const p = finalState.players.player
    const avg = getThreeDartAverage(p)
    const didWin = finalState.winner === 'player'
    setSession(prev => ({
      gamesPlayed: prev.gamesPlayed + 1,
      wins: prev.wins + (didWin ? 1 : 0),
      bestDarts: didWin ? (prev.bestDarts === null ? p.dartsThrown : Math.min(prev.bestDarts, p.dartsThrown)) : prev.bestDarts,
      bestAvg: prev.bestAvg === null ? avg : Math.max(prev.bestAvg, avg),
      total180s: prev.total180s + p.max180s,
    }))
  }, [])

  const commitLandingFeedback = useCallback(
    (nextState: DartsGameState) => {
      const hit = nextState.lastHit
      if (hit) {
        let color = '#e2e8f0'
        let text = hit.label
        let subText = `+${hit.points}`

        if (nextState.lastNotice === 'bust' || nextState.lastNotice === 'bust-need-double') {
          color = '#ef4444'
          text = 'BUST!'
          subText = undefined
          shakeRef.current = 9
          playDartSfx('bust', soundRef.current)
        } else if (nextState.lastNotice === 'checkout' || nextState.lastNotice === 'ai-win') {
          color = '#fbbf24'
          text = 'CHECKOUT!'
          subText = hit.label
          shakeRef.current = 6
          playDartSfx('win', soundRef.current)
        } else if (nextState.lastNotice === 'ton-80') {
          color = '#f59e0b'
          text = '180!'
          subText = `${hit.label} · ${hit.points}`
          shakeRef.current = 7
          playDartSfx('ton180', soundRef.current)
        } else if (hit.ring === 'inner-bull') {
          color = '#fb7185'
          text = 'BULL'
          subText = '50'
          shakeRef.current = 4
          playDartSfx('bull', soundRef.current)
        } else if (hit.ring === 'outer-bull') {
          color = '#34d399'
          text = '25'
          subText = '+25'
          playDartSfx('hit', soundRef.current)
        } else if (hit.ring === 'triple') {
          color = '#fbbf24'
          text = hit.label
          subText = `${hit.points}`
          shakeRef.current = 3
          playDartSfx('triple', soundRef.current)
        } else if (hit.ring === 'double') {
          color = '#38bdf8'
          text = hit.label
          subText = `${hit.points}`
          playDartSfx('double', soundRef.current)
        } else if (hit.ring === 'miss') {
          color = '#94a3b8'
          text = 'MISS'
          subText = '0'
          playDartSfx('miss', soundRef.current)
        } else {
          playDartSfx('hit', soundRef.current)
        }

        badgesRef.current.push({
          text,
          subText,
          x: hit.x,
          y: Math.max(-180, hit.y - 14),
          lifeMs: 950,
          maxLifeMs: 950,
          color,
        })
        ripplesRef.current.push({
          x: hit.x,
          y: hit.y,
          lifeMs: 420,
          maxLifeMs: 420,
          color,
        })
      }

      gameRef.current = nextState
      setGame(nextState)

      if (nextState.phase === 'game-over') {
        recordSessionCompletion(nextState)
      } else if (nextState.phase === 'visit-end') {
        const delay = nextState.lastNotice === 'bust' || nextState.lastNotice === 'bust-need-double' ? 1450 : 1050
        if (visitAutoTimerRef.current !== null) window.clearTimeout(visitAutoTimerRef.current)
        visitAutoTimerRef.current = window.setTimeout(() => {
          visitAutoTimerRef.current = null
          setGame(prev => {
            if (prev.phase !== 'visit-end') return prev
            const next = startNextVisit(prev)
            gameRef.current = next
            return next
          })
        }, delay)
      }
    },
    [recordSessionCompletion]
  )

  const launchPlayerThrow = useCallback(
    (power: number) => {
      if (flyingRef.current) return
      const curr = gameRef.current
      if (curr.phase !== 'aiming' || curr.activePlayer !== 'player') return

      const nextState = throwDart(curr, { power })
      if (nextState === curr || !nextState.lastHit) return

      const hit = nextState.lastHit
      flyingRef.current = {
        fromX: curr.aimX * 0.35,
        fromY: SURROUND_RADIUS + 35,
        toX: hit.x,
        toY: hit.y,
        elapsedMs: 0,
        durationMs: 145,
        player: 'player',
        pendingState: nextState,
      }
    },
    []
  )

  const handleNextVisitNow = useCallback(() => {
    if (visitAutoTimerRef.current !== null) {
      window.clearTimeout(visitAutoTimerRef.current)
      visitAutoTimerRef.current = null
    }
    setGame(prev => {
      if (prev.phase !== 'visit-end') return prev
      const next = startNextVisit(prev)
      gameRef.current = next
      return next
    })
  }, [])

  const handleRestart = useCallback(
    (override?: Partial<{ mode: DartsMode; checkoutRule: CheckoutRule; difficulty: DartsDifficulty; swayEnabled: boolean }>) => {
      clearTimers()
      flyingRef.current = null
      badgesRef.current = []
      ripplesRef.current = []
      chargingRef.current = false
      setIsCharging(false)
      chargePowerRef.current = DEFAULT_POWER
      setPowerDisplay(DEFAULT_POWER)
      gameCounterRef.current += 1
      setGame(prev => {
        const next = restartGame(prev, override)
        gameRef.current = next
        return next
      })
    },
    [clearTimers]
  )

  // Schedule AI turns automatically in vs-ai mode
  useEffect(() => {
    if (game.options.mode !== 'vs-ai') return
    if (game.phase !== 'aiming' || game.activePlayer !== 'ai') return
    if (flyingRef.current) return

    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null
      if (flyingRef.current) return
      const curr = gameRef.current
      if (curr.phase !== 'aiming' || curr.activePlayer !== 'ai') return
      const nextState = performAiThrow(curr)
      if (nextState === curr || !nextState.lastHit) return
      const hit = nextState.lastHit
      flyingRef.current = {
        fromX: 0,
        fromY: SURROUND_RADIUS + 30,
        toX: hit.x,
        toY: hit.y,
        elapsedMs: 0,
        durationMs: 175,
        player: 'ai',
        pendingState: nextState,
      }
    }, 620)

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current)
        aiTimerRef.current = null
      }
    }
  }, [game.options.mode, game.phase, game.activePlayer, game.dartsRemaining, game.round])

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      const key = e.key.toLowerCase()
      const stepMm = e.shiftKey ? 2 : 7

      if (key === 'r') {
        e.preventDefault()
        handleRestart()
        return
      }

      const curr = gameRef.current
      if (curr.phase === 'visit-end' && (key === ' ' || key === 'enter' || key === 'n')) {
        e.preventDefault()
        handleNextVisitNow()
        return
      }

      if (curr.phase !== 'aiming' || curr.activePlayer !== 'player') return

      if (key === 'arrowleft' || key === 'a') {
        e.preventDefault()
        const next = nudgeAim(curr, -stepMm, 0)
        gameRef.current = next
        setGame(next)
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault()
        const next = nudgeAim(curr, stepMm, 0)
        gameRef.current = next
        setGame(next)
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault()
        const next = nudgeAim(curr, 0, -stepMm)
        gameRef.current = next
        setGame(next)
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault()
        const next = nudgeAim(curr, 0, stepMm)
        gameRef.current = next
        setGame(next)
      } else if (key === ' ' || key === 'enter') {
        e.preventDefault()
        launchPlayerThrow(DEFAULT_POWER)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleNextVisitNow, handleRestart, launchPlayerThrow])

  // Cleanup timers on unmount
  useEffect(() => () => clearTimers(), [clearTimers])

  // High-DPI Canvas render & animation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let lastTs = performance.now()
    let accumulator = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(CANVAS_LOGICAL_SIZE * dpr)
      canvas.height = Math.round(CANVAS_LOGICAL_SIZE * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const loop = (ts: number) => {
      const rawDt = Math.min(64, Math.max(0, ts - lastTs))
      lastTs = ts
      accumulator += rawDt

      while (accumulator >= FIXED_STEP_MS) {
        const curr = gameRef.current
        if (curr.phase !== 'game-over') {
          const stepped = stepGame(curr, FIXED_STEP_MS)
          if (stepped !== curr) {
            gameRef.current = stepped
          }
        }

        // Update hold-to-charge power oscillation
        if (chargingRef.current && ts - chargeStartMsRef.current > 120) {
          let nextP = chargePowerRef.current + chargeDirRef.current * 0.016
          if (nextP >= MAX_POWER) {
            nextP = MAX_POWER
            chargeDirRef.current = -1
          } else if (nextP <= MIN_POWER) {
            nextP = MIN_POWER
            chargeDirRef.current = 1
          }
          chargePowerRef.current = nextP
          setPowerDisplay(nextP)
        }

        // Advance flying dart
        if (flyingRef.current) {
          flyingRef.current.elapsedMs += FIXED_STEP_MS
          if (flyingRef.current.elapsedMs >= flyingRef.current.durationMs) {
            const done = flyingRef.current.pendingState
            flyingRef.current = null
            commitLandingFeedback(done)
          }
        }

        // Decay shake
        shakeRef.current = Math.max(0, shakeRef.current * 0.84 - 0.1)

        // Advance ripples and floating badges
        ripplesRef.current = ripplesRef.current
          .map(r => ({ ...r, lifeMs: r.lifeMs - FIXED_STEP_MS }))
          .filter(r => r.lifeMs > 0)
        badgesRef.current = badgesRef.current
          .map(b => ({ ...b, lifeMs: b.lifeMs - FIXED_STEP_MS, y: b.y - 0.25 }))
          .filter(b => b.lifeMs > 0)

        accumulator -= FIXED_STEP_MS
      }

      // Draw frame
      const state = gameRef.current
      const cx = CANVAS_LOGICAL_SIZE / 2
      const cy = CANVAS_LOGICAL_SIZE / 2
      const shakeX = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current * 2 : 0
      const shakeY = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current * 2 : 0

      ctx.clearRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE)
      ctx.save()
      ctx.translate(shakeX, shakeY)

      drawDartboard(ctx, cx, cy, BOARD_SCALE)

      // Impact ripples
      for (const r of ripplesRef.current) {
        const progress = 1 - r.lifeMs / r.maxLifeMs
        ctx.save()
        ctx.strokeStyle = r.color
        ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(cx + r.x * BOARD_SCALE, cy + r.y * BOARD_SCALE, 4 + progress * 28, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      // Stuck darts on board
      for (const dart of state.boardDarts) {
        drawStuckDart(ctx, dart, cx, cy, BOARD_SCALE)
      }

      // Flying dart animation
      if (flyingRef.current) {
        const f = flyingRef.current
        const p = Math.min(1, f.elapsedMs / f.durationMs)
        const ease = 1 - Math.pow(1 - p, 2.2)
        const x = f.fromX + (f.toX - f.fromX) * ease
        const y = f.fromY + (f.toY - f.fromY) * ease - Math.sin(p * Math.PI) * 32
        const dartScale = BOARD_SCALE * (2.35 - 1.35 * ease)

        ctx.save()
        ctx.translate(cx + x * BOARD_SCALE, cy + y * BOARD_SCALE)
        ctx.fillStyle = f.player === 'ai' ? '#f43f5e' : '#38bdf8'
        ctx.beginPath()
        ctx.ellipse(0, 0, 5 * dartScale, 14 * dartScale, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(0, -10 * dartScale, 2.4 * dartScale, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Crosshair while player aims
      if (state.phase === 'aiming' && state.activePlayer === 'player' && !flyingRef.current) {
        const activePower = chargingRef.current && ts - chargeStartMsRef.current > 120 ? chargePowerRef.current : DEFAULT_POWER
        const sigma = getScatterSigmaMm(activePower, state.options.difficulty)
        drawCrosshair(
          ctx,
          cx,
          cy,
          BOARD_SCALE,
          state.aimX + state.swayX,
          state.aimY + state.swayY,
          sigma,
          chargingRef.current && ts - chargeStartMsRef.current > 120,
          activePower
        )
      }

      // Floating score badges
      for (const b of badgesRef.current) {
        const alpha = Math.min(1, (b.lifeMs / b.maxLifeMs) * 1.4)
        ctx.save()
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.font = '800 19px Inter, ui-sans-serif, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)'
        const bx = cx + b.x * BOARD_SCALE
        const by = cy + b.y * BOARD_SCALE
        ctx.strokeText(b.text, bx, by)
        ctx.fillStyle = b.color
        ctx.fillText(b.text, bx, by)
        if (b.subText) {
          ctx.font = '700 13px Inter, ui-sans-serif, system-ui, sans-serif'
          ctx.strokeText(b.subText, bx, by + 18)
          ctx.fillStyle = '#f8fafc'
          ctx.fillText(b.subText, bx, by + 18)
        }
        ctx.restore()
      }

      ctx.restore()
      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [commitLandingFeedback])

  const pointerToBoardMm = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const lx = ((e.clientX - rect.left) / rect.width) * CANVAS_LOGICAL_SIZE
    const ly = ((e.clientY - rect.top) / rect.height) * CANVAS_LOGICAL_SIZE
    return {
      x: (lx - CANVAS_LOGICAL_SIZE / 2) / BOARD_SCALE,
      y: (ly - CANVAS_LOGICAL_SIZE / 2) / BOARD_SCALE,
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const pt = pointerToBoardMm(e)
    if (!pt) return
    const curr = gameRef.current
    if (curr.phase === 'game-over') return
    const next = setAim(curr, pt.x, pt.y)
    if (next !== curr) {
      gameRef.current = next
    }
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const pt = pointerToBoardMm(e)
    if (pt) {
      const curr = gameRef.current
      if (curr.phase === 'visit-end') {
        handleNextVisitNow()
        return
      }
      const next = setAim(curr, pt.x, pt.y)
      gameRef.current = next
    }

    if (gameRef.current.phase !== 'aiming' || gameRef.current.activePlayer !== 'player') return
    chargingRef.current = true
    chargeStartMsRef.current = performance.now()
    chargePowerRef.current = DEFAULT_POWER
    chargeDirRef.current = 1
    setPowerDisplay(DEFAULT_POWER)
    setIsCharging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const handlePointerUp = () => {
    if (!chargingRef.current) return
    const heldMs = performance.now() - chargeStartMsRef.current
    const power = heldMs > 120 ? chargePowerRef.current : DEFAULT_POWER
    chargingRef.current = false
    setIsCharging(false)
    setPowerDisplay(DEFAULT_POWER)
    chargePowerRef.current = DEFAULT_POWER
    launchPlayerThrow(power)
  }

  const playerStats = game.players.player
  const aiStats = game.players.ai
  const playerAvg = getThreeDartAverage(playerStats)
  const aiAvg = getThreeDartAverage(aiStats)

  const checkoutHint = useMemo(
    () =>
      game.activePlayer === 'player'
        ? getCheckoutSuggestion(
            playerStats.remaining,
            game.phase === 'aiming' ? game.dartsRemaining : DARTS_PER_TURN,
            game.options.checkoutRule === 'double-out'
          )
        : null,
    [game.activePlayer, game.dartsRemaining, game.options.checkoutRule, game.phase, playerStats.remaining]
  )

  const powerPct = Math.round(powerDisplay * 100)
  const recentHistory = useMemo(() => [...game.history].reverse().slice(0, 8), [game.history])

  const noticeText = copy.notices[game.lastNotice]
  const noticeColor =
    game.lastNotice === 'bust' || game.lastNotice === 'bust-need-double' || game.lastNotice === 'ai-win'
      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
      : game.lastNotice === 'checkout' || game.lastNotice === 'ton-80' || game.lastNotice === 'inner-bull'
        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
        : game.lastNotice === 'triple' || game.lastNotice === 'ton-plus'
          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy note */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{copy.privacyBadge}</span>
          </div>
          <span className="text-[11px] opacity-90">{copy.privacyNote}</span>
        </div>

        {/* Options toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Mode */}
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['solo', 'vs-ai'] as DartsMode[]).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleRestart({ mode: m })}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    game.options.mode === m
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {m === 'solo' ? copy.modeSolo : copy.modeVsAi}
                </button>
              ))}
            </div>

            {/* Checkout rule */}
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['straight-out', 'double-out'] as CheckoutRule[]).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRestart({ checkoutRule: r })}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    game.options.checkoutRule === r
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {r === 'straight-out' ? copy.ruleStraight : copy.ruleDouble}
                </button>
              ))}
            </div>

            {/* Difficulty */}
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['easy', 'normal', 'pro'] as DartsDifficulty[]).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleRestart({ difficulty: d })}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    game.options.difficulty === d
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {d === 'easy' ? copy.diffEasy : d === 'normal' ? copy.diffNormal : copy.diffPro}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                setGame(prev => {
                  const next = { ...prev, options: { ...prev.options, swayEnabled: !prev.options.swayEnabled }, swayX: 0, swayY: 0 }
                  gameRef.current = next
                  return next
                })
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold transition ${
                game.options.swayEnabled
                  ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              {game.options.swayEnabled ? copy.swayOn : copy.swayOff}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled(v => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
            <button
              type="button"
              onClick={() => handleRestart()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restartBtn}
            </button>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,540px)_1fr]">
          {/* Dartboard Canvas Column */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-950 p-3 shadow-md dark:border-slate-800">
            <div className="relative w-full max-w-[520px] aspect-square select-none touch-none">
              <canvas
                ref={canvasRef}
                className="h-full w-full cursor-crosshair rounded-full"
                onPointerMove={handlePointerMove}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              />

              {/* AI thinking pill */}
              {game.phase === 'aiming' && game.activePlayer === 'ai' && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-rose-600/90 px-3 py-1 text-xs font-bold text-white shadow">
                  {copy.aiThinking}
                </div>
              )}

              {/* Game over overlay */}
              {game.phase === 'game-over' && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/75 p-4 backdrop-blur-sm">
                  <div className="w-full max-w-[290px] rounded-2xl border border-amber-400/30 bg-slate-900/95 p-5 text-center shadow-2xl">
                    <Trophy className="mx-auto h-9 w-9 text-amber-400" />
                    <h3 className="mt-2 text-lg font-black text-white">
                      {game.winner === 'ai' ? copy.gameOverAiWin : copy.gameOverWin}
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-950/80 p-3 text-xs">
                      <div>
                        <div className="text-slate-400">{copy.dartsUsedLabel}</div>
                        <div className="mt-0.5 text-xl font-black tabular-nums text-amber-400">
                          {game.players[game.winner ?? 'player'].dartsThrown}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">{copy.avgLabel}</div>
                        <div className="mt-0.5 text-xl font-black tabular-nums text-sky-400">
                          {getThreeDartAverage(game.players[game.winner ?? 'player']).toFixed(1)}
                        </div>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-400">{copy.gameOverSub}</p>
                    <button
                      type="button"
                      onClick={() => handleRestart()}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-400"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Power meter + quick action row */}
            <div className="mt-3 w-full max-w-[520px] space-y-2 px-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Activity className="h-3.5 w-3.5 text-sky-400" />
                  {copy.powerLabel}
                </span>
                <span className="font-mono tabular-nums text-amber-300">
                  {powerPct}% {Math.abs(powerDisplay - OPTIMAL_POWER) <= 0.08 ? `· ${copy.sweetSpot}` : ''}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                {/* Optimal sweet spot band around 82% */}
                <div
                  className="absolute inset-y-0 bg-emerald-500/35"
                  style={{ left: '74%', width: '16%' }}
                />
                <div
                  className={`h-full rounded-full transition-[width] duration-75 ${
                    isCharging ? 'bg-amber-400' : 'bg-sky-400'
                  }`}
                  style={{ width: `${powerPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                {game.phase === 'visit-end' ? (
                  <button
                    type="button"
                    onClick={handleNextVisitNow}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {copy.nextVisitBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={game.phase !== 'aiming' || game.activePlayer !== 'player'}
                    onClick={() => launchPlayerThrow(DEFAULT_POWER)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Target className="h-4 w-4" />
                    {copy.throwBtn}
                  </button>
                )}
              </div>
              <p className="text-center text-[11px] text-slate-400">{copy.canvasHint}</p>
            </div>
          </div>

          {/* Right Panel: Scoreboard, Checkout, History, Rules */}
          <div className="flex flex-col gap-4">
            {/* Player / AI Score Cards */}
            <div className={`grid gap-3 ${game.options.mode === 'vs-ai' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
              <div
                className={`rounded-2xl border p-4 transition ${
                  game.activePlayer === 'player' && game.phase !== 'game-over'
                    ? 'border-sky-500 bg-sky-50/70 shadow-sm dark:border-sky-500/70 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-sky-500" />
                    {copy.playerLabel}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {copy.avgLabel}: {playerAvg.toFixed(1)}
                  </span>
                </div>
                <div className="mt-1 flex items-end justify-between">
                  <span className="text-4xl font-black tabular-nums text-slate-900 dark:text-white">
                    {playerStats.remaining}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    / {STARTING_SCORE}
                  </span>
                </div>
              </div>

              {game.options.mode === 'vs-ai' && (
                <div
                  className={`rounded-2xl border p-4 transition ${
                    game.activePlayer === 'ai' && game.phase !== 'game-over'
                      ? 'border-rose-500 bg-rose-50/70 shadow-sm dark:border-rose-500/70 dark:bg-rose-950/30'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Bot className="h-3.5 w-3.5 text-rose-500" />
                      {copy.aiLabel}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {copy.avgLabel}: {aiAvg.toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-end justify-between">
                    <span className="text-4xl font-black tabular-nums text-slate-900 dark:text-white">
                      {aiStats.remaining}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / {STARTING_SCORE}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Round / Darts left / Visit score */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.roundLabel}</div>
                <div className="mt-0.5 text-2xl font-black tabular-nums text-slate-900 dark:text-white">
                  {game.round}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.dartsLeftLabel}</div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[0, 1, 2].map(idx => (
                    <span
                      key={idx}
                      className={`h-4 w-4 rounded-full transition ${
                        idx < game.dartsRemaining
                          ? 'bg-sky-500 shadow-sm shadow-sky-500/50'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">
                    {game.dartsRemaining}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.visitScoreLabel}</div>
                <div className="mt-0.5 text-2xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                  {game.lastScoredInVisit}
                </div>
              </div>
            </div>

            {/* Current visit darts + Notice + Checkout hint */}
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {[0, 1, 2].map(i => {
                    const d = game.visitDarts[i]
                    return (
                      <div
                        key={i}
                        className={`min-w-[66px] rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs font-bold ${
                          d
                            ? d.wasBust
                              ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                              : d.hit.ring === 'triple' || d.hit.ring === 'inner-bull'
                                ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                : 'border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                            : 'border-dashed border-slate-300 text-slate-400 dark:border-slate-700'
                        }`}
                      >
                        {d ? `${d.hit.label} (${d.hit.points})` : '--'}
                      </div>
                    )
                  })}
                </div>
                {checkoutHint && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/70 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{copy.checkoutHintLabel}:</span>
                    <span className="font-mono font-bold">{checkoutHint.join(' · ')}</span>
                  </div>
                )}
              </div>

              {noticeText && (
                <div className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${noticeColor}`}>
                  {noticeText}
                </div>
              )}
            </div>

            {/* Session Stats (in-memory only) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {copy.sessionTitle}
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">{copy.gamesLabel}</div>
                  <div className="font-black tabular-nums text-slate-900 dark:text-white">{session.gamesPlayed}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">{copy.winsLabel}</div>
                  <div className="font-black tabular-nums text-emerald-600 dark:text-emerald-400">{session.wins}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">{copy.bestDartsLabel}</div>
                  <div className="font-black tabular-nums text-amber-600 dark:text-amber-400">
                    {session.bestDarts ?? '--'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">{copy.bestAvgLabel}</div>
                  <div className="font-black tabular-nums text-sky-600 dark:text-sky-400">
                    {session.bestAvg !== null ? session.bestAvg.toFixed(1) : '--'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">{copy.total180Label}</div>
                  <div className="font-black tabular-nums text-rose-600 dark:text-rose-400">{session.total180s}</div>
                </div>
              </div>
            </div>

            {/* Recent Visit History */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {copy.historyTitle}
              </div>
              {recentHistory.length === 0 ? (
                <p className="text-xs text-slate-400">{copy.noHistory}</p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-xs">
                  {recentHistory.map((h, i) => (
                    <div
                      key={`${h.round}-${h.player}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-slate-500">R{h.round}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            h.player === 'ai'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                          }`}
                        >
                          {h.player === 'ai' ? 'AI' : 'P1'}
                        </span>
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-200">
                          {h.darts.map(d => d.label).join(' · ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {h.bust ? (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                            {copy.bustTag}
                          </span>
                        ) : h.checkout ? (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                            {copy.checkoutTag}
                          </span>
                        ) : (
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            -{h.scored}
                          </span>
                        )}
                        <span className="w-9 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {h.endScore}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Controls & Rules Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                  <Info className="h-3.5 w-3.5 text-sky-500" />
                  {copy.controlsTitle}
                </div>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                  {copy.controlsList.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  {copy.rulesTitle}
                </div>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                  {copy.rulesList.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
