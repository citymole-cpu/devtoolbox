import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Anchor,
  Clock,
  Fish,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  CAST_MAX_X,
  CAST_MIN_X,
  FISH_SPECIES,
  FIXED_STEP_MS,
  MODE_CONFIGS,
  ROD_TIP_X,
  beginCharge,
  createFishingGame,
  getCatchSummary,
  getFishingGrade,
  getSpeciesById,
  hookFish,
  releaseCast,
  resetFishingGame,
  setFishingDifficulty,
  setFishingMode,
  setReeling,
  startFishingGame,
  stepFishingGame,
  togglePauseFishing,
  type FishEntity,
  type FishFightState,
  type FishRarity,
  type FishSpeciesId,
  type FishingDifficulty,
  type FishingGameState,
  type FishingMode,
} from '../../lib/fishingGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  lifeMs: number
  maxLifeMs: number
  color: string
  kind: 'splash' | 'sparkle' | 'bubble' | 'snap'
}

interface Ripple {
  x: number
  y: number
  radius: number
  maxRadius: number
  lifeMs: number
  maxLifeMs: number
  color: string
}

interface SessionStats {
  rounds: number
  totalCaught: number
  bestScore: number
  bestWeightKg: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modeSprint: string
  modeClassic: string
  modeZen: string
  difficultyLabel: string
  diffRelaxed: string
  diffNormal: string
  diffPro: string
  startBtn: string
  restartBtn: string
  pauseBtn: string
  resumeBtn: string
  playAgainBtn: string
  soundOn: string
  soundOff: string
  scoreLabel: string
  timeLabel: string
  comboLabel: string
  caughtLabel: string
  weightLabel: string
  bestScoreLabel: string
  powerLabel: string
  progressLabel: string
  tensionLabel: string
  fightCalm: string
  fightPulling: string
  fightThrashing: string
  actionStart: string
  actionHoldCast: string
  actionReleaseCast: string
  actionHook: string
  actionWait: string
  actionHoldReel: string
  actionReeling: string
  actionPaused: string
  actionFinished: string
  hintIdle: string
  hintReady: string
  hintCharging: string
  hintCasting: string
  hintWaiting: string
  hintBite: string
  hintReeling: string
  feedbackCaught: string
  feedbackEarly: string
  feedbackLate: string
  feedbackSnapped: string
  feedbackEscaped: string
  biteAlert: string
  finishTitle: string
  gradeLabel: string
  targetLabel: string
  statsCasts: string
  statsEarly: string
  statsLate: string
  statsSnapped: string
  statsEscaped: string
  statsMaxCombo: string
  statsBestCatch: string
  catchLogTitle: string
  catchLogEmpty: string
  speciesGuideTitle: string
  sessionTitle: string
  sessionRounds: string
  sessionTotalCaught: string
  sessionBestWeight: string
  controlsTitle: string
  controlsLine1: string
  controlsLine2: string
  controlsLine3: string
  rarity: Record<FishRarity, string>
  species: Record<FishSpeciesId, string>
  ptsUnit: string
  kgUnit: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传不保存',
    privacyNote: '所有鱼群模拟、计分与本页战绩仅在浏览器内存中处理，零网络请求，不写入 localStorage。',
    modeLabel: '时长模式',
    modeSprint: '极速 60 秒',
    modeClassic: '经典 90 秒',
    modeZen: '悠闲 120 秒',
    difficultyLabel: '难度',
    diffRelaxed: '轻松',
    diffNormal: '标准',
    diffPro: '高手',
    startBtn: '开始垂钓',
    restartBtn: '重新开始',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    playAgainBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '音效关',
    scoreLabel: '得分',
    timeLabel: '剩余时间',
    comboLabel: '连钓',
    caughtLabel: '渔获',
    weightLabel: '总重',
    bestScoreLabel: '本页最高',
    powerLabel: '抛竿力度',
    progressLabel: '收线进度',
    tensionLabel: '鱼线拉力',
    fightCalm: '游弋 · 加速收线',
    fightPulling: '挣扎 · 点放控力',
    fightThrashing: '狂暴 · 快松线！',
    actionStart: '开始钓鱼',
    actionHoldCast: '按住蓄力抛竿',
    actionReleaseCast: '松开抛竿！',
    actionHook: '立即提竿！',
    actionWait: '等待咬钩（轻点提竿）',
    actionHoldReel: '按住收线 · 松开放力',
    actionReeling: '正在收线…（警惕红区）',
    actionPaused: '已暂停',
    actionFinished: '时间到',
    hintIdle: '点击画布或「开始垂钓」，按住蓄力抛竿，远投更容易遇到稀有大鱼。',
    hintReady: '按住画布 / 按钮 / 空格键蓄力抛竿，松开后浮漂飞向湖面。',
    hintCharging: '力度条正在摆动，在合适时机松开抛出鱼钩！',
    hintCasting: '浮漂飞行中…',
    hintWaiting: '盯紧浮漂，等它猛然下沉出现「！」时立刻点击提竿（过早会惊鱼）。',
    hintBite: '鱼咬钩了！立即点击或按空格提竿！',
    hintReeling: '按住收线拉近鱼儿；鱼发力狂暴时及时松开降拉力，防止断线！',
    feedbackCaught: '成功钓获',
    feedbackEarly: '提竿过早，鱼儿被吓跑了',
    feedbackLate: '提竿太慢，鱼儿脱钩了',
    feedbackSnapped: '拉力爆表，鱼线崩断！',
    feedbackEscaped: '放线过久，鱼儿挣脱了',
    biteAlert: '咬钩！快提竿！',
    finishTitle: '垂钓结算',
    gradeLabel: '评级',
    targetLabel: '目标分',
    statsCasts: '抛竿次数',
    statsEarly: '过早提竿',
    statsLate: '错过咬钩',
    statsSnapped: '断线次数',
    statsEscaped: '挣脱次数',
    statsMaxCombo: '最高连钓',
    statsBestCatch: '最大渔获',
    catchLogTitle: '本局渔获清单',
    catchLogEmpty: '暂未钓获，快抛竿试试手气吧！',
    speciesGuideTitle: '湖泊鱼种图鉴',
    sessionTitle: '本页内存战绩',
    sessionRounds: '游玩局数',
    sessionTotalCaught: '累计渔获',
    sessionBestWeight: '单尾最重',
    controlsTitle: '操作说明',
    controlsLine1: '抛竿：按住画布、下方主按钮或空格键蓄力，松开抛竿（远投更易遇到稀有鱼）。',
    controlsLine2: '提竿：浮漂下沉并提示「！」时立刻点击或按空格；过早提竿会惊跑鱼群。',
    controlsLine3: '收线：按住收线、松开放线泄力，注意鱼的「游弋 / 挣扎 / 狂暴」状态，避免拉力达到 100% 断线。P 暂停，R 重开。',
    rarity: {
      common: '普通',
      uncommon: '良种',
      rare: '稀有',
      epic: '史诗',
      legendary: '传说',
    },
    species: {
      crucian: '鲫鱼',
      perch: '黄鲈',
      bass: '黑鲈',
      trout: '虹鳟',
      koi: '锦鲤',
      catfish: '鲶鱼',
      pike: '狗鱼',
      moonfish: '银月鱼',
    },
    ptsUnit: '分',
    kgUnit: 'kg',
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote: 'All fish simulation, scoring, and session stats stay purely in browser memory. Zero network calls, no localStorage.',
    modeLabel: 'Mode',
    modeSprint: 'Sprint 60s',
    modeClassic: 'Classic 90s',
    modeZen: 'Relaxed 120s',
    difficultyLabel: 'Difficulty',
    diffRelaxed: 'Relaxed',
    diffNormal: 'Normal',
    diffPro: 'Pro',
    startBtn: 'Start Fishing',
    restartBtn: 'Restart',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    playAgainBtn: 'Play Again',
    soundOn: 'SFX On',
    soundOff: 'SFX Off',
    scoreLabel: 'Score',
    timeLabel: 'Time Left',
    comboLabel: 'Combo',
    caughtLabel: 'Caught',
    weightLabel: 'Total Weight',
    bestScoreLabel: 'Session Best',
    powerLabel: 'Cast Power',
    progressLabel: 'Reel Progress',
    tensionLabel: 'Line Tension',
    fightCalm: 'Calm · Reel In!',
    fightPulling: 'Pulling · Feather It',
    fightThrashing: 'Thrashing · Release!',
    actionStart: 'Start Fishing',
    actionHoldCast: 'Hold to Charge Cast',
    actionReleaseCast: 'Release to Cast!',
    actionHook: 'HOOK NOW!',
    actionWait: 'Waiting for Bite...',
    actionHoldReel: 'Hold to Reel · Release to Slack',
    actionReeling: 'Reeling... (Watch Red Zone)',
    actionPaused: 'Paused',
    actionFinished: 'Time Up',
    hintIdle: 'Click the lake or Start Fishing. Hold to charge cast power — farther casts reach rarer fish.',
    hintReady: 'Hold on the canvas, action button, or Space to charge your cast, then release.',
    hintCharging: 'Power gauge oscillating — release at the sweet spot!',
    hintCasting: 'Bobber airborne...',
    hintWaiting: 'Watch the bobber closely! Tap or press Space as soon as it plunges with "!".',
    hintBite: 'BITE! Tap or press Space right now to set the hook!',
    hintReeling: 'Hold to reel closer. Release when the fish thrashes so tension drops and the line won’t snap.',
    feedbackCaught: 'Landed',
    feedbackEarly: 'Too early — spooked the fish',
    feedbackLate: 'Too late — fish got away',
    feedbackSnapped: 'Line snapped from high tension!',
    feedbackEscaped: 'Too much slack — fish escaped',
    biteAlert: 'BITE! HOOK!',
    finishTitle: 'Fishing Summary',
    gradeLabel: 'Grade',
    targetLabel: 'Target',
    statsCasts: 'Casts',
    statsEarly: 'Early Hooks',
    statsLate: 'Missed Bites',
    statsSnapped: 'Lines Snapped',
    statsEscaped: 'Escaped',
    statsMaxCombo: 'Max Combo',
    statsBestCatch: 'Best Catch',
    catchLogTitle: 'Catch Inventory',
    catchLogEmpty: 'No catches yet — cast your line and wait for a bite!',
    speciesGuideTitle: 'Lake Species Guide',
    sessionTitle: 'In-Memory Session Stats',
    sessionRounds: 'Rounds',
    sessionTotalCaught: 'Total Caught',
    sessionBestWeight: 'Heaviest Fish',
    controlsTitle: 'Controls',
    controlsLine1: 'Cast: Hold on the canvas, main button, or Space to charge power, then release. Farther casts attract rarer fish.',
    controlsLine2: 'Hook: Tap or press Space the moment the bobber plunges with "!". Pulling early spooks fish.',
    controlsLine3: 'Reel: Hold to pull in, release to relieve tension. Watch Calm / Pulling / Thrashing states to avoid snapping at 100%. P pauses, R restarts.',
    rarity: {
      common: 'Common',
      uncommon: 'Uncommon',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
    },
    species: {
      crucian: 'Crucian Carp',
      perch: 'Yellow Perch',
      bass: 'River Bass',
      trout: 'Rainbow Trout',
      koi: 'Golden Koi',
      catfish: 'Whiskered Catfish',
      pike: 'Northern Pike',
      moonfish: 'Moonfin Legend',
    },
    ptsUnit: 'pts',
    kgUnit: 'kg',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote: '魚のシミュレーション・スコア・本ページの戦績はすべてブラウザのメモリ上のみで処理されます。通信や localStorage への保存はありません。',
    modeLabel: '時間モード',
    modeSprint: 'スプリント 60秒',
    modeClassic: 'クラシック 90秒',
    modeZen: 'のんびり 120秒',
    difficultyLabel: '難易度',
    diffRelaxed: 'やさしい',
    diffNormal: '標準',
    diffPro: 'プロ',
    startBtn: '釣り開始',
    restartBtn: 'やり直す',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    playAgainBtn: 'もう一度遊ぶ',
    soundOn: '効果音 ON',
    soundOff: '効果音 OFF',
    scoreLabel: 'スコア',
    timeLabel: '残り時間',
    comboLabel: 'コンボ',
    caughtLabel: '釣果',
    weightLabel: '総重量',
    bestScoreLabel: 'ベスト',
    powerLabel: 'キャスト威力',
    progressLabel: '巻き取り',
    tensionLabel: 'テンション',
    fightCalm: '落ち着き · 巻くチャンス',
    fightPulling: '抵抗中 · 調整して巻く',
    fightThrashing: '暴れ中 · すぐ離して！',
    actionStart: '釣り開始',
    actionHoldCast: '長押しでキャスト蓄力',
    actionReleaseCast: '離してキャスト！',
    actionHook: '今すぐアワセ！',
    actionWait: 'アタリ待ち...',
    actionHoldReel: '長押しで巻く · 離して緩める',
    actionReeling: '巻き取り中…（赤ゾーン注意）',
    actionPaused: '一時停止中',
    actionFinished: '終了',
    hintIdle: '湖または「釣り開始」をクリック。長押しで飛距離を調整し、遠くほどレア魚が狙えます。',
    hintReady: 'キャンバス・ボタン・スペースキーを長押しして力を溜め、離してキャストします。',
    hintCharging: 'パワーゲージが往復中。狙いの位置で離しましょう！',
    hintCasting: 'ウキが飛行中…',
    hintWaiting: 'ウキが沈んで「！」が出たらすぐクリックまたはスペースでアワセ！',
    hintBite: 'ヒット！今すぐクリックかスペースキーでアワセてください！',
    hintReeling: '長押しでリールを巻き、魚が暴れたら離してテンションを下げ、糸切れを防ぎましょう。',
    feedbackCaught: '釣り上げた',
    feedbackEarly: '早アワセ！魚が逃げました',
    feedbackLate: '遅すぎました！バレてしまいました',
    feedbackSnapped: 'テンション上限！糸が切れました',
    feedbackEscaped: '緩めすぎて魚に逃げられました',
    biteAlert: 'アタリ！アワセて！',
    finishTitle: '釣果リザルト',
    gradeLabel: 'ランク',
    targetLabel: '目標',
    statsCasts: 'キャスト数',
    statsEarly: '早アワセ',
    statsLate: '見逃し',
    statsSnapped: '糸切れ',
    statsEscaped: 'バラシ',
    statsMaxCombo: '最大コンボ',
    statsBestCatch: '最大記録',
    catchLogTitle: '今回の釣果リスト',
    catchLogEmpty: 'まだ釣れていません。キャストしてみましょう！',
    speciesGuideTitle: '湖の魚図鑑',
    sessionTitle: 'メモリ内戦績',
    sessionRounds: 'プレイ回数',
    sessionTotalCaught: '累計釣果',
    sessionBestWeight: '最大重量',
    controlsTitle: '操作方法',
    controlsLine1: 'キャスト：キャンバス・ボタン・スペースキーを長押しして離すと投げます。飛距離が長いほどレア魚が出現しやすいです。',
    controlsLine2: 'アワセ：ウキが沈んで「！」が出たらすぐクリックまたはスペース。早すぎると魚が警戒して逃げます。',
    controlsLine3: '巻き取り：長押しで巻き、離して糸のテンションを下げます。100%で糸切れ。Pで一時停止、Rでやり直し。',
    rarity: {
      common: 'コモン',
      uncommon: 'アンコモン',
      rare: 'レア',
      epic: 'エピック',
      legendary: 'レジェンド',
    },
    species: {
      crucian: 'フナ',
      perch: 'パーチ',
      bass: 'バス',
      trout: 'ニジマス',
      koi: '錦鯉',
      catfish: 'ナマズ',
      pike: 'パイク',
      moonfish: '月光魚',
    },
    ptsUnit: '点',
    kgUnit: 'kg',
  },
}

