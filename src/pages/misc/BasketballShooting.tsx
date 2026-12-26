import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Clock,
  Flame,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BACKBOARD_MAX_Y,
  BACKBOARD_MIN_Y,
  BACKBOARD_THICKNESS,
  BACKBOARD_X,
  BALL_RADIUS,
  COURT_HEIGHT,
  COURT_WIDTH,
  FIXED_STEP_MS,
  FLOOR_Y,
  MAX_ANGLE_DEG,
  MAX_POWER,
  MIN_ANGLE_DEG,
  MIN_POWER,
  NET_BOTTOM_WIDTH,
  NET_DEPTH,
  RIM_BACK_X,
  RIM_CENTER_X,
  RIM_COLLIDER_RADIUS,
  RIM_FRONT_X,
  RIM_Y,
  THREE_POINT_X,
  computeTrajectoryPreview,
  createGame,
  getAccuracyPercent,
  getStreakMultiplier,
  nudgeAim,
  setAim,
  setGameMode,
  shootBall,
  startGame,
  stepGame,
  togglePause,
  type BasketballEvent,
  type BasketballState,
  type GameMode,
  type ShotQuality,
} from '../../lib/basketballShooting'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
type GuideMode = 'full' | 'short' | 'off'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  size: number
  color: string
}

interface FloatingBanner {
  text: string
  subText?: string
  color: string
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
}

interface SessionStats {
  rounds: number
  bestScore: number
  bestStreak: number
  totalMakes: number
  totalAttempts: number
  totalSwishes: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  timeLabel: string
  streakLabel: string
  bestLabel: string
  modeLabel: string
  modeArcade: string
  modeBlitz: string
  modeThreePt: string
  guideLabel: string
  guideFull: string
  guideShort: string
  guideOff: string
  startBtn: string
  shootBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  soundOn: string
  soundOff: string
  angleLabel: string
  powerLabel: string
  readyTitle: string
  readySubtitle: string
  pausedTitle: string
  pausedSubtitle: string
  roundOverTitle: string
  newBestBadge: string
  dragHint: string
  swishLabel: string
  bankLabel: string
  rimInLabel: string
  missLabel: string
  onFireLabel: string
  twoPtTag: string
  threePtTag: string
  statsHeading: string
  makesLabel: string
  accuracyLabel: string
  swishesLabel: string
  banksLabel: string
  roundsPlayedLabel: string
  bestStreakLabel: string
  controlsHeading: string
  controlsLine1: string
  controlsLine2: string
  controlsLine3: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端本地运行',
    privacyNote: '零网络请求、不上传任何数据；最佳成绩仅保留在当前页面内存中，不写入 localStorage。',
    scoreLabel: '得分',
    timeLabel: '剩余时间',
    streakLabel: '连进',
    bestLabel: '本页最佳',
    modeLabel: '模式',
    modeArcade: '经典 60s',
    modeBlitz: '极速 30s',
    modeThreePt: '三分 60s',
    guideLabel: '辅助线',
    guideFull: '完整',
    guideShort: '简短',
    guideOff: '关闭',
    startBtn: '开始挑战',
    shootBtn: '投篮',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '静音',
    angleLabel: '出手角度',
    powerLabel: '投篮力度',
    readyTitle: '篮球投篮挑战',
    readySubtitle: '在球场任意位置向后拖动瞄准蓄力，松开出手；空心入筐额外 +1，连进最高 ×3 倍率！',
    pausedTitle: '已暂停',
    pausedSubtitle: '点击继续或按 P 键回到比赛',
    roundOverTitle: '时间到！',
    newBestBadge: '新纪录',
    dragHint: '按住向后拖动瞄准蓄力 · 松开投篮',
    swishLabel: '空心!',
    bankLabel: '打板进!',
    rimInLabel: '进球!',
    missLabel: '未进',
    onFireLabel: '火热手感',
    twoPtTag: '2分',
    threePtTag: '3分',
    statsHeading: '本局与会话统计（仅内存）',
    makesLabel: '命中 / 出手',
    accuracyLabel: '命中率',
    swishesLabel: '空心入筐',
    banksLabel: '打板命中',
    roundsPlayedLabel: '完成局数',
    bestStreakLabel: '最高连进',
    controlsHeading: '操作说明与计分规则',
    controlsLine1: '鼠标 / 触屏：在画布上按住并向反方向拖动调节角度与力度，松开即可投篮。',
    controlsLine2: '键盘：↑/↓（W/S）微调角度，←/→（A/D）微调力度，空格/回车投篮，P 暂停，R 重开。',
    controlsLine3: '计分：弧顶内 2 分、三分线外 3 分；空心额外 +1 分；连续命中 3–4 球 ×2，5 球及以上 ×3。',
  },
  'en-US': {
    privacyBadge: '100% Local in Browser',
    privacyNote: 'Zero network requests or uploads. Best score is kept in page memory only (no localStorage).',
    scoreLabel: 'Score',
    timeLabel: 'Time Left',
    streakLabel: 'Streak',
    bestLabel: 'Session Best',
    modeLabel: 'Mode',
    modeArcade: 'Arcade 60s',
    modeBlitz: 'Blitz 30s',
    modeThreePt: '3-Point 60s',
    guideLabel: 'Arc Guide',
    guideFull: 'Full',
    guideShort: 'Short',
    guideOff: 'Off',
    startBtn: 'Start Round',
    shootBtn: 'Shoot',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    soundOn: 'SFX On',
    soundOff: 'Muted',
    angleLabel: 'Launch Angle',
    powerLabel: 'Shot Power',
    readyTitle: 'Basketball Shooting',
    readySubtitle: 'Drag back anywhere on the court to aim and charge your shot, then release to shoot. Swishes earn +1 bonus and streaks scale up to ×3!',
    pausedTitle: 'Paused',
    pausedSubtitle: 'Click Resume or press P to continue',
    roundOverTitle: "Time's Up!",
    newBestBadge: 'New Best',
    dragHint: 'Drag back to aim & charge · Release to shoot',
    swishLabel: 'SWISH!',
    bankLabel: 'BANK!',
    rimInLabel: 'MADE!',
    missLabel: 'MISS',
    onFireLabel: 'ON FIRE',
    twoPtTag: '2PT',
    threePtTag: '3PT',
    statsHeading: 'Round & Session Stats (Memory Only)',
    makesLabel: 'Makes / Attempts',
    accuracyLabel: 'Accuracy',
    swishesLabel: 'Swishes',
    banksLabel: 'Bank Shots',
    roundsPlayedLabel: 'Rounds Played',
    bestStreakLabel: 'Best Streak',
    controlsHeading: 'Controls & Scoring Rules',
    controlsLine1: 'Mouse / Touch: Press and drag back on the court to aim angle & power, release to launch.',
    controlsLine2: 'Keyboard: ↑/↓ (W/S) adjust angle, ←/→ (A/D) adjust power, Space/Enter shoot, P pause, R restart.',
    controlsLine3: 'Scoring: 2 pts inside the arc, 3 pts behind it. Swish adds +1. Streak 3–4 multiplies ×2, 5+ multiplies ×3.',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結・ローカル実行',
    privacyNote: '通信・アップロード一切なし。ハイスコアはページ内メモリのみ保持し、localStorage には保存しません。',
    scoreLabel: 'スコア',
    timeLabel: '残り時間',
    streakLabel: '連続成功',
    bestLabel: '最高記録',
    modeLabel: 'モード',
    modeArcade: 'クラシック 60秒',
    modeBlitz: 'ブリッツ 30秒',
    modeThreePt: '3ポイント 60秒',
    guideLabel: '軌道ガイド',
    guideFull: '全部',
    guideShort: '短縮',
    guideOff: 'オフ',
    startBtn: 'スタート',
    shootBtn: 'シュート',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    soundOn: '効果音ON',
    soundOff: 'ミュート',
    angleLabel: '発射角度',
    powerLabel: 'シュート力',
    readyTitle: 'バスケットボール・シュート',
    readySubtitle: 'コート上で後ろにドラッグして角度と力を合わせ、離してシュート！スウィッシュは+1点、連続成功で最大×3倍！',
    pausedTitle: '一時停止中',
    pausedSubtitle: '「再開」をクリックするか P キーで再開',
    roundOverTitle: 'タイムアップ！',
    newBestBadge: '自己ベスト',
    dragHint: '後ろにドラッグして狙う · 離してシュート',
    swishLabel: 'スウィッシュ!',
    bankLabel: 'バンクイン!',
    rimInLabel: 'ナイス!',
    missLabel: 'ミス',
    onFireLabel: '好調',
    twoPtTag: '2点',
    threePtTag: '3点',
    statsHeading: 'ラウンド＆セッション統計（メモリ内のみ）',
    makesLabel: '成功 / 試投',
    accuracyLabel: '成功率',
    swishesLabel: 'スウィッシュ',
    banksLabel: 'バンクショット',
    roundsPlayedLabel: 'プレイ回数',
    bestStreakLabel: '最多連続',
    controlsHeading: '操作方法とスコア規則',
    controlsLine1: 'マウス／タッチ：コート上で押し込みながら後ろへドラッグして角度と力を調整し、離すと発射。',
    controlsLine2: 'キーボード：↑/↓（W/S）角度、←/→（A/D）力、Space/Enter シュート、P 一時停止、R リセット。',
    controlsLine3: 'スコア：アーク内2点、3Pライン外3点。スウィッシュ+1点。連続3〜4回は×2倍、5回以上は×3倍。',
  },
}

