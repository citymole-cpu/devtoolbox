import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Award,
  Gauge,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BASE_SPEED,
  FIXED_STEP_MS,
  GROUND_Y,
  MAX_STEP_MS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createGame,
  getObstacleRect,
  restartGame,
  setDuck,
  startGame,
  startJump,
  stepGame,
  togglePause,
  type EndlessRunnerState,
  type Obstacle,
  type RunnerEvent,
  type SupportedLocale,
} from '../../lib/endlessRunner'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface FloatingText {
  x: number
  y: number
  vy: number
  life: number
  maxLife: number
  text: string
  color: string
}

interface RunnerCopy {
  privacyBadge: string
  privacyNote: string
  distanceLabel: string
  bestLabel: string
  speedLabel: string
  dodgedLabel: string
  runsLabel: string
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  jumpBtn: string
  duckBtn: string
  readyTitle: string
  readyHint: string
  pausedTitle: string
  pausedHint: string
  lostTitle: string
  lostDesc: (distance: number, dodged: number) => string
  newBestBadge: string
  milestoneBanner: (meters: number) => string
  controlsTitle: string
  controls: { key: string; desc: string }[]
  tipsTitle: string
  tips: string[]
  canvasAria: (distance: number, speedMult: string, status: string) => string
  touchHint: string
  statusText: Record<EndlessRunnerState['status'], string>
}

const COPY: Record<SupportedLocale, RunnerCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '角色物理、障碍生成与碰撞检测全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最佳距离与尝试次数仅保留在当前页面内存中，刷新即重置。',
    distanceLabel: '当前距离',
    bestLabel: '本页最佳',
    speedLabel: '当前速度',
    dodgedLabel: '越过障碍',
    runsLabel: '挑战次数',
    startBtn: '开始奔跑',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    jumpBtn: '跳跃',
    duckBtn: '下蹲',
    readyTitle: '准备起跑',
    readyHint: '按空格 / ↑ 或轻点画布起跳开始，↓ 下蹲躲避低空滑翔障碍',
    pausedTitle: '已暂停',
    pausedHint: '按 P / Esc 或点击继续恢复奔跑',
    lostTitle: '撞到障碍啦',
    lostDesc: (distance, dodged) => `本次奔跑 ${distance} m，成功越过 ${dodged} 个障碍。`,
    newBestBadge: '新纪录！',
    milestoneBanner: (meters) => `${meters}m 达成！`,
    controlsTitle: '操作方式',
    controls: [
      { key: 'Space / ↑ / W', desc: '跳跃（准备或结束时直接开始）' },
      { key: '↓ / S', desc: '按住下蹲（空中按住可加速下落）' },
      { key: 'P / Esc', desc: '暂停 / 继续' },
      { key: 'R', desc: '立即重新开始' },
      { key: '触屏', desc: '轻点画布跳跃，下滑画布下蹲' },
    ],
    tipsTitle: '玩法提示',
    tips: [
      '速度会随奔跑距离平滑递增，障碍间距经过物理保底计算，确保每组都可安全通过。',
      '遇到地面矮障、高柱或双联障碍请及时起跳；遇到 20m 后出现的低空滑翔机请下蹲穿过。',
      '起跳后在空中按住下蹲可快速落地，方便应对紧接着的下一组障碍。',
      '所有战绩仅保存在当前页面内存，关闭或刷新页面后会自动清空。',
    ],
    canvasAria: (distance, speedMult, status) =>
      `跑酷游戏画布，当前状态：${status}，距离 ${distance} 米，速度 ${speedMult} 倍`,
    touchHint: '支持点击下方按钮或直接在画布上轻点跳跃 / 下滑下蹲',
    statusText: {
      ready: '准备就绪',
      playing: '奔跑中',
      paused: '已暂停',
      lost: '已结束',
    },
  },
  'en-US': {
    privacyBadge: 'Client-Side · Zero Upload · No Persistence',
    privacyNote:
      'Physics, obstacle spawning, and collision checks all run locally in browser memory with zero network requests and zero localStorage writes. Your best distance and run count exist only in this page session.',
    distanceLabel: 'Distance',
    bestLabel: 'Session Best',
    speedLabel: 'Speed',
    dodgedLabel: 'Dodged',
    runsLabel: 'Runs',
    startBtn: 'Start Run',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Run Again',
    jumpBtn: 'Jump',
    duckBtn: 'Duck',
    readyTitle: 'Ready to Run',
    readyHint: 'Press Space / ↑ or tap the canvas to jump & start. Hold ↓ to duck under gliders.',
    pausedTitle: 'Paused',
    pausedHint: 'Press P / Esc or click Resume to continue running',
    lostTitle: 'Game Over',
    lostDesc: (distance, dodged) => `You ran ${distance} m and cleared ${dodged} obstacle${dodged === 1 ? '' : 's'}.`,
    newBestBadge: 'New Best!',
    milestoneBanner: (meters) => `${meters}m!`,
    controlsTitle: 'Controls',
    controls: [
      { key: 'Space / ↑ / W', desc: 'Jump (also starts or retries immediately)' },
      { key: '↓ / S', desc: 'Hold to duck (fast-falls while airborne)' },
      { key: 'P / Esc', desc: 'Pause / Resume' },
      { key: 'R', desc: 'Instant restart' },
      { key: 'Touch', desc: 'Tap canvas to jump, swipe down to duck' },
    ],
    tipsTitle: 'Tips',
    tips: [
      'Running speed ramps up smoothly with distance, while minimum obstacle gaps scale safely so every sequence stays passable.',
      'Jump over low barriers, tall monoliths, and double crates; duck underneath low-flying gliders that unlock at 20m.',
      'Holding duck in mid-air triggers a fast-fall drop so you can recover quickly for the next obstacle.',
      'Session stats stay strictly in memory and reset whenever you refresh or close this tab.',
    ],
    canvasAria: (distance, speedMult, status) =>
      `Endless runner game canvas, status: ${status}, distance ${distance} meters, speed ${speedMult}x`,
    touchHint: 'Tap the buttons below or tap/swipe down directly on the canvas',
    statusText: {
      ready: 'Ready',
      playing: 'Running',
      paused: 'Paused',
      lost: 'Game Over',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル · 送信なし · 保存なし',
    privacyNote:
      '物理演算・障害物生成・当たり判定はすべてブラウザメモリ内で完結します。通信や localStorage への書き込みは一切なく、自己ベストと挑戦回数はこのページを閉じるとリセットされます。',
    distanceLabel: '走行距離',
    bestLabel: 'このページの最高',
    speedLabel: '速度',
    dodgedLabel: '回避数',
    runsLabel: '挑戦回数',
    startBtn: 'スタート',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度',
    jumpBtn: 'ジャンプ',
    duckBtn: 'しゃがむ',
    readyTitle: 'スタート準備完了',
    readyHint: 'スペース / ↑ またはキャンバスをタップして開始。↓ で低空障害物を回避します。',
    pausedTitle: '一時停止中',
    pausedHint: 'P / Esc または再開ボタンで復帰します',
    lostTitle: 'ゲームオーバー',
    lostDesc: (distance, dodged) => `走行距離 ${distance} m、障害物を ${dodged} 個回避しました。`,
    newBestBadge: '新記録！',
    milestoneBanner: (meters) => `${meters}m 達成！`,
    controlsTitle: '操作方法',
    controls: [
      { key: 'Space / ↑ / W', desc: 'ジャンプ（待機・終了時は即スタート）' },
      { key: '↓ / S', desc: '長押しでしゃがむ（空中では高速落下）' },
      { key: 'P / Esc', desc: '一時停止 / 再開' },
      { key: 'R', desc: '即やり直し' },
      { key: 'タッチ操作', desc: 'タップでジャンプ、下スワイプでしゃがむ' },
    ],
    tipsTitle: 'プレイのコツ',
    tips: [
      '距離に応じてスピードが徐々に上昇しますが、障害物同士の最小間隔は物理的に突破可能な幅を保っています。',
      '低い障害物・高い柱・2連ブロックはジャンプで飛び越え、20m 以降に現れる飛行体はしゃがんでくぐりましょう。',
      '空中でしゃがむと高速着地できるため、連続する障害物にも対応しやすくなります。',
      '記録はこのページのメモリ内のみに保持され、リロードで初期化されます。',
    ],
    canvasAria: (distance, speedMult, status) =>
      `エンドレスランナーのゲームキャンバス、状態：${status}、距離 ${distance} メートル、速度 ${speedMult} 倍`,
    touchHint: '下のボタン、またはキャンバス上でのタップ／下スワイプで操作できます',
    statusText: {
      ready: '待機中',
      playing: '走行中',
      paused: '一時停止',
      lost: '終了',
    },
  },
}

