import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  ChevronRight,
  Compass,
  Flag,
  Info,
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
  COURSE_HEIGHT,
  COURSE_WIDTH,
  COURSES,
  CUP_RADIUS,
  FIXED_STEP_MS,
  MAX_STROKES_PER_HOLE,
  MIN_SHOT_POWER,
  TOTAL_COURSE_PAR,
  TOTAL_HOLES,
  computeAimPreview,
  createGame,
  formatScoreVsPar,
  getHoleDef,
  getMovingWallRect,
  nextHole,
  restartCurrentHole,
  restartRound,
  selectHole,
  shoot,
  stepGame,
  type GolfEvent,
  type HoleDef,
  type MiniGolfState,
  type NoticeCode,
  type ScoreBadge,
} from '../../lib/miniGolf'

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
}

interface Ripple {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
  color: string
  maxRadius: number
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
  restartHole: string
  restartRound: string
  nextHole: string
  finishRound: string
  playAgain: string
  holeLabel: string
  parLabel: string
  strokesLabel: string
  totalLabel: string
  bestSessionLabel: string
  waterPenaltyLabel: string
  powerLabel: string
  puttBtn: string
  scorecardTitle: string
  scorecardHole: string
  scorecardPar: string
  scorecardStrokes: string
  scorecardDiff: string
  scorecardTotal: string
  controlsTitle: string
  rulesTitle: string
  controlsList: string[]
  rulesList: string[]
  dragHint: string
  keyboardHint: string
  roundCompleteTitle: string
  roundCompleteSub: string
  holeCompleteSub: string
  holes: Record<string, string>
  notices: Record<NoticeCode, string>
  badges: Record<ScoreBadge, string>
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传不保存',
    privacyNote: '所有物理演算与计分均在浏览器内存中完成，零网络请求、不写入 localStorage 或 Cookie，刷新即重置。',
    soundOn: '音效开',
    soundOff: '音效关',
    guideOn: '辅助线开',
    guideOff: '辅助线关',
    restartHole: '重打本洞',
    restartRound: '重新开局',
    nextHole: '下一洞',
    finishRound: '查看总成绩',
    playAgain: '再来一轮',
    holeLabel: '洞号',
    parLabel: '标准杆',
    strokesLabel: '本洞杆数',
    totalLabel: '总杆数',
    bestSessionLabel: '本页最佳',
    waterPenaltyLabel: '落水罚杆',
    powerLabel: '击球力度',
    puttBtn: '挥杆击球',
    scorecardTitle: '记分卡（9 洞）',
    scorecardHole: '洞号',
    scorecardPar: 'Par',
    scorecardStrokes: '杆数',
    scorecardDiff: '差值',
    scorecardTotal: '合计',
    controlsTitle: '操作方式',
    rulesTitle: '规则与地形说明',
    controlsList: [
      '鼠标 / 触屏：在球场内按住向后拖动（弹弓式拉杆）瞄准并蓄力，松手即击球；拉回起点附近松手可取消。',
      '键盘：←/→ 或 A/D 调整方向（按住 Shift 微调），↑/↓ 或 W/S 调整力度，Space / Enter 击球或进入下一洞。',
      '点击下方洞号按钮可自由切洞练习；按 R 重打当前洞。',
    ],
    rulesList: [
      '速度低于阈值且进入球洞范围即可进洞；球速过快会从洞口掠过/弹开（Lip Out）。',
      '沙坑（金色区域）：显著增加滚动阻力与减速，适合稳控短推。',
      '水池（蓝色区域）：落水罚 +1 杆并自动复位到上次安全击球点。',
      '圆形弹柱与移动木门：利用反弹或抓准时机穿过狭窄球道；单洞上限 10 杆。',
    ],
    dragHint: '按住向后拖拽瞄准蓄力，松手挥杆',
    keyboardHint: '键盘：←/→ 瞄准 · ↑/↓ 力度 · 空格击球',
    roundCompleteTitle: '9 洞完赛！',
    roundCompleteSub: '本轮总成绩',
    holeCompleteSub: '本洞完成',
    holes: {
      hole1: '热身直道',
      hole2: '木墙折弯',
      hole3: '双池窄桥',
      hole4: '弹柱花园',
      hole5: '风车闸门',
      hole6: '弯道孤岛',
      hole7: '峡谷连弯',
      hole8: '双门水障',
      hole9: '终极果岭',
    },
    notices: {
      ready: '拖动球体向后蓄力，瞄准洞杯轻轻推杆。',
      rolling: '球体滚动中…',
      sand: '进入沙坑！摩擦力大幅增加。',
      water_penalty: '落水罚杆 +1！已复位至上次安全位置。',
      bumper: '撞击弹柱！借力反弹！',
      max_strokes: '已达单洞上限 10 杆，自动结束本洞。',
      hole_in_one: '一杆进洞！太精彩了！',
      albatross: '信天翁（-3）！传奇一击！',
      eagle: '老鹰球（-2）！',
      birdie: '小鸟球（-1）！',
      par: '标准杆（Par）！稳健！',
      bogey: '柏忌（+1），再接再厉。',
      double_bogey: '双柏忌（+2）。',
      over_par: '本洞完成，继续挑战下一洞！',
      round_complete: '恭喜完成全部 9 洞！',
    },
    badges: {
      'hole-in-one': '一杆进洞',
      albatross: '信天翁',
      eagle: '老鹰球',
      birdie: '小鸟球',
      par: '标准杆',
      bogey: '柏忌',
      'double-bogey': '双柏忌',
      over: '超标',
    },
  },
  'en-US': {
    privacyBadge: 'Local only · No uploads or storage',
    privacyNote: 'All physics and scoring run strictly in browser memory. Zero network requests, no localStorage or cookies — refreshing resets the round.',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
    guideOn: 'Guide On',
    guideOff: 'Guide Off',
    restartHole: 'Restart Hole',
    restartRound: 'New Round',
    nextHole: 'Next Hole',
    finishRound: 'View Summary',
    playAgain: 'Play Again',
    holeLabel: 'Hole',
    parLabel: 'Par',
    strokesLabel: 'Strokes',
    totalLabel: 'Total',
    bestSessionLabel: 'Session Best',
    waterPenaltyLabel: 'Water Penalty',
    powerLabel: 'Power',
    puttBtn: 'Putt',
    scorecardTitle: 'Scorecard (9 Holes)',
    scorecardHole: 'Hole',
    scorecardPar: 'Par',
    scorecardStrokes: 'Strokes',
    scorecardDiff: '+/-',
    scorecardTotal: 'Total',
    controlsTitle: 'Controls',
    rulesTitle: 'Rules & Hazards',
    controlsList: [
      'Mouse / Touch: Drag backward anywhere on the green (slingshot style) to aim & charge power; release to putt. Release near the start to cancel.',
      'Keyboard: ←/→ or A/D to aim (hold Shift for fine control), ↑/↓ or W/S for power, Space / Enter to putt or advance.',
      'Click any hole button below to practice freely; press R to restart the current hole.',
    ],
    rulesList: [
      'The ball drops into the cup only when entering below the speed threshold; overly fast shots lip out / skip across.',
      'Sand bunkers (tan zones): heavy drag slows the ball quickly — favor gentle controlled putts.',
      'Water hazards (blue zones): +1 penalty stroke and instant reset to your last safe spot.',
      'Round bumpers & moving gates create bank shots and timing puzzles; max 10 strokes per hole.',
    ],
    dragHint: 'Drag back to aim & charge, release to putt',
    keyboardHint: 'Keys: ←/→ Aim · ↑/↓ Power · Space Putt',
    roundCompleteTitle: '9 Holes Complete!',
    roundCompleteSub: 'Final Score',
    holeCompleteSub: 'Hole Complete',
    holes: {
      hole1: 'Warm-up Straight',
      hole2: 'Timber Bank',
      hole3: 'Twin Ponds',
      hole4: 'Bumper Garden',
      hole5: 'Moving Gate',
      hole6: 'Lagoon Dogleg',
      hole7: 'Canyon Chicane',
      hole8: 'Water Sprint',
      hole9: 'Grand Finale',
    },
    notices: {
      ready: 'Drag back to charge power and aim for the cup.',
      rolling: 'Ball rolling…',
      sand: 'In sand bunker — heavy friction!',
      water_penalty: 'Water hazard! +1 penalty stroke, reset to last safe spot.',
      bumper: 'Bumper bounce!',
      max_strokes: 'Max 10 strokes reached — hole ended.',
      hole_in_one: 'Hole in One! Incredible!',
      albatross: 'Albatross (-3)! Legendary!',
      eagle: 'Eagle (-2)!',
      birdie: 'Birdie (-1)!',
      par: 'Par! Solid putting.',
      bogey: 'Bogey (+1). Keep going!',
      double_bogey: 'Double Bogey (+2).',
      over_par: 'Hole complete — onward!',
      round_complete: 'All 9 holes completed!',
    },
    badges: {
      'hole-in-one': 'Ace',
      albatross: 'Albatross',
      eagle: 'Eagle',
      birdie: 'Birdie',
      par: 'Par',
      bogey: 'Bogey',
      'double-bogey': 'Double',
      over: 'Over',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル · 送信・保存なし',
    privacyNote: '物理演算とスコア管理はすべてブラウザのメモリ内のみで実行されます。通信や localStorage・Cookie への保存は一切ありません。',
    soundOn: '効果音 ON',
    soundOff: '効果音 OFF',
    guideOn: 'ガイド ON',
    guideOff: 'ガイド OFF',
    restartHole: 'このホールをやり直す',
    restartRound: '最初から',
    nextHole: '次のホール',
    finishRound: '結果を見る',
    playAgain: 'もう一度遊ぶ',
    holeLabel: 'ホール',
    parLabel: 'パー',
    strokesLabel: '打数',
    totalLabel: '合計',
    bestSessionLabel: 'ベスト(本ページ)',
    waterPenaltyLabel: '池ポチャ',
    powerLabel: 'パワー',
    puttBtn: '打つ',
    scorecardTitle: 'スコアカード（9 ホール）',
    scorecardHole: 'ホール',
    scorecardPar: 'Par',
    scorecardStrokes: '打数',
    scorecardDiff: '差',
    scorecardTotal: '合計',
    controlsTitle: '操作方法',
    rulesTitle: 'ルール・障害物',
    controlsList: [
      'マウス／タッチ：コース上で後ろにドラッグして方向とパワーを決め、離すとショット。開始点付近で離すとキャンセルできます。',
      'キーボード：←/→ または A/D で照準（Shift で微調整）、↑/↓ または W/S でパワー調整、Space / Enter でショット。',
      '下のホール番号ボタンで自由に選択可能。R キーで現在のホールをリスタート。',
    ],
    rulesList: [
      '速度がしきい値以下でカップに入るとカップイン。速すぎるとカップ上をすり抜けます（リップアウト）。',
      'バンカー（砂地）：摩擦が大きく急減速します。',
      'ウォーターハザード（池）：+1 ペナルティで直前の安全位置にリセットされます。',
      '円形バンパーと動くゲートを活かして攻略しましょう。1 ホール最大 10 打。',
    ],
    dragHint: '後ろへドラッグして狙い＆パワー調整',
    keyboardHint: 'キー：←/→ 方向 · ↑/↓ パワー · Space 打つ',
    roundCompleteTitle: '全 9 ホール完走！',
    roundCompleteSub: '最終スコア',
    holeCompleteSub: 'ホールアウト',
    holes: {
      hole1: 'ストレート',
      hole2: '木壁バンク',
      hole3: 'ツインポンド',
      hole4: 'バンパーガーデン',
      hole5: '動くゲート',
      hole6: 'ラグーンドッグレッグ',
      hole7: 'キャニオンシケイン',
      hole8: 'ダブルゲート池越え',
      hole9: 'グランドフィナーレ',
    },
    notices: {
      ready: '後ろへドラッグしてパワーを溜め、カップを狙いましょう。',
      rolling: '転がり中…',
      sand: 'バンカーに入りました！減速に注意。',
      water_penalty: 'ウォーターハザード！+1 打で安全地点に戻りました。',
      bumper: 'バンパー反射！',
      max_strokes: '最大 10 打に到達したためホール終了です。',
      hole_in_one: 'ホールインワン！お見事！',
      albatross: 'アルバトロス（-3）！',
      eagle: 'イーグル（-2）！',
      birdie: 'バーディ（-1）！',
      par: 'パー！ナイスショット。',
      bogey: 'ボギー（+1）。',
      double_bogey: 'ダブルボギー（+2）。',
      over_par: 'ホール完了。次へ進みましょう！',
      round_complete: '全 9 ホール完了おめでとうございます！',
    },
    badges: {
      'hole-in-one': 'エース',
      albatross: 'アルバトロス',
      eagle: 'イーグル',
      birdie: 'バーディ',
      par: 'パー',
      bogey: 'ボギー',
      'double-bogey': 'ダボ',
      over: 'オーバー',
    },
  },
}

