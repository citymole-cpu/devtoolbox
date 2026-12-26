import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Compass,
  Disc3,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BACK_WALL_Y,
  BALL_RADIUS,
  BALL_START_Y,
  FIXED_STEP_MS,
  FOUL_LINE_Y,
  GUTTER_LEFT_OUTER,
  GUTTER_RIGHT_OUTER,
  GUTTER_WIDTH,
  LANE_CENTER_X,
  LANE_LEFT,
  LANE_RIGHT,
  LANE_VIEW_HEIGHT,
  LANE_VIEW_WIDTH,
  LANE_WIDTH,
  MAX_AIM_ANGLE,
  MAX_POWER,
  MAX_START_OFFSET,
  MIN_POWER,
  OIL_END_Y,
  PIN_DECK_BOTTOM_Y,
  PIN_DECK_TOP_Y,
  PIN_RADIUS,
  computeAimPreview,
  createGame,
  getScoreRating,
  restartGame,
  rollBall,
  setAim,
  stepGame,
  type BowlingEvent,
  type BowlingPin,
  type BowlingState,
  type NoticeCode,
  type ScoreRating,
} from '../../lib/bowlingGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  color: string
  radius: number
  gravity: number
  shape: 'circle' | 'rect'
  rotation: number
  vRot: number
}

