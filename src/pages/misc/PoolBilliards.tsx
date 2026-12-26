import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Bot,
  Compass,
  Hand,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BALL_COLORS,
  BALL_RADIUS,
  FIXED_STEP_MS,
  FOOT_SPOT_X,
  FOOT_SPOT_Y,
  HEAD_SPOT_X,
  HEAD_SPOT_Y,
  MIN_SHOT_POWER,
  POCKETS,
  RAIL_THICKNESS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  computeAiShot,
  computeAimPreview,
  createGame,
  getCueBall,
  isSpotClear,
  placeCueBall,
  restartGame,
  setMode,
  shoot,
  stepGame,
  type BallState,
  type GameMode,
  type NoticeCode,
  type PlayerId,
  type PoolEvent,
  type PoolState,
  type TargetGroup,
} from '../../lib/poolBilliards'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  color: string
  radius: number
}

interface PocketRipple {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  modeVsAi: string
  modeTwoPlayer: string
  soundOn: string
  soundOff: string
  guideOn: string
  guideOff: string
  restart: string
  player1: string
  player2: string
  aiName: string
  openTable: string
  solids: string
  stripes: string
  shootEight: string
  turnTag: string
  fouls: string
  wins: string
  shots: string
  streak: string
  powerLabel: string
  shootBtn: string
  ballInHandHint: string
  aiThinking: string
  dragHint: string
  controlsTitle: string
  rulesTitle: string
  controlsList: string[]
  rulesList: string[]
  winnerBanner: (name: string) => string
  playAgain: string
  notices: Record<NoticeCode, string>
  winReasons: Record<'eight-ball' | 'early-eight' | 'scratch-eight' | 'foul-eight', string>
  placeModeBtn: string
  aimModeBtn: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端本地运行 · 零网络请求 · 零数据上传',
    privacyNote: '胜负战绩仅保存在当前页面内存中，不写入 localStorage，刷新即清空。',
    modeVsAi: '人机对战',
    modeTwoPlayer: '双人同屏',
    soundOn: '音效开',
    soundOff: '静音',
    guideOn: '辅助线开',
    guideOff: '辅助线关',
    restart: '重新开局',
    player1: '玩家 1',
    player2: '玩家 2',
    aiName: '电脑 AI',
    openTable: '未分色',
    solids: '全色 (1–7)',
    stripes: '花色 (9–15)',
    shootEight: '目标：黑 8',
    turnTag: '当前击球',
    fouls: '犯规',
    wins: '胜场',
    shots: '总杆数',
    streak: '连进',
    powerLabel: '击球力度',
    shootBtn: '击球',
    ballInHandHint: '自由球：可拖动白球放到空位，再拉杆瞄准击球',
    aiThinking: '电脑正在瞄准击球…',
    dragHint: '在桌面拖动或按住向后拉杆蓄力，松开击球',
    controlsTitle: '操作方式',
    rulesTitle: '8 球简化规则',
    controlsList: [
      '鼠标/触屏：点击球桌瞄准方向，沿反方向向后拖拽蓄力，松开即击球。',
      '精细控制：←/→ 或 A/D 微调角度，↑/↓ 或 W/S 调节力度，空格键直接击球。',
      '自由球状态：切换「摆球」或直接拖动白球，放置到任意无遮挡位置。',
    ],
    rulesList: [
      '开球后，首颗合法进袋的非黑 8 球决定花色（全色 1–7 / 花色 9–15）。',
      '未犯规且打进己方花色球可继续连杆击球；否则交换回合。',
      '白球落袋、未击中目标球或先击中对方球均判犯规，对手获得自由球。',
      '清空己方全部彩球后合法打进黑 8 获胜；提前打进黑 8 或伴随犯规直接判负。',
    ],
    winnerBanner: (name) => `${name} 获胜！`,
    playAgain: '再来一局',
    notices: {
      ready: '请瞄准并击球',
      break_shot: '开球回合：拉杆蓄力击碎球阵',
      shot_in_progress: '球体滚动中…',
      group_assigned_solid: '分色完成：全色 (1–7)，继续击球',
      group_assigned_stripe: '分色完成：花色 (9–15)，继续击球',
      pocketed_keep_turn: '进球漂亮！继续击球',
      turn_switch: '未进球，轮到对手击球',
      foul_scratch: '犯规：白球落袋！对手获得自由球',
      foul_no_hit: '犯规：未击中任何目标球！对手获得自由球',
      foul_wrong_ball: '犯规：首碰球不正确！对手获得自由球',
      foul_early_eight: '犯规：不能先碰黑 8！对手获得自由球',
      win_eight_ball: '合法打进黑 8，赢得本局胜利！',
      loss_early_eight: '黑 8 提前落袋，判负！',
      loss_scratch_eight: '打进黑 8 同时白球落袋，判负！',
      loss_foul_eight: '打进黑 8 时犯规，判负！',
    },
    winReasons: {
      'eight-ball': '清空己方花色并合法打进黑 8',
      'early-eight': '对手提前打进黑 8',
      'scratch-eight': '对手击入黑 8 时白球落袋',
      'foul-eight': '对手击入黑 8 时犯规',
    },
    placeModeBtn: '摆球',
    aimModeBtn: '瞄准',
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Network Requests · Zero Uploads',
    privacyNote: 'Match records stay in memory for this session only — no localStorage persistence.',
    modeVsAi: 'vs AI',
    modeTwoPlayer: '2 Players',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    guideOn: 'Guide On',
    guideOff: 'Guide Off',
    restart: 'New Game',
    player1: 'Player 1',
    player2: 'Player 2',
    aiName: 'Computer AI',
    openTable: 'Open Table',
    solids: 'Solids (1–7)',
    stripes: 'Stripes (9–15)',
    shootEight: 'Target: 8-Ball',
    turnTag: 'Shooting',
    fouls: 'Fouls',
    wins: 'Wins',
    shots: 'Shots',
    streak: 'Streak',
    powerLabel: 'Shot Power',
    shootBtn: 'Shoot',
    ballInHandHint: 'Ball in hand: drag the cue ball to an open spot before aiming',
    aiThinking: 'AI is lining up a shot…',
    dragHint: 'Click/touch to aim, pull back to charge power, release to shoot',
    controlsTitle: 'Controls',
    rulesTitle: 'Simplified 8-Ball Rules',
    controlsList: [
      'Mouse / Touch: Aim along the felt and drag backward to build cue power; release to strike.',
      'Keyboard: ←/→ or A/D to fine-tune angle, ↑/↓ or W/S to adjust power, Space to shoot.',
      'Ball in Hand: Switch to Place Cue or drag the white ball directly to any clear spot.',
    ],
    rulesList: [
      'The first legally pocketed object ball (excluding the 8-ball) assigns Solids (1–7) or Stripes (9–15).',
      'Pocket one of your own balls without fouling to keep shooting; otherwise turns switch.',
      'Scratches, failing to hit any ball, or hitting the wrong group first give your opponent ball in hand.',
      'Clear your group first, then legally pot the 8-ball to win. Potting the 8-ball early or on a foul loses.',
    ],
    winnerBanner: (name) => `${name} Wins!`,
    playAgain: 'Play Again',
    notices: {
      ready: 'Line up your shot',
      break_shot: 'Break shot: pull back for full power!',
      shot_in_progress: 'Balls in motion…',
      group_assigned_solid: 'Solids (1–7) assigned — shoot again!',
      group_assigned_stripe: 'Stripes (9–15) assigned — shoot again!',
      pocketed_keep_turn: 'Nice pot! Shoot again.',
      turn_switch: 'Turn switches to opponent.',
      foul_scratch: 'Foul: Cue ball scratched! Opponent gets ball in hand.',
      foul_no_hit: 'Foul: No object ball hit! Opponent gets ball in hand.',
      foul_wrong_ball: 'Foul: Wrong ball hit first! Opponent gets ball in hand.',
      foul_early_eight: 'Foul: Cannot strike the 8-ball first! Opponent gets ball in hand.',
      win_eight_ball: 'Clean 8-ball finish — victory!',
      loss_early_eight: '8-ball pocketed early — loss!',
      loss_scratch_eight: 'Scratched while potting the 8-ball — loss!',
      loss_foul_eight: 'Foul while potting the 8-ball — loss!',
    },
    winReasons: {
      'eight-ball': 'Cleared group and legally pocketed the 8-ball',
      'early-eight': 'Opponent pocketed the 8-ball early',
      'scratch-eight': 'Opponent scratched on the 8-ball',
      'foul-eight': 'Opponent fouled on the 8-ball',
    },
    placeModeBtn: 'Place Cue',
    aimModeBtn: 'Aim',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信なし · 送信なし',
    privacyNote: '対戦成績はこのページのメモリ内のみに保持され、localStorage には保存されません。',
    modeVsAi: 'AI 対戦',
    modeTwoPlayer: '2 人対戦',
    soundOn: '効果音 ON',
    soundOff: 'ミュート',
    guideOn: 'ガイド ON',
    guideOff: 'ガイド OFF',
    restart: '最初から',
    player1: 'プレイヤー 1',
    player2: 'プレイヤー 2',
    aiName: 'CPU AI',
    openTable: 'オープン',
    solids: 'ソリッド (1–7)',
    stripes: 'ストライプ (9–15)',
    shootEight: '狙い：8 番球',
    turnTag: '手番',
    fouls: 'ファウル',
    wins: '勝利',
    shots: 'ショット数',
    streak: '連続',
    powerLabel: 'パワー',
    shootBtn: 'ショット',
    ballInHandHint: 'フリーボール：白球を空いている位置にドラッグしてから狙えます',
    aiThinking: 'AI がショットを構えています…',
    dragHint: '盤面でドラッグして方向を決め、後ろへ引いて離すとショット',
    controlsTitle: '操作方法',
    rulesTitle: '8 ボール簡易ルール',
    controlsList: [
      'マウス / タッチ：狙いを定めて後ろに引くとパワーが溜まり、離すとショットします。',
      'キーボード：←/→ または A/D で角度調整、↑/↓ または W/S でパワー調整、Space でショット。',
      'フリーボール時：「配置」モードまたは白球を直接ドラッグして好きな位置へ移動できます。',
    ],
    rulesList: [
      'ブレイク後、最初に合法ポケットした 8 番以外の球でソリッド (1–7) / ストライプ (9–15) が決まります。',
      'ファウルなく自分の球を落とせば連続ショット、落とせなければ交代です。',
      'スクラッチ・空振り・相手球への先当てはファウルとなり、相手にフリーボールが与えられます。',
      '自分の球をすべて落としてから 8 番を合法に落とせば勝利。早落としやファウル時は敗北です。',
    ],
    winnerBanner: (name) => `${name} の勝利！`,
    playAgain: 'もう一度遊ぶ',
    notices: {
      ready: '狙いを定めてショットしてください',
      break_shot: 'ブレイクショット：思い切り引いて打ちましょう',
      shot_in_progress: 'ボールが転がっています…',
      group_assigned_solid: 'ソリッド (1–7) 確定！続けてショット',
      group_assigned_stripe: 'ストライプ (9–15) 確定！続けてショット',
      pocketed_keep_turn: 'ナイスイン！続けてショット',
      turn_switch: '相手の手番になります',
      foul_scratch: 'ファウル：スクラッチ！相手にフリーボール',
      foul_no_hit: 'ファウル：的球に当たらず！相手にフリーボール',
      foul_wrong_ball: 'ファウル：最初の接触球が不正！相手にフリーボール',
      foul_early_eight: 'ファウル：8 番への先当て禁止！相手にフリーボール',
      win_eight_ball: '8 番を合法にポケットして勝利！',
      loss_early_eight: '8 番の早落としで敗北！',
      loss_scratch_eight: '8 番ポケット時のスクラッチで敗北！',
      loss_foul_eight: '8 番ポケット時のファウルで敗北！',
    },
    winReasons: {
      'eight-ball': '持ち球をすべて落として 8 番を合法にポケット',
      'early-eight': '相手が 8 番を早く落とした',
      'scratch-eight': '相手が 8 番ショット時にスクラッチ',
      'foul-eight': '相手が 8 番ショット時にファウル',
    },
    placeModeBtn: '白球配置',
    aimModeBtn: '狙う',
  },
}

