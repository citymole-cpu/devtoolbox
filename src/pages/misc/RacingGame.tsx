import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  Clock,
  Flame,
  Gauge,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_CONFIGS,
  FIXED_STEP_MS,
  MAX_PLAYER_X,
  MODE_CONFIGS,
  ROAD_HALF_WIDTH,
  computeHorizonOffset,
  createRacingGame,
  getRacingGrade,
  getSpeedKmh,
  resetRacingGame,
  setRacingDifficulty,
  setRacingMode,
  startRacingGame,
  stepRacingGame,
  togglePauseRacingGame,
  type RacingDifficulty,
  type RacingEvent,
  type RacingGameState,
  type RacingMode,
  type TrafficCar,
} from '../../lib/racingGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface FloatingText {
  id: number
  text: string
  color: string
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
}

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  lifeMs: number
  maxLifeMs: number
}

interface SessionStats {
  runs: number
  bestScore: number
  bestDistanceM: number
  bestSpeedKmh: number
  totalOvertakes: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modeClassic: string
  modeEndless: string
  modeTimeAttack: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  diffHard: string
  startBtn: string
  restartBtn: string
  pauseBtn: string
  resumeBtn: string
  playAgainBtn: string
  soundOn: string
  soundOff: string
  scoreLabel: string
  speedLabel: string
  distanceLabel: string
  levelLabel: string
  comboLabel: string
  livesLabel: string
  timeLabel: string
  nitroLabel: string
  bestScoreLabel: string
  overtakesLabel: string
  nearMissesLabel: string
  crashesLabel: string
  topSpeedLabel: string
  maxComboLabel: string
  gradeLabel: string
  idleTitle: string
  idleSubtitle: string
  pausedTitle: string
  pausedHint: string
  finishCrashed: string
  finishTimeUp: string
  offRoadWarning: string
  eventOvertake: (pts: number, combo: number) => string
  eventNearMiss: (pts: number, combo: number) => string
  eventLevelUp: (level: number) => string
  eventCrash: string
  steerLeft: string
  steerRight: string
  gasBtn: string
  brakeBtn: string
  nitroBtn: string
  controlsTitle: string
  controlsHint: string
  tipsTitle: string
  tips: string[]
  sessionTitle: string
  runsLabel: string
  bestDistLabel: string
  totalOvertakesLabel: string
  kmhUnit: string
  mUnit: string
  kmUnit: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端运行 · 零网络请求 · 不保存任何本地数据',
    privacyNote: '成绩与战绩仅保存在当前页面内存中，刷新后自动清空，绝不上传或写入 localStorage。',
    modeLabel: '模式',
    modeClassic: '经典（3 护盾）',
    modeEndless: '极限（1 命）',
    modeTimeAttack: '限时 90 秒',
    difficultyLabel: '难度',
    diffEasy: '轻松',
    diffNormal: '标准',
    diffHard: '疾速',
    startBtn: '开始飙车',
    restartBtn: '重新开始',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    playAgainBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '音效关',
    scoreLabel: '得分',
    speedLabel: '车速',
    distanceLabel: '里程',
    levelLabel: '等级',
    comboLabel: '连击',
    livesLabel: '护盾',
    timeLabel: '剩余',
    nitroLabel: '氮气',
    bestScoreLabel: '本页最高',
    overtakesLabel: '超车',
    nearMissesLabel: '擦车险过',
    crashesLabel: '碰撞',
    topSpeedLabel: '极速',
    maxComboLabel: '最高连击',
    gradeLabel: '评级',
    idleTitle: '极速公路赛车',
    idleSubtitle: '灵活变道超车、近距险过攒连击、开启氮气冲刺高分',
    pausedTitle: '已暂停',
    pausedHint: '按 P 或点击继续按钮恢复比赛',
    finishCrashed: '车辆受损，比赛结束',
    finishTimeUp: '时间到！冲刺完成',
    offRoadWarning: '偏离路面！速度下降',
    eventOvertake: (pts, combo) => `超车 +${pts} (${combo}×)`,
    eventNearMiss: (pts, combo) => `险过! +${pts} (${combo}×)`,
    eventLevelUp: level => `LEVEL ${level}`,
    eventCrash: '碰撞!',
    steerLeft: '左转',
    steerRight: '右转',
    gasBtn: '加速',
    brakeBtn: '刹车',
    nitroBtn: '氮气',
    controlsTitle: '操控说明',
    controlsHint: '方向键 / WASD 控制转向与加减速，空格 / Shift 释放氮气，P 暂停，R 重开。手机端可长按下方触控按钮并支持多点同时操作。',
    tipsTitle: '高分技巧',
    tips: [
      '连续超车会累积最高 10× 连击倍率，长时间未超车会重置连击。',
      '贴近邻道车辆边缘超车可触发“擦车险过”，获得额外加分与氮气补给。',
      '弯道高速行驶会产生离心偏移，提前向弯心微调方向可稳稳贴线。',
      '偏离沥青路面驶入草地/路肩会大幅减速，注意避开路边护栏。',
    ],
    sessionTitle: '本页战绩（仅内存）',
    runsLabel: '局数',
    bestDistLabel: '最远里程',
    totalOvertakesLabel: '累计超车',
    kmhUnit: 'km/h',
    mUnit: 'm',
    kmUnit: 'km',
  },
  'en-US': {
    privacyBadge: '100% Client-Side · Zero Network · No Local Persistence',
    privacyNote: 'Scores and session stats live strictly in page memory and clear on refresh. Nothing is uploaded or written to localStorage.',
    modeLabel: 'Mode',
    modeClassic: 'Classic (3 Shields)',
    modeEndless: 'Sudden Death',
    modeTimeAttack: 'Time Attack 90s',
    difficultyLabel: 'Difficulty',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffHard: 'Hard',
    startBtn: 'Start Race',
    restartBtn: 'Restart',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    playAgainBtn: 'Race Again',
    soundOn: 'SFX On',
    soundOff: 'SFX Off',
    scoreLabel: 'Score',
    speedLabel: 'Speed',
    distanceLabel: 'Distance',
    levelLabel: 'Level',
    comboLabel: 'Combo',
    livesLabel: 'Shields',
    timeLabel: 'Time',
    nitroLabel: 'Nitro',
    bestScoreLabel: 'Session Best',
    overtakesLabel: 'Overtakes',
    nearMissesLabel: 'Near Misses',
    crashesLabel: 'Crashes',
    topSpeedLabel: 'Top Speed',
    maxComboLabel: 'Max Combo',
    gradeLabel: 'Grade',
    idleTitle: 'Highway Velocity',
    idleSubtitle: 'Weave through traffic, chain near-misses, and fire nitro for huge scores',
    pausedTitle: 'Paused',
    pausedHint: 'Press P or click Resume to jump back in',
    finishCrashed: 'Car Wrecked — Race Over',
    finishTimeUp: 'Time Up — Sprint Complete',
    offRoadWarning: 'OFF-ROAD! Speed Reduced',
    eventOvertake: (pts, combo) => `OVERTAKE +${pts} (${combo}×)`,
    eventNearMiss: (pts, combo) => `NEAR MISS! +${pts} (${combo}×)`,
    eventLevelUp: level => `LEVEL ${level}`,
    eventCrash: 'CRASH!',
    steerLeft: 'Left',
    steerRight: 'Right',
    gasBtn: 'Gas',
    brakeBtn: 'Brake',
    nitroBtn: 'Nitro',
    controlsTitle: 'Controls',
    controlsHint: 'Use Arrow Keys / WASD to steer, accelerate, and brake. Space / Shift fires Nitro. P pauses and R restarts. On mobile, use the touch pedals below (multi-touch supported).',
    tipsTitle: 'Pro Tips',
    tips: [
      'Clean overtakes build up to a 10× combo multiplier before the timer expires.',
      'Pass close alongside traffic without clipping it for Near Miss bonuses and extra nitro.',
      'High-speed bends push your car outward — gently steer into the apex to hold your lane.',
      'Dropping wheels onto the shoulder slows you dramatically. Stay on the asphalt!',
    ],
    sessionTitle: 'Session Stats (In-Memory)',
    runsLabel: 'Runs',
    bestDistLabel: 'Best Distance',
    totalOvertakesLabel: 'Total Overtakes',
    kmhUnit: 'km/h',
    mUnit: 'm',
    kmUnit: 'km',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信なし · ローカル保存なし',
    privacyNote: 'スコアと戦績は現在のページ内メモリのみに保持され、更新すると消去されます。送信や localStorage 保存は行いません。',
    modeLabel: 'モード',
    modeClassic: 'クラシック（3シールド）',
    modeEndless: 'サバイバル（1ミス終了）',
    modeTimeAttack: 'タイムアタック 90秒',
    difficultyLabel: '難易度',
    diffEasy: 'イージー',
    diffNormal: 'ノーマル',
    diffHard: 'ハード',
    startBtn: 'レース開始',
    restartBtn: 'リスタート',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    playAgainBtn: 'もう一度走る',
    soundOn: '効果音ON',
    soundOff: '効果音OFF',
    scoreLabel: 'スコア',
    speedLabel: '速度',
    distanceLabel: '走行距離',
    levelLabel: 'レベル',
    comboLabel: 'コンボ',
    livesLabel: 'シールド',
    timeLabel: '残り時間',
    nitroLabel: 'ニトロ',
    bestScoreLabel: '自己ベスト',
    overtakesLabel: '追い越し',
    nearMissesLabel: 'ニアミス',
    crashesLabel: 'クラッシュ',
    topSpeedLabel: '最高速度',
    maxComboLabel: '最大コンボ',
    gradeLabel: 'ランク',
    idleTitle: 'ハイウェイ・レース',
    idleSubtitle: '車をかわして追い越し、ニアミスとニトロでハイスコアを狙おう',
    pausedTitle: '一時停止中',
    pausedHint: 'P キーまたは再開ボタンでレースに戻ります',
    finishCrashed: 'クラッシュ！レース終了',
    finishTimeUp: 'タイムアップ！完走',
    offRoadWarning: 'コースアウト！減速中',
    eventOvertake: (pts, combo) => `追い越し +${pts} (${combo}×)`,
    eventNearMiss: (pts, combo) => `ニアミス! +${pts} (${combo}×)`,
    eventLevelUp: level => `LEVEL ${level}`,
    eventCrash: 'クラッシュ!',
    steerLeft: '左',
    steerRight: '右',
    gasBtn: 'アクセル',
    brakeBtn: 'ブレーキ',
    nitroBtn: 'ニトロ',
    controlsTitle: '操作方法',
    controlsHint: '矢印キー / WASD でステアリングと加減速、Space / Shift でニトロ噴射、P で一時停止、R でリスタート。スマホでは下のボタン（同時押し対応）で操作できます。',
    tipsTitle: '攻略のコツ',
    tips: [
      '連続追い越しで最大 10× のコンボ倍率が発動します。',
      '車のギリギリ横をすり抜けると「ニアミス」ボーナスとニトロが回復します。',
      '高速カーブでは遠心力で外側に振られるため、早めのイン寄せが安定します。',
      '路肩に出ると大きく減速するため、アスファルト内を維持しましょう。',
    ],
    sessionTitle: 'セッション戦績（メモリのみ）',
    runsLabel: 'プレイ数',
    bestDistLabel: '最長距離',
    totalOvertakesLabel: '累計追い越し',
    kmhUnit: 'km/h',
    mUnit: 'm',
    kmUnit: 'km',
  },
}