interface FloatingText {
  text: string
  subText?: string
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface TrailPoint {
  x: number
  y: number
  lifeMs: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  soundOn: string
  soundOff: string
  guideOn: string
  guideOff: string
  restartBtn: string
  playAgainBtn: string
  rollBtn: string
  resetAimBtn: string
  frameLabel: string
  scoreLabel: string
  maxPossibleLabel: string
  bestSessionLabel: string
  strikesLabel: string
  sparesLabel: string
  guttersLabel: string
  positionLabel: string
  angleLabel: string
  powerLabel: string
  spinLabel: string
  spinLeft: string
  spinRight: string
  spinStraight: string
  scoreboardTitle: string
  totalCol: string
  frameWord: string
  rollWord: string
  controlsTitle: string
  rulesTitle: string
  controlsList: string[]
  rulesList: string[]
  canvasHint: string
  keyboardHint: string
  gameOverTitle: string
  gameOverSub: string
  pinsKnocked: (n: number) => string
  gutterWarning: string
  notices: Record<NoticeCode, string>
  ratings: Record<ScoreRating, string>
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传不保存',
    privacyNote: '所有物理演算与 10 局计分均在浏览器内存中完成，零网络请求、不写入 localStorage 或 Cookie，刷新即重置。',
    soundOn: '音效开',
    soundOff: '音效关',
    guideOn: '辅助线开',
    guideOff: '辅助线关',
    restartBtn: '重新开局',
    playAgainBtn: '再来一局',
    rollBtn: '投球 (Space)',
    resetAimBtn: '归中',
    frameLabel: '当前局',
    scoreLabel: '当前得分',
    maxPossibleLabel: '最高可得',
    bestSessionLabel: '本页最佳',
    strikesLabel: '全中 (X)',
    sparesLabel: '补中 (/)',
    guttersLabel: '沟球 (-)',
    positionLabel: '站位左右',
    angleLabel: '瞄准角度',
    powerLabel: '投球力度',
    spinLabel: '旋转弧线 (Hook)',
    spinLeft: '左旋',
    spinRight: '右旋',
    spinStraight: '直线',
    scoreboardTitle: '十局标准记分表',
    totalCol: '总分',
    frameWord: '局',
    rollWord: '球',
    controlsTitle: '操作说明',
    rulesTitle: '十局保龄球规则',
    controlsList: [
      '在球道区域拖动瞄准，或按住保龄球向后拉动蓄力并松开投球。',
      '使用右侧滑块精细调节站位、瞄准角度、力度与旋转弧线（Hook）。',
      '键盘：A/D 或 ←/→ 移位，Q/E 调角度，W/S 或 ↑/↓ 调力度，Z/C 调旋转，Space/Enter 投球，R 重开。',
    ],
    rulesList: [
      '共 10 局：第 1–9 局每局最多投 2 球；第 10 局打出全中或补中可获额外奖励球。',
      '全中（X）：首球击倒 10 瓶，得 10 分 + 随后 2 球击倒数。',
      '补中（/）：两球合计击倒 10 瓶，得 10 分 + 随后 1 球击倒数。',
      '沟球（-）：球滚入两侧球沟计 0 分。满分完美比赛为 300 分（连续 12 次全中）。',
    ],
    canvasHint: '拖动球道瞄准 · 向后拉球蓄力松开投球',
    keyboardHint: 'Space 投球 · A/D 移位 · Q/E 角度 · Z/C 旋转',
    gameOverTitle: '比赛结束',
    gameOverSub: '本局成绩仅保存在当前页面内存中。',
    pinsKnocked: n => `击倒 ${n} 瓶`,
    gutterWarning: '预测进沟',
    notices: {
      ready: '准备就绪，瞄准投球！',
      strike: 'STRIKE! 全中！',
      double: 'DOUBLE! 双响炮！',
      turkey: 'TURKEY! 三连全中！',
      four_bagger: 'MONSTER! 连中狂潮！',
      spare: 'SPARE! 精彩补中！',
      gutter: 'GUTTER! 球进沟了',
      split: 'SPLIT! 难解分瓶！',
      open: '继续加油！',
      bonus_roll: '第 10 局奖励球！',
      perfect_game: 'PERFECT 300! 满分传奇！',
      game_over: '10 局完成！',
    },
    ratings: {
      perfect: '满分传奇 (300)',
      pro: '职业高手',
      great: '球馆达人',
      good: '稳健发挥',
      rookie: '初试身手',
    },
  },
  'en-US': {
    privacyBadge: 'Local Only · No Upload or Storage',
    privacyNote: 'All physics simulation and 10-frame scoring run in browser memory only. Zero network requests, no localStorage or cookies.',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
    guideOn: 'Guide On',
    guideOff: 'Guide Off',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    rollBtn: 'Roll (Space)',
    resetAimBtn: 'Center',
    frameLabel: 'Frame',
    scoreLabel: 'Score',
    maxPossibleLabel: 'Max Possible',
    bestSessionLabel: 'Session Best',
    strikesLabel: 'Strikes (X)',
    sparesLabel: 'Spares (/)',
    guttersLabel: 'Gutters (-)',
    positionLabel: 'Position',
    angleLabel: 'Aim Angle',
    powerLabel: 'Power',
    spinLabel: 'Spin / Hook',
    spinLeft: 'Left Hook',
    spinRight: 'Right Hook',
    spinStraight: 'Straight',
    scoreboardTitle: '10-Frame Scoreboard',
    totalCol: 'Total',
    frameWord: 'F',
    rollWord: 'R',
    controlsTitle: 'Controls',
    rulesTitle: 'Ten-Pin Scoring Rules',
    controlsList: [
      'Drag across the lane to aim, or pull back from the ball and release to throw.',
      'Use sliders to fine-tune starting position, aim angle, power, and hook spin.',
      'Keyboard: A/D or ←/→ move, Q/E angle, W/S or ↑/↓ power, Z/C spin, Space/Enter roll, R restart.',
    ],
    rulesList: [
      '10 frames per game: up to 2 rolls in frames 1–9, with bonus roll(s) in frame 10 after a strike or spare.',
      'Strike (X): all 10 pins down on roll 1 scores 10 plus the next 2 rolls.',
      'Spare (/): clearing remaining pins on roll 2 scores 10 plus the next 1 roll.',
      'Gutter (-): ball drops into either side gutter for 0 points. Perfect game = 300 (12 strikes).',
    ],
    canvasHint: 'Drag lane to aim · Pull back ball to throw',
    keyboardHint: 'Space roll · A/D move · Q/E angle · Z/C spin',
    gameOverTitle: 'Game Complete',
    gameOverSub: 'Session score is kept in memory only.',
    pinsKnocked: n => `${n} ${n === 1 ? 'pin' : 'pins'} down`,
    gutterWarning: 'Gutter path',
    notices: {
      ready: 'Ready — line up your shot!',
      strike: 'STRIKE!',
      double: 'DOUBLE!',
      turkey: 'TURKEY!',
      four_bagger: 'FOUR+ IN A ROW!',
      spare: 'SPARE!',
      gutter: 'GUTTER BALL',
      split: 'SPLIT!',
      open: 'Open frame',
      bonus_roll: '10th Frame Bonus!',
      perfect_game: 'PERFECT 300!',
      game_over: 'Game Over!',
    },
    ratings: {
      perfect: 'Perfect Legend (300)',
      pro: 'Pro Bowler',
      great: 'Lane Ace',
      good: 'Solid Game',
      rookie: 'Warm-up Round',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル・送信保存なし',
    privacyNote: '物理演算と 10 フレーム採点はすべてブラウザメモリ内で完結します。通信・localStorage 保存は一切ありません。',
    soundOn: '効果音 ON',
    soundOff: '効果音 OFF',
    guideOn: 'ガイド ON',
    guideOff: 'ガイド OFF',
    restartBtn: 'やり直し',
    playAgainBtn: 'もう一ゲーム',
    rollBtn: '投球 (Space)',
    resetAimBtn: '中央へ',
    frameLabel: 'フレーム',
    scoreLabel: 'スコア',
    maxPossibleLabel: '最大可能点',
    bestSessionLabel: '本頁ベスト',
    strikesLabel: 'ストライク (X)',
    sparesLabel: 'スペア (/)',
    guttersLabel: 'ガター (-)',
    positionLabel: '立ち位置',
    angleLabel: '角度',
    powerLabel: 'パワー',
    spinLabel: 'カーブ / 回転',
    spinLeft: '左カーブ',
    spinRight: '右カーブ',
    spinStraight: 'ストレート',
    scoreboardTitle: '10 フレーム スコアボード',
    totalCol: '合計',
    frameWord: 'F',
    rollWord: '投',
    controlsTitle: '操作方法',
    rulesTitle: '10 ピン ボウリング ルール',
    controlsList: [
      'レーン上をドラッグして照準、またはボールを手前に引いて離すと投球できます。',
      'スライダーで立ち位置・角度・パワー・回転（フック）を微調整できます。',
      'キーボード：A/D または ←/→ 移動、Q/E 角度、W/S または ↑/↓ パワー、Z/C 回転、Space/Enter 投球、R リセット。',
    ],
    rulesList: [
      '全 10 フレーム：1〜9 フレームは最大 2 投。10 フレームでストライク／スペア時はボーナス投球あり。',
      'ストライク（X）：1 投目で 10 ピン倒すと 10 点＋次の 2 投分を加算。',
      'スペア（/）：2 投で 10 ピン倒すと 10 点＋次の 1 投分を加算。',
      'ガター（-）：左右の溝に落ちると 0 点。パーフェクトゲームは 300 点（12 連続ストライク）。',
    ],
    canvasHint: 'レーンで照準・ボールを引いて投球',
    keyboardHint: 'Space 投球・A/D 移動・Q/E 角度・Z/C 回転',
    gameOverTitle: 'ゲーム終了',
    gameOverSub: 'スコアはこのページのメモリ内のみに保持されます。',
    pinsKnocked: n => `${n} ピン倒し`,
    gutterWarning: 'ガター注意',
    notices: {
      ready: '準備完了！狙って投げよう',
      strike: 'STRIKE! ストライク！',
      double: 'DOUBLE! ダブル！',
      turkey: 'TURKEY! ターキー！',
      four_bagger: '連続ストライク！',
      spare: 'SPARE! スペア！',
      gutter: 'GUTTER! ガター',
      split: 'SPLIT! スプリット！',
      open: '次の投球で挽回！',
      bonus_roll: '10F ボーナス投球！',
      perfect_game: 'PERFECT 300! 満点！',
      game_over: '10 フレーム終了！',
    },
    ratings: {
      perfect: 'パーフェクト伝説 (300)',
      pro: 'プロボウラー級',
      great: 'レーンの達人',
      good: 'ナイスゲーム',
      rookie: 'ウォームアップ',
    },
  },
}

const CELEBRATION_COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#eab308', '#ec4899', '#38bdf8']

function useBowlingAudio(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null)
  const lastPinHitRef = useRef(0)