interface Palette {
  skyTop: string
  skyMid: string
  skyBottom: string
  sunColor: string
  sunHalo: string
  farMountain: string
  midHill: string
  groundTop: string
  groundFill: string
  groundAccent: string
  cloudColor: string
  starAlpha: number
  isDark: boolean
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t)
}

function lerpHex(c1: string, c2: string, t: number): string {
  const n1 = parseInt(c1.slice(1), 16)
  const n2 = parseInt(c2.slice(1), 16)
  const r = lerpChannel((n1 >> 16) & 255, (n2 >> 16) & 255, t)
  const g = lerpChannel((n1 >> 8) & 255, (n2 >> 8) & 255, t)
  const b = lerpChannel(n1 & 255, n2 & 255, t)
  return `rgb(${r}, ${g}, ${b})`
}

const SKY_PHASES: Palette[] = [
  // Bright morning sky
  {
    skyTop: '#38bdf8',
    skyMid: '#bae6fd',
    skyBottom: '#f0f9ff',
    sunColor: '#fde047',
    sunHalo: 'rgba(253, 224, 71, 0.28)',
    farMountain: '#93c5fd',
    midHill: '#60a5fa',
    groundTop: '#0f766e',
    groundFill: '#e2e8f0',
    groundAccent: '#94a3b8',
    cloudColor: 'rgba(255,255,255,0.88)',
    starAlpha: 0,
    isDark: false,
  },
  // Golden sunset
  {
    skyTop: '#4f46e5',
    skyMid: '#f97316',
    skyBottom: '#fed7aa',
    sunColor: '#fef08a',
    sunHalo: 'rgba(251, 146, 60, 0.36)',
    farMountain: '#9a3412',
    midHill: '#7c2d12',
    groundTop: '#ea580c',
    groundFill: '#fde68a',
    groundAccent: '#d97706',
    cloudColor: 'rgba(255,237,213,0.78)',
    starAlpha: 0.2,
    isDark: false,
  },
  // Twilight dusk / night
  {
    skyTop: '#0f172a',
    skyMid: '#1e1b4b',
    skyBottom: '#312e81',
    sunColor: '#e2e8f0',
    sunHalo: 'rgba(199, 210, 254, 0.25)',
    farMountain: '#1e293b',
    midHill: '#334155',
    groundTop: '#6366f1',
    groundFill: '#0f172a',
    groundAccent: '#475569',
    cloudColor: 'rgba(148,163,184,0.22)',
    starAlpha: 0.9,
    isDark: true,
  },
]