const LOGICAL_WIDTH = TABLE_WIDTH + RAIL_THICKNESS * 2
const LOGICAL_HEIGHT = TABLE_HEIGHT + RAIL_THICKNESS * 2

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Synthesized Web Audio sound effects (zero external assets, zero network requests). */
class PoolAudioEngine {
  private ctx: AudioContext | null = null
  private enabled = true

  setEnabled(next: boolean) {
    this.enabled = next
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  playCueStrike(power: number) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(190 + power * 180, now)
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.065)
    gain.gain.setValueAtTime(Math.min(0.28, 0.08 + power * 0.2), now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.075)
  }

  playBallHit(intensity: number) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const vol = Math.min(0.24, Math.max(0.02, intensity * 0.28))
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1400 + intensity * 600, now)
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.032)
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.04)
  }

  playRailHit(intensity: number) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(155, now)
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055)
    gain.gain.setValueAtTime(Math.min(0.18, 0.03 + intensity * 0.16), now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.065)
  }

  playPocket() {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16)
    gain.gain.setValueAtTime(0.24, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.19)
  }
}

function drawBall(ctx: CanvasRenderingContext2D, ball: BallState, highlight = false) {
  const { x, y, radius: r, number, group } = ball
  const color = BALL_COLORS[number] ?? '#e2e8f0'

  ctx.save()
  ctx.translate(x, y)

  // Drop shadow on felt
  ctx.beginPath()
  ctx.ellipse(2.4, 3.2, r * 0.96, r * 0.9, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)'
  ctx.fill()

  // Optional glowing ring (cue ball when ball-in-hand)
  if (highlight) {
    ctx.beginPath()
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 3])
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Base clipped circle
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.clip()

  if (group === 'stripe') {
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.fillStyle = color
    ctx.fillRect(-r, -r * 0.56, r * 2, r * 1.12)
  } else {
    ctx.fillStyle = color
    ctx.fillRect(-r, -r, r * 2, r * 2)
  }

  // Cue ball red training dot
  if (group === 'cue') {
    ctx.beginPath()
    ctx.arc(r * 0.28, -r * 0.2, r * 0.12, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(220, 38, 38, 0.72)'
    ctx.fill()
  } else {
    // Crisp number badge
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2)
    ctx.fillStyle = '#f8fafc'
    ctx.fill()

    ctx.fillStyle = '#0f172a'
    ctx.font = `700 ${Math.round(r * 0.78)}px Inter, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(number), 0, 0.6)
  }

  // Spherical shading overlay
  const shade = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r * 1.05)
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
  shade.addColorStop(0.32, 'rgba(255, 255, 255, 0.08)')
  shade.addColorStop(0.75, 'rgba(0, 0, 0, 0.08)')
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.42)')
  ctx.fillStyle = shade
  ctx.fillRect(-r, -r, r * 2, r * 2)

  // Specular glint
  ctx.beginPath()
  ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.26, r * 0.16, -Math.PI / 4, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'
  ctx.fill()

  ctx.restore()

  // Crisp subtle outer stroke
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'
  ctx.lineWidth = 0.7
  ctx.stroke()
}

function drawCueStick(
  ctx: CanvasRenderingContext2D,
  cueX: number,
  cueY: number,
  angleRad: number,
  power: number,
  isCharging: boolean,
) {
  const pullBack = 18 + (isCharging ? power : Math.min(power, 0.25)) * 88
  const stickLen = 250

  ctx.save()
  ctx.translate(cueX, cueY)
  ctx.rotate(angleRad + Math.PI)

  // Stick shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
  ctx.beginPath()
  ctx.moveTo(pullBack, -2 + 5)
  ctx.lineTo(pullBack + stickLen, -5 + 5)
  ctx.lineTo(pullBack + stickLen, 5 + 5)
  ctx.lineTo(pullBack, 2 + 5)
  ctx.closePath()
  ctx.fill()

  // Tip (blue chalk)
  ctx.fillStyle = '#0ea5e9'
  ctx.fillRect(pullBack, -2.6, 5, 5.2)

  // Brass ferrule
  ctx.fillStyle = '#e5e7eb'
  ctx.fillRect(pullBack + 5, -2.8, 7, 5.6)

  // Maple shaft
  const shaftGrad = ctx.createLinearGradient(0, -3.5, 0, 3.5)
  shaftGrad.addColorStop(0, '#fef3c7')
  shaftGrad.addColorStop(0.5, '#f5d08a')
  shaftGrad.addColorStop(1, '#b47a35')
  ctx.fillStyle = shaftGrad
  ctx.beginPath()
  ctx.moveTo(pullBack + 12, -2.9)
  ctx.lineTo(pullBack + 125, -4.4)
  ctx.lineTo(pullBack + 125, 4.4)
  ctx.lineTo(pullBack + 12, 2.9)
  ctx.closePath()
  ctx.fill()

  // Brass joint collar
  ctx.fillStyle = '#d97706'
  ctx.fillRect(pullBack + 125, -4.5, 5, 9)

  // Butt wrap
  const buttGrad = ctx.createLinearGradient(0, -5, 0, 5)
  buttGrad.addColorStop(0, '#334155')
  buttGrad.addColorStop(0.45, '#0f172a')
  buttGrad.addColorStop(1, '#020617')
  ctx.fillStyle = buttGrad
  ctx.beginPath()
  ctx.moveTo(pullBack + 130, -4.5)
  ctx.lineTo(pullBack + stickLen, -5.8)
  ctx.lineTo(pullBack + stickLen, 5.8)
  ctx.lineTo(pullBack + 130, 4.5)
  ctx.closePath()
  ctx.fill()

  // Rosewood butt cap stripe
  ctx.fillStyle = '#991b1b'
  ctx.fillRect(pullBack + stickLen - 28, -5.5, 16, 11)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(pullBack + stickLen - 5, -5.8, 5, 11.6)

  ctx.restore()
}

function drawTable(ctx: CanvasRenderingContext2D) {
  ctx.save()

  // Outer mahogany cabinet frame
  const outerGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT)
  outerGrad.addColorStop(0, '#5c3118')
  outerGrad.addColorStop(0.5, '#472310')
  outerGrad.addColorStop(1, '#2f1609')
  ctx.fillStyle = outerGrad
  ctx.beginPath()
  ctx.roundRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, 24)
  ctx.fill()

  // Subtle top bevel sheen
  ctx.strokeStyle = 'rgba(253, 224, 171, 0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(1.5, 1.5, LOGICAL_WIDTH - 3, LOGICAL_HEIGHT - 3, 23)
  ctx.stroke()

  // Brass corner brackets
  const cornerSize = 36
  ctx.fillStyle = '#d4a64a'
  const corners = [
    [0, 0],
    [LOGICAL_WIDTH - cornerSize, 0],
    [0, LOGICAL_HEIGHT - cornerSize],
    [LOGICAL_WIDTH - cornerSize, LOGICAL_HEIGHT - cornerSize],
  ]
  for (const [cx, cy] of corners) {
    ctx.beginPath()
    ctx.roundRect(cx, cy, cornerSize, cornerSize, 12)
    ctx.fill()
  }

  // Re-inset inner wood rail trim so brass only peeks nicely on corners
  ctx.fillStyle = '#4a2511'
  ctx.fillRect(RAIL_THICKNESS - 12, 10, TABLE_WIDTH + 24, LOGICAL_HEIGHT - 20)
  ctx.fillRect(10, RAIL_THICKNESS - 12, LOGICAL_WIDTH - 20, TABLE_HEIGHT + 24)

  // Diamond aiming sights along top/bottom and side rails
  ctx.fillStyle = '#f8e6bd'
  const hCount = 8
  for (let i = 1; i < hCount; i += 1) {
    if (i === 4) continue // skip side pockets
    const dx = RAIL_THICKNESS + (TABLE_WIDTH * i) / hCount
    drawDiamond(ctx, dx, RAIL_THICKNESS * 0.48, 3.6)
    drawDiamond(ctx, dx, LOGICAL_HEIGHT - RAIL_THICKNESS * 0.48, 3.6)
  }
  const vCount = 4
  for (let i = 1; i < vCount; i += 1) {
    const dy = RAIL_THICKNESS + (TABLE_HEIGHT * i) / vCount
    drawDiamond(ctx, RAIL_THICKNESS * 0.48, dy, 3.6)
    drawDiamond(ctx, LOGICAL_WIDTH - RAIL_THICKNESS * 0.48, dy, 3.6)
  }

  // Inner playfield emerald felt with overhead lighting falloff
  ctx.save()
  ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS)

  // Cushion inner lip shadow
  ctx.fillStyle = '#064e3b'
  ctx.fillRect(-10, -10, TABLE_WIDTH + 20, TABLE_HEIGHT + 20)

  const feltGrad = ctx.createRadialGradient(
    TABLE_WIDTH * 0.5,
    TABLE_HEIGHT * 0.48,
    40,
    TABLE_WIDTH * 0.5,
    TABLE_HEIGHT * 0.5,
    TABLE_WIDTH * 0.62,
  )
  feltGrad.addColorStop(0, '#169a67')
  feltGrad.addColorStop(0.55, '#0f7a50')
  feltGrad.addColorStop(1, '#095638')
  ctx.fillStyle = feltGrad
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT)

  // Cushion bevel inner border
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.lineWidth = 6
  ctx.strokeRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT)

  // Head string (baulk line)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(HEAD_SPOT_X, 0)
  ctx.lineTo(HEAD_SPOT_X, TABLE_HEIGHT)
  ctx.stroke()

  // Head spot & Foot spot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.beginPath()
  ctx.arc(HEAD_SPOT_X, HEAD_SPOT_Y, 3.2, 0, Math.PI * 2)
  ctx.arc(FOOT_SPOT_X, FOOT_SPOT_Y, 3.2, 0, Math.PI * 2)
  ctx.fill()

  // Pockets with dark radial depth & brass collar
  for (const p of POCKETS) {
    // Pocket rim
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius + 4.5, 0, Math.PI * 2)
    ctx.fillStyle = '#291a0d'
    ctx.fill()

    const pocketGrad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.radius + 1)
    pocketGrad.addColorStop(0, '#020617')
    pocketGrad.addColorStop(0.75, '#090d16')
    pocketGrad.addColorStop(1, '#1e293b')
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
    ctx.fillStyle = pocketGrad
    ctx.fill()
  }

  ctx.restore()
  ctx.restore()
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r * 0.72, y)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r * 0.72, y)
  ctx.closePath()
  ctx.fill()
}

function renderGroupBallsRow(balls: readonly BallState[], group: TargetGroup | null) {
  const nums = group === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : group === 'stripe' ? [9, 10, 11, 12, 13, 14, 15] : []
  if (nums.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1">
      {nums.map((num) => {
        const b = balls.find((item) => item.number === num)
        const pocketed = b?.pocketed ?? false
        const color = BALL_COLORS[num]
        return (
          <span
            key={num}
            className={`relative inline-flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold transition-opacity ${
              pocketed ? 'opacity-25 grayscale' : 'opacity-100 shadow-sm'
            }`}
            style={{
              background:
                group === 'stripe'
                  ? `linear-gradient(180deg, #f8fafc 22%, ${color} 22%, ${color} 78%, #f8fafc 78%)`
                  : color,
              borderColor: 'rgba(15,23,42,0.3)',
            }}
            title={String(num)}
          >
            <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-white/95 text-[8px] leading-none text-slate-900">
              {num}
            </span>
          </span>
        )
      })}
    </div>
  )
}

