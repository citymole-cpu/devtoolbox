import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Crosshair,
  Goal,
  Info,
  RotateCcw,
  Shield,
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
  AIM_MAX_X,
  AIM_MAX_Y,
  AIM_MIN_X,
  AIM_MIN_Y,
  BALL_RADIUS,
  CPU_RUNUP_MS,
  DEFAULT_POWER,
  FIXED_STEP_MS,
  GOAL_DEPTH_M,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  MAX_POWER,
  MIN_POWER,
  POST_RADIUS,
  STANDARD_ROUNDS,
  advanceTurn,
  clamp,
  createGame,
  getMatchStats,
  nudgeAim,
  resetMatch,
  sampleBallArc,
  setAim,
  setDifficulty,
  setKeeperDive,
  setMode,
  startCpuShot,
  stepGame,
  takeShot,
  type Difficulty,
  type GameMode,
  type PenaltyKickState,
  type ShotOutcome,
  type ShotRecord,
} from '../../lib/penaltyKickGame'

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
}

interface SessionStats {
  matches: number
  wins: number
  losses: number
  goalsScored: number
  shotsSaved: number
  winStreak: number
  bestStreak: number
}

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  youLabel: string
  aiLabel: string
  roundLabel: string
  suddenDeathBadge: string
  modeLabel: string
  modeShootout: string
  modeStriker: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  diffHard: string
  powerLabel: string
  shootBtn: string
  diveLeftBtn: string
  diveCenterBtn: string
  diveRightBtn: string
  nextKickBtn: string
  restartBtn: string
  rematchBtn: string
  soundOn: string
  soundOff: string
  turnKickBanner: string
  turnKickHint: string
  turnSaveBanner: string
  turnSaveHint: string
  outcomeGoal: string
  outcomeSaved: string
  outcomePost: string
  outcomeMiss: string
  postLeft: string
  postRight: string
  postCrossbar: string
  youScored: string
  youMissed: string
  aiScored: string
  aiSavedByYou: string
  aiMissed: string
  matchWonTitle: string
  matchLostTitle: string
  finalScoreLabel: string
  statsGoals: string
  statsSaved: string
  statsPost: string
  statsMissed: string
  statsAccuracy: string
  sessionTitle: string
  sessionMatches: string
  sessionWinLoss: string
  sessionGoals: string
  sessionSaves: string
  sessionBestStreak: string
  controlsTitle: string
  controlsBody: string
  guideTitle: string
  guideBullets: string[]
  powerSoft: string
  powerNormal: string
  powerHard: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传',
    privacyNote: '所有物理计算、AI 决策与画面渲染均在浏览器本地完成，零网络请求，不写入 localStorage（战绩仅保存在当前页面内存中）。',
    youLabel: '玩家',
    aiLabel: '电脑',
    roundLabel: '第 {n} 轮',
    suddenDeathBadge: '突然死亡',
    modeLabel: '模式',
    modeShootout: '完整点球大战（攻防）',
    modeStriker: '纯粹射手（仅射门）',
    difficultyLabel: '难度',
    diffEasy: '简单',
    diffNormal: '标准',
    diffHard: '困难',
    powerLabel: '射门力度',
    shootBtn: '射门',
    diveLeftBtn: '向左扑救',
    diveCenterBtn: '原地封堵',
    diveRightBtn: '向右扑救',
    nextKickBtn: '下一球',
    restartBtn: '重新开局',
    rematchBtn: '再来一局',
    soundOn: '音效开',
    soundOff: '音效关',
    turnKickBanner: '轮到你主罚点球',
    turnKickHint: '拖动/点击球门瞄准，松开射门（长按蓄力）',
    turnSaveBanner: '轮到你扑救点球！',
    turnSaveHint: '点击球门左/中/右区域或按方向键飞身扑救',
    outcomeGoal: '球进了！',
    outcomeSaved: '被扑出！',
    outcomePost: '击中门框！',
    outcomeMiss: '射偏了！',
    postLeft: '左侧立柱',
    postRight: '右侧立柱',
    postCrossbar: '横梁',
    youScored: '罚进！',
    youMissed: '未能得分',
    aiScored: '电脑罚进',
    aiSavedByYou: '神扑！守住球门！',
    aiMissed: '电脑射失',
    matchWonTitle: '点球大战胜利！',
    matchLostTitle: '惜败，再战一局！',
    finalScoreLabel: '最终比分',
    statsGoals: '进球',
    statsSaved: '被扑',
    statsPost: '中柱',
    statsMissed: '射偏',
    statsAccuracy: '命中率',
    sessionTitle: '本页战绩（仅内存）',
    sessionMatches: '场次',
    sessionWinLoss: '胜/负',
    sessionGoals: '总进球',
    sessionSaves: '总扑救',
    sessionBestStreak: '最佳连胜',
    controlsTitle: '操作说明',
    controlsBody: '鼠标/触屏：在球门上拖动或点击瞄准，松开即可射门；按住超过 0.25 秒可继续蓄力提升射门力量。键盘：方向键/WASD 微调瞄准，Q/E 调力度，空格/回车射门，R 重开。轮到扑救时点击球门或按 ←/↓/→ 键扑救。',
    guideTitle: '规则与技巧',
    guideBullets: [
      '采用标准 5 轮点球大战赛制：领先优势大于对手剩余轮次时提前决胜；5 轮战平进入突然死亡。',
      '力度越快飞行越短、守门员反应时间越少，但超过 88% 满力射门会带入少量偏差，更容易中柱或射偏。',
      '瞄准球门上角与两侧立柱内侧难以扑救，但请留意金属门框判定（立柱与横梁均会弹飞）。',
      '完整点球大战模式中每轮包含一次射门与一次扑救，考验读球预判与心理博弈。',
    ],
    powerSoft: '轻推',
    powerNormal: '标准',
    powerHard: '爆射',
  },
  'en-US': {
    privacyBadge: 'Client-side · Zero Uploads',
    privacyNote: 'All physics, keeper AI, and rendering run locally in your browser with zero network requests and zero localStorage persistence (stats live in page memory only).',
    youLabel: 'YOU',
    aiLabel: 'AI',
    roundLabel: 'Round {n}',
    suddenDeathBadge: 'SUDDEN DEATH',
    modeLabel: 'Mode',
    modeShootout: 'Full Shootout (Kick & Save)',
    modeStriker: 'Striker Only (Quick Kick)',
    difficultyLabel: 'Difficulty',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffHard: 'Hard',
    powerLabel: 'Shot Power',
    shootBtn: 'Shoot',
    diveLeftBtn: 'Dive Left',
    diveCenterBtn: 'Stay Center',
    diveRightBtn: 'Dive Right',
    nextKickBtn: 'Next Kick',
    restartBtn: 'Restart',
    rematchBtn: 'Play Again',
    soundOn: 'SFX On',
    soundOff: 'SFX Off',
    turnKickBanner: 'Your Turn to Shoot',
    turnKickHint: 'Drag or tap on the goal to aim, release to shoot (hold to charge)',
    turnSaveBanner: 'Your Turn to Save!',
    turnSaveHint: 'Click left / center / right of the goal or press arrow keys to dive',
    outcomeGoal: 'GOAL!',
    outcomeSaved: 'SAVED!',
    outcomePost: 'WOODWORK!',
    outcomeMiss: 'WIDE!',
    postLeft: 'Left Post',
    postRight: 'Right Post',
    postCrossbar: 'Crossbar',
    youScored: 'Clinical finish!',
    youMissed: 'No score',
    aiScored: 'AI converted',
    aiSavedByYou: 'Brilliant save!',
    aiMissed: 'AI missed',
    matchWonTitle: 'Shootout Victory!',
    matchLostTitle: 'Defeat — Rematch?',
    finalScoreLabel: 'Final Score',
    statsGoals: 'Goals',
    statsSaved: 'Saved',
    statsPost: 'Post',
    statsMissed: 'Missed',
    statsAccuracy: 'Accuracy',
    sessionTitle: 'Session Stats (In-Memory)',
    sessionMatches: 'Matches',
    sessionWinLoss: 'W / L',
    sessionGoals: 'Goals',
    sessionSaves: 'Saves',
    sessionBestStreak: 'Best Streak',
    controlsTitle: 'Controls',
    controlsBody: 'Mouse/Touch: drag or tap the goal to place your aim reticle and release to kick; holding past 0.25s charges extra power. Keyboard: Arrows/WASD move aim, Q/E adjust power, Space/Enter shoot, R restart. When saving, tap the goal or press ←/↓/→ to dive.',
    guideTitle: 'Rules & Tips',
    guideBullets: [
      'Official 5-round shootout rules with early mathematical clinch and sudden death if tied after 5 rounds.',
      'Higher power cuts keeper reaction time, but overpowering above 88% introduces slight scatter.',
      'Top corners beat most dives, while the posts and crossbar rebound shots cleanly back out.',
      'Full Shootout alternates attacking kicks and goalkeeper saves every round.',
    ],
    powerSoft: 'Placed',
    powerNormal: 'Normal',
    powerHard: 'Rocket',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信なし',
    privacyNote: '物理演算・GK AI・描画はすべてブラウザ内で完結します。通信なし、localStorage 保存なし（戦績はこのページのメモリ内のみ）。',
    youLabel: 'あなた',
    aiLabel: 'AI',
    roundLabel: '第{n}ラウンド',
    suddenDeathBadge: 'サドンデス',
    modeLabel: 'モード',
    modeShootout: 'フルPK戦（蹴る＆守る）',
    modeStriker: 'キッカー専念（連続シュート）',
    difficultyLabel: '難易度',
    diffEasy: '初級',
    diffNormal: '標準',
    diffHard: '上級',
    powerLabel: 'シュート威力',
    shootBtn: 'シュート',
    diveLeftBtn: '左へ飛ぶ',
    diveCenterBtn: '中央で構える',
    diveRightBtn: '右へ飛ぶ',
    nextKickBtn: '次へ',
    restartBtn: 'やり直し',
    rematchBtn: 'もう一戦',
    soundOn: '効果音ON',
    soundOff: '効果音OFF',
    turnKickBanner: 'あなたのキック',
    turnKickHint: 'ゴール上をドラッグ／タップして狙い、離してシュート（長押しで威力UP）',
    turnSaveBanner: 'あなたのセーブ！',
    turnSaveHint: 'ゴールの左・中央・右をクリック、または矢印キーでセーブ',
    outcomeGoal: 'ゴール！',
    outcomeSaved: 'セーブ！',
    outcomePost: 'ポスト！',
    outcomeMiss: '外れ！',
    postLeft: '左ポスト',
    postRight: '右ポスト',
    postCrossbar: 'クロスバー',
    youScored: '見事なシュート！',
    youMissed: '得点ならず',
    aiScored: 'AIが成功',
    aiSavedByYou: 'ナイスセーブ！',
    aiMissed: 'AIが失敗',
    matchWonTitle: 'PK戦勝利！',
    matchLostTitle: '惜敗…リベンジしよう！',
    finalScoreLabel: '最終スコア',
    statsGoals: 'ゴール',
    statsSaved: '止められ',
    statsPost: 'ポスト',
    statsMissed: '枠外',
    statsAccuracy: '決定率',
    sessionTitle: 'このページの戦績（メモリ内）',
    sessionMatches: '試合数',
    sessionWinLoss: '勝/敗',
    sessionGoals: '総得点',
    sessionSaves: '総セーブ',
    sessionBestStreak: '最高連勝',
    controlsTitle: '操作方法',
    controlsBody: 'マウス／タッチ：ゴール上でドラッグ／タップして狙いを定め、離すとシュート（0.25秒以上の長押しでチャージ）。キーボード：矢印／WASDで照準、Q/Eで威力、Space/Enterでシュート、Rでリスタート。セーブ時はクリックまたは←/↓/→で飛びます。',
    guideTitle: 'ルールとコツ',
    guideBullets: [
      '公式の5人制PK戦ルール：残り本数で追いつけない場合は早期決着、同点ならサドンデスへ突入します。',
      '威力が高いほどGKの反応時間が短くなりますが、88%を超えるとわずかなブレが生じます。',
      'コーナーギリギリは止められにくい一方、ポストやクロスバーに当たると跳ね返されます。',
      'フルPK戦では毎ラウンド、キッカーとゴールキーパーの両方を交互にプレイできます。',
    ],
    powerSoft: 'コース重視',
    powerNormal: '標準',
    powerHard: '強シュート',
  },
}

