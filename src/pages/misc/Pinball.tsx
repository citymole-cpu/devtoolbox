import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  ChevronLeft,
  ChevronRight,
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
  ARCH_CENTER_X,
  ARCH_CENTER_Y,
  ARCH_RADIUS,
  BALL_RADIUS,
  DEFAULT_QUICK_LAUNCH_POWER,
  FIXED_STEP_MS,
  LEFT_FLIPPER_PIVOT_X,
  MAX_MULTIPLIER,
  PLAYFIELD_CX,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  RIGHT_FLIPPER_PIVOT_X,
  SHOOTER_CENTER_X,
  SHOOTER_DIVIDER_RIGHT,
  SHOOTER_DIVIDER_TOP,
  SHOOTER_DIVIDER_X,
  SHOOTER_LEFT,
  SHOOTER_RIGHT,
  SHOOTER_START_Y,
  SLINGSHOT_TRIANGLES,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  WALL_BOTTOM,
  createGame,
  getFlipperTip,
  launchBall,
  restartGame,
  setFlipper,
  setPaused,
  setPlungerCharging,
  stepGame,
  type FlipperState,
  type PinballEvent,
  type PinballState,
} from '../../lib/pinball'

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

interface RippleRing {
  x: number
  y: number
  radius: number
  maxRadius: number
  color: string
  lifeMs: number
  maxLifeMs: number
}

interface Copy {
  privacyBadge: string
  privacyNote: string
  score: string
  bestScore: string
  balls: string
  multiplier: string
  combo: string
  hits: string
  power: string
  soundOn: string
  soundOff: string
  pause: string
  resume: string
  restart: string
  launchHold: string
  leftFlipper: string
  rightFlipper: string
  readyHint: string
  ballLostHint: string
  pausedHint: string
  ballSaveActive: string
  gameOverTitle: string
  playAgain: string
  finalScore: string
  controlsTitle: string
  rulesTitle: string
  controlsList: string[]
  rulesList: string[]
  phaseLabel: Record<PinballState['phase'], string>
  quickStatus: {
    playing: string
    ready: string
    paused: string
    ball_lost: string
    gameover: string
  }
}