interface SkyTheme {
  skyTop: string
  skyMid: string
  skyHorizon: string
  sunColor: string
  mountainFar: string
  mountainNear: string
  grassA: string
  grassB: string
  fogColor: string
}

const SKY_THEMES: readonly SkyTheme[] = [
  // Sunset coast
  {
    skyTop: '#1e1b4b',
    skyMid: '#7c2d64',
    skyHorizon: '#f97316',
    sunColor: '#fde047',
    mountainFar: '#312e81',
    mountainNear: '#1e293b',
    grassA: '#14532d',
    grassB: '#166534',
    fogColor: 'rgba(249,115,22,0.28)',
  },
  // Alpine noon
  {
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyHorizon: '#bae6fd',
    sunColor: '#fef9c3',
    mountainFar: '#334155',
    mountainNear: '#1e3a5f',
    grassA: '#15803d',
    grassB: '#16a34a',
    fogColor: 'rgba(186,230,253,0.25)',
  },
  // Twilight synth
  {
    skyTop: '#09090b',
    skyMid: '#3b0764',
    skyHorizon: '#ec4899',
    sunColor: '#f472b6',
    mountainFar: '#1e1b4b',
    mountainNear: '#0f172a',
    grassA: '#1e293b',
    grassB: '#0f172a',
    fogColor: 'rgba(236,72,153,0.24)',
  },
  // Golden canyon
  {
    skyTop: '#1e3a8a',
    skyMid: '#b45309',
    skyHorizon: '#fbbf24',
    sunColor: '#fef08a',
    mountainFar: '#78350f',
    mountainNear: '#451a03',
    grassA: '#a16207',
    grassB: '#854d0e',
    fogColor: 'rgba(251,191,36,0.25)',
  },
]

function formatDistance(distanceM: number, copy: CopyPack): string {
  if (distanceM >= 1000) {
    return `${(distanceM / 1000).toFixed(2)} ${copy.kmUnit}`
  }
  return `${Math.floor(distanceM)} ${copy.mUnit}`
}

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)))
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)))
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)))
  return `rgb(${r},${g},${b})`
}