// --- Web Audio synthesized SFX (no external files) ---

function playSfx(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  kind: 'kick' | 'goal' | 'saved' | 'post' | 'miss' | 'whistle',
) {
  if (!enabled) return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    const now = ctx.currentTime

    if (kind === 'kick') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(165, now)
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14)
      gain.gain.setValueAtTime(0.35, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.17)
      return
    }

    if (kind === 'post') {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()
      osc1.type = 'square'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(620, now)
      osc2.frequency.setValueAtTime(1290, now)
      osc1.frequency.exponentialRampToValueAtTime(490, now + 0.32)
      osc2.frequency.exponentialRampToValueAtTime(980, now + 0.35)
      gain.gain.setValueAtTime(0.22, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38)
      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)
      osc1.start(now)
      osc2.start(now)
      osc1.stop(now + 0.4)
      osc2.stop(now + 0.4)
      return
    }

    if (kind === 'saved') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(210, now)
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.18)
      gain.gain.setValueAtTime(0.3, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.21)
      return
    }

    if (kind === 'whistle') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(2650, now)
      osc.frequency.setValueAtTime(2720, now + 0.08)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.26)
      return
    }

    if (kind === 'goal') {
      // Short filtered noise crowd cheer + triumphant chime chord
      const bufSize = Math.floor(ctx.sampleRate * 0.55)
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize)
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(900, now)
      filter.Q.setValueAtTime(0.8, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.001, now)
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.08)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)

      const freqs = [523.25, 659.25, 783.99]
      for (const [idx, f] of freqs.entries()) {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(f, now + idx * 0.045)
        g.gain.setValueAtTime(0.09, now + idx * 0.045)
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.35)
        osc.connect(g)
        g.connect(ctx.destination)
        osc.start(now + idx * 0.045)
        osc.stop(now + idx * 0.045 + 0.36)
      }
      return
    }

    // miss: low descending sigh tone
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.32)
  } catch {
    // Ignore audio errors on restricted environments
  }
}

// --- Deterministic crowd dots so stands never flicker ---

interface CrowdDot {
  nx: number
  ny: number
  r: number
  color: string
}

const CROWD_DOTS: CrowdDot[] = (() => {
  const palette = ['#cbd5e1', '#94a3b8', '#f59e0b', '#38bdf8', '#fb7185', '#a7f3d0', '#e2e8f0']
  const list: CrowdDot[] = []
  let seed = 1337
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 240; i++) {
    list.push({
      nx: nextRand(),
      ny: nextRand(),
      r: 1.4 + nextRand() * 1.8,
      color: palette[Math.floor(nextRand() * palette.length)],
    })
  }
  return list
})()

// --- Projection helpers (world goal-plane & depth -> canvas px) ---

interface Viewport {
  width: number
  height: number
  cx: number
  goalLineY: number
  scaleGoal: number
  spotY: number
  spotScale: number
}

function makeViewport(width: number, height: number): Viewport {
  const cx = width * 0.5
  const goalLineY = height * 0.54
  const scaleGoal = Math.min(width * 0.00315, height * 0.0044)
  const spotY = height * 0.875
  const spotScale = scaleGoal * 2.15
  return { width, height, cx, goalLineY, scaleGoal, spotY, spotScale }
}

/**
 * Project a 3D point (goal-plane X, height Y, depth Z from 0=penalty spot to GOAL_DEPTH_M=goal line)
 * onto 2D canvas coordinates.
 */
function project(vp: Viewport, x: number, y: number, z: number): { sx: number; sy: number; scale: number } {
  const depthFrac = clamp(z / GOAL_DEPTH_M, -0.1, 1.4)
  // Smooth perspective foreshortening.
  const persp = 1 - Math.pow(1 - clamp(depthFrac, 0, 1.25), 1.45) * 0.0
  void persp
  const invZ = 1 / (1 + (1 - clamp(depthFrac, 0, 1.35)) * 1.15)
  const goalInv = 1 // at depthFrac = 1
  const spotInv = 1 / 2.15 // at depthFrac = 0
  const tGround = (invZ - spotInv) / (goalInv - spotInv)

  const scale = vp.spotScale + (vp.scaleGoal - vp.spotScale) * tGround
  const baseGroundY = vp.spotY + (vp.goalLineY - vp.spotY) * tGround

  const sx = vp.cx + x * scale
  const sy = baseGroundY - y * scale
  return { sx, sy, scale }
}