const RARITY_STYLES: Record<FishRarity, string> = {
  common: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  uncommon: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  rare: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  epic: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  legendary: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
}

const LOGICAL_WIDTH = 920
const LOGICAL_HEIGHT = 500
const WATER_SURFACE_Y = 205
const LAKE_BED_Y = 472

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function fishScreenPos(f: FishEntity): { x: number; y: number } {
  return {
    x: f.x * LOGICAL_WIDTH,
    y: WATER_SURFACE_Y + 18 + f.y * (LAKE_BED_Y - WATER_SURFACE_Y - 38),
  }
}

class FishingAudio {
  private ctx: AudioContext | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      if (!this.ctx) this.ctx = new AC()
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      return this.ctx
    } catch {
      return null
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime + delaySec
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + durationSec + 0.02)
  }

  cast() {
    this.playTone(260, 620, 0.16, 'triangle', 0.08)
  }

  splash() {
    this.playTone(340, 120, 0.18, 'sine', 0.11)
    this.playTone(220, 95, 0.24, 'triangle', 0.07, 0.04)
  }

  bite() {
    this.playTone(720, 960, 0.09, 'square', 0.06)
    this.playTone(960, 1180, 0.11, 'square', 0.06, 0.09)
  }

  hook() {
    this.playTone(320, 740, 0.12, 'triangle', 0.1)
  }

  caught() {
    this.playTone(523, 523, 0.1, 'triangle', 0.1, 0)
    this.playTone(659, 659, 0.1, 'triangle', 0.1, 0.08)
    this.playTone(784, 784, 0.14, 'triangle', 0.11, 0.16)
    this.playTone(1046, 1046, 0.25, 'sine', 0.12, 0.25)
  }

  miss() {
    this.playTone(280, 140, 0.22, 'sawtooth', 0.06)
  }

  snap() {
    this.playTone(880, 110, 0.18, 'sawtooth', 0.09)
  }

  finish() {
    this.playTone(523, 523, 0.15, 'triangle', 0.1, 0)
    this.playTone(659, 659, 0.15, 'triangle', 0.1, 0.12)
    this.playTone(784, 784, 0.3, 'triangle', 0.12, 0.24)
  }
}