const COPY: Record<SupportedLocale, Copy> = {
  'zh-CN': {
    privacyBadge: '100% 本地运行 · 零网络请求 · 零上传',
    privacyNote: '最高分与对局状态仅保存在当前页面内存中，不写入 localStorage，不上传任何数据。',
    score: '得分',
    bestScore: '本次最佳',
    balls: '剩余弹珠',
    multiplier: '倍率',
    combo: '连击',
    hits: '撞击',
    power: '发射力度',
    soundOn: '音效开',
    soundOff: '已静音',
    pause: '暂停',
    resume: '继续',
    restart: '重新开始',
    launchHold: '按住发射',
    leftFlipper: '左挡板',
    rightFlipper: '右挡板',
    readyHint: '按住空格 / ↓ 或点击「按住发射」蓄力，松开发射弹珠',
    ballLostHint: '弹珠落洞，即将装填下一颗…',
    pausedHint: '游戏已暂停',
    ballSaveActive: '保球护盾',
    gameOverTitle: '游戏结束',
    playAgain: '再来一局',
    finalScore: '最终得分',
    controlsTitle: '操作说明',
    rulesTitle: '玩法与计分',
    controlsList: [
      '发射弹珠：按住空格 / ↓ 键或右侧「按住发射」按钮蓄力，松开即刻射出；轻按空格也会以推荐力度发射。',
      '左挡板：键盘 ← / Z / A，或点击/按住画面左半区、下方「左挡板」按钮。',
      '右挡板：键盘 → / / / D，或点击/按住画面右半区、下方「右挡板」按钮。',
      '快捷控制：P 键暂停/继续，R 键重新开局；按左右挡板可同步循环切换顶部 A/B/C 亮灯位置。',
    ],
    rulesList: [
      '初始拥有 3 颗弹珠，每次发射后享有短暂「保球护盾」，期间落洞自动免费重发。',
      '撞击 5 个霓虹弹性缓冲柱可获得 75–150 分（乘以当前倍率）并触发连击闪烁。',
      '两侧三角形弹射器与 6 枚落靶：清空任意一侧 3 枚落靶奖励 500×倍率 分并提升倍率（最高 5×）。',
      '顶部 A/B/C 滚道全部点亮奖励 1000×倍率 分并提升倍率；弹珠在挡板间落洞且无护盾时扣除 1 颗弹珠。',
    ],
    phaseLabel: {
      ready: '待发射',
      playing: '进行中',
      paused: '已暂停',
      ball_lost: '落洞',
      gameover: '已结束',
    },
    quickStatus: {
      ready: '蓄力发射弹珠开启得分连锁',
      playing: '精准挥动挡板击向缓冲柱与滚道',
      paused: '已暂停，按 P 或点击继续',
      ball_lost: '弹珠已落洞，准备装填下一颗',
      gameover: '弹珠用尽，点击再来一局挑战更高分',
    },
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Network Requests · Zero Uploads',
    privacyNote: 'High scores and game state live only in memory for this session — no localStorage persistence.',
    score: 'Score',
    bestScore: 'Session Best',
    balls: 'Balls Left',
    multiplier: 'Multiplier',
    combo: 'Combo',
    hits: 'Hits',
    power: 'Launch Power',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'Restart',
    launchHold: 'Hold to Launch',
    leftFlipper: 'Left Flipper',
    rightFlipper: 'Right Flipper',
    readyHint: 'Hold Space / ↓ or the Launch button to charge, release to shoot',
    ballLostHint: 'Ball drained — loading next ball…',
    pausedHint: 'Game paused',
    ballSaveActive: 'Ball Save',
    gameOverTitle: 'Game Over',
    playAgain: 'Play Again',
    finalScore: 'Final Score',
    controlsTitle: 'Controls',
    rulesTitle: 'Scoring & Rules',
    controlsList: [
      'Launch Ball: Hold Space / ↓ or the Hold to Launch button to charge and release. A quick tap shoots at default strength.',
      'Left Flipper: ← / Z / A key, or press/touch the left half of the table or Left Flipper button.',
      'Right Flipper: → / / / D key, or press/touch the right half of the table or Right Flipper button.',
      'Shortcuts: Press P to pause/resume and R to restart. Flippers also cycle the lit top A/B/C rollover lanes.',
    ],
    rulesList: [
      'You start with 3 balls. Each fresh launch activates a brief Ball Save shield that re-serves an early drain for free.',
      'Pop bumpers award 75–150 × multiplier points with snappy elastic rebounds.',
      'Clear all 3 drop targets on either side wall for a 500 × multiplier bank bonus and +1× multiplier (up to 5×).',
      'Light all three top A/B/C rollover lanes for a 1000 × multiplier bonus and +1× multiplier.',
    ],
    phaseLabel: {
      ready: 'Ready',
      playing: 'Playing',
      paused: 'Paused',
      ball_lost: 'Drained',
      gameover: 'Game Over',
    },
    quickStatus: {
      ready: 'Pull the plunger and launch into the top lanes',
      playing: 'Keep the ball alive and chain bumper combos',
      paused: 'Paused — press P or click Resume',
      ball_lost: 'Ball drained — preparing next ball',
      gameover: 'All balls used — play again to beat your best',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信なし · 送信なし',
    privacyNote: 'ベストスコアと進行状況はこのページのメモリ内のみに保持され、localStorage には保存されません。',
    score: 'スコア',
    bestScore: '今回ベスト',
    balls: '残りボール',
    multiplier: '倍率',
    combo: 'コンボ',
    hits: 'ヒット',
    power: '発射パワー',
    soundOn: '効果音 ON',
    soundOff: 'ミュート',
    pause: '一時停止',
    resume: '再開',
    restart: 'やり直し',
    launchHold: '長押しで発射',
    leftFlipper: '左フリッパー',
    rightFlipper: '右フリッパー',
    readyHint: 'Space / ↓ キーまたは「長押しで発射」でパワーを溜めて離します',
    ballLostHint: 'ドレイン…次のボールを準備しています',
    pausedHint: '一時停止中',
    ballSaveActive: 'ボールセーブ',
    gameOverTitle: 'ゲームオーバー',
    playAgain: 'もう一度遊ぶ',
    finalScore: '最終スコア',
    controlsTitle: '操作方法',
    rulesTitle: 'ルールと得点',
    controlsList: [
      'ボール発射：Space / ↓ キーまたは「長押しで発射」を押し続けて離すと発射。短押しでも標準パワーで発射されます。',
      '左フリッパー：← / Z / A キー、または盤面の左半分／左フリッパーボタンをタップ。',
      '右フリッパー：→ / / / D キー、または盤面の右半分／右フリッパーボタンをタップ。',
      'ショートカット：P で一時停止／再開、R で最初から。フリッパー操作で上部 A/B/C ランプの位置を回転できます。',
    ],
    rulesList: [
      '持ち玉は 3 球。発射直後は短い「ボールセーブ」が有効で、早期落下時は無料で再発射できます。',
      '5 つのポップバンパーで 75〜150 × 倍率のスコアと爽快な反発が発生します。',
      '左右どちらかのドロップターゲット 3 枚をすべて倒すと 500 × 倍率ボーナス＆倍率アップ（最大 5×）。',
      '上部 A/B/C ロールオーバーレーンをすべて点灯させると 1000 × 倍率ボーナス＆倍率アップ。',
    ],
    phaseLabel: {
      ready: '待機中',
      playing: 'プレイ中',
      paused: '一時停止',
      ball_lost: '落下',
      gameover: '終了',
    },
    quickStatus: {
      ready: 'プランジャーを引いてトップレーンへ発射しよう',
      playing: 'フリッパーでバンパーやターゲットを狙おう',
      paused: '一時停止中です（P で再開）',
      ball_lost: 'ボール落下、次の球をセット中',
      gameover: 'ゲーム終了。もう一度挑戦して最高点を更新しよう',
    },
  },
}

// Synthesized Web Audio sound effects (zero external audio files)
class PinballAudio {
  private ctx: AudioContext | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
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

  private playTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number
  ): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec)
    }
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + durationSec + 0.01)
  }

  play(event: PinballEvent): void {
    switch (event.type) {
      case 'bumper':
        this.playTone(540 + (event.points ?? 0) * 0.4, 240, 0.11, 'triangle', 0.16)
        break
      case 'slingshot':
        this.playTone(320, 620, 0.08, 'sawtooth', 0.1)
        break
      case 'flipper':
        this.playTone(150, 75, 0.055, 'square', 0.07)
        break
      case 'target':
        this.playTone(680, 980, 0.09, 'sine', 0.12)
        break
      case 'target_bank':
        this.playTone(523, 1046, 0.22, 'triangle', 0.16)
        break
      case 'lane':
        this.playTone(880, 1175, 0.12, 'sine', 0.11)
        break
      case 'lane_complete':
        this.playTone(587, 1318, 0.28, 'triangle', 0.18)
        break
      case 'multiplier':
        this.playTone(740, 1480, 0.26, 'sine', 0.14)
        break
      case 'launch':
        this.playTone(140, 480, 0.18, 'sawtooth', 0.12)
        break
      case 'wall':
        if ((event.intensity ?? 0) > 0.35) {
          this.playTone(180, 95, 0.04, 'sine', 0.05 * (event.intensity ?? 0.5))
        }
        break
      case 'ball_lost':
        this.playTone(320, 90, 0.35, 'sawtooth', 0.12)
        break
      case 'gameover':
        this.playTone(260, 72, 0.55, 'sawtooth', 0.15)
        break
    }
  }
}