function screenToGoal(vp: Viewport, sx: number, sy: number): { x: number; y: number } {
  const x = (sx - vp.cx) / vp.scaleGoal
  const y = (vp.goalLineY - sy) / vp.scaleGoal
  return {
    x: clamp(x, AIM_MIN_X, AIM_MAX_X),
    y: clamp(y, AIM_MIN_Y, AIM_MAX_Y),
  }
}

// --- Canvas Drawing ---

function drawSoccerBall(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radius: number,
  rotation: number,
) {
  ctx.save()
  ctx.translate(sx, sy)

  // Main sphere shading
  const grad = ctx.createRadialGradient(-radius * 0.32, -radius * 0.35, radius * 0.12, 0, 0, radius)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.65, '#f1f5f9')
  grad.addColorStop(1, '#94a3b8')

  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()
  ctx.lineWidth = Math.max(0.8, radius * 0.08)
  ctx.strokeStyle = '#334155'
  ctx.stroke()

  // Clip pentagon pattern inside ball
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2)
  ctx.clip()

  ctx.rotate(rotation)
  ctx.fillStyle = '#0f172a'

  // Center pentagon
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2
    const px = Math.cos(a) * radius * 0.36
    const py = Math.sin(a) * radius * 0.36
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()

  // Outer panel accents
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2
    const cx = Math.cos(a) * radius * 0.88
    const cy = Math.sin(a) * radius * 0.88
    ctx.beginPath()
    ctx.arc(cx, cy, radius * 0.27, 0, Math.PI * 2)
    ctx.fill()

    // Stitching line
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36)
    ctx.lineTo(Math.cos(a) * radius * 0.65, Math.sin(a) * radius * 0.65)
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = Math.max(0.6, radius * 0.05)
    ctx.stroke()
  }

  ctx.restore()

  // Specular highlight
  ctx.save()
  ctx.beginPath()
  ctx.arc(sx - radius * 0.28, sy - radius * 0.3, radius * 0.22, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.42)'
  ctx.fill()
  ctx.restore()
}

