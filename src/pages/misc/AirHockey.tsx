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
  CENTER_X,
  CENTER_Y,
  CORNER_RADIUS,
  FIXED_STEP_MS,
  GOAL_DEPTH,
  GOAL_FLASH_MS,
  GOAL_LEFT,
  GOAL_POST_RADIUS,
  GOAL_RIGHT,
  GOAL_WIDTH,
  INNER_BOTTOM,
  INNER_LEFT,
  INNER_RIGHT,
  INNER_TOP,
  MALLET_RADIUS,
  PUCK_RADIUS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  WIN_SCORE_OPTIONS,
  createGame,
  getGoalPosts,
  nudgePlayerMallet,
  restartGame,
  setDifficulty,
  setPlayerTarget,
  setWinScore,
  startGame,
  stepGame,
  togglePause,
  type AirHockeyDifficulty,
  type AirHockeyEvent,
  type AirHockeyState,
} from '../../lib/airHockey'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  radius: number
  color: string
}

interface RippleRing {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  startR: number
  endR: number
  color: string
}

interface FloatingBanner {
  text: string
  subText?: string
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface SessionStats {
  matches: number
  wins: number
  losses: number
  goalsFor: number
  goalsAgainst: number
  longestRally: number
  fastestShot: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  playerLabel: string
  aiLabel: string
  firstToLabel: string
  pointsUnit: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  diffPro: string
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  soundOn: string
  soundOff: string
  readyTitle: string
  readySubtitle: string
  pausedTitle: string
  pausedSubtitle: string
  goalPlayerText: string
  goalAiText: string
  kickoffHint: string
  winTitle: string
  loseTitle: string
  winSubtitle: string
  loseSubtitle: string
  rallyLabel: string
  speedLabel: string
  phaseReady: string
  phasePlaying: string
  phasePaused: string
  phaseGoal: string
  phaseFinished: string
  statsTitle: string
  statsMatches: string
  statsWins: string
  statsLosses: string
  statsGoals: string
  statsBestRally: string
  statsTopSpeed: string
  controlsTitle: string
  controlsItems: string[]
  tipsTitle: string
  tipsItems: string[]
  yourHalfTag: string
  aiHalfTag: string
  statusBarLabel: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传',
    privacyNote: '全部物理计算与画面渲染均在浏览器本地完成，零网络请求、零数据上传、不写入 localStorage（战绩仅保留在当前页面内存）。',
    playerLabel: '你',
    aiLabel: '电脑 AI',
    firstToLabel: '赛制',
    pointsUnit: '分制',
    difficultyLabel: '难度',
    diffEasy: '轻松',
    diffNormal: '标准',
    diffPro: '大师',
    startBtn: '开始对局',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开局',
    playAgainBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '音效关',
    readyTitle: '空气曲棍球',
    readySubtitle: '拖动下方蓝色球拍击打冰球，率先攻入对方球门者获胜',
    pausedTitle: '已暂停',
    pausedSubtitle: '点击继续或按空格 / P 恢复比赛',
    goalPlayerText: '进球！',
    goalAiText: '失球！',
    kickoffHint: '即将重新开球...',
    winTitle: '你赢了！',
    loseTitle: '遗憾落败',
    winSubtitle: '精彩绝伦的桌冰对决，要再来一局吗？',
    loseSubtitle: 'AI 守得很稳，换个角度再发起进攻吧！',
    rallyLabel: '当前回合',
    speedLabel: '最高球速',
    phaseReady: '待开球',
    phasePlaying: '激战中',
    phasePaused: '已暂停',
    phaseGoal: '进球庆祝',
    phaseFinished: '比赛结束',
    statsTitle: '本次会话战绩',
    statsMatches: '场次',
    statsWins: '胜场',
    statsLosses: '负场',
    statsGoals: '进 / 失球',
    statsBestRally: '最长回合',
    statsTopSpeed: '最快击球',
    controlsTitle: '操作方式',
    controlsItems: [
      '鼠标 / 触屏：在球桌内拖动控制己方蓝色球拍（自动限制在下半场）',
      '键盘：方向键 / WASD 移动球拍，空格 / P 暂停，R 重新开局',
      '快速挥拍迎击可传递更大冲量，打出高速直线或折射反弹球',
    ],
    tipsTitle: '对战小技巧',
    tipsItems: [
      '斜角擦碰侧壁打出“银行球”，更容易绕过 AI 正面防守',
      '击球后迅速回退至球门弧线附近，封堵对方的反击空档',
      '小心球门立柱反弹，切忌在冰球位于己方球拍后方时盲目上顶',
    ],
    yourHalfTag: '你的半场',
    aiHalfTag: 'AI 半场',
    statusBarLabel: '先得 {n} 分获胜',
  },
  'en-US': {
    privacyBadge: 'Local Only · No Upload',
    privacyNote: 'All physics simulation and rendering run locally in your browser. Zero network requests, zero uploads, and no localStorage persistence (stats live in page memory only).',
    playerLabel: 'You',
    aiLabel: 'AI',
    firstToLabel: 'Target',
    pointsUnit: 'pts',
    difficultyLabel: 'Difficulty',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffPro: 'Pro',
    startBtn: 'Start Match',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    soundOn: 'SFX On',
    soundOff: 'SFX Off',
    readyTitle: 'AIR HOCKEY',
    readySubtitle: 'Drag the blue mallet in your half to strike the puck and score',
    pausedTitle: 'PAUSED',
    pausedSubtitle: 'Click Resume or press Space / P to continue',
    goalPlayerText: 'GOAL!',
    goalAiText: 'AI SCORES!',
    kickoffHint: 'Next kickoff shortly...',
    winTitle: 'VICTORY!',
    loseTitle: 'DEFEAT',
    winSubtitle: 'Fast hands and crisp angles! Ready for another match?',
    loseSubtitle: 'Tough defense from the AI. Try banking off the walls!',
    rallyLabel: 'Rally Hits',
    speedLabel: 'Max Speed',
    phaseReady: 'Ready',
    phasePlaying: 'Playing',
    phasePaused: 'Paused',
    phaseGoal: 'Goal',
    phaseFinished: 'Finished',
    statsTitle: 'Session Stats',
    statsMatches: 'Matches',
    statsWins: 'Wins',
    statsLosses: 'Losses',
    statsGoals: 'Goals (F/A)',
    statsBestRally: 'Best Rally',
    statsTopSpeed: 'Top Shot',
    controlsTitle: 'Controls',
    controlsItems: [
      'Mouse / Touch: Drag on the rink to move your blue mallet (stays in your half)',
      'Keyboard: Arrow keys / WASD to slide, Space / P to pause, R to restart',
      'Swing forward through the puck to transfer extra speed and power',
    ],
    tipsTitle: 'Quick Tips',
    tipsItems: [
      'Bank shots off the side rails help slip past a centered AI mallet',
      'Recover toward your goal crease immediately after attacking',
      'Watch out for own-goals when the puck gets behind your mallet',
    ],
    yourHalfTag: 'Your Side',
    aiHalfTag: 'AI Side',
    statusBarLabel: 'First to {n}',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル・送信なし',
    privacyNote: '物理演算と描画はすべてブラウザ内で完結します。通信・アップロード・localStorage 保存は一切行いません（戦績は現在のページメモリ内のみ）。',
    playerLabel: 'あなた',
    aiLabel: 'AI',
    firstToLabel: '先取点',
    pointsUnit: '点先取',
    difficultyLabel: '難易度',
    diffEasy: 'かんたん',
    diffNormal: 'ふつう',
    diffPro: 'プロ',
    startBtn: 'ゲーム開始',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一戦',
    soundOn: '効果音ON',
    soundOff: '効果音OFF',
    readyTitle: 'エアホッケー',
    readySubtitle: '手前の青いマレットをドラッグしてパックをゴールに打ち込もう',
    pausedTitle: '一時停止中',
    pausedSubtitle: '「再開」または Space / P キーで試合を再開します',
    goalPlayerText: 'ゴール！',
    goalAiText: '失点！',
    kickoffHint: 'まもなく再開します...',
    winTitle: '勝利！',
    loseTitle: '敗北',
    winSubtitle: '見事なスマッシュでした。もう一度対戦しますか？',
    loseSubtitle: 'AIの守備は手強いですね。壁の跳ね返りも狙ってみましょう！',
    rallyLabel: 'ラリー数',
    speedLabel: '最高球速',
    phaseReady: '開始前',
    phasePlaying: '対戦中',
    phasePaused: '一時停止',
    phaseGoal: 'ゴール',
    phaseFinished: '試合終了',
    statsTitle: 'このページの戦績',
    statsMatches: '試合数',
    statsWins: '勝利',
    statsLosses: '敗北',
    statsGoals: '得 / 失点',
    statsBestRally: '最長ラリー',
    statsTopSpeed: '最速ショット',
    controlsTitle: '操作方法',
    controlsItems: [
      'マウス／タッチ：台の上でドラッグして青いマレットを操作（自陣内のみ）',
      'キーボード：矢印キー / WASD で移動、Space / P で一時停止、R でリスタート',
      'パックに向かって素早く振ると速度が乗った強力ショットになります',
    ],
    tipsTitle: '攻略のヒント',
    tipsItems: [
      '側面の壁を使ったバンクショットで AI の正面ガードを崩せます',
      '打った後はすぐ自陣ゴール前へ戻ってカウンターを防ぎましょう',
      'パックがマレットの後ろにあるときはオウンゴールに注意してください',
    ],
    yourHalfTag: '自陣',
    aiHalfTag: 'AI陣',
    statusBarLabel: '{n}点先取マッチ',
  },
}

