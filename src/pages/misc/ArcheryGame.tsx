import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Crosshair,
  Eye,
  EyeOff,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  ARCHERY_MODES,
  DEFAULT_POWER,
  FIXED_STEP_MS,
  MAX_POWER,
  MIN_POWER,
  RING_COUNT,
  RING_WIDTH,
  TARGET_RADIUS,
  TARGET_SHAKE_DURATION_MS,
  X_RING_RADIUS,
  cancelDraw,
  createGame,
  getAverageScore,
  getEffectiveAim,
  getRemainingArrows,
  nudgeAim,
  predictImpact,
  resetRound,
  sampleArrowAtTime,
  setAim,
  setMode,
  shootArrow,
  startDraw,
  stepGame,
  toggleSway,
  toggleWind,
  type ArcheryMode,
  type ArcheryState,
  type RatingGrade,
  type RingColor,
  type ShotRecord,
} from '../../lib/archeryGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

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

interface FloatingCallout {
  text: string
  subText?: string
  x: number
  y: number
  color: string
  lifeMs: number
  maxLifeMs: number
}

interface SessionStats {
  rounds: number
  bestScore: number
  bestPct: number
  bestMode: ArcheryMode
  totalX: number
  totalBull: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  arrowsLeftLabel: string
  windLabel: string
  calmLabel: string
  bestLabel: string
  modeShort: string
  modeStandard: string
  modeLong: string
  arrowsSuffix: string
  windToggle: string
  swayToggle: string
  hintToggle: string
  soundOn: string
  soundOff: string
  restartBtn: string
  playAgainBtn: string
  cancelDrawBtn: string
  fireHintBtn: string
  scorecardTitle: string
  avgLabel: string
  bullseyeLabel: string
  xCountLabel: string
  missLabel: string
  driftLabel: string
  dropLabel: string
  powerLabel: string
  lastShotLabel: string
  elevationLabel: string
  windFromLeft: string
  windFromRight: string
  missShort: string
  roundCompleteTitle: string
  newBestBadge: string
  controlsTitle: string
  controlsHint: string
  rulesTitle: string
  rulesList: string[]
  ratingLabels: Record<RatingGrade, string>
  onText: string
  offText: string
  waitingShot: string
  drawReadyText: string
  drawHoldText: string
  flyingText: string
  noShotsYet: string
  roundsPlayedLabel: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传不保存',
    privacyNote: '所有计算与画面渲染均在浏览器本地完成，零网络请求，不写入 localStorage（最佳成绩仅保留在当前页面内存中）。',
    scoreLabel: '当前得分',
    arrowsLeftLabel: '剩余箭数',
    windLabel: '当前风速',
    calmLabel: '无风',
    bestLabel: '本页最佳',
    modeShort: '短距 30m',
    modeStandard: '标准 50m',
    modeLong: '远距 70m',
    arrowsSuffix: '箭',
    windToggle: '横风',
    swayToggle: '晃动',
    hintToggle: '落点辅助',
    soundOn: '音效开',
    soundOff: '音效关',
    restartBtn: '重新开局',
    playAgainBtn: '再来一轮',
    cancelDrawBtn: '收弓取消',
    fireHintBtn: '按住发射',
    scorecardTitle: '箭靶记分卡',
    avgLabel: '箭均',
    bullseyeLabel: '十环',
    xCountLabel: '内十环(X)',
    missLabel: '脱靶',
    driftLabel: '风偏',
    dropLabel: '下坠',
    powerLabel: '力度',
    lastShotLabel: '上一箭',
    elevationLabel: '侧视弹道',
    windFromLeft: '吹向右 →',
    windFromRight: '← 吹向左',
    missShort: '脱靶',
    roundCompleteTitle: '本轮结束',
    newBestBadge: '刷新本页最佳！',
    controlsTitle: '操作方式',
    controlsHint: '鼠标移动或触屏拖动瞄准；按住左键/触摸/空格拉弓蓄力，松开放箭；Esc 取消拉弓，方向键/WASD 微调准星。',
    rulesTitle: '计分与风偏说明',
    rulesList: [
      '采用标准 10 环同心靶面：金环 10/9 分（中心虚线为内十环 X 记作同分优先统计）、红环 8/7、蓝环 6/5、黑环 4/3、白环 2/1，靶外脱靶 0 分。',
      '每箭释放后受重力下坠与横风漂移共同影响：距离越远或拉弓力度越低，飞行时间越长，下坠与风偏也越明显。',
      '评级标准：S ≥ 90%、A ≥ 78%、B ≥ 62%、C ≥ 45%、D < 45%。可通过顶部按钮切换横风、呼吸晃动与落点辅助线。',
    ],
    ratingLabels: {
      S: '神射手',
      A: '精英射手',
      B: '熟练射手',
      C: '进阶射手',
      D: '入门新手',
    },
    onText: '开',
    offText: '关',
    waitingShot: '移动瞄准，按住蓄力松开放箭',
    drawReadyText: '已满弓，稳住呼吸松开放箭！',
    drawHoldText: '正在拉弓蓄力…',
    flyingText: '箭矢飞行中…',
    noShotsYet: '尚未射箭，瞄准靶心开始你的第一箭。',
    roundsPlayedLabel: '已完成轮次',
  },
  'en-US': {
    privacyBadge: 'Local Only · No Uploads or Storage',
    privacyNote: 'Runs entirely in your browser with zero network requests and zero localStorage persistence (best scores stay in page memory only).',
    scoreLabel: 'Score',
    arrowsLeftLabel: 'Arrows Left',
    windLabel: 'Wind',
    calmLabel: 'Calm',
    bestLabel: 'Session Best',
    modeShort: 'Short 30m',
    modeStandard: 'Standard 50m',
    modeLong: 'Long 70m',
    arrowsSuffix: 'arrows',
    windToggle: 'Wind',
    swayToggle: 'Sway',
    hintToggle: 'Wind/Drop Guide',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    cancelDrawBtn: 'Cancel Draw',
    fireHintBtn: 'Hold to Draw',
    scorecardTitle: 'Round Scorecard',
    avgLabel: 'Avg',
    bullseyeLabel: '10s',
    xCountLabel: 'X-Rings',
    missLabel: 'Misses',
    driftLabel: 'Drift',
    dropLabel: 'Drop',
    powerLabel: 'Power',
    lastShotLabel: 'Last Shot',
    elevationLabel: 'Side Arc',
    windFromLeft: 'Right →',
    windFromRight: '← Left',
    missShort: 'MISS',
    roundCompleteTitle: 'Round Complete',
    newBestBadge: 'New Session Best!',
    controlsTitle: 'Controls',
    controlsHint: 'Move mouse or drag touch to aim. Hold click, touch, or Space to draw the bow; release to loose. Esc cancels draw; Arrows/WASD fine-tune.',
    rulesTitle: 'Scoring & Ballistics',
    rulesList: [
      'Standard 10-ring target face: Gold 10/9 (inner dashed X-ring breaks ties), Red 8/7, Blue 6/5, Black 4/3, White 2/1, and 0 for a miss.',
      'Arrows experience both gravity drop and crosswind drift. Longer distances or lower draw power extend flight time, increasing both drop and drift.',
      'Grades: S ≥ 90%, A ≥ 78%, B ≥ 62%, C ≥ 45%, D < 45%. Toggle crosswind, breath sway, or the landing guide from the toolbar anytime.',
    ],
    ratingLabels: {
      S: 'Master',
      A: 'Sharpshooter',
      B: 'Marksman',
      C: 'Archer',
      D: 'Novice',
    },
    onText: 'On',
    offText: 'Off',
    waitingShot: 'Aim sight, hold to draw, release to shoot',
    drawReadyText: 'Full draw! Steady and release!',
    drawHoldText: 'Drawing bowstring…',
    flyingText: 'Arrow in flight…',
    noShotsYet: 'No arrows shot yet. Aim at the gold and loose your first arrow.',
    roundsPlayedLabel: 'Rounds',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル実行・送信保存なし',
    privacyNote: 'すべての計算と描画はブラウザ内で完結します。通信なし、localStorage 保存なし（ベスト記録はこのページのメモリ内のみ）。',
    scoreLabel: 'スコア',
    arrowsLeftLabel: '残り矢数',
    windLabel: '現在の風速',
    calmLabel: '無風',
    bestLabel: 'セッション最高',
    modeShort: '短距離 30m',
    modeStandard: '標準 50m',
    modeLong: '遠距離 70m',
    arrowsSuffix: '本',
    windToggle: '横風',
    swayToggle: '手ブレ',
    hintToggle: '着弾ガイド',
    soundOn: '効果音ON',
    soundOff: '消音',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度',
    cancelDrawBtn: '引き戻し',
    fireHintBtn: '長押しで発射',
    scorecardTitle: 'スコアカード',
    avgLabel: '平均',
    bullseyeLabel: '10点',
    xCountLabel: 'Xリング',
    missLabel: '外れ',
    driftLabel: '風偏',
    dropLabel: '落下',
    powerLabel: 'パワー',
    lastShotLabel: '直前の一射',
    elevationLabel: '側面弾道',
    windFromLeft: '右向き →',
    windFromRight: '← 左向き',
    missShort: 'MISS',
    roundCompleteTitle: 'ラウンド終了',
    newBestBadge: '自己ベスト更新！',
    controlsTitle: '操作方法',
    controlsHint: 'マウス移動またはタッチドラッグで照準。クリック／タッチ／スペース長押しで弓を引き、離して放ちます。Esc でキャンセル、矢印／WASD で微調整。',
    rulesTitle: '採点・弾道ルール',
    rulesList: [
      '標準 10 リング標的：金 10/9（中央破線内は X 記録）、赤 8/7、青 6/5、黒 4/3、白 2/1、的外れは 0 点です。',
      '矢は重力による落下と横風の流されを同時に受けます。距離が遠いほど、また引きパワーが弱いほど飛行時間が延び、影響が大きくなります。',
      'ランク基準：S ≥ 90%、A ≥ 78%、B ≥ 62%、C ≥ 45%、D < 45%。上部ボタンから横風・呼吸ブレ・着弾ガイドをいつでも切替できます。',
    ],
    ratingLabels: {
      S: '達人',
      A: '上級者',
      B: '中級者',
      C: '初級者',
      D: '見習い',
    },
    onText: 'ON',
    offText: 'OFF',
    waitingShot: '照準を合わせ、長押しで引いて離すと発射',
    drawReadyText: 'フルドロー！呼吸を合わせて放とう',
    drawHoldText: '弓を引き絞り中…',
    flyingText: '飛行中…',
    noShotsYet: 'まだ射っていません。金色の的を狙って一射目を放とう。',
    roundsPlayedLabel: 'プレイ回数',
  },
}