function getSkyPalette(distanceMeters: number): Palette {
  const cycle = (distanceMeters / 160) % SKY_PHASES.length
  const i = Math.floor(cycle)
  const j = (i + 1) % SKY_PHASES.length
  const rawT = cycle - i
  // Smooth hold on each phase before transitioning
  const t = rawT < 0.65 ? 0 : (rawT - 0.65) / 0.35
  const a = SKY_PHASES[i]
  const b = SKY_PHASES[j]
  return {
    skyTop: lerpHex(a.skyTop, b.skyTop, t),
    skyMid: lerpHex(a.skyMid, b.skyMid, t),
    skyBottom: lerpHex(a.skyBottom, b.skyBottom, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunHalo: t < 0.5 ? a.sunHalo : b.sunHalo,
    farMountain: lerpHex(a.farMountain, b.farMountain, t),
    midHill: lerpHex(a.midHill, b.midHill, t),
    groundTop: lerpHex(a.groundTop, b.groundTop, t),
    groundFill: lerpHex(a.groundFill, b.groundFill, t),
    groundAccent: lerpHex(a.groundAccent, b.groundAccent, t),
    cloudColor: t < 0.5 ? a.cloudColor : b.cloudColor,
    starAlpha: a.starAlpha + (b.starAlpha - a.starAlpha) * t,
    isDark: t < 0.5 ? a.isDark : b.isDark,
  }
}

const STARS = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 97 + 31) % WORLD_WIDTH,
  y: ((i * 53 + 17) % 130) + 12,
  r: (i % 3) * 0.55 + 0.8,
}))

const CLOUDS = [
  { x: 110, y: 54, s: 1.0 },
  { x: 340, y: 82, s: 0.78 },
  { x: 590, y: 46, s: 1.15 },
  { x: 760, y: 92, s: 0.85 },
]

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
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

function drawMountainLayer(
  ctx: CanvasRenderingContext2D,
  offset: number,
  baseY: number,
  peakWidth: number,
  amplitude: number,
  color: string,
  seed: number
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, baseY)
  const startIdx = Math.floor(offset / peakWidth) - 1
  const endIdx = startIdx + Math.ceil(WORLD_WIDTH / peakWidth) + 3
  for (let i = startIdx; i <= endIdx; i++) {
    const px = i * peakWidth - offset
    const h = amplitude * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + seed)))
    ctx.lineTo(px, baseY - h)
    ctx.lineTo(px + peakWidth * 0.5, baseY - h * 0.25)
  }
  ctx.lineTo(WORLD_WIDTH, baseY)
  ctx.closePath()
  ctx.fill()
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, 14 * s, 0, Math.PI * 2)
  ctx.arc(x + 16 * s, y - 6 * s, 18 * s, 0, Math.PI * 2)
  ctx.arc(x + 36 * s, y - 2 * s, 14 * s, 0, Math.PI * 2)
  ctx.arc(x + 48 * s, y + 4 * s, 10 * s, 0, Math.PI * 2)
  ctx.fill()
}

