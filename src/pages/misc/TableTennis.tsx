import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Activity,
  Bot,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BALL_RADIUS,
  FIXED_STEP_MS,
  NET_HALF_WIDTH,
  NET_HEIGHT,
  NET_Y,
  TABLE_HALF_WIDTH,
  TABLE_LENGTH,
  TARGET_SCORE_OPTIONS,
  createGame,
  isInDeuce,
  nudgePlayerPaddle,
  projectPoint,
  restartGame,
  serveBall,
  setDifficulty,
  setPlayerPaddleTarget,
  setSpinMode,
  setTargetScore,
  startGame,
  stepGame,
  togglePause,
  unprojectToPlayerPlane,
  type Difficulty,
  type PointReason,
  type SpinType,
  type TableTennisEvent,
  type TableTennisState,
} from '../../lib/tableTennis'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface BounceRipple {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  size: number
  color: string
}

interface BannerEffect {
  text: string
  subText?: string
  color: string
  lifeMs: number
  maxLifeMs: number
}

interface SessionStats {
  matches: number
  wins: number
  losses: number
  longestRally: number
  fastestShotKmh: number
  playerWinners: number
  lets: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  playerLabel: string
  aiLabel: string
  servingBadge: string
  deuceBadge: string
  targetLabel: string
  pointsUnit: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  diffPro: string
  spinLabel: string
  spinFlat: string
  spinTop: string
  spinBack: string
  startBtn: string
  serveBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  soundOn: string
  soundOff: string
  readyTitle: string
  readySubtitle: string
  servePrompt: string
  aiServePrompt: string
  pausedTitle: string
  pausedSubtitle: string
  playerWonTitle: string
  aiWonTitle: string
  finalScoreLabel: string
  pointPlayer: string
  pointAi: string
  reasonWinner: string
  reasonDoubleBounce: string
  reasonOut: string
  reasonNetFault: string
  reasonOwnSide: string
  reasonServeFault: string
  reasonLet: string
  netClipText: string
  rallyLabel: string
  speedLabel: string
  statsTitle: string
  statMatches: string
  statRecord: string
  statLongestRally: string
  statFastestShot: string
  statWinners: string
  statLets: string
  controlsTitle: string
  controlItems: string[]
  rulesTitle: string
  ruleItems: string[]
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 不写本地存储',
    privacyNote: '全部物理计算、音效合成与战绩统计仅在当前页面内存运行，刷新即重置，不发送任何网络请求。',
    playerLabel: '你',
    aiLabel: '电脑',
    servingBadge: '发球',
    deuceBadge: 'DEUCE 平分加赛',
    targetLabel: '赛制',
    pointsUnit: '分制',
    difficultyLabel: '难度',
    diffEasy: '轻松',
    diffNormal: '标准',
    diffPro: '大师',
    spinLabel: '旋转',
    spinFlat: '平击',
    spinTop: '上旋',
    spinBack: '下旋',
    startBtn: '开始比赛',
    serveBtn: '点击发球',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重开',
    playAgainBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '静音',
    readyTitle: '乒乓球在线对战',
    readySubtitle: '移动球拍回击来球，控制落点与旋转，率先达到目标分且领先 2 分获胜。',
    servePrompt: '点击球台或按空格发球',
    aiServePrompt: '电脑准备发球…',
    pausedTitle: '比赛已暂停',
    pausedSubtitle: '按 P 或点击继续按钮恢复对战',
    playerWonTitle: '你赢下了本局！',
    aiWonTitle: '电脑赢下了本局',
    finalScoreLabel: '最终比分',
    pointPlayer: '你得分！',
    pointAi: '电脑得分',
    reasonWinner: '精彩制胜球',
    reasonDoubleBounce: '二跳得分',
    reasonOut: '对手出界',
    reasonNetFault: '下网失误',
    reasonOwnSide: '未过网落台',
    reasonServeFault: '发球失误',
    reasonLet: '擦网重发 (LET)',
    netClipText: '擦网!',
    rallyLabel: '当前回合',
    speedLabel: '最高球速',
    statsTitle: '本页战绩（仅内存）',
    statMatches: '已完赛',
    statRecord: '胜 / 负',
    statLongestRally: '最长回合',
    statFastestShot: '最快球速',
    statWinners: '制胜分',
    statLets: '擦网重发',
    controlsTitle: '操作说明',
    controlItems: [
      '鼠标移动 / 触屏拖动控制己方红色球拍位置与前后推拉。',
      '点击球台或按空格键（Space）发球；横向挥拍可带出侧旋与变线。',
      '键盘支持 ←/→ 或 A/D 左右移动，↑/↓ 或 W/S 前后压球，1/2/3 切换平击/上旋/下旋，P 暂停，R 重开。',
    ],
    rulesTitle: '规则说明',
    ruleItems: [
      '采用标准乒乓球 11 分制（可切换 7/21 分制），10 平后需连续领先 2 分方可获胜。',
      '每 2 分轮换发球方；进入平分（如 10-10）后每 1 分轮换发球。',
      '发球须先落己方台面再过网落对方台面；擦网后仍落入对方台面判擦网重发（LET），不计分。',
    ],
  },
  'en-US': {
    privacyBadge: 'Client-only · Zero uploads · No localStorage',
    privacyNote: 'Physics, synthesized sound, and session stats stay strictly in memory for this page. No network calls or persistent storage.',
    playerLabel: 'You',
    aiLabel: 'AI',
    servingBadge: 'Serve',
    deuceBadge: 'DEUCE · Win by 2',
    targetLabel: 'Match',
    pointsUnit: 'pts',
    difficultyLabel: 'AI Level',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffPro: 'Pro',
    spinLabel: 'Spin',
    spinFlat: 'Flat',
    spinTop: 'Topspin',
    spinBack: 'Backspin',
    startBtn: 'Start Match',
    serveBtn: 'Serve',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    readyTitle: 'Table Tennis',
    readySubtitle: 'Move your paddle to return shots, shape angles and spin, and win by 2 points.',
    servePrompt: 'Click table or press Space to serve',
    aiServePrompt: 'AI preparing serve…',
    pausedTitle: 'Match Paused',
    pausedSubtitle: 'Press P or click Resume to continue',
    playerWonTitle: 'You Win the Match!',
    aiWonTitle: 'AI Wins the Match',
    finalScoreLabel: 'Final Score',
    pointPlayer: 'Point: You!',
    pointAi: 'Point: AI',
    reasonWinner: 'Clean Winner',
    reasonDoubleBounce: 'Double Bounce',
    reasonOut: 'Out of Bounds',
    reasonNetFault: 'Net Fault',
    reasonOwnSide: 'Missed Opponent Side',
    reasonServeFault: 'Serve Fault',
    reasonLet: 'Net Cord · LET (Replay)',
    netClipText: 'Net!',
    rallyLabel: 'Rally',
    speedLabel: 'Top Speed',
    statsTitle: 'Session Stats (In-Memory)',
    statMatches: 'Matches',
    statRecord: 'W / L',
    statLongestRally: 'Best Rally',
    statFastestShot: 'Top Speed',
    statWinners: 'Winners',
    statLets: 'Lets',
    controlsTitle: 'Controls',
    controlItems: [
      'Move mouse or drag touch to control your red paddle left/right and forward/back.',
      'Click the table or press Space to serve; fast lateral swings add sidespin and angle.',
      'Keyboard: Arrow/WASD keys to move, 1/2/3 for Flat/Topspin/Backspin, P to pause, R to restart.',
    ],
    rulesTitle: 'Rules',
    ruleItems: [
      'Standard 11-point scoring (7/21 optional). At deuce (10-10), you must lead by 2 points to win.',
      'Service alternates every 2 points, or every 1 point during deuce.',
      'Serves must bounce on your side first then cross onto the opponent side. A legal serve grazing the net is a LET (replay, no point).',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信なし · localStorage 未使用',
    privacyNote: '物理演算・合成効果音・戦績はこのページのメモリ内のみで動作し、通信や保存は一切行いません。',
    playerLabel: 'あなた',
    aiLabel: 'AI',
    servingBadge: 'サーブ',
    deuceBadge: 'デュース（2点差勝負）',
    targetLabel: 'ゲーム',
    pointsUnit: '点制',
    difficultyLabel: '難易度',
    diffEasy: 'かんたん',
    diffNormal: 'ふつう',
    diffPro: 'プロ',
    spinLabel: '回転',
    spinFlat: 'フラット',
    spinTop: 'トップ',
    spinBack: 'カット',
    startBtn: '試合開始',
    serveBtn: 'サーブ',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直し',
    playAgainBtn: 'もう一度',
    soundOn: '効果音ON',
    soundOff: '消音',
    readyTitle: '卓球ゲーム',
    readySubtitle: 'ラケットを動かして返球し、コースと回転を操って 2 点差で勝利しよう。',
    servePrompt: '台をクリックまたは Space キーでサーブ',
    aiServePrompt: 'AI がサーブ準備中…',
    pausedTitle: '一時停止中',
    pausedSubtitle: 'P キーまたは再開ボタンで試合に戻ります',
    playerWonTitle: 'あなたの勝利！',
    aiWonTitle: 'AI の勝利',
    finalScoreLabel: '最終スコア',
    pointPlayer: 'あなたに得点！',
    pointAi: 'AI に得点',
    reasonWinner: 'ウィナー！',
    reasonDoubleBounce: 'ツーバウンド',
    reasonOut: 'アウト',
    reasonNetFault: 'ネットミス',
    reasonOwnSide: '自陣バウンド',
    reasonServeFault: 'サーブミス',
    reasonLet: 'レット（やり直し）',
    netClipText: 'ネット!',
    rallyLabel: 'ラリー',
    speedLabel: '最高球速',
    statsTitle: 'このページの戦績（メモリ内）',
    statMatches: '試合数',
    statRecord: '勝 / 敗',
    statLongestRally: '最長ラリー',
    statFastestShot: '最高球速',
    statWinners: 'ウィナー',
    statLets: 'レット',
    controlsTitle: '操作方法',
    controlItems: [
      'マウス移動・タッチドラッグで赤いラケットを左右・前後に操作します。',
      '台をクリックまたは Space キーでサーブ。横方向のスイングでサイドスピンがかかります。',
      'キーボード: 矢印 / WASD で移動、1/2/3 でフラット・トップ・カット切替、P で一時停止、R でやり直し。',
    ],
    rulesTitle: 'ルール',
    ruleItems: [
      '標準 11 点制（7/21 点切替可）。10-10 のデュース後は 2 点差をつけるまで続行します。',
      'サーブは 2 本交代、デュース中は 1 本交代です。',
      'サーブは自陣→相手コートにバウンドさせます。ネットに触れて相手コートに入ればレット（やり直し）です。',
    ],
  },
}