function drawFlipper(ctx: CanvasRenderingContext2D, f: FlipperState): void {
  const tip = getFlipperTip(f)
  ctx.save()

  // Shadow
  ctx.translate(0, 4)
  ctx.beginPath()
  ctx.arc(f.pivotX, f.pivotY, f.pivotRadius, f.angle + Math.PI / 2, f.angle - Math.PI / 2, true)
  ctx.arc(tip.x, tip.y, f.tipRadius, f.angle - Math.PI / 2, f.angle + Math.PI / 2, true)
  ctx.closePath()
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.fill()
  ctx.restore()

  // Metallic rubber capsule body
  ctx.save()
  ctx.beginPath()
  const dx = tip.x - f.pivotX
  const dy = tip.y - f.pivotY
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  ctx.moveTo(f.pivotX + nx * f.pivotRadius, f.pivotY + ny * f.pivotRadius)
  ctx.lineTo(tip.x + nx * f.tipRadius, tip.y + ny * f.tipRadius)
  ctx.arc(tip.x, tip.y, f.tipRadius, f.angle + Math.PI / 2, f.angle - Math.PI / 2, true)
  ctx.lineTo(f.pivotX - nx * f.pivotRadius, f.pivotY - ny * f.pivotRadius)
  ctx.arc(f.pivotX, f.pivotY, f.pivotRadius, f.angle - Math.PI / 2, f.angle + Math.PI / 2, true)
  ctx.closePath()

  const grad = ctx.createLinearGradient(f.pivotX, f.pivotY - 10, tip.x, tip.y + 10)
  grad.addColorStop(0, f.pressed ? '#fef08a' : '#f8fafc')
  grad.addColorStop(0.55, f.pressed ? '#f59e0b' : '#cbd5e1')
  grad.addColorStop(1, f.pressed ? '#ea580c' : '#64748b')
  ctx.fillStyle = grad
  ctx.fill()

  ctx.lineWidth = 2.5
  ctx.strokeStyle = f.pressed ? '#fbbf24' : '#38bdf8'
  ctx.stroke()

  // Pivot chrome rivet
  ctx.beginPath()
  ctx.arc(f.pivotX, f.pivotY, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = '#0f172a'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(f.pivotX - 1, f.pivotY - 1, 2.2, 0, Math.PI * 2)
  ctx.fillStyle = '#e2e8f0'
  ctx.fill()
  ctx.restore()
}

function renderTable(
  ctx: CanvasRenderingContext2D,
  state: PinballState,
  sparks: SparkParticle[],
  ripples: RippleRing[],
  timeSec: number
): void {
  ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT)

  // Outer cabinet background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, TABLE_HEIGHT)
  bgGrad.addColorStop(0, '#0b1026')
  bgGrad.addColorStop(0.45, '#111936')
  bgGrad.addColorStop(1, '#090e1f')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT)

  // Recessed playfield surface clipped inside outer arch + walls
  ctx.save()
  ctx.beginPath()
  ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_RADIUS, -Math.PI, 0, false)
  ctx.lineTo(SHOOTER_RIGHT, WALL_BOTTOM)
  ctx.lineTo(SHOOTER_LEFT, WALL_BOTTOM)
  ctx.lineTo(SHOOTER_LEFT, SHOOTER_DIVIDER_TOP)
  ctx.lineTo(SHOOTER_DIVIDER_X, SHOOTER_DIVIDER_TOP)
  ctx.lineTo(SHOOTER_DIVIDER_X, WALL_BOTTOM)
  ctx.lineTo(PLAYFIELD_LEFT, WALL_BOTTOM)
  ctx.closePath()

  const feltGrad = ctx.createRadialGradient(PLAYFIELD_CX, 280, 30, PLAYFIELD_CX, 400, 460)
  feltGrad.addColorStop(0, '#1e2952')
  feltGrad.addColorStop(0.55, '#131b3a')
  feltGrad.addColorStop(1, '#0c1228')
  ctx.fillStyle = feltGrad
  ctx.fill()
  ctx.clip()

  // Subtle decorative arcade grid & concentric circles on playfield
  ctx.save()
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)'
  ctx.lineWidth = 1
  for (let y = 80; y < TABLE_HEIGHT; y += 36) {
    ctx.beginPath()
    ctx.moveTo(PLAYFIELD_LEFT, y)
    ctx.lineTo(PLAYFIELD_RIGHT, y)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(PLAYFIELD_CX, 282, 118, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.16)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(PLAYFIELD_CX, 282, 146, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.1)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Multiplier badge inlaid on center playfield
  const multGlow = state.multiplier > 1 ? 0.28 + 0.12 * Math.sin(timeSec * 5) : 0.1
  ctx.beginPath()
  ctx.arc(PLAYFIELD_CX, 462, 34, 0, Math.PI * 2)
  ctx.fillStyle = state.multiplier > 1 ? `rgba(250, 204, 21, ${multGlow})` : 'rgba(148, 163, 184, 0.08)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = state.multiplier > 1 ? 'rgba(250, 204, 21, 0.7)' : 'rgba(148, 163, 184, 0.25)'
  ctx.stroke()
  ctx.font = '700 20px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = state.multiplier > 1 ? '#fde047' : 'rgba(203, 213, 225, 0.45)'
  ctx.fillText(`${state.multiplier}×`, PLAYFIELD_CX, 463)

  // Multiplier pips arc above center badge
  for (let m = 1; m <= MAX_MULTIPLIER; m++) {
    const angle = Math.PI + (m - 1) * (Math.PI / (MAX_MULTIPLIER - 1))
    const px = PLAYFIELD_CX + Math.cos(angle) * 46
    const py = 462 + Math.sin(angle) * 46
    ctx.beginPath()
    ctx.arc(px, py, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = m <= state.multiplier ? '#facc15' : 'rgba(148, 163, 184, 0.2)'
    ctx.fill()
  }

  // Guiding chevron arrows toward the top lanes & bumpers
  for (let i = 0; i < 3; i++) {
    const cy = 542 + i * 24
    const pulse = (Math.sin(timeSec * 4 - i * 0.9) + 1) / 2
    ctx.beginPath()
    ctx.moveTo(PLAYFIELD_CX - 18, cy + 8)
    ctx.lineTo(PLAYFIELD_CX, cy - 4)
    ctx.lineTo(PLAYFIELD_CX + 18, cy + 8)
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 + pulse * 0.26})`
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  // Ball Save pulsing diamond indicator between the flippers
  const saveActive = state.ballSaveMs > 0
  const saveBlink = saveActive && (state.ballSaveMs > 2200 || Math.floor(timeSec * 10) % 2 === 0)
  ctx.save()
  ctx.translate(PLAYFIELD_CX, 636)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = saveBlink ? '#22c55e' : 'rgba(34, 197, 94, 0.14)'
  ctx.strokeStyle = saveBlink ? '#86efac' : 'rgba(134, 239, 172, 0.35)'
  ctx.lineWidth = 2
  if (saveBlink) {
    ctx.shadowColor = '#22c55e'
    ctx.shadowBlur = 14
  }
  ctx.fillRect(-9, -9, 18, 18)
  ctx.strokeRect(-9, -9, 18, 18)
  ctx.restore()

  // Dark drain pit below flippers
  const drainGrad = ctx.createLinearGradient(0, 680, 0, TABLE_HEIGHT)
  drainGrad.addColorStop(0, 'rgba(2, 6, 23, 0)')
  drainGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)')
  ctx.fillStyle = drainGrad
  ctx.fillRect(PLAYFIELD_LEFT, 680, PLAYFIELD_RIGHT - PLAYFIELD_LEFT, TABLE_HEIGHT - 680)
  ctx.restore()

  // Shooter lane subtle tint
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
  ctx.fillRect(SHOOTER_LEFT, SHOOTER_DIVIDER_TOP, SHOOTER_RIGHT - SHOOTER_LEFT, WALL_BOTTOM - SHOOTER_DIVIDER_TOP)

  // Shooter spring plunger mechanism
  const compression = state.phase === 'ready' ? state.plungerPower : 0
  const plungerTopY = SHOOTER_START_Y + BALL_RADIUS + 2 + compression * 28
  const plungerBaseY = WALL_BOTTOM - 2
  // Spring coils
  const coilCount = 7
  const coilSpan = Math.max(10, plungerBaseY - plungerTopY)
  ctx.save()
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  for (let i = 0; i <= coilCount; i++) {
    const t = i / coilCount
    const sy = plungerTopY + 8 + t * Math.max(4, coilSpan - 8)
    const sx = SHOOTER_CENTER_X + (i % 2 === 0 ? -9 : 9)
    if (i === 0) ctx.moveTo(SHOOTER_CENTER_X, plungerTopY + 6)
    else ctx.lineTo(sx, sy)
  }
  ctx.stroke()

  // Plunger head cap
  const headGrad = ctx.createLinearGradient(SHOOTER_LEFT + 3, plungerTopY, SHOOTER_RIGHT - 3, plungerTopY)
  headGrad.addColorStop(0, '#64748b')
  headGrad.addColorStop(0.5, compression > 0.05 ? '#fbbf24' : '#e2e8f0')
  headGrad.addColorStop(1, '#475569')
  ctx.fillStyle = headGrad
  ctx.fillRect(SHOOTER_LEFT + 4, plungerTopY, SHOOTER_RIGHT - SHOOTER_LEFT - 8, 9)
  ctx.restore()

  // Power bar strip along right edge of shooter lane when charging
  if (state.phase === 'ready' && state.plungerPower > 0.01) {
    const barH = 120 * state.plungerPower
    const pGrad = ctx.createLinearGradient(0, WALL_BOTTOM, 0, WALL_BOTTOM - 120)
    pGrad.addColorStop(0, '#22c55e')
    pGrad.addColorStop(0.6, '#facc15')
    pGrad.addColorStop(1, '#ef4444')
    ctx.fillStyle = pGrad
    ctx.fillRect(SHOOTER_RIGHT - 5, WALL_BOTTOM - 4 - barH, 4, barH)
  }

  // Top rollover lanes
  for (const lane of state.lanes) {
    ctx.save()
    const isLit = lane.lit || lane.flashMs > 0
    ctx.beginPath()
    ctx.arc(lane.x, lane.y, lane.radius, 0, Math.PI * 2)
    if (isLit) {
      ctx.shadowColor = '#22d3ee'
      ctx.shadowBlur = 16
      ctx.fillStyle = lane.flashMs > 0 ? '#a5f3fc' : '#06b6d4'
    } else {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)'
    }
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = isLit ? '#cffafe' : 'rgba(148, 163, 184, 0.45)'
    ctx.stroke()

    ctx.font = '700 13px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = isLit ? '#082f49' : '#94a3b8'
    ctx.fillText(lane.label, lane.x, lane.y + 0.5)
    ctx.restore()
  }

  // Top lane divider fins
  const finXs = [134, 186, 238, 290]
  for (const fx of finXs) {
    ctx.save()
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(fx, 108)
    ctx.lineTo(fx, 144)
    ctx.stroke()
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(fx, 110)
    ctx.lineTo(fx, 142)
    ctx.stroke()
    ctx.restore()
  }

  // Side drop targets
  for (const target of state.targets) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2)
    if (target.down) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)'
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)'
      ctx.lineWidth = 1.5
    } else {
      ctx.shadowColor = target.flashMs > 0 ? '#fef08a' : '#f59e0b'
      ctx.shadowBlur = target.flashMs > 0 ? 18 : 8
      ctx.fillStyle = target.flashMs > 0 ? '#fef9c3' : '#f59e0b'
      ctx.strokeStyle = '#fef3c7'
      ctx.lineWidth = 2
    }
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Slingshots
  for (const s of SLINGSHOT_TRIANGLES) {
    const activeSeg = state.slingshots.find((seg) => seg.slingshotId === s.id)
    const isFlashing = Boolean(activeSeg && activeSeg.flashMs && activeSeg.flashMs > 0)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(s.a.x, s.a.y)
    ctx.lineTo(s.b.x, s.b.y)
    ctx.lineTo(s.c.x, s.c.y)
    ctx.closePath()
    ctx.fillStyle = isFlashing ? '#0ea5e9' : '#1e293b'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = isFlashing ? '#e0f2fe' : '#38bdf8'
    ctx.lineJoin = 'round'
    ctx.stroke()

    // Glowing kicker rubber face highlight
    ctx.beginPath()
    ctx.moveTo(s.a.x, s.a.y)
    ctx.lineTo(s.c.x, s.c.y)
    ctx.lineWidth = isFlashing ? 6 : 4
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#7dd3fc'
    if (isFlashing) {
      ctx.shadowColor = '#38bdf8'
      ctx.shadowBlur = 16
    }
    ctx.stroke()
    ctx.restore()
  }

  // Lower apron rails guiding ball smoothly to flippers
  ctx.save()
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#334155'
  ctx.beginPath()
  ctx.moveTo(PLAYFIELD_LEFT, 618)
  ctx.lineTo(LEFT_FLIPPER_PIVOT_X, 668)
  ctx.moveTo(PLAYFIELD_RIGHT, 618)
  ctx.lineTo(RIGHT_FLIPPER_PIVOT_X, 668)
  ctx.stroke()

  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#94a3b8'
  ctx.beginPath()
  ctx.moveTo(PLAYFIELD_LEFT, 618)
  ctx.lineTo(LEFT_FLIPPER_PIVOT_X, 668)
  ctx.moveTo(PLAYFIELD_RIGHT, 618)
  ctx.lineTo(RIGHT_FLIPPER_PIVOT_X, 668)
  ctx.stroke()
  ctx.restore()

  // Pop bumpers
  for (const b of state.bumpers) {
    const flash = b.flashMs / 180
    const drawR = b.radius + flash * 4.5
    ctx.save()
    // Outer glow ring
    ctx.beginPath()
    ctx.arc(b.x, b.y, drawR + 4, 0, Math.PI * 2)
    ctx.fillStyle = `${b.color}${flash > 0 ? '66' : '26'}`
    ctx.fill()

    // Base shadow
    ctx.beginPath()
    ctx.arc(b.x, b.y + 3, drawR, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fill()

    // Dome gradient
    const dome = ctx.createRadialGradient(
      b.x - drawR * 0.28,
      b.y - drawR * 0.28,
      drawR * 0.12,
      b.x,
      b.y,
      drawR
    )
    dome.addColorStop(0, flash > 0.2 ? '#ffffff' : '#f8fafc')
    dome.addColorStop(0.45, b.color)
    dome.addColorStop(1, '#0f172a')
    ctx.beginPath()
    ctx.arc(b.x, b.y, drawR, 0, Math.PI * 2)
    ctx.fillStyle = dome
    if (flash > 0) {
      ctx.shadowColor = b.color
      ctx.shadowBlur = 24
    }
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = flash > 0 ? '#ffffff' : '#e2e8f0'
    ctx.stroke()

    // Inner score label
    ctx.shadowBlur = 0
    ctx.font = `700 ${b.radius >= 26 ? 13 : 11}px "JetBrains Mono", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#0f172a'
    ctx.fillText(String(b.points), b.x, b.y + 0.5)
    ctx.restore()
  }

  // Shockwave ripples
  for (const r of ripples) {
    const alpha = clampAlpha(r.lifeMs / r.maxLifeMs)
    ctx.save()
    ctx.beginPath()
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
    ctx.strokeStyle = r.color
    ctx.globalAlpha = alpha * 0.85
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
  }

  // Ball motion trail
  if (state.trail.length > 1) {
    for (let i = 0; i < state.trail.length; i++) {
      const pt = state.trail[i]
      const t = (i + 1) / state.trail.length
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, BALL_RADIUS * t * 0.72, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(125, 211, 252, ${t * 0.24})`
      ctx.fill()
    }
  }

  // Flippers
  drawFlipper(ctx, state.leftFlipper)
  drawFlipper(ctx, state.rightFlipper)

  // Spark particles
  for (const sp of sparks) {
    const alpha = clampAlpha(sp.lifeMs / sp.maxLifeMs)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2)
    ctx.fillStyle = sp.color
    ctx.fill()
    ctx.restore()
  }

  // Chrome steel pinball
  const { ball } = state
  ctx.save()
  // Soft drop shadow
  ctx.beginPath()
  ctx.arc(ball.x + 2, ball.y + 4, ball.radius, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fill()
  // Metallic sphere gradient
  const ballGrad = ctx.createRadialGradient(
    ball.x - 4,
    ball.y - 4,
    1.5,
    ball.x,
    ball.y,
    ball.radius
  )
  ballGrad.addColorStop(0, '#ffffff')
  ballGrad.addColorStop(0.32, '#e2e8f0')
  ballGrad.addColorStop(0.75, '#64748b')
  ballGrad.addColorStop(1, '#1e293b')
  ctx.beginPath()
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
  ctx.fillStyle = ballGrad
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.stroke()
  // Crisp specular dot
  ctx.beginPath()
  ctx.arc(ball.x - 3.6, ball.y - 3.6, 2.6, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.fill()
  ctx.restore()

  // Floating score popups
  for (const p of state.popups) {
    const alpha = clampAlpha(p.lifeMs / p.maxLifeMs)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = '800 14px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)'
    ctx.lineWidth = 3.5
    ctx.strokeText(p.text, p.x, p.y)
    ctx.fillStyle = p.color
    ctx.fillText(p.text, p.x, p.y)
    ctx.restore()
  }

  ctx.restore() // end playfield clip

  // Outer arch & lane divider metallic rails
  ctx.save()
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_RADIUS, -Math.PI, 0, false)
  ctx.lineTo(SHOOTER_RIGHT, WALL_BOTTOM)
  ctx.lineTo(SHOOTER_LEFT, WALL_BOTTOM)
  ctx.moveTo(PLAYFIELD_LEFT, ARCH_CENTER_Y)
  ctx.lineTo(PLAYFIELD_LEFT, WALL_BOTTOM)
  ctx.stroke()

  // Subtle neon cyan rim along arch
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_RADIUS, -Math.PI, 0, false)
  ctx.stroke()

  // Shooter lane divider bar
  const divGrad = ctx.createLinearGradient(SHOOTER_DIVIDER_X, 0, SHOOTER_DIVIDER_RIGHT, 0)
  divGrad.addColorStop(0, '#94a3b8')
  divGrad.addColorStop(0.5, '#e2e8f0')
  divGrad.addColorStop(1, '#475569')
  ctx.fillStyle = divGrad
  ctx.fillRect(
    SHOOTER_DIVIDER_X,
    SHOOTER_DIVIDER_TOP,
    SHOOTER_DIVIDER_RIGHT - SHOOTER_DIVIDER_X,
    WALL_BOTTOM - SHOOTER_DIVIDER_TOP
  )

  // One-way gate wire indicator
  ctx.beginPath()
  ctx.moveTo(SHOOTER_DIVIDER_X, 105)
  ctx.lineTo(SHOOTER_DIVIDER_X, SHOOTER_DIVIDER_TOP)
  ctx.setLineDash(state.ball.inShooterLane ? [4, 4] : [])
  ctx.strokeStyle = state.ball.inShooterLane ? 'rgba(56, 189, 248, 0.45)' : 'rgba(250, 204, 21, 0.85)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

function clampAlpha(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

export default function Pinball() {
  const { language } = useI18n()
  const activeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = useMemo(() => COPY[activeLocale], [activeLocale])

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioRef = useRef<PinballAudio | null>(null)
  const soundEnabledRef = useRef(true)

  const stateRef = useRef<PinballState>(createGame())
  const sparksRef = useRef<SparkParticle[]>([])
  const ripplesRef = useRef<RippleRing[]>([])
  const bestScoreRef = useRef(0)
  const accumulatorRef = useRef(0)
  const lastFrameRef = useRef(0)
  const spaceDownTimeRef = useRef<number | null>(null)
  const activePointersRef = useRef<Map<number, 'left' | 'right' | 'plunger'>>(new Map())

  const [uiSnapshot, setUiSnapshot] = useState(() => ({
    phase: stateRef.current.phase,
    score: stateRef.current.score,
    bestScore: 0,
    lives: stateRef.current.lives,
    maxLives: stateRef.current.maxLives,
    multiplier: stateRef.current.multiplier,
    combo: stateRef.current.combo,
    bumperHits: stateRef.current.bumperHits,
    plungerPower: stateRef.current.plungerPower,
    ballSaveActive: false,
  }))
  const [soundEnabled, setSoundEnabled] = useState(true)

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const syncUi = useCallback((s: PinballState) => {
    if (s.score > bestScoreRef.current) {
      bestScoreRef.current = s.score
    }
    setUiSnapshot({
      phase: s.phase,
      score: s.score,
      bestScore: bestScoreRef.current,
      lives: s.lives,
      maxLives: s.maxLives,
      multiplier: s.multiplier,
      combo: s.combo,
      bumperHits: s.bumperHits,
      plungerPower: s.plungerPower,
      ballSaveActive: s.ballSaveMs > 0,
    })
  }, [])

  const spawnEffects = useCallback((events: PinballEvent[]) => {
    if (!events.length) return
    if (!audioRef.current) audioRef.current = new PinballAudio()

    for (const ev of events) {
      if (soundEnabledRef.current) {
        audioRef.current.play(ev)
      }
      if (ev.type === 'bumper' || ev.type === 'slingshot' || ev.type === 'target' || ev.type === 'target_bank') {
        const count = ev.type === 'target_bank' ? 18 : ev.type === 'bumper' ? 10 : 6
        const baseColor = ev.color ?? '#38bdf8'
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4
          const speed = 70 + Math.random() * 190
          sparksRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeMs: 280 + Math.random() * 220,
            maxLifeMs: 500,
            color: i % 3 === 0 ? '#ffffff' : baseColor,
            radius: 1.8 + Math.random() * 2.2,
          })
        }
        ripplesRef.current.push({
          x: ev.x,
          y: ev.y,
          radius: ev.type === 'bumper' ? 24 : 10,
          maxRadius: ev.type === 'target_bank' ? 88 : 54,
          color: baseColor,
          lifeMs: 320,
          maxLifeMs: 320,
        })
      }
    }
    if (sparksRef.current.length > 90) {
      sparksRef.current.splice(0, sparksRef.current.length - 90)
    }
    if (ripplesRef.current.length > 16) {
      ripplesRef.current.splice(0, ripplesRef.current.length - 16)
    }
  }, [])

  const handleRestart = useCallback(() => {
    stateRef.current = restartGame()
    sparksRef.current = []
    ripplesRef.current = []
    accumulatorRef.current = 0
    spaceDownTimeRef.current = null
    syncUi(stateRef.current)
  }, [syncUi])

  const handleTogglePause = useCallback(() => {
    const s = stateRef.current
    if (s.phase === 'playing') {
      stateRef.current = setPaused(s, true)
      syncUi(stateRef.current)
    } else if (s.phase === 'paused') {
      stateRef.current = setPaused(s, false)
      syncUi(stateRef.current)
    }
  }, [syncUi])

  const pressFlipper = useCallback(
    (side: 'left' | 'right', pressed: boolean) => {
      const next = setFlipper(stateRef.current, side, pressed)
      if (next !== stateRef.current) {
        stateRef.current = next
        if (next.events.length) spawnEffects(next.events)
      }
    },
    [spawnEffects]
  )

  const startCharge = useCallback(() => {
    if (stateRef.current.phase !== 'ready') return
    if (spaceDownTimeRef.current === null) {
      spaceDownTimeRef.current = performance.now()
    }
    stateRef.current = setPlungerCharging(stateRef.current, true)
  }, [])

  const releaseCharge = useCallback(() => {
    if (stateRef.current.phase !== 'ready') {
      spaceDownTimeRef.current = null
      return
    }
    const heldMs =
      spaceDownTimeRef.current !== null ? performance.now() - spaceDownTimeRef.current : 0
    spaceDownTimeRef.current = null
    const power =
      heldMs < 140
        ? DEFAULT_QUICK_LAUNCH_POWER
        : Math.max(0.32, stateRef.current.plungerPower)
    const next = launchBall(stateRef.current, power, Math.random)
    if (next !== stateRef.current) {
      stateRef.current = next
      spawnEffects(next.events)
      syncUi(next)
    }
  }, [spawnEffects, syncUi])

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      const key = e.key
      if (
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'ArrowDown' ||
        key === 'ArrowUp' ||
        key === ' '
      ) {
        e.preventDefault()
      }
      if (key === 'ArrowLeft' || key === 'z' || key === 'Z' || key === 'a' || key === 'A') {
        pressFlipper('left', true)
      } else if (key === 'ArrowRight' || key === '/' || key === '?' || key === 'd' || key === 'D') {
        pressFlipper('right', true)
      } else if (key === ' ' || key === 'ArrowDown') {
        startCharge()
      } else if (key === 'p' || key === 'P') {
        handleTogglePause()
      } else if (key === 'r' || key === 'R') {
        handleRestart()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key
      if (key === 'ArrowLeft' || key === 'z' || key === 'Z' || key === 'a' || key === 'A') {
        pressFlipper('left', false)
      } else if (key === 'ArrowRight' || key === '/' || key === '?' || key === 'd' || key === 'D') {
        pressFlipper('right', false)
      } else if (key === ' ' || key === 'ArrowDown') {
        releaseCharge()
      }
    }

    const onBlur = () => {
      pressFlipper('left', false)
      pressFlipper('right', false)
      spaceDownTimeRef.current = null
      stateRef.current = setPlungerCharging(stateRef.current, false)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [handleRestart, handleTogglePause, pressFlipper, releaseCharge, startCharge])

  // Main fixed-timestep animation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = TABLE_WIDTH * dpr
    canvas.height = TABLE_HEIGHT * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    let lastUiSync = 0
    lastFrameRef.current = performance.now()

    const loop = (now: number) => {
      const rawDt = now - lastFrameRef.current
      lastFrameRef.current = now
      const clampedDt = Math.min(64, Math.max(0, rawDt))
      accumulatorRef.current += clampedDt

      let stepped = false
      while (accumulatorRef.current >= FIXED_STEP_MS) {
        accumulatorRef.current -= FIXED_STEP_MS
        const prev = stateRef.current
        const next = stepGame(prev, FIXED_STEP_MS, Math.random)
        if (next !== prev) {
          stateRef.current = next
          stepped = true
          if (next.events.length) spawnEffects(next.events)
        }
      }

      // Advance purely visual sparks & ripples
      if (clampedDt > 0) {
        const dtSec = clampedDt / 1000
        sparksRef.current = sparksRef.current
          .map((sp) => ({
            ...sp,
            x: sp.x + sp.vx * dtSec,
            y: sp.y + sp.vy * dtSec,
            vy: sp.vy + 260 * dtSec,
            lifeMs: sp.lifeMs - clampedDt,
          }))
          .filter((sp) => sp.lifeMs > 0)

        ripplesRef.current = ripplesRef.current
          .map((r) => ({
            ...r,
            radius: r.radius + ((r.maxRadius - r.radius) * Math.min(1, dtSec * 8)),
            lifeMs: r.lifeMs - clampedDt,
          }))
          .filter((r) => r.lifeMs > 0)
      }

      renderTable(ctx, stateRef.current, sparksRef.current, ripplesRef.current, now / 1000)

      if (stepped && now - lastUiSync > 70) {
        lastUiSync = now
        syncUi(stateRef.current)
      } else if (
        stepped &&
        (stateRef.current.phase === 'gameover' || stateRef.current.phase === 'ready')
      ) {
        syncUi(stateRef.current)
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [spawnEffects, syncUi])

  // Canvas pointer handling (left half / right half / shooter lane)
  const handleCanvasPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect()
      const relX = ((e.clientX - rect.left) / rect.width) * TABLE_WIDTH
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore capture errors on synthetic pointers
      }
      if (relX >= SHOOTER_DIVIDER_X && stateRef.current.phase === 'ready') {
        activePointersRef.current.set(e.pointerId, 'plunger')
        startCharge()
      } else if (relX < PLAYFIELD_CX) {
        activePointersRef.current.set(e.pointerId, 'left')
        pressFlipper('left', true)
      } else {
        activePointersRef.current.set(e.pointerId, 'right')
        pressFlipper('right', true)
      }
    },
    [pressFlipper, startCharge]
  )

  const handleCanvasPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const role = activePointersRef.current.get(e.pointerId)
      if (!role) return
      activePointersRef.current.delete(e.pointerId)
      if (role === 'plunger') {
        releaseCharge()
      } else {
        // Only release flipper if no other active pointer is holding the same side
        const stillHeld = Array.from(activePointersRef.current.values()).includes(role)
        if (!stillHeld) pressFlipper(role, false)
      }
    },
    [pressFlipper, releaseCharge]
  )

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy & status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{copy.privacyBadge}</span>
          </div>
          <span className="text-xs opacity-85">{copy.privacyNote}</span>
        </div>

        {/* Main layout: Arcade Table + Control Dashboard */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
          {/* Playfield column */}
          <div className="mx-auto w-full max-w-[480px]">
            <div className="relative overflow-hidden rounded-2xl border-2 border-slate-700/80 bg-slate-950 p-2 shadow-2xl shadow-slate-950/40">
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className="block w-full select-none rounded-xl touch-none"
                style={{ aspectRatio: `${TABLE_WIDTH} / ${TABLE_HEIGHT}` }}
                aria-label="Pinball playfield"
              />

              {/* Subtle status badge overlay */}
              {uiSnapshot.ballSaveActive && uiSnapshot.phase === 'playing' && (
                <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-950/80 px-2.5 py-1 text-xs font-semibold text-emerald-300 shadow">
                  <Sparkles className="h-3.5 w-3.5" />
                  {copy.ballSaveActive}
                </div>
              )}

              {/* Ready hint banner */}
              {uiSnapshot.phase === 'ready' && (
                <div className="pointer-events-none absolute inset-x-4 bottom-24 rounded-xl border border-sky-400/40 bg-slate-950/80 px-3 py-2 text-center text-xs font-medium text-sky-200 backdrop-blur-sm">
                  {copy.readyHint}
                </div>
              )}

              {/* Ball lost overlay */}
              {uiSnapshot.phase === 'ball_lost' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35">
                  <div className="rounded-xl border border-amber-400/50 bg-slate-900/90 px-5 py-3 text-sm font-semibold text-amber-300 shadow-lg">
                    {copy.ballLostHint}
                  </div>
                </div>
              )}

              {/* Paused overlay */}
              {uiSnapshot.phase === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/65 backdrop-blur-[2px]">
                  <p className="text-xl font-bold text-white">{copy.pausedHint}</p>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-sky-400"
                  >
                    <Play className="h-4 w-4" />
                    {copy.resume}
                  </button>
                </div>
              )}

              {/* Game Over overlay */}
              {uiSnapshot.phase === 'gameover' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/75 px-6 text-center backdrop-blur-sm">
                  <Trophy className="h-10 w-10 text-amber-400" />
                  <div>
                    <h2 className="text-2xl font-bold text-white">{copy.gameOverTitle}</h2>
                    <p className="mt-2 text-xs uppercase tracking-wider text-slate-400">
                      {copy.finalScore}
                    </p>
                    <p className="font-mono text-4xl font-extrabold text-amber-300">
                      {uiSnapshot.score.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      {copy.bestScore}: {uiSnapshot.bestScore.toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-amber-400"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.playAgain}
                  </button>
                </div>
              )}
            </div>

            {/* Mobile / Touch Action Bar */}
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onPointerDown={() => pressFlipper('left', true)}
                onPointerUp={() => pressFlipper('left', false)}
                onPointerLeave={() => pressFlipper('left', false)}
                onPointerCancel={() => pressFlipper('left', false)}
                className="flex items-center justify-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/10 py-3 text-sm font-semibold text-sky-700 transition active:scale-95 active:bg-sky-500/30 dark:text-sky-300 touch-none select-none"
              >
                <ChevronLeft className="h-4 w-4" />
                {copy.leftFlipper}
              </button>

              <button
                type="button"
                onPointerDown={startCharge}
                onPointerUp={releaseCharge}
                onPointerLeave={() => {
                  if (stateRef.current.plungerCharging) releaseCharge()
                }}
                onPointerCancel={() => {
                  if (stateRef.current.plungerCharging) releaseCharge()
                }}
                disabled={uiSnapshot.phase !== 'ready'}
                className="flex items-center justify-center gap-1 rounded-xl border border-amber-500/50 bg-amber-500/20 py-3 text-sm font-bold text-amber-800 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:text-amber-300 touch-none select-none"
              >
                <Zap className="h-4 w-4" />
                {copy.launchHold}
              </button>

              <button
                type="button"
                onPointerDown={() => pressFlipper('right', true)}
                onPointerUp={() => pressFlipper('right', false)}
                onPointerLeave={() => pressFlipper('right', false)}
                onPointerCancel={() => pressFlipper('right', false)}
                className="flex items-center justify-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/10 py-3 text-sm font-semibold text-sky-700 transition active:scale-95 active:bg-sky-500/30 dark:text-sky-300 touch-none select-none"
              >
                {copy.rightFlipper}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right side dashboard */}
          <div className="flex flex-col gap-4">
            {/* Scoreboard card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {copy.phaseLabel[uiSnapshot.phase]}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-gray-400" />
                    )}
                    {soundEnabled ? copy.soundOn : copy.soundOff}
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    disabled={uiSnapshot.phase !== 'playing' && uiSnapshot.phase !== 'paused'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {uiSnapshot.phase === 'paused' ? (
                      <Play className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                    {uiSnapshot.phase === 'paused' ? copy.resume : copy.pause}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {copy.restart}
                  </button>
                </div>
              </div>

              {/* Big score display */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950 p-4 text-white">
                  <div className="text-xs uppercase tracking-wider text-slate-400">{copy.score}</div>
                  <div className="mt-1 font-mono text-3xl font-extrabold text-amber-300">
                    {uiSnapshot.score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-100 p-4 dark:bg-gray-800/80">
                  <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {copy.bestScore}
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {uiSnapshot.bestScore.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Secondary metrics */}
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.balls}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {Array.from({ length: uiSnapshot.maxLives }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-4 w-4 rounded-full border ${
                          idx < uiSnapshot.lives
                            ? 'border-sky-300 bg-gradient-to-br from-white via-slate-300 to-slate-600 shadow-sm'
                            : 'border-gray-300 bg-gray-200 opacity-40 dark:border-gray-700 dark:bg-gray-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.multiplier}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-400">
                    {uiSnapshot.multiplier}×
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.combo}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-cyan-600 dark:text-cyan-400">
                    {uiSnapshot.combo}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.hits}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-gray-900 dark:text-gray-100">
                    {uiSnapshot.bumperHits}
                  </div>
                </div>
              </div>

              {/* Plunger charge bar */}
              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{copy.power}</span>
                  <span className="font-mono">{Math.round(uiSnapshot.plungerPower * 100)}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-[width] duration-75"
                    style={{ width: `${Math.round(uiSnapshot.plungerPower * 100)}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                {copy.quickStatus[uiSnapshot.phase]}
              </p>
            </div>

            {/* Controls & Rules cards */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Info className="h-4 w-4 text-brand-500" />
                {copy.controlsTitle}
              </h2>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                {copy.controlsList.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <h2 className="mt-5 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Trophy className="h-4 w-4 text-amber-500" />
                {copy.rulesTitle}
              </h2>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                {copy.rulesList.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