function getLocale(language: string): SupportedLocale {
  if (language === 'en-US' || language === 'ja-JP') return language
  return 'zh-CN'
}

// Synthesized Web Audio SFX (zero external files).
class ArcheryAudio {
  private ctx: AudioContext | null = null

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      try {
        this.ctx = new AC()
      } catch {
        return null
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  playRelease(power: number) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime

    // Bowstring twang
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    const baseFreq = 115 + power * 65
    osc.frequency.setValueAtTime(baseFreq * 1.45, now)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, now + 0.16)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.18 + power * 0.08, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.23)

    // Brief arrow whoosh (filtered noise)
    const bufferSize = Math.floor(ctx.sampleRate * 0.18)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.38))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(900 + power * 1000, now)
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.18)
    filter.Q.value = 1.6
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.14, now)
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    noise.connect(filter)
    filter.connect(nGain)
    nGain.connect(ctx.destination)
    noise.start(now)
  }

  playImpact(record: ShotRecord) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime

    if (record.isMiss) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(95, now)
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14)
      gain.gain.setValueAtTime(0.16, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.17)
      return
    }

    // Crisp straw-target thunk
    const body = ctx.createOscillator()
    const bGain = ctx.createGain()
    body.type = 'triangle'
    body.frequency.setValueAtTime(175, now)
    body.frequency.exponentialRampToValueAtTime(52, now + 0.11)
    bGain.gain.setValueAtTime(0.28, now)
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
    body.connect(bGain)
    bGain.connect(ctx.destination)
    body.start(now)
    body.stop(now + 0.13)

    // Bright reward chime on 9, 10, or X-ring
    if (record.score >= 9) {
      const freqs = record.isX ? [784, 1046.5, 1318.5] : record.isBullseye ? [659.25, 987.77] : [587.33]
      freqs.forEach((f, idx) => {
        const chime = ctx.createOscillator()
        const cGain = ctx.createGain()
        const start = now + idx * 0.055
        chime.type = 'sine'
        chime.frequency.setValueAtTime(f, start)
        cGain.gain.setValueAtTime(0.0001, start)
        cGain.gain.linearRampToValueAtTime(0.11, start + 0.01)
        cGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34)
        chime.connect(cGain)
        cGain.connect(ctx.destination)
        chime.start(start)
        chime.stop(start + 0.36)
      })
    }
  }
}

function ringBadgeClasses(color: RingColor): string {
  switch (color) {
    case 'gold':
      return 'bg-amber-400 text-slate-900 border-amber-500'
    case 'red':
      return 'bg-red-500 text-white border-red-600'
    case 'blue':
      return 'bg-sky-500 text-white border-sky-600'
    case 'black':
      return 'bg-slate-800 text-white border-slate-700'
    case 'white':
      return 'bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-200 dark:text-slate-900'
    default:
      return 'bg-slate-200/80 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
  }
}

function ratingColorClass(grade: RatingGrade): string {
  switch (grade) {
    case 'S':
      return 'from-amber-300 via-yellow-400 to-orange-500 text-slate-900'
    case 'A':
      return 'from-emerald-400 to-teal-500 text-white'
    case 'B':
      return 'from-sky-400 to-blue-500 text-white'
    case 'C':
      return 'from-indigo-400 to-violet-500 text-white'
    default:
      return 'from-slate-400 to-slate-500 text-white'
  }
}

// Compute canvas coordinate projection mapping target units <-> CSS pixels.
function getSceneLayout(width: number, height: number, distanceM: number) {
  const cx = width * 0.5
  const horizonY = height * 0.55
  const targetCenterY = height * 0.435
  // Subtle perspective size change by shooting distance.
  const baseRadius = Math.min(width * 0.23, height * 0.305)
  const distScale = distanceM === 30 ? 1.12 : distanceM === 70 ? 0.86 : 1.0
  const targetRadiusPx = baseRadius * distScale
  const pxPerUnit = targetRadiusPx / TARGET_RADIUS
  return { cx, horizonY, targetCenterY, targetRadiusPx, pxPerUnit }
}

function targetToScreen(
  tx: number,
  ty: number,
  cx: number,
  cy: number,
  pxPerUnit: number,
): { x: number; y: number } {
  // Target physics +Y is UP; canvas +Y is DOWN.
  return { x: cx + tx * pxPerUnit, y: cy - ty * pxPerUnit }
}

