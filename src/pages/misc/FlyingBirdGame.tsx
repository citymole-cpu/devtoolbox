import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Award,
  Bird,
  Info,
  Pause,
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
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  FIXED_STEP_MS,
  FLOOR_Y,
  GROUND_HEIGHT,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createGame,
  flap,
  resetGame,
  setDifficulty,
  stepGame,
  togglePause,
  type FlyingBirdCollisionReason,
  type FlyingBirdDifficulty,
  type FlyingBirdMedal,
  type FlyingBirdState,
} from '../../lib/flyingBirdGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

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

interface CopyPack {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestLabel: string
  sessionBestLabel: string
  statusLabel: string
  statusReady: string
  statusPlaying: string
  statusPaused: string
  statusOver: string
  difficultyLabel: string
  difficultyNames: Record<FlyingBirdDifficulty, string>
  difficultyMeta: Record<FlyingBirdDifficulty, string>
  actionFlap: string
  actionStart: string
  actionPause: string
  actionResume: string
  actionRestart: string
  soundOn: string
  soundOff: string
  readyTitle: string
  readyHint: string
  pausedTitle: string
  pausedHint: string
  gameOverTitle: string
  newBestBadge: string
  medalLabel: string
  medalNames: Record<FlyingBirdMedal, string>
  reasonLabel: string
  reasons: Record<Exclude<FlyingBirdCollisionReason, null>, string>
  sessionStatsTitle: string
  runsLabel: string
  totalPipesLabel: string
  avgScoreLabel: string
  controlsTitle: string
  controlsItems: string[]
  medalGuideTitle: string
  medalGuideItems: { tier: FlyingBirdMedal; req: string }[]
  tipNote: string
}