function normalizeLocale(locale: string): SupportedLocale {
  if (locale === 'en-US' || locale === 'ja-JP' || locale === 'zh-CN') return locale
  return 'zh-CN'
}

class AirHockeyAudio {
  private ctx: AudioContext | null = null
  private enabled = true

  setEnabled(enabled: boolean) {
    this.enabled = enabled
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      try {
        this.ctx = new AudioCtor()
      } catch {
        return null
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  playEvents(events: AirHockeyEvent[]) {
    if (!this.enabled || events.length === 0) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    for (const ev of events) {
      if (ev.kind === 'mallet-player' || ev.kind === 'mallet-ai') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const baseFreq = ev.kind === 'mallet-player' ? 280 : 230
        const peak = 0.08 + ev.intensity * 0.14
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(baseFreq + ev.intensity * 190, now)
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.08)
        gain.gain.setValueAtTime(peak, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.095)
      } else if (ev.kind === 'wall') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const peak = 0.04 + ev.intensity * 0.09
        osc.type = 'sine'
        osc.frequency.setValueAtTime(165 + ev.intensity * 85, now)
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.06)
        gain.gain.setValueAtTime(peak, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.07)
      } else if (ev.kind === 'post') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'square'
        osc.frequency.setValueAtTime(640, now)
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.11)
        gain.gain.setValueAtTime(0.05 + ev.intensity * 0.06, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.13)
      } else if (ev.kind === 'goal-player' || ev.kind === 'goal-ai') {
        const notes = ev.kind === 'goal-player' ? [440, 554.37, 659.25] : [329.63, 277.18, 220]
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          const t = now + idx * 0.075
          osc.type = ev.kind === 'goal-player' ? 'triangle' : 'sawtooth'
          osc.frequency.setValueAtTime(freq, t)
          gain.gain.setValueAtTime(0.11, t)
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t)
          osc.stop(t + 0.25)
        })
      } else if (ev.kind === 'win-player' || ev.kind === 'win-ai') {
        const chord =
          ev.kind === 'win-player'
            ? [523.25, 659.25, 783.99, 1046.5]
            : [293.66, 261.63, 220, 174.61]
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          const t = now + idx * 0.1
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(freq, t)
          gain.gain.setValueAtTime(0.12, t)
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t)
          osc.stop(t + 0.38)
        })
      }
    }
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.arcTo(x + w, y, x + w, y + radius, radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius)
  ctx.lineTo(x + radius, y + h)
  ctx.arcTo(x, y + h, x, y + h - radius, radius)
  ctx.lineTo(x, y + radius)
  ctx.arcTo(x, y, x + radius, y, radius)
  ctx.closePath()
}