const BADGE_STYLE: Record<ScoreBadge, string> = {
  'hole-in-one': 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40',
  albatross: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-500/40',
  eagle: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40',
  birdie: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-500/20 dark:text-green-200 dark:border-green-500/40',
  par: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-500/40',
  bogey: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/40',
  'double-bogey': 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/40',
  over: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-500/20 dark:text-red-200 dark:border-red-500/40',
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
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

function playGolfAudio(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  events: GolfEvent[],
) {
  if (!enabled || events.length === 0) return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!ctxRef.current) ctxRef.current = new AudioCtx()
    const actx = ctxRef.current
    if (actx.state === 'suspended') {
      void actx.resume()
    }
    const now = actx.currentTime

    const playTone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
      delay = 0,
    ) => {
      const osc = actx.createOscillator()
      const gain = actx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freqStart, now + delay)
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + duration)
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(actx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.02)
    }

    // Deduplicate loud bursts inside a single frame
    let playedWall = false
    let playedBumper = false
    let playedLip = false
    for (const ev of events) {
      if (ev.kind === 'putt') {
        playTone(210 + ev.intensity * 90, 95, 0.08, 'triangle', 0.14 * Math.max(0.4, ev.intensity))
      } else if (ev.kind === 'wall-hit' && !playedWall) {
        playedWall = true
        playTone(170, 85, 0.06, 'sine', 0.09 * Math.max(0.25, ev.intensity))
      } else if (ev.kind === 'bumper-hit' && !playedBumper) {
        playedBumper = true
        playTone(320, 560, 0.09, 'triangle', 0.14)
        playTone(620, 380, 0.11, 'sine', 0.08, 0.04)
      } else if (ev.kind === 'sand-enter') {
        playTone(120, 68, 0.11, 'sawtooth', 0.035)
      } else if (ev.kind === 'water-splash') {
        playTone(460, 140, 0.22, 'sine', 0.12)
        playTone(280, 90, 0.28, 'triangle', 0.09, 0.04)
      } else if (ev.kind === 'lip-out' && !playedLip) {
        playedLip = true
        playTone(760, 520, 0.06, 'sine', 0.07)
      } else if (ev.kind === 'cup-in') {
        // Rattle + cheerful chord
        playTone(523.25, 523.25, 0.18, 'triangle', 0.12, 0.0)
        playTone(659.25, 659.25, 0.2, 'triangle', 0.12, 0.09)
        playTone(783.99, 783.99, 0.26, 'sine', 0.14, 0.18)
        playTone(1046.5, 1046.5, 0.36, 'sine', 0.13, 0.27)
      } else if (ev.kind === 'max-strokes') {
        playTone(240, 160, 0.25, 'triangle', 0.08)
      }
    }
  } catch {
    // Web Audio unavailable — fail silently.
  }
}