const LOGICAL_WIDTH = 900
const LOGICAL_HEIGHT = 560

function reasonText(reason: PointReason | null, copy: CopyPack): string {
  switch (reason) {
    case 'winner':
      return copy.reasonWinner
    case 'double_bounce':
      return copy.reasonDoubleBounce
    case 'out':
      return copy.reasonOut
    case 'net_fault':
      return copy.reasonNetFault
    case 'own_side':
      return copy.reasonOwnSide
    case 'serve_fault':
      return copy.reasonServeFault
    case 'let_serve':
      return copy.reasonLet
    default:
      return ''
  }
}

function playTone(
  ctx: AudioContext | null,
  type: 'hit' | 'bounce' | 'net' | 'let' | 'point' | 'win' | 'lose',
  intensity: number = 1,
): void {
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined)
  }
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)

  if (type === 'hit') {
    osc.type = 'triangle'
    const base = 360 + Math.min(260, intensity * 120)
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.065)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
    osc.start(now)
    osc.stop(now + 0.08)
  } else if (type === 'bounce') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(760, now)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    osc.start(now)
    osc.stop(now + 0.055)
  } else if (type === 'net') {
    osc.type = 'square'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.07)
    gain.gain.setValueAtTime(0.07, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
    osc.start(now)
    osc.stop(now + 0.09)
  } else if (type === 'let') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.setValueAtTime(660, now + 0.08)
    gain.gain.setValueAtTime(0.09, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    osc.start(now)
    osc.stop(now + 0.26)
  } else if (type === 'point') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(440, now)
    osc.frequency.setValueAtTime(554, now + 0.07)
    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
    osc.start(now)
    osc.stop(now + 0.22)
  } else if (type === 'win') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(523, now)
    osc.frequency.setValueAtTime(659, now + 0.09)
    osc.frequency.setValueAtTime(784, now + 0.18)
    gain.gain.setValueAtTime(0.13, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
    osc.start(now)
    osc.stop(now + 0.46)
  } else if (type === 'lose') {
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(300, now)
    osc.frequency.linearRampToValueAtTime(190, now + 0.28)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34)
    osc.start(now)
    osc.stop(now + 0.36)
  }
}