const LOGICAL_WIDTH = 960
const LOGICAL_HEIGHT = 544

function toPxX(mx: number): number {
  return (mx / COURT_WIDTH) * LOGICAL_WIDTH
}

function toPxY(my: number): number {
  // Flip Y so floor (0m) sits cleanly above the bottom margin
  const floorOffset = 46
  const usableH = LOGICAL_HEIGHT - floorOffset - 16
  return LOGICAL_HEIGHT - floorOffset - (my / COURT_HEIGHT) * usableH
}

function toPxScale(m: number): number {
  return (m / COURT_WIDTH) * LOGICAL_WIDTH
}

class SoundSynth {
  private ctx: AudioContext | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public playShoot(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(190, now)
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14)
    gain.gain.setValueAtTime(0.12, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.17)
  }

  public playSwish(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const duration = 0.24
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI)
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(2400, now)
    filter.frequency.exponentialRampToValueAtTime(950, now + duration)
    filter.Q.value = 1.6
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    noise.start(now)
  }

  public playRim(speed = 3): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const vol = Math.min(0.22, 0.06 + speed * 0.025)
    for (const freq of [340, 585]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, now + 0.12)
      gain.gain.setValueAtTime(vol, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.15)
    }
  }

  public playBackboard(speed = 3): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(145, now)
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.11)
    gain.gain.setValueAtTime(Math.min(0.22, 0.07 + speed * 0.022), now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.13)
  }

  public playFloor(speed = 3): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(118, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.1)
    gain.gain.setValueAtTime(Math.min(0.18, 0.04 + speed * 0.018), now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  public playScore(streak: number): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const base = 523.25 * Math.pow(1.06, Math.min(streak - 1, 6))
    ;[base, base * 1.25, base * 1.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      const t = now + idx * 0.055
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.09, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.24)
    })
  }

  public playBuzzer(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(155, now)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    gain.gain.setValueAtTime(0.13, now)
    gain.gain.setValueAtTime(0.13, now + 0.35)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.6)
  }
}