export default function PoolBilliards() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioRef = useRef<PoolAudioEngine | null>(null)
  if (!audioRef.current) audioRef.current = new PoolAudioEngine()

  const [gameState, setGameState] = useState<PoolState>(() => createGame({ mode: 'vs-ai' }))
  const [wins, setWins] = useState<{ 1: number; 2: number }>({ 1: 0, 2: 0 })
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [guideEnabled, setGuideEnabled] = useState(true)
  const [aimAngle, setAimAngle] = useState(0)
  const [power, setPower] = useState(0.55)
  const [isCharging, setIsCharging] = useState(false)
  const [placeMode, setPlaceMode] = useState(false)
  const [aiThinking, setAiThinking] = useState(false)

  const stateRef = useRef<PoolState>(gameState)
  const aimAngleRef = useRef(aimAngle)
  const powerRef = useRef(power)
  const isChargingRef = useRef(isCharging)
  const guideRef = useRef(guideEnabled)
  const placeModeRef = useRef(placeMode)
  const particlesRef = useRef<SparkParticle[]>([])
  const ripplesRef = useRef<PocketRipple[]>([])
  const lastWinnerRef = useRef<PlayerId | null>(null)
  const dragRef = useRef<{
    active: boolean
    mode: 'aim' | 'place'
    pointerId: number
    anchorX: number
    anchorY: number
    startAngle: number
    movedPull: boolean
  }>({
    active: false,
    mode: 'aim',
    pointerId: -1,
    anchorX: 0,
    anchorY: 0,
    startAngle: 0,
    movedPull: false,
  })
  const aiTimerRef = useRef<number | null>(null)

  useEffect(() => {
    stateRef.current = gameState
  }, [gameState])
  useEffect(() => {
    aimAngleRef.current = aimAngle
  }, [aimAngle])
  useEffect(() => {
    powerRef.current = power
  }, [power])
  useEffect(() => {
    isChargingRef.current = isCharging
  }, [isCharging])
  useEffect(() => {
    guideRef.current = guideEnabled
  }, [guideEnabled])
  useEffect(() => {
    placeModeRef.current = placeMode
  }, [placeMode])
  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled)
  }, [soundEnabled])

  // Record in-memory wins when a match finishes
  useEffect(() => {
    if (gameState.phase === 'finished' && gameState.winner !== null) {
      if (lastWinnerRef.current !== gameState.winner) {
        lastWinnerRef.current = gameState.winner
        setWins((prev) => ({
          ...prev,
          [gameState.winner!]: prev[gameState.winner!] + 1,
        }))
      }
    } else if (gameState.phase !== 'finished') {
      lastWinnerRef.current = null
    }
  }, [gameState.phase, gameState.winner])

  // Reset placeMode automatically when ballInHand turns off
  useEffect(() => {
    if (!gameState.ballInHand) setPlaceMode(false)
  }, [gameState.ballInHand])

  const emitParticles = useCallback((events: PoolEvent[], balls: readonly BallState[]) => {
    const audio = audioRef.current
    for (const ev of events) {
      if (ev.kind === 'ball-hit') {
        audio?.playBallHit(ev.intensity)
        const a = balls.find((b) => b.number === ev.ballNumber)
        if (a && !a.pocketed && ev.intensity > 0.14) {
          const count = Math.min(5, Math.ceil(ev.intensity * 6))
          for (let i = 0; i < count; i += 1) {
            const ang = Math.random() * Math.PI * 2
            const spd = 25 + Math.random() * 80
            particlesRef.current.push({
              x: a.x,
              y: a.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              lifeMs: 240,
              maxLifeMs: 240,
              color: 'rgba(255,255,255,0.85)',
              radius: 1.8 + Math.random() * 1.4,
            })
          }
        }
      } else if (ev.kind === 'rail-hit') {
        audio?.playRailHit(ev.intensity)
      } else if (ev.kind === 'pocket' || ev.kind === 'scratch') {
        audio?.playPocket()
        const b = balls.find((item) => item.number === ev.ballNumber)
        if (b) {
          ripplesRef.current.push({
            x: b.x,
            y: b.y,
            lifeMs: 420,
            maxLifeMs: 420,
            color: ev.kind === 'scratch' ? '#f87171' : '#fde047',
          })
        }
      }
    }
  }, [])

  const isAiTurn = gameState.mode === 'vs-ai' && gameState.currentPlayer === 2 && gameState.phase === 'aiming'

  const fireShot = useCallback(
    (angleRad: number, shotPower: number) => {
      const cur = stateRef.current
      if (cur.phase !== 'aiming') return
      const next = shoot(cur, angleRad, shotPower)
      if (next === cur) return
      audioRef.current?.playCueStrike(shotPower)
      setPlaceMode(false)
      setIsCharging(false)
      stateRef.current = next
      setGameState(next)
    },
    [],
  )

  // AI auto-shot scheduling
  useEffect(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current)
      aiTimerRef.current = null
    }
    if (!isAiTurn) {
      setAiThinking(false)
      return
    }
    setAiThinking(true)
    const decision = computeAiShot(stateRef.current)
    if (!decision) {
      setAiThinking(false)
      return
    }
    setAimAngle(decision.angle)
    setPower(decision.power)
    aiTimerRef.current = window.setTimeout(() => {
      setAiThinking(false)
      fireShot(decision.angle, decision.power)
    }, 680)

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current)
        aiTimerRef.current = null
      }
    }
  }, [isAiTurn, gameState.shotCount, gameState.currentPlayer, fireShot])

  // Keyboard aiming & shot control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const cur = stateRef.current
      if (cur.phase !== 'aiming') return
      if (cur.mode === 'vs-ai' && cur.currentPlayer === 2) return

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setAimAngle((ang) => ang - (e.shiftKey ? 0.008 : 0.03))
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        setAimAngle((ang) => ang + (e.shiftKey ? 0.008 : 0.03))
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        setPower((p) => clamp(p + 0.05, MIN_SHOT_POWER, 1))
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault()
        setPower((p) => clamp(p - 0.05, MIN_SHOT_POWER, 1))
      } else if (e.key === ' ') {
        e.preventDefault()
        fireShot(aimAngleRef.current, powerRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fireShot])

  // Fixed-step simulation + high-DPI Canvas render loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const frameDt = Math.min(50, Math.max(0, now - lastTime))
      lastTime = now

      // Advance physics using fixed timestep ticks
      if (stateRef.current.phase === 'rolling') {
        accumulator += frameDt
        let steps = 0
        while (accumulator >= FIXED_STEP_MS && steps < 4) {
          accumulator -= FIXED_STEP_MS
          steps += 1
        }
        if (steps > 0) {
          const prev = stateRef.current
          const next = stepGame(prev, steps)
          if (next !== prev) {
            stateRef.current = next
            if (next.events.length > 0) emitParticles(next.events, next.balls)
            setGameState(next)
          }
        }
      } else {
        accumulator = 0
      }

      // Advance visual-only FX particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.lifeMs -= frameDt
        p.x += (p.vx * frameDt) / 1000
        p.y += (p.vy * frameDt) / 1000
        p.vx *= 0.92
        p.vy *= 0.92
        return p.lifeMs > 0
      })
      ripplesRef.current = ripplesRef.current.filter((r) => {
        r.lifeMs -= frameDt
        return r.lifeMs > 0
      })

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = window.devicePixelRatio || 1
        const targetW = Math.round(LOGICAL_WIDTH * dpr)
        const targetH = Math.round(LOGICAL_HEIGHT * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT)

          drawTable(ctx)

          ctx.save()
          ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS)

          const cur = stateRef.current
          const cue = getCueBall(cur.balls)

          // Pocket ripples
          for (const rip of ripplesRef.current) {
            const t = 1 - rip.lifeMs / rip.maxLifeMs
            ctx.beginPath()
            ctx.arc(rip.x, rip.y, BALL_RADIUS + t * 22, 0, Math.PI * 2)
            ctx.strokeStyle = rip.color
            ctx.globalAlpha = 1 - t
            ctx.lineWidth = 2.5
            ctx.stroke()
            ctx.globalAlpha = 1
          }

          // Aiming preview line
          if (cur.phase === 'aiming' && cue && !cue.pocketed && guideRef.current) {
            const preview = computeAimPreview(cur, aimAngleRef.current, 1100)
            if (preview) {
              ctx.save()
              ctx.beginPath()
              ctx.moveTo(preview.originX, preview.originY)
              ctx.lineTo(preview.hitX, preview.hitY)
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
              ctx.lineWidth = 1.8
              ctx.setLineDash([6, 6])
              ctx.stroke()
              ctx.setLineDash([])

              // Ghost ball circle at impact point
              ctx.beginPath()
              ctx.arc(preview.hitX, preview.hitY, BALL_RADIUS, 0, Math.PI * 2)
              ctx.strokeStyle =
                preview.hitType === 'ball'
                  ? 'rgba(250, 204, 21, 0.85)'
                  : 'rgba(255, 255, 255, 0.55)'
              ctx.lineWidth = 1.6
              ctx.stroke()

              // Predicted object ball path & cue deflection
              if (
                preview.hitType === 'ball' &&
                preview.objectDirX !== null &&
                preview.objectDirY !== null
              ) {
                const targetBall = cur.balls.find((b) => b.number === preview.hitBallNumber)
                if (targetBall) {
                  ctx.beginPath()
                  ctx.moveTo(targetBall.x, targetBall.y)
                  ctx.lineTo(
                    targetBall.x + preview.objectDirX * 82,
                    targetBall.y + preview.objectDirY * 82,
                  )
                  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)'
                  ctx.lineWidth = 2
                  ctx.stroke()
                }
                if (preview.cueDeflectX !== null && preview.cueDeflectY !== null) {
                  ctx.beginPath()
                  ctx.moveTo(preview.hitX, preview.hitY)
                  ctx.lineTo(
                    preview.hitX + preview.cueDeflectX * 42,
                    preview.hitY + preview.cueDeflectY * 42,
                  )
                  ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)'
                  ctx.lineWidth = 1.4
                  ctx.stroke()
                }
              }
              ctx.restore()
            }
          }

          // Active balls (draw cue ball last so highlight ring stays crisp)
          for (const ball of cur.balls) {
            if (ball.pocketed || ball.number === 0) continue
            drawBall(ctx, ball, false)
          }
          if (cue && !cue.pocketed) {
            drawBall(ctx, cue, cur.phase === 'aiming' && cur.ballInHand)
          }

          // Impact chalk sparks
          for (const p of particlesRef.current) {
            ctx.globalAlpha = p.lifeMs / p.maxLifeMs
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // Visual cue stick while aiming
          if (cur.phase === 'aiming' && cue && !cue.pocketed) {
            drawCueStick(ctx, cue.x, cue.y, aimAngleRef.current, powerRef.current, isChargingRef.current)
          }

          ctx.restore()
        }
      }

      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [emitParticles])

  const toTableCoords = (e: ReactPointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const scaleX = LOGICAL_WIDTH / rect.width
    const scaleY = LOGICAL_HEIGHT / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX - RAIL_THICKNESS,
      y: (e.clientY - rect.top) * scaleY - RAIL_THICKNESS,
    }
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming') return
    if (cur.mode === 'vs-ai' && cur.currentPlayer === 2) return
    const pt = toTableCoords(e)
    const cue = getCueBall(cur.balls)
    if (!pt || !cue || cue.pocketed) return

    e.currentTarget.setPointerCapture(e.pointerId)

    const distToCue = Math.hypot(pt.x - cue.x, pt.y - cue.y)
    if (cur.ballInHand && (placeModeRef.current || distToCue <= BALL_RADIUS * 1.9)) {
      dragRef.current = {
        active: true,
        mode: 'place',
        pointerId: e.pointerId,
        anchorX: pt.x,
        anchorY: pt.y,
        startAngle: aimAngleRef.current,
        movedPull: false,
      }
      if (isSpotClear(cur.balls, pt.x, pt.y, BALL_RADIUS, 0)) {
        const next = placeCueBall(cur, pt.x, pt.y)
        stateRef.current = next
        setGameState(next)
      }
      return
    }

    const angle = Math.atan2(pt.y - cue.y, pt.x - cue.x)
    setAimAngle(angle)
    aimAngleRef.current = angle
    setIsCharging(true)
    isChargingRef.current = true
    setPower(MIN_SHOT_POWER)
    powerRef.current = MIN_SHOT_POWER

    dragRef.current = {
      active: true,
      mode: 'aim',
      pointerId: e.pointerId,
      anchorX: pt.x,
      anchorY: pt.y,
      startAngle: angle,
      movedPull: false,
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming') return
    if (cur.mode === 'vs-ai' && cur.currentPlayer === 2) return
    const pt = toTableCoords(e)
    const cue = getCueBall(cur.balls)
    if (!pt || !cue || cue.pocketed) return

    if (!dragRef.current.active) {
      if (!placeModeRef.current) {
        const hoverAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x)
        setAimAngle(hoverAngle)
      }
      return
    }

    if (dragRef.current.mode === 'place') {
      const next = placeCueBall(cur, pt.x, pt.y)
      if (next !== cur) {
        stateRef.current = next
        setGameState(next)
      }
      return
    }

    // Slingshot pull-back distance projected opposite to shot direction
    const dx = dragRef.current.anchorX - pt.x
    const dy = dragRef.current.anchorY - pt.y
    const dirX = Math.cos(dragRef.current.startAngle)
    const dirY = Math.sin(dragRef.current.startAngle)
    const pullProjection = dx * dirX + dy * dirY

    if (pullProjection > 6) {
      dragRef.current.movedPull = true
      const nextPower = clamp(pullProjection / 160, MIN_SHOT_POWER, 1)
      setPower(nextPower)
      powerRef.current = nextPower
    } else {
      // Allow re-aiming smoothly if user hasn't started pulling back yet
      const newAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x)
      setAimAngle(newAngle)
      aimAngleRef.current = newAngle
      dragRef.current.startAngle = newAngle
      dragRef.current.anchorX = pt.x
      dragRef.current.anchorY = pt.y
      setPower(MIN_SHOT_POWER)
      powerRef.current = MIN_SHOT_POWER
    }
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return
    const wasMode = dragRef.current.mode
    const movedPull = dragRef.current.movedPull
    dragRef.current.active = false
    setIsCharging(false)
    isChargingRef.current = false

    if (wasMode === 'aim' && movedPull && powerRef.current >= MIN_SHOT_POWER + 0.01) {
      fireShot(aimAngleRef.current, powerRef.current)
    }
  }

  const handleRestart = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current)
      aiTimerRef.current = null
    }
    particlesRef.current = []
    ripplesRef.current = []
    lastWinnerRef.current = null
    setAiThinking(false)
    setPlaceMode(false)
    setIsCharging(false)
    setAimAngle(0)
    setPower(0.55)
    const next = restartGame(stateRef.current)
    stateRef.current = next
    setGameState(next)
  }

  const handleSwitchMode = (mode: GameMode) => {
    if (mode === gameState.mode) return
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current)
      aiTimerRef.current = null
    }
    particlesRef.current = []
    ripplesRef.current = []
    lastWinnerRef.current = null
    setAiThinking(false)
    setPlaceMode(false)
    setIsCharging(false)
    setAimAngle(0)
    setPower(0.55)
    const next = setMode(stateRef.current, mode)
    stateRef.current = next
    setGameState(next)
  }

  const playerLabel = (p: PlayerId) => {
    if (p === 1) return copy.player1
    return gameState.mode === 'vs-ai' ? copy.aiName : copy.player2
  }

  const groupBadgeText = (p: PlayerId) => {
    const g = gameState.playerGroups[p]
    if (!g) return copy.openTable
    const rem = gameState.balls.filter((b) => !b.pocketed && b.group === g).length
    if (rem === 0) return copy.shootEight
    return g === 'solid' ? copy.solids : copy.stripes
  }

  const powerPct = Math.round(power * 100)
  const powerColorClass = useMemo(() => {
    if (power < 0.4) return 'from-emerald-500 to-teal-400'
    if (power < 0.78) return 'from-amber-400 to-orange-500'
    return 'from-orange-500 to-rose-500'
  }, [power])

  const noticeIsFoul = gameState.notice.startsWith('foul_') || gameState.notice.startsWith('loss_')
  const noticeIsWin = gameState.notice === 'win_eight_ball' || gameState.notice === 'pocketed_keep_turn' || gameState.notice.startsWith('group_assigned_')

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{copy.privacyBadge}</span>
          </div>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Control bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-gray-800">
              <button
                type="button"
                onClick={() => handleSwitchMode('vs-ai')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  gameState.mode === 'vs-ai'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
                }`}
              >
                <Bot className="h-3.5 w-3.5" />
                {copy.modeVsAi}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('two-player')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  gameState.mode === 'two-player'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {copy.modeTwoPlayer}
              </button>
            </div>

            {gameState.ballInHand && gameState.phase === 'aiming' && !isAiTurn && (
              <button
                type="button"
                onClick={() => setPlaceMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  placeMode
                    ? 'border-amber-500 bg-amber-500 text-white'
                    : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                {placeMode ? copy.aimModeBtn : copy.placeModeBtn}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGuideEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <Compass className="h-3.5 w-3.5" />
              {guideEnabled ? copy.guideOn : copy.guideOff}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-gray-700 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restart}
            </button>
          </div>
        </div>

        {/* Scoreboard */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {([1, 2] as PlayerId[]).map((pid) => {
            const active = gameState.phase !== 'finished' && gameState.currentPlayer === pid
            const winner = gameState.phase === 'finished' && gameState.winner === pid
            const group = gameState.playerGroups[pid]
            return (
              <div
                key={pid}
                className={`rounded-2xl border p-3.5 transition ${
                  winner
                    ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-300/60 dark:border-amber-500 dark:bg-amber-950/30'
                    : active
                      ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-400/35 dark:border-emerald-500 dark:bg-emerald-950/25'
                      : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white dark:bg-gray-100 dark:text-gray-900">
                      P{pid}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                        <span>{playerLabel(pid)}</span>
                        {active && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            {copy.turnTag}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{groupBadgeText(pid)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-right text-xs">
                    <div>
                      <div className="text-gray-400">{copy.wins}</div>
                      <div className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">{wins[pid]}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">{copy.fouls}</div>
                      <div className="font-mono text-sm font-bold text-rose-600 dark:text-rose-400">
                        {gameState.fouls[pid]}
                      </div>
                    </div>
                  </div>
                </div>
                {group && (
                  <div className="mt-2.5 border-t border-gray-200/70 pt-2 dark:border-gray-800">
                    {renderGroupBallsRow(gameState.balls, group)}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Status banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium ${
            noticeIsFoul
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
              : noticeIsWin
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-800 dark:bg-gray-900/70 dark:text-gray-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>
              {aiThinking
                ? copy.aiThinking
                : gameState.ballInHand && gameState.phase === 'aiming'
                  ? `${copy.notices[gameState.notice]} — ${copy.ballInHandHint}`
                  : copy.notices[gameState.notice]}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] opacity-80">
            <span>
              {copy.shots}: {gameState.shotCount}
            </span>
            <span>
              {copy.streak}: {gameState.turnStreak}
            </span>
          </div>
        </div>

        {/* Table Canvas */}
        <div className="relative mx-auto w-full max-w-4xl select-none overflow-hidden rounded-2xl border border-amber-900/30 bg-stone-900 p-2 shadow-xl sm:p-3">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className={`block aspect-[2/1] w-full rounded-xl ${
              gameState.phase === 'aiming' && !isAiTurn
                ? placeMode
                  ? 'cursor-grab'
                  : 'cursor-crosshair'
                : 'cursor-default'
            }`}
          />

          {/* Game Over Overlay */}
          {gameState.phase === 'finished' && gameState.winner && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-sm rounded-2xl border border-amber-400/50 bg-white/95 p-6 text-center shadow-2xl dark:bg-gray-900/95">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
                  <Trophy className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {copy.winnerBanner(playerLabel(gameState.winner))}
                </h3>
                {gameState.winReason && (
                  <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">
                    {copy.winReasons[gameState.winReason]}
                  </p>
                )}
                <div className="mt-4 flex justify-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span>
                    {copy.shots}: <strong className="font-mono text-gray-900 dark:text-white">{gameState.shotCount}</strong>
                  </span>
                  <span>
                    {copy.fouls}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-white">
                      {gameState.fouls[1]} / {gameState.fouls[2]}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  {copy.playAgain}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Power bar & manual shoot control */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
              <span>{copy.powerLabel}</span>
              <span className="font-mono font-semibold">{powerPct}%</span>
            </div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-all duration-75 ${powerColorClass}`}
                style={{ width: `${powerPct}%` }}
              />
            </div>
            <input
              type="range"
              min={Math.round(MIN_SHOT_POWER * 100)}
              max={100}
              value={powerPct}
              disabled={gameState.phase !== 'aiming' || isAiTurn}
              onChange={(e) => setPower(Number(e.target.value) / 100)}
              className="w-full accent-emerald-600"
              aria-label={copy.powerLabel}
            />
          </div>
          <button
            type="button"
            disabled={gameState.phase !== 'aiming' || isAiTurn}
            onClick={() => fireShot(aimAngle, power)}
            className="inline-flex min-w-[110px] items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copy.shootBtn}
          </button>
          <p className="w-full text-[11px] text-gray-500 dark:text-gray-400">{copy.dragHint}</p>
        </div>

        {/* Rules & Controls cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {copy.controlsTitle}
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              {copy.controlsList.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              {copy.rulesTitle}
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              {copy.rulesList.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