function drawRunner(
  ctx: CanvasRenderingContext2D,
  state: EndlessRunnerState,
  elapsedSec: number
) {
  const ducked = state.playerY <= 0 && state.isDucking
  const crashed = state.status === 'lost'
  const airborne = state.playerY > 0
  const stride = Math.sin(state.scrollPx * 0.085)
  const footY = state.groundY - state.playerY

  // Ground shadow scales with height
  const shadowScale = Math.max(0.32, 1 - state.playerY / 145)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)'
  ctx.beginPath()
  ctx.ellipse(
    state.playerX + (ducked ? 24 : 18),
    state.groundY + 3,
    (ducked ? 24 : 18) * shadowScale,
    4.5 * shadowScale,
    0,
    0,
    Math.PI * 2
  )
  ctx.fill()

  ctx.save()

  if (ducked) {
    // Low sleek sliding/ducking posture inside [x, x+48] x [footY-30, footY]
    const bx = state.playerX
    const by = footY - 30

    // Flowing scarf
    const scarfWave = Math.sin(elapsedSec * 22) * 3.5
    ctx.strokeStyle = '#f43f5e'
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(bx + 26, by + 11)
    ctx.quadraticCurveTo(bx + 10, by + 10 + scarfWave, bx - 6, by + 13 - scarfWave * 0.6)
    ctx.stroke()

    // Extended legs
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(bx + 20, by + 20)
    ctx.lineTo(bx + 6, by + 26)
    ctx.moveTo(bx + 24, by + 21)
    ctx.lineTo(bx + 14, by + 27)
    ctx.stroke()

    // Torso tucked flat
    ctx.fillStyle = '#2563eb'
    drawRoundedRect(ctx, bx + 14, by + 8, 22, 14, 6)
    ctx.fill()

    // Head forward
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(bx + 39, by + 10, 9.5, 0, Math.PI * 2)
    ctx.fill()

    // Visor / eye
    ctx.fillStyle = '#38bdf8'
    drawRoundedRect(ctx, bx + 38, by + 6.5, 9, 4.5, 2)
    ctx.fill()
  } else {
    // Standing / running / jumping posture inside [x, x+36] x [footY-56, footY]
    const cx = state.playerX + 18
    const bob = airborne ? -2 : Math.abs(stride) * 2.5
    const lean = crashed ? -0.2 : airborne ? 0.16 : 0.12

    ctx.translate(cx, footY - 26 - bob)
    ctx.rotate(lean)

    // Flowing scarf trailing behind neck
    const scarfWave = Math.sin(elapsedSec * 18) * 4
    ctx.strokeStyle = '#f43f5e'
    ctx.lineWidth = 4.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-2, -13)
    ctx.quadraticCurveTo(-16, -12 + scarfWave, -30, -8 - scarfWave * 0.5)
    ctx.stroke()

    // Legs
    const legSwing = airborne ? 0.65 : crashed ? 0.35 : stride * 0.85
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'

    // Back leg
    ctx.beginPath()
    ctx.moveTo(-1, 6)
    ctx.lineTo(-Math.sin(legSwing) * 12, 16)
    ctx.lineTo(-Math.sin(legSwing) * 14 - 4, 24)
    ctx.stroke()

    // Front leg
    ctx.beginPath()
    ctx.moveTo(2, 6)
    ctx.lineTo(Math.sin(legSwing) * 13, 16)
    ctx.lineTo(Math.sin(legSwing) * 16 + 3, 24)
    ctx.stroke()

    // Shoes highlight
    ctx.fillStyle = '#38bdf8'
    ctx.beginPath()
    ctx.arc(-Math.sin(legSwing) * 14 - 3, 24, 3.2, 0, Math.PI * 2)
    ctx.arc(Math.sin(legSwing) * 16 + 4, 24, 3.2, 0, Math.PI * 2)
    ctx.fill()

    // Back arm
    ctx.strokeStyle = '#1e40af'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(Math.sin(legSwing) * 10, 1)
    ctx.stroke()

    // Torso
    ctx.fillStyle = '#2563eb'
    drawRoundedRect(ctx, -9, -15, 18, 24, 6)
    ctx.fill()
    // Chest stripe
    ctx.fillStyle = '#93c5fd'
    ctx.fillRect(-3, -12, 6, 17)

    // Front arm
    ctx.strokeStyle = '#1d4ed8'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.moveTo(1, -10)
    ctx.lineTo(-Math.sin(legSwing) * 10 + 4, 0)
    ctx.stroke()

    // Head
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(2, -23, 10, 0, Math.PI * 2)
    ctx.fill()

    // Visor / eyes
    if (crashed) {
      ctx.strokeStyle = '#fb7185'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(4, -26)
      ctx.lineTo(9, -21)
      ctx.moveTo(9, -26)
      ctx.lineTo(4, -21)
      ctx.stroke()
    } else {
      ctx.fillStyle = '#38bdf8'
      drawRoundedRect(ctx, 2, -26.5, 9.5, 4.8, 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  groundY: number,
  elapsedSec: number,
  isDarkSky: boolean
) {
  const rect = getObstacleRect(obs, groundY)

  if (obs.kind === 'overhead') {
    const flap = Math.sin(elapsedSec * 14 + obs.phase) * 7
    const cx = rect.x + rect.width / 2
    const cy = rect.y + rect.height / 2

    // Subtle clearance guideline directly beneath drone to signal duck-under
    ctx.save()
    ctx.strokeStyle = isDarkSky ? 'rgba(248, 113, 113, 0.35)' : 'rgba(220, 38, 38, 0.25)'
    ctx.setLineDash([4, 4])
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(rect.x + 2, rect.y + rect.height + 2)
    ctx.lineTo(rect.x + rect.width - 2, rect.y + rect.height + 2)
    ctx.stroke()
    ctx.restore()

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)'
    ctx.beginPath()
    ctx.ellipse(cx, groundY + 2, 18, 3, 0, 0, Math.PI * 2)
    ctx.fill()

    // Flapping wings
    ctx.fillStyle = '#be123c'
    ctx.beginPath()
    ctx.moveTo(cx - 4, cy)
    ctx.lineTo(cx + 16, cy - 14 + flap)
    ctx.lineTo(cx + 22, cy - 4 + flap * 0.5)
    ctx.closePath()
    ctx.fill()

    // Body hull
    ctx.fillStyle = '#e11d48'
    drawRoundedRect(ctx, rect.x + 4, rect.y + 6, rect.width - 8, rect.height - 12, 8)
    ctx.fill()

    // Nose beak pointing left toward player
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.moveTo(rect.x - 3, cy + 1)
    ctx.lineTo(rect.x + 8, cy - 4)
    ctx.lineTo(rect.x + 8, cy + 6)
    ctx.closePath()
    ctx.fill()

    // Glowing eye
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(rect.x + 14, cy - 1, 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(rect.x + 13, cy - 1, 1.6, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // Ground barriers (low / tall / double)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)'
  ctx.beginPath()
  ctx.ellipse(rect.x + rect.width / 2, groundY + 2, rect.width * 0.48, 3.5, 0, 0, Math.PI * 2)
  ctx.fill()

  if (obs.kind === 'low') {
    ctx.fillStyle = '#059669'
    drawRoundedRect(ctx, rect.x + 6, rect.y, rect.width - 12, rect.height, 6)
    ctx.fill()
    // Side arms
    drawRoundedRect(ctx, rect.x, rect.y + 12, 9, 14, 4)
    ctx.fill()
    drawRoundedRect(ctx, rect.x + rect.width - 9, rect.y + 8, 9, 14, 4)
    ctx.fill()
    // Highlight stripe
    ctx.fillStyle = '#34d399'
    ctx.fillRect(rect.x + 10, rect.y + 6, 4, rect.height - 10)
  } else if (obs.kind === 'tall') {
    ctx.fillStyle = '#0f766e'
    drawRoundedRect(ctx, rect.x + 5, rect.y, rect.width - 10, rect.height, 7)
    ctx.fill()
    // Warning chevron bands
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(rect.x + 5, rect.y + 10, rect.width - 10, 6)
    ctx.fillRect(rect.x + 5, rect.y + 24, rect.width - 10, 6)
    // Cap highlight
    ctx.fillStyle = '#2dd4bf'
    drawRoundedRect(ctx, rect.x + 2, rect.y, rect.width - 4, 7, 3)
    ctx.fill()
  } else {
    // double barrier
    const halfW = 24
    ctx.fillStyle = '#d97706'
    drawRoundedRect(ctx, rect.x, rect.y + 6, halfW, rect.height - 6, 5)
    ctx.fill()
    ctx.fillStyle = '#b45309'
    drawRoundedRect(ctx, rect.x + obs.width - halfW, rect.y, halfW, rect.height, 5)
    ctx.fill()
    // Stripes
    ctx.fillStyle = '#fef3c7'
    ctx.fillRect(rect.x + 4, rect.y + 14, halfW - 8, 4)
    ctx.fillRect(rect.x + obs.width - halfW + 4, rect.y + 8, halfW - 8, 4)
    ctx.fillRect(rect.x + obs.width - halfW + 4, rect.y + 20, halfW - 8, 4)
  }
}

export default function EndlessRunner() {
  const { language } = useI18n()
  const safeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[safeLocale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<EndlessRunnerState>(createGame())
  const particlesRef = useRef<Particle[]>([])
  const floatingTextsRef = useRef<FloatingText[]>([])
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number>(0)
  const accumulatorRef = useRef<number>(0)
  const elapsedSecRef = useRef<number>(0)
  const dustTimerRef = useRef<number>(0)
  const duckHeldRef = useRef<boolean>(false)
  const swipeStartYRef = useRef<number | null>(null)
  const swipeDuckTimeoutRef = useRef<number | null>(null)

  const [hud, setHud] = useState(() => {
    const s = stateRef.current
    return {
      status: s.status,
      distance: s.score,
      speed: s.speed,
      dodged: s.obstaclesDodged,
    }
  })
  const [bestDistance, setBestDistance] = useState(0)
  const [runs, setRuns] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const syncHud = useCallback((s: EndlessRunnerState) => {
    setHud({
      status: s.status,
      distance: s.score,
      speed: s.speed,
      dodged: s.obstaclesDodged,
    })
  }, [])

  const spawnBurst = useCallback(
    (x: number, y: number, count: number, color: string, speedScale: number = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI + Math.random() * Math.PI * 0.9 - Math.PI * 0.15
        const speed = (40 + Math.random() * 140) * speedScale
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          size: 2.5 + Math.random() * 3,
          color,
        })
      }
    },
    []
  )

  const handleEvents = useCallback(
    (events: RunnerEvent[], s: EndlessRunnerState) => {
      for (const ev of events) {
        if (ev.type === 'jump') {
          spawnBurst(s.playerX + 14, s.groundY - 2, 7, '#e2e8f0', 0.65)
        } else if (ev.type === 'land') {
          spawnBurst(s.playerX + 18, s.groundY - 2, 9, '#cbd5e1', 0.8)
        } else if (ev.type === 'milestone' && ev.milestone) {
          floatingTextsRef.current.push({
            x: s.playerX + 42,
            y: s.groundY - 92,
            vy: -42,
            life: 0,
            maxLife: 1.2,
            text: copy.milestoneBanner(ev.milestone),
            color: '#f59e0b',
          })
        } else if (ev.type === 'crash') {
          spawnBurst(s.playerX + 24, s.groundY - s.playerY - 24, 18, '#fb7185', 1.35)
          setBestDistance((prev) => {
            if (s.score > prev) {
              setIsNewBest(true)
              return s.score
            }
            return prev
          })
        }
      }
    },
    [copy, spawnBurst]
  )

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    const targetW = Math.max(320, Math.round(rect.width * dpr))
    const targetH = Math.max(128, Math.round((rect.width * (WORLD_HEIGHT / WORLD_WIDTH)) * dpr))
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    const scaleX = canvas.width / WORLD_WIDTH
    const scaleY = canvas.height / WORLD_HEIGHT

    ctx.save()
    ctx.scale(scaleX, scaleY)

    const s = stateRef.current
    const palette = getSkyPalette(s.distanceMeters)

    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
    grad.addColorStop(0, palette.skyTop)
    grad.addColorStop(0.58, palette.skyMid)
    grad.addColorStop(1, palette.skyBottom)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

    // Stars (visible at sunset/twilight)
    if (palette.starAlpha > 0.01) {
      ctx.fillStyle = '#f8fafc'
      for (let i = 0; i < STARS.length; i++) {
        const star = STARS[i]
        const sx = ((star.x - s.scrollPx * 0.03) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH
        const twinkle = 0.65 + 0.35 * Math.sin(elapsedSecRef.current * 2.5 + i)
        ctx.globalAlpha = palette.starAlpha * twinkle
        ctx.beginPath()
        ctx.arc(sx, star.y, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // Sun / Moon with halo
    const sunX = 650
    const sunY = 74
    ctx.fillStyle = palette.sunHalo
    ctx.beginPath()
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette.sunColor
    ctx.beginPath()
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2)
    ctx.fill()

    // Drifting clouds
    for (const c of CLOUDS) {
      const cx = ((c.x - s.scrollPx * 0.1) % (WORLD_WIDTH + 140) + (WORLD_WIDTH + 140)) % (WORLD_WIDTH + 140) - 70
      drawCloud(ctx, cx, c.y, c.s, palette.cloudColor)
    }

    // Parallax mountain layers
    drawMountainLayer(ctx, s.scrollPx * 0.18, GROUND_Y, 130, 74, palette.farMountain, 0.5)
    drawMountainLayer(ctx, s.scrollPx * 0.38, GROUND_Y, 92, 42, palette.midHill, 2.1)

    // Ground strip
    ctx.fillStyle = palette.groundFill
    ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y)
    ctx.fillStyle = palette.groundTop
    ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, 4)

    // Scrolling ground ticks & pebbles
    ctx.fillStyle = palette.groundAccent
    const tickSpacing = 44
    const offset = s.scrollPx % tickSpacing
    for (let x = -offset; x < WORLD_WIDTH + tickSpacing; x += tickSpacing) {
      ctx.fillRect(x, GROUND_Y + 14, 14, 3)
      ctx.fillRect(x + 22, GROUND_Y + 26, 7, 2.5)
      ctx.fillRect(x + 8, GROUND_Y + 38, 18, 2)
    }

    // High-speed motion lines
    if (s.status === 'playing' && s.speed > BASE_SPEED + 90) {
      const intensity = Math.min(1, (s.speed - (BASE_SPEED + 90)) / 320)
      ctx.strokeStyle = palette.isDark
        ? `rgba(199, 210, 254, ${0.22 * intensity})`
        : `rgba(255, 255, 255, ${0.38 * intensity})`
      ctx.lineWidth = 1.5
      for (let i = 0; i < 6; i++) {
        const ly = 56 + i * 32
        const lx =
          WORLD_WIDTH - (((s.scrollPx * 1.9 + i * 173) % (WORLD_WIDTH + 180)) - 40)
        ctx.beginPath()
        ctx.moveTo(lx, ly)
        ctx.lineTo(lx + 42 + intensity * 38, ly)
        ctx.stroke()
      }
    }

    // Obstacles
    for (const obs of s.obstacles) {
      drawObstacle(ctx, obs, s.groundY, elapsedSecRef.current, palette.isDark)
    }

    // Runner character
    drawRunner(ctx, s, elapsedSecRef.current)

    // Particles
    for (const p of particlesRef.current) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife)
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * alpha + 0.8, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // Floating milestone text
    ctx.font = 'bold 20px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    for (const ft of floatingTextsRef.current) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife)
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#0f172a'
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1)
      ctx.fillStyle = ft.color
      ctx.fillText(ft.text, ft.x, ft.y)
    }
    ctx.globalAlpha = 1

    // In-canvas minimal corner readout
    ctx.font = '600 13px "JetBrains Mono", monospace'
    ctx.textAlign = 'right'
    ctx.fillStyle = palette.isDark ? 'rgba(241,245,249,0.92)' : 'rgba(15,23,42,0.78)'
    ctx.fillText(`${String(s.score).padStart(5, '0')} m`, WORLD_WIDTH - 16, 26)

    ctx.restore()
  }, [])

  const triggerJump = useCallback(() => {
    const curr = stateRef.current
    if (curr.status === 'lost') {
      particlesRef.current = []
      floatingTextsRef.current = []
      accumulatorRef.current = 0
      setIsNewBest(false)
      setRuns((r) => r + 1)
      stateRef.current = startJump(restartGame())
      syncHud(stateRef.current)
      return
    }
    if (curr.status === 'paused') {
      stateRef.current = togglePause(curr)
      syncHud(stateRef.current)
      return
    }
    if (curr.status === 'ready') {
      setIsNewBest(false)
      setRuns((r) => r + 1)
    }
    const next = startJump(curr)
    if (next !== curr) {
      stateRef.current = next
      handleEvents(next.lastEvents, next)
      syncHud(next)
    }
  }, [handleEvents, syncHud])

  const triggerStart = useCallback(() => {
    const curr = stateRef.current
    if (curr.status !== 'ready') return
    setIsNewBest(false)
    setRuns((r) => r + 1)
    stateRef.current = startGame(curr)
    syncHud(stateRef.current)
  }, [syncHud])

  const triggerRestart = useCallback(() => {
    particlesRef.current = []
    floatingTextsRef.current = []
    accumulatorRef.current = 0
    duckHeldRef.current = false
    setIsNewBest(false)
    setRuns((r) => r + 1)
    stateRef.current = restartGame()
    syncHud(stateRef.current)
  }, [syncHud])

  const triggerPauseToggle = useCallback(() => {
    const curr = stateRef.current
    const next = togglePause(curr)
    if (next !== curr) {
      stateRef.current = next
      syncHud(next)
    }
  }, [syncHud])

  const handleDuckChange = useCallback((active: boolean) => {
    duckHeldRef.current = active
    const curr = stateRef.current
    const next = setDuck(curr, active)
    if (next !== curr) {
      stateRef.current = next
    }
  }, [])

  // Fixed-timestep animation loop
  useEffect(() => {
    lastFrameRef.current = performance.now()
    const loop = (now: number) => {
      const rawDtMs = Math.min(MAX_STEP_MS, Math.max(0, now - lastFrameRef.current))
      lastFrameRef.current = now
      const dtSec = rawDtMs / 1000
      elapsedSecRef.current += dtSec

      const curr = stateRef.current
      if (curr.status === 'playing') {
        accumulatorRef.current += rawDtMs
        let updated = curr
        while (accumulatorRef.current >= FIXED_STEP_MS && updated.status === 'playing') {
          const next = stepGame(updated, FIXED_STEP_MS, { duck: duckHeldRef.current })
          if (next.lastEvents.length > 0) {
            handleEvents(next.lastEvents, next)
          }
          updated = next
          accumulatorRef.current -= FIXED_STEP_MS
        }
        if (updated !== curr) {
          stateRef.current = updated
          if (
            updated.score !== curr.score ||
            updated.obstaclesDodged !== curr.obstaclesDodged ||
            updated.status !== curr.status ||
            Math.floor(updated.speed) !== Math.floor(curr.speed)
          ) {
            syncHud(updated)
          }
        }

        // Running footstep dust
        if (updated.playerY === 0 && updated.status === 'playing') {
          dustTimerRef.current += dtSec
          if (dustTimerRef.current >= 0.1) {
            dustTimerRef.current = 0
            particlesRef.current.push({
              x: updated.playerX + 10,
              y: updated.groundY - 2,
              vx: -updated.speed * 0.25 - Math.random() * 25,
              vy: -18 - Math.random() * 28,
              life: 0,
              maxLife: 0.3,
              size: 2 + Math.random() * 2,
              color: 'rgba(203, 213, 225, 0.85)',
            })
          }
        }
      }

      // Advance particles & floating texts
      if (particlesRef.current.length > 0) {
        const nextParticles: Particle[] = []
        for (const p of particlesRef.current) {
          const nextLife = p.life + dtSec
          if (nextLife < p.maxLife) {
            nextParticles.push({
              ...p,
              x: p.x + p.vx * dtSec,
              y: p.y + p.vy * dtSec,
              vy: p.vy + 220 * dtSec,
              life: nextLife,
            })
          }
        }
        particlesRef.current = nextParticles
      }

      if (floatingTextsRef.current.length > 0) {
        const nextTexts: FloatingText[] = []
        for (const ft of floatingTextsRef.current) {
          const nextLife = ft.life + dtSec
          if (nextLife < ft.maxLife) {
            nextTexts.push({
              ...ft,
              y: ft.y + ft.vy * dtSec,
              life: nextLife,
            })
          }
        }
        floatingTextsRef.current = nextTexts
      }

      renderFrame()
      rafRef.current = window.requestAnimationFrame(loop)
    }

    rafRef.current = window.requestAnimationFrame(loop)
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      if (swipeDuckTimeoutRef.current !== null) {
        window.clearTimeout(swipeDuckTimeoutRef.current)
      }
    }
  }, [handleEvents, renderFrame, syncHud])

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        if (!e.repeat) triggerJump()
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault()
        handleDuckChange(true)
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault()
        if (!e.repeat) triggerPauseToggle()
      } else if (e.code === 'KeyR') {
        if (!e.repeat && !e.metaKey && !e.ctrlKey) {
          e.preventDefault()
          triggerRestart()
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        handleDuckChange(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [handleDuckChange, triggerJump, triggerPauseToggle, triggerRestart])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    swipeStartYRef.current = e.clientY
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (swipeStartYRef.current === null) return
    const dy = e.clientY - swipeStartYRef.current
    if (dy > 26) {
      swipeStartYRef.current = null
      handleDuckChange(true)
      if (swipeDuckTimeoutRef.current !== null) {
        window.clearTimeout(swipeDuckTimeoutRef.current)
      }
      swipeDuckTimeoutRef.current = window.setTimeout(() => {
        handleDuckChange(false)
      }, 480)
    }
  }

  const handlePointerUp = () => {
    if (swipeStartYRef.current !== null) {
      swipeStartYRef.current = null
      triggerJump()
    }
  }

  const speedMultiplier = (hud.speed / BASE_SPEED).toFixed(2)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="font-semibold">{copy.privacyBadge}</span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Zap className="w-3.5 h-3.5 text-brand-500" />
              <span>{copy.distanceLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {hud.distance}
              <span className="ml-1 text-sm font-medium text-gray-400">m</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>{copy.bestLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {bestDistance}
              <span className="ml-1 text-sm font-medium text-amber-500/70">m</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Gauge className="w-3.5 h-3.5 text-sky-500" />
              <span>{copy.speedLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {speedMultiplier}
              <span className="ml-0.5 text-sm font-medium text-gray-400">×</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>{copy.dodgedLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{hud.dodged}</div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Award className="w-3.5 h-3.5 text-indigo-500" />
              <span>{copy.runsLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{runs}</div>
          </div>
        </div>

        {/* Game Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          {/* Action Toolbar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  hud.status === 'playing'
                    ? 'bg-emerald-500 animate-pulse'
                    : hud.status === 'paused'
                    ? 'bg-amber-500'
                    : hud.status === 'lost'
                    ? 'bg-rose-500'
                    : 'bg-sky-500'
                }`}
              />
              <span>{copy.statusText[hud.status]}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hud.status === 'ready' && (
                <button
                  type="button"
                  onClick={triggerStart}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  {copy.startBtn}
                </button>
              )}
              {(hud.status === 'playing' || hud.status === 'paused') && (
                <button
                  type="button"
                  onClick={triggerPauseToggle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 px-3.5 py-1.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  {hud.status === 'paused' ? (
                    <>
                      <Play className="w-4 h-4" />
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
                onClick={triggerRestart}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 px-3.5 py-1.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                {copy.restartBtn}
              </button>
            </div>
          </div>

          {/* Canvas Container */}
          <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-sky-100 select-none touch-none">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={copy.canvasAria(hud.distance, speedMultiplier, copy.statusText[hud.status])}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                swipeStartYRef.current = null
              }}
              className="block w-full aspect-[800/320] cursor-pointer"
            />

            {/* Ready Overlay */}
            {hud.status === 'ready' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-900/20 px-4 text-center">
                <div className="pointer-events-auto rounded-2xl bg-white/92 dark:bg-gray-900/92 px-6 py-4 shadow-lg backdrop-blur-sm max-w-md">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {copy.readyTitle}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                    {copy.readyHint}
                  </p>
                  <button
                    type="button"
                    onClick={triggerJump}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    {copy.startBtn}
                  </button>
                </div>
              </div>
            )}

            {/* Paused Overlay */}
            {hud.status === 'paused' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/45 px-4 text-center backdrop-blur-[2px]">
                <div className="rounded-2xl bg-white/95 dark:bg-gray-900/95 px-6 py-4 shadow-lg max-w-sm">
                  <h2 className="text-lg font-bold">{copy.pausedTitle}</h2>
                  <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                    {copy.pausedHint}
                  </p>
                  <button
                    type="button"
                    onClick={triggerPauseToggle}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    {copy.resumeBtn}
                  </button>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {hud.status === 'lost' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/50 px-4 text-center backdrop-blur-[2px]">
                <div className="rounded-2xl bg-white/95 dark:bg-gray-900/95 px-6 py-5 shadow-xl max-w-sm">
                  <div className="flex items-center justify-center gap-2">
                    <h2 className="text-xl font-bold text-rose-600 dark:text-rose-400">
                      {copy.lostTitle}
                    </h2>
                    {isNewBest && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        {copy.newBestBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">
                    {copy.lostDesc(hud.distance, hud.dodged)}
                  </p>
                  <button
                    type="button"
                    onClick={triggerRestart}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {copy.playAgainBtn}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Touch & Quick Action Pad */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                triggerJump()
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 py-3 text-sm font-semibold active:scale-[0.99] hover:bg-gray-100 dark:hover:bg-gray-800 transition select-none touch-none"
            >
              <ArrowUp className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>{copy.jumpBtn}</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                handleDuckChange(true)
              }}
              onPointerUp={() => handleDuckChange(false)}
              onPointerLeave={() => handleDuckChange(false)}
              onPointerCancel={() => handleDuckChange(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 py-3 text-sm font-semibold active:scale-[0.99] hover:bg-gray-100 dark:hover:bg-gray-800 transition select-none touch-none"
            >
              <ArrowDown className="w-4 h-4 text-rose-500" />
              <span>{copy.duckBtn}</span>
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
            {copy.touchHint}
          </p>
        </div>

        {/* Controls & Tips */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="w-4 h-4 text-brand-500" />
              {copy.controlsTitle}
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              {copy.controls.map((item) => (
                <div key={item.key} className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 font-mono text-xs font-medium text-gray-700 dark:text-gray-300">
                    {item.key}
                  </dt>
                  <dd className="text-right text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    {item.desc}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-amber-500" />
              {copy.tipsTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400 list-disc pl-5">
              {copy.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