function drawGoalkeeper(
  ctx: CanvasRenderingContext2D,
  vp: Viewport,
  state: PenaltyKickState,
) {
  const k = state.keeper
  const isPlayerKeeper = state.turn === 'cpu_kick'
  const jerseyMain = isPlayerKeeper ? '#0ea5e9' : '#ef4444'
  const jerseyDark = isPlayerKeeper ? '#0369a1' : '#991b1b'
  const gloveColor = isPlayerKeeper ? '#fde047' : '#a7f3d0'

  const basePos = project(vp, k.x, 0, GOAL_DEPTH_M * 0.96)
  const torsoPos = project(vp, k.x, k.y, GOAL_DEPTH_M * 0.96)
  const s = torsoPos.scale

  // Ground shadow
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(
    basePos.sx,
    basePos.sy + 2,
    (13 + Math.abs(k.leanAngle) * 14) * s,
    4.2 * s,
    0,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(0,0,0,0.34)'
  ctx.fill()
  ctx.restore()

  // Diving motion blur trail when flying laterally
  if (k.diveProgress > 0.15 && Math.abs(k.targetX) > 25) {
    ctx.save()
    ctx.globalAlpha = 0.22 * k.diveProgress
    const trailOffset = (k.targetX > 0 ? -1 : 1) * 16 * s
    ctx.translate(torsoPos.sx + trailOffset, torsoPos.sy)
    ctx.rotate(k.leanAngle)
    ctx.fillStyle = jerseyMain
    ctx.beginPath()
    ctx.roundRect(-8.5 * s, -12 * s, 17 * s, 22 * s, 5 * s)
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  ctx.translate(torsoPos.sx, torsoPos.sy)
  ctx.rotate(k.leanAngle)

  // Legs
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 4.6 * s
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-4.2 * s, 8 * s)
  ctx.lineTo(-7.5 * s - k.diveProgress * 3 * s, 21 * s)
  ctx.moveTo(4.2 * s, 8 * s)
  ctx.lineTo(7.5 * s + k.diveProgress * 3 * s, 21 * s)
  ctx.stroke()

  // Boots
  ctx.fillStyle = '#e2e8f0'
  ctx.beginPath()
  ctx.arc(-8 * s - k.diveProgress * 3 * s, 21.5 * s, 2.5 * s, 0, Math.PI * 2)
  ctx.arc(8 * s + k.diveProgress * 3 * s, 21.5 * s, 2.5 * s, 0, Math.PI * 2)
  ctx.fill()

  // Shorts
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.roundRect(-7.5 * s, 4 * s, 15 * s, 8 * s, 2.5 * s)
  ctx.fill()

  // Jersey torso
  const jerseyGrad = ctx.createLinearGradient(-9 * s, -12 * s, 9 * s, 6 * s)
  jerseyGrad.addColorStop(0, jerseyMain)
  jerseyGrad.addColorStop(1, jerseyDark)
  ctx.fillStyle = jerseyGrad
  ctx.beginPath()
  ctx.roundRect(-9.2 * s, -11.5 * s, 18.4 * s, 17.5 * s, 4.5 * s)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = Math.max(0.8, 0.9 * s)
  ctx.stroke()

  // Jersey #1
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = `bold ${Math.max(8, 8.5 * s)}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('1', 0, -2.5 * s)

  // Arms reaching out toward gloves
  const armSpread = 16 + k.diveProgress * 6
  const armLift = k.diveProgress > 0.2 ? -18 : -10
  ctx.strokeStyle = jerseyMain
  ctx.lineWidth = 4.2 * s
  ctx.beginPath()
  ctx.moveTo(-7.5 * s, -8.5 * s)
  ctx.lineTo(-armSpread * s, armLift * s)
  ctx.moveTo(7.5 * s, -8.5 * s)
  ctx.lineTo(armSpread * s, armLift * s)
  ctx.stroke()

  // Gloves
  ctx.fillStyle = gloveColor
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = Math.max(0.8, 0.9 * s)
  ctx.beginPath()
  ctx.arc(-armSpread * s, armLift * s, 4.3 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(armSpread * s, armLift * s, 4.3 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Head
  ctx.fillStyle = '#f5cfa0'
  ctx.beginPath()
  ctx.arc(0, -17 * s, 6.2 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.arc(0, -19.2 * s, 5.8 * s, Math.PI, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawStadiumScene(
  ctx: CanvasRenderingContext2D,
  vp: Viewport,
  state: PenaltyKickState,
  particles: Particle[],
  isDragging: boolean,
  hoverZone: 'left' | 'center' | 'right' | null,
  timeMs: number,
) {
  const { width, height, cx, goalLineY, scaleGoal } = vp

  ctx.save()

  // Subtle camera shake on post hit / goal / save
  if (state.shake > 0.01) {
    const mag = state.shake * 7
    ctx.translate(
      Math.sin(timeMs * 0.09) * mag,
      Math.cos(timeMs * 0.13) * mag * 0.7,
    )
  }

  // --- 1. Night sky gradient ---
  const skyGrad = ctx.createLinearGradient(0, 0, 0, goalLineY)
  skyGrad.addColorStop(0, '#060c1d')
  skyGrad.addColorStop(0.45, '#0f1f3d')
  skyGrad.addColorStop(1, '#183254')
  ctx.fillStyle = skyGrad
  ctx.fillRect(-10, -10, width + 20, goalLineY + 12)

  // Floodlight beams
  const lights = [width * 0.15, width * 0.85]
  for (const lx of lights) {
    const beam = ctx.createRadialGradient(lx, height * 0.06, 4, lx, height * 0.06, width * 0.42)
    beam.addColorStop(0, 'rgba(255, 250, 230, 0.34)')
    beam.addColorStop(0.25, 'rgba(186, 230, 253, 0.10)')
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)')
    ctx.fillStyle = beam
    ctx.beginPath()
    ctx.arc(lx, height * 0.06, width * 0.42, 0, Math.PI * 2)
    ctx.fill()

    // Floodlight fixture cluster
    ctx.fillStyle = '#fef9c3'
    ctx.fillRect(lx - 14, height * 0.04, 28, 8)
  }

  // --- 2. Tiered crowd stands ---
  const standTop = height * 0.19
  const standBottom = goalLineY - 22
  const standGrad = ctx.createLinearGradient(0, standTop, 0, standBottom)
  standGrad.addColorStop(0, '#0b1224')
  standGrad.addColorStop(0.5, '#172036')
  standGrad.addColorStop(1, '#1e293b')
  ctx.fillStyle = standGrad
  ctx.fillRect(0, standTop, width, Math.max(0, standBottom - standTop))

  // Tier separator lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)'
  ctx.lineWidth = 1.5
  for (let row = 0; row < 4; row++) {
    const y = standTop + ((standBottom - standTop) * (row + 1)) / 4
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  // Crowd spectator dots (subtle celebratory hop during goal!)
  const celebrateHop = state.phase === 'result' && state.lastShot?.outcome === 'goal'
    ? Math.abs(Math.sin(timeMs * 0.02)) * 3.5
    : 0
  for (const dot of CROWD_DOTS) {
    const x = dot.nx * width
    const y = standTop + 6 + dot.ny * Math.max(10, standBottom - standTop - 12) - celebrateHop * (dot.nx * 2 % 1)
    ctx.fillStyle = dot.color
    ctx.globalAlpha = 0.28 + (dot.ny * 0.22)
    ctx.beginPath()
    ctx.arc(x, y, dot.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // --- 3. Generic perimeter boards (no trademarks) ---
  const boardH = 22
  const boardY = goalLineY - boardH
  const segCount = 10
  const segW = width / segCount
  for (let i = 0; i < segCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#1e3a5f'
    ctx.fillRect(i * segW, boardY, segW + 1, boardH)
    ctx.fillStyle = i % 3 === 0 ? '#10b981' : i % 3 === 1 ? '#38bdf8' : '#f59e0b'
    ctx.fillRect(i * segW + 4, boardY + 6, segW - 8, 3.5)
  }

  // --- 4. Striped grass pitch ---
  const pitchGrad = ctx.createLinearGradient(0, goalLineY, 0, height)
  pitchGrad.addColorStop(0, '#14532d')
  pitchGrad.addColorStop(0.35, '#15803d')
  pitchGrad.addColorStop(1, '#166534')
  ctx.fillStyle = pitchGrad
  ctx.fillRect(-10, goalLineY, width + 20, height - goalLineY + 12)

  // Alternating mowing stripes
  const stripeCount = 8
  for (let i = 0; i < stripeCount; i++) {
    const t0 = i / stripeCount
    const t1 = (i + 1) / stripeCount
    const y0 = goalLineY + (height - goalLineY) * Math.pow(t0, 1.35)
    const y1 = goalLineY + (height - goalLineY) * Math.pow(t1, 1.35)
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)'
      ctx.fillRect(0, y0, width, y1 - y0)
    }
  }

  // White chalk lines: goal line, 6-yard box, 18-yard penalty box, penalty arc, spot
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.lineWidth = Math.max(1.8, 1.4 * scaleGoal)

  // Goal line
  ctx.beginPath()
  ctx.moveTo(0, goalLineY)
  ctx.lineTo(width, goalLineY)
  ctx.stroke()

  // 6-yard box
  const sixHalf = 148
  const sixTL = project(vp, -sixHalf, 0, GOAL_DEPTH_M)
  const sixTR = project(vp, sixHalf, 0, GOAL_DEPTH_M)
  const sixBL = project(vp, -sixHalf, 0, GOAL_DEPTH_M * 0.56)
  const sixBR = project(vp, sixHalf, 0, GOAL_DEPTH_M * 0.56)
  ctx.beginPath()
  ctx.moveTo(sixTL.sx, sixTL.sy)
  ctx.lineTo(sixBL.sx, sixBL.sy)
  ctx.lineTo(sixBR.sx, sixBR.sy)
  ctx.lineTo(sixTR.sx, sixTR.sy)
  ctx.stroke()

  // Penalty box front edge
  const penHalf = 225
  const penTL = project(vp, -penHalf, 0, GOAL_DEPTH_M)
  const penTR = project(vp, penHalf, 0, GOAL_DEPTH_M)
  const penBL = project(vp, -penHalf, 0, 0.0)
  const penBR = project(vp, penHalf, 0, 0.0)
  ctx.beginPath()
  ctx.moveTo(penTL.sx, penTL.sy)
  ctx.lineTo(penBL.sx, penBL.sy)
  ctx.moveTo(penTR.sx, penTR.sy)
  ctx.lineTo(penBR.sx, penBR.sy)
  ctx.stroke()

  // Penalty spot
  const spotPos = project(vp, 0, 0, 0)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.beginPath()
  ctx.ellipse(spotPos.sx, spotPos.sy, 5.2 * spotPos.scale * 0.55, 2.2 * spotPos.scale * 0.55, 0, 0, Math.PI * 2)
  ctx.fill()

  // --- 5. Goal frame back, stanchions & rippling net mesh ---
  const gLeft = cx - GOAL_HALF_WIDTH * scaleGoal
  const gRight = cx + GOAL_HALF_WIDTH * scaleGoal
  const gTop = goalLineY - GOAL_HEIGHT * scaleGoal
  const gW = GOAL_HALF_WIDTH * 2 * scaleGoal
  const gH = GOAL_HEIGHT * scaleGoal

  // Back of net inset
  const backInsetX = gW * 0.075
  const backInsetY = gH * 0.14
  const bLeft = gLeft + backInsetX
  const bRight = gRight - backInsetX
  const bTop = gTop + backInsetY
  const bBottom = goalLineY - gH * 0.06

  // Dark translucent net backing so goal opening pops cleanly
  ctx.fillStyle = 'rgba(2, 6, 23, 0.34)'
  ctx.fillRect(bLeft, bTop, bRight - bLeft, bBottom - bTop)

  // Save-mode hover highlight zones inside the goal
  if (state.phase === 'saving' && state.turn === 'cpu_kick') {
    const zoneW = gW / 3
    const zones: Array<{ key: 'left' | 'center' | 'right'; x: number }> = [
      { key: 'left', x: gLeft },
      { key: 'center', x: gLeft + zoneW },
      { key: 'right', x: gLeft + zoneW * 2 },
    ]
    for (const z of zones) {
      const isHovered = hoverZone === z.key
      ctx.fillStyle = isHovered ? 'rgba(56, 189, 248, 0.28)' : 'rgba(56, 189, 248, 0.08)'
      ctx.fillRect(z.x, gTop, zoneW, gH)
      ctx.strokeStyle = isHovered ? 'rgba(125, 211, 252, 0.85)' : 'rgba(125, 211, 252, 0.25)'
      ctx.lineWidth = isHovered ? 2.5 : 1
      ctx.strokeRect(z.x + 1, gTop + 1, zoneW - 2, gH - 2)
    }

    // Pulsing run-up countdown ring at top center of goal
    const frac = clamp(state.runupRemainingMs / CPU_RUNUP_MS, 0, 1)
    const r = 14
    const ry = gTop - 24
    ctx.beginPath()
    ctx.arc(cx, ry, r, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, ry, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac)
    ctx.strokeStyle = frac < 0.35 ? '#fb7185' : '#38bdf8'
    ctx.lineWidth = 4
    ctx.stroke()
  }

  // Net mesh grid with physical ripple displacement around ball hit
  const rippleSX = cx + state.netRippleX * scaleGoal
  const rippleSY = goalLineY - state.netRippleY * scaleGoal
  const rippleWave = state.netRipple
  const cols = 20
  const rows = 8

  const warpNet = (px: number, py: number) => {
    if (rippleWave <= 0.01) return { x: px, y: py }
    const dx = px - rippleSX
    const dy = py - rippleSY
    const dist = Math.hypot(dx, dy)
    const influence = Math.exp(-(dist * dist) / (gW * gW * 0.045))
    const osc = Math.sin(timeMs * 0.032 - dist * 0.08) * rippleWave * influence * 9
    return {
      x: px + (dist > 1 ? (dx / dist) * osc * 0.4 : 0),
      y: py + osc * 0.85,
    }
  }

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)'
  ctx.lineWidth = 1

  // Vertical back net strands
  for (let i = 0; i <= cols; i++) {
    const t = i / cols
    const topX = bLeft + (bRight - bLeft) * t
    ctx.beginPath()
    for (let j = 0; j <= rows; j++) {
      const s = j / rows
      const p = warpNet(topX, bTop + (bBottom - bTop) * s)
      if (j === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.stroke()
  }

  // Horizontal back net strands
  for (let j = 0; j <= rows; j++) {
    const s = j / rows
    const py = bTop + (bBottom - bTop) * s
    ctx.beginPath()
    for (let i = 0; i <= cols; i++) {
      const t = i / cols
      const p = warpNet(bLeft + (bRight - bLeft) * t, py)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.stroke()
  }

  // Side net connecting posts to back frame
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)'
  for (let j = 0; j <= 5; j++) {
    const s = j / 5
    // Left side
    ctx.beginPath()
    ctx.moveTo(gLeft, gTop + gH * s)
    ctx.lineTo(bLeft, bTop + (bBottom - bTop) * s)
    ctx.stroke()
    // Right side
    ctx.beginPath()
    ctx.moveTo(gRight, gTop + gH * s)
    ctx.lineTo(bRight, bTop + (bBottom - bTop) * s)
    ctx.stroke()
  }
  // Roof net connecting crossbar to back top
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    ctx.beginPath()
    ctx.moveTo(gLeft + gW * t, gTop)
    ctx.lineTo(bLeft + (bRight - bLeft) * t, bTop)
    ctx.stroke()
  }

  // Back frame stanchions
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)'
  ctx.lineWidth = Math.max(1.5, 1.5 * scaleGoal)
  ctx.beginPath()
  ctx.moveTo(bLeft, bBottom)
  ctx.lineTo(bLeft, bTop)
  ctx.lineTo(bRight, bTop)
  ctx.lineTo(bRight, bBottom)
  ctx.stroke()

  // --- 6. Goalkeeper (inside front frame) ---
  drawGoalkeeper(ctx, vp, state)

  // --- 7. Aiming trajectory preview & reticle (during player aiming) ---
  if (state.phase === 'aiming' && state.turn === 'player_kick') {
    const targetP = project(vp, state.aimX, state.aimY, GOAL_DEPTH_M)
    const arcPeak = 18 - ((state.power - MIN_POWER) / (MAX_POWER - MIN_POWER)) * 11

    // Dotted curved path preview from spot to target
    ctx.save()
    ctx.setLineDash([5, 7])
    ctx.lineWidth = 2.2
    ctx.strokeStyle = isDragging ? 'rgba(250, 204, 21, 0.85)' : 'rgba(255, 255, 255, 0.45)'
    ctx.beginPath()
    const segs = 18
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const pt = sampleBallArc(state.aimX, state.aimY, t, arcPeak)
      const p = project(vp, pt.x, pt.y, pt.z)
      if (i === 0) ctx.moveTo(p.sx, p.sy)
      else ctx.lineTo(p.sx, p.sy)
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()

    // Target reticle color hints accuracy (green inside, amber near post, rose outside)
    const absX = Math.abs(state.aimX)
    const outOfFrame = absX > GOAL_HALF_WIDTH || state.aimY > GOAL_HEIGHT
    const nearFrame =
      !outOfFrame &&
      (Math.abs(absX - GOAL_HALF_WIDTH) < 12 || Math.abs(state.aimY - GOAL_HEIGHT) < 10)
    const reticleColor = outOfFrame ? '#fb7185' : nearFrame ? '#fbbf24' : '#34d399'
    const retRadius = 11 + state.power * 7

    ctx.save()
    ctx.translate(targetP.sx, targetP.sy)
    ctx.strokeStyle = reticleColor
    ctx.lineWidth = isDragging ? 3 : 2.2
    ctx.beginPath()
    ctx.arc(0, 0, retRadius, 0, Math.PI * 2)
    ctx.stroke()

    // Inner dot & crosshair ticks
    ctx.fillStyle = reticleColor
    ctx.beginPath()
    ctx.arc(0, 0, 3, 0, Math.PI * 2)
    ctx.fill()

    const tickIn = retRadius - 5
    const tickOut = retRadius + 6
    ctx.beginPath()
    ctx.moveTo(-tickOut, 0)
    ctx.lineTo(-tickIn, 0)
    ctx.moveTo(tickIn, 0)
    ctx.lineTo(tickOut, 0)
    ctx.moveTo(0, -tickOut)
    ctx.lineTo(0, -tickIn)
    ctx.moveTo(0, tickIn)
    ctx.lineTo(0, tickOut)
    ctx.stroke()
    ctx.restore()
  }

  // --- 8. Front metallic goal posts & crossbar ---
  const postPx = Math.max(4, POST_RADIUS * 2 * scaleGoal)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // Shadow rim
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = postPx + 2.4
  ctx.beginPath()
  ctx.moveTo(gLeft, goalLineY)
  ctx.lineTo(gLeft, gTop)
  ctx.lineTo(gRight, gTop)
  ctx.lineTo(gRight, goalLineY)
  ctx.stroke()

  // Crisp bright white front tube
  ctx.strokeStyle = '#f8fafc'
  ctx.lineWidth = postPx
  ctx.beginPath()
  ctx.moveTo(gLeft, goalLineY)
  ctx.lineTo(gLeft, gTop)
  ctx.lineTo(gRight, gTop)
  ctx.lineTo(gRight, goalLineY)
  ctx.stroke()
  ctx.restore()

  // --- 9. Active or resting soccer ball + shadow + trail ---
  if (state.ball !== null) {
    const b = state.ball

    // Velocity trail ribbon
    if (b.trail.length > 1) {
      for (let i = 1; i < b.trail.length; i++) {
        const p0 = project(vp, b.trail[i - 1].x, b.trail[i - 1].y, b.trail[i - 1].z)
        const p1 = project(vp, b.trail[i].x, b.trail[i].y, b.trail[i].z)
        const frac = i / b.trail.length
        ctx.beginPath()
        ctx.moveTo(p0.sx, p0.sy)
        ctx.lineTo(p1.sx, p1.sy)
        ctx.strokeStyle = `rgba(255, 255, 255, ${frac * 0.48})`
        ctx.lineWidth = Math.max(1.2, BALL_RADIUS * p1.scale * frac * 1.15)
        ctx.lineCap = 'round'
        ctx.stroke()
      }
    }

    // Contact shadow on ground directly underneath ball
    const groundP = project(vp, b.x, 0, b.z)
    const heightFade = clamp(1 - b.y / 120, 0.25, 1)
    ctx.beginPath()
    ctx.ellipse(
      groundP.sx,
      groundP.sy,
      BALL_RADIUS * groundP.scale * 1.05 * heightFade,
      BALL_RADIUS * groundP.scale * 0.4 * heightFade,
      0,
      0,
      Math.PI * 2,
    )
    ctx.fillStyle = `rgba(0,0,0,${0.36 * heightFade})`
    ctx.fill()

    // Draw ball at current 3D position
    const ballP = project(vp, b.x, b.y, b.z)
    drawSoccerBall(ctx, ballP.sx, ballP.sy, Math.max(5.5, BALL_RADIUS * ballP.scale), b.rotation)
  } else {
    // Ball resting on the penalty spot
    const spotGround = project(vp, 0, 0, 0)
    const spotBall = project(vp, 0, BALL_RADIUS * 0.9, 0)
    ctx.beginPath()
    ctx.ellipse(
      spotGround.sx,
      spotGround.sy + 2,
      BALL_RADIUS * spotGround.scale * 1.08,
      BALL_RADIUS * spotGround.scale * 0.4,
      0,
      0,
      Math.PI * 2,
    )
    ctx.fillStyle = 'rgba(0,0,0,0.42)'
    ctx.fill()
    drawSoccerBall(ctx, spotBall.sx, spotBall.sy, Math.max(10, BALL_RADIUS * spotBall.scale), 0)

    // Diegetic power ring around the ball while aiming & holding
    if (state.phase === 'aiming' && state.turn === 'player_kick' && isDragging) {
      const pct = (state.power - MIN_POWER) / (MAX_POWER - MIN_POWER)
      const ringR = Math.max(18, BALL_RADIUS * spotBall.scale + 10)
      ctx.beginPath()
      ctx.arc(spotBall.sx, spotBall.sy, ringR, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'
      ctx.lineWidth = 4
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(spotBall.sx, spotBall.sy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct)
      ctx.strokeStyle = state.power > 0.88 ? '#fb7185' : state.power > 0.65 ? '#fbbf24' : '#34d399'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      ctx.stroke()
    }
  }

  // --- 10. Impact particles ---
  for (const p of particles) {
    const alpha = clamp(p.lifeMs / p.maxLifeMs, 0, 1)
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  ctx.restore()
}

// --- Round indicator dot helper ---

function RoundDot({ record, side }: { record?: ShotRecord; side: 'player' | 'cpu' }) {
  if (!record) {
    return (
      <span
        className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 bg-gray-100/70 dark:bg-gray-800/70 flex items-center justify-center text-[10px] text-gray-400"
        aria-label={`${side} pending`}
      />
    )
  }
  if (record.outcome === 'goal') {
    return (
      <span
        className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm"
        title="GOAL"
      >
        ●
      </span>
    )
  }
  if (record.outcome === 'post') {
    return (
      <span
        className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm"
        title="POST"
      >
        !
      </span>
    )
  }
  return (
    <span
      className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm"
      title={record.outcome.toUpperCase()}
    >
      ×
    </span>
  )
}

export default function PenaltyKickGame() {
  const { language } = useI18n()
  const lang: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[lang]

  const [gameState, setGameState] = useState<PenaltyKickState>(() =>
    createGame({ difficulty: 'normal', mode: 'shootout' }),
  )
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [hoverZone, setHoverZone] = useState<'left' | 'center' | 'right' | null>(null)
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    matches: 0,
    wins: 0,
    losses: 0,
    goalsScored: 0,
    shotsSaved: 0,
    winStreak: 0,
    bestStreak: 0,
  })

  const stateRef = useRef<PenaltyKickState>(gameState)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const soundEnabledRef = useRef(soundEnabled)
  const isDraggingRef = useRef(false)
  const dragStartTimeRef = useRef(0)
  const dragBasePowerRef = useRef(DEFAULT_POWER)
  const hoverZoneRef = useRef<'left' | 'center' | 'right' | null>(null)
  const prevOutcomeKeyRef = useRef<string>('')
  const prevMatchRecordedRef = useRef<boolean>(false)
  const canvasSizeRef = useRef({ width: 760, height: 440 })

  useEffect(() => {
    stateRef.current = gameState
  }, [gameState])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    isDraggingRef.current = isDragging
  }, [isDragging])

  useEffect(() => {
    hoverZoneRef.current = hoverZone
  }, [hoverZone])

  const spawnBurst = useCallback(
    (outcome: ShotOutcome, finalX: number, finalY: number) => {
      const vp = makeViewport(canvasSizeRef.current.width, canvasSizeRef.current.height)
      const pt = project(vp, finalX, finalY, GOAL_DEPTH_M)
      const colors =
        outcome === 'goal'
          ? ['#34d399', '#fde047', '#38bdf8', '#f8fafc']
          : outcome === 'post'
            ? ['#fbbf24', '#fef08a', '#f97316']
            : outcome === 'saved'
              ? ['#38bdf8', '#e0f2fe', '#a7f3d0']
              : ['#cbd5e1', '#94a3b8']
      const count = outcome === 'goal' ? 32 : outcome === 'post' ? 20 : 14
      const next: Particle[] = []
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
        const speed = (outcome === 'goal' ? 95 : 70) + Math.random() * 140
        next.push({
          x: pt.sx,
          y: pt.sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 2.5 + Math.random() * 3.5,
          lifeMs: 650 + Math.random() * 380,
          maxLifeMs: 1030,
          color: colors[i % colors.length],
        })
      }
      particlesRef.current = [...particlesRef.current.slice(-40), ...next]
    },
    [],
  )

  // Observe outcome transitions for SFX, particle bursts, and in-memory session stats.
  useEffect(() => {
    if (gameState.lastShot) {
      const key = `${gameState.playerHistory.length}-${gameState.cpuHistory.length}-${gameState.lastShot.shooter}-${gameState.lastShot.outcome}`
      if (key !== prevOutcomeKeyRef.current) {
        prevOutcomeKeyRef.current = key
        spawnBurst(gameState.lastShot.outcome, gameState.lastShot.finalX, gameState.lastShot.finalY)
        playSfx(audioCtxRef, soundEnabledRef.current, gameState.lastShot.outcome)
      }
    }

    if (gameState.phase === 'finished' && gameState.winner && !prevMatchRecordedRef.current) {
      prevMatchRecordedRef.current = true
      const stats = getMatchStats(gameState)
      const won = gameState.winner === 'player'
      playSfx(audioCtxRef, soundEnabledRef.current, 'whistle')
      setSessionStats((prev) => {
        const nextStreak = won ? prev.winStreak + 1 : 0
        return {
          matches: prev.matches + 1,
          wins: prev.wins + (won ? 1 : 0),
          losses: prev.losses + (won ? 0 : 1),
          goalsScored: prev.goalsScored + stats.playerGoals,
          shotsSaved: prev.shotsSaved + stats.cpuSaved,
          winStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        }
      })
    } else if (gameState.phase !== 'finished') {
      prevMatchRecordedRef.current = false
    }
  }, [gameState, spawnBurst])

  // ResizeObserver for crisp high-DPI canvas sizing
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const updateSize = () => {
      const rect = container.getBoundingClientRect()
      const width = Math.max(300, Math.floor(rect.width))
      const height = Math.max(240, Math.min(480, Math.floor(width * 0.58)))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvasSizeRef.current = { width, height }
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // Main requestAnimationFrame fixed-step loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const dtMs = clamp(now - lastTime, 0, 64)
      lastTime = now

      let current = stateRef.current

      // Smooth hold-to-charge power while dragging beyond 250ms
      if (isDraggingRef.current && current.phase === 'aiming' && current.turn === 'player_kick') {
        const heldMs = now - dragStartTimeRef.current
        if (heldMs > 250) {
          const charge = ((heldMs - 250) / 950) % 2
          const triangle = charge <= 1 ? charge : 2 - charge
          const chargedPower = clamp(
            dragBasePowerRef.current + (MAX_POWER - dragBasePowerRef.current) * triangle * 0.9,
            MIN_POWER,
            MAX_POWER,
          )
          const updated = setAim(current, current.aimX, current.aimY, chargedPower)
          if (updated !== current) {
            current = updated
            stateRef.current = updated
            setGameState(updated)
          }
        }
      }

      // Advance fixed-timestep simulation when active
      if (current.phase === 'saving' || current.phase === 'flying' || current.phase === 'result') {
        accumulator += dtMs
        const steps = Math.floor(accumulator / FIXED_STEP_MS)
        if (steps > 0) {
          accumulator -= steps * FIXED_STEP_MS
          const next = stepGame(current, steps)
          if (next !== current) {
            current = next
            stateRef.current = next
            setGameState(next)
          }
        }
      } else {
        accumulator = 0
      }

      // Advance particles
      if (particlesRef.current.length > 0) {
        const dtS = dtMs / 1000
        particlesRef.current = particlesRef.current
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dtS,
            y: p.y + p.vy * dtS,
            vy: p.vy + 240 * dtS,
            lifeMs: p.lifeMs - dtMs,
          }))
          .filter((p) => p.lifeMs > 0)
      }

      // Draw frame
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const { width, height } = canvasSizeRef.current
          ctx.clearRect(0, 0, width, height)
          drawStadiumScene(
            ctx,
            makeViewport(width, height),
            current,
            particlesRef.current,
            isDraggingRef.current,
            hoverZoneRef.current,
            now,
          )
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [])

  // --- Actions ---

  const firePlayerShot = useCallback(() => {
    const current = stateRef.current
    if (current.phase !== 'aiming' || current.turn !== 'player_kick') return
    playSfx(audioCtxRef, soundEnabledRef.current, 'kick')
    const next = takeShot(current)
    stateRef.current = next
    setGameState(next)
  }, [])

  const triggerPlayerDive = useCallback((targetX: number, targetY: number) => {
    const current = stateRef.current
    if (current.turn !== 'cpu_kick') return
    if (current.phase === 'saving') {
      playSfx(audioCtxRef, soundEnabledRef.current, 'kick')
      const dived = setKeeperDive(current, targetX, targetY)
      const kicked = startCpuShot(dived)
      stateRef.current = kicked
      setGameState(kicked)
    } else if (current.phase === 'flying') {
      const dived = setKeeperDive(current, targetX, targetY)
      stateRef.current = dived
      setGameState(dived)
    }
  }, [])

  const handleRestart = useCallback(() => {
    particlesRef.current = []
    prevOutcomeKeyRef.current = ''
    prevMatchRecordedRef.current = false
    const next = resetMatch(stateRef.current)
    stateRef.current = next
    setGameState(next)
    setIsDragging(false)
  }, [])

  const handleDifficultyChange = useCallback((diff: Difficulty) => {
    particlesRef.current = []
    prevOutcomeKeyRef.current = ''
    prevMatchRecordedRef.current = false
    const base =
      stateRef.current.phase === 'finished' ||
      stateRef.current.phase === 'flying' ||
      stateRef.current.phase === 'result'
        ? createGame({ difficulty: diff, mode: stateRef.current.mode })
        : setDifficulty(stateRef.current, diff)
    stateRef.current = base
    setGameState(base)
  }, [])

  const handleModeChange = useCallback((mode: GameMode) => {
    particlesRef.current = []
    prevOutcomeKeyRef.current = ''
    prevMatchRecordedRef.current = false
    const base =
      stateRef.current.phase === 'flying' || stateRef.current.phase === 'result'
        ? createGame({ difficulty: stateRef.current.difficulty, mode })
        : setMode(stateRef.current, mode)
    stateRef.current = base
    setGameState(base)
  }, [])

  const handleNextKick = useCallback(() => {
    const next = advanceTurn(stateRef.current)
    stateRef.current = next
    setGameState(next)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      const current = stateRef.current

      if (key === 'r') {
        e.preventDefault()
        handleRestart()
        return
      }

      if (current.phase === 'result' && (key === ' ' || key === 'enter')) {
        e.preventDefault()
        handleNextKick()
        return
      }

      if (current.phase === 'saving' && current.turn === 'cpu_kick') {
        if (key === 'arrowleft' || key === 'a') {
          e.preventDefault()
          triggerPlayerDive(-72, 34)
        } else if (key === 'arrowright' || key === 'd') {
          e.preventDefault()
          triggerPlayerDive(72, 34)
        } else if (key === 'arrowdown' || key === 's' || key === ' ') {
          e.preventDefault()
          triggerPlayerDive(0, 32)
        } else if (key === 'arrowup' || key === 'w') {
          e.preventDefault()
          triggerPlayerDive(0, 56)
        }
        return
      }

      if (current.phase === 'aiming' && current.turn === 'player_kick') {
        if (key === 'arrowleft' || key === 'a') {
          e.preventDefault()
          const next = nudgeAim(current, -8, 0)
          stateRef.current = next
          setGameState(next)
        } else if (key === 'arrowright' || key === 'd') {
          e.preventDefault()
          const next = nudgeAim(current, 8, 0)
          stateRef.current = next
          setGameState(next)
        } else if (key === 'arrowup' || key === 'w') {
          e.preventDefault()
          const next = nudgeAim(current, 0, 6)
          stateRef.current = next
          setGameState(next)
        } else if (key === 'arrowdown' || key === 's') {
          e.preventDefault()
          const next = nudgeAim(current, 0, -6)
          stateRef.current = next
          setGameState(next)
        } else if (key === 'q') {
          e.preventDefault()
          const next = nudgeAim(current, 0, 0, -0.06)
          stateRef.current = next
          setGameState(next)
        } else if (key === 'e') {
          e.preventDefault()
          const next = nudgeAim(current, 0, 0, 0.06)
          stateRef.current = next
          setGameState(next)
        } else if (key === ' ' || key === 'enter') {
          e.preventDefault()
          firePlayerShot()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [firePlayerShot, handleNextKick, handleRestart, triggerPlayerDive])

  // Pointer handlers on canvas
  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    const vp = makeViewport(canvasSizeRef.current.width, canvasSizeRef.current.height)
    return { sx, sy, vp }
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const { sx, sy, vp } = getCanvasPoint(e)
    const goalPt = screenToGoal(vp, sx, sy)
    const current = stateRef.current

    if (current.phase === 'result') {
      handleNextKick()
      return
    }

    if (current.turn === 'cpu_kick' && (current.phase === 'saving' || current.phase === 'flying')) {
      triggerPlayerDive(goalPt.x, clamp(goalPt.y, 18, 62))
      return
    }

    if (current.phase === 'aiming' && current.turn === 'player_kick') {
      dragStartTimeRef.current = performance.now()
      dragBasePowerRef.current = current.power
      setIsDragging(true)
      isDraggingRef.current = true
      const next = setAim(current, goalPt.x, goalPt.y)
      stateRef.current = next
      setGameState(next)
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const { sx, sy, vp } = getCanvasPoint(e)
    const goalPt = screenToGoal(vp, sx, sy)
    const current = stateRef.current

    if (current.turn === 'cpu_kick' && current.phase === 'saving') {
      const zone: 'left' | 'center' | 'right' =
        goalPt.x < -GOAL_HALF_WIDTH / 3 ? 'left' : goalPt.x > GOAL_HALF_WIDTH / 3 ? 'right' : 'center'
      setHoverZone(zone)
      return
    }

    if (hoverZoneRef.current !== null) setHoverZone(null)

    if (isDraggingRef.current && current.phase === 'aiming' && current.turn === 'player_kick') {
      const next = setAim(current, goalPt.x, goalPt.y)
      stateRef.current = next
      setGameState(next)
    }
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (isDraggingRef.current) {
      setIsDragging(false)
      isDraggingRef.current = false
      if (stateRef.current.phase === 'aiming' && stateRef.current.turn === 'player_kick') {
        firePlayerShot()
      }
    }
  }

  const handlePointerCancel = () => {
    setIsDragging(false)
    isDraggingRef.current = false
    setHoverZone(null)
  }

  // Computed display values
  const stats = useMemo(() => getMatchStats(gameState), [gameState])
  const roundDots = Math.max(
    STANDARD_ROUNDS,
    gameState.playerHistory.length,
    gameState.cpuHistory.length,
  )
  const powerPct = Math.round(gameState.power * 100)
  const accuracyPct =
    gameState.playerHistory.length > 0
      ? Math.round((stats.playerGoals / gameState.playerHistory.length) * 100)
      : 0

  const resultMeta = useMemo(() => {
    const rec = gameState.lastShot
    if (!rec) return null
    let headline = c.outcomeGoal
    let colorClass = 'text-emerald-300 border-emerald-400/50 bg-emerald-950/80'
    let sub = ''

    if (rec.outcome === 'goal') {
      headline = c.outcomeGoal
      colorClass =
        rec.shooter === 'player'
          ? 'text-emerald-300 border-emerald-400/60 bg-emerald-950/85'
          : 'text-rose-200 border-rose-400/60 bg-rose-950/85'
      sub = rec.shooter === 'player' ? c.youScored : c.aiScored
    } else if (rec.outcome === 'saved') {
      headline = c.outcomeSaved
      colorClass =
        rec.shooter === 'cpu'
          ? 'text-sky-200 border-sky-400/60 bg-sky-950/85'
          : 'text-rose-200 border-rose-400/60 bg-rose-950/85'
      sub = rec.shooter === 'cpu' ? c.aiSavedByYou : c.youMissed
    } else if (rec.outcome === 'post') {
      headline = c.outcomePost
      colorClass = 'text-amber-200 border-amber-400/60 bg-amber-950/85'
      sub =
        rec.postHitPart === 'left'
          ? c.postLeft
          : rec.postHitPart === 'right'
            ? c.postRight
            : c.postCrossbar
    } else {
      headline = c.outcomeMiss
      colorClass = 'text-slate-200 border-slate-400/50 bg-slate-900/85'
      sub = rec.shooter === 'cpu' ? c.aiMissed : c.youMissed
    }

    return { headline, colorClass, sub }
  }, [gameState.lastShot, c])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-5xl mx-auto">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>{c.privacyBadge}</span>
          </div>
          <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80">{c.privacyNote}</p>
        </div>

        {/* Scoreboard & Round Tracker Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Player Score + Dots */}
            <div className="flex items-center gap-3 min-w-[180px]">
              <div className="flex flex-col items-start">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {c.youLabel}
                </span>
                <div className="flex items-center gap-1 mt-1">
                  {Array.from({ length: roundDots }).map((_, i) => (
                    <RoundDot key={`p-${i}`} record={gameState.playerHistory[i]} side="player" />
                  ))}
                </div>
              </div>
              <span className="text-3xl font-extrabold tabular-nums text-gray-900 dark:text-white ml-2">
                {gameState.playerScore}
              </span>
            </div>

            {/* Center Round Badge */}
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200">
                <Goal className="w-3.5 h-3.5 text-emerald-500" />
                <span>{c.roundLabel.replace('{n}', String(gameState.round))}</span>
              </div>
              {gameState.isSuddenDeath && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                  {c.suddenDeathBadge}
                </span>
              )}
            </div>

            {/* AI Score + Dots */}
            <div className="flex items-center gap-3 min-w-[180px] justify-end">
              <span className="text-3xl font-extrabold tabular-nums text-gray-900 dark:text-white mr-2">
                {gameState.cpuScore}
              </span>
              <div className="flex flex-col items-end">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {c.aiLabel}
                </span>
                <div className="flex items-center gap-1 mt-1">
                  {Array.from({ length: roundDots }).map((_, i) => (
                    <RoundDot key={`c-${i}`} record={gameState.cpuHistory[i]} side="cpu" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Game Canvas + Overlays */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-slate-950 overflow-hidden shadow-lg">
          {/* Top toolbar inside card */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 font-medium">{c.modeLabel}:</span>
              {(['shootout', 'striker'] as GameMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeChange(m)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    gameState.mode === m
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {m === 'shootout' ? c.modeShootout : c.modeStriker}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 font-medium">{c.difficultyLabel}:</span>
              {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDifficultyChange(d)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    gameState.difficulty === d
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {d === 'easy' ? c.diffEasy : d === 'normal' ? c.diffNormal : c.diffHard}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{soundEnabled ? c.soundOn : c.soundOff}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{c.restartBtn}</span>
              </button>
            </div>
          </div>

          {/* Canvas wrapper */}
          <div ref={containerRef} className="relative w-full select-none touch-none">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              className="block w-full cursor-crosshair"
            />

            {/* Top turn prompt banner */}
            {(gameState.phase === 'aiming' || gameState.phase === 'saving') && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5 text-center px-4 py-1.5 rounded-full bg-slate-950/75 border border-white/15 backdrop-blur-sm">
                <div
                  className={`flex items-center gap-1.5 text-sm font-bold ${
                    gameState.phase === 'saving' ? 'text-sky-300' : 'text-emerald-300'
                  }`}
                >
                  {gameState.phase === 'saving' ? (
                    <Shield className="w-4 h-4" />
                  ) : (
                    <Crosshair className="w-4 h-4" />
                  )}
                  <span>{gameState.phase === 'saving' ? c.turnSaveBanner : c.turnKickBanner}</span>
                </div>
                <span className="text-[11px] text-slate-300 whitespace-nowrap hidden sm:inline">
                  {gameState.phase === 'saving' ? c.turnSaveHint : c.turnKickHint}
                </span>
              </div>
            )}

            {/* Shot outcome toast */}
            {gameState.phase === 'result' && resultMeta && (
              <div className="absolute inset-x-0 top-10 flex justify-center pointer-events-none px-4">
                <div
                  className={`flex flex-col items-center px-6 py-2.5 rounded-2xl border backdrop-blur-md shadow-xl ${resultMeta.colorClass}`}
                >
                  <div className="flex items-center gap-2 text-2xl sm:text-3xl font-black tracking-wide">
                    {gameState.lastShot?.outcome === 'goal' && <Sparkles className="w-6 h-6" />}
                    <span>{resultMeta.headline}</span>
                  </div>
                  <span className="text-xs font-medium opacity-90 mt-0.5">{resultMeta.sub}</span>
                </div>
              </div>
            )}

            {/* Match Finished Overlay */}
            {gameState.phase === 'finished' && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-6 text-center text-white shadow-2xl">
                  <div
                    className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                      gameState.winner === 'player'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                    }`}
                  >
                    <Trophy className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl font-extrabold">
                    {gameState.winner === 'player' ? c.matchWonTitle : c.matchLostTitle}
                  </h2>
                  <p className="text-xs uppercase tracking-widest text-slate-400 mt-2">
                    {c.finalScoreLabel}
                  </p>
                  <p className="text-4xl font-black tabular-nums mt-1">
                    <span className="text-sky-400">{gameState.playerScore}</span>
                    <span className="mx-2 text-slate-500">-</span>
                    <span className="text-rose-400">{gameState.cpuScore}</span>
                  </p>

                  <div className="grid grid-cols-5 gap-2 mt-5 text-xs">
                    <div className="rounded-lg bg-slate-800/90 p-2">
                      <div className="text-slate-400">{c.statsGoals}</div>
                      <div className="text-lg font-bold text-emerald-400">{stats.playerGoals}</div>
                    </div>
                    <div className="rounded-lg bg-slate-800/90 p-2">
                      <div className="text-slate-400">{c.statsSaved}</div>
                      <div className="text-lg font-bold text-sky-400">{stats.playerSaved}</div>
                    </div>
                    <div className="rounded-lg bg-slate-800/90 p-2">
                      <div className="text-slate-400">{c.statsPost}</div>
                      <div className="text-lg font-bold text-amber-400">{stats.playerPost}</div>
                    </div>
                    <div className="rounded-lg bg-slate-800/90 p-2">
                      <div className="text-slate-400">{c.statsMissed}</div>
                      <div className="text-lg font-bold text-rose-400">{stats.playerMissed}</div>
                    </div>
                    <div className="rounded-lg bg-slate-800/90 p-2">
                      <div className="text-slate-400">{c.statsAccuracy}</div>
                      <div className="text-lg font-bold text-white">{accuracyPct}%</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{c.rematchBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-slate-900 border-t border-slate-800 text-sm">
            {gameState.turn === 'cpu_kick' && gameState.phase === 'saving' ? (
              <div className="flex flex-wrap items-center gap-2 w-full justify-center">
                <button
                  type="button"
                  onClick={() => triggerPlayerDive(-72, 34)}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold transition-colors"
                >
                  ← {c.diveLeftBtn}
                </button>
                <button
                  type="button"
                  onClick={() => triggerPlayerDive(0, 32)}
                  className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition-colors"
                >
                  ↓ {c.diveCenterBtn}
                </button>
                <button
                  type="button"
                  onClick={() => triggerPlayerDive(72, 34)}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold transition-colors"
                >
                  {c.diveRightBtn} →
                </button>
              </div>
            ) : (
              <>
                {/* Shot Power Control */}
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
                  <div className="flex items-center gap-1.5 text-slate-300 font-medium text-xs whitespace-nowrap">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{c.powerLabel}:</span>
                    <span
                      className={`font-bold tabular-nums ${
                        gameState.power > 0.88
                          ? 'text-rose-400'
                          : gameState.power > 0.65
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {powerPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.round(MIN_POWER * 100)}
                    max={Math.round(MAX_POWER * 100)}
                    value={powerPct}
                    disabled={gameState.phase !== 'aiming'}
                    onChange={(e) => {
                      const nextP = Number(e.target.value) / 100
                      const next = setAim(stateRef.current, stateRef.current.aimX, stateRef.current.aimY, nextP)
                      stateRef.current = next
                      setGameState(next)
                    }}
                    className="flex-1 max-w-[180px] accent-emerald-500"
                    aria-label={c.powerLabel}
                  />
                  <div className="flex items-center gap-1">
                    {[
                      { label: c.powerSoft, val: 0.48 },
                      { label: c.powerNormal, val: 0.72 },
                      { label: c.powerHard, val: 0.94 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        disabled={gameState.phase !== 'aiming'}
                        onClick={() => {
                          const next = setAim(
                            stateRef.current,
                            stateRef.current.aimX,
                            stateRef.current.aimY,
                            preset.val,
                          )
                          stateRef.current = next
                          setGameState(next)
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] text-slate-200 transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shoot / Next action button */}
                <div className="flex items-center gap-2">
                  {gameState.phase === 'result' ? (
                    <button
                      type="button"
                      onClick={handleNextKick}
                      className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition-colors"
                    >
                      {c.nextKickBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={gameState.phase !== 'aiming'}
                      onClick={firePlayerShot}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold transition-colors"
                    >
                      <Goal className="w-4 h-4" />
                      <span>{c.shootBtn}</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Session Stats & Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* In-memory session stats */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5 mb-3">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>{c.sessionTitle}</span>
            </h3>
            <div className="grid grid-cols-5 gap-2 text-center">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.sessionMatches}</div>
                <div className="text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                  {sessionStats.matches}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.sessionWinLoss}</div>
                <div className="text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                  {sessionStats.wins}/{sessionStats.losses}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.sessionGoals}</div>
                <div className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {sessionStats.goalsScored}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.sessionSaves}</div>
                <div className="text-lg font-bold tabular-nums text-sky-600 dark:text-sky-400">
                  {sessionStats.shotsSaved}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.sessionBestStreak}</div>
                <div className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {sessionStats.bestStreak}
                </div>
              </div>
            </div>
          </div>

          {/* Controls & Rules Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-2.5 text-xs text-gray-600 dark:text-gray-300">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Info className="w-4 h-4 text-sky-500" />
              <span>{c.controlsTitle}</span>
            </h3>
            <p className="leading-relaxed">{c.controlsBody}</p>
            <h4 className="text-xs font-bold text-gray-800 dark:text-gray-100 mt-1">{c.guideTitle}</h4>
            <ul className="list-disc pl-4 space-y-1 leading-relaxed">
              {c.guideBullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