function drawFish(ctx: CanvasRenderingContext2D, f: FishEntity, isHighlighted: boolean) {
  const sp = getSpeciesById(f.speciesId)
  const pos = fishScreenPos(f)
  const len = sp.sizePx * (0.9 + Math.min(0.35, (f.weightKg / sp.maxKg) * 0.25))
  const h = len * 0.44
  const tailWag = Math.sin(f.swimPhase) * (f.mood === 'hooked' ? 0.34 : f.mood === 'flee' ? 0.28 : 0.16)

  ctx.save()
  ctx.translate(pos.x, pos.y)
  ctx.scale(f.dir, 1)

  if (f.mood === 'hooked') {
    ctx.rotate(Math.sin(f.swimPhase * 0.8) * 0.24)
  } else if (f.mood === 'biting') {
    ctx.rotate(-0.42)
  } else if (f.mood === 'curious') {
    ctx.rotate(-0.18)
  }

  // Soft legendary aura
  if (sp.rarity === 'legendary' || isHighlighted) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.88)
    glow.addColorStop(
      0,
      sp.rarity === 'legendary' ? 'rgba(255, 224, 120, 0.42)' : 'rgba(255, 255, 255, 0.25)',
    )
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(0, 0, len * 0.88, 0, Math.PI * 2)
    ctx.fill()
  }

  // Tail fin
  ctx.save()
  ctx.translate(-len * 0.44, 0)
  ctx.rotate(tailWag)
  ctx.fillStyle = sp.finColor
  ctx.beginPath()
  ctx.moveTo(2, 0)
  ctx.lineTo(-len * 0.34, -h * 0.62)
  ctx.quadraticCurveTo(-len * 0.22, 0, -len * 0.34, h * 0.62)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Dorsal fin
  ctx.fillStyle = sp.finColor
  ctx.beginPath()
  ctx.moveTo(-len * 0.18, -h * 0.4)
  ctx.quadraticCurveTo(len * 0.02, -h * 0.92, len * 0.22, -h * 0.36)
  ctx.closePath()
  ctx.fill()

  // Body
  ctx.fillStyle = sp.bodyColor
  ctx.beginPath()
  ctx.ellipse(0, 0, len * 0.5, h * 0.52, 0, 0, Math.PI * 2)
  ctx.fill()

  // Belly highlight
  ctx.fillStyle = sp.bellyColor
  ctx.beginPath()
  ctx.ellipse(len * 0.04, h * 0.18, len * 0.36, h * 0.26, 0, 0, Math.PI)
  ctx.fill()

  // Species accent markings
  ctx.fillStyle = sp.accentColor
  if (sp.id === 'perch') {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath()
      ctx.ellipse(i * len * 0.16, -h * 0.12, len * 0.04, h * 0.28, 0.1, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (sp.id === 'koi') {
    ctx.beginPath()
    ctx.arc(len * 0.12, -h * 0.14, h * 0.22, 0, Math.PI * 2)
    ctx.arc(-len * 0.14, -h * 0.02, h * 0.18, 0, Math.PI * 2)
    ctx.fill()
  } else if (sp.id === 'trout') {
    ctx.fillRect(-len * 0.28, -h * 0.06, len * 0.56, h * 0.12)
  } else if (sp.id === 'pike') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      ctx.arc(i * len * 0.12, (i % 2 === 0 ? -1 : 1) * h * 0.08, h * 0.08, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (sp.id === 'moonfish') {
    ctx.beginPath()
    ctx.arc(0, -h * 0.08, h * 0.14, 0, Math.PI * 2)
    ctx.fill()
  }

  // Catfish whiskers
  if (sp.id === 'catfish') {
    ctx.strokeStyle = sp.accentColor
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(len * 0.45, h * 0.06)
    ctx.quadraticCurveTo(len * 0.6, h * 0.28, len * 0.68, h * 0.2)
    ctx.moveTo(len * 0.44, -h * 0.02)
    ctx.quadraticCurveTo(len * 0.62, h * 0.06, len * 0.68, -h * 0.04)
    ctx.stroke()
  }

  // Pectoral fin
  ctx.fillStyle = sp.finColor
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.ellipse(len * 0.08, h * 0.16, len * 0.14, h * 0.16, 0.45, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Eye
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(len * 0.3, -h * 0.11, Math.max(2.6, h * 0.14), 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#111827'
  ctx.beginPath()
  ctx.arc(len * 0.32, -h * 0.11, Math.max(1.4, h * 0.075), 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // Mood marker for curious / biting
  if (f.mood === 'curious') {
    ctx.save()
    ctx.font = 'bold 14px Inter, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.textAlign = 'center'
    ctx.fillText('?', pos.x, pos.y - h - 8)
    ctx.restore()
  }
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  state: FishingGameState,
  particles: Particle[],
  ripples: Ripple[],
  copy: CopyPack,
) {
  const w = LOGICAL_WIDTH
  const h = LOGICAL_HEIGHT
  const t = state.elapsedMs / 1000

  // 1. Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_SURFACE_Y)
  sky.addColorStop(0, '#5ba9e6')
  sky.addColorStop(0.62, '#a7daf7')
  sky.addColorStop(1, '#e8f5e9')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, WATER_SURFACE_Y + 6)

  // Soft sun glow
  const sunX = 760
  const sunY = 66
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130)
  sunGlow.addColorStop(0, 'rgba(255, 250, 210, 0.96)')
  sunGlow.addColorStop(0.32, 'rgba(255, 232, 165, 0.45)')
  sunGlow.addColorStop(1, 'rgba(255, 232, 165, 0)')
  ctx.fillStyle = sunGlow
  ctx.beginPath()
  ctx.arc(sunX, sunY, 130, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fff9d6'
  ctx.beginPath()
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2)
  ctx.fill()

  // Drifting clouds
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.beginPath()
    ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2)
    ctx.arc(cx + 20 * s, cy - 8 * s, 22 * s, 0, Math.PI * 2)
    ctx.arc(cx + 44 * s, cy - 2 * s, 17 * s, 0, Math.PI * 2)
    ctx.arc(cx + 22 * s, cy + 4 * s, 18 * s, 0, Math.PI * 2)
    ctx.fill()
  }
  drawCloud(((120 + t * 9) % (w + 180)) - 90, 58, 0.95)
  drawCloud(((470 + t * 6.5) % (w + 200)) - 100, 82, 0.78)
  drawCloud(((760 + t * 4.5) % (w + 220)) - 110, 44, 0.65)

  // Distant rolling mountains
  ctx.fillStyle = '#7ea6ba'
  ctx.beginPath()
  ctx.moveTo(0, WATER_SURFACE_Y)
  ctx.quadraticCurveTo(150, 128, 310, 168)
  ctx.quadraticCurveTo(490, 108, 690, 158)
  ctx.quadraticCurveTo(820, 126, w, 156)
  ctx.lineTo(w, WATER_SURFACE_Y)
  ctx.closePath()
  ctx.fill()

  // Closer tree-lined hills
  ctx.fillStyle = '#4e8a6b'
  ctx.beginPath()
  ctx.moveTo(0, WATER_SURFACE_Y)
  ctx.quadraticCurveTo(110, 156, 250, 186)
  ctx.quadraticCurveTo(430, 148, 610, 184)
  ctx.quadraticCurveTo(780, 142, w, 178)
  ctx.lineTo(w, WATER_SURFACE_Y)
  ctx.closePath()
  ctx.fill()

  // Stylized pine silhouettes along far shore
  const treePositions = [38, 64, 195, 224, 412, 438, 466, 650, 678, 825, 855, 882]
  ctx.fillStyle = '#336b4f'
  for (let i = 0; i < treePositions.length; i++) {
    const tx = treePositions[i]
    const th = 22 + (i % 3) * 8
    const base = 188 + (i % 2) * 5
    ctx.beginPath()
    ctx.moveTo(tx, base - th)
    ctx.lineTo(tx - 9, base)
    ctx.lineTo(tx + 9, base)
    ctx.closePath()
    ctx.fill()
  }

  // 2. Underwater layered gradient
  const waterGrad = ctx.createLinearGradient(0, WATER_SURFACE_Y, 0, h)
  waterGrad.addColorStop(0, '#36a8b8')
  waterGrad.addColorStop(0.28, '#1d7894')
  waterGrad.addColorStop(0.7, '#114d6e')
  waterGrad.addColorStop(1, '#092d45')
  ctx.fillStyle = waterGrad
  ctx.fillRect(0, WATER_SURFACE_Y, w, h - WATER_SURFACE_Y)

  // Underwater sunlit shafts (god rays)
  ctx.save()
  for (let i = 0; i < 4; i++) {
    const rx = 250 + i * 175 + Math.sin(t * 0.45 + i) * 26
    const rayGrad = ctx.createLinearGradient(rx, WATER_SURFACE_Y, rx - 30, LAKE_BED_Y)
    rayGrad.addColorStop(0, 'rgba(195, 248, 255, 0.16)')
    rayGrad.addColorStop(1, 'rgba(195, 248, 255, 0)')
    ctx.fillStyle = rayGrad
    ctx.beginPath()
    ctx.moveTo(rx - 20, WATER_SURFACE_Y)
    ctx.lineTo(rx + 28, WATER_SURFACE_Y)
    ctx.lineTo(rx + 80, LAKE_BED_Y)
    ctx.lineTo(rx - 70, LAKE_BED_Y)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Subtle depth zone markers (near / mid / deep rare zone)
  ctx.save()
  ctx.setLineDash([5, 7])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.lineWidth = 1
  const rareLineX = (CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * 0.58) * w
  ctx.beginPath()
  ctx.moveTo(rareLineX, WATER_SURFACE_Y + 8)
  ctx.lineTo(rareLineX, LAKE_BED_Y - 12)
  ctx.stroke()
  ctx.restore()

  // 3. Lake bed sand & rocks
  ctx.fillStyle = '#3b4a42'
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, 446)
  ctx.quadraticCurveTo(180, 424, 340, 466)
  ctx.quadraticCurveTo(540, 484, 740, 462)
  ctx.quadraticCurveTo(850, 452, w, 470)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#5c6b54'
  ctx.beginPath()
  ctx.ellipse(290, 472, 34, 13, 0, 0, Math.PI * 2)
  ctx.ellipse(585, 478, 46, 15, 0, 0, Math.PI * 2)
  ctx.ellipse(815, 474, 32, 12, 0, 0, Math.PI * 2)
  ctx.fill()

  // Swaying lake weeds
  const weedXs = [195, 212, 330, 344, 498, 514, 675, 692, 838, 855]
  ctx.save()
  ctx.strokeStyle = '#2f8564'
  ctx.lineCap = 'round'
  for (let i = 0; i < weedXs.length; i++) {
    const wx = weedXs[i]
    const wh = 42 + (i % 3) * 18
    const sway = Math.sin(t * 2.1 + i * 0.9) * 10
    ctx.lineWidth = i % 2 === 0 ? 5 : 4
    ctx.beginPath()
    ctx.moveTo(wx, LAKE_BED_Y + 6)
    ctx.quadraticCurveTo(wx + sway * 0.6, LAKE_BED_Y - wh * 0.5, wx + sway, LAKE_BED_Y - wh)
    ctx.stroke()
  }
  ctx.restore()

  // 4. Water surface wave ribbon
  ctx.save()
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.78)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let x = 0; x <= w; x += 16) {
    const wy = WATER_SURFACE_Y + Math.sin(x * 0.025 + t * 2.8) * 3.2
    if (x === 0) ctx.moveTo(x, wy)
    else ctx.lineTo(x, wy)
  }
  ctx.stroke()
  ctx.restore()

  // 5. Swimming fish pool
  const hookedUid = state.reel?.fishUid ?? state.bitingFishUid
  for (const f of state.fish) {
    if (f.uid === hookedUid) continue
    drawFish(ctx, f, false)
  }
  if (hookedUid !== null) {
    const active = state.fish.find(f => f.uid === hookedUid)
    if (active) drawFish(ctx, active, true)
  }

  // 6. Left bank & wooden fishing pier
  ctx.fillStyle = '#3f6e49'
  ctx.beginPath()
  ctx.moveTo(0, 152)
  ctx.quadraticCurveTo(72, 160, 96, WATER_SURFACE_Y + 4)
  ctx.lineTo(0, WATER_SURFACE_Y + 4)
  ctx.closePath()
  ctx.fill()

  // Pier pilings underwater
  ctx.fillStyle = '#4e3524'
  ctx.fillRect(36, 186, 12, 92)
  ctx.fillRect(108, 186, 12, 118)
  // Pier deck
  ctx.fillStyle = '#7c5336'
  ctx.fillRect(0, 182, 134, 14)
  ctx.fillStyle = '#9a6b49'
  ctx.fillRect(0, 179, 134, 5)

  // Stylized angler on pier
  const anglerX = 82
  const anglerY = 179
  // Legs
  ctx.fillStyle = '#2d4a6d'
  ctx.fillRect(anglerX - 7, anglerY - 22, 6, 22)
  ctx.fillRect(anglerX + 2, anglerY - 22, 6, 22)
  // Torso jacket
  ctx.fillStyle = '#e06443'
  ctx.beginPath()
  ctx.roundRect(anglerX - 10, anglerY - 46, 20, 26, 5)
  ctx.fill()
  // Head
  ctx.fillStyle = '#f2c8a2'
  ctx.beginPath()
  ctx.arc(anglerX, anglerY - 54, 9, 0, Math.PI * 2)
  ctx.fill()
  // Bucket hat
  ctx.fillStyle = '#d9b56c'
  ctx.beginPath()
  ctx.ellipse(anglerX, anglerY - 60, 14, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(anglerX, anglerY - 61, 8, Math.PI, 0)
  ctx.fill()

  // 7. Fishing rod (flexes during charging & reeling)
  const handX = anglerX + 9
  const handY = anglerY - 36
  const rodFlex =
    state.phase === 'reeling' && state.reel
      ? (state.reel.tension / 100) * 34 + (state.reel.fightState === 'thrashing' ? Math.sin(t * 28) * 5 : 0)
      : state.phase === 'charging'
        ? -state.chargePower * 22
        : state.phase === 'bite'
          ? 24 + Math.sin(t * 24) * 5
          : 0
  const tipX = ROD_TIP_X * w + 18 + (state.phase === 'charging' ? -state.chargePower * 12 : 0)
  const tipY = WATER_SURFACE_Y - 82 + rodFlex

  ctx.save()
  ctx.strokeStyle = '#3b2416'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(handX - 6, handY + 4)
  ctx.quadraticCurveTo(handX + 36, handY - 52, tipX, tipY)
  ctx.stroke()
  // Reel circle
  ctx.fillStyle = '#d4d8dd'
  ctx.beginPath()
  ctx.arc(handX + 4, handY + 2, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 8. Bobber & Fishing Line
  const bobberX = state.bobber.x * w
  const bobberY =
    state.phase === 'casting'
      ? WATER_SURFACE_Y + state.bobber.y * 230
      : state.phase === 'idle' || state.phase === 'ready' || state.phase === 'charging' || state.phase === 'feedback'
        ? tipY + 42 + Math.sin(state.bobber.bobPhase) * 3
        : WATER_SURFACE_Y +
          Math.sin(state.bobber.bobPhase) * 3 +
          state.bobber.sinkDepth * 16

  // Fishing line
  if (state.phase !== 'finished') {
    const tension = state.reel?.tension ?? 0
    ctx.save()
    ctx.strokeStyle =
      tension >= 80
        ? '#ef4444'
        : tension >= 55
          ? '#f59e0b'
          : 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = tension >= 80 ? 2.4 : 1.5
    ctx.beginPath()
    ctx.moveTo(tipX, tipY)
    if (state.phase === 'reeling') {
      const vibrate = tension >= 60 ? Math.sin(t * 42) * 3 : 0
      ctx.quadraticCurveTo(
        (tipX + bobberX) * 0.5,
        (tipY + bobberY) * 0.5 + (100 - tension) * 0.25 + vibrate,
        bobberX,
        bobberY,
      )
    } else if (state.phase === 'waiting') {
      ctx.quadraticCurveTo((tipX + bobberX) * 0.5, bobberY + 18, bobberX, bobberY)
    } else {
      ctx.lineTo(bobberX, bobberY)
    }
    ctx.stroke()

    // Underwater leader line to biting/hooked fish
    if (hookedUid !== null && (state.phase === 'bite' || state.phase === 'reeling')) {
      const active = state.fish.find(f => f.uid === hookedUid)
      if (active) {
        const fp = fishScreenPos(active)
        ctx.strokeStyle = 'rgba(255,255,255,0.62)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(bobberX, bobberY + 6)
        ctx.lineTo(fp.x, fp.y)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  // Ripples on water surface
  for (const r of ripples) {
    const alpha = Math.max(0, r.lifeMs / r.maxLifeMs)
    ctx.save()
    ctx.strokeStyle = r.color.replace('{a}', alpha.toFixed(3))
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.28, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Bobber graphic
  if (state.phase !== 'finished') {
    ctx.save()
    ctx.translate(bobberX, bobberY)
    // Red top half
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(0, 0, 8, Math.PI, 0)
    ctx.fill()
    // White bottom half
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, Math.PI)
    ctx.fill()
    ctx.strokeStyle = '#7f1d1d'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, Math.PI * 2)
    ctx.stroke()
    // Antenna stick
    ctx.fillStyle = '#fde047'
    ctx.fillRect(-1.5, -16, 3, 9)
    ctx.restore()
  }

  // 9. Target cast preview while charging
  if (state.phase === 'charging') {
    const targetX = (CAST_MIN_X + state.chargePower * (CAST_MAX_X - CAST_MIN_X)) * w
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.setLineDash([6, 6])
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(tipX, tipY)
    ctx.quadraticCurveTo((tipX + targetX) * 0.5, WATER_SURFACE_Y - 145 - state.chargePower * 45, targetX, WATER_SURFACE_Y)
    ctx.stroke()
    ctx.setLineDash([])
    // Landing ring
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(targetX, WATER_SURFACE_Y, 18, 6, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // Compact on-canvas power bar
    const barW = 220
    const barH = 16
    const bx = w * 0.5 - barW * 0.5
    const by = 42
    ctx.save()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'
    ctx.beginPath()
    ctx.roundRect(bx - 6, by - 24, barW + 12, barH + 34, 12)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 12px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${copy.powerLabel} ${Math.round(state.chargePower * 100)}%`, w * 0.5, by - 8)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.roundRect(bx, by, barW, barH, 8)
    ctx.fill()
    const pg = ctx.createLinearGradient(bx, 0, bx + barW, 0)
    pg.addColorStop(0, '#38bdf8')
    pg.addColorStop(0.6, '#4ade80')
    pg.addColorStop(1, '#f59e0b')
    ctx.fillStyle = pg
    ctx.beginPath()
    ctx.roundRect(bx, by, Math.max(8, barW * state.chargePower), barH, 8)
    ctx.fill()
    ctx.restore()
  }

  // 10. Bite alert badge & countdown ring
  if (state.phase === 'bite' && state.biteDurationMs > 0) {
    const ratio = state.biteRemainingMs / state.biteDurationMs
    const cx = bobberX
    const cy = Math.max(66, WATER_SURFACE_Y - 56)
    ctx.save()
    ctx.fillStyle = 'rgba(220, 38, 38, 0.92)'
    ctx.beginPath()
    ctx.arc(cx, cy, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(cx, cy, 31, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 28px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('!', cx, cy + 1)

    ctx.fillStyle = 'rgba(15,23,42,0.8)'
    ctx.beginPath()
    ctx.roundRect(cx - 72, cy - 62, 144, 24, 12)
    ctx.fill()
    ctx.fillStyle = '#fef08a'
    ctx.font = 'bold 13px Inter, sans-serif'
    ctx.fillText(copy.biteAlert, cx, cy - 50)
    ctx.restore()
  }

  // 11. Reeling Tension & Progress HUD on Canvas
  if (state.phase === 'reeling' && state.reel) {
    const r = state.reel
    const panelW = 340
    const panelH = 92
    const px = w * 0.5 - panelW * 0.5
    const py = 20
    ctx.save()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'
    ctx.beginPath()
    ctx.roundRect(px, py, panelW, panelH, 14)
    ctx.fill()

    // Fight state badge
    const stateColor =
      r.fightState === 'thrashing'
        ? '#ef4444'
        : r.fightState === 'pulling'
          ? '#f59e0b'
          : '#22c55e'
    const stateText =
      r.fightState === 'thrashing'
        ? copy.fightThrashing
        : r.fightState === 'pulling'
          ? copy.fightPulling
          : copy.fightCalm
    ctx.fillStyle = stateColor
    ctx.font = 'bold 13px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(stateText, w * 0.5, py + 18)

    // Tension Bar
    const bx = px + 18
    const bw = panelW - 36
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.font = '600 11px Inter, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(copy.tensionLabel, bx, py + 36)
    ctx.textAlign = 'right'
    ctx.fillText(`${Math.round(r.tension)}%`, bx + bw, py + 36)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.roundRect(bx, py + 41, bw, 11, 6)
    ctx.fill()
    ctx.fillStyle = r.tension >= 80 ? '#ef4444' : r.tension >= 55 ? '#f59e0b' : '#38bdf8'
    ctx.beginPath()
    ctx.roundRect(bx, py + 41, Math.max(4, bw * (r.tension / 100)), 11, 6)
    ctx.fill()

    // Progress Bar
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.textAlign = 'left'
    ctx.fillText(copy.progressLabel, bx, py + 68)
    ctx.textAlign = 'right'
    ctx.fillText(`${Math.round(r.progress)}%`, bx + bw, py + 68)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.roundRect(bx, py + 73, bw, 11, 6)
    ctx.fill()
    ctx.fillStyle = '#4ade80'
    ctx.beginPath()
    ctx.roundRect(bx, py + 73, Math.max(4, bw * (r.progress / 100)), 11, 6)
    ctx.fill()

    ctx.restore()
  }

  // 12. Floating feedback pill
  if (state.phase === 'feedback' && state.feedback) {
    const fb = state.feedback
    const isGood = fb.kind === 'caught'
    const label =
      fb.kind === 'caught' && fb.speciesId
        ? `${copy.feedbackCaught} ${copy.species[fb.speciesId]} · ${fb.weightKg.toFixed(2)} ${copy.kgUnit}  +${fb.points} ${copy.ptsUnit}${fb.combo > 1 ? ` (×${fb.combo})` : ''}`
        : fb.kind === 'early'
          ? copy.feedbackEarly
          : fb.kind === 'late'
            ? copy.feedbackLate
            : fb.kind === 'snapped'
              ? copy.feedbackSnapped
              : copy.feedbackEscaped

    ctx.save()
    const cy = 112
    ctx.font = 'bold 16px Inter, sans-serif'
    const textW = ctx.measureText(label).width
    const bw = Math.max(240, textW + 44)
    ctx.fillStyle = isGood ? 'rgba(6, 95, 70, 0.92)' : 'rgba(153, 27, 27, 0.9)'
    ctx.beginPath()
    ctx.roundRect(w * 0.5 - bw * 0.5, cy - 22, bw, 44, 22)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, w * 0.5, cy)
    ctx.restore()
  }

  // 13. Particles
  for (const p of particles) {
    const alpha = Math.max(0, p.lifeMs / p.maxLifeMs)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 14. Idle overlay prompt
  if (state.phase === 'idle') {
    ctx.save()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'
    ctx.beginPath()
    ctx.roundRect(w * 0.5 - 150, h * 0.5 - 38, 300, 76, 18)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 20px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(copy.actionStart, w * 0.5, h * 0.5 - 8)
    ctx.fillStyle = '#475569'
    ctx.font = '500 12px Inter, sans-serif'
    ctx.fillText(copy.actionHoldCast, w * 0.5, h * 0.5 + 18)
    ctx.restore()
  }

  // 15. Paused overlay
  if (state.phase === 'paused') {
    ctx.save()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(copy.actionPaused, w * 0.5, h * 0.5)
    ctx.restore()
  }
}

export default function FishingGame() {
  const { language } = useI18n()
  const locale: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<FishingGameState>(() =>
    createFishingGame({ mode: 'classic90', difficulty: 'normal', startImmediately: false }),
  )
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [session, setSession] = useState<SessionStats>({
    rounds: 0,
    totalCaught: 0,
    bestScore: 0,
    bestWeightKg: 0,
  })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<FishingGameState>(game)
  const soundRef = useRef<boolean>(soundEnabled)
  const audioRef = useRef<FishingAudio | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const ripplesRef = useRef<Ripple[]>([])
  const lastEventSeqRef = useRef<number>(0)
  const recordedFinishRef = useRef<boolean>(false)
  const isPointerHeldRef = useRef<boolean>(false)

  useEffect(() => {
    stateRef.current = game
  }, [game])

  useEffect(() => {
    soundRef.current = soundEnabled
  }, [soundEnabled])

  const spawnSplash = useCallback((x: number, y: number, count: number, color = '#e0f7fa') => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7)
      const speed = 55 + Math.random() * 120
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 3.5,
        lifeMs: 420 + Math.random() * 260,
        maxLifeMs: 680,
        color,
        kind: 'splash',
      })
    }
    ripplesRef.current.push({
      x,
      y: WATER_SURFACE_Y + 2,
      radius: 8,
      maxRadius: 56 + Math.random() * 24,
      lifeMs: 680,
      maxLifeMs: 680,
      color: 'rgba(224, 247, 250, {a})',
    })
  }, [])

  const spawnSparkles = useCallback((x: number, y: number, count: number) => {
    const colors = ['#fde047', '#facc15', '#ffffff', '#67e8f9']
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3
      const speed = 70 + Math.random() * 130
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 3 + Math.random() * 3.5,
        lifeMs: 550 + Math.random() * 350,
        maxLifeMs: 900,
        color: colors[i % colors.length],
        kind: 'sparkle',
      })
    }
  }, [])

  // Handle SFX and particle side-effects on state transitions
  const processEventEffects = useCallback(
    (s: FishingGameState) => {
      if (s.eventSeq === lastEventSeqRef.current) return
      lastEventSeqRef.current = s.eventSeq

      if (!audioRef.current) audioRef.current = new FishingAudio()
      const audio = audioRef.current
      const bx = s.bobber.x * LOGICAL_WIDTH

      switch (s.lastEvent) {
        case 'cast':
          if (soundRef.current) audio.cast()
          break
        case 'splash':
          if (soundRef.current) audio.splash()
          spawnSplash(bx, WATER_SURFACE_Y, 12)
          break
        case 'bite':
          if (soundRef.current) audio.bite()
          spawnSplash(bx, WATER_SURFACE_Y, 16, '#fef08a')
          break
        case 'hook':
          if (soundRef.current) audio.hook()
          spawnSplash(bx, WATER_SURFACE_Y, 10)
          break
        case 'caught':
          if (soundRef.current) audio.caught()
          spawnSparkles(LOGICAL_WIDTH * 0.5, 118, 20)
          break
        case 'early':
        case 'late':
        case 'escaped':
          if (soundRef.current) audio.miss()
          break
        case 'snapped':
          if (soundRef.current) audio.snap()
          spawnSplash(bx, WATER_SURFACE_Y, 14, '#fca5a5')
          break
        case 'finish':
          if (soundRef.current) audio.finish()
          break
        default:
          break
      }
    },
    [spawnSparkles, spawnSplash],
  )

  const commitState = useCallback(
    (next: FishingGameState) => {
      stateRef.current = next
      setGame(next)
      processEventEffects(next)
    },
    [processEventEffects],
  )

  // Track session stats once per finished game
  useEffect(() => {
    if (game.phase === 'finished' && !recordedFinishRef.current) {
      recordedFinishRef.current = true
      setSession(prev => ({
        rounds: prev.rounds + 1,
        totalCaught: prev.totalCaught + game.catches.length,
        bestScore: Math.max(prev.bestScore, game.score),
        bestWeightKg: Math.max(prev.bestWeightKg, game.bestCatch?.weightKg ?? 0),
      }))
    } else if (game.phase !== 'finished') {
      recordedFinishRef.current = false
    }
  }, [game.phase, game.catches.length, game.score, game.bestCatch])

  // Main animation & fixed-timestep simulation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    let lastUiSync = lastTime
    let bubbleTimer = 0

    const loop = (now: number) => {
      const frameDelta = Math.min(80, Math.max(0, now - lastTime))
      lastTime = now
      accumulator += frameDelta

      let next = stateRef.current
      let stepped = false
      while (accumulator >= FIXED_STEP_MS) {
        accumulator -= FIXED_STEP_MS
        const steppedState = stepFishingGame(next, FIXED_STEP_MS)
        if (steppedState !== next) {
          next = steppedState
          stepped = true
        }
      }

      if (stepped) {
        stateRef.current = next
        const prevEventSeq = lastEventSeqRef.current
        processEventEffects(next)
        // Throttle React re-renders during smooth animations (~20fps), sync immediately on event/phase change
        if (now - lastUiSync >= 50 || next.eventSeq !== prevEventSeq) {
          lastUiSync = now
          setGame(next)
        }
      }

      // Ambient bubbles & particle physics
      const dtSec = frameDelta / 1000
      bubbleTimer += frameDelta
      if (bubbleTimer >= 320 && particlesRef.current.length < 70) {
        bubbleTimer = 0
        particlesRef.current.push({
          x: 180 + Math.random() * (LOGICAL_WIDTH - 220),
          y: LAKE_BED_Y - 12,
          vx: (Math.random() - 0.5) * 8,
          vy: -28 - Math.random() * 24,
          size: 1.8 + Math.random() * 2.8,
          lifeMs: 2600,
          maxLifeMs: 2600,
          color: 'rgba(210, 248, 255, 0.45)',
          kind: 'bubble',
        })
      }

      particlesRef.current = particlesRef.current.filter(p => {
        p.lifeMs -= frameDelta
        if (p.lifeMs <= 0) return false
        p.x += p.vx * dtSec
        p.y += p.vy * dtSec
        if (p.kind === 'splash') p.vy += 320 * dtSec
        if (p.kind === 'sparkle') p.vy += 120 * dtSec
        if (p.kind === 'bubble' && p.y <= WATER_SURFACE_Y + 6) return false
        return true
      })

      ripplesRef.current = ripplesRef.current.filter(r => {
        r.lifeMs -= frameDelta
        if (r.lifeMs <= 0) return false
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dtSec * 4.5)
        return true
      })

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const dpr = Math.min(2, window.devicePixelRatio || 1)
          const targetW = LOGICAL_WIDTH * dpr
          const targetH = LOGICAL_HEIGHT * dpr
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW
            canvas.height = targetH
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawScene(ctx, stateRef.current, particlesRef.current, ripplesRef.current, copy)
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [copy, processEventEffects])

  // Input handlers
  const handlePressDown = useCallback(() => {
    const s = stateRef.current
    if (s.phase === 'idle') {
      commitState(startFishingGame(s))
      return
    }
    if (s.phase === 'ready') {
      isPointerHeldRef.current = true
      commitState(beginCharge(s))
      return
    }
    if (s.phase === 'waiting' || s.phase === 'bite') {
      commitState(hookFish(s))
      return
    }
    if (s.phase === 'reeling') {
      isPointerHeldRef.current = true
      commitState(setReeling(s, true))
    }
  }, [commitState])

  const handlePressUp = useCallback(() => {
    if (!isPointerHeldRef.current) return
    isPointerHeldRef.current = false
    const s = stateRef.current
    if (s.phase === 'charging') {
      commitState(releaseCast(s))
    } else if (s.phase === 'reeling') {
      commitState(setReeling(s, false))
    }
  }, [commitState])

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore capture errors on synthetic events
      }
    }
    handlePressDown()
  }

  const handleCanvasPointerUp = () => {
    handlePressUp()
  }

  // Global keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        if (e.repeat) return
        handlePressDown()
      } else if (e.code === 'KeyP') {
        e.preventDefault()
        commitState(togglePauseFishing(stateRef.current))
      } else if (e.code === 'KeyR') {
        e.preventDefault()
        isPointerHeldRef.current = false
        commitState(resetFishingGame(stateRef.current))
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        handlePressUp()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('pointerup', handlePressUp)
    window.addEventListener('blur', handlePressUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointerup', handlePressUp)
      window.removeEventListener('blur', handlePressUp)
    }
  }, [commitState, handlePressDown, handlePressUp])

  const handleModeChange = (mode: FishingMode) => {
    isPointerHeldRef.current = false
    commitState(setFishingMode(stateRef.current, mode))
  }

  const handleDifficultyChange = (difficulty: FishingDifficulty) => {
    isPointerHeldRef.current = false
    commitState(setFishingDifficulty(stateRef.current, difficulty))
  }

  const handleStartOrRestart = () => {
    isPointerHeldRef.current = false
    particlesRef.current = []
    ripplesRef.current = []
    commitState(resetFishingGame(stateRef.current))
  }

  const handleTogglePause = () => {
    isPointerHeldRef.current = false
    commitState(togglePauseFishing(stateRef.current))
  }

  const catchSummary = useMemo(() => getCatchSummary(game.catches), [game.catches])
  const finalGrade = useMemo(() => getFishingGrade(game.score, game.mode), [game.score, game.mode])

  const actionButtonText =
    game.phase === 'idle'
      ? copy.actionStart
      : game.phase === 'ready'
        ? copy.actionHoldCast
        : game.phase === 'charging'
          ? copy.actionReleaseCast
          : game.phase === 'bite'
            ? copy.actionHook
            : game.phase === 'waiting'
              ? copy.actionWait
              : game.phase === 'reeling'
                ? game.reel?.isReeling
                  ? copy.actionReeling
                  : copy.actionHoldReel
                : game.phase === 'paused'
                  ? copy.actionPaused
                  : game.phase === 'finished'
                    ? copy.actionFinished
                    : copy.actionWait

  const phaseHint =
    game.phase === 'idle'
      ? copy.hintIdle
      : game.phase === 'ready'
        ? copy.hintReady
        : game.phase === 'charging'
          ? copy.hintCharging
          : game.phase === 'casting'
            ? copy.hintCasting
            : game.phase === 'waiting'
              ? copy.hintWaiting
              : game.phase === 'bite'
                ? copy.hintBite
                : game.phase === 'reeling'
                  ? copy.hintReeling
                  : copy.hintReady

  const fightStateLabel: Record<FishFightState, string> = {
    calm: copy.fightCalm,
    pulling: copy.fightPulling,
    thrashing: copy.fightThrashing,
  }

  const modes: Array<{ id: FishingMode; label: string }> = [
    { id: 'sprint60', label: copy.modeSprint },
    { id: 'classic90', label: copy.modeClassic },
    { id: 'zen120', label: copy.modeZen },
  ]

  const difficulties: Array<{ id: FishingDifficulty; label: string }> = [
    { id: 'relaxed', label: copy.diffRelaxed },
    { id: 'normal', label: copy.diffNormal },
    { id: 'pro', label: copy.diffPro },
  ]

  const canSwitchSettings = game.phase === 'idle' || game.phase === 'finished'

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
            {/* Mode selector */}
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
              {modes.map(m => (
                <button
                  key={m.id}
                  type="button"
                  disabled={!canSwitchSettings}
                  onClick={() => handleModeChange(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors disabled:opacity-60 ${
                    game.mode === m.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Difficulty selector */}
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
              {difficulties.map(d => (
                <button
                  key={d.id}
                  type="button"
                  disabled={!canSwitchSettings}
                  onClick={() => handleDifficultyChange(d.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors disabled:opacity-60 ${
                    game.difficulty === d.id
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Sound toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(v => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? copy.soundOn : copy.soundOff}</span>
            </button>

            {/* Pause / Resume */}
            {game.phase !== 'idle' && game.phase !== 'finished' && (
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {game.phase === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{game.phase === 'paused' ? copy.resumeBtn : copy.pauseBtn}</span>
              </button>
            )}

            {/* Restart */}
            <button
              type="button"
              onClick={handleStartOrRestart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{game.phase === 'idle' ? copy.startBtn : copy.restartBtn}</span>
            </button>
          </div>
        </div>

        {/* HUD stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {copy.scoreLabel}
            </div>
            <div className="text-xl font-bold font-mono text-gray-900 dark:text-white mt-0.5">
              {game.score}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
              {copy.timeLabel}
            </div>
            <div
              className={`text-xl font-bold font-mono mt-0.5 ${
                game.remainingMs <= 15000 && game.phase !== 'idle'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-gray-900 dark:text-white'
              }`}
            >
              {formatClock(game.remainingMs)}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.comboLabel}</div>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
              {game.combo}x
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Fish className="w-3.5 h-3.5 text-teal-500" />
              {copy.caughtLabel}
            </div>
            <div className="text-xl font-bold font-mono text-gray-900 dark:text-white mt-0.5">
              {game.catches.length}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.weightLabel}</div>
            <div className="text-xl font-bold font-mono text-gray-900 dark:text-white mt-0.5">
              {game.totalWeightKg.toFixed(2)} <span className="text-xs font-normal">{copy.kgUnit}</span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              {copy.bestScoreLabel}
            </div>
            <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
              {Math.max(session.bestScore, game.score)}
            </div>
          </div>
        </div>

        {/* Main Game Canvas + Action Bar */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 shadow-sm">
          <div className="relative overflow-hidden rounded-xl border border-sky-200/70 dark:border-sky-900/60 bg-sky-950 select-none">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className="block w-full h-auto cursor-pointer touch-none"
              style={{ aspectRatio: `${LOGICAL_WIDTH} / ${LOGICAL_HEIGHT}` }}
            />
          </div>

          {/* Primary tactile control bar */}
          <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onPointerDown={e => {
                e.preventDefault()
                handlePressDown()
              }}
              onPointerUp={e => {
                e.preventDefault()
                handlePressUp()
              }}
              onPointerLeave={handlePressUp}
              onPointerCancel={handlePressUp}
              disabled={game.phase === 'paused' || game.phase === 'finished' || game.phase === 'casting'}
              className={`flex-1 py-3 px-5 rounded-xl font-bold text-sm sm:text-base transition-all select-none touch-none shadow-sm disabled:opacity-50 ${
                game.phase === 'bite'
                  ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                  : game.phase === 'reeling'
                    ? game.reel?.isReeling
                      ? 'bg-amber-500 text-white scale-[0.99]'
                      : 'bg-sky-600 hover:bg-sky-700 text-white'
                    : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {actionButtonText}
            </button>

            <div className="sm:max-w-md text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/70 rounded-xl px-3.5 py-2.5 border border-gray-200/70 dark:border-gray-700/70">
              {game.phase === 'reeling' && game.reel
                ? `${copy.species[game.reel.speciesId]} (${game.reel.weightKg.toFixed(2)} ${copy.kgUnit}) · ${fightStateLabel[game.reel.fightState]}`
                : phaseHint}
            </div>
          </div>
        </div>

        {/* Finish Summary Card */}
        {game.phase === 'finished' && (
          <div className="rounded-2xl border border-amber-300/70 dark:border-amber-700/60 bg-gradient-to-br from-amber-50 via-white to-sky-50 dark:from-amber-950/30 dark:via-gray-900 dark:to-sky-950/30 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-500 text-white flex flex-col items-center justify-center shadow-md">
                  <span className="text-[10px] font-medium uppercase opacity-90">{copy.gradeLabel}</span>
                  <span className="text-3xl font-black leading-none">{finalGrade}</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{copy.finishTitle}</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
                    {copy.scoreLabel}: <span className="font-bold font-mono">{game.score}</span> / {copy.targetLabel}:{' '}
                    <span className="font-mono">{MODE_CONFIGS[game.mode].targetScore}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartOrRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-sm"
              >
                <RotateCcw className="w-4 h-4" />
                {copy.playAgainBtn}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-center">
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsCasts}</div>
                <div className="font-bold font-mono text-gray-900 dark:text-white">{game.casts}</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsEarly}</div>
                <div className="font-bold font-mono text-gray-900 dark:text-white">{game.earlyHooks}</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsLate}</div>
                <div className="font-bold font-mono text-gray-900 dark:text-white">{game.lateMisses}</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsSnapped}</div>
                <div className="font-bold font-mono text-red-600 dark:text-red-400">{game.snappedCount}</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsEscaped}</div>
                <div className="font-bold font-mono text-amber-600 dark:text-amber-400">{game.escapedCount}</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsMaxCombo}</div>
                <div className="font-bold font-mono text-emerald-600 dark:text-emerald-400">{game.maxCombo}x</div>
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-gray-800/70 p-2.5 border border-gray-200/70 dark:border-gray-700/70">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statsBestCatch}</div>
                <div className="font-bold text-xs text-gray-900 dark:text-white truncate">
                  {game.bestCatch
                    ? `${copy.species[game.bestCatch.speciesId]} ${game.bestCatch.weightKg.toFixed(2)}${copy.kgUnit}`
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Catch Inventory & Lake Guide */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Catch Log */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Anchor className="w-4 h-4 text-sky-500" />
                {copy.catchLogTitle}
              </h3>
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                {game.catches.length} · {game.totalWeightKg.toFixed(2)} {copy.kgUnit}
              </span>
            </div>

            {catchSummary.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-400 dark:text-gray-500">
                {copy.catchLogEmpty}
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {catchSummary.map(row => (
                  <div
                    key={row.speciesId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0 border border-black/10"
                        style={{ backgroundColor: getSpeciesById(row.speciesId).bodyColor }}
                      />
                      <span className="font-semibold text-gray-900 dark:text-white truncate">
                        {copy.species[row.speciesId]}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${RARITY_STYLES[row.rarity]}`}>
                        {copy.rarity[row.rarity]}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-gray-600 dark:text-gray-300 flex-shrink-0">
                      <span>×{row.count}</span>
                      <span>
                        {row.maxWeightKg.toFixed(2)}
                        {copy.kgUnit}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        +{row.totalPoints}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Species Guide */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <Waves className="w-4 h-4 text-teal-500" />
              {copy.speciesGuideTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FISH_SPECIES.map(sp => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0 border border-black/10"
                      style={{ backgroundColor: sp.bodyColor }}
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white truncate">
                        {copy.species[sp.id]}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                        {sp.minKg}–{sp.maxKg} {copy.kgUnit}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${RARITY_STYLES[sp.rarity]}`}>
                      {copy.rarity[sp.rarity]}
                    </div>
                    <div className="text-[10px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                      {sp.points} {copy.ptsUnit}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Session Stats & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-2.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              {copy.sessionTitle}
            </h3>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-2.5">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.sessionRounds}</div>
                <div className="text-lg font-bold font-mono text-gray-900 dark:text-white">{session.rounds}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-2.5">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.sessionTotalCaught}</div>
                <div className="text-lg font-bold font-mono text-gray-900 dark:text-white">{session.totalCaught}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-2.5">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.sessionBestWeight}</div>
                <div className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                  {session.bestWeightKg.toFixed(2)}
                  <span className="text-[10px] font-normal ml-0.5">{copy.kgUnit}</span>
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] text-gray-500 dark:text-gray-400">{copy.privacyNote}</p>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-2.5">
              <Info className="w-4 h-4 text-brand-500" />
              {copy.controlsTitle}
            </h3>
            <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              <li>• {copy.controlsLine1}</li>
              <li>• {copy.controlsLine2}</li>
              <li>• {copy.controlsLine3}</li>
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