const COPY: Record<SupportedLocale, CopyPack> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不上传 · 不保存',
    privacyNote: '所有物理演算与分数记录均在当前页面内存中完成，不发起网络请求，也不写入 localStorage。',
    scoreLabel: '当前得分',
    bestLabel: '本难度最佳',
    sessionBestLabel: '会话最高分',
    statusLabel: '状态',
    statusReady: '待命',
    statusPlaying: '飞行中',
    statusPaused: '已暂停',
    statusOver: '已结束',
    difficultyLabel: '难度模式',
    difficultyNames: {
      easy: '轻松',
      normal: '标准',
      hard: '挑战',
    },
    difficultyMeta: {
      easy: '慢速 · 宽间隙',
      normal: '均衡速度 · 标准间隙',
      hard: '高速 · 窄间隙',
    },
    actionFlap: '扇翅',
    actionStart: '开始飞行',
    actionPause: '暂停 (P)',
    actionResume: '继续 (P)',
    actionRestart: '重新开始 (R)',
    soundOn: '音效开',
    soundOff: '音效关',
    readyTitle: '飞翔小鸟',
    readyHint: '点击画面或按 空格键 起飞扇翅',
    pausedTitle: '游戏已暂停',
    pausedHint: '按 P 或点击继续按钮恢复飞行',
    gameOverTitle: '飞行结束',
    newBestBadge: '新纪录！',
    medalLabel: '奖牌',
    medalNames: {
      none: '暂无',
      bronze: '铜牌',
      silver: '银牌',
      gold: '金牌',
      platinum: '白金',
    },
    reasonLabel: '结束原因',
    reasons: {
      pipe: '撞到管道',
      ground: '落到地面',
      ceiling: '碰触顶部',
    },
    sessionStatsTitle: '本页会话统计',
    runsLabel: '已玩局数',
    totalPipesLabel: '累计穿管',
    avgScoreLabel: '平均得分',
    controlsTitle: '操作说明',
    controlsItems: [
      '鼠标点击 / 触屏轻点画布：扇翅爬升',
      '空格键 / ↑ / W：扇翅爬升（待命时直接开飞）',
      'P 键：暂停 / 继续当前飞行',
      'R 键：立即重置并开始新局',
      '飞过每组管道中心计 1 分，刷新本页内存最佳分',
    ],
    medalGuideTitle: '奖牌门槛',
    medalGuideItems: [
      { tier: 'bronze', req: '≥ 10 分' },
      { tier: 'silver', req: '≥ 25 分' },
      { tier: 'gold', req: '≥ 50 分' },
      { tier: 'platinum', req: '≥ 100 分' },
    ],
    tipNote: '小技巧：轻点保持节奏，提前在管道间隙下半段轻扇一次，比猛冲更容易稳过窄口。',
  },
  'en-US': {
    privacyBadge: 'Local Only · No Upload · No Save',
    privacyNote: 'Physics and scores run strictly in page memory. Zero network requests and zero localStorage writes.',
    scoreLabel: 'Score',
    bestLabel: 'Mode Best',
    sessionBestLabel: 'Session Best',
    statusLabel: 'Status',
    statusReady: 'Ready',
    statusPlaying: 'Flying',
    statusPaused: 'Paused',
    statusOver: 'Game Over',
    difficultyLabel: 'Difficulty',
    difficultyNames: {
      easy: 'Easy',
      normal: 'Normal',
      hard: 'Hard',
    },
    difficultyMeta: {
      easy: 'Slow · Wide gap',
      normal: 'Balanced · Standard gap',
      hard: 'Fast · Tight gap',
    },
    actionFlap: 'Flap',
    actionStart: 'Start Flight',
    actionPause: 'Pause (P)',
    actionResume: 'Resume (P)',
    actionRestart: 'Restart (R)',
    soundOn: 'SFX On',
    soundOff: 'SFX Off',
    readyTitle: 'Flying Bird',
    readyHint: 'Click, tap, or press Space to flap',
    pausedTitle: 'Game Paused',
    pausedHint: 'Press P or click Resume to keep flying',
    gameOverTitle: 'Run Finished',
    newBestBadge: 'New Best!',
    medalLabel: 'Medal',
    medalNames: {
      none: 'None',
      bronze: 'Bronze',
      silver: 'Silver',
      gold: 'Gold',
      platinum: 'Platinum',
    },
    reasonLabel: 'Cause',
    reasons: {
      pipe: 'Hit a pipe',
      ground: 'Touched ground',
      ceiling: 'Hit ceiling',
    },
    sessionStatsTitle: 'Session Stats (In Memory)',
    runsLabel: 'Runs',
    totalPipesLabel: 'Pipes Cleared',
    avgScoreLabel: 'Average',
    controlsTitle: 'Controls',
    controlsItems: [
      'Click or tap canvas: flap upward',
      'Space / Arrow Up / W: flap (auto-starts when ready)',
      'P: pause or resume flight',
      'R: restart immediately',
      'Each cleared pipe awards 1 point and updates your in-memory best',
    ],
    medalGuideTitle: 'Medal Tiers',
    medalGuideItems: [
      { tier: 'bronze', req: '≥ 10 pts' },
      { tier: 'silver', req: '≥ 25 pts' },
      { tier: 'gold', req: '≥ 50 pts' },
      { tier: 'platinum', req: '≥ 100 pts' },
    ],
    tipNote: 'Tip: Use steady, light taps and aim slightly below the center of the gap before flapping through.',
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結・送信なし・保存なし',
    privacyNote: '物理演算とスコアはすべてページ内メモリで処理され、通信や localStorage への書き込みは行いません。',
    scoreLabel: 'スコア',
    bestLabel: '難易度ベスト',
    sessionBestLabel: '最高記録',
    statusLabel: '状態',
    statusReady: '待機中',
    statusPlaying: '飛行中',
    statusPaused: '一時停止',
    statusOver: '終了',
    difficultyLabel: '難易度',
    difficultyNames: {
      easy: 'イージー',
      normal: 'スタンダード',
      hard: 'ハード',
    },
    difficultyMeta: {
      easy: '低速・広いすき間',
      normal: '標準速度・標準すき間',
      hard: '高速・狭いすき間',
    },
    actionFlap: 'はばたく',
    actionStart: 'スタート',
    actionPause: '一時停止 (P)',
    actionResume: '再開 (P)',
    actionRestart: 'リスタート (R)',
    soundOn: '効果音オン',
    soundOff: '効果音オフ',
    readyTitle: '空を飛ぶ鳥',
    readyHint: 'クリック・タップ・Space で羽ばたきます',
    pausedTitle: '一時停止中',
    pausedHint: 'P キーまたは再開ボタンで飛行を続けます',
    gameOverTitle: '飛行終了',
    newBestBadge: 'ベスト更新！',
    medalLabel: 'メダル',
    medalNames: {
      none: 'なし',
      bronze: 'ブロンズ',
      silver: 'シルバー',
      gold: 'ゴールド',
      platinum: 'プラチナ',
    },
    reasonLabel: '終了理由',
    reasons: {
      pipe: 'パイプに衝突',
      ground: '地面に接触',
      ceiling: '天井に接触',
    },
    sessionStatsTitle: 'セッション記録（メモリ内）',
    runsLabel: 'プレイ回数',
    totalPipesLabel: '通過パイプ数',
    avgScoreLabel: '平均スコア',
    controlsTitle: '操作方法',
    controlsItems: [
      'キャンバスをクリック／タップ：羽ばたく',
      'Space / ↑ / W：羽ばたく（待機中はそのまま開始）',
      'P キー：一時停止／再開',
      'R キー：すぐリセットして再挑戦',
      'パイプを通過すると +1 点、最高記録はメモリ内のみ保持',
    ],
    medalGuideTitle: 'メダル基準',
    medalGuideItems: [
      { tier: 'bronze', req: '10 点以上' },
      { tier: 'silver', req: '25 点以上' },
      { tier: 'gold', req: '50 点以上' },
      { tier: 'platinum', req: '100 点以上' },
    ],
    tipNote: 'コツ：連打するより一定リズムですき間のやや下側から軽く羽ばたくと安定します。',
  },
}