function drawPaddle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  isPlayer: boolean,
  swing: number,
  forehand: number,
  width: number,
  height: number,
): void {
  const center = projectPoint({ x, y, z }, width, height)
  const r = Math.max(10, 12.2 * center.scale)
  const tilt = forehand * (isPlayer ? -0.24 : 0.2) + swing * (isPlayer ? -0.35 : 0.35)

  ctx.save()
  ctx.translate(center.x, center.y)

  // Soft shadow cast onto table/floor
  const shadow = projectPoint({ x, y, z: 0 }, width, height)
  ctx.save()
  ctx.translate(shadow.x - center.x, shadow.y - center.y)
  ctx.fillStyle = 'rgba(2, 6, 23, 0.32)'
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.9, r * 0.34, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.rotate(tilt)

  // Wooden handle
  const handleDir = isPlayer ? 1 : -1
  ctx.fillStyle = isPlayer ? '#b47441' : '#855834'
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.roundRect(-r * 0.26, handleDir * r * 0.65, r * 0.52, handleDir * r * 1.05, r * 0.16)
  ctx.fill()
  ctx.stroke()

  // Handle stripe
  ctx.fillStyle = isPlayer ? '#facc15' : '#38bdf8'
  ctx.fillRect(-r * 0.2, handleDir * r * 0.92, r * 0.4, handleDir * r * 0.16)

  // Blade rim (plywood edge)
  ctx.fillStyle = '#d4a373'
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.96, r * 1.04, 0, 0, Math.PI * 2)
  ctx.fill()

  // Rubber face
  const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.05)
  if (isPlayer) {
    grad.addColorStop(0, '#fb7185')
    grad.addColorStop(0.55, '#dc2626')
    grad.addColorStop(1, '#991b1b')
  } else {
    grad.addColorStop(0, '#475569')
    grad.addColorStop(0.55, '#1e293b')
    grad.addColorStop(1, '#0f172a')
  }
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(0, -handleDir * r * 0.04, r * 0.87, r * 0.95, 0, 0, Math.PI * 2)
  ctx.fill()

  // Subtle rim highlight & swing glow
  if (swing > 0.12) {
    ctx.strokeStyle = isPlayer
      ? `rgba(254, 226, 226, ${swing * 0.85})`
      : `rgba(186, 230, 253, ${swing * 0.75})`
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.ellipse(0, -handleDir * r * 0.04, r * 0.98, r * 1.06, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.restore()
}

function renderScene(
  ctx: CanvasRenderingContext2D,
  state: TableTennisState,
  ripples: BounceRipple[],
  sparks: Spark[],
  banner: BannerEffect | null,
  netFlash: number,
): void {
  const w = LOGICAL_WIDTH
  const h = LOGICAL_HEIGHT

  // --- Arena backdrop ---
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.28, 30, w * 0.5, h * 0.45, w * 0.72)
  bg.addColorStop(0, '#1e3a5f')
  bg.addColorStop(0.5, '#0f172a')
  bg.addColorStop(1, '#020617')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle overhead stadium light halo
  const lightHalo = ctx.createRadialGradient(w * 0.5, h * 0.12, 10, w * 0.5, h * 0.12, 260)
  lightHalo.addColorStop(0, 'rgba(125, 211, 252, 0.16)')
  lightHalo.addColorStop(1, 'rgba(125, 211, 252, 0)')
  ctx.fillStyle = lightHalo
  ctx.fillRect(0, 0, w, h * 0.55)

  // Floor horizon & warm court mat under table
  const floorY = h * 0.48
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h)
  floorGrad.addColorStop(0, '#0f1f33')
  floorGrad.addColorStop(1, '#09111d')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, floorY, w, h - floorY)

  // Subtle court barrier strip
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, floorY)
  ctx.lineTo(w, floorY)
  ctx.stroke()

  // --- Table legs & shadow on floor ---
  const fl = projectPoint({ x: -TABLE_HALF_WIDTH, y: TABLE_LENGTH, z: 0 }, w, h)
  const fr = projectPoint({ x: TABLE_HALF_WIDTH, y: TABLE_LENGTH, z: 0 }, w, h)
  const nl = projectPoint({ x: -TABLE_HALF_WIDTH, y: 0, z: 0 }, w, h)
  const nr = projectPoint({ x: TABLE_HALF_WIDTH, y: 0, z: 0 }, w, h)

  // Floor shadow directly below table
  const shFl = projectPoint({ x: -TABLE_HALF_WIDTH - 4, y: TABLE_LENGTH, z: -76 }, w, h)
  const shFr = projectPoint({ x: TABLE_HALF_WIDTH + 4, y: TABLE_LENGTH, z: -76 }, w, h)
  const shNl = projectPoint({ x: -TABLE_HALF_WIDTH - 6, y: 0, z: -76 }, w, h)
  const shNr = projectPoint({ x: TABLE_HALF_WIDTH + 6, y: 0, z: -76 }, w, h)
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)'
  ctx.beginPath()
  ctx.moveTo(shFl.x, shFl.y)
  ctx.lineTo(shFr.x, shFr.y)
  ctx.lineTo(shNr.x, shNr.y)
  ctx.lineTo(shNl.x, shNl.y)
  ctx.closePath()
  ctx.fill()

  // Legs (projected down to floor)
  ctx.strokeStyle = '#334155'
  ctx.lineCap = 'round'
  for (const leg of [
    { x: -TABLE_HALF_WIDTH + 16, y: 20, width: 9 },
    { x: TABLE_HALF_WIDTH - 16, y: 20, width: 9 },
    { x: -TABLE_HALF_WIDTH + 16, y: TABLE_LENGTH - 20, width: 6 },
    { x: TABLE_HALF_WIDTH - 16, y: TABLE_LENGTH - 20, width: 6 },
  ]) {
    const top = projectPoint({ x: leg.x, y: leg.y, z: -8 }, w, h)
    const bot = projectPoint({ x: leg.x, y: leg.y, z: -76 }, w, h)
    ctx.lineWidth = leg.width
    ctx.beginPath()
    ctx.moveTo(top.x, top.y)
    ctx.lineTo(bot.x, bot.y)
    ctx.stroke()
  }

  // Table thickness front skirt
  const nlBot = projectPoint({ x: -TABLE_HALF_WIDTH, y: 0, z: -9 }, w, h)
  const nrBot = projectPoint({ x: TABLE_HALF_WIDTH, y: 0, z: -9 }, w, h)
  ctx.fillStyle = '#0f2744'
  ctx.beginPath()
  ctx.moveTo(nl.x, nl.y)
  ctx.lineTo(nr.x, nr.y)
  ctx.lineTo(nrBot.x, nrBot.y)
  ctx.lineTo(nlBot.x, nlBot.y)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // --- Tabletop surface (classic tournament blue) ---
  const tableGrad = ctx.createLinearGradient(0, fl.y, 0, nl.y)
  tableGrad.addColorStop(0, '#0c4a6e')
  tableGrad.addColorStop(0.5, '#0369a1')
  tableGrad.addColorStop(1, '#075985')
  ctx.fillStyle = tableGrad
  ctx.beginPath()
  ctx.moveTo(fl.x, fl.y)
  ctx.lineTo(fr.x, fr.y)
  ctx.lineTo(nr.x, nr.y)
  ctx.lineTo(nl.x, nl.y)
  ctx.closePath()
  ctx.fill()

  // Subtle glossy sheen across center
  const sheen = ctx.createRadialGradient(w * 0.5, (fl.y + nl.y) * 0.44, 15, w * 0.5, (fl.y + nl.y) * 0.5, 250)
  sheen.addColorStop(0, 'rgba(186, 230, 253, 0.16)')
  sheen.addColorStop(1, 'rgba(186, 230, 253, 0)')
  ctx.fillStyle = sheen
  ctx.fill()

  // Outer white boundary lines
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(fl.x, fl.y)
  ctx.lineTo(fr.x, fr.y)
  ctx.lineTo(nr.x, nr.y)
  ctx.lineTo(nl.x, nl.y)
  ctx.closePath()
  ctx.stroke()

  // Center line (doubles line)
  const midFar = projectPoint({ x: 0, y: TABLE_LENGTH, z: 0 }, w, h)
  const midNear = projectPoint({ x: 0, y: 0, z: 0 }, w, h)
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(midFar.x, midFar.y)
  ctx.lineTo(midNear.x, midNear.y)
  ctx.stroke()

  // Half-table line under net
  const netTableL = projectPoint({ x: -TABLE_HALF_WIDTH, y: NET_Y, z: 0 }, w, h)
  const netTableR = projectPoint({ x: TABLE_HALF_WIDTH, y: NET_Y, z: 0 }, w, h)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(netTableL.x, netTableL.y)
  ctx.lineTo(netTableR.x, netTableR.y)
  ctx.stroke()

  // --- Bounce ripples on tabletop ---
  for (const rp of ripples) {
    const t = 1 - rp.lifeMs / rp.maxLifeMs
    const proj = projectPoint({ x: rp.x, y: rp.y, z: 0.4 }, w, h)
    const rx = (6 + t * 24) * proj.scale * 0.42
    ctx.strokeStyle = rp.color.replace('ALPHA', String((1 - t) * 0.85))
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(proj.x, proj.y, rx, rx * 0.42, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // --- AI paddle (drawn behind net) ---
  drawPaddle(
    ctx,
    state.aiPaddle.x,
    state.aiPaddle.y,
    state.aiPaddle.z,
    false,
    state.aiPaddle.swing,
    state.aiPaddle.forehand,
    w,
    h,
  )

  // --- Ball if on AI side (behind net) ---
  const drawBallWithShadow = () => {
    const b = state.ball
    const ballPos = projectPoint({ x: b.x, y: b.y, z: Math.max(b.z, -16) }, w, h)

    // Motion trail colored lightly by spin mode
    if (b.trail.length > 1) {
      const trailRGB =
        b.spinTop > 4 ? '251, 191, 36' : b.spinTop < -2.5 ? '56, 189, 248' : '248, 250, 252'
      for (let i = 1; i < b.trail.length; i++) {
        const p0 = projectPoint(b.trail[i - 1], w, h)
        const p1 = projectPoint(b.trail[i], w, h)
        const alpha = (i / b.trail.length) * 0.48
        ctx.strokeStyle = `rgba(${trailRGB}, ${alpha})`
        ctx.lineWidth = Math.max(1.2, (i / b.trail.length) * BALL_RADIUS * p1.scale * 1.15)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.stroke()
      }
    }

    // Ground shadow directly beneath ball on tabletop plane (helps judge depth & bounce)
    if (Math.abs(b.x) <= TABLE_HALF_WIDTH + 6 && b.y >= -6 && b.y <= TABLE_LENGTH + 6) {
      const shadowPos = projectPoint({ x: b.x, y: b.y, z: 0.2 }, w, h)
      const heightFactor = Math.max(0.28, 1 - Math.max(0, b.z) / 110)
      const sr = Math.max(2.6, BALL_RADIUS * shadowPos.scale * 1.25 * (0.7 + heightFactor * 0.45))
      ctx.fillStyle = `rgba(2, 6, 23, ${0.42 * heightFactor})`
      ctx.beginPath()
      ctx.ellipse(shadowPos.x, shadowPos.y, sr, sr * 0.46, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    // Ball sphere
    const br = Math.max(3.6, BALL_RADIUS * ballPos.scale * 1.48)
    const ballGrad = ctx.createRadialGradient(
      ballPos.x - br * 0.34,
      ballPos.y - br * 0.34,
      br * 0.12,
      ballPos.x,
      ballPos.y,
      br,
    )
    ballGrad.addColorStop(0, '#ffffff')
    ballGrad.addColorStop(0.65, '#f8fafc')
    ballGrad.addColorStop(1, '#cbd5e1')
    ctx.fillStyle = ballGrad
    ctx.beginPath()
    ctx.arc(ballPos.x, ballPos.y, br, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)'
    ctx.lineWidth = 0.8
    ctx.stroke()
  }

  if (state.ball.y >= NET_Y) {
    drawBallWithShadow()
  }

  // --- Net & Posts ---
  const netBL = projectPoint({ x: -NET_HALF_WIDTH, y: NET_Y, z: 0 }, w, h)
  const netBR = projectPoint({ x: NET_HALF_WIDTH, y: NET_Y, z: 0 }, w, h)
  const netTL = projectPoint({ x: -NET_HALF_WIDTH, y: NET_Y, z: NET_HEIGHT }, w, h)
  const netTR = projectPoint({ x: NET_HALF_WIDTH, y: NET_Y, z: NET_HEIGHT }, w, h)

  // Translucent net body
  ctx.fillStyle = 'rgba(15, 23, 42, 0.46)'
  ctx.beginPath()
  ctx.moveTo(netTL.x, netTL.y)
  ctx.lineTo(netTR.x, netTR.y)
  ctx.lineTo(netBR.x, netBR.y)
  ctx.lineTo(netBL.x, netBL.y)
  ctx.closePath()
  ctx.fill()

  // Net mesh lines
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(netTL.x, netTL.y)
  ctx.lineTo(netTR.x, netTR.y)
  ctx.lineTo(netBR.x, netBR.y)
  ctx.lineTo(netBL.x, netBL.y)
  ctx.closePath()
  ctx.clip()

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)'
  ctx.lineWidth = 0.8
  const cols = 30
  for (let i = 1; i < cols; i++) {
    const t = i / cols
    const tx = netTL.x + (netTR.x - netTL.x) * t
    const bx = netBL.x + (netBR.x - netBL.x) * t
    ctx.beginPath()
    ctx.moveTo(tx, netTL.y)
    ctx.lineTo(bx, netBL.y)
    ctx.stroke()
  }
  const rows = 4
  for (let j = 1; j < rows; j++) {
    const t = j / rows
    const ry = netTL.y + (netBL.y - netTL.y) * t
    ctx.beginPath()
    ctx.moveTo(netTL.x, ry)
    ctx.lineTo(netTR.x, ry)
    ctx.stroke()
  }
  ctx.restore()

  // Net tape (flashes amber on net clip)
  ctx.strokeStyle = netFlash > 0 ? `rgba(251, 191, 36, ${0.7 + netFlash * 0.3})` : '#f8fafc'
  ctx.lineWidth = netFlash > 0 ? 4.4 : 3.2
  ctx.beginPath()
  ctx.moveTo(netTL.x, netTL.y)
  ctx.lineTo(netTR.x, netTR.y)
  ctx.stroke()

  // Side posts
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(netBL.x, netBL.y + 4)
  ctx.lineTo(netTL.x, netTL.y - 2)
  ctx.moveTo(netBR.x, netBR.y + 4)
  ctx.lineTo(netTR.x, netTR.y - 2)
  ctx.stroke()

  // --- Ball if on Player side (in front of net) ---
  if (state.ball.y < NET_Y) {
    drawBallWithShadow()
  }

  // --- Player paddle (foreground) ---
  drawPaddle(
    ctx,
    state.playerPaddle.x,
    state.playerPaddle.y,
    state.playerPaddle.z,
    true,
    state.playerPaddle.swing,
    state.playerPaddle.forehand,
    w,
    h,
  )

  // --- Hit sparks ---
  for (const sp of sparks) {
    const alpha = Math.max(0, sp.lifeMs / sp.maxLifeMs)
    ctx.fillStyle = sp.color.replace('ALPHA', String(alpha))
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.size * alpha, 0, Math.PI * 2)
    ctx.fill()
  }

  // --- Floating point / let / net banner ---
  if (banner) {
    const lifeRatio = banner.lifeMs / banner.maxLifeMs
    const alpha = Math.min(1, lifeRatio * 2.2)
    const rise = (1 - lifeRatio) * 18
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 32px Inter, system-ui, sans-serif'
    ctx.fillStyle = 'rgba(2, 6, 23, 0.6)'
    ctx.fillText(banner.text, w * 0.5, h * 0.34 - rise + 2)
    ctx.fillStyle = banner.color
    ctx.fillText(banner.text, w * 0.5, h * 0.34 - rise)
    if (banner.subText) {
      ctx.font = '600 15px Inter, system-ui, sans-serif'
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(banner.subText, w * 0.5, h * 0.34 - rise + 28)
    }
    ctx.restore()
  }
}

export default function TableTennis() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioRef = useRef<AudioContext | null>(null)
  const stateRef = useRef<TableTennisState>(createGame({ difficulty: 'normal', targetScore: 11 }))
  const ripplesRef = useRef<BounceRipple[]>([])
  const sparksRef = useRef<Spark[]>([])
  const bannerRef = useRef<BannerEffect | null>(null)
  const netFlashRef = useRef(0)
  const soundEnabledRef = useRef(true)
  const keysRef = useRef<Set<string>>(new Set())
  const countedMatchRef = useRef(false)
  const copyRef = useRef(copy)
  copyRef.current = copy

  const [uiState, setUiState] = useState(() => ({
    phase: stateRef.current.phase,
    paused: stateRef.current.paused,
    difficulty: stateRef.current.difficulty,
    targetScore: stateRef.current.targetScore,
    server: stateRef.current.server,
    playerScore: stateRef.current.playerScore,
    aiScore: stateRef.current.aiScore,
    winner: stateRef.current.winner,
    spinMode: stateRef.current.playerSpinMode,
    currentRally: stateRef.current.stats.currentRally,
    fastestShotKmh: stateRef.current.stats.fastestShotKmh,
    lastReason: stateRef.current.lastReason,
    isDeuce: false,
  }))
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    matches: 0,
    wins: 0,
    losses: 0,
    longestRally: 0,
    fastestShotKmh: 0,
    playerWinners: 0,
    lets: 0,
  })

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const syncUi = useCallback((s: TableTennisState) => {
    setUiState({
      phase: s.phase,
      paused: s.paused,
      difficulty: s.difficulty,
      targetScore: s.targetScore,
      server: s.server,
      playerScore: s.playerScore,
      aiScore: s.aiScore,
      winner: s.winner,
      spinMode: s.playerSpinMode,
      currentRally: s.stats.currentRally,
      fastestShotKmh: s.stats.fastestShotKmh,
      lastReason: s.lastReason,
      isDeuce: isInDeuce(s.playerScore, s.aiScore, s.targetScore),
    })
  }, [])

  const ensureAudio = useCallback((): AudioContext | null => {
    if (!soundEnabledRef.current) return null
    if (!audioRef.current && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtor) {
        audioRef.current = new AudioCtor()
      }
    }
    return audioRef.current
  }, [])

  const handleEvents = useCallback(
    (events: TableTennisEvent[], s: TableTennisState) => {
      const currentCopy = copyRef.current
      for (const ev of events) {
        if (ev.type === 'hit' || ev.type === 'serve') {
          if (soundEnabledRef.current) playTone(audioRef.current, 'hit', (ev.speed ?? 25) / 40)
          const proj = projectPoint({ x: ev.x, y: ev.y, z: ev.z }, LOGICAL_WIDTH, LOGICAL_HEIGHT)
          const color = ev.side === 'player' ? 'rgba(251, 146, 60, ALPHA)' : 'rgba(56, 189, 248, ALPHA)'
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.6
            const spd = 45 + Math.random() * 65
            sparksRef.current.push({
              x: proj.x,
              y: proj.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              lifeMs: 220,
              maxLifeMs: 220,
              size: 3.2,
              color,
            })
          }
        } else if (ev.type === 'bounce') {
          if (soundEnabledRef.current) playTone(audioRef.current, 'bounce')
          ripplesRef.current.push({
            x: ev.x,
            y: ev.y,
            lifeMs: 360,
            maxLifeMs: 360,
            color: 'rgba(248, 250, 252, ALPHA)',
          })
        } else if (ev.type === 'net_clip') {
          netFlashRef.current = 1
          if (soundEnabledRef.current) playTone(audioRef.current, 'net')
          bannerRef.current = {
            text: currentCopy.netClipText,
            color: '#fbbf24',
            lifeMs: 650,
            maxLifeMs: 650,
          }
        } else if (ev.type === 'net_block') {
          netFlashRef.current = 1
          if (soundEnabledRef.current) playTone(audioRef.current, 'net')
        } else if (ev.type === 'let_serve') {
          netFlashRef.current = 1
          if (soundEnabledRef.current) playTone(audioRef.current, 'let')
          bannerRef.current = {
            text: currentCopy.reasonLet,
            color: '#fbbf24',
            lifeMs: 1100,
            maxLifeMs: 1100,
          }
          setSessionStats((prev) => ({ ...prev, lets: prev.lets + 1 }))
        } else if (ev.type === 'point') {
          if (soundEnabledRef.current) playTone(audioRef.current, 'point')
          bannerRef.current = {
            text: ev.scorer === 'player' ? currentCopy.pointPlayer : currentCopy.pointAi,
            subText: reasonText(ev.reason ?? null, currentCopy),
            color: ev.scorer === 'player' ? '#4ade80' : '#f87171',
            lifeMs: 1350,
            maxLifeMs: 1350,
          }
          setSessionStats((prev) => ({
            ...prev,
            longestRally: Math.max(prev.longestRally, s.stats.longestRally),
            fastestShotKmh: Math.max(prev.fastestShotKmh, s.stats.fastestShotKmh),
            playerWinners: prev.playerWinners + (ev.scorer === 'player' && (ev.reason === 'winner' || ev.reason === 'double_bounce') ? 1 : 0),
          }))
        } else if (ev.type === 'match_over') {
          if (soundEnabledRef.current) {
            playTone(audioRef.current, ev.scorer === 'player' ? 'win' : 'lose')
          }
          if (!countedMatchRef.current) {
            countedMatchRef.current = true
            setSessionStats((prev) => ({
              matches: prev.matches + 1,
              wins: prev.wins + (ev.scorer === 'player' ? 1 : 0),
              losses: prev.losses + (ev.scorer === 'ai' ? 1 : 0),
              longestRally: Math.max(prev.longestRally, s.stats.longestRally),
              fastestShotKmh: Math.max(prev.fastestShotKmh, s.stats.fastestShotKmh),
              playerWinners: prev.playerWinners,
              lets: prev.lets,
            }))
          }
        }
      }
    },
    [],
  )

  const handleStart = useCallback(() => {
    ensureAudio()
    countedMatchRef.current = false
    const next = startGame(stateRef.current)
    stateRef.current = next
    syncUi(next)
  }, [ensureAudio, syncUi])

  const handleServe = useCallback(() => {
    ensureAudio()
    if (stateRef.current.phase === 'ready') {
      countedMatchRef.current = false
      stateRef.current = startGame(stateRef.current)
    }
    if (stateRef.current.phase === 'serving' && stateRef.current.server === 'player') {
      const next = serveBall(stateRef.current)
      stateRef.current = next
      handleEvents(next.lastEvents, next)
      syncUi(next)
    }
  }, [ensureAudio, handleEvents, syncUi])

  const handleRestart = useCallback(() => {
    ensureAudio()
    countedMatchRef.current = false
    ripplesRef.current = []
    sparksRef.current = []
    bannerRef.current = null
    netFlashRef.current = 0
    const next = restartGame(stateRef.current)
    stateRef.current = next
    syncUi(next)
  }, [ensureAudio, syncUi])

  const handleTogglePause = useCallback(() => {
    const next = togglePause(stateRef.current)
    stateRef.current = next
    syncUi(next)
  }, [syncUi])

  const handleDifficulty = useCallback(
    (diff: Difficulty) => {
      const next = setDifficulty(stateRef.current, diff)
      stateRef.current = next
      syncUi(next)
    },
    [syncUi],
  )

  const handleTargetScore = useCallback(
    (score: number) => {
      countedMatchRef.current = false
      bannerRef.current = null
      const next = setTargetScore(stateRef.current, score)
      stateRef.current = next
      syncUi(next)
    },
    [syncUi],
  )

  const handleSpinMode = useCallback(
    (mode: SpinType) => {
      const next = setSpinMode(stateRef.current, mode)
      stateRef.current = next
      syncUi(next)
    },
    [syncUi],
  )

  const mapPointerToCanvas = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT
    return unprojectToPlayerPlane(x, y, LOGICAL_WIDTH, LOGICAL_HEIGHT)
  }, [])

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const pt = mapPointerToCanvas(e)
      stateRef.current = setPlayerPaddleTarget(stateRef.current, pt.x, pt.y)
    },
    [mapPointerToCanvas],
  )

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      ensureAudio()
      const pt = mapPointerToCanvas(e)
      stateRef.current = setPlayerPaddleTarget(stateRef.current, pt.x, pt.y)
      if (stateRef.current.phase === 'serving' && stateRef.current.server === 'player' && !stateRef.current.paused) {
        const next = serveBall(stateRef.current, { aimX: pt.x * -0.55 })
        stateRef.current = next
        handleEvents(next.lastEvents, next)
        syncUi(next)
      }
    },
    [ensureAudio, handleEvents, mapPointerToCanvas, syncUi],
  )

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const key = e.key.toLowerCase()
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) {
        e.preventDefault()
      }
      keysRef.current.add(key)

      if (key === ' ') {
        if (stateRef.current.phase === 'ready') {
          handleStart()
        } else if (stateRef.current.phase === 'serving' && stateRef.current.server === 'player') {
          handleServe()
        } else if (stateRef.current.phase === 'match_over') {
          handleRestart()
        }
      } else if (key === 'p') {
        handleTogglePause()
      } else if (key === 'r') {
        handleRestart()
      } else if (key === '1') {
        handleSpinMode('flat')
      } else if (key === '2') {
        handleSpinMode('topspin')
      } else if (key === '3') {
        handleSpinMode('backspin')
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [handleRestart, handleServe, handleSpinMode, handleStart, handleTogglePause])

  // Main requestAnimationFrame loop with fixed-timestep accumulator
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = LOGICAL_WIDTH * dpr
    canvas.height = LOGICAL_HEIGHT * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    let lastUiSync = 0

    const loop = (now: number) => {
      const dtMs = Math.min(48, Math.max(0, now - lastTime))
      lastTime = now
      accumulator += dtMs

      // Keyboard paddle nudge
      const keys = keysRef.current
      let dx = 0
      let dy = 0
      if (keys.has('arrowleft') || keys.has('a')) dx -= 320 * (dtMs / 1000)
      if (keys.has('arrowright') || keys.has('d')) dx += 320 * (dtMs / 1000)
      if (keys.has('arrowup') || keys.has('w')) dy += 160 * (dtMs / 1000)
      if (keys.has('arrowdown') || keys.has('s')) dy -= 160 * (dtMs / 1000)
      if (dx !== 0 || dy !== 0) {
        stateRef.current = nudgePlayerPaddle(stateRef.current, dx, dy)
      }

      const steps = Math.floor(accumulator / FIXED_STEP_MS)
      if (steps > 0) {
        accumulator -= steps * FIXED_STEP_MS
        const next = stepGame(stateRef.current, steps)
        stateRef.current = next
        if (next.lastEvents.length > 0) {
          handleEvents(next.lastEvents, next)
          syncUi(next)
          lastUiSync = now
        } else if (now - lastUiSync > 120) {
          syncUi(next)
          lastUiSync = now
        }
      }

      // Advance visual effects
      ripplesRef.current = ripplesRef.current
        .map((r) => ({ ...r, lifeMs: r.lifeMs - dtMs }))
        .filter((r) => r.lifeMs > 0)
      sparksRef.current = sparksRef.current
        .map((sp) => ({
          ...sp,
          x: sp.x + sp.vx * (dtMs / 1000),
          y: sp.y + sp.vy * (dtMs / 1000),
          lifeMs: sp.lifeMs - dtMs,
        }))
        .filter((sp) => sp.lifeMs > 0)
      if (bannerRef.current) {
        bannerRef.current =
          bannerRef.current.lifeMs - dtMs > 0
            ? { ...bannerRef.current, lifeMs: bannerRef.current.lifeMs - dtMs }
            : null
      }
      if (netFlashRef.current > 0) {
        netFlashRef.current = Math.max(0, netFlashRef.current - dtMs / 450)
      }

      renderScene(
        ctx,
        stateRef.current,
        ripplesRef.current,
        sparksRef.current,
        bannerRef.current,
        netFlashRef.current,
      )

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [handleEvents, syncUi])

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="font-semibold">{copy.privacyBadge}</span>
          <span className="text-emerald-700/90 dark:text-emerald-300/80">{copy.privacyNote}</span>
        </div>

        {/* Scoreboard & quick controls */}
        <div className="grid gap-3 lg:grid-cols-[1fr_auto] items-center rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-start">
            {/* Player Score */}
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400">
                <User className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{copy.playerLabel}</span>
                  {uiState.server === 'player' && uiState.phase !== 'match_over' && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                      {copy.servingBadge}
                    </span>
                  )}
                </div>
                <div className="font-mono text-2xl font-bold leading-none text-gray-900 dark:text-gray-100">
                  {uiState.playerScore}
                </div>
              </div>
            </div>

            <div className="text-lg font-bold text-gray-300 dark:text-gray-700">:</div>

            {/* AI Score */}
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{copy.aiLabel}</span>
                  {uiState.server === 'ai' && uiState.phase !== 'match_over' && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                      {copy.servingBadge}
                    </span>
                  )}
                </div>
                <div className="font-mono text-2xl font-bold leading-none text-gray-900 dark:text-gray-100">
                  {uiState.aiScore}
                </div>
              </div>
            </div>

            {uiState.isDeuce && uiState.phase !== 'match_over' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {copy.deuceBadge}
              </span>
            )}

            <div className="hidden sm:flex items-center gap-4 border-l border-gray-200 pl-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <div className="flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-sky-500" />
                <span>{copy.rallyLabel}:</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {uiState.currentRally}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>{copy.speedLabel}:</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {uiState.fastestShotKmh.toFixed(0)} km/h
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {uiState.phase === 'serving' && uiState.server === 'player' && !uiState.paused && (
              <button
                type="button"
                onClick={handleServe}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                {copy.serveBtn}
              </button>
            )}
            <button
              type="button"
              onClick={handleTogglePause}
              disabled={uiState.phase === 'ready' || uiState.phase === 'match_over'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              {uiState.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {uiState.paused ? copy.resumeBtn : copy.pauseBtn}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restartBtn}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? copy.soundOn : copy.soundOff}</span>
            </button>
          </div>
        </div>

        {/* Option bar: Difficulty, Match Target, Spin Mode */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/80 px-3.5 py-2.5 text-xs dark:border-gray-800 dark:bg-gray-900/60">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-gray-500 dark:text-gray-400">{copy.difficultyLabel}:</span>
            {(
              [
                ['easy', copy.diffEasy],
                ['normal', copy.diffNormal],
                ['pro', copy.diffPro],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => handleDifficulty(val)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  uiState.difficulty === val
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-medium text-gray-500 dark:text-gray-400">{copy.targetLabel}:</span>
            {TARGET_SCORE_OPTIONS.map((pts) => (
              <button
                key={pts}
                type="button"
                onClick={() => handleTargetScore(pts)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  uiState.targetScore === pts
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                {pts} {copy.pointsUnit}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-medium text-gray-500 dark:text-gray-400">{copy.spinLabel}:</span>
            {(
              [
                ['flat', copy.spinFlat],
                ['topspin', copy.spinTop],
                ['backspin', copy.spinBack],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => handleSpinMode(val)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  uiState.spinMode === val
                    ? val === 'topspin'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : val === 'backspin'
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Canvas Arena */}
        <div className="relative overflow-hidden rounded-2xl border border-gray-800 bg-slate-950 shadow-xl">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            className="block w-full aspect-[16/10] touch-none select-none cursor-none"
          />

          {/* Subtle serve indicator during serve phase */}
          {uiState.phase === 'serving' && !uiState.paused && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
              <div className="rounded-full bg-slate-900/80 px-4 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur border border-amber-400/30 shadow-lg">
                {uiState.server === 'player' ? copy.servePrompt : copy.aiServePrompt}
              </div>
            </div>
          )}

          {/* Ready overlay */}
          {uiState.phase === 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 p-6 text-center backdrop-blur-[2px]">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40">
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">{copy.readyTitle}</h2>
              <p className="mt-2 max-w-md text-sm text-slate-300">{copy.readySubtitle}</p>
              <button
                type="button"
                onClick={handleStart}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-brand-500 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {copy.startBtn}
              </button>
            </div>
          )}

          {/* Paused overlay */}
          {uiState.paused && uiState.phase !== 'match_over' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 p-6 text-center backdrop-blur-[2px]">
              <h2 className="text-2xl font-bold text-white">{copy.pausedTitle}</h2>
              <p className="mt-1.5 text-sm text-slate-300">{copy.pausedSubtitle}</p>
              <button
                type="button"
                onClick={handleTogglePause}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-500 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {copy.resumeBtn}
              </button>
            </div>
          )}

          {/* Match over overlay */}
          {uiState.phase === 'match_over' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-6 text-center backdrop-blur-sm">
              <div
                className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${
                  uiState.winner === 'player'
                    ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/40'
                    : 'bg-rose-500/20 text-rose-300 ring-rose-400/40'
                }`}
              >
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {uiState.winner === 'player' ? copy.playerWonTitle : copy.aiWonTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                {copy.finalScoreLabel}:{' '}
                <span className="font-mono text-lg font-bold text-white">
                  {uiState.playerScore} : {uiState.aiScore}
                </span>
              </p>
              <button
                type="button"
                onClick={handleRestart}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-brand-500 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                {copy.playAgainBtn}
              </button>
            </div>
          )}
        </div>

        {/* Bottom Cards: Session Stats + Controls + Rules */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Trophy className="h-4 w-4 text-amber-500" />
              {copy.statsTitle}
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 text-xs">
              <dt className="text-gray-500 dark:text-gray-400">{copy.statMatches}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.matches}
              </dd>
              <dt className="text-gray-500 dark:text-gray-400">{copy.statRecord}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.wins} / {sessionStats.losses}
              </dd>
              <dt className="text-gray-500 dark:text-gray-400">{copy.statLongestRally}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.longestRally}
              </dd>
              <dt className="text-gray-500 dark:text-gray-400">{copy.statFastestShot}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.fastestShotKmh.toFixed(0)} km/h
              </dd>
              <dt className="text-gray-500 dark:text-gray-400">{copy.statWinners}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.playerWinners}
              </dd>
              <dt className="text-gray-500 dark:text-gray-400">{copy.statLets}</dt>
              <dd className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                {sessionStats.lets}
              </dd>
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-sky-500" />
              {copy.controlsTitle}
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              {copy.controlItems.map((line, idx) => (
                <li key={idx}>• {line}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              {copy.rulesTitle}
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              {copy.ruleItems.map((line, idx) => (
                <li key={idx}>• {line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