function renderAirHockeyCanvas(
  ctx: CanvasRenderingContext2D,
  state: AirHockeyState,
  sparks: SparkParticle[],
  ripples: RippleRing[],
  banner: FloatingBanner | null,
  copy: CopyPack
) {
  ctx.save()
  ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT)

  // 1. Outer table chassis bezel
  const chassisGrad = ctx.createLinearGradient(0, 0, TABLE_WIDTH, TABLE_HEIGHT)
  chassisGrad.addColorStop(0, '#1e293b')
  chassisGrad.addColorStop(0.5, '#0f172a')
  chassisGrad.addColorStop(1, '#1e293b')
  drawRoundedRectPath(ctx, 0, 0, TABLE_WIDTH, TABLE_HEIGHT, CORNER_RADIUS + 14)
  ctx.fillStyle = chassisGrad
  ctx.fill()

  // Subtle top/bottom side rail LED accent strips
  ctx.save()
  drawRoundedRectPath(ctx, 3, 3, TABLE_WIDTH - 6, TABLE_HEIGHT - 6, CORNER_RADIUS + 11)
  ctx.lineWidth = 2.5
  const railGrad = ctx.createLinearGradient(0, 0, 0, TABLE_HEIGHT)
  railGrad.addColorStop(0, '#fb7185')
  railGrad.addColorStop(0.45, '#334155')
  railGrad.addColorStop(0.55, '#334155')
  railGrad.addColorStop(1, '#38bdf8')
  ctx.strokeStyle = railGrad
  ctx.stroke()
  ctx.restore()

  // 2. Playing surface (frosted arctic air-table ice)
  const rinkW = INNER_RIGHT - INNER_LEFT
  const rinkH = INNER_BOTTOM - INNER_TOP
  ctx.save()
  drawRoundedRectPath(ctx, INNER_LEFT, INNER_TOP, rinkW, rinkH, CORNER_RADIUS)
  ctx.clip()

  const iceGrad = ctx.createRadialGradient(
    CENTER_X,
    CENTER_Y,
    24,
    CENTER_X,
    CENTER_Y,
    TABLE_HEIGHT * 0.62
  )
  iceGrad.addColorStop(0, '#f8fafc')
  iceGrad.addColorStop(0.55, '#eef6fc')
  iceGrad.addColorStop(1, '#dcebf7')
  ctx.fillStyle = iceGrad
  ctx.fillRect(INNER_LEFT, INNER_TOP, rinkW, rinkH)

  // Subtle air-cushion pinhole grid
  ctx.fillStyle = 'rgba(100, 116, 139, 0.12)'
  const holeStep = 24
  for (let y = INNER_TOP + 18; y < INNER_BOTTOM - 10; y += holeStep) {
    const offset = Math.round((y - INNER_TOP) / holeStep) % 2 === 0 ? 0 : holeStep / 2
    for (let x = INNER_LEFT + 14 + offset; x < INNER_RIGHT - 10; x += holeStep) {
      ctx.beginPath()
      ctx.arc(x, y, 1.05, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Rink markings: blue zone lines
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.34)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(INNER_LEFT, CENTER_Y - 126)
  ctx.lineTo(INNER_RIGHT, CENTER_Y - 126)
  ctx.moveTo(INNER_LEFT, CENTER_Y + 126)
  ctx.lineTo(INNER_RIGHT, CENTER_Y + 126)
  ctx.stroke()

  // Center red line
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.58)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(INNER_LEFT, CENTER_Y)
  ctx.lineTo(INNER_RIGHT, CENTER_Y)
  ctx.stroke()

  // Center face-off circle
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.arc(CENTER_X, CENTER_Y, 56, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(14, 165, 233, 0.38)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(CENTER_X, CENTER_Y, 22, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = 'rgba(239, 68, 68, 0.55)'
  ctx.beginPath()
  ctx.arc(CENTER_X, CENTER_Y, 5, 0, Math.PI * 2)
  ctx.fill()

  // Goal creases (top AI & bottom Player)
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.52)'
  ctx.fillStyle = 'rgba(244, 63, 94, 0.08)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(CENTER_X, INNER_TOP, GOAL_WIDTH * 0.52, 0, Math.PI)
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = 'rgba(14, 165, 233, 0.52)'
  ctx.fillStyle = 'rgba(14, 165, 233, 0.08)'
  ctx.beginPath()
  ctx.arc(CENTER_X, INNER_BOTTOM, GOAL_WIDTH * 0.52, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Corner faceoff subtle dots
  const dotOffsets = [
    [INNER_LEFT + 72, CENTER_Y - 196],
    [INNER_RIGHT - 72, CENTER_Y - 196],
    [INNER_LEFT + 72, CENTER_Y + 196],
    [INNER_RIGHT - 72, CENTER_Y + 196],
  ]
  for (const [dx, dy] of dotOffsets) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(dx, dy, 18, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)'
    ctx.beginPath()
    ctx.arc(dx, dy, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }

  // Subtle side watermark labels
  ctx.font = '600 11px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(225, 29, 72, 0.28)'
  ctx.fillText(copy.aiHalfTag.toUpperCase(), CENTER_X, INNER_TOP + 114)
  ctx.fillStyle = 'rgba(2, 132, 199, 0.28)'
  ctx.fillText(copy.yourHalfTag.toUpperCase(), CENTER_X, INNER_BOTTOM - 104)

  // Goal flash wash
  if (state.goalFlashSide && state.goalFlashMs > 0) {
    const alpha = Math.min(1, state.goalFlashMs / GOAL_FLASH_MS) * 0.28
    ctx.fillStyle =
      state.goalFlashSide === 'player'
        ? `rgba(14, 165, 233, ${alpha})`
        : `rgba(244, 63, 94, ${alpha})`
    ctx.fillRect(INNER_LEFT, INNER_TOP, rinkW, rinkH)
  }

  ctx.restore()

  // 3. Recessed Goal Slots (Top AI Goal & Bottom Player Goal)
  const drawGoalSlot = (isTop: boolean, flashActive: boolean) => {
    const gy = isTop ? 0 : INNER_BOTTOM
    const slotH = isTop ? INNER_TOP : TABLE_HEIGHT - INNER_BOTTOM
    ctx.save()
    ctx.fillStyle = isTop
      ? flashActive
        ? '#be123c'
        : '#3b0a1a'
      : flashActive
        ? '#0369a1'
        : '#082f49'
    ctx.fillRect(GOAL_LEFT, gy, GOAL_WIDTH, slotH)

    // Glowing inner goal line
    const lineY = isTop ? INNER_TOP : INNER_BOTTOM
    ctx.strokeStyle = isTop
      ? flashActive
        ? '#fda4af'
        : '#fb7185'
      : flashActive
        ? '#bae6fd'
        : '#38bdf8'
    ctx.lineWidth = flashActive ? 5 : 3.5
    ctx.beginPath()
    ctx.moveTo(GOAL_LEFT + 2, lineY)
    ctx.lineTo(GOAL_RIGHT - 2, lineY)
    ctx.stroke()

    // Net hatch marks
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 1
    for (let x = GOAL_LEFT + 8; x < GOAL_RIGHT; x += 12) {
      ctx.beginPath()
      ctx.moveTo(x, gy)
      ctx.lineTo(x, gy + Math.min(slotH, GOAL_DEPTH))
      ctx.stroke()
    }
    ctx.restore()
  }

  drawGoalSlot(true, state.goalFlashSide === 'player' && state.goalFlashMs > 0)
  drawGoalSlot(false, state.goalFlashSide === 'ai' && state.goalFlashMs > 0)

  // Inner wall rim highlight
  drawRoundedRectPath(ctx, INNER_LEFT, INNER_TOP, rinkW, rinkH, CORNER_RADIUS)
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)'
  ctx.stroke()

  // 4. Steel goal posts
  for (const post of getGoalPosts()) {
    const pGrad = ctx.createRadialGradient(
      post.x - 2,
      post.y - 2,
      1,
      post.x,
      post.y,
      GOAL_POST_RADIUS
    )
    pGrad.addColorStop(0, '#f8fafc')
    pGrad.addColorStop(0.55, '#94a3b8')
    pGrad.addColorStop(1, '#334155')
    ctx.beginPath()
    ctx.arc(post.x, post.y, GOAL_POST_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = pGrad
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#0f172a'
    ctx.stroke()
  }

  // 5. Impact ripple rings
  for (const r of ripples) {
    const t = 1 - r.lifeMs / r.maxLifeMs
    const radius = r.startR + (r.endR - r.startR) * t
    const alpha = Math.max(0, (1 - t) * 0.72)
    ctx.save()
    ctx.strokeStyle = r.color
    ctx.globalAlpha = alpha
    ctx.lineWidth = 3 * (1 - t) + 1
    ctx.beginPath()
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 6. Luminous puck trail
  if (state.trail.length > 1) {
    for (let i = 0; i < state.trail.length; i++) {
      const pt = state.trail[i]
      const ratio = (i + 1) / state.trail.length
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, PUCK_RADIUS * (0.35 + ratio * 0.58), 0, Math.PI * 2)
      ctx.fillStyle = `rgba(14, 165, 233, ${ratio * 0.24})`
      ctx.fill()
    }
  }

  // 7. Puck
  const drawPuck = (x: number, y: number) => {
    // Ground contact shadow
    ctx.beginPath()
    ctx.arc(x + 2, y + 3, PUCK_RADIUS + 0.5, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)'
    ctx.fill()

    // Outer puck body
    const puckGrad = ctx.createRadialGradient(
      x - 5,
      y - 5,
      2,
      x,
      y,
      PUCK_RADIUS
    )
    puckGrad.addColorStop(0, '#475569')
    puckGrad.addColorStop(0.55, '#1e293b')
    puckGrad.addColorStop(1, '#020617')
    ctx.beginPath()
    ctx.arc(x, y, PUCK_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = puckGrad
    ctx.fill()

    // Glowing inner rim ring
    ctx.beginPath()
    ctx.arc(x, y, PUCK_RADIUS - 3.2, 0, Math.PI * 2)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 2.2
    ctx.stroke()

    // Center accent disc
    ctx.beginPath()
    ctx.arc(x, y, PUCK_RADIUS * 0.36, 0, Math.PI * 2)
    ctx.fillStyle = '#e0f2fe'
    ctx.fill()
  }

  drawPuck(state.puck.x, state.puck.y)

  // 8. Mallets (3D beveled arcade pushers)
  const drawMallet = (
    x: number,
    y: number,
    primary: string,
    light: string,
    dark: string,
    ringColor: string
  ) => {
    // Drop shadow
    ctx.beginPath()
    ctx.arc(x + 2.5, y + 4.5, MALLET_RADIUS + 1.5, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)'
    ctx.fill()

    // Outer skirt
    const outerGrad = ctx.createRadialGradient(
      x - 8,
      y - 8,
      4,
      x,
      y,
      MALLET_RADIUS
    )
    outerGrad.addColorStop(0, light)
    outerGrad.addColorStop(0.65, primary)
    outerGrad.addColorStop(1, dark)
    ctx.beginPath()
    ctx.arc(x, y, MALLET_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = outerGrad
    ctx.fill()

    // Beveled inner white rim
    ctx.beginPath()
    ctx.arc(x, y, MALLET_RADIUS - 6.5, 0, Math.PI * 2)
    ctx.strokeStyle = ringColor
    ctx.lineWidth = 3.2
    ctx.stroke()

    // Raised grip knob
    const knobR = MALLET_RADIUS * 0.44
    const knobGrad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, knobR)
    knobGrad.addColorStop(0, '#ffffff')
    knobGrad.addColorStop(0.32, light)
    knobGrad.addColorStop(1, dark)
    ctx.beginPath()
    ctx.arc(x, y, knobR, 0, Math.PI * 2)
    ctx.fillStyle = knobGrad
    ctx.fill()

    ctx.beginPath()
    ctx.arc(x, y, knobR, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  // AI Mallet (crimson/coral)
  drawMallet(
    state.ai.x,
    state.ai.y,
    '#e11d48',
    '#fda4af',
    '#881337',
    'rgba(255, 228, 230, 0.88)'
  )

  // Player Mallet (electric cyan/blue)
  drawMallet(
    state.player.x,
    state.player.y,
    '#0284c7',
    '#7dd3fc',
    '#0c4a6e',
    'rgba(224, 242, 254, 0.90)'
  )

  // 9. Spark particles
  for (const p of sparks) {
    const alpha = Math.max(0, p.lifeMs / p.maxLifeMs)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 10. Floating Goal banner during celebration
  if (banner && banner.lifeMs > 0) {
    const progress = 1 - banner.lifeMs / banner.maxLifeMs
    const scale = progress < 0.15 ? 0.8 + (progress / 0.15) * 0.25 : 1.05 - Math.min(0.05, (progress - 0.15) * 0.2)
    const alpha = progress > 0.78 ? (1 - progress) / 0.22 : 1
    ctx.save()
    ctx.translate(CENTER_X, CENTER_Y)
    ctx.scale(scale, scale)
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha))

    drawRoundedRectPath(ctx, -124, -40, 248, 80, 18)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
    ctx.fill()
    ctx.strokeStyle = banner.color
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 30px Inter, system-ui, sans-serif'
    ctx.fillStyle = banner.color
    ctx.fillText(banner.text, 0, banner.subText ? -9 : 0)

    if (banner.subText) {
      ctx.font = '500 13px Inter, system-ui, sans-serif'
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(banner.subText, 0, 20)
    }
    ctx.restore()
  }

  ctx.restore()
}

export default function AirHockey() {
  const { language } = useI18n()
  const loc = normalizeLocale(language)
  const copy = COPY[loc]

  const [game, setGame] = useState<AirHockeyState>(() => createGame())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [stats, setStats] = useState<SessionStats>({
    matches: 0,
    wins: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    longestRally: 0,
    fastestShot: 0,
  })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<AirHockeyState>(game)
  const audioRef = useRef<AirHockeyAudio | null>(null)
  const sparksRef = useRef<SparkParticle[]>([])
  const ripplesRef = useRef<RippleRing[]>([])
  const bannerRef = useRef<FloatingBanner | null>(null)
  const draggingRef = useRef(false)
  const keysRef = useRef<Set<string>>(new Set())
  const copyRef = useRef<CopyPack>(copy)
  const lastRecordedMatchRef = useRef<number>(0)
  const lastRecordedGoalTimeRef = useRef<number>(-1)

  copyRef.current = copy
  gameRef.current = game

  useEffect(() => {
    const audio = new AirHockeyAudio()
    audio.setEnabled(soundEnabled)
    audioRef.current = audio
    return () => {
      audio.dispose()
      audioRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled)
  }, [soundEnabled])

  const spawnEffects = useCallback((events: AirHockeyEvent[]) => {
    const c = copyRef.current
    for (const ev of events) {
      if (ev.kind === 'mallet-player' || ev.kind === 'mallet-ai') {
        const color = ev.kind === 'mallet-player' ? '#38bdf8' : '#fb7185'
        const count = 6 + Math.round(ev.intensity * 10)
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 90 + Math.random() * (220 * ev.intensity + 80)
          sparksRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeMs: 260 + Math.random() * 140,
            maxLifeMs: 400,
            radius: 2.2 + Math.random() * 2.2,
            color,
          })
        }
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 260,
          maxLifeMs: 260,
          startR: 12,
          endR: 46 + ev.intensity * 26,
          color,
        })
      } else if (ev.kind === 'wall' || ev.kind === 'post') {
        const color = ev.kind === 'post' ? '#fde047' : '#cbd5e1'
        const count = ev.kind === 'post' ? 8 : 4
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 60 + Math.random() * 160
          sparksRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeMs: 220,
            maxLifeMs: 220,
            radius: 1.8 + Math.random() * 1.8,
            color,
          })
        }
        if (ev.kind === 'post') {
          ripplesRef.current.push({
            x: ev.x,
            y: ev.y,
            lifeMs: 280,
            maxLifeMs: 280,
            startR: 8,
            endR: 42,
            color: '#facc15',
          })
        }
      } else if (ev.kind === 'goal-player' || ev.kind === 'goal-ai') {
        const isPlayer = ev.kind === 'goal-player'
        const color = isPlayer ? '#38bdf8' : '#fb7185'
        for (let i = 0; i < 28; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 80 + Math.random() * 340
          sparksRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeMs: 650 + Math.random() * 250,
            maxLifeMs: 900,
            radius: 2.8 + Math.random() * 2.8,
            color: i % 3 === 0 ? '#ffffff' : color,
          })
        }
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 560,
          maxLifeMs: 560,
          startR: 16,
          endR: 120,
          color,
        })
        bannerRef.current = {
          text: isPlayer ? c.goalPlayerText : c.goalAiText,
          subText: c.kickoffHint,
          lifeMs: 1050,
          maxLifeMs: 1050,
          color,
        }
      }
    }
  }, [])

  const applyCanvasDpr = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = TABLE_WIDTH * dpr
    canvas.height = TABLE_HEIGHT * dpr
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }, [])

  useEffect(() => {
    applyCanvasDpr()
    const onResize = () => applyCanvasDpr()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [applyCanvasDpr])

  // Record in-page memory stats on goal & finish
  const syncStatsFromState = useCallback((next: AirHockeyState) => {
    if (
      (next.phase === 'goal' || next.phase === 'finished') &&
      next.lastScorer &&
      next.elapsedMs !== lastRecordedGoalTimeRef.current
    ) {
      lastRecordedGoalTimeRef.current = next.elapsedMs
      setStats((prev) => ({
        ...prev,
        goalsFor: prev.goalsFor + (next.lastScorer === 'player' ? 1 : 0),
        goalsAgainst: prev.goalsAgainst + (next.lastScorer === 'ai' ? 1 : 0),
        longestRally: Math.max(prev.longestRally, next.longestRally),
        fastestShot: Math.max(prev.fastestShot, Math.round(next.maxPuckSpeed)),
      }))
    }

    if (
      next.phase === 'finished' &&
      next.winner &&
      next.elapsedMs !== lastRecordedMatchRef.current
    ) {
      lastRecordedMatchRef.current = next.elapsedMs
      setStats((prev) => ({
        ...prev,
        matches: prev.matches + 1,
        wins: prev.wins + (next.winner === 'player' ? 1 : 0),
        losses: prev.losses + (next.winner === 'ai' ? 1 : 0),
        longestRally: Math.max(prev.longestRally, next.longestRally),
        fastestShot: Math.max(prev.fastestShot, Math.round(next.maxPuckSpeed)),
      }))
    }
  }, [])

  // Main fixed-timestep simulation + canvas render loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    let uiSyncTimer = 0

    const loop = (now: number) => {
      const frameDt = Math.min(64, Math.max(0, now - lastTime))
      lastTime = now
      accumulator += frameDt
      uiSyncTimer += frameDt

      // Update keyboard movement
      let current = gameRef.current
      if (current.phase === 'playing' || current.phase === 'goal') {
        const keys = keysRef.current
        const kSpeed = 520 * (frameDt / 1000)
        let dx = 0
        let dy = 0
        if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= kSpeed
        if (keys.has('ArrowRight') || keys.has('KeyD')) dx += kSpeed
        if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= kSpeed
        if (keys.has('ArrowDown') || keys.has('KeyS')) dy += kSpeed
        if (dx !== 0 || dy !== 0) {
          current = nudgePlayerMallet(current, dx, dy)
        }
      }

      let stateChanged = false
      const prevPhase = current.phase
      const prevScoreP = current.score.player
      const prevScoreA = current.score.ai

      while (accumulator >= FIXED_STEP_MS) {
        accumulator -= FIXED_STEP_MS
        if (current.phase === 'playing' || current.phase === 'goal') {
          const next = stepGame(current)
          if (next !== current) {
            stateChanged = true
            current = next
            if (next.events.length > 0) {
              spawnEffects(next.events)
              audioRef.current?.playEvents(next.events)
            }
            syncStatsFromState(next)
          }
        }
      }

      gameRef.current = current

      // Immediate React state sync on phase/score changes; throttled sync for rally/speed
      if (
        stateChanged &&
        (current.phase !== prevPhase ||
          current.score.player !== prevScoreP ||
          current.score.ai !== prevScoreA ||
          uiSyncTimer >= 120)
      ) {
        uiSyncTimer = 0
        setGame(current)
      }

      // Advance VFX particles
      const dtSec = frameDt / 1000
      if (sparksRef.current.length > 0) {
        sparksRef.current = sparksRef.current
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dtSec,
            y: p.y + p.vy * dtSec,
            vx: p.vx * 0.94,
            vy: p.vy * 0.94,
            lifeMs: p.lifeMs - frameDt,
          }))
          .filter((p) => p.lifeMs > 0)
      }

      if (ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current
          .map((r) => ({ ...r, lifeMs: r.lifeMs - frameDt }))
          .filter((r) => r.lifeMs > 0)
      }

      if (bannerRef.current) {
        const nextLife = bannerRef.current.lifeMs - frameDt
        bannerRef.current =
          nextLife > 0 ? { ...bannerRef.current, lifeMs: nextLife } : null
      }

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          renderAirHockeyCanvas(
            ctx,
            current,
            sparksRef.current,
            ripplesRef.current,
            bannerRef.current,
            copyRef.current
          )
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [spawnEffects, syncStatsFromState])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return
      }
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault()
      }

      if (e.code === 'Space' || e.code === 'KeyP') {
        setGame((prev) => {
          if (prev.phase === 'ready') return startGame(prev)
          return togglePause(prev)
        })
        return
      }

      if (e.code === 'KeyR') {
        sparksRef.current = []
        ripplesRef.current = []
        bannerRef.current = null
        lastRecordedMatchRef.current = 0
        lastRecordedGoalTimeRef.current = -1
        setGame((prev) => restartGame(prev))
        return
      }

      keysRef.current.add(e.code)
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const clientToTable = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: ((clientX - rect.left) / rect.width) * TABLE_WIDTH,
      y: ((clientY - rect.top) / rect.height) * TABLE_HEIGHT,
    }
  }, [])

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture?.(e.pointerId)
      draggingRef.current = true
      const pt = clientToTable(e.clientX, e.clientY)
      if (!pt) return
      const cur = gameRef.current
      if (cur.phase === 'ready') {
        const started = startGame(cur)
        const moved = setPlayerTarget(started, pt.x, pt.y)
        gameRef.current = moved
        setGame(moved)
        return
      }
      if (cur.phase === 'playing' || cur.phase === 'goal') {
        gameRef.current = setPlayerTarget(cur, pt.x, pt.y)
      }
    },
    [clientToTable]
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!draggingRef.current) return
      const pt = clientToTable(e.clientX, e.clientY)
      if (!pt) return
      const cur = gameRef.current
      if (cur.phase === 'playing' || cur.phase === 'goal') {
        gameRef.current = setPlayerTarget(cur, pt.x, pt.y)
      }
    },
    [clientToTable]
  )

  const handlePointerUp = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = false
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }, [])

  const handleStart = useCallback(() => {
    const next = startGame(gameRef.current)
    gameRef.current = next
    setGame(next)
  }, [])

  const handlePauseToggle = useCallback(() => {
    const next = togglePause(gameRef.current)
    gameRef.current = next
    setGame(next)
  }, [])

  const handleRestart = useCallback(
    (difficultyOverride?: AirHockeyDifficulty, winScoreOverride?: number) => {
      sparksRef.current = []
      ripplesRef.current = []
      bannerRef.current = null
      lastRecordedMatchRef.current = 0
      lastRecordedGoalTimeRef.current = -1
      const next = restartGame(gameRef.current, {
        difficulty: difficultyOverride,
        winScore: winScoreOverride,
      })
      gameRef.current = next
      setGame(next)
    },
    []
  )

  const handleDifficultyChange = useCallback((diff: AirHockeyDifficulty) => {
    const cur = gameRef.current
    if (cur.phase === 'finished') {
      handleRestart(diff, cur.winScore)
      return
    }
    const next = setDifficulty(cur, diff)
    gameRef.current = next
    setGame(next)
  }, [handleRestart])

  const handleWinScoreChange = useCallback((target: number) => {
    const cur = gameRef.current
    if (cur.phase === 'finished' || cur.score.player > 0 || cur.score.ai > 0) {
      handleRestart(cur.difficulty, target)
      return
    }
    const next = setWinScore(cur, target)
    gameRef.current = next
    setGame(next)
  }, [handleRestart])

  const phaseBadgeText =
    game.phase === 'ready'
      ? copy.phaseReady
      : game.phase === 'playing'
        ? copy.phasePlaying
        : game.phase === 'paused'
          ? copy.phasePaused
          : game.phase === 'goal'
            ? copy.phaseGoal
            : copy.phaseFinished

  const speedDisplay = Math.round(game.maxPuckSpeed / 10)
  const topSpeedDisplay = Math.round(stats.fastestShot / 10)

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / offline note */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Main responsive layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Left: Scoreboard + Table Canvas */}
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
            {/* Live Scoreboard */}
            <div className="w-full max-w-[420px] grid grid-cols-3 items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 shadow-inner">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-rose-300/90 truncate">
                    {copy.aiLabel}
                  </div>
                  <div className="text-2xl font-extrabold leading-none tabular-nums text-rose-400">
                    {game.score.ai}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center text-center">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {copy.statusBarLabel.replace('{n}', String(game.winScore))}
                </span>
                <span
                  className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    game.phase === 'playing'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : game.phase === 'goal'
                        ? 'bg-amber-500/20 text-amber-300'
                        : game.phase === 'finished'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {phaseBadgeText}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 min-w-0">
                <div className="text-right min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-sky-300/90 truncate">
                    {copy.playerLabel}
                  </div>
                  <div className="text-2xl font-extrabold leading-none tabular-nums text-sky-400">
                    {game.score.player}
                  </div>
                </div>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sky-500/20 text-sky-400 flex-shrink-0">
                  <User className="w-4 h-4" />
                </span>
              </div>
            </div>

            {/* Canvas Wrapper */}
            <div className="relative w-full max-w-[420px] aspect-[420/720] max-h-[72vh] rounded-[28px] overflow-hidden shadow-xl ring-1 ring-slate-900/20 dark:ring-white/10 select-none">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-full block touch-none cursor-crosshair"
                aria-label="Air Hockey Game Canvas"
              />

              {/* Ready overlay */}
              {game.phase === 'ready' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 backdrop-blur-[2px] p-6 text-center">
                  <div className="rounded-2xl border border-white/15 bg-slate-900/90 px-6 py-6 text-white shadow-2xl max-w-[290px]">
                    <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/20 text-sky-400">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight">{copy.readyTitle}</h2>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {copy.readySubtitle}
                    </p>
                    <button
                      type="button"
                      onClick={handleStart}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {copy.startBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Paused overlay */}
              {game.phase === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-6 text-center">
                  <div className="rounded-2xl border border-white/15 bg-slate-900/92 px-6 py-5 text-white shadow-2xl max-w-[270px]">
                    <h2 className="text-xl font-extrabold tracking-tight">{copy.pausedTitle}</h2>
                    <p className="mt-1.5 text-xs text-slate-300">{copy.pausedSubtitle}</p>
                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handlePauseToggle}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-4 py-2 text-sm font-semibold text-white transition"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {copy.resumeBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRestart()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 hover:bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 transition"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {copy.restartBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Finished overlay */}
              {game.phase === 'finished' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/58 backdrop-blur-[3px] p-6 text-center">
                  <div className="rounded-2xl border border-white/15 bg-slate-900/94 px-6 py-6 text-white shadow-2xl max-w-[290px]">
                    <div
                      className={`mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full ${
                        game.winner === 'player'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}
                    >
                      <Trophy className="w-6 h-6" />
                    </div>
                    <h2
                      className={`text-2xl font-extrabold tracking-tight ${
                        game.winner === 'player' ? 'text-sky-400' : 'text-rose-400'
                      }`}
                    >
                      {game.winner === 'player' ? copy.winTitle : copy.loseTitle}
                    </h2>
                    <div className="mt-2 text-3xl font-black tabular-nums tracking-wide">
                      <span className="text-sky-400">{game.score.player}</span>
                      <span className="mx-2 text-slate-500">:</span>
                      <span className="text-rose-400">{game.score.ai}</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {game.winner === 'player' ? copy.winSubtitle : copy.loseSubtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRestart()}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Compact live metrics under table */}
            <div className="w-full max-w-[420px] grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800/80 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <Activity className="w-3.5 h-3.5 text-sky-500" />
                  {copy.rallyLabel}
                </span>
                <span className="font-bold tabular-nums text-gray-900 dark:text-gray-100">
                  {game.rallyHits}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-gray-100 dark:bg-gray-800/80 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  {copy.speedLabel}
                </span>
                <span className="font-bold tabular-nums text-gray-900 dark:text-gray-100">
                  {speedDisplay} km/h
                </span>
              </div>
            </div>
          </div>

          {/* Right: Controls, Settings, Session Stats & Help */}
          <div className="space-y-4">
            {/* Controls Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-4 shadow-sm">
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {game.phase === 'ready' ? (
                  <button
                    type="button"
                    onClick={handleStart}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-sm font-semibold text-white transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {copy.startBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    disabled={game.phase !== 'playing' && game.phase !== 'paused'}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-2 text-sm font-semibold text-white transition"
                  >
                    {game.phase === 'paused' ? (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        {copy.resumeBtn}
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4" />
                        {copy.pauseBtn}
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRestart()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 px-3.5 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.restartBtn}
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  aria-pressed={soundEnabled}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    soundEnabled
                      ? 'border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                  title={soundEnabled ? copy.soundOn : copy.soundOff}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span className="sr-only sm:not-sr-only">
                    {soundEnabled ? copy.soundOn : copy.soundOff}
                  </span>
                </button>
              </div>

              {/* Difficulty */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {copy.difficultyLabel}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['easy', copy.diffEasy],
                      ['normal', copy.diffNormal],
                      ['pro', copy.diffPro],
                    ] as const
                  ).map(([val, label]) => {
                    const active = game.difficulty === val
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleDifficultyChange(val)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition ${
                          active
                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Target Score */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {copy.firstToLabel}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {WIN_SCORE_OPTIONS.map((pts) => {
                    const active = game.winScore === pts
                    return (
                      <button
                        key={pts}
                        type="button"
                        onClick={() => handleWinScoreChange(pts)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 py-2 text-xs font-semibold border tabular-nums transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {pts} {copy.pointsUnit}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Session Stats Card (Memory Only) */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Trophy className="w-4 h-4 text-amber-500" />
                {copy.statsTitle}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">
                  <div className="text-gray-500 dark:text-gray-400">{copy.statsMatches}</div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">{stats.matches}</div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">
                  <div className="text-gray-500 dark:text-gray-400">
                    {copy.statsWins} / {copy.statsLosses}
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    <span className="text-emerald-600 dark:text-emerald-400">{stats.wins}</span>
                    <span className="mx-1 text-gray-400">/</span>
                    <span className="text-rose-500">{stats.losses}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">
                  <div className="text-gray-500 dark:text-gray-400">{copy.statsGoals}</div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.goalsFor} / {stats.goalsAgainst}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">
                  <div className="text-gray-500 dark:text-gray-400">{copy.statsBestRally}</div>
                  <div className="mt-0.5 text-base font-bold tabular-nums">
                    {stats.longestRally}
                  </div>
                </div>
                <div className="col-span-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2 flex items-center justify-between">
                  <span className="text-gray-500 dark:text-gray-400">{copy.statsTopSpeed}</span>
                  <span className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {topSpeedDisplay} km/h
                  </span>
                </div>
              </div>
            </div>

            {/* Controls & Tips */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3 text-xs text-gray-600 dark:text-gray-400 shadow-sm">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-sky-500" />
                {copy.controlsTitle}
              </div>
              <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                {copy.controlsItems.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
                  {copy.tipsTitle}
                </div>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  {copy.tipsItems.map((line) => (
                    <li key={line}>{line}</li>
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