const MEDAL_STYLES: Record<FlyingBirdMedal, { bg: string; ring: string; text: string }> = {
  none: { bg: 'bg-gray-200 dark:bg-gray-700', ring: 'border-gray-300 dark:border-gray-600', text: 'text-gray-500 dark:text-gray-300' },
  bronze: { bg: 'bg-amber-600', ring: 'border-amber-300', text: 'text-amber-50' },
  silver: { bg: 'bg-slate-400', ring: 'border-slate-200', text: 'text-white' },
  gold: { bg: 'bg-yellow-400', ring: 'border-yellow-200', text: 'text-yellow-950' },
  platinum: { bg: 'bg-cyan-300', ring: 'border-white', text: 'text-cyan-950' },
}

function playSynthSfx(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  kind: 'flap' | 'score' | 'hit' | 'medal',
) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx()
    }
    const ctx = ctxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    const now = ctx.currentTime

    if (kind === 'flap') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(340, now)
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.085)
      gain.gain.setValueAtTime(0.09, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.1)
    } else if (kind === 'score') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(587.33, now)
      osc.frequency.setValueAtTime(880, now + 0.065)
      gain.gain.setValueAtTime(0.11, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.23)
    } else if (kind === 'medal') {
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        const t = now + idx * 0.06
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0.08, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.26)
      })
    } else if (kind === 'hit') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(190, now)
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.19)
      gain.gain.setValueAtTime(0.13, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.22)
    }
  } catch {
    // Ignore audio errors in restricted environments
  }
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