  const getCtx = useCallback((): AudioContext | null => {
    if (!enabled || typeof window === 'undefined') return null
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    try {
      if (!ctxRef.current) ctxRef.current = new AudioCtor()
      if (ctxRef.current.state === 'suspended') {
        void ctxRef.current.resume()
      }
      return ctxRef.current
    } catch {
      return null
    }
  }, [enabled])

  const playRoll = useCallback(() => {
    const ctx = getCtx()
    if (!ctx) return
    try {
      const dur = 0.28
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let last = 0
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1
        last = (last + 0.08 * white) / 1.08
        data[i] = last * 1.8
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 260
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.001, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start()
    } catch {
      // Ignore audio errors
    }
  }, [getCtx])

  const playPinHit = useCallback((speed: number) => {
    const ctx = getCtx()
    if (!ctx) return
    const nowMs = performance.now()
    if (nowMs - lastPinHitRef.current < 26) return
    lastPinHitRef.current = nowMs
    try {
      const now = ctx.currentTime
      const intensity = Math.min(1, Math.max(0.2, speed / 520))
      const osc = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc2.type = 'sine'
      const base = 780 + Math.random() * 260
      osc.frequency.setValueAtTime(base, now)
      osc.frequency.exponentialRampToValueAtTime(base * 0.42, now + 0.085)
      osc2.frequency.setValueAtTime(base * 1.9, now)
      osc2.frequency.exponentialRampToValueAtTime(base * 0.85, now + 0.06)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)
      osc.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc2.start(now)
      osc.stop(now + 0.1)
      osc2.stop(now + 0.09)
    } catch {
      // Ignore audio errors
    }
  }, [getCtx])

  const playGutter = useCallback(() => {
    const ctx = getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(145, now)
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.22)
      gain.gain.setValueAtTime(0.18, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.25)
    } catch {
      // Ignore audio errors
    }
  }, [getCtx])

  const playFanfare = useCallback((kind: 'strike' | 'spare') => {
    const ctx = getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      const notes = kind === 'strike' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        const t = now + idx * 0.075
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0.001, t)
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36)
        osc.connect(gain).connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.38)
      })
    } catch {
      // Ignore audio errors
    }
  }, [getCtx])

  return { playRoll, playPinHit, playGutter, playFanfare }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

function drawPin(ctx: CanvasRenderingContext2D, pin: BowlingPin) {
  if (pin.swept) return

  ctx.save()
  ctx.translate(pin.x, pin.y)

  if (pin.standing) {
    // Contact shadow
    ctx.fillStyle = 'rgba(40, 20, 4, 0.34)'
    ctx.beginPath()
    ctx.ellipse(3, 5, PIN_RADIUS * 1.05, PIN_RADIUS * 0.85, 0, 0, Math.PI * 2)
    ctx.fill()

    // Base glow ring for readability
    const bodyGrad = ctx.createRadialGradient(-2.8, -2.8, 1, 0, 0, PIN_RADIUS)
    bodyGrad.addColorStop(0, '#ffffff')
    bodyGrad.addColorStop(0.55, '#f5f0e6')
    bodyGrad.addColorStop(1, '#cfc5b4')
    ctx.fillStyle = bodyGrad
    ctx.beginPath()
    ctx.arc(0, 0, PIN_RADIUS, 0, Math.PI * 2)
    ctx.fill()

    // Outer stroke
    ctx.strokeStyle = 'rgba(110, 92, 72, 0.45)'
    ctx.lineWidth = 0.8
    ctx.stroke()

    // Iconic crimson neck ring seen from above
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, 0, PIN_RADIUS * 0.62, 0, Math.PI * 2)
    ctx.stroke()

    // Inner crown dot
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(0, 0, PIN_RADIUS * 0.38, 0, Math.PI * 2)
    ctx.fill()

    // Subtle specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.beginPath()
    ctx.arc(-2.5, -2.5, 2.1, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Fallen / tumbling bowling pin drawn as a sleek bottle silhouette
    ctx.rotate(pin.rotation)
    const lengthScale = 0.72 + pin.fallProgress * 0.78
    const len = PIN_RADIUS * 2.1 * lengthScale

    // Fallen shadow
    ctx.fillStyle = 'rgba(25, 12, 2, 0.28)'
    ctx.beginPath()
    ctx.ellipse(2, 3, len * 0.56, PIN_RADIUS * 0.68, 0, 0, Math.PI * 2)
    ctx.fill()

    // Body silhouette (white bottle)
    const grad = ctx.createLinearGradient(0, -PIN_RADIUS * 0.7, 0, PIN_RADIUS * 0.7)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.55, '#ede7db')
    grad.addColorStop(1, '#bdb2a0')
    ctx.fillStyle = grad
    drawRoundedRect(ctx, -len * 0.55, -PIN_RADIUS * 0.58, len * 1.1, PIN_RADIUS * 1.16, PIN_RADIUS * 0.55)
    ctx.fill()
    ctx.strokeStyle = 'rgba(95, 80, 62, 0.45)'
    ctx.lineWidth = 0.7
    ctx.stroke()

    // Double red neck stripes
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(len * 0.12, -PIN_RADIUS * 0.54, 2.8, PIN_RADIUS * 1.08)
    ctx.fillRect(len * 0.28, -PIN_RADIUS * 0.48, 2.4, PIN_RADIUS * 0.96)
  }

  ctx.restore()
}