function drawRoundedRect(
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
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export default function RacingGame() {
  const { language } = useI18n()
  const lang: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[lang]

  const [game, setGame] = useState<RacingGameState>(() => createRacingGame())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [session, setSession] = useState<SessionStats>({
    runs: 0,
    bestScore: 0,
    bestDistanceM: 0,
    bestSpeedKmh: 0,
    totalOvertakes: 0,
  })
  const [touchState, setTouchState] = useState({
    left: false,
    right: false,
    gas: false,
    brake: false,
    nitro: false,
  })

  const stateRef = useRef<RacingGameState>(game)
  const soundEnabledRef = useRef<boolean>(soundEnabled)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const floatingTextsRef = useRef<FloatingText[]>([])
  const particlesRef = useRef<SparkParticle[]>([])
  const nextPopupIdRef = useRef(1)
  const recordedFinishRef = useRef(false)
  const keysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    nitro: false,
  })
  const touchInputRef = useRef({
    left: false,
    right: false,
    gas: false,
    brake: false,
    nitro: false,
  })

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const getAudioCtx = useCallback((): AudioContext | null => {
    if (!soundEnabledRef.current || typeof window === 'undefined') return null
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new AudioCtor()
      } catch {
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const playSfx = useCallback(
    (kind: RacingEvent['kind']) => {
      const ctx = getAudioCtx()
      if (!ctx) return
      const now = ctx.currentTime

      if (kind === 'overtake') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(520, now)
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.09)
        gain.gain.setValueAtTime(0.06, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.15)
        return
      }
      if (kind === 'near_miss') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(660, now)
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14)
        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.2)
        return
      }
      if (kind === 'nitro_start') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(180, now)
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.22)
        gain.gain.setValueAtTime(0.05, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.26)
        return
      }
      if (kind === 'level_up') {
        ;[523, 659, 784, 1046].forEach((freq, idx) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(freq, now + idx * 0.065)
          gain.gain.setValueAtTime(0.065, now + idx * 0.065)
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.18)
          osc.connect(gain).connect(ctx.destination)
          osc.start(now + idx * 0.065)
          osc.stop(now + idx * 0.065 + 0.19)
        })
        return
      }
      if (kind === 'crash') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(140, now)
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.28)
        gain.gain.setValueAtTime(0.14, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.31)
        return
      }
      if (kind === 'finish') {
        ;[440, 554, 659, 880].forEach((freq, idx) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(freq, now + idx * 0.09)
          gain.gain.setValueAtTime(0.07, now + idx * 0.09)
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28)
          osc.connect(gain).connect(ctx.destination)
          osc.start(now + idx * 0.09)
          osc.stop(now + idx * 0.09 + 0.3)
        })
      }
    },
    [getAudioCtx]
  )

  const spawnPopup = useCallback((text: string, color: string, xNorm = 0.5, yNorm = 0.38) => {
    floatingTextsRef.current.push({
      id: nextPopupIdRef.current++,
      text,
      color,
      x: xNorm,
      y: yNorm,
      lifeMs: 0,
      maxLifeMs: 950,
    })
    if (floatingTextsRef.current.length > 8) {
      floatingTextsRef.current.shift()
    }
  }, [])

  const spawnCrashSparks = useCallback((count: number, colorA: string, colorB: string) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
      const speed = 120 + Math.random() * 240
      particlesRef.current.push({
        x: 0.5,
        y: 0.8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? colorA : colorB,
        lifeMs: 0,
        maxLifeMs: 420 + Math.random() * 260,
      })
    }
  }, [])

  const processEvents = useCallback(
    (nextState: RacingGameState) => {
      for (const ev of nextState.lastEvents) {
        playSfx(ev.kind)
        if (ev.kind === 'overtake') {
          spawnPopup(copy.eventOvertake(ev.points, ev.combo), '#38bdf8', 0.5 + (ev.lane - 1) * 0.14, 0.44)
        } else if (ev.kind === 'near_miss') {
          spawnPopup(copy.eventNearMiss(ev.points, ev.combo), '#fde047', 0.5 + ev.side * 0.12, 0.35)
        } else if (ev.kind === 'level_up') {
          spawnPopup(copy.eventLevelUp(ev.level), '#4ade80', 0.5, 0.28)
        } else if (ev.kind === 'crash') {
          spawnPopup(copy.eventCrash, '#f87171', 0.5, 0.42)
          spawnCrashSparks(22, '#f97316', '#fde047')
        }
      }

      if (nextState.phase === 'finished' && !recordedFinishRef.current) {
        recordedFinishRef.current = true
        setSession(prev => ({
          runs: prev.runs + 1,
          bestScore: Math.max(prev.bestScore, nextState.score),
          bestDistanceM: Math.max(prev.bestDistanceM, Math.floor(nextState.distanceM)),
          bestSpeedKmh: Math.max(prev.bestSpeedKmh, getSpeedKmh(nextState.topSpeedMps)),
          totalOvertakes: prev.totalOvertakes + nextState.overtakes,
        }))
      }
    },
    [copy, playSfx, spawnCrashSparks, spawnPopup]
  )

  const commitState = useCallback((next: RacingGameState) => {
    stateRef.current = next
    setGame(next)
  }, [])

  const handleStart = useCallback(() => {
    getAudioCtx()
    recordedFinishRef.current = false
    floatingTextsRef.current = []
    particlesRef.current = []
    const next = startRacingGame(stateRef.current)
    commitState(next)
  }, [commitState, getAudioCtx])

  const handleRestart = useCallback(() => {
    getAudioCtx()
    recordedFinishRef.current = false
    floatingTextsRef.current = []
    particlesRef.current = []
    const fresh = resetRacingGame(stateRef.current)
    commitState(startRacingGame(fresh))
  }, [commitState, getAudioCtx])

  const handleTogglePause = useCallback(() => {
    const next = togglePauseRacingGame(stateRef.current)
    if (next !== stateRef.current) commitState(next)
  }, [commitState])

  const handleModeChange = useCallback(
    (mode: RacingMode) => {
      const next = setRacingMode(stateRef.current, mode)
      if (next !== stateRef.current) {
        recordedFinishRef.current = false
        commitState(next)
      }
    },
    [commitState]
  )

  const handleDifficultyChange = useCallback(
    (difficulty: RacingDifficulty) => {
      const next = setRacingDifficulty(stateRef.current, difficulty)
      if (next !== stateRef.current) {
        recordedFinishRef.current = false
        commitState(next)
      }
    },
    [commitState]
  )

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const code = e.code
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space'
      ) {
        e.preventDefault()
      }
      if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = true
      if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = true
      if (code === 'ArrowUp' || code === 'KeyW') keysRef.current.up = true
      if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = true
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.nitro = true

      if (!e.repeat) {
        if (code === 'KeyP') {
          handleTogglePause()
        } else if (code === 'KeyR' && stateRef.current.phase !== 'idle') {
          handleRestart()
        } else if (code === 'Enter' && (stateRef.current.phase === 'idle' || stateRef.current.phase === 'finished')) {
          handleStart()
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code
      if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = false
      if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = false
      if (code === 'ArrowUp' || code === 'KeyW') keysRef.current.up = false
      if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = false
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.nitro = false
    }

    const onBlur = () => {
      keysRef.current = { left: false, right: false, up: false, down: false, nitro: false }
      touchInputRef.current = { left: false, right: false, gas: false, brake: false, nitro: false }
      setTouchState({ left: false, right: false, gas: false, brake: false, nitro: false })
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [handleRestart, handleStart, handleTogglePause])

  // Canvas resize & DPR synchronization
  useEffect(() => {
    const updateSize = () => {
      const canvas = canvasRef.current
      const container = containerRef.current
      if (!canvas || !container) return
      const rect = container.getBoundingClientRect()
      const width = Math.max(300, Math.floor(rect.width))
      const height = Math.max(240, Math.floor(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr)
        canvas.height = Math.floor(height * dpr)
      }
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    if (containerRef.current) observer.observe(containerRef.current)
    window.addEventListener('resize', updateSize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [])

  // Main fixed-timestep simulation + pseudo-3D Canvas renderer
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    let lastUiSync = 0

    const renderScene = (s: RacingGameState) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.width / dpr
      const h = canvas.height / dpr

      ctx.save()
      ctx.scale(dpr, dpr)

      // Screen shake on crash or heavy off-road rumble
      let shakeX = 0
      let shakeY = 0
      if (s.shakeMs > 0) {
        const amp = (s.shakeMs / 420) * 9
        shakeX = (Math.random() - 0.5) * 2 * amp
        shakeY = (Math.random() - 0.5) * 2 * amp
      } else if (s.isOffRoad && s.phase === 'playing') {
        shakeX = (Math.random() - 0.5) * 2.5
        shakeY = (Math.random() - 0.5) * 2
      }
      ctx.translate(shakeX, shakeY)

      const theme = SKY_THEMES[(s.level - 1) % SKY_THEMES.length]
      const horizonY = h * 0.39
      const roadHeight = h - horizonY
      const maxHalfRoadPx = Math.min(w * 0.44, 420)
      const minHalfRoadPx = maxHalfRoadPx * 0.085
      const cameraCenterX = w * 0.5
      const cameraOffsetPx = -s.playerX * maxHalfRoadPx * 0.62
      const curveMaxShiftPx = w * 0.28

      // 1. Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY)
      skyGrad.addColorStop(0, theme.skyTop)
      skyGrad.addColorStop(0.58, theme.skyMid)
      skyGrad.addColorStop(1, theme.skyHorizon)
      ctx.fillStyle = skyGrad
      ctx.fillRect(-16, -16, w + 32, horizonY + 24)

      // Sun / glow
      const sunX = cameraCenterX + computeHorizonOffset(s.roadCurve, 1) * curveMaxShiftPx * 0.35
      const sunY = horizonY - h * 0.055
      const sunRadius = Math.max(24, Math.min(w, h) * 0.095)
      const sunGlow = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.15, sunX, sunY, sunRadius * 2.4)
      sunGlow.addColorStop(0, theme.sunColor)
      sunGlow.addColorStop(0.38, theme.fogColor)
      sunGlow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = sunGlow
      ctx.beginPath()
      ctx.arc(sunX, sunY, sunRadius * 2.4, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = theme.sunColor
      ctx.beginPath()
      ctx.arc(sunX, sunY, sunRadius * 0.68, 0, Math.PI * 2)
      ctx.fill()

      // Stylized far mountains (parallax with curve & player offset)
      const parallaxFar = -(s.roadCurve * 55 + s.playerX * 14)
      ctx.fillStyle = theme.mountainFar
      ctx.beginPath()
      ctx.moveTo(-20, horizonY + 2)
      for (let i = -2; i <= 10; i++) {
        const px = i * (w / 7) + (parallaxFar % (w / 7))
        const peak = 26 + ((i * 53 + 11) & 31) * 1.4
        ctx.lineTo(px, horizonY - peak)
        ctx.lineTo(px + w / 14, horizonY - peak * 0.25)
      }
      ctx.lineTo(w + 40, horizonY + 2)
      ctx.closePath()
      ctx.fill()

      // Closer foothills
      const parallaxNear = -(s.roadCurve * 95 + s.playerX * 26)
      ctx.fillStyle = theme.mountainNear
      ctx.beginPath()
      ctx.moveTo(-20, horizonY + 2)
      for (let i = -2; i <= 12; i++) {
        const px = i * (w / 8) + (parallaxNear % (w / 8))
        const peak = 12 + ((i * 29 + 7) & 15) * 1.6
        ctx.lineTo(px, horizonY - peak)
        ctx.lineTo(px + w / 16, horizonY - peak * 0.35)
      }
      ctx.lineTo(w + 40, horizonY + 2)
      ctx.closePath()
      ctx.fill()

      // Helper to project a depth z (meters ahead) into screen Y, scale, road center X, road half width
      const MAX_VIEW_Z = 152
      const projectZ = (z: number) => {
        const clampedZ = Math.max(-4, z)
        // Inverse-depth perspective curve
        const p = 1 / (1 + clampedZ * 0.055)
        const screenY = horizonY + roadHeight * Math.pow(p, 1.04)
        const depthFromBottom = 1 - Math.min(1, Math.max(0, (screenY - horizonY) / roadHeight))
        const halfRoadPx = minHalfRoadPx + (maxHalfRoadPx - minHalfRoadPx) * p
        const curveShift = computeHorizonOffset(s.roadCurve, depthFromBottom) * curveMaxShiftPx
        const roadCenterX = cameraCenterX + cameraOffsetPx * p + curveShift
        return { screenY, p, halfRoadPx, roadCenterX, depthFromBottom }
      }

      // 2. Ground / Road strips from horizon to bottom
      const bands = 68
      const stripeLengthM = 9
      for (let i = 0; i < bands; i++) {
        const t0 = i / bands // 0 = horizon, 1 = bottom
        const t1 = (i + 1) / bands
        const y0 = horizonY + roadHeight * t0
        const y1 = horizonY + roadHeight * t1
        const p0 = Math.pow(t0, 0.96)
        const p1 = Math.pow(t1, 0.96)

        // Approximate world Z for this screen row
        const inv0 = Math.max(0.05, p0)
        const zWorld = (1 / inv0 - 1) / 0.055
        const segIdx = Math.floor((zWorld + s.trackOffsetM) / stripeLengthM)
        const isAlt = (segIdx & 1) === 0

        const d0 = 1 - t0
        const d1 = 1 - t1
        const hw0 = minHalfRoadPx + (maxHalfRoadPx - minHalfRoadPx) * p0
        const hw1 = minHalfRoadPx + (maxHalfRoadPx - minHalfRoadPx) * p1
        const cx0 = cameraCenterX + cameraOffsetPx * p0 + computeHorizonOffset(s.roadCurve, d0) * curveMaxShiftPx
        const cx1 = cameraCenterX + cameraOffsetPx * p1 + computeHorizonOffset(s.roadCurve, d1) * curveMaxShiftPx

        // Grass shoulder bands
        ctx.fillStyle = isAlt ? theme.grassA : theme.grassB
        ctx.fillRect(-20, y0, w + 40, Math.ceil(y1 - y0) + 1)

        // Rumble strips (red / white)
        const rumble0 = hw0 * 1.1
        const rumble1 = hw1 * 1.1
        ctx.fillStyle = isAlt ? '#dc2626' : '#f8fafc'
        ctx.beginPath()
        ctx.moveTo(cx0 - rumble0, y0)
        ctx.lineTo(cx0 + rumble0, y0)
        ctx.lineTo(cx1 + rumble1, y1 + 1)
        ctx.lineTo(cx1 - rumble1, y1 + 1)
        ctx.closePath()
        ctx.fill()

        // Asphalt surface
        const asphaltShade = isAlt ? '#334155' : '#293548'
        ctx.fillStyle = asphaltShade
        ctx.beginPath()
        ctx.moveTo(cx0 - hw0, y0)
        ctx.lineTo(cx0 + hw0, y0)
        ctx.lineTo(cx1 + hw1, y1 + 1)
        ctx.lineTo(cx1 - hw1, y1 + 1)
        ctx.closePath()
        ctx.fill()

        // Outer solid edge lines
        const edgeW0 = Math.max(1, hw0 * 0.032)
        const edgeW1 = Math.max(1, hw1 * 0.032)
        ctx.fillStyle = 'rgba(248,250,252,0.86)'
        ctx.beginPath()
        ctx.moveTo(cx0 - hw0 + edgeW0, y0)
        ctx.lineTo(cx0 - hw0 + edgeW0 * 2.2, y0)
        ctx.lineTo(cx1 - hw1 + edgeW1 * 2.2, y1 + 1)
        ctx.lineTo(cx1 - hw1 + edgeW1, y1 + 1)
        ctx.closePath()
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(cx0 + hw0 - edgeW0 * 2.2, y0)
        ctx.lineTo(cx0 + hw0 - edgeW0, y0)
        ctx.lineTo(cx1 + hw1 - edgeW1, y1 + 1)
        ctx.lineTo(cx1 + hw1 - edgeW1 * 2.2, y1 + 1)
        ctx.closePath()
        ctx.fill()

        // Dashed lane dividers for 3 lanes (at -1/3 and +1/3)
        if (isAlt) {
          const laneW0 = Math.max(1, hw0 * 0.025)
          const laneW1 = Math.max(1, hw1 * 0.025)
          ctx.fillStyle = 'rgba(255,255,255,0.78)'
          for (const divX of [-0.333, 0.333]) {
            ctx.beginPath()
            ctx.moveTo(cx0 + divX * hw0 - laneW0, y0)
            ctx.lineTo(cx0 + divX * hw0 + laneW0, y0)
            ctx.lineTo(cx1 + divX * hw1 + laneW1, y1 + 1)
            ctx.lineTo(cx1 + divX * hw1 - laneW1, y1 + 1)
            ctx.closePath()
            ctx.fill()
          }
        }
      }

      // Soft horizon atmospheric haze
      const haze = ctx.createLinearGradient(0, horizonY - 4, 0, horizonY + roadHeight * 0.2)
      haze.addColorStop(0, theme.skyHorizon)
      haze.addColorStop(0.25, theme.fogColor)
      haze.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = haze
      ctx.fillRect(-16, horizonY - 4, w + 32, roadHeight * 0.22)

      // 3. Roadside scenery props (trees, lamps, curve chevrons)
      const propSpacingM = 18
      const baseIndex = Math.floor(s.trackOffsetM / propSpacingM)
      for (let idx = baseIndex + 8; idx >= baseIndex; idx--) {
        const zProp = idx * propSpacingM - s.trackOffsetM
        if (zProp <= 0.5 || zProp > MAX_VIEW_Z) continue
        const proj = projectZ(zProp)
        const scale = proj.p * (maxHalfRoadPx / 260)

        for (const side of [-1, 1] as const) {
          const isChevron = Math.abs(s.roadCurve) > 0.28 && Math.sign(s.roadCurve) === -side && idx % 2 === 0
          const offsetFromRoad = proj.halfRoadPx * (isChevron ? 1.24 : 1.48 + ((idx * 7 + (side > 0 ? 3 : 0)) % 5) * 0.14)
          const px = proj.roadCenterX + side * offsetFromRoad
          const py = proj.screenY

          if (isChevron) {
            // Directional bend warning sign
            const poleH = 26 * scale
            const signW = 18 * scale
            const signH = 18 * scale
            ctx.fillStyle = '#475569'
            ctx.fillRect(px - 1.5 * scale, py - poleH, 3 * scale, poleH)
            ctx.fillStyle = '#facc15'
            ctx.fillRect(px - signW / 2, py - poleH - signH * 0.7, signW, signH)
            ctx.strokeStyle = '#0f172a'
            ctx.lineWidth = Math.max(1, 2.5 * scale)
            ctx.beginPath()
            const dir = Math.sign(s.roadCurve)
            ctx.moveTo(px - dir * signW * 0.18, py - poleH - signH * 0.5)
            ctx.lineTo(px + dir * signW * 0.22, py - poleH - signH * 0.2)
            ctx.lineTo(px - dir * signW * 0.18, py - poleH + signH * 0.1)
            ctx.stroke()
          } else if (idx % 3 === 0) {
            // Street lamp
            const lampH = 74 * scale
            ctx.strokeStyle = '#94a3b8'
            ctx.lineWidth = Math.max(1, 3.2 * scale)
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(px, py - lampH)
            ctx.lineTo(px - side * 14 * scale, py - lampH + 2 * scale)
            ctx.stroke()
            ctx.fillStyle = '#fef08a'
            ctx.beginPath()
            ctx.arc(px - side * 14 * scale, py - lampH + 4 * scale, Math.max(1.5, 4 * scale), 0, Math.PI * 2)
            ctx.fill()
          } else {
            // Stylized pine tree
            const trunkH = 18 * scale
            const treeH = 56 * scale
            const treeW = 28 * scale
            ctx.fillStyle = '#451a03'
            ctx.fillRect(px - 3 * scale, py - trunkH, 6 * scale, trunkH)
            ctx.fillStyle = (idx + side) % 2 === 0 ? '#065f46' : '#047857'
            ctx.beginPath()
            ctx.moveTo(px, py - trunkH - treeH)
            ctx.lineTo(px - treeW, py - trunkH + 4 * scale)
            ctx.lineTo(px + treeW, py - trunkH + 4 * scale)
            ctx.closePath()
            ctx.fill()
            ctx.fillStyle = '#10b981'
            ctx.beginPath()
            ctx.moveTo(px, py - trunkH - treeH * 1.05)
            ctx.lineTo(px - treeW * 0.68, py - trunkH - treeH * 0.35)
            ctx.lineTo(px + treeW * 0.68, py - trunkH - treeH * 0.35)
            ctx.closePath()
            ctx.fill()
          }
        }
      }

      // 4. Traffic vehicles sorted back-to-front (largest Z first)
      const sortedTraffic = [...s.traffic].sort((a, b) => b.z - a.z)
      for (const car of sortedTraffic) {
        if (car.z <= -6 || car.z > MAX_VIEW_Z) continue
        const proj = projectZ(car.z)
        const carCenterX = proj.roadCenterX + car.x * proj.halfRoadPx
        const carW = car.width * proj.halfRoadPx * 1.85
        const carH = carW * 0.62 * car.heightScale
        drawTrafficCar(ctx, car, carCenterX, proj.screenY, carW, carH)
      }

      // 5. Player car at bottom center (blinks gently during invulnerability)
      const blinkSkip = s.invulnerableMs > 0 && Math.floor(s.invulnerableMs / 90) % 2 === 0
      if (!blinkSkip) {
        const playerScreenY = h - Math.max(24, h * 0.08)
        const bounce = s.phase === 'playing' ? Math.sin(s.trackOffsetM * 0.9) * (s.isOffRoad ? 3.2 : 1.1) : 0
        const pCarW = Math.min(116, Math.max(72, maxHalfRoadPx * 0.34))
        const pCarH = pCarW * 0.56
        drawPlayerCar(
          ctx,
          cameraCenterX,
          playerScreenY + bounce,
          pCarW,
          pCarH,
          s.steerVisual,
          s.isNitroActive,
          keysRef.current.down || touchInputRef.current.brake
        )
      }

      // 6. High-speed / Nitro anime speed lines
      const diffMax = DIFFICULTY_CONFIGS[s.difficulty].maxSpeedMps
      if (s.phase === 'playing' && (s.isNitroActive || s.playerSpeed > diffMax * 0.85)) {
        const intensity = s.isNitroActive ? 0.55 : ((s.playerSpeed - diffMax * 0.85) / (diffMax * 0.25)) * 0.28
        ctx.save()
        ctx.strokeStyle = s.isNitroActive ? `rgba(56,189,248,${intensity})` : `rgba(255,255,255,${intensity})`
        ctx.lineWidth = s.isNitroActive ? 2.2 : 1.4
        const lineCount = s.isNitroActive ? 16 : 8
        for (let i = 0; i < lineCount; i++) {
          const angle = ((i * 2.3999 + s.elapsedMs * 0.012) % (Math.PI * 2))
          const inner = Math.min(w, h) * (0.34 + (i % 3) * 0.08)
          const outer = Math.max(w, h) * 0.75
          ctx.beginPath()
          ctx.moveTo(w * 0.5 + Math.cos(angle) * inner, h * 0.45 + Math.sin(angle) * inner)
          ctx.lineTo(w * 0.5 + Math.cos(angle) * outer, h * 0.45 + Math.sin(angle) * outer)
          ctx.stroke()
        }
        ctx.restore()
      }

      // 7. Sparks particles
      for (const p of particlesRef.current) {
        const alpha = Math.max(0, 1 - p.lifeMs / p.maxLifeMs)
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x * w + p.vx * (p.lifeMs / 1000), p.y * h + p.vy * (p.lifeMs / 1000), p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // 8. Floating overtake / near-miss popups
      ctx.textAlign = 'center'
      for (const ft of floatingTextsRef.current) {
        const progress = ft.lifeMs / ft.maxLifeMs
        const alpha = Math.max(0, 1 - progress)
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.font = '800 18px Inter, system-ui, sans-serif'
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(15,23,42,0.85)'
        const fy = ft.y * h - progress * 46
        ctx.strokeText(ft.text, ft.x * w, fy)
        ctx.fillStyle = ft.color
        ctx.fillText(ft.text, ft.x * w, fy)
        ctx.restore()
      }

      // 9. On-canvas Speedometer dial (bottom-right)
      if (s.phase !== 'idle') {
        drawSpeedometer(ctx, w - 68, h - 62, 46, getSpeedKmh(s.playerSpeed), s.nitro, s.isNitroActive, copy.kmhUnit)
      }

      // 10. Off-road warning pill
      if (s.phase === 'playing' && s.isOffRoad) {
        ctx.save()
        const pillW = Math.min(260, w * 0.68)
        drawRoundedRect(ctx, cameraCenterX - pillW / 2, 16, pillW, 30, 15)
        ctx.fillStyle = 'rgba(220,38,38,0.88)'
        ctx.fill()
        ctx.fillStyle = '#fef2f2'
        ctx.font = '700 13px Inter, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(copy.offRoadWarning, cameraCenterX, 31)
        ctx.restore()
      }

      ctx.restore()
    }

    const drawTrafficCar = (
      ctx: CanvasRenderingContext2D,
      car: TrafficCar,
      cx: number,
      baseY: number,
      carW: number,
      carH: number
    ) => {
      if (carW < 4 || carH < 3) return
      const left = cx - carW / 2
      const top = baseY - carH

      // Ground contact shadow
      ctx.fillStyle = 'rgba(15,23,42,0.45)'
      ctx.beginPath()
      ctx.ellipse(cx, baseY + 1, carW * 0.56, Math.max(2, carH * 0.14), 0, 0, Math.PI * 2)
      ctx.fill()

      // Rear wheels
      const wheelW = Math.max(2, carW * 0.18)
      const wheelH = Math.max(2, carH * 0.24)
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(left + carW * 0.04, baseY - wheelH * 0.85, wheelW, wheelH)
      ctx.fillRect(left + carW * 0.96 - wheelW, baseY - wheelH * 0.85, wheelW, wheelH)

      if (car.type === 'truck') {
        // Tall box cargo truck
        const boxTop = top
        const boxH = carH * 0.82
        ctx.fillStyle = car.color
        drawRoundedRect(ctx, left, boxTop, carW, boxH, Math.max(2, carW * 0.06))
        ctx.fill()
        ctx.fillStyle = shadeHex(car.color, 0.82)
        ctx.fillRect(left + carW * 0.08, boxTop + boxH * 0.12, carW * 0.84, boxH * 0.72)
        // Cargo roll-up lines
        ctx.strokeStyle = 'rgba(15,23,42,0.22)'
        ctx.lineWidth = Math.max(0.8, carH * 0.03)
        for (let r = 1; r <= 3; r++) {
          const ly = boxTop + boxH * (0.2 + r * 0.16)
          ctx.beginPath()
          ctx.moveTo(left + carW * 0.1, ly)
          ctx.lineTo(left + carW * 0.9, ly)
          ctx.stroke()
        }
      } else {
        // Lower body
        const bodyH = carH * 0.54
        const bodyTop = baseY - bodyH - wheelH * 0.25
        ctx.fillStyle = car.color
        drawRoundedRect(ctx, left, bodyTop, carW, bodyH, Math.max(2, carW * 0.12))
        ctx.fill()

        // Roof & cabin greenhouse
        const cabinInset = car.type === 'sports' ? 0.18 : car.type === 'suv' ? 0.1 : 0.14
        const cabinW = carW * (1 - cabinInset * 2)
        const cabinH = carH * (car.type === 'suv' ? 0.42 : 0.34)
        const cabinX = cx - cabinW / 2
        const cabinY = bodyTop - cabinH * 0.82
        ctx.fillStyle = shadeHex(car.color, 1.12)
        drawRoundedRect(ctx, cabinX, cabinY, cabinW, cabinH, Math.max(2, cabinW * 0.14))
        ctx.fill()

        // Rear windshield
        ctx.fillStyle = '#0f172a'
        drawRoundedRect(
          ctx,
          cabinX + cabinW * 0.1,
          cabinY + cabinH * 0.16,
          cabinW * 0.8,
          cabinH * 0.58,
          Math.max(1, cabinW * 0.08)
        )
        ctx.fill()
      }

      // Tail lights
      const tlW = Math.max(2, carW * 0.22)
      const tlH = Math.max(1.8, carH * 0.14)
      const tlY = baseY - wheelH * 0.3 - carH * 0.34
      ctx.fillStyle = car.collided ? '#facc15' : '#ef4444'
      ctx.fillRect(left + carW * 0.07, tlY, tlW, tlH)
      ctx.fillRect(left + carW * 0.93 - tlW, tlY, tlW, tlH)

      // Bumper / plate
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(cx - carW * 0.12, tlY + tlH * 0.25, carW * 0.24, Math.max(1.5, tlH * 0.65))
    }

    const drawPlayerCar = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      baseY: number,
      wCar: number,
      hCar: number,
      steer: number,
      nitroActive: boolean,
      braking: boolean
    ) => {
      ctx.save()
      ctx.translate(cx, baseY)
      ctx.rotate(steer * 0.075)

      const left = -wCar / 2
      const top = -hCar

      // Contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)'
      ctx.beginPath()
      ctx.ellipse(0, 2, wCar * 0.58, hCar * 0.18, 0, 0, Math.PI * 2)
      ctx.fill()

      // Rear wide slick tires
      const tireW = wCar * 0.2
      const tireH = hCar * 0.34
      ctx.fillStyle = '#09090b'
      drawRoundedRect(ctx, left + wCar * 0.03, -tireH + 2, tireW, tireH, 4)
      ctx.fill()
      drawRoundedRect(ctx, left + wCar * 0.97 - tireW, -tireH + 2, tireW, tireH, 4)
      ctx.fill()

      // Nitro exhaust flames
      if (nitroActive) {
        const flameLen = hCar * (0.55 + Math.random() * 0.35)
        for (const ex of [-wCar * 0.2, wCar * 0.2]) {
          const grad = ctx.createLinearGradient(ex, -4, ex, flameLen)
          grad.addColorStop(0, '#e0f2fe')
          grad.addColorStop(0.4, '#38bdf8')
          grad.addColorStop(1, 'rgba(56,189,248,0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.moveTo(ex - 6, -4)
          ctx.lineTo(ex + 6, -4)
          ctx.lineTo(ex, flameLen)
          ctx.closePath()
          ctx.fill()
        }
      }

      // Main chassis (sleek crimson-orange sports coupe)
      const bodyGrad = ctx.createLinearGradient(0, top + hCar * 0.25, 0, 0)
      bodyGrad.addColorStop(0, '#fb7185')
      bodyGrad.addColorStop(0.45, '#e11d48')
      bodyGrad.addColorStop(1, '#9f1239')
      ctx.fillStyle = bodyGrad
      drawRoundedRect(ctx, left, top + hCar * 0.28, wCar, hCar * 0.58, 10)
      ctx.fill()

      // Racing center stripe
      ctx.fillStyle = 'rgba(255,255,255,0.88)'
      ctx.fillRect(-wCar * 0.07, top + hCar * 0.29, wCar * 0.14, hCar * 0.55)

      // Cabin dome & rear glass
      ctx.fillStyle = '#be123c'
      drawRoundedRect(ctx, -wCar * 0.34, top + hCar * 0.04, wCar * 0.68, hCar * 0.34, 12)
      ctx.fill()

      ctx.fillStyle = '#0f172a'
      drawRoundedRect(ctx, -wCar * 0.27, top + hCar * 0.1, wCar * 0.54, hCar * 0.22, 6)
      ctx.fill()

      // Rear spoiler wing
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(-wCar * 0.44, top + hCar * 0.24, wCar * 0.88, 5)
      ctx.fillRect(-wCar * 0.26, top + hCar * 0.26, 4, 8)
      ctx.fillRect(wCar * 0.26 - 4, top + hCar * 0.26, 4, 8)

      // Diffuser & twin exhausts
      ctx.fillStyle = '#0f172a'
      drawRoundedRect(ctx, -wCar * 0.32, -hCar * 0.22, wCar * 0.64, hCar * 0.16, 4)
      ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.beginPath()
      ctx.arc(-wCar * 0.2, -hCar * 0.14, 4, 0, Math.PI * 2)
      ctx.arc(wCar * 0.2, -hCar * 0.14, 4, 0, Math.PI * 2)
      ctx.fill()

      // Glowing tail / brake lights
      const glow = braking ? '#ffedd5' : '#ef4444'
      ctx.fillStyle = glow
      if (braking) {
        ctx.shadowColor = '#ef4444'
        ctx.shadowBlur = 14
      }
      drawRoundedRect(ctx, left + wCar * 0.08, top + hCar * 0.48, wCar * 0.23, hCar * 0.13, 3)
      ctx.fill()
      drawRoundedRect(ctx, left + wCar * 0.69, top + hCar * 0.48, wCar * 0.23, hCar * 0.13, 3)
      ctx.fill()
      ctx.shadowBlur = 0

      ctx.restore()
    }

    const drawSpeedometer = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      kmh: number,
      nitro: number,
      nitroActive: boolean,
      unit: string
    ) => {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(15,23,42,0.72)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(148,163,184,0.35)'
      ctx.lineWidth = 2
      ctx.stroke()

      const startAng = Math.PI * 0.78
      const sweep = Math.PI * 1.44
      const maxKmh = 320
      const ratio = Math.min(1, Math.max(0, kmh / maxKmh))

      // Speed background track
      ctx.beginPath()
      ctx.arc(cx, cy, r - 6, startAng, startAng + sweep)
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.stroke()

      // Active speed arc
      ctx.beginPath()
      ctx.arc(cx, cy, r - 6, startAng, startAng + sweep * ratio)
      ctx.strokeStyle = nitroActive ? '#38bdf8' : ratio > 0.78 ? '#f97316' : '#4ade80'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.stroke()

      // Inner nitro arc
      ctx.beginPath()
      ctx.arc(cx, cy, r - 14, Math.PI * 0.2, Math.PI * 0.2 + Math.PI * 0.6 * (nitro / 100))
      ctx.strokeStyle = '#0ea5e9'
      ctx.lineWidth = 2.5
      ctx.stroke()

      // Digital readout
      ctx.fillStyle = '#f8fafc'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '800 18px "JetBrains Mono", monospace'
      ctx.fillText(String(kmh), cx, cy - 3)
      ctx.fillStyle = '#94a3b8'
      ctx.font = '600 9px Inter, system-ui, sans-serif'
      ctx.fillText(unit, cx, cy + 13)
      ctx.restore()
    }

    const loop = (now: number) => {
      const frameDt = Math.min(100, Math.max(0, now - lastTime))
      lastTime = now

      let current = stateRef.current
      if (current.phase === 'playing') {
        accumulator += frameDt
        let stepped = false
        while (accumulator >= FIXED_STEP_MS && current.phase === 'playing') {
          const steerLeft = keysRef.current.left || touchInputRef.current.left
          const steerRight = keysRef.current.right || touchInputRef.current.right
          const steer = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0)
          const next = stepRacingGame(current, FIXED_STEP_MS, {
            steer,
            accelerate: keysRef.current.up || touchInputRef.current.gas,
            brake: keysRef.current.down || touchInputRef.current.brake,
            nitro: keysRef.current.nitro || touchInputRef.current.nitro,
          })
          if (next !== current) {
            current = next
            stepped = true
            processEvents(current)
          }
          accumulator -= FIXED_STEP_MS
        }
        if (stepped) {
          stateRef.current = current
          if (now - lastUiSync >= 50 || current.phase !== 'playing') {
            setGame(current)
            lastUiSync = now
          }
        }
      } else {
        accumulator = 0
      }

      // Advance popups & particles
      floatingTextsRef.current = floatingTextsRef.current
        .map(ft => ({ ...ft, lifeMs: ft.lifeMs + frameDt }))
        .filter(ft => ft.lifeMs < ft.maxLifeMs)
      particlesRef.current = particlesRef.current
        .map(p => ({ ...p, lifeMs: p.lifeMs + frameDt }))
        .filter(p => p.lifeMs < p.maxLifeMs)

      renderScene(stateRef.current)
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [copy, processEvents])

  const setTouchControl = (key: keyof typeof touchInputRef.current, active: boolean) => {
    touchInputRef.current[key] = active
    setTouchState(prev => (prev[key] === active ? prev : { ...prev, [key]: active }))
  }

  const touchButtonProps = (key: keyof typeof touchInputRef.current) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore on synthetic events
      }
      setTouchControl(key, true)
    },
    onPointerUp: () => setTouchControl(key, false),
    onPointerCancel: () => setTouchControl(key, false),
    onPointerLeave: () => setTouchControl(key, false),
    style: { touchAction: 'none' as const },
  })

  const canSwitchSettings = game.phase === 'idle' || game.phase === 'finished'
  const speedKmh = getSpeedKmh(game.playerSpeed)
  const grade = getRacingGrade(game.score, game.mode)

  const modes: Array<{ id: RacingMode; label: string }> = useMemo(
    () => [
      { id: 'classic', label: copy.modeClassic },
      { id: 'endless', label: copy.modeEndless },
      { id: 'timeattack', label: copy.modeTimeAttack },
    ],
    [copy.modeClassic, copy.modeEndless, copy.modeTimeAttack]
  )

  const difficulties: Array<{ id: RacingDifficulty; label: string }> = useMemo(
    () => [
      { id: 'easy', label: copy.diffEasy },
      { id: 'normal', label: copy.diffNormal },
      { id: 'hard', label: copy.diffHard },
    ],
    [copy.diffEasy, copy.diffHard, copy.diffNormal]
  )

  const lanePct = ((game.playerX + MAX_PLAYER_X) / (MAX_PLAYER_X * 2)) * 100
  const roadMinPct = ((-ROAD_HALF_WIDTH + MAX_PLAYER_X) / (MAX_PLAYER_X * 2)) * 100
  const roadMaxPct = ((ROAD_HALF_WIDTH + MAX_PLAYER_X) / (MAX_PLAYER_X * 2)) * 100

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy badge & toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-lg border border-emerald-200/70 dark:border-emerald-800/70">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{copy.privacyBadge}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {game.phase === 'playing' || game.phase === 'paused' ? (
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-sm font-medium text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {game.phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {game.phase === 'paused' ? copy.resumeBtn : copy.pauseBtn}
              </button>
            ) : null}
            <button
              type="button"
              onClick={game.phase === 'idle' ? handleStart : handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors"
            >
              {game.phase === 'idle' ? <Play className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
              {game.phase === 'idle' ? copy.startBtn : copy.restartBtn}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled(v => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-gray-400" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
          </div>
        </div>

        {/* Mode & Difficulty selector */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.modeLabel}
            </span>
            <div className="inline-flex flex-wrap gap-1.5">
              {modes.map(m => (
                <button
                  key={m.id}
                  type="button"
                  disabled={!canSwitchSettings}
                  onClick={() => handleModeChange(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    game.mode === m.id
                      ? 'bg-rose-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  } ${!canSwitchSettings ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.difficultyLabel}
            </span>
            <div className="inline-flex flex-wrap gap-1.5">
              {difficulties.map(d => (
                <button
                  key={d.id}
                  type="button"
                  disabled={!canSwitchSettings}
                  onClick={() => handleDifficultyChange(d.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    game.difficulty === d.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  } ${!canSwitchSettings ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <StatCard icon={<Trophy className="w-4 h-4 text-amber-500" />} label={copy.scoreLabel} value={game.score.toLocaleString()} />
          <StatCard icon={<Gauge className="w-4 h-4 text-sky-500" />} label={copy.speedLabel} value={`${speedKmh} ${copy.kmhUnit}`} />
          <StatCard icon={<Car className="w-4 h-4 text-indigo-500" />} label={copy.distanceLabel} value={formatDistance(game.distanceM, copy)} />
          <StatCard
            icon={<Sparkles className="w-4 h-4 text-emerald-500" />}
            label={`${copy.levelLabel} · ${copy.comboLabel}`}
            value={`Lv.${game.level} · ${game.combo}×`}
          />
          {game.mode === 'timeattack' ? (
            <StatCard
              icon={<Clock className="w-4 h-4 text-rose-500" />}
              label={copy.timeLabel}
              value={formatTime(game.remainingMs ?? MODE_CONFIGS.timeattack.timeLimitMs ?? 0)}
            />
          ) : (
            <StatCard
              icon={<Heart className="w-4 h-4 text-rose-500" />}
              label={copy.livesLabel}
              value={`${game.lives} / ${game.maxLives}`}
            />
          )}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2.5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <Flame className={`w-3.5 h-3.5 ${game.isNitroActive ? 'text-sky-400 animate-pulse' : 'text-sky-500'}`} />
                {copy.nitroLabel}
              </span>
              <span className="font-mono font-semibold text-gray-800 dark:text-gray-100">{Math.round(game.nitro)}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${game.isNitroActive ? 'bg-sky-400' : 'bg-gradient-to-r from-sky-500 to-cyan-400'}`}
                style={{ width: `${Math.min(100, Math.max(0, game.nitro))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Canvas Arena */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-slate-950 overflow-hidden shadow-lg">
          <div
            ref={containerRef}
            className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[540px] min-h-[280px] select-none"
          >
            <canvas ref={canvasRef} className="block w-full h-full" />

            {/* Idle overlay */}
            {game.phase === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4 text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-600/90 text-white shadow-lg mb-3">
                  <Car className="w-8 h-8" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{copy.idleTitle}</h2>
                <p className="mt-1.5 max-w-md text-xs sm:text-sm text-slate-200">{copy.idleSubtitle}</p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-6 py-3 text-base font-bold text-white shadow-lg shadow-rose-900/40 transition-transform active:scale-95"
                >
                  <Play className="w-5 h-5" />
                  {copy.startBtn}
                </button>
              </div>
            )}

            {/* Paused overlay */}
            {game.phase === 'paused' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 text-center">
                <Pause className="w-12 h-12 text-amber-400 mb-2" />
                <h2 className="text-2xl font-bold text-white">{copy.pausedTitle}</h2>
                <p className="mt-1 text-sm text-slate-300">{copy.pausedHint}</p>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow"
                  >
                    <Play className="w-4 h-4" />
                    {copy.resumeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-700 hover:bg-slate-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {copy.restartBtn}
                  </button>
                </div>
              </div>
            )}

            {/* Finished settlement overlay */}
            {game.phase === 'finished' && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
                <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900/95 p-5 text-center shadow-2xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 text-3xl font-black shadow-lg mb-2">
                    {grade}
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    {game.finishReason === 'time_up' ? copy.finishTimeUp : copy.finishCrashed}
                  </h2>
                  <p className="mt-1 text-3xl font-mono font-extrabold text-amber-400">{game.score.toLocaleString()}</p>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs">
                    <ResultMetric label={copy.distanceLabel} value={formatDistance(game.distanceM, copy)} />
                    <ResultMetric label={copy.topSpeedLabel} value={`${getSpeedKmh(game.topSpeedMps)} ${copy.kmhUnit}`} />
                    <ResultMetric label={copy.overtakesLabel} value={String(game.overtakes)} />
                    <ResultMetric label={copy.nearMissesLabel} value={String(game.nearMisses)} />
                    <ResultMetric label={copy.maxComboLabel} value={`${game.maxCombo}×`} />
                    <ResultMetric label={copy.crashesLabel} value={String(game.crashes)} />
                  </div>

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-2.5 text-sm font-bold text-white shadow transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {copy.playAgainBtn}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Lateral Road Position Bar */}
          <div className="relative h-2 bg-emerald-950 border-t border-slate-800">
            <div
              className="absolute top-0 bottom-0 bg-slate-700"
              style={{ left: `${roadMinPct}%`, width: `${roadMaxPct - roadMinPct}%` }}
            />
            <div
              className={`absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full transition-colors ${
                game.isOffRoad ? 'bg-red-500' : 'bg-rose-400'
              }`}
              style={{ left: `${lanePct}%` }}
            />
          </div>
        </div>

        {/* Touch / On-screen Arcade Pedals (multi-touch ready) */}
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          <button
            type="button"
            {...touchButtonProps('left')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-semibold select-none transition-colors ${
              touchState.left
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{copy.steerLeft}</span>
          </button>
          <button
            type="button"
            {...touchButtonProps('right')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-semibold select-none transition-colors ${
              touchState.right
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
            <span>{copy.steerRight}</span>
          </button>
          <button
            type="button"
            {...touchButtonProps('brake')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-semibold select-none transition-colors ${
              touchState.brake
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <ArrowDown className="w-5 h-5" />
            <span>{copy.brakeBtn}</span>
          </button>
          <button
            type="button"
            {...touchButtonProps('gas')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-semibold select-none transition-colors ${
              touchState.gas
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            <span>{copy.gasBtn}</span>
          </button>
          <button
            type="button"
            {...touchButtonProps('nitro')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 text-xs font-semibold select-none transition-colors ${
              touchState.nitro
                ? 'bg-sky-500 border-sky-400 text-white'
                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/30'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span>{copy.nitroBtn}</span>
          </button>
        </div>

        {/* Session stats + How-to cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white mb-3">
              <Trophy className="w-4 h-4 text-amber-500" />
              {copy.sessionTitle}
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <div className="text-gray-500 dark:text-gray-400">{copy.bestScoreLabel}</div>
                <div className="mt-0.5 font-mono text-base font-bold text-amber-600 dark:text-amber-400">
                  {session.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <div className="text-gray-500 dark:text-gray-400">{copy.bestDistLabel}</div>
                <div className="mt-0.5 font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">
                  {formatDistance(session.bestDistanceM, copy)}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <div className="text-gray-500 dark:text-gray-400">{copy.topSpeedLabel}</div>
                <div className="mt-0.5 font-mono text-base font-bold text-sky-600 dark:text-sky-400">
                  {session.bestSpeedKmh} {copy.kmhUnit}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <div className="text-gray-500 dark:text-gray-400">
                  {copy.runsLabel} / {copy.totalOvertakesLabel}
                </div>
                <div className="mt-0.5 font-mono text-base font-bold text-gray-800 dark:text-gray-100">
                  {session.runs} / {session.totalOvertakes}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">{copy.privacyNote}</p>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white mb-2">
              <Info className="w-4 h-4 text-sky-500" />
              {copy.controlsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-3">
              {copy.controlsHint}
            </p>
            <h4 className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
              {copy.tipsTitle}
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
              {copy.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 p-2.5">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[10px] font-bold flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2.5 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-0.5">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="font-mono text-base font-bold text-gray-900 dark:text-white truncate">{value}</div>
    </div>
  )
}

function ResultMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-800/80 px-3 py-2 flex items-center justify-between gap-2">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono font-bold text-white">{value}</span>
    </div>
  )
}