export default function MiniGolf() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [gameState, setGameState] = useState<MiniGolfState>(() => createGame(0))
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showGuide, setShowGuide] = useState(true)
  const [sessionBest, setSessionBest] = useState<number | null>(null)
  const [aimAngle, setAimAngle] = useState(0)
  const [aimPower, setAimPower] = useState(0.55)
  const [isDragging, setIsDragging] = useState(false)

  const stateRef = useRef(gameState)
  stateRef.current = gameState
  const soundRef = useRef(soundEnabled)
  soundRef.current = soundEnabled
  const guideRef = useRef(showGuide)
  guideRef.current = showGuide
  const aimAngleRef = useRef(aimAngle)
  aimAngleRef.current = aimAngle
  const aimPowerRef = useRef(aimPower)
  aimPowerRef.current = aimPower
  const draggingRef = useRef(false)
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null)
  const activePointerIdRef = useRef<number | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const ripplesRef = useRef<Ripple[]>([])
  const trailRef = useRef<TrailPoint[]>([])
  const bumperFlashRef = useRef<Map<number, number>>(new Map())

  const currentHole = useMemo(() => getHoleDef(gameState.holeIndex), [gameState.holeIndex])

  const emitEffects = useCallback((events: GolfEvent[], hole: HoleDef) => {
    for (const ev of events) {
      if (ev.kind === 'water-splash') {
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 0,
          maxLifeMs: 650,
          color: '#e0f2fe',
          maxRadius: 48,
        })
        for (let i = 0; i < 16; i += 1) {
          const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.25
          const spd = 65 + Math.random() * 110
          particlesRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            lifeMs: 0,
            maxLifeMs: 420 + Math.random() * 240,
            color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
            radius: 2.5 + Math.random() * 2.5,
            gravity: 260,
          })
        }
      } else if (ev.kind === 'sand-enter') {
        for (let i = 0; i < 10; i += 1) {
          const ang = Math.random() * Math.PI * 2
          const spd = 25 + Math.random() * 65
          particlesRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            lifeMs: 0,
            maxLifeMs: 320 + Math.random() * 180,
            color: i % 2 === 0 ? '#f6e0a4' : '#d8b467',
            radius: 2 + Math.random() * 2,
            gravity: 60,
          })
        }
      } else if (ev.kind === 'bumper-hit') {
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 0,
          maxLifeMs: 320,
          color: '#fde047',
          maxRadius: 34,
        })
        // Flash closest bumper
        let bestIdx = -1
        let bestDist = Infinity
        hole.bumpers.forEach((b, idx) => {
          const d = Math.hypot(b.x - ev.x, b.y - ev.y)
          if (d < bestDist) {
            bestDist = d
            bestIdx = idx
          }
        })
        if (bestIdx >= 0) bumperFlashRef.current.set(bestIdx, 260)
      } else if (ev.kind === 'cup-in') {
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 0,
          maxLifeMs: 700,
          color: '#fde047',
          maxRadius: 56,
        })
        const confetti = ['#fde047', '#34d399', '#38bdf8', '#fb7185', '#f97316', '#ffffff']
        for (let i = 0; i < 28; i += 1) {
          const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2
          const spd = 85 + Math.random() * 165
          particlesRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            lifeMs: 0,
            maxLifeMs: 650 + Math.random() * 380,
            color: confetti[i % confetti.length],
            radius: 3 + Math.random() * 2.5,
            gravity: 220,
          })
        }
      } else if (ev.kind === 'wall-hit' && ev.intensity > 0.25) {
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          lifeMs: 0,
          maxLifeMs: 220,
          color: 'rgba(255,255,255,0.65)',
          maxRadius: 16,
        })
      }
    }
  }, [])

  // Update session-only best score when a full round completes.
  useEffect(() => {
    if (gameState.phase === 'finished' && gameState.holeResults.length === TOTAL_HOLES) {
      setSessionBest((prev) =>
        prev === null || gameState.totalStrokes < prev ? gameState.totalStrokes : prev,
      )
    }
  }, [gameState.phase, gameState.holeResults.length, gameState.totalStrokes])

  const pointTowardCup = useCallback((state: MiniGolfState) => {
    const hole = getHoleDef(state.holeIndex)
    const ang = Math.atan2(hole.cup.y - state.ball.y, hole.cup.x - state.ball.x)
    setAimAngle(ang)
  }, [])

  const handleRestartHole = useCallback(() => {
    const next = restartCurrentHole(stateRef.current)
    trailRef.current = []
    particlesRef.current = []
    ripplesRef.current = []
    setGameState(next)
    pointTowardCup(next)
  }, [pointTowardCup])

  const handleRestartRound = useCallback(() => {
    const next = restartRound()
    trailRef.current = []
    particlesRef.current = []
    ripplesRef.current = []
    setGameState(next)
    setAimPower(0.55)
    pointTowardCup(next)
  }, [pointTowardCup])

  const handleNextHole = useCallback(() => {
    const next = nextHole(stateRef.current)
    trailRef.current = []
    particlesRef.current = []
    ripplesRef.current = []
    setGameState(next)
    pointTowardCup(next)
  }, [pointTowardCup])

  const handleSelectHole = useCallback((idx: number) => {
    const next = selectHole(stateRef.current, idx)
    trailRef.current = []
    particlesRef.current = []
    ripplesRef.current = []
    setGameState(next)
    pointTowardCup(next)
  }, [pointTowardCup])

  const handleExecutePutt = useCallback((angle: number, power: number) => {
    const next = shoot(stateRef.current, angle, power)
    if (next !== stateRef.current) {
      playGolfAudio(audioCtxRef, soundRef.current, next.events)
      setGameState(next)
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      const s = stateRef.current
      const stepAng = e.shiftKey ? 0.015 : 0.06
      const stepPwr = e.shiftKey ? 0.02 : 0.05

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setAimAngle((prev) => prev - stepAng)
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        setAimAngle((prev) => prev + stepAng)
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        setAimPower((prev) => Math.min(1, Number((prev + stepPwr).toFixed(3))))
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault()
        setAimPower((prev) => Math.max(MIN_SHOT_POWER, Number((prev - stepPwr).toFixed(3))))
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (s.phase === 'aiming') {
          e.preventDefault()
          handleExecutePutt(aimAngleRef.current, aimPowerRef.current)
        } else if (s.phase === 'hole-complete') {
          e.preventDefault()
          handleNextHole()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        handleRestartHole()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleExecutePutt, handleNextHole, handleRestartHole])

  // Convert pointer event to logical course coordinates.
  const toCoursePoint = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: ((e.clientX - rect.left) / rect.width) * COURSE_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * COURSE_HEIGHT,
    }
  }, [])

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'aiming') return
    const pt = toCoursePoint(e)
    if (!pt) return
    e.currentTarget.setPointerCapture(e.pointerId)
    activePointerIdRef.current = e.pointerId
    draggingRef.current = true
    dragOriginRef.current = pt
    setIsDragging(true)
  }, [toCoursePoint])

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || activePointerIdRef.current !== e.pointerId) return
    const origin = dragOriginRef.current
    const pt = toCoursePoint(e)
    if (!origin || !pt) return
    // Slingshot: pull opposite to shot direction.
    const dx = origin.x - pt.x
    const dy = origin.y - pt.y
    const dist = Math.hypot(dx, dy)
    if (dist > 4) {
      setAimAngle(Math.atan2(dy, dx))
      setAimPower(Math.min(1, dist / 165))
    } else {
      setAimPower(0)
    }
  }, [toCoursePoint])

  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || activePointerIdRef.current !== e.pointerId) return
    const origin = dragOriginRef.current
    const pt = toCoursePoint(e)
    draggingRef.current = false
    dragOriginRef.current = null
    activePointerIdRef.current = null
    setIsDragging(false)
    if (!origin || !pt) return
    const dx = origin.x - pt.x
    const dy = origin.y - pt.y
    const dist = Math.hypot(dx, dy)
    const power = Math.min(1, dist / 165)
    if (power >= MIN_SHOT_POWER && stateRef.current.phase === 'aiming') {
      const ang = Math.atan2(dy, dx)
      setAimAngle(ang)
      setAimPower(power)
      handleExecutePutt(ang, power)
    }
  }, [handleExecutePutt, toCoursePoint])

  // Render & fixed-timestep physics loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = COURSE_WIDTH * dpr
      const targetH = COURSE_HEIGHT * dpr
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resizeCanvas()

    const drawScene = (s: MiniGolfState, dtMs: number) => {
      const hole = getHoleDef(s.holeIndex)

      // Update visual particles/ripples/trails
      for (const [idx, ms] of bumperFlashRef.current.entries()) {
        const rem = ms - dtMs
        if (rem <= 0) bumperFlashRef.current.delete(idx)
        else bumperFlashRef.current.set(idx, rem)
      }

      if (s.phase === 'rolling') {
        trailRef.current.push({ x: s.ball.x, y: s.ball.y, lifeMs: 0 })
        if (trailRef.current.length > 26) trailRef.current.shift()
      }
      for (let i = trailRef.current.length - 1; i >= 0; i -= 1) {
        trailRef.current[i].lifeMs += dtMs
        if (trailRef.current[i].lifeMs > 360) trailRef.current.splice(i, 1)
      }

      for (let i = particlesRef.current.length - 1; i >= 0; i -= 1) {
        const p = particlesRef.current[i]
        p.lifeMs += dtMs
        if (p.lifeMs >= p.maxLifeMs) {
          particlesRef.current.splice(i, 1)
          continue
        }
        const dt = dtMs / 1000
        p.vy += p.gravity * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
      }

      for (let i = ripplesRef.current.length - 1; i >= 0; i -= 1) {
        const r = ripplesRef.current[i]
        r.lifeMs += dtMs
        if (r.lifeMs >= r.maxLifeMs) ripplesRef.current.splice(i, 1)
      }

      // 1. Landscaped background deck
      const bgGrad = ctx.createRadialGradient(
        COURSE_WIDTH / 2,
        COURSE_HEIGHT / 2,
        120,
        COURSE_WIDTH / 2,
        COURSE_HEIGHT / 2,
        620,
      )
      bgGrad.addColorStop(0, '#14532d')
      bgGrad.addColorStop(1, '#052e16')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, COURSE_WIDTH, COURSE_HEIGHT)

      // Subtle outer grass stripes
      ctx.fillStyle = 'rgba(255,255,255,0.025)'
      for (let x = 0; x < COURSE_WIDTH; x += 64) {
        ctx.fillRect(x, 0, 32, COURSE_HEIGHT)
      }

      // 2. Timber outer frame shadow & border
      const b = hole.bounds
      const railW = 14
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.45)'
      ctx.shadowBlur = 24
      ctx.shadowOffsetY = 10
      drawRoundedRect(ctx, b.x - railW, b.y - railW, b.w + railW * 2, b.h + railW * 2, 18)
      const frameGrad = ctx.createLinearGradient(0, b.y - railW, 0, b.y + b.h + railW)
      frameGrad.addColorStop(0, '#92400e')
      frameGrad.addColorStop(0.5, '#78350f')
      frameGrad.addColorStop(1, '#451a03')
      ctx.fillStyle = frameGrad
      ctx.fill()
      ctx.restore()

      // Highlight bevel on top edge
      drawRoundedRect(ctx, b.x - railW + 2, b.y - railW + 2, b.w + railW * 2 - 4, b.h + railW * 2 - 4, 16)
      ctx.strokeStyle = 'rgba(251,191,36,0.28)'
      ctx.lineWidth = 2
      ctx.stroke()

      // 3. Playable fairway turf with mowing stripes
      ctx.save()
      drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 8)
      ctx.clip()

      const turfGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h)
      turfGrad.addColorStop(0, '#22c55e')
      turfGrad.addColorStop(1, '#16a34a')
      ctx.fillStyle = turfGrad
      ctx.fillRect(b.x, b.y, b.w, b.h)

      // Alternating crisp mowing stripes
      ctx.fillStyle = 'rgba(255,255,255,0.065)'
      const stripeW = 46
      for (let x = b.x; x < b.x + b.w; x += stripeW * 2) {
        ctx.fillRect(x, b.y, stripeW, b.h)
      }

      // Inner rail drop shadow
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'
      ctx.lineWidth = 10
      ctx.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2)

      // 4. Sand bunkers
      for (const bunker of hole.bunkers) {
        ctx.save()
        drawRoundedRect(ctx, bunker.x, bunker.y, bunker.w, bunker.h, 18)
        const sGrad = ctx.createLinearGradient(bunker.x, bunker.y, bunker.x, bunker.y + bunker.h)
        sGrad.addColorStop(0, '#f3dba3')
        sGrad.addColorStop(1, '#dec07b')
        ctx.fillStyle = sGrad
        ctx.fill()
        ctx.strokeStyle = 'rgba(146,105,40,0.45)'
        ctx.lineWidth = 3
        ctx.stroke()

        // Sand grain speckles
        ctx.fillStyle = 'rgba(120,85,25,0.16)'
        const cols = Math.floor(bunker.w / 18)
        const rows = Math.floor(bunker.h / 18)
        for (let r = 1; r < rows; r += 1) {
          for (let c = 1; c < cols; c += 1) {
            const sx = bunker.x + c * 18 + ((r * 7) % 6)
            const sy = bunker.y + r * 18 + ((c * 5) % 6)
            ctx.fillRect(sx, sy, 2, 2)
          }
        }
        ctx.restore()
      }

      // 5. Water hazards with animated shimmer
      for (const w of hole.waters) {
        ctx.save()
        const rad = w.radius ?? 14
        drawRoundedRect(ctx, w.x - 4, w.y - 4, w.w + 8, w.h + 8, rad + 4)
        ctx.fillStyle = 'rgba(161, 134, 88, 0.55)'
        ctx.fill()

        drawRoundedRect(ctx, w.x, w.y, w.w, w.h, rad)
        const wGrad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h)
        wGrad.addColorStop(0, '#0284c7')
        wGrad.addColorStop(0.5, '#0369a1')
        wGrad.addColorStop(1, '#0c4a6e')
        ctx.fillStyle = wGrad
        ctx.fill()
        ctx.clip()

        // Shimmering wave bars
        ctx.strokeStyle = 'rgba(186,230,253,0.32)'
        ctx.lineWidth = 2
        const phase = s.elapsedSec * 1.4
        for (let wy = w.y + 18; wy < w.y + w.h - 10; wy += 24) {
          ctx.beginPath()
          for (let wx = w.x; wx <= w.x + w.w; wx += 14) {
            const off = Math.sin(wx * 0.05 + phase + wy * 0.1) * 3.5
            if (wx === w.x) ctx.moveTo(wx, wy + off)
            else ctx.lineTo(wx, wy + off)
          }
          ctx.stroke()
        }
        ctx.restore()

        drawRoundedRect(ctx, w.x, w.y, w.w, w.h, rad)
        ctx.strokeStyle = 'rgba(125,211,252,0.55)'
        ctx.lineWidth = 2
        ctx.stroke()
      }

      // 6. Tee pad
      ctx.save()
      drawRoundedRect(ctx, hole.tee.x - 22, hole.tee.y - 22, 44, 44, 8)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.stroke()
      ctx.restore()

      // 7. Static timber block obstacles
      for (const blk of hole.blocks) {
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.32)'
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 4
        drawRoundedRect(ctx, blk.x, blk.y, blk.w, blk.h, 6)
        const blkGrad = ctx.createLinearGradient(blk.x, blk.y, blk.x + blk.w, blk.y + blk.h)
        blkGrad.addColorStop(0, '#b45309')
        blkGrad.addColorStop(1, '#78350f')
        ctx.fillStyle = blkGrad
        ctx.fill()
        ctx.restore()

        drawRoundedRect(ctx, blk.x + 2, blk.y + 2, blk.w - 4, blk.h - 4, 4)
        ctx.strokeStyle = 'rgba(254,243,199,0.28)'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      // 8. Angled / chamfer wall segments
      for (const seg of hole.segments) {
        ctx.save()
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'
        ctx.lineWidth = 12
        ctx.beginPath()
        ctx.moveTo(seg.x1, seg.y1 + 2)
        ctx.lineTo(seg.x2, seg.y2 + 2)
        ctx.stroke()

        ctx.strokeStyle = '#92400e'
        ctx.lineWidth = 10
        ctx.beginPath()
        ctx.moveTo(seg.x1, seg.y1)
        ctx.lineTo(seg.x2, seg.y2)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(253,230,138,0.45)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(seg.x1, seg.y1)
        ctx.lineTo(seg.x2, seg.y2)
        ctx.stroke()
        ctx.restore()
      }

      // 9. Moving windmill gates (with dashed rail guide)
      for (const mw of hole.movingWalls) {
        ctx.save()
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'
        ctx.lineWidth = 4
        ctx.setLineDash([6, 6])
        ctx.beginPath()
        ctx.moveTo(mw.x1, mw.y1)
        ctx.lineTo(mw.x2, mw.y2)
        ctx.stroke()
        ctx.setLineDash([])

        const rect = getMovingWallRect(mw, s.elapsedSec)
        ctx.shadowColor = 'rgba(0,0,0,0.35)'
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 4
        drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 6)
        const mGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h)
        mGrad.addColorStop(0, '#f59e0b')
        mGrad.addColorStop(1, '#b45309')
        ctx.fillStyle = mGrad
        ctx.fill()
        ctx.restore()

        drawRoundedRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 4)
        ctx.strokeStyle = '#fef3c7'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      // 10. Circular bounce bumpers
      hole.bumpers.forEach((bmp, idx) => {
        const flash = (bumperFlashRef.current.get(idx) ?? 0) / 260
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.35)'
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 4
        ctx.beginPath()
        ctx.arc(bmp.x, bmp.y, bmp.radius + flash * 3, 0, Math.PI * 2)
        const bGrad = ctx.createRadialGradient(
          bmp.x - bmp.radius * 0.3,
          bmp.y - bmp.radius * 0.3,
          2,
          bmp.x,
          bmp.y,
          bmp.radius,
        )
        if (flash > 0.1) {
          bGrad.addColorStop(0, '#fef08a')
          bGrad.addColorStop(1, '#ea580c')
        } else {
          bGrad.addColorStop(0, '#fb7185')
          bGrad.addColorStop(0.7, '#be123c')
          bGrad.addColorStop(1, '#881337')
        }
        ctx.fillStyle = bGrad
        ctx.fill()
        ctx.restore()

        ctx.beginPath()
        ctx.arc(bmp.x, bmp.y, bmp.radius * 0.58, 0, Math.PI * 2)
        ctx.strokeStyle = '#fde68a'
        ctx.lineWidth = 3
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(bmp.x, bmp.y, bmp.radius, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'
        ctx.lineWidth = 1.5
        ctx.stroke()
      })

      // 11. Cup hole
      ctx.save()
      ctx.beginPath()
      ctx.arc(hole.cup.x, hole.cup.y, CUP_RADIUS + 2, 0, Math.PI * 2)
      ctx.fillStyle = '#e5e7eb'
      ctx.fill()

      const cupGrad = ctx.createRadialGradient(
        hole.cup.x,
        hole.cup.y + 2,
        2,
        hole.cup.x,
        hole.cup.y,
        CUP_RADIUS,
      )
      cupGrad.addColorStop(0, '#030712')
      cupGrad.addColorStop(0.75, '#111827')
      cupGrad.addColorStop(1, '#374151')
      ctx.beginPath()
      ctx.arc(hole.cup.x, hole.cup.y, CUP_RADIUS - 0.5, 0, Math.PI * 2)
      ctx.fillStyle = cupGrad
      ctx.fill()
      ctx.restore()

      // 12. Ripples & ball trail
      for (const r of ripplesRef.current) {
        const prog = r.lifeMs / r.maxLifeMs
        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - prog)
        ctx.strokeStyle = r.color
        ctx.lineWidth = 2.5 * (1 - prog * 0.6)
        ctx.beginPath()
        ctx.arc(r.x, r.y, 8 + r.maxRadius * prog, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      for (const t of trailRef.current) {
        const alpha = Math.max(0, 1 - t.lifeMs / 360) * 0.35
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(t.x, t.y, s.ball.radius * 0.55 * (1 - t.lifeMs / 460), 0, Math.PI * 2)
        ctx.fill()
      }

      // 13. Aiming guide & pull-back ring
      if (s.phase === 'aiming') {
        const angle = aimAngleRef.current
        const power = aimPowerRef.current

        if (power >= MIN_SHOT_POWER && (guideRef.current || draggingRef.current)) {
          const preview = computeAimPreview(s, angle, power, 18)
          if (preview) {
            for (const pt of preview.points) {
              ctx.save()
              ctx.globalAlpha = pt.alpha
              ctx.fillStyle = pt.bounced ? '#fde047' : '#ffffff'
              ctx.beginPath()
              ctx.arc(pt.x, pt.y, pt.bounced ? 3.5 : 4, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }
          }
        }

        // Power ring around ball when dragging or adjusting
        if (draggingRef.current && power >= MIN_SHOT_POWER) {
          const pColor =
            power < 0.4 ? '#4ade80' : power < 0.75 ? '#facc15' : '#f87171'
          ctx.save()
          ctx.strokeStyle = pColor
          ctx.lineWidth = 3.5
          ctx.beginPath()
          ctx.arc(
            s.ball.x,
            s.ball.y,
            s.ball.radius + 9 + power * 18,
            angle + Math.PI - 0.55,
            angle + Math.PI + 0.55,
          )
          ctx.stroke()

          // Pull-back putter shaft line
          const pullDist = 20 + power * 78
          const px = s.ball.x - Math.cos(angle) * pullDist
          const py = s.ball.y - Math.sin(angle) * pullDist
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'
          ctx.lineWidth = 2
          ctx.setLineDash([4, 4])
          ctx.beginPath()
          ctx.moveTo(s.ball.x, s.ball.y)
          ctx.lineTo(px, py)
          ctx.stroke()
          ctx.setLineDash([])

          // Tiny badge showing power %
          ctx.fillStyle = 'rgba(15,23,42,0.85)'
          drawRoundedRect(ctx, px - 22, py - 12, 44, 22, 6)
          ctx.fill()
          ctx.fillStyle = pColor
          ctx.font = 'bold 11px Inter, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(`${Math.round(power * 100)}%`, px, py - 1)
          ctx.restore()
        } else if (power >= MIN_SHOT_POWER) {
          // Subtle directional putter indicator when using keyboard/button
          const dx = Math.cos(angle) * 28
          const dy = Math.sin(angle) * 28
          ctx.save()
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.moveTo(s.ball.x - dx * 0.6, s.ball.y - dy * 0.6)
          ctx.lineTo(s.ball.x - dx * 1.15, s.ball.y - dy * 1.15)
          ctx.stroke()
          ctx.restore()
        }
      }

      // 14. Golf ball
      const sinkScale = s.ball.inCup ? Math.max(0.45, 1 - s.ball.sinkProgress * 0.55) : 1
      const br = s.ball.radius * sinkScale
      ctx.save()
      ctx.globalAlpha = s.ball.inCup ? Math.max(0.25, 1 - s.ball.sinkProgress * 0.65) : 1
      if (!s.ball.inCup) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)'
        ctx.beginPath()
        ctx.ellipse(s.ball.x + 2.5, s.ball.y + 4, br * 0.95, br * 0.72, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      const ballGrad = ctx.createRadialGradient(
        s.ball.x - br * 0.35,
        s.ball.y - br * 0.35,
        1,
        s.ball.x,
        s.ball.y,
        br,
      )
      ballGrad.addColorStop(0, '#ffffff')
      ballGrad.addColorStop(0.75, '#f1f5f9')
      ballGrad.addColorStop(1, '#94a3b8')
      ctx.beginPath()
      ctx.arc(s.ball.x, s.ball.y, br, 0, Math.PI * 2)
      ctx.fillStyle = ballGrad
      ctx.fill()
      ctx.strokeStyle = 'rgba(15,23,42,0.22)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.restore()

      // 15. Particles (splash / sand / confetti)
      for (const p of particlesRef.current) {
        const prog = p.lifeMs / p.maxLifeMs
        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - prog)
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius * (1 - prog * 0.4), 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      ctx.restore() // end fairway clip

      // 16. Flagstick & waving pennant (drawn outside clip so flag pops above rail)
      const ballNearCup = Math.hypot(s.ball.x - hole.cup.x, s.ball.y - hole.cup.y) < 58
      ctx.save()
      ctx.globalAlpha = ballNearCup && s.phase === 'rolling' ? 0.35 : 0.95
      const poleTopY = hole.cup.y - 62
      ctx.strokeStyle = '#f8fafc'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(hole.cup.x, hole.cup.y)
      ctx.lineTo(hole.cup.x, poleTopY)
      ctx.stroke()

      const wave = Math.sin(s.elapsedSec * 4.5) * 3.5
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.moveTo(hole.cup.x, poleTopY)
      ctx.quadraticCurveTo(hole.cup.x + 18, poleTopY + 5 + wave * 0.5, hole.cup.x + 34, poleTopY + 12 + wave)
      ctx.quadraticCurveTo(hole.cup.x + 18, poleTopY + 19 + wave * 0.5, hole.cup.x, poleTopY + 24)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#991b1b'
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 11px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(hole.id), hole.cup.x + 12, poleTopY + 12 + wave * 0.25)
      ctx.restore()
    }

    const tick = (now: number) => {
      const dtMs = Math.min(50, Math.max(0, now - lastTime))
      lastTime = now
      accumulator += dtMs

      const stepsToRun = Math.floor(accumulator / FIXED_STEP_MS)
      if (stepsToRun > 0) {
        accumulator -= stepsToRun * FIXED_STEP_MS
        const next = stepGame(stateRef.current, stepsToRun)
        if (next.events.length > 0) {
          emitEffects(next.events, getHoleDef(next.holeIndex))
          playGolfAudio(audioCtxRef, soundRef.current, next.events)
        }
        stateRef.current = next
        setGameState(next)
      }

      drawScene(stateRef.current, dtMs)
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [emitEffects])

  // Initial aim directly toward Hole 1 cup
  useEffect(() => {
    pointTowardCup(createGame(0))
  }, [pointTowardCup])

  const currentScoreDiff = useMemo(() => {
    if (gameState.holeResults.length === 0) return null
    return gameState.totalStrokes - gameState.totalPar
  }, [gameState.holeResults.length, gameState.totalStrokes, gameState.totalPar])

  const lastHoleResult = useMemo(
    () => gameState.holeResults.find((r) => r.holeIndex === gameState.holeIndex) ?? null,
    [gameState.holeResults, gameState.holeIndex],
  )

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy & Quick Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{copy.privacyBadge}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                showGuide
                  ? 'border-emerald-400 bg-white text-emerald-800 dark:border-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-100'
                  : 'border-gray-300 bg-white/70 text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              {showGuide ? copy.guideOn : copy.guideOff}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                soundEnabled
                  ? 'border-emerald-400 bg-white text-emerald-800 dark:border-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-100'
                  : 'border-gray-300 bg-white/70 text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </button>
            <button
              type="button"
              onClick={handleRestartHole}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restartHole}
            </button>
            <button
              type="button"
              onClick={handleRestartRound}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500 bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-700"
            >
              <Flag className="h-3.5 w-3.5" />
              {copy.restartRound}
            </button>
          </div>
        </div>

        {/* HUD Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.holeLabel}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
              <span>{currentHole.id}/{TOTAL_HOLES}</span>
              <span className="truncate font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
                {copy.holes[currentHole.nameKey]}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.parLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {currentHole.par}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.strokesLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
              {gameState.holeStrokes}
              <span className="ml-1 text-xs font-normal text-gray-400">/ {MAX_STROKES_PER_HOLE}</span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {copy.totalLabel}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
              <span>{gameState.totalStrokes}</span>
              {currentScoreDiff !== null && (
                <span
                  className={`text-xs font-semibold ${
                    currentScoreDiff < 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : currentScoreDiff > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  ({formatScoreVsPar(currentScoreDiff)})
                </span>
              )}
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900 sm:col-span-1">
            <div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <Trophy className="h-3 w-3 text-amber-500" />
              <span>{copy.bestSessionLabel}</span>
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
              {sessionBest === null ? '—' : `${sessionBest} (${formatScoreVsPar(sessionBest - TOTAL_COURSE_PAR)})`}
            </div>
          </div>
        </div>

        {/* Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-100">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-500" />
            <span>{copy.notices[gameState.notice]}</span>
          </div>
          {gameState.waterPenalties > 0 && (
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
              {copy.waterPenaltyLabel}: +{gameState.waterPenalties}
            </span>
          )}
        </div>

        {/* Canvas Arena */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-900/40 bg-emerald-950 shadow-lg">
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={`block aspect-[16/10] w-full touch-none select-none ${
              gameState.phase === 'aiming'
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-crosshair'
                : 'cursor-default'
            }`}
          />

          {/* Hole Complete Overlay */}
          {gameState.phase === 'hole-complete' && lastHoleResult && (
            <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-white/95 p-6 text-center shadow-2xl dark:border-gray-700 dark:bg-gray-900/95">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {copy.holeLabel} {currentHole.id} · {copy.holeCompleteSub}
                </div>
                <div className="mt-2 flex justify-center" data-badge={lastHoleResult.badge}>
                  <span className={`inline-flex items-center rounded-full border px-3.5 py-1 text-sm font-bold shadow-sm sm:text-base ${BADGE_STYLE[lastHoleResult.badge]}`}>
                    {copy.badges[lastHoleResult.badge]}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-center gap-6 font-mono">
                  <div>
                    <div className="text-[11px] text-gray-500">{copy.parLabel}</div>
                    <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">{lastHoleResult.par}</div>
                  </div>
                  <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
                  <div>
                    <div className="text-[11px] text-gray-500">{copy.strokesLabel}</div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{lastHoleResult.strokes}</div>
                  </div>
                  <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
                  <div>
                    <div className="text-[11px] text-gray-500">{copy.scorecardDiff}</div>
                    <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">{formatScoreVsPar(lastHoleResult.diff)}</div>
                  </div>
                </div>
                <div className="mt-5 flex justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestartHole}
                    className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    {copy.restartHole}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextHole}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    {gameState.holeIndex + 1 >= TOTAL_HOLES ? copy.finishRound : copy.nextHole}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Round Complete Overlay */}
          {gameState.phase === 'finished' && (
            <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-amber-300/40 bg-white/95 p-6 text-center shadow-2xl dark:border-amber-500/30 dark:bg-gray-900/95">
                <Trophy className="mx-auto h-10 w-10 text-amber-500" />
                <h2 className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                  {copy.roundCompleteTitle}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {copy.roundCompleteSub}
                </p>
                <div className="mt-4 flex items-center justify-center gap-6 font-mono">
                  <div>
                    <div className="text-xs text-gray-500">{copy.totalLabel}</div>
                    <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                      {gameState.totalStrokes}
                    </div>
                  </div>
                  <div className="h-10 w-px bg-gray-200 dark:bg-gray-700" />
                  <div>
                    <div className="text-xs text-gray-500">Par {gameState.totalPar}</div>
                    <div className="text-3xl font-extrabold text-gray-900 dark:text-white">
                      {formatScoreVsPar(gameState.totalStrokes - gameState.totalPar)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRestartRound}
                  className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  {copy.playAgain}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Manual Power Bar & Quick Putt Control */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex min-w-[200px] flex-1 items-center gap-3">
            <span className="whitespace-nowrap text-xs font-medium text-gray-600 dark:text-gray-300">
              {copy.powerLabel}
            </span>
            <input
              type="range"
              min={MIN_SHOT_POWER}
              max={1}
              step={0.01}
              value={Math.max(MIN_SHOT_POWER, aimPower)}
              onChange={(e) => setAimPower(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-emerald-600"
            />
            <span className="w-11 text-right font-mono text-xs font-semibold text-gray-900 dark:text-gray-100">
              {Math.round(aimPower * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-gray-500 dark:text-gray-400 md:inline">
              {copy.dragHint} · {copy.keyboardHint}
            </span>
            <button
              type="button"
              disabled={gameState.phase !== 'aiming' || aimPower < MIN_SHOT_POWER}
              onClick={() => handleExecutePutt(aimAngle, aimPower)}
              className="rounded-xl bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copy.puttBtn}
            </button>
          </div>
        </div>

        {/* Hole Selector Strip */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
          {COURSES.map((h, idx) => {
            const res = gameState.holeResults.find((r) => r.holeIndex === idx)
            const active = idx === gameState.holeIndex
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => handleSelectHole(idx)}
                className={`flex flex-col items-center rounded-xl border px-2 py-1.5 text-xs transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                <span className="font-mono font-bold">#{h.id}</span>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">P{h.par}</span>
                <span className={`mt-0.5 font-mono text-[11px] font-semibold ${
                  res
                    ? res.diff < 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : res.diff === 0
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                    : 'text-gray-300 dark:text-gray-600'
                }`}>
                  {res ? res.strokes : '—'}
                </span>
              </button>
            )
          })}
        </div>

        {/* Scorecard */}
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div className="border-b border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-200">
            {copy.scorecardTitle}
          </div>
          <table className="w-full min-w-[520px] text-center font-mono text-xs">
            <thead>
              <tr className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <th className="px-2 py-1.5 text-left font-sans font-medium">{copy.scorecardHole}</th>
                {COURSES.map((h) => (
                  <th key={h.id} className="px-2 py-1.5 font-semibold">{h.id}</th>
                ))}
                <th className="px-2.5 py-1.5 font-sans font-semibold text-gray-700 dark:text-gray-200">{copy.scorecardTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              <tr>
                <td className="px-2 py-1.5 text-left font-sans text-gray-500 dark:text-gray-400">{copy.scorecardPar}</td>
                {COURSES.map((h) => (
                  <td key={h.id} className="px-2 py-1.5 text-gray-600 dark:text-gray-300">{h.par}</td>
                ))}
                <td className="px-2.5 py-1.5 font-bold text-gray-800 dark:text-gray-100">{TOTAL_COURSE_PAR}</td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-left font-sans text-gray-500 dark:text-gray-400">{copy.scorecardStrokes}</td>
                {COURSES.map((h, idx) => {
                  const res = gameState.holeResults.find((r) => r.holeIndex === idx)
                  return (
                    <td key={h.id} className="px-2 py-1.5 font-semibold text-gray-900 dark:text-gray-100">
                      {res ? res.strokes : '—'}
                    </td>
                  )
                })}
                <td className="px-2.5 py-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                  {gameState.holeResults.length > 0 ? gameState.totalStrokes : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-left font-sans text-gray-500 dark:text-gray-400">{copy.scorecardDiff}</td>
                {COURSES.map((h, idx) => {
                  const res = gameState.holeResults.find((r) => r.holeIndex === idx)
                  return (
                    <td
                      key={h.id}
                      className={`px-2 py-1.5 font-semibold ${
                        res
                          ? res.diff < 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : res.diff > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-sky-600 dark:text-sky-400'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      {res ? formatScoreVsPar(res.diff) : '—'}
                    </td>
                  )
                })}
                <td className="px-2.5 py-1.5 font-bold text-gray-800 dark:text-gray-100">
                  {currentScoreDiff === null ? '—' : formatScoreVsPar(currentScoreDiff)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Instructions & Privacy */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{copy.controlsTitle}</span>
            </div>
            <ul className="list-disc space-y-1 pl-4 leading-relaxed">
              {copy.controlsList.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
              <Flag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{copy.rulesTitle}</span>
            </div>
            <ul className="list-disc space-y-1 pl-4 leading-relaxed">
              {copy.rulesList.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-2.5 border-t border-gray-100 pt-2 text-[11px] text-gray-500 dark:border-gray-800 dark:text-gray-400">
              {copy.privacyNote}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