export default function BowlingGame() {
  const { language } = useI18n()
  const lang: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[lang]

  const [game, setGame] = useState<BowlingState>(() => createGame())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showGuide, setShowGuide] = useState(true)
  const [sessionBest, setSessionBest] = useState<number | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<BowlingState>(game)
  const soundRef = useRef(soundEnabled)
  const guideRef = useRef(showGuide)
  const copyRef = useRef(copy)
  const particlesRef = useRef<Particle[]>([])
  const floatingRef = useRef<FloatingText[]>([])
  const trailRef = useRef<TrailPoint[]>([])
  const dragModeRef = useRef<'none' | 'aim' | 'slingshot'>('none')
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const audio = useBowlingAudio(soundEnabled)
  const audioRef = useRef(audio)

  stateRef.current = game
  soundRef.current = soundEnabled
  guideRef.current = showGuide
  copyRef.current = copy
  audioRef.current = audio

  const spawnCelebration = useCallback((x: number, y: number, count: number) => {
    const out = particlesRef.current
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 70 + Math.random() * 210
      out.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        lifeMs: 0,
        maxLifeMs: 650 + Math.random() * 550,
        color: CELEBRATION_COLORS[i % CELEBRATION_COLORS.length],
        radius: 2.5 + Math.random() * 3.5,
        gravity: 280,
        shape: Math.random() > 0.4 ? 'rect' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
      })
    }
  }, [])

  const spawnWoodSparks = useCallback((x: number, y: number, count: number) => {
    const out = particlesRef.current
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 35 + Math.random() * 95
      out.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        lifeMs: 0,
        maxLifeMs: 260 + Math.random() * 180,
        color: i % 2 === 0 ? '#fef3c7' : '#fde68a',
        radius: 1.8 + Math.random() * 1.8,
        gravity: 40,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      })
    }
  }, [])

  const pushFloating = useCallback((text: string, color: string, subText?: string) => {
    floatingRef.current.push({
      text,
      subText,
      x: LANE_CENTER_X,
      y: 310,
      lifeMs: 0,
      maxLifeMs: 1450,
      color,
    })
  }, [])

  const processEvents = useCallback((events: BowlingEvent[], nextState: BowlingState) => {
    const c = copyRef.current
    for (const ev of events) {
      if (ev.type === 'roll_start') {
        trailRef.current = []
        audioRef.current.playRoll()
      } else if (ev.type === 'gutter') {
        audioRef.current.playGutter()
        pushFloating(c.notices.gutter, '#94a3b8')
      } else if (ev.type === 'pin_hit') {
        audioRef.current.playPinHit(ev.speed)
        const pin = nextState.pins.find(p => p.id === ev.pinId)
        if (pin) spawnWoodSparks(pin.x, pin.y, 4)
      } else if (ev.type === 'pin_chain_hit') {
        audioRef.current.playPinHit(ev.speed * 0.75)
      } else if (ev.type === 'strike') {
        audioRef.current.playFanfare('strike')
        spawnCelebration(LANE_CENTER_X, 170, 42)
        const label =
          ev.consecutive >= 4
            ? c.notices.four_bagger
            : ev.consecutive === 3
              ? c.notices.turkey
              : ev.consecutive === 2
                ? c.notices.double
                : c.notices.strike
        pushFloating(label, '#f59e0b', c.pinsKnocked(10))
      } else if (ev.type === 'spare') {
        audioRef.current.playFanfare('spare')
        spawnCelebration(LANE_CENTER_X, 180, 24)
        pushFloating(c.notices.spare, '#10b981', c.pinsKnocked(nextState.lastRollKnocked))
      } else if (ev.type === 'split') {
        pushFloating(c.notices.split, '#f97316', c.pinsKnocked(nextState.lastRollKnocked))
      } else if (ev.type === 'open') {
        if (ev.pins > 0) {
          pushFloating(c.pinsKnocked(ev.pins), '#f8fafc')
        }
      } else if (ev.type === 'game_over') {
        setSessionBest(prev => (prev === null || ev.totalScore > prev ? ev.totalScore : prev))
        if (ev.totalScore === 300) {
          spawnCelebration(LANE_CENTER_X, 240, 80)
          pushFloating(c.notices.perfect_game, '#facc15', '300')
        }
      }
    }
  }, [pushFloating, spawnCelebration, spawnWoodSparks])

  const handleRoll = useCallback(() => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming') return
    const next = rollBall(cur)
    if (next === cur) return
    stateRef.current = next
    setGame(next)
    processEvents(next.pendingEvents, next)
  }, [processEvents])

  const handleRestart = useCallback(() => {
    const fresh = restartGame()
    particlesRef.current = []
    floatingRef.current = []
    trailRef.current = []
    stateRef.current = fresh
    setGame(fresh)
  }, [])

  const updateAim = useCallback((patch: Partial<BowlingState['aim']>) => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming') return
    const next = setAim(cur, patch)
    if (next === cur) return
    stateRef.current = next
    setGame(next)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      const key = e.key.toLowerCase()
      const cur = stateRef.current
      if (key === 'r') {
        e.preventDefault()
        handleRestart()
        return
      }
      if (cur.phase !== 'aiming') return

      if (key === ' ' || key === 'enter') {
        e.preventDefault()
        handleRoll()
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault()
        updateAim({ startXOffset: cur.aim.startXOffset - 6 })
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault()
        updateAim({ startXOffset: cur.aim.startXOffset + 6 })
      } else if (key === 'q') {
        e.preventDefault()
        updateAim({ angle: cur.aim.angle - 0.025 })
      } else if (key === 'e') {
        e.preventDefault()
        updateAim({ angle: cur.aim.angle + 0.025 })
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault()
        updateAim({ power: cur.aim.power + 0.04 })
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault()
        updateAim({ power: cur.aim.power - 0.04 })
      } else if (key === 'z') {
        e.preventDefault()
        updateAim({ spin: cur.aim.spin - 0.1 })
      } else if (key === 'c') {
        e.preventDefault()
        updateAim({ spin: cur.aim.spin + 0.1 })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRestart, handleRoll, updateAim])

  // Animation loop + Canvas rendering
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const renderFrame = (ctx: CanvasRenderingContext2D, s: BowlingState) => {
      // Background apron (dark modern alley carpet / wood apron)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LANE_VIEW_HEIGHT)
      bgGrad.addColorStop(0, '#0f172a')
      bgGrad.addColorStop(0.5, '#172033')
      bgGrad.addColorStop(1, '#1e293b')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, LANE_VIEW_WIDTH, LANE_VIEW_HEIGHT)

      // Outer wooden bumper trim
      ctx.fillStyle = '#3b2416'
      drawRoundedRect(ctx, GUTTER_LEFT_OUTER - 12, 16, LANE_WIDTH + GUTTER_WIDTH * 2 + 24, LANE_VIEW_HEIGHT - 28, 12)
      ctx.fill()
      ctx.strokeStyle = 'rgba(245, 198, 122, 0.25)'
      ctx.lineWidth = 2
      ctx.stroke()

      // Left & right gutters
      const gutterGradL = ctx.createLinearGradient(GUTTER_LEFT_OUTER, 0, LANE_LEFT, 0)
      gutterGradL.addColorStop(0, '#090d14')
      gutterGradL.addColorStop(0.5, '#1e293b')
      gutterGradL.addColorStop(1, '#090d14')
      ctx.fillStyle = gutterGradL
      ctx.fillRect(GUTTER_LEFT_OUTER, PIN_DECK_TOP_Y - 10, GUTTER_WIDTH, LANE_VIEW_HEIGHT - PIN_DECK_TOP_Y - 24)

      const gutterGradR = ctx.createLinearGradient(LANE_RIGHT, 0, GUTTER_RIGHT_OUTER, 0)
      gutterGradR.addColorStop(0, '#090d14')
      gutterGradR.addColorStop(0.5, '#1e293b')
      gutterGradR.addColorStop(1, '#090d14')
      ctx.fillStyle = gutterGradR
      ctx.fillRect(LANE_RIGHT, PIN_DECK_TOP_Y - 10, GUTTER_WIDTH, LANE_VIEW_HEIGHT - PIN_DECK_TOP_Y - 24)

      // Neon LED gutter trim lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(LANE_LEFT - 1, PIN_DECK_TOP_Y)
      ctx.lineTo(LANE_LEFT - 1, FOUL_LINE_Y + 8)
      ctx.moveTo(LANE_RIGHT + 1, PIN_DECK_TOP_Y)
      ctx.lineTo(LANE_RIGHT + 1, FOUL_LINE_Y + 8)
      ctx.stroke()

      // Maple wood lane base
      const laneGrad = ctx.createLinearGradient(0, PIN_DECK_TOP_Y, 0, LANE_VIEW_HEIGHT)
      laneGrad.addColorStop(0, '#d8a96c')
      laneGrad.addColorStop(0.22, '#e2b87b')
      laneGrad.addColorStop(0.65, '#dfb06d')
      laneGrad.addColorStop(1, '#c58f4e')
      ctx.fillStyle = laneGrad
      ctx.fillRect(LANE_LEFT, PIN_DECK_TOP_Y - 10, LANE_WIDTH, LANE_VIEW_HEIGHT - PIN_DECK_TOP_Y - 24)

      // Individual maple lane boards
      const boards = 24
      const bw = LANE_WIDTH / boards
      for (let i = 0; i < boards; i++) {
        if (i % 2 === 0) {
          ctx.fillStyle = i % 4 === 0 ? 'rgba(130, 74, 24, 0.08)' : 'rgba(255, 240, 210, 0.08)'
        } else {
          ctx.fillStyle = 'rgba(92, 50, 14, 0.05)'
        }
        ctx.fillRect(LANE_LEFT + i * bw, PIN_DECK_TOP_Y - 10, bw, LANE_VIEW_HEIGHT - PIN_DECK_TOP_Y - 24)
      }

      // Oil sheen zone (front half looks glossier)
      const oilGrad = ctx.createLinearGradient(0, OIL_END_Y, 0, FOUL_LINE_Y)
      oilGrad.addColorStop(0, 'rgba(255, 255, 255, 0.0)')
      oilGrad.addColorStop(0.25, 'rgba(255, 255, 255, 0.14)')
      oilGrad.addColorStop(0.85, 'rgba(255, 255, 255, 0.09)')
      oilGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
      ctx.fillStyle = oilGrad
      ctx.fillRect(LANE_LEFT, OIL_END_Y, LANE_WIDTH, FOUL_LINE_Y - OIL_END_Y)

      // Subtle pin deck tone
      ctx.fillStyle = 'rgba(255, 248, 232, 0.16)'
      ctx.fillRect(LANE_LEFT, PIN_DECK_TOP_Y - 10, LANE_WIDTH, PIN_DECK_BOTTOM_Y - PIN_DECK_TOP_Y + 12)

      // Targeting arrows (classic V formation)
      const arrowYBase = 486
      const arrowOffsets = [-3, -2, -1, 0, 1, 2, 3]
      for (const idx of arrowOffsets) {
        const ax = LANE_CENTER_X + idx * 24
        const ay = arrowYBase + Math.abs(idx) * 14
        ctx.fillStyle = idx === 0 ? 'rgba(185, 28, 28, 0.65)' : 'rgba(67, 40, 24, 0.58)'
        ctx.beginPath()
        ctx.moveTo(ax, ay - 14)
        ctx.lineTo(ax - 5.5, ay + 6)
        ctx.lineTo(ax + 5.5, ay + 6)
        ctx.closePath()
        ctx.fill()
      }

      // Range-finder dots
      for (let idx = -3; idx <= 3; idx++) {
        ctx.fillStyle = 'rgba(67, 40, 24, 0.45)'
        ctx.beginPath()
        ctx.arc(LANE_CENTER_X + idx * 24, 588, 2.3, 0, Math.PI * 2)
        ctx.fill()
      }

      // Approach dots
      for (let idx = -3; idx <= 3; idx++) {
        ctx.fillStyle = idx === 0 ? 'rgba(185, 28, 28, 0.5)' : 'rgba(67, 40, 24, 0.38)'
        ctx.beginPath()
        ctx.arc(LANE_CENTER_X + idx * 24, 692, 2.6, 0, Math.PI * 2)
        ctx.fill()
      }

      // Foul line
      ctx.fillStyle = '#991b1b'
      ctx.fillRect(LANE_LEFT, FOUL_LINE_Y - 2, LANE_WIDTH, 5)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)'
      ctx.fillRect(LANE_LEFT, FOUL_LINE_Y - 2, LANE_WIDTH, 1.4)

      // Dark pin pit behind back wall
      ctx.fillStyle = '#090c12'
      ctx.fillRect(GUTTER_LEFT_OUTER - 4, 24, LANE_WIDTH + GUTTER_WIDTH * 2 + 8, BACK_WALL_Y - 12)

      // Overhead pinsetter hood shadow/cap
      const hoodGrad = ctx.createLinearGradient(0, 16, 0, 74)
      hoodGrad.addColorStop(0, '#1e293b')
      hoodGrad.addColorStop(0.6, '#0f172a')
      hoodGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)')
      ctx.fillStyle = hoodGrad
      drawRoundedRect(ctx, GUTTER_LEFT_OUTER - 12, 16, LANE_WIDTH + GUTTER_WIDTH * 2 + 24, 48, 10)
      ctx.fill()

      // Decorative lane header accent light & frame indicator inside hood
      const lampGrad = ctx.createLinearGradient(LANE_LEFT, 0, LANE_RIGHT, 0)
      lampGrad.addColorStop(0, 'rgba(56, 189, 248, 0.1)')
      lampGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.9)')
      lampGrad.addColorStop(1, 'rgba(56, 189, 248, 0.1)')
      ctx.fillStyle = lampGrad
      ctx.fillRect(LANE_LEFT + 12, 54, LANE_WIDTH - 24, 3.5)

      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 13px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`FRAME ${s.currentFrame} · ROLL ${s.rollInFrame}`, LANE_CENTER_X, 42)

      // Subtle pin deck spot markers (tiny faint dots where pins sit)
      for (const pin of s.pins) {
        ctx.fillStyle = 'rgba(100, 62, 22, 0.22)'
        ctx.beginPath()
        ctx.arc(pin.homeX, pin.homeY, 3, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw aim trajectory preview
      if (s.phase === 'aiming' && guideRef.current) {
        const preview = computeAimPreview(s, 110)
        if (preview.length > 1) {
          ctx.save()
          let gutterWarn = false
          for (let i = 1; i < preview.length; i++) {
            const p = preview[i]
            if (p.inGutter) gutterWarn = true
            const alpha = Math.max(0.18, 0.85 - i / preview.length * 0.65)
            ctx.fillStyle = p.inGutter ? `rgba(239, 68, 68, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
            const rad = i === preview.length - 1 ? 5 : 2.6
            ctx.beginPath()
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2)
            ctx.fill()
            if (i === preview.length - 1 && !p.inGutter) {
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)'
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.arc(p.x, p.y, 10, 0, Math.PI * 2)
              ctx.stroke()
            }
          }
          if (gutterWarn) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.92)'
            ctx.font = 'bold 11px Inter, system-ui, sans-serif'
            ctx.textAlign = 'center'
            ctx.fillText(copyRef.current.gutterWarning, LANE_CENTER_X, 248)
          }
          ctx.restore()
        }
      }

      // Ball trail when rolling
      const trail = trailRef.current
      if (trail.length > 1) {
        for (let i = 0; i < trail.length; i++) {
          const tp = trail[i]
          const ratio = Math.max(0, 1 - tp.lifeMs / 340)
          ctx.fillStyle = s.ball.gutter !== 'none'
            ? `rgba(148, 163, 184, ${ratio * 0.22})`
            : `rgba(56, 189, 248, ${ratio * 0.26})`
          ctx.beginPath()
          ctx.arc(tp.x, tp.y, BALL_RADIUS * (0.45 + ratio * 0.45), 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Fallen pins first, then standing pins on top
      for (const pin of s.pins) {
        if (!pin.standing) drawPin(ctx, pin)
      }
      for (const pin of s.pins) {
        if (pin.standing) drawPin(ctx, pin)
      }

      // Draw bowling ball
      const b = s.ball
      if (!b.pastBackWall || b.pitScale > 0.74) {
        ctx.save()
        ctx.translate(b.x, b.y)
        const r = b.radius * b.pitScale

        // Shadow
        ctx.fillStyle = 'rgba(20, 10, 2, 0.4)'
        ctx.beginPath()
        ctx.ellipse(3, 5, r * 1.02, r * 0.88, 0, 0, Math.PI * 2)
        ctx.fill()

        // Main glossy pearl-cobalt sphere
        const ballGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.12, 0, 0, r)
        if (b.gutter !== 'none') {
          ballGrad.addColorStop(0, '#64748b')
          ballGrad.addColorStop(0.55, '#334155')
          ballGrad.addColorStop(1, '#0f172a')
        } else {
          ballGrad.addColorStop(0, '#60a5fa')
          ballGrad.addColorStop(0.32, '#2563eb')
          ballGrad.addColorStop(0.75, '#1e3a8a')
          ballGrad.addColorStop(1, '#0f172a')
        }
        ctx.fillStyle = ballGrad
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fill()

        // Subtle pearl swirl arc rotating with ball roll
        ctx.save()
        ctx.rotate(b.rollAngle * 0.35 + b.spinVisualAngle)
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.32)'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(0, 0, r * 0.62, 0.3, 1.8)
        ctx.stroke()

        // Three finger holes
        ctx.fillStyle = '#090d16'
        const holeOffset = Math.sin(b.rollAngle) * r * 0.25
        ctx.beginPath()
        ctx.arc(-3.5, -2.5 + holeOffset * 0.4, 2.0, 0, Math.PI * 2)
        ctx.arc(3.5, -2.5 + holeOffset * 0.4, 2.0, 0, Math.PI * 2)
        ctx.arc(0, 3.8 + holeOffset * 0.4, 2.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        // Specular gloss dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)'
        ctx.beginPath()
        ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.28, r * 0.17, -0.6, 0, Math.PI * 2)
        ctx.fill()

        // Subtle pulse ring when aiming
        if (s.phase === 'aiming') {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(0, 0, r + 4, 0, Math.PI * 2)
          ctx.stroke()
        }

        ctx.restore()
      }

      // Spin indicator badge near bottom when aiming
      if (s.phase === 'aiming' && Math.abs(s.aim.spin) > 0.05) {
        const dir = s.aim.spin < 0 ? '↺' : '↻'
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)'
        drawRoundedRect(ctx, LANE_CENTER_X - 48, 706, 96, 22, 11)
        ctx.fill()
        ctx.fillStyle = '#7dd3fc'
        ctx.font = '600 11px Inter, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(`${dir} Hook ${Math.round(Math.abs(s.aim.spin) * 100)}%`, LANE_CENTER_X, 721)
      }

      // Particles
      for (const p of particlesRef.current) {
        const alpha = Math.max(0, 1 - p.lifeMs / p.maxLifeMs)
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.fillStyle = p.color
        if (p.shape === 'rect') {
          ctx.fillRect(-p.radius, -p.radius * 0.6, p.radius * 2, p.radius * 1.2)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      // Floating callout text
      for (const ft of floatingRef.current) {
        const t = ft.lifeMs / ft.maxLifeMs
        const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85)
        const lift = t * 38
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.textAlign = 'center'
        ctx.font = '900 30px Inter, system-ui, sans-serif'
        ctx.lineWidth = 5
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'
        ctx.strokeText(ft.text, ft.x, ft.y - lift)
        ctx.fillStyle = ft.color
        ctx.fillText(ft.text, ft.x, ft.y - lift)
        if (ft.subText) {
          ctx.font = '700 15px Inter, system-ui, sans-serif'
          ctx.lineWidth = 3.5
          ctx.strokeText(ft.subText, ft.x, ft.y - lift + 24)
          ctx.fillStyle = '#f8fafc'
          ctx.fillText(ft.subText, ft.x, ft.y - lift + 24)
        }
        ctx.restore()
      }
    }

    const tick = (now: number) => {
      const rawDt = Math.min(80, Math.max(0, now - lastTime))
      lastTime = now
      accumulator += rawDt

      let current = stateRef.current
      let steps = 0
      while (accumulator >= FIXED_STEP_MS && steps < 4) {
        accumulator -= FIXED_STEP_MS
        steps++
        if (current.phase === 'rolling' || current.phase === 'settling') {
          const next = stepGame(current, 1)
          if (next !== current) {
            if (!next.ball.pastBackWall && next.rollTicks % 2 === 0) {
              trailRef.current.push({ x: next.ball.x, y: next.ball.y, lifeMs: 0 })
            }
            processEvents(next.pendingEvents, next)
            current = next
            stateRef.current = next
            setGame(next)
          }
        }
      }

      // Advance VFX
      particlesRef.current = particlesRef.current.filter(p => {
        p.lifeMs += rawDt
        p.vy += p.gravity * (rawDt / 1000)
        p.x += p.vx * (rawDt / 1000)
        p.y += p.vy * (rawDt / 1000)
        p.rotation += p.vRot * (rawDt / 1000)
        return p.lifeMs < p.maxLifeMs
      })
      floatingRef.current = floatingRef.current.filter(f => {
        f.lifeMs += rawDt
        return f.lifeMs < f.maxLifeMs
      })
      trailRef.current = trailRef.current.filter(tp => {
        tp.lifeMs += rawDt
        return tp.lifeMs < 340
      })

      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const targetW = Math.round(LANE_VIEW_WIDTH * dpr)
        const targetH = Math.round(LANE_VIEW_HEIGHT * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          renderFrame(ctx, current)
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [processEvents])

  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * LANE_VIEW_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LANE_VIEW_HEIGHT,
    }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (game.phase !== 'aiming') return
    const pt = getCanvasPoint(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    dragStartRef.current = pt

    const distToBall = Math.hypot(pt.x - game.ball.x, pt.y - game.ball.y)
    if (distToBall <= BALL_RADIUS + 26 || pt.y >= BALL_START_Y - 10) {
      dragModeRef.current = 'slingshot'
    } else {
      dragModeRef.current = 'aim'
      const dx = pt.x - game.ball.x
      const dy = Math.max(40, game.ball.y - pt.y)
      const angle = Math.atan2(dx, dy)
      updateAim({ angle })
    }
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (game.phase !== 'aiming' || dragModeRef.current === 'none') return
    const pt = getCanvasPoint(e)
    if (dragModeRef.current === 'slingshot') {
      const pullY = pt.y - dragStartRef.current.y
      const pullX = dragStartRef.current.x - pt.x
      if (pullY > 12) {
        const power = Math.min(MAX_POWER, Math.max(MIN_POWER, pullY / 100))
        const angle = Math.max(-MAX_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, pullX * 0.0045))
        updateAim({ power, angle })
      } else {
        updateAim({ startXOffset: pt.x - LANE_CENTER_X })
      }
    } else {
      const dx = pt.x - game.ball.x
      const dy = Math.max(40, game.ball.y - pt.y)
      const angle = Math.atan2(dx, dy)
      updateAim({ angle })
    }
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragModeRef.current === 'slingshot') {
      const pt = getCanvasPoint(e)
      const pullY = pt.y - dragStartRef.current.y
      if (pullY > 26 && stateRef.current.phase === 'aiming') {
        handleRoll()
      }
    }
    dragModeRef.current = 'none'
  }

  const angleDeg = Math.round((game.aim.angle * 180) / Math.PI)
  const powerPct = Math.round(game.aim.power * 100)
  const spinPct = Math.round(game.aim.spin * 100)
  const rating = useMemo(() => getScoreRating(game.totalScore), [game.totalScore])

  const spinText =
    Math.abs(spinPct) <= 4
      ? copy.spinStraight
      : spinPct < 0
        ? `${copy.spinLeft} ${Math.abs(spinPct)}%`
        : `${copy.spinRight} ${spinPct}%`

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy & toolbar row */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{copy.privacyBadge}</span>
            <span className="hidden text-slate-500 dark:text-slate-400 md:inline">— {copy.privacyNote}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuide(v => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                showGuide
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              {showGuide ? copy.guideOn : copy.guideOff}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled(v => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                soundEnabled
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restartBtn}
            </button>
          </div>
        </div>

        {/* 10-Frame Official Scoreboard */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Disc3 className="h-3.5 w-3.5 text-sky-500" />
              {copy.scoreboardTitle}
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{copy.notices[game.notice]}</span>
              <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                {copy.maxPossibleLabel}: {game.maxPossibleScore}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[660px] grid-cols-[repeat(9,minmax(0,1fr))_minmax(0,1.35fr)_minmax(0,1fr)] overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
              {game.frames.map(f => {
                const isActive = game.phase !== 'finished' && f.frameNumber === game.currentFrame
                const isTenth = f.frameNumber === 10
                const boxCount = isTenth ? 3 : 2
                return (
                  <div
                    key={f.frameNumber}
                    className={`flex flex-col border-r border-slate-300 dark:border-slate-700 ${
                      isActive
                        ? 'bg-sky-50/90 ring-2 ring-inset ring-sky-500 dark:bg-sky-950/50'
                        : 'bg-slate-50/60 dark:bg-slate-950/40'
                    }`}
                  >
                    <div
                      className={`border-b border-slate-300 py-0.5 text-center text-[11px] font-bold dark:border-slate-700 ${
                        isActive
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {f.frameNumber}
                    </div>
                    <div className={`grid ${isTenth ? 'grid-cols-3' : 'grid-cols-2'} border-b border-slate-200/80 dark:border-slate-800`}>
                      {Array.from({ length: boxCount }).map((_, idx) => {
                        const sym = f.symbols[idx] ?? ''
                        const highlightClass =
                          sym === 'X'
                            ? 'text-amber-600 dark:text-amber-400'
                            : sym === '/'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : sym === '-'
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                        return (
                          <div
                            key={idx}
                            className={`flex h-6 items-center justify-center text-xs font-extrabold ${
                              idx > 0 ? 'border-l border-slate-200/80 dark:border-slate-800' : ''
                            } ${highlightClass}`}
                          >
                            {sym}
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex h-8 items-center justify-center text-sm font-black tabular-nums text-slate-900 dark:text-white">
                      {f.cumulativeScore !== null ? f.cumulativeScore : ''}
                    </div>
                  </div>
                )
              })}

              {/* Total box */}
              <div className="flex flex-col bg-slate-900 text-white dark:bg-slate-800">
                <div className="border-b border-slate-700 bg-slate-950/60 py-0.5 text-center text-[11px] font-bold uppercase tracking-wide text-amber-300">
                  {copy.totalCol}
                </div>
                <div className="flex flex-1 items-center justify-center text-xl font-black tabular-nums text-amber-300">
                  {game.totalScore}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main interactive grid: Lane Canvas + Controls Panel */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,460px)_1fr]">
          {/* Lane Canvas Card */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-950 p-3 shadow-sm dark:border-slate-800">
            <div className="relative w-full max-w-[420px]">
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{ touchAction: 'none', aspectRatio: `${LANE_VIEW_WIDTH} / ${LANE_VIEW_HEIGHT}` }}
                className="block w-full cursor-crosshair rounded-xl shadow-lg"
              />

              {/* Game Over overlay */}
              {game.phase === 'finished' && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/75 p-4 backdrop-blur-sm">
                  <div className="w-full max-w-[300px] rounded-2xl border border-amber-400/40 bg-slate-900/95 p-5 text-center shadow-2xl">
                    <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                      <Trophy className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-black text-white">{copy.gameOverTitle}</h3>
                    <p className="mt-1 text-3xl font-black tabular-nums text-amber-400">{game.totalScore}</p>
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      {copy.ratings[rating]}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-950/70 p-2.5 text-xs">
                      <div>
                        <div className="text-slate-400">X</div>
                        <div className="font-bold text-amber-300">{game.totalStrikes}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">/</div>
                        <div className="font-bold text-emerald-300">{game.totalSpares}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">-</div>
                        <div className="font-bold text-slate-300">{game.totalGutters}</div>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-400">{copy.gameOverSub}</p>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-400"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-400">{copy.canvasHint}</p>
          </div>

          {/* Right Panel: Stats + Aiming Sliders + Rules */}
          <div className="flex flex-col gap-4">
            {/* Stat tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.frameLabel}</div>
                <div className="mt-0.5 text-xl font-black tabular-nums text-slate-900 dark:text-white">
                  {game.currentFrame}/10
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.scoreLabel}</div>
                <div className="mt-0.5 text-xl font-black tabular-nums text-sky-600 dark:text-sky-400">
                  {game.totalScore}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.bestSessionLabel}</div>
                <div className="mt-0.5 text-xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                  {sessionBest ?? '--'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.strikesLabel}</div>
                <div className="mt-0.5 text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                  {game.totalStrikes}
                </div>
              </div>
            </div>

            {/* Aim & Throw Controls */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-4">
                {/* Position */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{copy.positionLabel}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {Math.round(game.aim.startXOffset)} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-MAX_START_OFFSET}
                    max={MAX_START_OFFSET}
                    step={1}
                    value={game.aim.startXOffset}
                    disabled={game.phase !== 'aiming'}
                    onChange={e => updateAim({ startXOffset: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 dark:bg-slate-700"
                  />
                </div>

                {/* Aim Angle */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{copy.angleLabel}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">{angleDeg > 0 ? `+${angleDeg}` : angleDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-MAX_AIM_ANGLE}
                    max={MAX_AIM_ANGLE}
                    step={0.005}
                    value={game.aim.angle}
                    disabled={game.phase !== 'aiming'}
                    onChange={e => updateAim({ angle: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 dark:bg-slate-700"
                  />
                </div>

                {/* Power */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{copy.powerLabel}</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">{powerPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_POWER}
                    max={MAX_POWER}
                    step={0.01}
                    value={game.aim.power}
                    disabled={game.phase !== 'aiming'}
                    onChange={e => updateAim({ power: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-500 dark:bg-slate-700"
                  />
                </div>

                {/* Spin / Hook */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{copy.spinLabel}</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">{spinText}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={game.aim.spin}
                    disabled={game.phase !== 'aiming'}
                    onChange={e => updateAim({ spin: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-500 dark:bg-slate-700"
                  />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                    <span>↺ {copy.spinLeft}</span>
                    <span>{copy.spinStraight}</span>
                    <span>{copy.spinRight} ↻</span>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={game.phase !== 'aiming'}
                    onClick={handleRoll}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-sky-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {copy.rollBtn}
                  </button>
                  <button
                    type="button"
                    disabled={game.phase !== 'aiming'}
                    onClick={() => updateAim({ startXOffset: 0, angle: 0, spin: 0 })}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {copy.resetAimBtn}
                  </button>
                </div>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">{copy.keyboardHint}</p>
              </div>
            </div>

            {/* Extra Stats Row */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-slate-500 dark:text-slate-400">{copy.strikesLabel}</div>
                <div className="mt-0.5 text-base font-bold text-amber-600 dark:text-amber-400">{game.totalStrikes}</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-slate-500 dark:text-slate-400">{copy.sparesLabel}</div>
                <div className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">{game.totalSpares}</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-slate-500 dark:text-slate-400">{copy.guttersLabel}</div>
                <div className="mt-0.5 text-base font-bold text-slate-600 dark:text-slate-300">{game.totalGutters}</div>
              </div>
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