export default function BasketballShooting() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [gameState, setGameState] = useState<BasketballState>(() => createGame('arcade'))
  const [guideMode, setGuideMode] = useState<GuideMode>('full')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [isNewBest, setIsNewBest] = useState(false)
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    rounds: 0,
    bestScore: 0,
    bestStreak: 0,
    totalMakes: 0,
    totalAttempts: 0,
    totalSwishes: 0,
  })

  const stateRef = useRef<BasketballState>(gameState)
  const guideModeRef = useRef<GuideMode>(guideMode)
  const soundEnabledRef = useRef<boolean>(soundEnabled)
  const copyRef = useRef<CopyPack>(copy)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const synthRef = useRef<SoundSynth | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const bannersRef = useRef<FloatingBanner[]>([])
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; curX: number; curY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
  })
  const prevPhaseRef = useRef<BasketballState['phase']>('ready')

  useEffect(() => {
    stateRef.current = gameState
  }, [gameState])

  useEffect(() => {
    guideModeRef.current = guideMode
  }, [guideMode])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    copyRef.current = copy
  }, [copy])

  const getSynth = useCallback((): SoundSynth => {
    if (!synthRef.current) synthRef.current = new SoundSynth()
    return synthRef.current
  }, [])

  const spawnBurst = useCallback((xM: number, yM: number, color: string, count: number) => {
    const px = toPxX(xM)
    const py = toPxY(yM)
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
      const spd = 70 + Math.random() * 190
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        lifeMs: 0,
        maxLifeMs: 500 + Math.random() * 350,
        size: 2.5 + Math.random() * 3.5,
        color,
      })
    }
  }, [])

  const pushBanner = useCallback((text: string, subText: string | undefined, color: string, xM: number, yM: number) => {
    bannersRef.current.push({
      text,
      subText,
      color,
      x: toPxX(xM),
      y: toPxY(yM),
      lifeMs: 0,
      maxLifeMs: 1200,
    })
  }, [])

  const handleEvents = useCallback(
    (events: BasketballEvent[]) => {
      const c = copyRef.current
      const sfx = soundEnabledRef.current ? getSynth() : null
      for (const ev of events) {
        if (ev.type === 'shoot') {
          sfx?.playShoot()
        } else if (ev.type === 'rim_hit') {
          sfx?.playRim(ev.speed)
          spawnBurst(ev.x, ev.y, '#fb923c', 5)
        } else if (ev.type === 'backboard_hit') {
          sfx?.playBackboard(ev.speed)
          spawnBurst(ev.x, ev.y, '#e2e8f0', 4)
        } else if (ev.type === 'floor_bounce') {
          sfx?.playFloor(ev.speed)
        } else if (ev.type === 'net_swish') {
          sfx?.playSwish()
        } else if (ev.type === 'score') {
          const streak = ev.streak ?? 1
          sfx?.playScore(streak)
          const quality: ShotQuality = ev.quality ?? 'rim_in'
          const label =
            quality === 'swish'
              ? c.swishLabel
              : quality === 'bank'
                ? c.bankLabel
                : c.rimInLabel
          const ptsText = `+${ev.points ?? 2}`
          const sub =
            (ev.multiplier ?? 1) > 1
              ? `${ptsText} · ×${ev.multiplier}`
              : ev.isThreePointer
                ? `${c.threePtTag} ${ptsText}`
                : ptsText
          const bannerColor = quality === 'swish' ? '#fde047' : '#4ade80'
          pushBanner(label, sub, bannerColor, ev.x - 0.15, ev.y + 0.55)
          spawnBurst(
            ev.x,
            ev.y - 0.12,
            quality === 'swish' ? '#facc15' : '#fb923c',
            quality === 'swish' ? 22 : 14
          )
          if (streak >= 3) {
            spawnBurst(ev.x, ev.y + 0.1, '#ef4444', 10)
          }
        } else if (ev.type === 'miss') {
          pushBanner(c.missLabel, undefined, '#94a3b8', RIM_CENTER_X - 0.25, RIM_Y + 0.35)
        } else if (ev.type === 'round_over') {
          sfx?.playBuzzer()
        }
      }
    },
    [getSynth, pushBanner, spawnBurst]
  )

  // Commit round completion stats (in-memory only)
  useEffect(() => {
    if (prevPhaseRef.current !== 'round_over' && gameState.phase === 'round_over') {
      setSessionStats((prev) => {
        const beatBest = gameState.score > prev.bestScore && gameState.score > 0
        setIsNewBest(beatBest)
        return {
          rounds: prev.rounds + 1,
          bestScore: Math.max(prev.bestScore, gameState.score),
          bestStreak: Math.max(prev.bestStreak, gameState.bestStreak),
          totalMakes: prev.totalMakes + gameState.makes,
          totalAttempts: prev.totalAttempts + gameState.attempts,
          totalSwishes: prev.totalSwishes + gameState.swishes,
        }
      })
    }
    prevPhaseRef.current = gameState.phase
  }, [gameState.phase, gameState.score, gameState.bestStreak, gameState.makes, gameState.attempts, gameState.swishes])

  const drawFrame = useCallback((ctx: CanvasRenderingContext2D, s: BasketballState) => {
    const w = LOGICAL_WIDTH
    const h = LOGICAL_HEIGHT
    const floorPy = toPxY(FLOOR_Y)
    const rimShakePx = Math.sin(performance.now() * 0.08) * s.rimShake * 3.5

    // 1. Arena backdrop
    const wallGrad = ctx.createLinearGradient(0, 0, 0, floorPy)
    wallGrad.addColorStop(0, '#0f172a')
    wallGrad.addColorStop(0.58, '#1e293b')
    wallGrad.addColorStop(1, '#263449')
    ctx.fillStyle = wallGrad
    ctx.fillRect(0, 0, w, floorPy)

    // Stadium rafters & subtle spotlight beams
    ctx.save()
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)'
    ctx.lineWidth = 2
    for (let rx = 80; rx < w; rx += 160) {
      ctx.beginPath()
      ctx.moveTo(rx, 0)
      ctx.lineTo(rx - 40, 120)
      ctx.stroke()

      const beam = ctx.createLinearGradient(rx, 0, rx, floorPy)
      beam.addColorStop(0, 'rgba(254, 243, 199, 0.08)')
      beam.addColorStop(0.75, 'rgba(254, 243, 199, 0.015)')
      beam.addColorStop(1, 'rgba(254, 243, 199, 0)')
      ctx.fillStyle = beam
      ctx.beginPath()
      ctx.moveTo(rx - 22, 0)
      ctx.lineTo(rx + 22, 0)
      ctx.lineTo(rx + 125, floorPy)
      ctx.lineTo(rx - 125, floorPy)
      ctx.closePath()
      ctx.fill()
    }

    // Subtle crowd bleachers silhouette band
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
    ctx.fillRect(0, floorPy - 96, w, 96)
    for (let row = 0; row < 3; row++) {
      const ry = floorPy - 86 + row * 24
      ctx.fillStyle = `rgba(30, 41, 59, ${0.45 + row * 0.12})`
      ctx.fillRect(0, ry, w, 10)
    }
    ctx.restore()

    // 2. Hardwood floor
    const floorGrad = ctx.createLinearGradient(0, floorPy, 0, h)
    floorGrad.addColorStop(0, '#c68b52')
    floorGrad.addColorStop(0.18, '#b97b42')
    floorGrad.addColorStop(1, '#7c4c24')
    ctx.fillStyle = floorGrad
    ctx.fillRect(0, floorPy, w, h - floorPy)

    // Subtle wood plank seams
    ctx.strokeStyle = 'rgba(67, 35, 13, 0.22)'
    ctx.lineWidth = 1
    for (let px = 0; px < w; px += 48) {
      ctx.beginPath()
      ctx.moveTo(px, floorPy)
      ctx.lineTo(px - 22, h)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255, 245, 220, 0.28)'
    ctx.fillRect(0, floorPy, w, 3)

    // 3-point line marker on floor
    const threePtPx = toPxX(THREE_POINT_X)
    ctx.save()
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)'
    ctx.fillRect(0, floorPy + 2, threePtPx, 5)
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(threePtPx, floorPy)
    ctx.lineTo(threePtPx - 14, floorPy + 34)
    ctx.stroke()

    ctx.font = 'bold 11px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#fef08a'
    ctx.textAlign = 'right'
    ctx.fillText('3PT LINE', threePtPx - 8, floorPy + 24)
    ctx.restore()

    // 3. Stanchion & hoop support pole
    const bbX = toPxX(BACKBOARD_X)
    const bbTop = toPxY(BACKBOARD_MAX_Y)
    const bbBot = toPxY(BACKBOARD_MIN_Y)
    const bbThick = Math.max(5, toPxScale(BACKBOARD_THICKNESS))
    const poleX = bbX + 46

    ctx.save()
    ctx.fillStyle = '#334155'
    ctx.fillRect(poleX, bbTop + 42, 16, floorPy - (bbTop + 42))
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(poleX - 8, floorPy - 58, 32, 58)
    // Padding accent stripe
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(poleX - 6, floorPy - 48, 28, 36)
    // Support arm connecting pole to backboard
    ctx.fillStyle = '#475569'
    ctx.fillRect(bbX + bbThick, bbTop + 44, poleX - (bbX + bbThick) + 6, 12)
    ctx.fillRect(bbX + bbThick, bbBot - 36, poleX - (bbX + bbThick) + 6, 8)
    ctx.restore()

    // 4. Glass backboard
    ctx.save()
    ctx.fillStyle = 'rgba(226, 232, 240, 0.34)'
    ctx.fillRect(bbX, bbTop, bbThick + 4, bbBot - bbTop)
    ctx.strokeStyle = '#f8fafc'
    ctx.lineWidth = 2.5
    ctx.strokeRect(bbX, bbTop, bbThick + 4, bbBot - bbTop)
    // Red target square indicator
    const sqY = toPxY(RIM_Y + 0.48)
    const sqBot = toPxY(RIM_Y)
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(bbX - 1, sqY, 4.5, sqBot - sqY)
    // Gloss line
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.fillRect(bbX + 1, bbTop + 4, 2, (bbBot - bbTop) * 0.55)
    ctx.restore()

    // 5. Shooter spot floor marker & distance badge
    const spotPxX = toPxX(s.spot.x)
    const spotColor = s.spot.isThreePointer ? '#facc15' : '#38bdf8'
    ctx.save()
    ctx.fillStyle = spotColor
    ctx.globalAlpha = 0.25
    ctx.beginPath()
    ctx.ellipse(spotPxX, floorPy + 4, 26, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 0.9
    ctx.strokeStyle = spotColor
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(spotPxX, floorPy + 4, 20, 4.5, 0, 0, Math.PI * 2)
    ctx.stroke()

    // Subtle shooter silhouette standing at the spot
    const headY = toPxY(1.80)
    const shoulderY = toPxY(1.52)
    const hipY = toPxY(0.95)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)'
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)'
    ctx.lineWidth = 1.5
    // Legs
    ctx.beginPath()
    ctx.moveTo(spotPxX - 10, floorPy)
    ctx.lineTo(spotPxX - 5, hipY)
    ctx.lineTo(spotPxX + 5, hipY)
    ctx.lineTo(spotPxX + 12, floorPy)
    ctx.lineTo(spotPxX + 5, floorPy)
    ctx.lineTo(spotPxX, hipY + 12)
    ctx.lineTo(spotPxX - 4, floorPy)
    ctx.closePath()
    ctx.fill()
    // Torso
    ctx.beginPath()
    ctx.roundRect(spotPxX - 10, shoulderY, 20, hipY - shoulderY + 4, 6)
    ctx.fill()
    // Head
    ctx.beginPath()
    ctx.arc(spotPxX, headY, 9.5, 0, Math.PI * 2)
    ctx.fill()
    // Shooting arm raised toward release point
    const relPxX = toPxX(s.spot.x)
    const relPxY = toPxY(s.spot.y)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(spotPxX + 6, shoulderY + 6)
    ctx.lineTo(relPxX - 2, relPxY + 6)
    ctx.stroke()

    // Distance pill below feet
    const tag = `${s.spot.isThreePointer ? copyRef.current.threePtTag : copyRef.current.twoPtTag} · ${s.spot.distanceM.toFixed(1)}m`
    ctx.font = 'bold 11px Inter, system-ui, sans-serif'
    const pillW = Math.max(74, ctx.measureText(tag).width + 16)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'
    ctx.beginPath()
    ctx.roundRect(spotPxX - pillW / 2, floorPy + 15, pillW, 20, 10)
    ctx.fill()
    ctx.strokeStyle = spotColor
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = spotColor
    ctx.textAlign = 'center'
    ctx.fillText(tag, spotPxX, floorPy + 29)
    ctx.restore()

    // 6. Trajectory preview dots while aiming
    const gMode = guideModeRef.current
    if (s.phase === 'aiming' && gMode !== 'off') {
      const count = gMode === 'full' ? 22 : 9
      const dtS = gMode === 'full' ? 0.058 : 0.048
      const pts = computeTrajectoryPreview(s.spot.x, s.spot.y, s.aimAngleDeg, s.aimPower, count, dtS)
      pts.forEach((p, idx) => {
        const px = toPxX(p.x)
        const py = toPxY(p.y)
        const alpha = (1 - idx / (pts.length + 2)) * (dragRef.current.active ? 0.92 : 0.62)
        const radius = Math.max(2.2, 4.6 - idx * 0.1)
        ctx.save()
        ctx.fillStyle = s.streak >= 3 ? `rgba(251, 146, 60, ${alpha})` : `rgba(253, 224, 71, ${alpha})`
        ctx.beginPath()
        ctx.arc(px, py, radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })
    }

    // 7. Back half of Rim + Back Net strands (drawn BEFORE ball for depth!)
    const rimFrontPx = toPxX(RIM_FRONT_X)
    const rimBackPx = toPxX(RIM_BACK_X)
    const rimPy = toPxY(RIM_Y) + rimShakePx
    const rimCenterPx = toPxX(RIM_CENTER_X)
    const netBotPy = toPxY(RIM_Y - NET_DEPTH) + rimShakePx
    const netBotHalfW = toPxScale(NET_BOTTOM_WIDTH) / 2
    const swayPx = s.netSway * 26

    // Rim bracket connector
    ctx.fillStyle = '#ea580c'
    ctx.fillRect(rimBackPx, rimPy - 3, bbX - rimBackPx + 1, 6)

    // Back rim bar
    ctx.strokeStyle = '#c2410c'
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(rimFrontPx, rimPy - 1)
    ctx.lineTo(rimBackPx, rimPy - 1)
    ctx.stroke()

    // Back net strands
    const strands = 6
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)'
    ctx.lineWidth = 1.4
    for (let i = 0; i <= strands; i++) {
      const t = i / strands
      const topX = rimFrontPx + (rimBackPx - rimFrontPx) * t
      const botX = rimCenterPx - netBotHalfW + netBotHalfW * 2 * t + swayPx
      ctx.beginPath()
      ctx.moveTo(topX, rimPy)
      ctx.quadraticCurveTo(topX * 0.4 + botX * 0.6 + swayPx * 0.35, (rimPy + netBotPy) / 2, botX, netBotPy)
      ctx.stroke()
    }

    // 8. Ball floor shadow
    const ballPxX = toPxX(s.ball.x)
    const ballPxY = toPxY(s.ball.y)
    const ballPxR = Math.max(10, toPxScale(BALL_RADIUS))
    const heightRatio = Math.max(0.2, 1 - s.ball.y / 6.2)
    ctx.save()
    ctx.fillStyle = `rgba(15, 23, 42, ${0.38 * heightRatio})`
    ctx.beginPath()
    ctx.ellipse(ballPxX, floorPy + 3, ballPxR * (1.25 * heightRatio), ballPxR * 0.28 * heightRatio, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // 9. Motion trail behind flying ball
    if (s.ball.trail.length > 1) {
      const onFire = s.streak >= 3
      for (let i = 1; i < s.ball.trail.length; i++) {
        const p0 = s.ball.trail[i - 1]
        const p1 = s.ball.trail[i]
        const frac = i / s.ball.trail.length
        ctx.save()
        ctx.strokeStyle = onFire
          ? `rgba(251, 146, 60, ${frac * 0.68})`
          : `rgba(254, 215, 170, ${frac * 0.45})`
        ctx.lineWidth = ballPxR * 1.15 * frac
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(toPxX(p0.x), toPxY(p0.y))
        ctx.lineTo(toPxX(p1.x), toPxY(p1.y))
        ctx.stroke()
        ctx.restore()
      }
    }

    // 10. Rotating basketball
    ctx.save()
    ctx.translate(ballPxX, ballPxY)
    if (s.streak >= 3 && s.phase === 'flying') {
      const aura = ctx.createRadialGradient(0, 0, ballPxR * 0.4, 0, 0, ballPxR * 1.75)
      aura.addColorStop(0, 'rgba(251, 146, 60, 0.5)')
      aura.addColorStop(1, 'rgba(239, 68, 68, 0)')
      ctx.fillStyle = aura
      ctx.beginPath()
      ctx.arc(0, 0, ballPxR * 1.75, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.rotate(-s.ball.angle)
    const ballGrad = ctx.createRadialGradient(-ballPxR * 0.35, -ballPxR * 0.35, ballPxR * 0.12, 0, 0, ballPxR)
    ballGrad.addColorStop(0, '#fdba74')
    ballGrad.addColorStop(0.35, '#f97316')
    ballGrad.addColorStop(0.85, '#c2410c')
    ballGrad.addColorStop(1, '#7c2d12')
    ctx.fillStyle = ballGrad
    ctx.beginPath()
    ctx.arc(0, 0, ballPxR, 0, Math.PI * 2)
    ctx.fill()

    // Classic basketball seams
    ctx.strokeStyle = 'rgba(30, 15, 5, 0.72)'
    ctx.lineWidth = Math.max(1.2, ballPxR * 0.1)
    ctx.beginPath()
    ctx.moveTo(-ballPxR, 0)
    ctx.lineTo(ballPxR, 0)
    ctx.moveTo(0, -ballPxR)
    ctx.lineTo(0, ballPxR)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(-ballPxR * 0.86, 0, ballPxR * 0.76, -Math.PI * 0.36, Math.PI * 0.36)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ballPxR * 0.86, 0, ballPxR * 0.76, Math.PI * 0.64, Math.PI * 1.36)
    ctx.stroke()

    // Subtle crisp outline
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.55)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(0, 0, ballPxR, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // 11. Front Net diamond mesh & Front Rim lip (drawn IN FRONT of ball!)
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'
    ctx.lineWidth = 1.6
    const rows = 4
    const getNode = (col: number, row: number): [number, number] => {
      const f = row / rows
      const halfW = ((rimBackPx - rimFrontPx) / 2) * (1 - f) + netBotHalfW * f
      const center = rimCenterPx + swayPx * Math.pow(f, 1.35)
      const x = center - halfW + ((halfW * 2) / strands) * col
      const y = rimPy + (netBotPy - rimPy) * f
      return [x, y]
    }
    for (let r = 0; r < rows; r++) {
      for (let cIdx = 0; cIdx < strands; cIdx++) {
        const [x0, y0] = getNode(cIdx, r)
        const [x1, y1] = getNode(cIdx + 1, r + 1)
        const [x2, y2] = getNode(cIdx + 1, r)
        const [x3, y3] = getNode(cIdx, r + 1)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.moveTo(x2, y2)
        ctx.lineTo(x3, y3)
        ctx.stroke()
      }
    }

    // Front orange rim highlight + end cap circles
    ctx.strokeStyle = '#fb923c'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(rimFrontPx, rimPy + 1.5)
    ctx.lineTo(rimBackPx, rimPy + 1.5)
    ctx.stroke()
    ctx.strokeStyle = '#f97316'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(rimFrontPx, rimPy + 1.5)
    ctx.lineTo(rimBackPx, rimPy + 1.5)
    ctx.stroke()

    const rimCapR = Math.max(3.5, toPxScale(RIM_COLLIDER_RADIUS) * 1.45)
    ctx.fillStyle = '#ea580c'
    ctx.beginPath()
    ctx.arc(rimFrontPx, rimPy, rimCapR, 0, Math.PI * 2)
    ctx.arc(rimBackPx, rimPy, rimCapR, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // 12. Drag slingshot vector overlay when dragging
    if (dragRef.current.active && s.phase === 'aiming') {
      const { startX, startY, curX, curY } = dragRef.current
      ctx.save()
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)'
      ctx.setLineDash([5, 4])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.lineTo(curX, curY)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.arc(startX, startY, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f97316'
      ctx.beginPath()
      ctx.arc(curX, curY, 7, 0, Math.PI * 2)
      ctx.fill()

      // Angle & power chip near ball
      const chipText = `${Math.round(s.aimAngleDeg)}° · ${Math.round(s.aimPower * 100)}%`
      ctx.font = 'bold 12px Inter, system-ui, sans-serif'
      const cw = ctx.measureText(chipText).width + 16
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
      ctx.beginPath()
      ctx.roundRect(ballPxX - cw / 2, ballPxY - ballPxR - 32, cw, 22, 11)
      ctx.fill()
      ctx.fillStyle = '#fef08a'
      ctx.textAlign = 'center'
      ctx.fillText(chipText, ballPxX, ballPxY - ballPxR - 17)
      ctx.restore()
    } else if (s.phase === 'aiming') {
      ctx.save()
      ctx.font = '500 12px Inter, system-ui, sans-serif'
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)'
      ctx.textAlign = 'center'
      ctx.fillText(copyRef.current.dragHint, w / 2, h - 10)
      ctx.restore()
    }

    // 13. Particles
    for (const p of particlesRef.current) {
      const alpha = Math.max(0, 1 - p.lifeMs / p.maxLifeMs)
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // 14. Floating shot banners
    for (const b of bannersRef.current) {
      const prog = b.lifeMs / b.maxLifeMs
      const alpha = prog < 0.75 ? 1 : Math.max(0, 1 - (prog - 0.75) / 0.25)
      const rise = prog * 36
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.textAlign = 'center'
      ctx.font = '900 26px Inter, system-ui, sans-serif'
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)'
      ctx.lineWidth = 5
      ctx.strokeText(b.text, b.x, b.y - rise)
      ctx.fillStyle = b.color
      ctx.fillText(b.text, b.x, b.y - rise)
      if (b.subText) {
        ctx.font = 'bold 16px Inter, system-ui, sans-serif'
        ctx.strokeText(b.subText, b.x, b.y - rise + 22)
        ctx.fillStyle = '#f8fafc'
        ctx.fillText(b.subText, b.x, b.y - rise + 22)
      }
      ctx.restore()
    }
  }, [])

  // Main requestAnimationFrame loop with fixed-timestep accumulator
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const rawDt = Math.min(80, Math.max(0, now - lastTime))
      lastTime = now

      // Advance particle & banner VFX
      const dtS = rawDt / 1000
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dtS,
          y: p.y + p.vy * dtS,
          vy: p.vy + 260 * dtS,
          lifeMs: p.lifeMs + rawDt,
        }))
        .filter((p) => p.lifeMs < p.maxLifeMs)

      bannersRef.current = bannersRef.current
        .map((b) => ({ ...b, lifeMs: b.lifeMs + rawDt }))
        .filter((b) => b.lifeMs < b.maxLifeMs)

      // Advance game physics
      const cur = stateRef.current
      if (!cur.paused && (cur.phase === 'aiming' || cur.phase === 'flying')) {
        accumulator += rawDt
        let stepped = cur
        const collectedEvents: BasketballEvent[] = []
        let ticks = 0
        while (accumulator >= FIXED_STEP_MS && ticks < 5) {
          const res = stepGame(stepped, FIXED_STEP_MS)
          stepped = res.state
          if (res.events.length > 0) collectedEvents.push(...res.events)
          accumulator -= FIXED_STEP_MS
          ticks += 1
        }
        if (stepped !== cur) {
          stateRef.current = stepped
          setGameState(stepped)
        }
        if (collectedEvents.length > 0) {
          handleEvents(collectedEvents)
        }
      } else {
        accumulator = 0
      }

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const targetW = Math.round(LOGICAL_WIDTH * dpr)
        const targetH = Math.round(LOGICAL_HEIGHT * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawFrame(ctx, stateRef.current)
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [drawFrame, handleEvents])

  const getLogicalPointerPos = (e: ReactPointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    }
  }

  const updateAimFromDrag = useCallback((startX: number, startY: number, curX: number, curY: number) => {
    const dx = startX - curX
    const dy = curY - startY // pulling DOWN raises launch angle
    const dist = Math.hypot(dx, dy)
    if (dist < 10) return

    // Clamped angle in [MIN_ANGLE_DEG, MAX_ANGLE_DEG]
    const rawAngle = (Math.atan2(Math.max(8, dy), Math.max(8, dx)) * 180) / Math.PI
    const clampedAngle = Math.max(MIN_ANGLE_DEG, Math.min(MAX_ANGLE_DEG, rawAngle))
    const powerRatio = Math.min(1, dist / 210)
    const clampedPower = MIN_POWER + powerRatio * (MAX_POWER - MIN_POWER)

    setGameState((prev) => {
      const next = setAim(prev, clampedAngle, clampedPower)
      stateRef.current = next
      return next
    })
  }, [])

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming' || cur.paused) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const pos = getLogicalPointerPos(e)
    dragRef.current = {
      active: true,
      startX: pos.x,
      startY: pos.y,
      curX: pos.x,
      curY: pos.y,
    }
    setIsDragging(true)
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return
    const pos = getLogicalPointerPos(e)
    dragRef.current.curX = pos.x
    dragRef.current.curY = pos.y
    updateAimFromDrag(dragRef.current.startX, dragRef.current.startY, pos.x, pos.y)
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return
    const { startX, startY, curX, curY } = dragRef.current
    dragRef.current.active = false
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    const dist = Math.hypot(startX - curX, curY - startY)
    if (dist >= 16) {
      handleShoot()
    }
  }

  const handleStart = useCallback(() => {
    particlesRef.current = []
    bannersRef.current = []
    setIsNewBest(false)
    const next = startGame(createGame(stateRef.current.mode))
    stateRef.current = next
    setGameState(next)
  }, [])

  const handleShoot = useCallback(() => {
    setGameState((prev) => {
      const next = shootBall(prev)
      if (next !== prev) {
        stateRef.current = next
        if (soundEnabledRef.current) getSynth().playShoot()
      }
      return next
    })
  }, [getSynth])

  const handleModeChange = useCallback((mode: GameMode) => {
    particlesRef.current = []
    bannersRef.current = []
    setIsNewBest(false)
    const next = setGameMode(stateRef.current, mode)
    stateRef.current = next
    setGameState(next)
  }, [])

  const handlePauseToggle = useCallback(() => {
    setGameState((prev) => {
      const next = togglePause(prev)
      stateRef.current = next
      return next
    })
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return
      }
      const cur = stateRef.current
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        setGameState((prev) => {
          const next = nudgeAim(prev, 1.5, 0)
          stateRef.current = next
          return next
        })
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault()
        setGameState((prev) => {
          const next = nudgeAim(prev, -1.5, 0)
          stateRef.current = next
          return next
        })
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        setGameState((prev) => {
          const next = nudgeAim(prev, 0, 0.025)
          stateRef.current = next
          return next
        })
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setGameState((prev) => {
          const next = nudgeAim(prev, 0, -0.025)
          stateRef.current = next
          return next
        })
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (cur.phase === 'ready' || cur.phase === 'round_over') {
          handleStart()
        } else if (cur.phase === 'aiming' && !cur.paused) {
          handleShoot()
        }
      } else if (e.key === 'p' || e.key === 'P') {
        if (cur.phase === 'aiming' || cur.phase === 'flying') {
          handlePauseToggle()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        handleStart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handlePauseToggle, handleShoot, handleStart])

  const timeSec = Math.ceil(gameState.remainingMs / 1000)
  const multiplier = getStreakMultiplier(gameState.streak)
  const accuracy = getAccuracyPercent(gameState)
  const displayedBest = Math.max(sessionStats.bestScore, gameState.score)

  const modeOptions: { id: GameMode; label: string }[] = [
    { id: 'arcade', label: copy.modeArcade },
    { id: 'blitz', label: copy.modeBlitz },
    { id: 'three_point', label: copy.modeThreePt },
  ]

  const guideOptions: { id: GuideMode; label: string }[] = [
    { id: 'full', label: copy.guideFull },
    { id: 'short', label: copy.guideShort },
    { id: 'off', label: copy.guideOff },
  ]

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy banner */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Top HUD & controls bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</p>
              <p className="text-2xl font-black tabular-nums text-gray-900 dark:text-white">{gameState.score}</p>
            </div>
            <Trophy className="w-6 h-6 text-amber-500" />
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.timeLabel}</p>
              <p
                className={`text-2xl font-black tabular-nums ${
                  timeSec <= 5 && gameState.phase !== 'ready'
                    ? 'text-rose-500 animate-pulse'
                    : timeSec <= 10 && gameState.phase !== 'ready'
                      ? 'text-amber-500'
                      : 'text-gray-900 dark:text-white'
                }`}
              >
                {timeSec}s
              </p>
            </div>
            <Clock className="w-6 h-6 text-sky-500" />
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.streakLabel}</p>
              <div className="flex items-baseline gap-1.5">
                <p className="text-2xl font-black tabular-nums text-gray-900 dark:text-white">{gameState.streak}</p>
                {multiplier > 1 && (
                  <span className="rounded-full bg-orange-500/15 px-1.5 py-0.5 text-xs font-bold text-orange-600 dark:text-orange-400">
                    ×{multiplier}
                  </span>
                )}
              </div>
            </div>
            <Flame className={`w-6 h-6 ${gameState.streak >= 3 ? 'text-orange-500' : 'text-gray-400'}`} />
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.bestLabel}</p>
              <p className="text-2xl font-black tabular-nums text-gray-900 dark:text-white">{displayedBest}</p>
            </div>
            <Sparkles className="w-6 h-6 text-violet-500" />
          </div>
        </div>

        {/* Mode & options toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">{copy.modeLabel}</span>
            {modeOptions.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  gameState.mode === m.id
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{copy.guideLabel}</span>
            {guideOptions.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGuideMode(g.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  guideMode === g.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {g.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              title={soundEnabled ? copy.soundOn : copy.soundOff}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>

            {(gameState.phase === 'aiming' || gameState.phase === 'flying') && (
              <button
                type="button"
                onClick={handlePauseToggle}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                {gameState.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {gameState.paused ? copy.resumeBtn : copy.pauseBtn}
              </button>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {copy.restartBtn}
            </button>
          </div>
        </div>

        {/* Canvas arena */}
        <div className="relative overflow-hidden rounded-2xl border border-gray-300 dark:border-gray-700 bg-slate-950 shadow-xl select-none">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`w-full h-auto block touch-none ${
              gameState.phase === 'aiming' && !gameState.paused
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
            style={{ aspectRatio: `${LOGICAL_WIDTH} / ${LOGICAL_HEIGHT}` }}
          />

          {/* Ready overlay */}
          {gameState.phase === 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-6 text-center">
              <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900/90 p-6 shadow-2xl">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-400">
                  <Target className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-black text-white">{copy.readyTitle}</h2>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{copy.readySubtitle}</p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  {copy.startBtn}
                </button>
              </div>
            </div>
          )}

          {/* Paused overlay */}
          {gameState.paused && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-6 text-center">
              <div className="rounded-2xl border border-white/15 bg-slate-900/90 px-8 py-6 shadow-2xl">
                <h2 className="text-2xl font-black text-white">{copy.pausedTitle}</h2>
                <p className="mt-1.5 text-sm text-slate-300">{copy.pausedSubtitle}</p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-5 py-2 text-sm font-bold text-white transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    {copy.resumeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 px-4 py-2 text-sm font-semibold text-white transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {copy.restartBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Round Over overlay */}
          {gameState.phase === 'round_over' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-[3px] p-6 text-center">
              <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-2xl font-black text-white">{copy.roundOverTitle}</h2>
                  {isNewBest && (
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
                      {copy.newBestBadge}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-5xl font-black text-orange-400 tabular-nums">{gameState.score}</p>

                <div className="mt-5 grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-800/80 p-2.5">
                    <p className="text-slate-400">{copy.makesLabel}</p>
                    <p className="mt-0.5 text-base font-bold text-white tabular-nums">
                      {gameState.makes}/{gameState.attempts}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-2.5">
                    <p className="text-slate-400">{copy.accuracyLabel}</p>
                    <p className="mt-0.5 text-base font-bold text-emerald-400 tabular-nums">{accuracy}%</p>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-2.5">
                    <p className="text-slate-400">{copy.bestStreakLabel}</p>
                    <p className="mt-0.5 text-base font-bold text-amber-300 tabular-nums">{gameState.bestStreak}</p>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-800/60 p-2">
                    <span className="text-slate-400">{copy.swishesLabel}: </span>
                    <span className="font-bold text-yellow-300 tabular-nums">{gameState.swishes}</span>
                  </div>
                  <div className="rounded-xl bg-slate-800/60 p-2">
                    <span className="text-slate-400">{copy.banksLabel}: </span>
                    <span className="font-bold text-sky-300 tabular-nums">{gameState.bankShots}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.playAgainBtn}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Precision Aim Controls (also great for keyboard/accessibility) */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-4 items-center">
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300">
                <span>{copy.angleLabel}</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {Math.round(gameState.aimAngleDeg)}°
                </span>
              </div>
              <input
                type="range"
                min={MIN_ANGLE_DEG}
                max={MAX_ANGLE_DEG}
                step={0.5}
                value={gameState.aimAngleDeg}
                onChange={(e) => {
                  const angle = Number(e.target.value)
                  setGameState((prev) => {
                    const next = setAim(prev, angle, prev.aimPower)
                    stateRef.current = next
                    return next
                  })
                }}
                className="w-full accent-orange-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300">
                <span>{copy.powerLabel}</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {Math.round(gameState.aimPower * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={MIN_POWER}
                max={MAX_POWER}
                step={0.01}
                value={gameState.aimPower}
                onChange={(e) => {
                  const power = Number(e.target.value)
                  setGameState((prev) => {
                    const next = setAim(prev, prev.aimAngleDeg, power)
                    stateRef.current = next
                    return next
                  })
                }}
                className="w-full accent-orange-500"
              />
            </label>

            <button
              type="button"
              disabled={gameState.phase !== 'aiming' || gameState.paused}
              onClick={handleShoot}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-500 px-6 py-2.5 text-sm font-bold text-white transition-colors"
            >
              <Target className="w-4 h-4" />
              {copy.shootBtn}
            </button>
          </div>
        </div>

        {/* Session stats & controls guide */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              {copy.statsHeading}
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.makesLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-gray-900 dark:text-white">
                  {gameState.makes}/{gameState.attempts}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.accuracyLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {accuracy}%
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.swishesLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {gameState.swishes}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.banksLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-sky-600 dark:text-sky-400">
                  {gameState.bankShots}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.roundsPlayedLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-gray-900 dark:text-white">
                  {sessionStats.rounds}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.bestStreakLabel}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-orange-600 dark:text-orange-400">
                  {Math.max(sessionStats.bestStreak, gameState.bestStreak)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-sky-500" />
              {copy.controlsHeading}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              <li>{copy.controlsLine1}</li>
              <li>{copy.controlsLine2}</li>
              <li>{copy.controlsLine3}</li>
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