function screenToTarget(
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  pxPerUnit: number,
): { x: number; y: number } {
  return { x: (sx - cx) / pxPerUnit, y: (cy - sy) / pxPerUnit }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export default function ArcheryGame() {
  const { language } = useI18n()
  const locale = getLocale(language)
  const t = COPY[locale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioRef = useRef<ArcheryAudio | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const calloutsRef = useRef<FloatingCallout[]>([])
  const keysRef = useRef<Set<string>>(new Set())
  const spaceHoldingRef = useRef(false)
  const pointerDrawingRef = useRef(false)
  const animTimeRef = useRef(0)

  const [gameState, setGameState] = useState<ArcheryState>(() => createGame({ mode: 'standard' }))
  const stateRef = useRef<ArcheryState>(gameState)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const soundEnabledRef = useRef(soundEnabled)
  const [showHint, setShowHint] = useState(true)
  const showHintRef = useRef(showHint)
  const [newBestFlag, setNewBestFlag] = useState(false)
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    rounds: 0,
    bestScore: 0,
    bestPct: 0,
    bestMode: 'standard',
    totalX: 0,
    totalBull: 0,
  })

  useEffect(() => {
    stateRef.current = gameState
  }, [gameState])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    showHintRef.current = showHint
  }, [showHint])

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new ArcheryAudio()
    }
    return audioRef.current
  }, [])

  const spawnImpactEffects = useCallback((record: ShotRecord, currentState: ArcheryState) => {
    const canvas = canvasRef.current
    const width = canvas?.clientWidth || 800
    const height = canvas?.clientHeight || 500
    const layout = getSceneLayout(width, height, currentState.distanceM)
    const pt = targetToScreen(record.impactX, record.impactY, layout.cx, layout.targetCenterY, layout.pxPerUnit)

    const label = record.isMiss ? t.missShort : record.isX ? '10X!' : `${record.score}`
    const color =
      record.score === 10
        ? '#facc15'
        : record.score === 9
          ? '#fde047'
          : record.score >= 7
            ? '#f87171'
            : record.score >= 5
              ? '#38bdf8'
              : record.isMiss
                ? '#94a3b8'
                : '#ffffff'

    const subText =
      record.isX
        ? 'BULLSEYE'
        : record.score === 10
          ? 'CENTER'
          : !record.isMiss && Math.abs(record.driftX) >= 4
            ? `${record.driftX > 0 ? '+' : ''}${record.driftX.toFixed(1)}`
            : undefined

    calloutsRef.current.push({
      text: label,
      subText,
      x: pt.x,
      y: pt.y - 18,
      color,
      lifeMs: 0,
      maxLifeMs: 1200,
    })

    if (record.score >= 8) {
      const count = record.isX ? 28 : record.score === 10 ? 20 : 12
      const palette = record.score >= 9 ? ['#fef08a', '#facc15', '#fb923c', '#ffffff'] : ['#fca5a5', '#f87171', '#ffffff']
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35
        const speed = 65 + Math.random() * 145
        particlesRef.current.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 35,
          lifeMs: 0,
          maxLifeMs: 520 + Math.random() * 340,
          size: 2.5 + Math.random() * 3.5,
          color: palette[i % palette.length],
        })
      }
    } else if (!record.isMiss) {
      for (let i = 0; i < 6; i += 1) {
        const ang = Math.random() * Math.PI * 2
        const speed = 35 + Math.random() * 65
        particlesRef.current.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 15,
          lifeMs: 0,
          maxLifeMs: 320 + Math.random() * 200,
          size: 2 + Math.random() * 2,
          color: '#e2e8f0',
        })
      }
    }
  }, [t.missShort])

  const commitState = useCallback((next: ArcheryState, syncReact = true) => {
    stateRef.current = next
    if (syncReact) setGameState(next)
  }, [])

  const handleRestart = useCallback(() => {
    particlesRef.current = []
    calloutsRef.current = []
    pointerDrawingRef.current = false
    spaceHoldingRef.current = false
    setNewBestFlag(false)
    commitState(resetRound(stateRef.current))
  }, [commitState])

  const handleModeChange = useCallback((mode: ArcheryMode) => {
    particlesRef.current = []
    calloutsRef.current = []
    pointerDrawingRef.current = false
    spaceHoldingRef.current = false
    setNewBestFlag(false)
    commitState(setMode(stateRef.current, mode))
  }, [commitState])

  const handleToggleWind = useCallback(() => {
    commitState(toggleWind(stateRef.current))
  }, [commitState])

  const handleToggleSway = useCallback(() => {
    commitState(toggleSway(stateRef.current))
  }, [commitState])

  const handleCancelDraw = useCallback(() => {
    pointerDrawingRef.current = false
    spaceHoldingRef.current = false
    commitState(cancelDraw(stateRef.current))
  }, [commitState])

  const releaseShot = useCallback(() => {
    const cur = stateRef.current
    if (cur.phase !== 'drawing') return
    const next = shootArrow(cur, cur.drawPower)
    if (next !== cur) {
      if (soundEnabledRef.current) ensureAudio().playRelease(cur.drawPower)
      commitState(next)
    }
  }, [commitState, ensureAudio])

  // Pointer handlers on canvas (direct aiming + hold-to-draw + release-to-shoot).
  const updateAimFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const cur = stateRef.current
      if (cur.phase === 'flying' || cur.phase === 'finished') return
      const sx = clientX - rect.left
      const sy = clientY - rect.top
      const layout = getSceneLayout(rect.width, rect.height, cur.distanceM)
      const tp = screenToTarget(sx, sy, layout.cx, layout.targetCenterY, layout.pxPerUnit)
      const next = setAim(cur, tp.x, tp.y)
      if (next !== cur) commitState(next, false)
    },
    [commitState],
  )

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const cur = stateRef.current
      if (cur.phase === 'flying' || cur.phase === 'finished') return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      updateAimFromPointer(e.clientX, e.clientY)
      const started = startDraw(stateRef.current, MIN_POWER)
      if (started !== stateRef.current) {
        pointerDrawingRef.current = true
        ensureAudio()
        commitState(started)
      }
    },
    [commitState, ensureAudio, updateAimFromPointer],
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      updateAimFromPointer(e.clientX, e.clientY)
    },
    [updateAimFromPointer],
  )

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
      if (!pointerDrawingRef.current) return
      pointerDrawingRef.current = false
      releaseShot()
    },
    [releaseShot],
  )

  const handlePointerCancel = useCallback(() => {
    if (!pointerDrawingRef.current) return
    pointerDrawingRef.current = false
    commitState(cancelDraw(stateRef.current))
  }, [commitState])

  // Keyboard controls.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault()
        }
      }

      keysRef.current.add(code)

      if (code === 'Escape') {
        if (stateRef.current.phase === 'drawing') {
          handleCancelDraw()
        }
        return
      }

      if (code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        handleRestart()
        return
      }

      if (code === 'Space' && !e.repeat) {
        const cur = stateRef.current
        if (cur.phase === 'aiming') {
          spaceHoldingRef.current = true
          ensureAudio()
          commitState(startDraw(cur, MIN_POWER))
        } else if (cur.phase === 'finished') {
          handleRestart()
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code)
      if (e.code === 'Space' && spaceHoldingRef.current) {
        spaceHoldingRef.current = false
        releaseShot()
      }
    }

    const onBlur = () => {
      keysRef.current.clear()
      if (spaceHoldingRef.current || pointerDrawingRef.current) {
        spaceHoldingRef.current = false
        pointerDrawingRef.current = false
        commitState(cancelDraw(stateRef.current))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [commitState, ensureAudio, handleCancelDraw, handleRestart, releaseShot])

  // Render scene helper (called inside requestAnimationFrame).
  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, state: ArcheryState, nowSec: number) => {
      const layout = getSceneLayout(width, height, state.distanceM)
      const { cx, horizonY, targetCenterY, targetRadiusPx, pxPerUnit } = layout

      // Subtle shake on target impact.
      let shakeX = 0
      let shakeY = 0
      if (state.targetShakeMs > 0) {
        const intensity = (state.targetShakeMs / TARGET_SHAKE_DURATION_MS) * 5.5
        shakeX = Math.sin(state.targetShakeMs * 0.42) * intensity
        shakeY = Math.cos(state.targetShakeMs * 0.56) * intensity * 0.65
      }
      const tcx = cx + shakeX
      const tcy = targetCenterY + shakeY

      // 1. Sky gradient (crisp daylight outdoor range)
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY)
      sky.addColorStop(0, '#3b82f6')
      sky.addColorStop(0.55, '#7dd3fc')
      sky.addColorStop(1, '#e0f2fe')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, horizonY + 8)

      // Subtle sun glow upper left
      const sunX = width * 0.16
      const sunY = height * 0.16
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, width * 0.24)
      sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.85)')
      sunGlow.addColorStop(0.25, 'rgba(254, 243, 199, 0.35)')
      sunGlow.addColorStop(1, 'rgba(254, 243, 199, 0)')
      ctx.fillStyle = sunGlow
      ctx.fillRect(0, 0, width, horizonY)

      // Drifting clouds influenced subtly by wind direction.
      const windDriftDir = state.windEnabled ? state.windMps * 0.35 : 0.4
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
      const clouds = [
        { base: 0.12, y: 0.16, s: 1.0, speed: 6 },
        { base: 0.48, y: 0.11, s: 1.25, speed: 4.5 },
        { base: 0.82, y: 0.19, s: 0.9, speed: 5.5 },
      ]
      for (const c of clouds) {
        const span = width + 220
        const rawX = (c.base * width + nowSec * (c.speed + windDriftDir * 5)) % span
        const cxCloud = rawX < -110 ? rawX + span : rawX - 110
        const cyCloud = c.y * height
        ctx.beginPath()
        ctx.arc(cxCloud, cyCloud, 20 * c.s, 0, Math.PI * 2)
        ctx.arc(cxCloud + 22 * c.s, cyCloud - 8 * c.s, 25 * c.s, 0, Math.PI * 2)
        ctx.arc(cxCloud + 48 * c.s, cyCloud, 18 * c.s, 0, Math.PI * 2)
        ctx.fill()
      }

      // 2. Distant rolling hills
      ctx.fillStyle = '#60a58b'
      ctx.beginPath()
      ctx.moveTo(0, horizonY)
      ctx.quadraticCurveTo(width * 0.22, horizonY - height * 0.11, width * 0.48, horizonY - height * 0.04)
      ctx.quadraticCurveTo(width * 0.75, horizonY - height * 0.13, width, horizonY - height * 0.03)
      ctx.lineTo(width, horizonY + 12)
      ctx.lineTo(0, horizonY + 12)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#3f8a62'
      ctx.beginPath()
      ctx.moveTo(0, horizonY + 4)
      ctx.quadraticCurveTo(width * 0.18, horizonY - height * 0.055, width * 0.36, horizonY - height * 0.01)
      ctx.quadraticCurveTo(width * 0.65, horizonY - height * 0.08, width, horizonY - height * 0.015)
      ctx.lineTo(width, horizonY + 20)
      ctx.lineTo(0, horizonY + 20)
      ctx.closePath()
      ctx.fill()

      // Distant trees along berm
      ctx.fillStyle = '#2e6f4a'
      const treeStep = Math.max(26, width / 26)
      for (let tx = -10; tx < width + 20; tx += treeStep) {
        const distFromCenter = Math.abs(tx - width * 0.5) / (width * 0.5)
        const h = (14 + Math.sin(tx * 0.17) * 6 + distFromCenter * 10) * (height / 500)
        ctx.beginPath()
        ctx.arc(tx, horizonY - h * 0.35, h * 0.78, 0, Math.PI * 2)
        ctx.fill()
      }

      // 3. Mowed grass field with perspective lanes
      const grass = ctx.createLinearGradient(0, horizonY, 0, height)
      grass.addColorStop(0, '#4ca154')
      grass.addColorStop(0.55, '#3b8c47')
      grass.addColorStop(1, '#266833')
      ctx.fillStyle = grass
      ctx.fillRect(0, horizonY, width, height - horizonY)

      // Alternating horizontal turf stripes for depth perception
      const stripeCount = 8
      for (let i = 0; i < stripeCount; i += 1) {
        if (i % 2 === 0) continue
        const p0 = i / stripeCount
        const p1 = (i + 1) / stripeCount
        const y0 = horizonY + Math.pow(p0, 1.45) * (height - horizonY)
        const y1 = horizonY + Math.pow(p1, 1.45) * (height - horizonY)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)'
        ctx.fillRect(0, y0, width, y1 - y0)
      }

      // Shooting lane chalk lines converging toward target
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
      ctx.lineWidth = 1.5
      const laneTopHalf = targetRadiusPx * 1.45
      const laneBotHalf = width * 0.44
      ctx.beginPath()
      ctx.moveTo(cx - laneTopHalf, horizonY + 8)
      ctx.lineTo(cx - laneBotHalf, height)
      ctx.moveTo(cx + laneTopHalf, horizonY + 8)
      ctx.lineTo(cx + laneBotHalf, height)
      ctx.stroke()

      // Low wooden safety fence behind target
      const fenceY = horizonY + 8
      ctx.fillStyle = '#6b4c32'
      ctx.fillRect(0, fenceY - 12, width, 4)
      ctx.fillRect(0, fenceY - 4, width, 3)
      for (let fx = 20; fx < width; fx += 72) {
        ctx.fillRect(fx, fenceY - 18, 5, 24)
      }

      // 4. Windsock / pennant pole beside the target
      const poleX = Math.min(width - 42, cx + targetRadiusPx * 1.52)
      const poleBottomY = tcy + targetRadiusPx * 1.18
      const poleTopY = tcy - targetRadiusPx * 0.92
      ctx.fillStyle = '#475569'
      ctx.fillRect(poleX - 2.5, poleTopY, 5, poleBottomY - poleTopY)
      ctx.fillStyle = '#94a3b8'
      ctx.beginPath()
      ctx.arc(poleX, poleTopY, 4, 0, Math.PI * 2)
      ctx.fill()

      // Dynamic windsock reflecting windMps magnitude & direction
      const maxWind = ARCHERY_MODES[state.mode].maxWindMps
      const windVal = state.windEnabled ? state.windMps : 0
      const windStrength = Math.min(1, Math.abs(windVal) / maxWind)
      const windDir = windVal >= 0 ? 1 : -1
      const sockLen = 22 + windStrength * 56
      const droop = (1 - windStrength) * 32
      const flutter = Math.sin(nowSec * (4 + windStrength * 14)) * (3 + windStrength * 5)
      const sockBaseY = poleTopY + 8

      const segs = 5
      for (let s = 0; s < segs; s += 1) {
        const u0 = s / segs
        const u1 = (s + 1) / segs
        const x0 = poleX + windDir * u0 * sockLen
        const y0 = sockBaseY + u0 * droop + Math.sin(nowSec * (5 + windStrength * 12) + s * 1.1) * (u0 * flutter)
        const x1 = poleX + windDir * u1 * sockLen
        const y1 = sockBaseY + u1 * droop + Math.sin(nowSec * (5 + windStrength * 12) + (s + 1) * 1.1) * (u1 * flutter)
        const h0 = 13 * (1 - u0 * 0.45)
        const h1 = 13 * (1 - u1 * 0.45)
        ctx.fillStyle = s % 2 === 0 ? '#ef4444' : '#ffffff'
        ctx.beginPath()
        ctx.moveTo(x0, y0 - h0 / 2)
        ctx.lineTo(x1, y1 - h1 / 2)
        ctx.lineTo(x1, y1 + h1 / 2)
        ctx.lineTo(x0, y0 + h0 / 2)
        ctx.closePath()
        ctx.fill()
      }

      // 5. Target ground shadow & wooden A-frame easel stand
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)'
      ctx.beginPath()
      ctx.ellipse(tcx, tcy + targetRadiusPx * 1.32, targetRadiusPx * 1.05, targetRadiusPx * 0.14, 0, 0, Math.PI * 2)
      ctx.fill()

      const legTopY = tcy - targetRadiusPx * 0.92
      const legBotY = tcy + targetRadiusPx * 1.32
      ctx.strokeStyle = '#78502e'
      ctx.lineWidth = Math.max(7, targetRadiusPx * 0.085)
      ctx.lineCap = 'round'
      // Left leg
      ctx.beginPath()
      ctx.moveTo(tcx - targetRadiusPx * 0.34, legTopY)
      ctx.lineTo(tcx - targetRadiusPx * 0.78, legBotY)
      ctx.stroke()
      // Right leg
      ctx.beginPath()
      ctx.moveTo(tcx + targetRadiusPx * 0.34, legTopY)
      ctx.lineTo(tcx + targetRadiusPx * 0.78, legBotY)
      ctx.stroke()
      // Rear brace shadow
      ctx.strokeStyle = '#5c3b20'
      ctx.lineWidth = Math.max(5, targetRadiusPx * 0.065)
      ctx.beginPath()
      ctx.moveTo(tcx, legTopY + targetRadiusPx * 0.1)
      ctx.lineTo(tcx, legBotY - targetRadiusPx * 0.05)
      ctx.stroke()

      // Straw buttress backing behind target face
      const buttressR = targetRadiusPx * 1.13
      ctx.fillStyle = '#c29b61'
      ctx.beginPath()
      ctx.arc(tcx, tcy, buttressR, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#8b6938'
      ctx.lineWidth = 3
      ctx.stroke()

      // Concentric target paper rings (10 rings, outer 1..inner 10)
      const ringFills: Record<number, string> = {
        1: '#f8fafc',
        2: '#f1f5f9',
        3: '#1e293b',
        4: '#0f172a',
        5: '#0284c7',
        6: '#0ea5e9',
        7: '#dc2626',
        8: '#ef4444',
        9: '#facc15',
        10: '#fde047',
      }
      for (let ring = 1; ring <= RING_COUNT; ring += 1) {
        const outerR = ((RING_COUNT + 1 - ring) * RING_WIDTH) * pxPerUnit
        ctx.fillStyle = ringFills[ring]
        ctx.beginPath()
        ctx.arc(tcx, tcy, outerR, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = ring === 4 || ring === 3 ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.55)'
        ctx.lineWidth = ring === 1 ? 1.5 : 1
        ctx.stroke()
      }

      // Inner X-ring dashed circle & tiny center cross
      ctx.save()
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.arc(tcx, tcy, X_RING_RADIUS * pxPerUnit, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(tcx - 4, tcy)
      ctx.lineTo(tcx + 4, tcy)
      ctx.moveTo(tcx, tcy - 4)
      ctx.lineTo(tcx, tcy + 4)
      ctx.stroke()
      ctx.restore()

      // Subtle glossy highlight across target face
      const targetSheen = ctx.createRadialGradient(
        tcx - targetRadiusPx * 0.25,
        tcy - targetRadiusPx * 0.28,
        targetRadiusPx * 0.05,
        tcx,
        tcy,
        targetRadiusPx,
      )
      targetSheen.addColorStop(0, 'rgba(255,255,255,0.18)')
      targetSheen.addColorStop(1, 'rgba(0,0,0,0.08)')
      ctx.fillStyle = targetSheen
      ctx.beginPath()
      ctx.arc(tcx, tcy, targetRadiusPx, 0, Math.PI * 2)
      ctx.fill()

      // Tiny ring numbers along horizontal & vertical axes
      if (targetRadiusPx >= 75) {
        ctx.font = `600 ${Math.max(8, Math.round(pxPerUnit * 5.2))}px Inter, system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (let ring = 1; ring <= 9; ring += 1) {
          const midR = ((RING_COUNT + 0.5 - ring) * RING_WIDTH) * pxPerUnit
          ctx.fillStyle = ring === 3 || ring === 4 ? '#e2e8f0' : ring === 5 || ring === 6 || ring === 7 || ring === 8 ? '#ffffff' : '#0f172a'
          ctx.fillText(String(ring), tcx, tcy + midR)
        }
      }

      // 6. Landed arrows stuck in the target
      for (let i = 0; i < state.landedArrows.length; i += 1) {
        const shot = state.landedArrows[i]
        if (shot.isMiss && Math.hypot(shot.impactX, shot.impactY) > 155) continue
        const isLatest = i === state.landedArrows.length - 1
        const tip = targetToScreen(shot.impactX, shot.impactY, tcx, tcy, pxPerUnit)
        // Perspective stick-out vector (points back toward shooter slightly downward-right)
        const angle = 0.42 + (shot.windMps * 0.015)
        const shaftLen = Math.max(18, targetRadiusPx * 0.28)
        const tailX = tip.x + Math.sin(angle) * shaftLen * 0.65
        const tailY = tip.y + Math.cos(angle) * shaftLen * 0.62

        // Ground/face shadow of arrow shaft
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(tip.x, tip.y)
        ctx.lineTo(tailX + 4, tailY + 5)
        ctx.stroke()

        // Tiny puncture hole
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'
        ctx.beginPath()
        ctx.arc(tip.x, tip.y, isLatest ? 3.2 : 2.5, 0, Math.PI * 2)
        ctx.fill()

        // Highlight halo on latest arrow
        if (isLatest) {
          ctx.strokeStyle = '#facc15'
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ctx.arc(tip.x, tip.y, 7.5 + Math.sin(nowSec * 7) * 1.5, 0, Math.PI * 2)
          ctx.stroke()
        }

        // Carbon arrow shaft
        ctx.strokeStyle = isLatest ? '#f8fafc' : '#334155'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(tip.x, tip.y)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()

        // Fletching vanes near nock
        ctx.strokeStyle = shot.isBullseye ? '#facc15' : '#ef4444'
        ctx.lineWidth = 3.2
        const fx = tip.x + (tailX - tip.x) * 0.78
        const fy = tip.y + (tailY - tip.y) * 0.78
        ctx.beginPath()
        ctx.moveTo(fx, fy)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()

        // Bright nock cap
        ctx.fillStyle = isLatest ? '#fde047' : '#fb7185'
        ctx.beginPath()
        ctx.arc(tailX, tailY, 2.4, 0, Math.PI * 2)
        ctx.fill()
      }

      // 7. Optional Wind/Drop hint reticle (shows predicted impact excluding sway)
      if (showHintRef.current && (state.phase === 'aiming' || state.phase === 'drawing')) {
        const power = state.phase === 'drawing' ? state.drawPower : DEFAULT_POWER
        const pred = predictImpact(state, power, { ignoreSway: true })
        if (pred) {
          const hintPt = targetToScreen(pred.impactX, pred.impactY, tcx, tcy, pxPerUnit)
          const aimPt = targetToScreen(state.aimX, state.aimY, tcx, tcy, pxPerUnit)
          // Subtle dashed line connecting sight pin to predicted impact
          ctx.save()
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)'
          ctx.lineWidth = 1.25
          ctx.setLineDash([4, 4])
          ctx.beginPath()
          ctx.moveTo(aimPt.x, aimPt.y)
          ctx.lineTo(hintPt.x, hintPt.y)
          ctx.stroke()
          ctx.setLineDash([])

          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(hintPt.x, hintPt.y, 5.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }
      }

      // 8. In-flight arrow with 3D perspective & trail
      if (state.phase === 'flying' && state.activeArrow) {
        const arrow = state.activeArrow
        const startX = width * 0.52
        const startY = height * 0.92

        const projectArrowPoint = (p: { x: number; y: number; z: number }) => {
          const u = Math.min(1, Math.max(0, p.z / arrow.distanceM))
          // Perspective interpolation from bow origin to target plane.
          const targetPt = targetToScreen(p.x, p.y, tcx, tcy, pxPerUnit)
          const ease = Math.pow(u, 0.92)
          // Subtle upward launch arc visual peak for authentic depth
          const arcLift = Math.sin(u * Math.PI) * (height * 0.14 * (arrow.distanceM / 50))
          return {
            x: startX + (targetPt.x - startX) * ease,
            y: startY + (targetPt.y - startY) * ease - arcLift,
            scale: 1.55 - ease * 0.95,
          }
        }

        // Trail ribbon
        if (arrow.trail.length > 1) {
          ctx.save()
          for (let i = 1; i < arrow.trail.length; i += 1) {
            const p0 = projectArrowPoint(arrow.trail[i - 1])
            const p1 = projectArrowPoint(arrow.trail[i])
            const alpha = (i / arrow.trail.length) * 0.72
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`
            ctx.lineWidth = Math.max(1.2, 4.2 * (i / arrow.trail.length))
            ctx.beginPath()
            ctx.moveTo(p0.x, p0.y)
            ctx.lineTo(p1.x, p1.y)
            ctx.stroke()
          }
          ctx.restore()
        }

        const curPt = projectArrowPoint({ x: arrow.x, y: arrow.y, z: arrow.z })
        const prevPos = sampleArrowAtTime(arrow, Math.max(0, arrow.flightTimeMs / 1000 - 0.035))
        const prevPt = projectArrowPoint(prevPos)
        const ang = Math.atan2(curPt.y - prevPt.y, curPt.x - prevPt.x)
        const len = 36 * curPt.scale

        // Ground shadow racing along the fairway
        const progress = arrow.z / arrow.distanceM
        const shY = height * 0.93 + (tcy + targetRadiusPx * 1.25 - height * 0.93) * progress
        ctx.fillStyle = `rgba(15, 23, 42, ${(0.22 * (1 - progress * 0.4)).toFixed(3)})`
        ctx.beginPath()
        ctx.ellipse(curPt.x, shY, 12 * curPt.scale, 3.2 * curPt.scale, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()
        ctx.translate(curPt.x, curPt.y)
        ctx.rotate(ang)
        // Shaft
        ctx.strokeStyle = '#1e293b'
        ctx.lineWidth = Math.max(2, 3.6 * curPt.scale)
        ctx.beginPath()
        ctx.moveTo(-len, 0)
        ctx.lineTo(0, 0)
        ctx.stroke()
        // Steel point
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.moveTo(6 * curPt.scale, 0)
        ctx.lineTo(-2 * curPt.scale, -3.5 * curPt.scale)
        ctx.lineTo(-2 * curPt.scale, 3.5 * curPt.scale)
        ctx.closePath()
        ctx.fill()
        // Red fletching
        ctx.fillStyle = '#ef4444'
        ctx.beginPath()
        ctx.moveTo(-len + 2 * curPt.scale, 0)
        ctx.lineTo(-len - 8 * curPt.scale, -6 * curPt.scale)
        ctx.lineTo(-len + 8 * curPt.scale, 0)
        ctx.lineTo(-len - 8 * curPt.scale, 6 * curPt.scale)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }

      // 9. Foreground recurve bow & draw animation (bottom right-ish)
      if (state.phase !== 'finished') {
        const effAim = getEffectiveAim(state)
        const bowBaseX = width * 0.67 + effAim.x * 0.25
        const bowBaseY = height * 0.88 + Math.min(28, Math.max(-18, -effAim.y * 0.14))
        const pull = state.phase === 'drawing' ? (state.drawPower - MIN_POWER) / (MAX_POWER - MIN_POWER) : 0
        const limbFlex = pull * 22
        const stringPull = pull * 42

        ctx.save()
        ctx.translate(bowBaseX, bowBaseY)
        ctx.rotate(-0.18 + effAim.x * 0.0016)

        // Upper & lower limbs flexing as draw power grows
        ctx.strokeStyle = '#78350f'
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, -12)
        ctx.quadraticCurveTo(22 - limbFlex * 0.35, -72, 6 + limbFlex * 0.9, -128 + limbFlex * 0.35)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(0, 12)
        ctx.quadraticCurveTo(22 - limbFlex * 0.35, 72, 6 + limbFlex * 0.9, 128 - limbFlex * 0.35)
        ctx.stroke()

        // Riser grip
        ctx.strokeStyle = '#451a03'
        ctx.lineWidth = 10
        ctx.beginPath()
        ctx.moveTo(0, -24)
        ctx.lineTo(0, 24)
        ctx.stroke()
        ctx.strokeStyle = '#d97706'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(0, -16)
        ctx.lineTo(0, 16)
        ctx.stroke()

        // Bowstring
        const tipTopX = 6 + limbFlex * 0.9
        const tipTopY = -128 + limbFlex * 0.35
        const tipBotX = 6 + limbFlex * 0.9
        const tipBotY = 128 - limbFlex * 0.35
        const nockX = 8 + stringPull
        const nockY = -4

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(tipTopX, tipTopY)
        ctx.lineTo(nockX, nockY)
        ctx.lineTo(tipBotX, tipBotY)
        ctx.stroke()

        // Nocked arrow waiting on rest (hidden while in flight)
        if (state.phase === 'aiming' || state.phase === 'drawing') {
          ctx.strokeStyle = '#1e293b'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(nockX, nockY)
          ctx.lineTo(nockX - 110, nockY - 6)
          ctx.stroke()
          // Fletching
          ctx.fillStyle = '#ef4444'
          ctx.beginPath()
          ctx.moveTo(nockX + 2, nockY)
          ctx.lineTo(nockX - 14, nockY - 6)
          ctx.lineTo(nockX - 10, nockY)
          ctx.lineTo(nockX - 14, nockY + 6)
          ctx.closePath()
          ctx.fill()
          // Arrowhead
          ctx.fillStyle = '#e2e8f0'
          ctx.beginPath()
          ctx.moveTo(nockX - 118, nockY - 6.5)
          ctx.lineTo(nockX - 106, nockY - 10)
          ctx.lineTo(nockX - 106, nockY - 2)
          ctx.closePath()
          ctx.fill()
        }

        ctx.restore()
      }

      // 10. Precision sight reticle & radial draw gauge
      if (state.phase === 'aiming' || state.phase === 'drawing') {
        const eff = getEffectiveAim(state)
        const sPt = targetToScreen(eff.x, eff.y, tcx, tcy, pxPerUnit)
        const retR = state.phase === 'drawing' ? 19 - ((state.drawPower - MIN_POWER) / (MAX_POWER - MIN_POWER)) * 5 : 22

        ctx.save()
        // Outer shadow ring for contrast over both white and black target rings
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)'
        ctx.lineWidth = 3.6
        ctx.beginPath()
        ctx.arc(sPt.x, sPt.y, retR, 0, Math.PI * 2)
        ctx.stroke()

        // Main reticle ring
        ctx.strokeStyle = state.phase === 'drawing' && state.drawPower >= 0.85 ? '#facc15' : '#22d3ee'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(sPt.x, sPt.y, retR, 0, Math.PI * 2)
        ctx.stroke()

        // Power fill arc around reticle while drawing
        if (state.phase === 'drawing') {
          const frac = (state.drawPower - MIN_POWER) / (MAX_POWER - MIN_POWER)
          ctx.strokeStyle = state.drawPower >= 0.85 ? '#22c55e' : '#f59e0b'
          ctx.lineWidth = 4.2
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.arc(sPt.x, sPt.y, retR + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac)
          ctx.stroke()
        }

        // Crosshair ticks
        const gap = retR * 0.48
        const ext = retR + 6
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(sPt.x - ext, sPt.y)
        ctx.lineTo(sPt.x - gap, sPt.y)
        ctx.moveTo(sPt.x + gap, sPt.y)
        ctx.lineTo(sPt.x + ext, sPt.y)
        ctx.moveTo(sPt.x, sPt.y - ext)
        ctx.lineTo(sPt.x, sPt.y - gap)
        ctx.moveTo(sPt.x, sPt.y + gap)
        ctx.lineTo(sPt.x, sPt.y + ext)
        ctx.stroke()

        // Center pin dot
        ctx.fillStyle = '#ef4444'
        ctx.beginPath()
        ctx.arc(sPt.x, sPt.y, 2.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
      }

      // 11. Side-elevation mini arc indicator (bottom-left corner)
      const miniW = Math.min(180, width * 0.25)
      const miniH = 74
      const miniX = 14
      const miniY = height - miniH - 14
      if (width >= 480) {
        ctx.save()
        drawRoundedRect(ctx, miniX, miniY, miniW, miniH, 10)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.68)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
        ctx.lineWidth = 1
        ctx.stroke()

        ctx.font = '600 10px Inter, system-ui, sans-serif'
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.fillText(`${t.elevationLabel} · ${state.distanceM}m`, miniX + 8, miniY + 6)

        // Baseline & target marker
        const pStartX = miniX + 14
        const pEndX = miniX + miniW - 14
        const pBaseY = miniY + miniH - 22
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(pStartX, pBaseY)
        ctx.lineTo(pEndX, pBaseY)
        ctx.stroke()
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(pEndX, pBaseY - 14)
        ctx.lineTo(pEndX, pBaseY + 10)
        ctx.stroke()

        // Active or last parabola curve
        const active = state.activeArrow
        const last = state.lastShot
        const showCurve =
          active
            ? { dropY: active.dropY, aimY: active.aimY, progress: active.z / active.distanceM }
            : last
              ? { dropY: last.dropY, aimY: last.aimY, progress: 1 }
              : null

        if (showCurve) {
          ctx.strokeStyle = active ? '#22d3ee' : '#fde047'
          ctx.lineWidth = 1.8
          ctx.beginPath()
          const steps = 20
          for (let i = 0; i <= steps; i += 1) {
            const u = (i / steps) * showCurve.progress
            const px = pStartX + (pEndX - pStartX) * u
            const yUnits = showCurve.aimY * u + showCurve.dropY * u * u
            const lift = Math.sin(u * Math.PI) * 14
            const py = pBaseY - yUnits * 0.14 - lift
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.stroke()
        } else {
          const pwr = state.phase === 'drawing' ? state.drawPower : DEFAULT_POWER
          const pred = predictImpact(state, pwr, { ignoreSway: true })
          if (pred) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)'
            ctx.lineWidth = 1.3
            ctx.setLineDash([3, 3])
            ctx.beginPath()
            const steps = 16
            for (let i = 0; i <= steps; i += 1) {
              const u = i / steps
              const px = pStartX + (pEndX - pStartX) * u
              const yUnits = pred.aimY * u + pred.dropY * u * u
              const lift = Math.sin(u * Math.PI) * 14
              const py = pBaseY - yUnits * 0.14 - lift
              if (i === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.stroke()
            ctx.setLineDash([])
          }
        }
        ctx.restore()
      }

      // 12. Top-left compact Wind HUD badge inside canvas
      ctx.save()
      const badgeW = 148
      const badgeH = 44
      drawRoundedRect(ctx, 14, 14, badgeW, badgeH, 10)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.66)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
      ctx.lineWidth = 1
      ctx.stroke()

      const wVal = state.windEnabled ? state.windMps : 0
      const wDirLabel = wVal === 0 ? t.calmLabel : wVal > 0 ? t.windFromLeft : t.windFromRight
      ctx.fillStyle = 'rgba(203, 213, 225, 0.9)'
      ctx.font = '600 10px Inter, system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(t.windLabel, 24, 21)

      ctx.fillStyle = Math.abs(wVal) >= 6 ? '#fb923c' : Math.abs(wVal) >= 3 ? '#facc15' : '#38bdf8'
      ctx.font = '700 14px JetBrains Mono, monospace'
      ctx.fillText(`${Math.abs(wVal).toFixed(1)} m/s`, 24, 34)

      ctx.fillStyle = '#f8fafc'
      ctx.font = '600 10px Inter, system-ui, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(wDirLabel, 14 + badgeW - 10, 37)
      ctx.restore()

      // 13. Sparkle particles
      for (const p of particlesRef.current) {
        const alpha = Math.max(0, 1 - p.lifeMs / p.maxLifeMs)
        ctx.fillStyle = p.color
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // 14. Floating ring score callouts
      for (const c of calloutsRef.current) {
        const progress = c.lifeMs / c.maxLifeMs
        const alpha = Math.max(0, 1 - Math.pow(progress, 2.2))
        const rise = progress * 42
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '800 32px Inter, system-ui, sans-serif'
        ctx.lineWidth = 5
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'
        ctx.strokeText(c.text, c.x, c.y - rise)
        ctx.fillStyle = c.color
        ctx.fillText(c.text, c.x, c.y - rise)
        if (c.subText) {
          ctx.font = '700 11px JetBrains Mono, monospace'
          ctx.lineWidth = 3
          ctx.strokeText(c.subText, c.x, c.y - rise + 22)
          ctx.fillStyle = '#f8fafc'
          ctx.fillText(c.subText, c.x, c.y - rise + 22)
        }
        ctx.restore()
      }
    },
    [t.calmLabel, t.elevationLabel, t.windFromLeft, t.windFromRight, t.windLabel],
  )

  // Main fixed-timestep simulation + high-DPI animation loop.
  useEffect(() => {
    let rafId = 0
    let lastTs = performance.now()
    let accumulator = 0

    const loop = (ts: number) => {
      const dtMs = Math.min(80, Math.max(0, ts - lastTs))
      lastTs = ts
      animTimeRef.current += dtMs / 1000
      accumulator += dtMs

      let cur = stateRef.current
      let shouldSyncReact = false
      const prevPhase = cur.phase
      const prevArrows = cur.arrowsShot
      const prevPowerBucket = Math.round(cur.drawPower * 20)

      // Smooth keyboard aim movement.
      const keys = keysRef.current
      if (cur.phase === 'aiming' || cur.phase === 'drawing') {
        let dx = 0
        let dy = 0
        if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1
        if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1
        if (keys.has('ArrowUp') || keys.has('KeyW')) dy += 1
        if (keys.has('ArrowDown') || keys.has('KeyS')) dy -= 1
        if (dx !== 0 || dy !== 0) {
          const speed = (cur.phase === 'drawing' ? 75 : 130) * (dtMs / 1000)
          const moved = nudgeAim(cur, dx * speed, dy * speed)
          if (moved !== cur) cur = moved
        }
      }

      while (accumulator >= FIXED_STEP_MS) {
        const next = stepGame(cur, 1)
        if (next.arrowsShot > cur.arrowsShot && next.lastShot) {
          const landed = next.lastShot
          if (soundEnabledRef.current) {
            ensureAudio().playImpact(landed)
          }
          spawnImpactEffects(landed, next)
          shouldSyncReact = true
          if (next.phase === 'finished') {
            const pct = next.maxScore > 0 ? next.totalScore / next.maxScore : 0
            setSessionStats((prev) => {
              const isNewBest = prev.rounds === 0 || pct > prev.bestPct || (pct === prev.bestPct && next.totalScore > prev.bestScore)
              setNewBestFlag(isNewBest)
              return {
                rounds: prev.rounds + 1,
                bestScore: isNewBest ? next.totalScore : prev.bestScore,
                bestPct: isNewBest ? pct : prev.bestPct,
                bestMode: isNewBest ? next.mode : prev.bestMode,
                totalX: prev.totalX + next.xCount,
                totalBull: prev.totalBull + next.bullCount,
              }
            })
          }
        }
        cur = next
        accumulator -= FIXED_STEP_MS
      }

      // Advance particles & callouts.
      if (particlesRef.current.length > 0) {
        particlesRef.current = particlesRef.current.filter((p) => {
          p.lifeMs += dtMs
          p.x += p.vx * (dtMs / 1000)
          p.y += p.vy * (dtMs / 1000)
          p.vy += 260 * (dtMs / 1000)
          return p.lifeMs < p.maxLifeMs
        })
      }
      if (calloutsRef.current.length > 0) {
        calloutsRef.current = calloutsRef.current.filter((c) => {
          c.lifeMs += dtMs
          return c.lifeMs < c.maxLifeMs
        })
      }

      stateRef.current = cur
      if (
        shouldSyncReact ||
        cur.phase !== prevPhase ||
        cur.arrowsShot !== prevArrows ||
        Math.round(cur.drawPower * 20) !== prevPowerBucket
      ) {
        setGameState(cur)
      }

      // High-DPI canvas sizing & draw.
      const canvas = canvasRef.current
      if (canvas) {
        const cssW = canvas.clientWidth
        const cssH = canvas.clientHeight
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const targetW = Math.max(1, Math.round(cssW * dpr))
        const targetH = Math.max(1, Math.round(cssH * dpr))
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawScene(ctx, cssW, cssH, cur, animTimeRef.current)
        }
      }

      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [drawScene, ensureAudio, spawnImpactEffects])

  const remaining = getRemainingArrows(gameState)
  const average = getAverageScore(gameState)
  const lastShot = gameState.lastShot

  const statusText = useMemo(() => {
    if (gameState.phase === 'flying') return t.flyingText
    if (gameState.phase === 'drawing') {
      return gameState.drawPower >= 0.85 ? t.drawReadyText : t.drawHoldText
    }
    if (gameState.phase === 'finished') return t.roundCompleteTitle
    return t.waitingShot
  }, [gameState.drawPower, gameState.phase, t])

  const windDisplay = gameState.windEnabled ? gameState.windMps : 0

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy note */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.privacyBadge}</span>
          </div>
          <span className="text-emerald-800/85 dark:text-emerald-300/85">{t.privacyNote}</span>
        </div>

        {/* Mode & controls toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['short', 'standard', 'long'] as ArcheryMode[]).map((modeId) => {
              const cfg = ARCHERY_MODES[modeId]
              const active = gameState.mode === modeId
              const label =
                modeId === 'short' ? t.modeShort : modeId === 'standard' ? t.modeStandard : t.modeLong
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => handleModeChange(modeId)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {label} · {cfg.totalArrows} {t.arrowsSuffix}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleWind}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                gameState.windEnabled
                  ? 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              {t.windToggle}: {gameState.windEnabled ? t.onText : t.offText}
            </button>
            <button
              type="button"
              onClick={handleToggleSway}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                gameState.swayEnabled
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {t.swayToggle}: {gameState.swayEnabled ? t.onText : t.offText}
            </button>
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                showHint
                  ? 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {showHint ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {t.hintToggle}: {showHint ? t.onText : t.offText}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? t.soundOn : t.soundOff}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.restartBtn}
            </button>
          </div>
        </div>

        {/* HUD stat cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Target className="h-3.5 w-3.5 text-amber-500" />
              {t.scoreLabel}
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {gameState.totalScore}
              <span className="ml-1 text-xs font-normal text-slate-400">/ {gameState.maxScore}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t.arrowsLeftLabel}</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {remaining}
              <span className="ml-1 text-xs font-normal text-slate-400">/ {gameState.totalArrows}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Wind className="h-3.5 w-3.5 text-sky-500" />
              {t.windLabel}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              <span>{Math.abs(windDisplay).toFixed(1)}</span>
              <span className="text-xs font-normal text-slate-400">m/s</span>
              <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                {windDisplay === 0 ? t.calmLabel : windDisplay > 0 ? t.windFromLeft : t.windFromRight}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              {t.bestLabel}
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {sessionStats.rounds > 0 ? `${Math.round(sessionStats.bestPct * 100)}%` : '--'}
              {sessionStats.rounds > 0 && (
                <span className="ml-1.5 text-xs font-normal text-slate-400">
                  ({sessionStats.bestScore} · {t.roundsPlayedLabel} {sessionStats.rounds})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main interactive archery canvas */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-sky-200 shadow-md dark:border-slate-800">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            className="block aspect-[16/10] w-full cursor-crosshair select-none touch-none sm:max-h-[540px]"
          />

          {/* Live status strip top-right */}
          <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-2 rounded-lg bg-slate-900/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            {gameState.phase === 'drawing' ? (
              <span className="font-mono text-amber-300">{Math.round(gameState.drawPower * 100)}%</span>
            ) : null}
            <span>{statusText}</span>
          </div>

          {/* Cancel draw button for touch users while drawing */}
          {gameState.phase === 'drawing' && (
            <button
              type="button"
              onClick={handleCancelDraw}
              className="absolute bottom-3 right-3 rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
            >
              {t.cancelDrawBtn}
            </button>
          )}

          {/* Round summary overlay */}
          {gameState.phase === 'finished' && gameState.rating && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white/95 p-5 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900/95">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.roundCompleteTitle} · {gameState.distanceM}m
                </div>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <div
                    className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-3xl font-black shadow-md ${ratingColorClass(
                      gameState.rating,
                    )}`}
                  >
                    {gameState.rating}
                  </div>
                  <div className="text-left">
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {t.ratingLabels[gameState.rating]}
                    </div>
                    <div className="font-mono text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                      {gameState.totalScore}
                      <span className="ml-1 text-sm font-normal text-slate-400">/ {gameState.maxScore}</span>
                    </div>
                  </div>
                </div>

                {newBestFlag && (
                  <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t.newBestBadge}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-slate-100 p-2.5 text-center dark:bg-slate-800/80">
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.avgLabel}</div>
                    <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">{average.toFixed(1)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.bullseyeLabel}</div>
                    <div className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400">{gameState.bullCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.xCountLabel}</div>
                    <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{gameState.xCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.missLabel}</div>
                    <div className="font-mono text-sm font-bold text-slate-600 dark:text-slate-300">{gameState.missCount}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 shadow hover:bg-amber-400"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t.playAgainBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scorecard & last shot breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t.scorecardTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span>
                {t.avgLabel}: <strong className="font-mono">{average.toFixed(1)}</strong>
              </span>
              <span>
                {t.bullseyeLabel}: <strong className="font-mono">{gameState.bullCount}</strong>
              </span>
              <span>
                {t.xCountLabel}: <strong className="font-mono">{gameState.xCount}</strong>
              </span>
              <span>
                {t.missLabel}: <strong className="font-mono">{gameState.missCount}</strong>
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {Array.from({ length: gameState.totalArrows }, (_, idx) => {
              const shot = gameState.shots[idx]
              if (!shot) {
                return (
                  <div
                    key={idx}
                    className="flex h-9 w-9 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 text-[11px] font-mono text-slate-400 dark:border-slate-700"
                  >
                    #{idx + 1}
                  </div>
                )
              }
              return (
                <div
                  key={idx}
                  title={`#${shot.index}: ${shot.isMiss ? t.missShort : shot.isX ? '10X' : shot.score} | ${t.windLabel} ${shot.windMps.toFixed(1)} m/s | ${t.driftLabel} ${shot.driftX >= 0 ? '+' : ''}${shot.driftX.toFixed(1)} | ${t.dropLabel} ${shot.dropY.toFixed(1)}`}
                  className={`flex h-9 min-w-[2.25rem] items-center justify-center rounded-lg border px-1.5 font-mono text-sm font-bold shadow-sm ${ringBadgeClasses(
                    shot.color,
                  )}`}
                >
                  {shot.isMiss ? 'M' : shot.isX ? 'X' : shot.score}
                </div>
              )
            })}
          </div>

          <div className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            {lastShot ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
                <span className="font-sans font-semibold text-slate-700 dark:text-slate-200">
                  {t.lastShotLabel} #{lastShot.index}:
                </span>
                <span>
                  {lastShot.isMiss ? t.missShort : lastShot.isX ? '10X' : `${lastShot.score} pts`}
                </span>
                <span>
                  {t.powerLabel}: {Math.round(lastShot.power * 100)}%
                </span>
                <span>
                  {t.windLabel}: {lastShot.windMps >= 0 ? '+' : ''}
                  {lastShot.windMps.toFixed(1)} m/s
                </span>
                <span>
                  {t.driftLabel}: {lastShot.driftX >= 0 ? '+' : ''}
                  {lastShot.driftX.toFixed(1)}
                </span>
                <span>
                  {t.dropLabel}: {lastShot.dropY.toFixed(1)}
                </span>
              </div>
            ) : (
              <span>{t.noShotsYet}</span>
            )}
          </div>
        </div>

        {/* Controls & rules */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
              <Crosshair className="h-3.5 w-3.5 text-amber-500" />
              {t.controlsTitle}
            </div>
            <p className="leading-relaxed">{t.controlsHint}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
              <Info className="h-3.5 w-3.5 text-sky-500" />
              {t.rulesTitle}
            </div>
            <ul className="list-inside list-disc space-y-1 leading-relaxed">
              {t.rulesList.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