function renderScene(
  ctx: CanvasRenderingContext2D,
  state: FlyingBirdState,
  particles: Particle[],
  shakeOffset: { x: number; y: number },
  scorePopScale: number,
) {
  ctx.save()
  ctx.translate(shakeOffset.x, shakeOffset.y)

  // Sky background gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y)
  skyGrad.addColorStop(0, '#38bdf8')
  skyGrad.addColorStop(0.55, '#7dd3fc')
  skyGrad.addColorStop(0.92, '#e0f2fe')
  skyGrad.addColorStop(1, '#fef9c3')
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, WORLD_WIDTH, FLOOR_Y)

  // Subtle sun glow in upper right
  const sunGrad = ctx.createRadialGradient(340, 88, 10, 340, 88, 92)
  sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)')
  sunGrad.addColorStop(0.38, 'rgba(254, 240, 138, 0.35)')
  sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)')
  ctx.fillStyle = sunGrad
  ctx.beginPath()
  ctx.arc(340, 88, 92, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.arc(340, 88, 22, 0, Math.PI * 2)
  ctx.fill()

  // Parallax clouds
  const cloudSets = [
    { x: 60, y: 112, s: 1.0 },
    { x: 230, y: 78, s: 0.8 },
    { x: 380, y: 150, s: 1.1 },
    { x: 150, y: 205, s: 0.65 },
  ]
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
  for (const c of cloudSets) {
    let cx = (c.x - state.cloudOffset) % (WORLD_WIDTH + 120)
    if (cx < -70) cx += WORLD_WIDTH + 120
    const r = 18 * c.s
    ctx.beginPath()
    ctx.arc(cx, c.y, r, 0, Math.PI * 2)
    ctx.arc(cx + r * 0.95, c.y - r * 0.32, r * 0.85, 0, Math.PI * 2)
    ctx.arc(cx + r * 1.9, c.y, r * 0.78, 0, Math.PI * 2)
    ctx.arc(cx - r * 0.82, c.y + r * 0.12, r * 0.7, 0, Math.PI * 2)
    ctx.fill()
  }

  // Distant rolling hills silhouette
  ctx.fillStyle = '#bae6fd'
  ctx.beginPath()
  ctx.moveTo(0, FLOOR_Y)
  for (let x = 0; x <= WORLD_WIDTH; x += 20) {
    const h = Math.sin((x + state.cloudOffset * 0.4) * 0.021) * 18 + 64
    ctx.lineTo(x, FLOOR_Y - h)
  }
  ctx.lineTo(WORLD_WIDTH, FLOOR_Y)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#86efac'
  ctx.beginPath()
  ctx.moveTo(0, FLOOR_Y)
  for (let x = 0; x <= WORLD_WIDTH; x += 18) {
    const h = Math.cos((x + state.groundOffset * 0.35) * 0.028) * 11 + 30
    ctx.lineTo(x, FLOOR_Y - h)
  }
  ctx.lineTo(WORLD_WIDTH, FLOOR_Y)
  ctx.closePath()
  ctx.fill()

  // Pipes
  const capOverhang = 5
  const capHeight = 26
  for (const pipe of state.pipes) {
    const gapTop = pipe.gapCenterY - pipe.gapHeight / 2
    const gapBottom = pipe.gapCenterY + pipe.gapHeight / 2
    const px = pipe.x
    const pw = pipe.width

    const bodyGrad = ctx.createLinearGradient(px, 0, px + pw, 0)
    bodyGrad.addColorStop(0, '#16a34a')
    bodyGrad.addColorStop(0.2, '#4ade80')
    bodyGrad.addColorStop(0.45, '#22c55e')
    bodyGrad.addColorStop(0.85, '#15803d')
    bodyGrad.addColorStop(1, '#14532d')

    // Upper pipe body & cap
    if (gapTop > 0) {
      const bodyH = Math.max(0, gapTop - capHeight)
      if (bodyH > 0) {
        ctx.fillStyle = bodyGrad
        ctx.fillRect(px, 0, pw, bodyH)
        ctx.strokeStyle = '#14532d'
        ctx.lineWidth = 2.2
        ctx.strokeRect(px, -2, pw, bodyH + 2)
      }
      ctx.fillStyle = bodyGrad
      drawRoundedRect(ctx, px - capOverhang, gapTop - capHeight, pw + capOverhang * 2, capHeight, 5)
      ctx.fill()
      ctx.strokeStyle = '#14532d'
      ctx.lineWidth = 2.2
      ctx.stroke()

      // Highlight strip on cap
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
      ctx.fillRect(px - capOverhang + 9, gapTop - capHeight + 4, 8, capHeight - 8)
    }

    // Lower pipe body & cap
    if (gapBottom < FLOOR_Y) {
      const lowerBodyY = gapBottom + capHeight
      const lowerBodyH = Math.max(0, FLOOR_Y - lowerBodyY)
      if (lowerBodyH > 0) {
        ctx.fillStyle = bodyGrad
        ctx.fillRect(px, lowerBodyY, pw, lowerBodyH)
        ctx.strokeStyle = '#14532d'
        ctx.lineWidth = 2.2
        ctx.strokeRect(px, lowerBodyY, pw, lowerBodyH + 2)
      }
      ctx.fillStyle = bodyGrad
      drawRoundedRect(ctx, px - capOverhang, gapBottom, pw + capOverhang * 2, capHeight, 5)
      ctx.fill()
      ctx.strokeStyle = '#14532d'
      ctx.lineWidth = 2.2
      ctx.stroke()

      // Highlight strip on cap
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
      ctx.fillRect(px - capOverhang + 9, gapBottom + 4, 8, capHeight - 8)
    }
  }

  // Ground layer
  const soilGrad = ctx.createLinearGradient(0, FLOOR_Y + 20, 0, WORLD_HEIGHT)
  soilGrad.addColorStop(0, '#ded895')
  soilGrad.addColorStop(1, '#c2b66d')
  ctx.fillStyle = soilGrad
  ctx.fillRect(0, FLOOR_Y + 18, WORLD_WIDTH, GROUND_HEIGHT - 18)

  // Turf top strip
  ctx.fillStyle = '#65a30d'
  ctx.fillRect(0, FLOOR_Y, WORLD_WIDTH, 18)
  ctx.fillStyle = '#84cc16'
  ctx.fillRect(0, FLOOR_Y + 2, WORLD_WIDTH, 6)

  // Scrolling diagonal turf chevrons
  ctx.fillStyle = '#4d7c0f'
  const stripeW = 24
  const offset = state.groundOffset % (stripeW * 2)
  for (let x = -stripeW * 2; x < WORLD_WIDTH + stripeW * 2; x += stripeW * 2) {
    const sx = x - offset
    ctx.beginPath()
    ctx.moveTo(sx, FLOOR_Y)
    ctx.lineTo(sx + stripeW * 0.85, FLOOR_Y)
    ctx.lineTo(sx + stripeW * 0.35, FLOOR_Y + 18)
    ctx.lineTo(sx - stripeW * 0.5, FLOOR_Y + 18)
    ctx.closePath()
    ctx.fill()
  }

  // Ground border line
  ctx.fillStyle = '#3f6212'
  ctx.fillRect(0, FLOOR_Y, WORLD_WIDTH, 2.5)
  ctx.fillStyle = '#a16207'
  ctx.fillRect(0, FLOOR_Y + 18, WORLD_WIDTH, 2.5)

  // Particles behind/around bird
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife)
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Animated bird
  const b = state.bird
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.rotate(b.rotation)

  // Tail feathers
  ctx.fillStyle = '#f59e0b'
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-14, -2)
  ctx.lineTo(-24, -7)
  ctx.lineTo(-22, 2)
  ctx.lineTo(-25, 7)
  ctx.lineTo(-13, 6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Bird body
  const bodyGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 18)
  bodyGrad.addColorStop(0, '#fef08a')
  bodyGrad.addColorStop(0.55, '#facc15')
  bodyGrad.addColorStop(1, '#eab308')
  ctx.fillStyle = bodyGrad
  ctx.beginPath()
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 2.2
  ctx.stroke()

  // Cream belly patch
  ctx.fillStyle = '#fef9c3'
  ctx.beginPath()
  ctx.ellipse(1, 5.5, 11.5, 6.5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Wing (animated flap)
  const wingAngle = Math.sin(b.wingPhase) * 0.68
  ctx.save()
  ctx.translate(-3, 2)
  ctx.rotate(wingAngle)
  ctx.fillStyle = '#fde68a'
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.9
  ctx.beginPath()
  ctx.ellipse(-2, 0, 10.5, 6.5, -0.18, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Eye
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(7.5, -4.5, 5.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.6
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.beginPath()
  ctx.arc(9.2, -4.5, 2.3, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(10.0, -5.6, 0.9, 0, Math.PI * 2)
  ctx.fill()

  // Beak
  ctx.fillStyle = '#f97316'
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1.7
  ctx.beginPath()
  ctx.moveTo(12, -1)
  ctx.lineTo(23, 2)
  ctx.lineTo(12, 6.5)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Cheek blush
  ctx.fillStyle = 'rgba(248, 113, 113, 0.45)'
  ctx.beginPath()
  ctx.ellipse(4.5, 3, 3.2, 1.9, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // Live large score readout during play/pause
  if (state.status === 'playing' || state.status === 'paused') {
    ctx.save()
    ctx.translate(WORLD_WIDTH / 2, 72)
    ctx.scale(scorePopScale, scorePopScale)
    ctx.font = '800 46px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 6
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)'
    ctx.strokeText(String(state.score), 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(String(state.score), 0, 0)
    ctx.restore()
  }

  ctx.restore()
}

export default function FlyingBirdGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const stateRef = useRef<FlyingBirdState>(createGame())
  const particlesRef = useRef<Particle[]>([])
  const accumulatorRef = useRef<number>(0)
  const lastFrameRef = useRef<number>(0)
  const shakeRef = useRef<number>(0)
  const scorePopRef = useRef<number>(1)
  const sfxEnabledRef = useRef<boolean>(true)
  const sessionStatsRef = useRef({ runs: 0, totalPipes: 0, totalScore: 0 })

  const [uiState, setUiState] = useState<FlyingBirdState>(() => stateRef.current)
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true)
  const [sessionStats, setSessionStats] = useState({ runs: 0, totalPipes: 0, totalScore: 0 })

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled
  }, [sfxEnabled])

  const syncUi = useCallback((next: FlyingBirdState) => {
    setUiState(next)
  }, [])

  const spawnBurst = useCallback((x: number, y: number, count: number, palette: string[]) => {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6
      const speed = 50 + Math.random() * 140
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 3.5,
        color: palette[i % palette.length],
      })
    }
  }, [])

  const handleFlap = useCallback(() => {
    const prev = stateRef.current
    if (prev.status === 'over' || prev.status === 'paused') return
    const next = flap(prev)
    if (next === prev) return
    stateRef.current = next
    spawnBurst(next.bird.x - 10, next.bird.y + 4, 6, ['#fef08a', '#ffffff', '#fde68a'])
    if (sfxEnabledRef.current) {
      playSynthSfx(audioCtxRef, 'flap')
    }
    syncUi(next)
  }, [spawnBurst, syncUi])

  const handleTogglePause = useCallback(() => {
    const prev = stateRef.current
    const next = togglePause(prev)
    if (next === prev) return
    stateRef.current = next
    accumulatorRef.current = 0
    syncUi(next)
  }, [syncUi])

  const handleRestart = useCallback(
    (startImmediately = false) => {
      const next = resetGame(stateRef.current, { keepBest: true, startImmediately })
      stateRef.current = next
      particlesRef.current = []
      accumulatorRef.current = 0
      shakeRef.current = 0
      scorePopRef.current = 1
      if (startImmediately && sfxEnabledRef.current) {
        playSynthSfx(audioCtxRef, 'flap')
      }
      syncUi(next)
    },
    [syncUi],
  )

  const handleDifficultyChange = useCallback(
    (diff: FlyingBirdDifficulty) => {
      const next = setDifficulty(stateRef.current, diff)
      if (next === stateRef.current) return
      stateRef.current = next
      particlesRef.current = []
      accumulatorRef.current = 0
      shakeRef.current = 0
      syncUi(next)
    },
    [syncUi],
  )

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        if (stateRef.current.status === 'over') {
          handleRestart(true)
        } else if (stateRef.current.status === 'paused') {
          handleTogglePause()
        } else {
          handleFlap()
        }
      } else if (e.code === 'KeyP') {
        e.preventDefault()
        handleTogglePause()
      } else if (e.code === 'KeyR') {
        e.preventDefault()
        handleRestart(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleFlap, handleRestart, handleTogglePause])

  // Animation & fixed-timestep simulation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = WORLD_WIDTH * dpr
    canvas.height = WORLD_HEIGHT * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    lastFrameRef.current = performance.now()

    const loop = (now: number) => {
      const rawDtMs = now - lastFrameRef.current
      lastFrameRef.current = now
      const clampedDtMs = Math.min(Math.max(rawDtMs, 0), 100)
      const dtSec = clampedDtMs / 1000

      accumulatorRef.current += clampedDtMs
      let stepsThisFrame = 0
      while (accumulatorRef.current >= FIXED_STEP_MS && stepsThisFrame < 5) {
        const prev = stateRef.current
        const res = stepGame(prev, 1)
        accumulatorRef.current -= FIXED_STEP_MS
        stepsThisFrame += 1

        if (res.state !== prev) {
          stateRef.current = res.state

          if (res.scored > 0) {
            scorePopRef.current = 1.38
            spawnBurst(res.state.bird.x + 12, res.state.bird.y - 10, 10, ['#fde047', '#ffffff', '#4ade80'])
            if (sfxEnabledRef.current) {
              playSynthSfx(audioCtxRef, 'score')
            }
            syncUi(res.state)
          }

          if (res.collided) {
            shakeRef.current = 9
            spawnBurst(res.state.bird.x, res.state.bird.y, 16, ['#facc15', '#f97316', '#ffffff', '#ef4444'])
            sessionStatsRef.current = {
              runs: sessionStatsRef.current.runs + 1,
              totalPipes: sessionStatsRef.current.totalPipes + res.state.pipesPassed,
              totalScore: sessionStatsRef.current.totalScore + res.state.score,
            }
            setSessionStats({ ...sessionStatsRef.current })
            if (sfxEnabledRef.current) {
              playSynthSfx(audioCtxRef, 'hit')
              if (res.state.medal !== 'none') {
                setTimeout(() => playSynthSfx(audioCtxRef, 'medal'), 180)
              }
            }
            syncUi(res.state)
          } else if (res.state.status !== prev.status) {
            syncUi(res.state)
          }
        }
      }

      // Decay score pop & shake
      scorePopRef.current = 1 + (scorePopRef.current - 1) * Math.pow(0.002, dtSec)
      if (Math.abs(scorePopRef.current - 1) < 0.005) scorePopRef.current = 1
      shakeRef.current = Math.max(0, shakeRef.current - dtSec * 36)

      // Update particles
      const alive: Particle[] = []
      for (const p of particlesRef.current) {
        const nextLife = p.life - dtSec
        if (nextLife > 0) {
          alive.push({
            ...p,
            x: p.x + p.vx * dtSec,
            y: p.y + p.vy * dtSec,
            vy: p.vy + 260 * dtSec,
            life: nextLife,
          })
        }
      }
      particlesRef.current = alive

      const shakeOffset =
        shakeRef.current > 0
          ? {
              x: (Math.random() - 0.5) * shakeRef.current * 2,
              y: (Math.random() - 0.5) * shakeRef.current * 2,
            }
          : { x: 0, y: 0 }

      renderScene(ctx, stateRef.current, particlesRef.current, shakeOffset, scorePopRef.current)
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [spawnBurst, syncUi])

  const statusText =
    uiState.status === 'ready'
      ? copy.statusReady
      : uiState.status === 'playing'
        ? copy.statusPlaying
        : uiState.status === 'paused'
          ? copy.statusPaused
          : copy.statusOver

  const avgScore =
    sessionStats.runs > 0
      ? (sessionStats.totalScore / sessionStats.runs).toFixed(1)
      : '0.0'

  const activeCfg = DIFFICULTY_CONFIGS[uiState.difficulty]

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy / offline badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 font-medium text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{copy.privacyBadge}</span>
          </div>
          <p className="text-xs text-emerald-700/90 dark:text-emerald-400/90">
            {copy.privacyNote}
          </p>
        </div>

        {/* Main responsive layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] gap-5 items-start">
          {/* Canvas game card */}
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="relative w-full max-w-[420px] aspect-[420/640] overflow-hidden rounded-xl border border-sky-200 dark:border-gray-700 shadow-inner select-none">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  e.preventDefault()
                  if (uiState.status === 'ready' || uiState.status === 'playing') {
                    handleFlap()
                  }
                }}
                className="block w-full h-full touch-none cursor-pointer"
                aria-label="Flying Bird Game Canvas"
              />

              {/* Ready overlay */}
              {uiState.status === 'ready' && (
                <div className="pointer-events-none absolute inset-x-4 top-1/4 flex flex-col items-center gap-3 rounded-2xl bg-slate-900/45 backdrop-blur-[2px] px-5 py-6 text-center text-white shadow-lg">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow">
                    <Bird className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight drop-shadow">
                    {copy.readyTitle}
                  </h2>
                  <p className="text-sm font-medium text-sky-100">{copy.readyHint}</p>
                  <button
                    type="button"
                    onClick={handleFlap}
                    className="pointer-events-auto mt-1 inline-flex items-center gap-2 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 px-6 py-2.5 text-sm font-bold text-amber-950 shadow-md transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {copy.actionStart}
                  </button>
                </div>
              )}

              {/* Pause overlay */}
              {uiState.status === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/55 backdrop-blur-[2px] p-6 text-center text-white">
                  <Pause className="w-10 h-10 text-amber-300" />
                  <h2 className="text-2xl font-bold">{copy.pausedTitle}</h2>
                  <p className="text-sm text-gray-200">{copy.pausedHint}</p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 px-4 py-2 text-sm font-semibold text-amber-950 transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {copy.actionResume}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRestart(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 px-4 py-2 text-sm font-semibold text-white transition"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {copy.actionRestart}
                    </button>
                  </div>
                </div>
              )}

              {/* Game Over overlay */}
              {uiState.status === 'over' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-5">
                  <div className="w-full max-w-[310px] rounded-2xl border border-amber-200/70 bg-white/95 dark:bg-gray-900/95 p-5 text-center shadow-2xl">
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-extrabold text-gray-900 dark:text-gray-100">
                        {copy.gameOverTitle}
                      </h2>
                      {uiState.newBest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          <Sparkles className="w-3 h-3" />
                          {copy.newBestBadge}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-amber-50 dark:bg-gray-800/80 p-4 border border-amber-200/60 dark:border-gray-700">
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          {copy.medalLabel}
                        </span>
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-inner ${MEDAL_STYLES[uiState.medal].bg} ${MEDAL_STYLES[uiState.medal].ring} ${MEDAL_STYLES[uiState.medal].text}`}
                        >
                          <Award className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                          {copy.medalNames[uiState.medal]}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col gap-2 text-right">
                        <div>
                          <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            {copy.scoreLabel}
                          </div>
                          <div className="text-2xl font-black tabular-nums text-gray-900 dark:text-white">
                            {uiState.score}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            {copy.bestLabel}
                          </div>
                          <div className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                            {uiState.bestByDifficulty[uiState.difficulty]}
                          </div>
                        </div>
                      </div>
                    </div>

                    {uiState.collisionReason && (
                      <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                        {copy.reasonLabel}:{' '}
                        <span className="font-semibold text-gray-700 dark:text-gray-200">
                          {copy.reasons[uiState.collisionReason]}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 flex justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleRestart(true)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] px-4 py-2.5 text-sm font-bold text-amber-950 shadow transition"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {copy.actionRestart}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action bar under canvas */}
            <div className="flex w-full max-w-[420px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFlap}
                  disabled={uiState.status === 'over' || uiState.status === 'paused'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-2 text-sm font-medium text-white transition"
                >
                  <Bird className="w-4 h-4" />
                  {copy.actionFlap}
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  disabled={uiState.status === 'ready' || uiState.status === 'over'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 transition"
                >
                  {uiState.status === 'paused' ? (
                    <>
                      <Play className="w-4 h-4" />
                      {copy.actionResume}
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      {copy.actionPause}
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRestart(false)}
                  title={copy.actionRestart}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSfxEnabled((v) => !v)}
                  title={sfxEnabled ? copy.soundOn : copy.soundOff}
                  aria-pressed={sfxEnabled}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    sfxEnabled
                      ? 'border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right side dashboard & info */}
          <div className="flex flex-col gap-4">
            {/* Live stats cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900 dark:text-white">
                  {uiState.score}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.bestLabel}</div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                  {uiState.bestByDifficulty[uiState.difficulty]}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>{copy.sessionBestLabel}</span>
                </div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {uiState.bestScore}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statusLabel}</div>
                <div className="mt-1.5 text-sm font-bold text-gray-900 dark:text-gray-100">
                  {statusText}
                </div>
              </div>
            </div>

            {/* Difficulty selector */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {copy.difficultyLabel}
                </h3>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {activeCfg.speedPxPerSec}px/s · gap {activeCfg.pipeGap}px
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_ORDER.map((diff) => {
                  const selected = uiState.difficulty === diff
                  const locked = uiState.status === 'playing' || uiState.status === 'paused'
                  return (
                    <button
                      key={diff}
                      type="button"
                      disabled={locked}
                      onClick={() => handleDifficultyChange(diff)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      } ${locked ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <span className="text-sm font-semibold">{copy.difficultyNames[diff]}</span>
                      <span className="mt-0.5 text-[11px] opacity-80">
                        {copy.difficultyMeta[diff]}
                      </span>
                      <span className="mt-1.5 text-[11px] font-mono opacity-75">
                        Best: {uiState.bestByDifficulty[diff]}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Session stats */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                {copy.sessionStatsTitle}
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.runsLabel}</div>
                  <div className="mt-1 text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                    {sessionStats.runs}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.totalPipesLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                    {sessionStats.totalPipes}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.avgScoreLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                    {avgScore}
                  </div>
                </div>
              </div>
            </div>

            {/* Medal guide */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                {copy.medalGuideTitle}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {copy.medalGuideItems.map((item) => (
                  <div
                    key={item.tier}
                    className="flex items-center gap-2 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 px-2.5 py-2"
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${MEDAL_STYLES[item.tier].bg} ${MEDAL_STYLES[item.tier].ring} ${MEDAL_STYLES[item.tier].text}`}
                    >
                      <Award className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">
                        {copy.medalNames[item.tier]}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">{item.req}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Controls & tips */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Info className="w-4 h-4 text-brand-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {copy.controlsTitle}
                </h3>
              </div>
              <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400 list-disc pl-5">
                {copy.controlsItems.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="mt-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
                {copy.tipNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
