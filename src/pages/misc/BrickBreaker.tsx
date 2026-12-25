import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Award,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  ChevronRight,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BRICK_PALETTE,
  FIXED_STEP_MS,
  TOTAL_LEVELS,
  advanceLevel,
  createGame,
  launchBall,
  movePaddle,
  restartGame,
  setLevel,
  stepGame,
  togglePause,
  type BrickBreakerState,
  type BrickEvent,
  type PowerUpType,
  type SupportedLocale,
} from '../../lib/brickBreaker'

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

interface TrailPoint {
  x: number
  y: number
}

interface BrickBreakerCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestScoreLabel: string
  livesLabel: string
  levelLabel: string
  bricksLabel: string
  comboLabel: string
  maxComboLabel: string
  winsLabel: string
  launchBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  nextLevelBtn: string
  playAgainBtn: string
  sessionResetBtn: string
  levelShort: (lvl: number) => string
  levelNames: Record<number, string>
  readyHint: string
  readyTitle: string
  pausedTitle: string
  pausedHint: string
  levelClearTitle: (lvl: number) => string
  levelClearDesc: (bonus: number) => string
  wonTitle: string
  wonDesc: (score: number, destroyed: number) => string
  lostTitle: string
  lostDesc: (score: number, lvl: number) => string
  powerUpLabels: Record<PowerUpType, string>
  powerUpBadgeWide: (sec: number) => string
  powerUpBadgeSlow: (sec: number) => string
  controlsTitle: string
  controls: { key: string; desc: string }[]
  howToTitle: string
  howToItems: string[]
  canvasAria: (score: number, lives: number, level: number, status: string) => string
  moveLeftAria: string
  moveRightAria: string
}

const COPY: Record<SupportedLocale, BrickBreakerCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '小球物理碰撞、砖块耐久与关卡逻辑全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最佳分与通关数仅暂存在当前页面，刷新即重置。',
    scoreLabel: '当前得分',
    bestScoreLabel: '本页最佳',
    livesLabel: '剩余生命',
    levelLabel: '当前关卡',
    bricksLabel: '剩余砖块',
    comboLabel: '连击',
    maxComboLabel: '最高连击',
    winsLabel: '通关次数',
    launchBtn: '发球',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    nextLevelBtn: '下一关',
    playAgainBtn: '再来一局',
    sessionResetBtn: '重置战绩',
    levelShort: lvl => `第 ${lvl} 关`,
    levelNames: {
      1: '经典彩虹',
      2: '堡垒拱门',
      3: '棋盘护甲',
      4: '双塔要塞',
      5: '钻石核心',
    },
    readyTitle: '准备发球',
    readyHint: '点击画布、按空格键或点“发球”开始',
    pausedTitle: '游戏已暂停',
    pausedHint: '按 P / Esc 或点击“继续”恢复',
    levelClearTitle: lvl => `第 ${lvl} 关通关！`,
    levelClearDesc: bonus => `关卡奖励 +${bonus} 分`,
    wonTitle: '全部 5 关通关！',
    wonDesc: (score, destroyed) => `总得分 ${score} · 击碎砖块 ${destroyed} 块`,
    lostTitle: '游戏结束',
    lostDesc: (score, lvl) => `止步第 ${lvl} 关 · 最终得分 ${score}`,
    powerUpLabels: {
      wide: '加宽挡板',
      slow: '减速小球',
      life: '生命 +1',
    },
    powerUpBadgeWide: sec => `加宽 ${sec}s`,
    powerUpBadgeSlow: sec => `减速 ${sec}s`,
    controlsTitle: '操作说明',
    controls: [
      { key: '鼠标 / 触屏', desc: '在画布上左右移动或拖动控制挡板' },
      { key: '← / → 或 A / D', desc: '键盘左右移动挡板' },
      { key: '空格 / Enter', desc: '发球或进入下一关' },
      { key: 'P / Esc', desc: '暂停 / 继续游戏' },
      { key: 'R', desc: '重新开始当前关卡' },
    ],
    howToTitle: '玩法与道具说明',
    howToItems: [
      '用挡板反弹小球击碎全部砖块即可过关，共 5 个渐进难度关卡。',
      '击中挡板边缘可获得更大反弹角度，击中中心偏向垂直反弹。',
      '加固砖块需击打 2 次（银边）或 3 次（金边），连续消除叠加连击加分。',
      '击碎砖块有概率掉落道具：W（加宽挡板）、S（减速小球）、+1（额外生命）。',
    ],
    canvasAria: (score, lives, level, status) =>
      `打砖块游戏画布：第 ${level} 关，得分 ${score}，剩余生命 ${lives}，状态 ${status}`,
    moveLeftAria: '向左移动挡板',
    moveRightAria: '向右移动挡板',
  },
  'en-US': {
    privacyBadge: 'Client-side · No Upload · No Persistence',
    privacyNote:
      'All ball physics, brick durability, and level logic run purely in browser memory with zero network requests and zero localStorage writes. Best score and clears reset on refresh.',
    scoreLabel: 'Score',
    bestScoreLabel: 'Best (Session)',
    livesLabel: 'Lives',
    levelLabel: 'Level',
    bricksLabel: 'Bricks Left',
    comboLabel: 'Combo',
    maxComboLabel: 'Max Combo',
    winsLabel: 'Clears',
    launchBtn: 'Launch',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    nextLevelBtn: 'Next Level',
    playAgainBtn: 'Play Again',
    sessionResetBtn: 'Reset Stats',
    levelShort: lvl => `Lv.${lvl}`,
    levelNames: {
      1: 'Classic Rainbow',
      2: 'Fortress Arch',
      3: 'Checkerboard',
      4: 'Twin Towers',
      5: 'Diamond Core',
    },
    readyTitle: 'Ready to Launch',
    readyHint: 'Click canvas, press Space, or tap Launch',
    pausedTitle: 'Paused',
    pausedHint: 'Press P / Esc or tap Resume to continue',
    levelClearTitle: lvl => `Level ${lvl} Cleared!`,
    levelClearDesc: bonus => `Stage bonus +${bonus} pts`,
    wonTitle: 'All 5 Levels Cleared!',
    wonDesc: (score, destroyed) => `Final Score ${score} · ${destroyed} bricks broken`,
    lostTitle: 'Game Over',
    lostDesc: (score, lvl) => `Reached Level ${lvl} · Final Score ${score}`,
    powerUpLabels: {
      wide: 'Wide Paddle',
      slow: 'Slow Ball',
      life: 'Extra Life',
    },
    powerUpBadgeWide: sec => `Wide ${sec}s`,
    powerUpBadgeSlow: sec => `Slow ${sec}s`,
    controlsTitle: 'Controls',
    controls: [
      { key: 'Mouse / Touch', desc: 'Move or drag across the canvas to slide the paddle' },
      { key: '← / → or A / D', desc: 'Move paddle left or right with keyboard' },
      { key: 'Space / Enter', desc: 'Launch ball or advance to next level' },
      { key: 'P / Esc', desc: 'Pause or resume the game' },
      { key: 'R', desc: 'Restart current level' },
    ],
    howToTitle: 'Rules & Power-Ups',
    howToItems: [
      'Bounce the ball off the paddle to break every brick across 5 handcrafted levels.',
      'Hitting near the paddle edges creates sharper bounce angles for precise aiming.',
      'Reinforced bricks take 2 hits (silver) or 3 hits (gold). Rally hits build combo bonuses.',
      'Broken bricks may drop capsules: W (Wide Paddle), S (Slow Ball), or +1 (Extra Life).',
    ],
    canvasAria: (score, lives, level, status) =>
      `Brick Breaker canvas: level ${level}, score ${score}, lives ${lives}, status ${status}`,
    moveLeftAria: 'Move paddle left',
    moveRightAria: 'Move paddle right',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル・送信なし・保存なし',
    privacyNote:
      'ボール物理演算・ブロック耐久・ステージ進行はすべてブラウザのメモリ内のみで動作し、通信や localStorage への保存は一切行いません。ベストスコアとクリア数はリロードでリセットされます。',
    scoreLabel: 'スコア',
    bestScoreLabel: 'ベスト（本ページ）',
    livesLabel: '残りライフ',
    levelLabel: 'ステージ',
    bricksLabel: '残りブロック',
    comboLabel: 'コンボ',
    maxComboLabel: '最大コンボ',
    winsLabel: 'クリア数',
    launchBtn: '発射',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    nextLevelBtn: '次のステージ',
    playAgainBtn: 'もう一度遊ぶ',
    sessionResetBtn: '戦績リセット',
    levelShort: lvl => `Lv.${lvl}`,
    levelNames: {
      1: 'クラシックレインボー',
      2: 'フォートレスアーチ',
      3: 'チェッカーアーマー',
      4: 'ツインタワー',
      5: 'ダイヤモンドコア',
    },
    readyTitle: '発射準備完了',
    readyHint: 'キャンバスをクリック、Space キー、または「発射」',
    pausedTitle: '一時停止中',
    pausedHint: 'P / Esc または「再開」で続行',
    levelClearTitle: lvl => `ステージ ${lvl} クリア！`,
    levelClearDesc: bonus => `クリアボーナス +${bonus} 点`,
    wonTitle: '全 5 ステージ制覇！',
    wonDesc: (score, destroyed) => `最終スコア ${score}・破壊ブロック ${destroyed} 個`,
    lostTitle: 'ゲームオーバー',
    lostDesc: (score, lvl) => `ステージ ${lvl} で終了・スコア ${score}`,
    powerUpLabels: {
      wide: 'パドル拡大',
      slow: 'ボール減速',
      life: 'ライフ +1',
    },
    powerUpBadgeWide: sec => `拡大 ${sec}秒`,
    powerUpBadgeSlow: sec => `減速 ${sec}秒`,
    controlsTitle: '操作方法',
    controls: [
      { key: 'マウス / タッチ', desc: 'キャンバス上で移動・ドラッグしてパドル操作' },
      { key: '← / → または A / D', desc: 'キーボードでパドルを左右移動' },
      { key: 'Space / Enter', desc: 'ボール発射・次のステージへ' },
      { key: 'P / Esc', desc: '一時停止 / 再開' },
      { key: 'R', desc: '現在のステージをやり直す' },
    ],
    howToTitle: 'ルールとアイテム',
    howToItems: [
      'パドルでボールを跳ね返して全 5 ステージのブロックをすべて壊せばクリア。',
      'パドルの端に当てるほど角度がつき、狙った方向へ打ち返せます。',
      '強化ブロックは 2 回（銀枠）・3 回（金枠）で破壊。連続破壊でコンボ加算。',
      '破壊時にアイテムが出現：W（パドル拡大）、S（ボール減速）、+1（ライフ増加）。',
    ],
    canvasAria: (score, lives, level, status) =>
      `ブロック崩しキャンバス：ステージ ${level}、スコア ${score}、残りライフ ${lives}、状態 ${status}`,
    moveLeftAria: 'パドルを左へ移動',
    moveRightAria: 'パドルを右へ移動',
  },
}

const POWERUP_COLORS: Record<PowerUpType, { bg: string; border: string; label: string }> = {
  wide: { bg: '#0ea5e9', border: '#bae6fd', label: 'W' },
  slow: { bg: '#8b5cf6', border: '#ddd6fe', label: 'S' },
  life: { bg: '#10b981', border: '#a7f3d0', label: '+1' },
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

export default function BrickBreaker() {
  const { language } = useI18n()
  const lang: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const t = COPY[lang]

  const [selectedLevel, setSelectedLevel] = useState(1)
  const [gameState, setGameState] = useState<BrickBreakerState>(() => createGame(1))
  const [bestScore, setBestScore] = useState(0)
  const [wins, setWins] = useState(0)

  const stateRef = useRef<BrickBreakerState>(gameState)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const heldDirRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false })
  const pointerTargetXRef = useRef<number | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const floatingTextsRef = useRef<FloatingText[]>([])
  const trailRef = useRef<TrailPoint[]>([])
  const lastEventSeqRef = useRef(0)

  // Keep stateRef synced with React state
  const commitState = useCallback((next: BrickBreakerState) => {
    const prev = stateRef.current
    stateRef.current = next
    setGameState(next)
    if (next.score > 0) {
      setBestScore(b => (next.score > b ? next.score : b))
    }
    if (prev.status !== 'won' && next.status === 'won') {
      setWins(w => w + 1)
    }
  }, [])

  const spawnEffects = useCallback((events: BrickEvent[]) => {
    for (const ev of events) {
      if (ev.seq <= lastEventSeqRef.current) continue
      lastEventSeqRef.current = ev.seq

      if (ev.type === 'brick_break' || ev.type === 'brick_hit') {
        const pal = BRICK_PALETTE[(ev.colorIndex ?? 0) % BRICK_PALETTE.length]
        const count = ev.type === 'brick_break' ? 12 : 5
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2
          const spd = 45 + Math.random() * 145
          particlesRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd - 20,
            life: 0,
            maxLife: ev.type === 'brick_break' ? 0.42 + Math.random() * 0.22 : 0.25,
            size: ev.type === 'brick_break' ? 2.5 + Math.random() * 3 : 2,
            color: i % 3 === 0 ? pal.highlight : pal.fill,
          })
        }
        if (ev.points) {
          floatingTextsRef.current.push({
            x: ev.x,
            y: ev.y,
            vy: -42,
            life: 0,
            maxLife: 0.72,
            text: `+${ev.points}`,
            color: ev.type === 'brick_break' ? '#fef08a' : '#e2e8f0',
          })
        }
      } else if (ev.type === 'powerup' && ev.powerUpType) {
        const pu = POWERUP_COLORS[ev.powerUpType]
        floatingTextsRef.current.push({
          x: ev.x,
          y: ev.y - 12,
          vy: -48,
          life: 0,
          maxLife: 0.9,
          text: pu.label === '+1' ? '+1 LIFE' : pu.label === 'W' ? 'WIDE!' : 'SLOW!',
          color: pu.border,
        })
      }
    }
  }, [])

  const renderFrame = useCallback((state: BrickBreakerState, dtSec: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetW = BOARD_WIDTH * dpr
    const targetH = BOARD_HEIGHT * dpr
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT)
    bgGrad.addColorStop(0, '#0f172a')
    bgGrad.addColorStop(1, '#1e293b')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)

    // Subtle background grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)'
    ctx.lineWidth = 1
    for (let x = 32; x < BOARD_WIDTH; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, BOARD_HEIGHT)
      ctx.stroke()
    }
    for (let y = 32; y < BOARD_HEIGHT; y += 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(BOARD_WIDTH, y)
      ctx.stroke()
    }

    // Subtle top glow bar
    const topGlow = ctx.createLinearGradient(0, 0, BOARD_WIDTH, 0)
    topGlow.addColorStop(0, 'rgba(56, 189, 248, 0.15)')
    topGlow.addColorStop(0.5, 'rgba(139, 92, 246, 0.25)')
    topGlow.addColorStop(1, 'rgba(236, 72, 153, 0.15)')
    ctx.fillStyle = topGlow
    ctx.fillRect(0, 0, BOARD_WIDTH, 4)

    // Bricks
    for (const brick of state.bricks) {
      const pal = BRICK_PALETTE[brick.colorIndex % BRICK_PALETTE.length]
      drawRoundedRect(ctx, brick.x, brick.y, brick.width, brick.height, 4)
      ctx.fillStyle = pal.fill
      ctx.fill()

      // Inner top highlight
      const hlGrad = ctx.createLinearGradient(0, brick.y, 0, brick.y + brick.height * 0.55)
      hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)')
      hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
      drawRoundedRect(ctx, brick.x + 1, brick.y + 1, brick.width - 2, brick.height * 0.55, 3)
      ctx.fillStyle = hlGrad
      ctx.fill()

      // Border indicates max/current durability
      drawRoundedRect(ctx, brick.x, brick.y, brick.width, brick.height, 4)
      if (brick.hp >= 3) {
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 2.5
      } else if (brick.hp === 2) {
        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 2
      } else {
        ctx.strokeStyle = pal.border
        ctx.lineWidth = 1.2
      }
      ctx.stroke()

      // Damage crack mark when chipped
      if (brick.hp < brick.maxHp) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(brick.x + brick.width * 0.28, brick.y + 2)
        ctx.lineTo(brick.x + brick.width * 0.48, brick.y + brick.height * 0.52)
        ctx.lineTo(brick.x + brick.width * 0.65, brick.y + brick.height - 2)
        ctx.stroke()
      }

      // HP pip dots for armored bricks
      if (brick.hp >= 2) {
        ctx.fillStyle = brick.hp >= 3 ? '#fef08a' : '#f8fafc'
        const gap = 6
        const startX = brick.x + brick.width / 2 - ((brick.hp - 1) * gap) / 2
        for (let d = 0; d < brick.hp; d++) {
          ctx.beginPath()
          ctx.arc(startX + d * gap, brick.y + brick.height / 2, 1.8, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // Power-up capsules
    for (const pu of state.powerUps) {
      const style = POWERUP_COLORS[pu.type]
      ctx.save()
      ctx.shadowColor = style.bg
      ctx.shadowBlur = 10
      drawRoundedRect(ctx, pu.x - 14, pu.y - 9, 28, 18, 9)
      ctx.fillStyle = style.bg
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = style.border
      ctx.stroke()
      ctx.restore()

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 10px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(style.label, pu.x, pu.y + 0.5)
    }

    // Paddle
    ctx.save()
    const isWide = state.wideTimerMs > 0
    ctx.shadowColor = isWide ? '#38bdf8' : '#6366f1'
    ctx.shadowBlur = isWide ? 14 : 8
    const pGrad = ctx.createLinearGradient(
      state.paddleX,
      state.paddleY,
      state.paddleX,
      state.paddleY + state.paddleHeight,
    )
    if (isWide) {
      pGrad.addColorStop(0, '#7dd3fc')
      pGrad.addColorStop(1, '#0284c7')
    } else {
      pGrad.addColorStop(0, '#f8fafc')
      pGrad.addColorStop(1, '#94a3b8')
    }
    drawRoundedRect(ctx, state.paddleX, state.paddleY, state.paddleWidth, state.paddleHeight, 6)
    ctx.fillStyle = pGrad
    ctx.fill()
    ctx.restore()

    // Ball motion trail
    if (!state.ball.attached && state.status === 'playing') {
      trailRef.current.push({ x: state.ball.x, y: state.ball.y })
      if (trailRef.current.length > 7) trailRef.current.shift()
    } else if (state.ball.attached) {
      trailRef.current = []
    }
    for (let i = 0; i < trailRef.current.length; i++) {
      const pt = trailRef.current[i]
      const alpha = ((i + 1) / trailRef.current.length) * 0.28
      const r = state.ball.radius * (0.45 + ((i + 1) / trailRef.current.length) * 0.45)
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2)
      ctx.fillStyle = state.slowTimerMs > 0
        ? `rgba(196, 181, 253, ${alpha})`
        : `rgba(125, 211, 252, ${alpha})`
      ctx.fill()
    }

    // Ball
    ctx.save()
    ctx.shadowColor = state.slowTimerMs > 0 ? '#a78bfa' : '#38bdf8'
    ctx.shadowBlur = 12
    const bGrad = ctx.createRadialGradient(
      state.ball.x - 2,
      state.ball.y - 2,
      1,
      state.ball.x,
      state.ball.y,
      state.ball.radius,
    )
    bGrad.addColorStop(0, '#ffffff')
    bGrad.addColorStop(1, state.slowTimerMs > 0 ? '#c4b5fd' : '#7dd3fc')
    ctx.beginPath()
    ctx.arc(state.ball.x, state.ball.y, state.ball.radius, 0, Math.PI * 2)
    ctx.fillStyle = bGrad
    ctx.fill()
    ctx.restore()

    // Update & draw particles
    const nextParticles: Particle[] = []
    for (const p of particlesRef.current) {
      const nl = p.life + dtSec
      if (nl >= p.maxLife) continue
      p.life = nl
      p.x += p.vx * dtSec
      p.y += p.vy * dtSec
      p.vy += 260 * dtSec
      const a = 1 - nl / p.maxLife
      ctx.globalAlpha = a
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2)
      ctx.fill()
      nextParticles.push(p)
    }
    ctx.globalAlpha = 1
    particlesRef.current = nextParticles

    // Update & draw floating score texts
    const nextTexts: FloatingText[] = []
    ctx.font = 'bold 12px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    for (const ft of floatingTextsRef.current) {
      const nl = ft.life + dtSec
      if (nl >= ft.maxLife) continue
      ft.life = nl
      ft.y += ft.vy * dtSec
      const a = 1 - nl / ft.maxLife
      ctx.globalAlpha = a
      ctx.fillStyle = ft.color
      ctx.fillText(ft.text, ft.x, ft.y)
      nextTexts.push(ft)
    }
    ctx.globalAlpha = 1
    floatingTextsRef.current = nextTexts
  }, [])

  // Main fixed-timestep simulation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const rawDt = now - lastTime
      lastTime = now
      const clampedDt = Math.min(rawDt, 64)
      accumulator += clampedDt

      let current = stateRef.current
      let changed = false
      const prevScore = current.score
      const prevLives = current.lives
      const prevBricks = current.bricksRemaining
      const prevCombo = current.combo
      const prevStatus = current.status
      const prevWideSec = Math.ceil(current.wideTimerMs / 1000)
      const prevSlowSec = Math.ceil(current.slowTimerMs / 1000)

      while (accumulator >= FIXED_STEP_MS) {
        accumulator -= FIXED_STEP_MS
        if (current.status === 'ready' || current.status === 'playing') {
          const dir =
            heldDirRef.current.left && !heldDirRef.current.right
              ? -1
              : heldDirRef.current.right && !heldDirRef.current.left
                ? 1
                : 0
          const input =
            pointerTargetXRef.current !== null && dir === 0
              ? { paddleX: pointerTargetXRef.current }
              : { paddleDir: dir as -1 | 0 | 1 }

          const next = stepGame(current, FIXED_STEP_MS, input)
          if (next !== current) {
            if (next.lastEvents.length > 0) {
              spawnEffects(next.lastEvents)
            }
            current = next
            changed = true
          }
        }
      }

      if (changed) {
        stateRef.current = current
        const uiChanged =
          current.score !== prevScore ||
          current.lives !== prevLives ||
          current.bricksRemaining !== prevBricks ||
          current.combo !== prevCombo ||
          current.status !== prevStatus ||
          Math.ceil(current.wideTimerMs / 1000) !== prevWideSec ||
          Math.ceil(current.slowTimerMs / 1000) !== prevSlowSec
        if (uiChanged) {
          setGameState(current)
          if (current.score > 0) {
            setBestScore(b => (current.score > b ? current.score : b))
          }
          if (prevStatus !== 'won' && current.status === 'won') {
            setWins(w => w + 1)
          }
        }
      }

      renderFrame(stateRef.current, clampedDt / 1000)
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [renderFrame, spawnEffects])

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        heldDirRef.current.left = true
        pointerTargetXRef.current = null
        e.preventDefault()
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        heldDirRef.current.right = true
        pointerTargetXRef.current = null
        e.preventDefault()
      } else if (e.key === ' ' || e.key === 'Enter') {
        const cur = stateRef.current
        if (cur.status === 'ready') {
          commitState(launchBall(cur))
          e.preventDefault()
        } else if (cur.status === 'level_clear') {
          const next = advanceLevel(cur)
          setSelectedLevel(next.level)
          particlesRef.current = []
          floatingTextsRef.current = []
          trailRef.current = []
          commitState(next)
          e.preventDefault()
        } else if (cur.status === 'paused') {
          commitState(togglePause(cur))
          e.preventDefault()
        }
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        const cur = stateRef.current
        if (cur.status === 'playing' || cur.status === 'ready' || cur.status === 'paused') {
          commitState(togglePause(cur))
          e.preventDefault()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        particlesRef.current = []
        floatingTextsRef.current = []
        trailRef.current = []
        lastEventSeqRef.current = 0
        commitState(restartGame(stateRef.current.level))
        e.preventDefault()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        heldDirRef.current.left = false
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        heldDirRef.current.right = false
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [commitState])

  const updatePointerFromEvent = useCallback((clientX: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = (clientX - rect.left) / rect.width
    const boardX = ratio * BOARD_WIDTH
    const cur = stateRef.current
    const targetLeft = boardX - cur.paddleWidth / 2
    pointerTargetXRef.current = targetLeft
    const moved = movePaddle(cur, targetLeft)
    if (moved !== cur) {
      stateRef.current = moved
    }
  }, [])

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (stateRef.current.status !== 'ready' && stateRef.current.status !== 'playing') return
      updatePointerFromEvent(e.clientX)
    },
    [updatePointerFromEvent],
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const cur = stateRef.current
      if (cur.status === 'ready') {
        updatePointerFromEvent(e.clientX)
        commitState(launchBall(stateRef.current))
      } else if (cur.status === 'playing') {
        updatePointerFromEvent(e.clientX)
      }
    },
    [commitState, updatePointerFromEvent],
  )

  const handleSelectLevel = useCallback(
    (lvl: number) => {
      setSelectedLevel(lvl)
      particlesRef.current = []
      floatingTextsRef.current = []
      trailRef.current = []
      lastEventSeqRef.current = 0
      commitState(setLevel(stateRef.current, lvl))
    },
    [commitState],
  )

  const handleRestart = useCallback(() => {
    particlesRef.current = []
    floatingTextsRef.current = []
    trailRef.current = []
    lastEventSeqRef.current = 0
    commitState(restartGame(stateRef.current.level))
  }, [commitState])

  const handleNextLevel = useCallback(() => {
    const next = advanceLevel(stateRef.current)
    setSelectedLevel(next.level)
    particlesRef.current = []
    floatingTextsRef.current = []
    trailRef.current = []
    commitState(next)
  }, [commitState])

  const handlePlayAgain = useCallback(() => {
    setSelectedLevel(1)
    particlesRef.current = []
    floatingTextsRef.current = []
    trailRef.current = []
    lastEventSeqRef.current = 0
    commitState(createGame(1))
  }, [commitState])

  const handlePrimaryAction = useCallback(() => {
    const cur = stateRef.current
    if (cur.status === 'ready') {
      commitState(launchBall(cur))
    } else if (cur.status === 'playing' || cur.status === 'paused') {
      commitState(togglePause(cur))
    } else if (cur.status === 'level_clear') {
      handleNextLevel()
    } else {
      handlePlayAgain()
    }
  }, [commitState, handleNextLevel, handlePlayAgain])

  const wideSec = Math.ceil(gameState.wideTimerMs / 1000)
  const slowSec = Math.ceil(gameState.slowTimerMs / 1000)

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy banner */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="font-semibold">{t.privacyBadge}</span>
          <span className="text-emerald-700/90 dark:text-emerald-300/80">{t.privacyNote}</span>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.scoreLabel}</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-gray-900 dark:text-white">
              {gameState.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500 dark:text-gray-400">
              <Trophy className="h-3 w-3 text-amber-500" />
              {t.bestScoreLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
              {bestScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.livesLabel}</div>
            <div className="mt-1 flex items-center gap-1">
              {Array.from({ length: Math.max(gameState.lives, 3) }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 ${
                    i < gameState.lives
                      ? 'fill-rose-500 text-rose-500'
                      : 'text-gray-300 dark:text-gray-700'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.levelLabel}</div>
            <div className="mt-0.5 text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {t.levelShort(gameState.level)} / {TOTAL_LEVELS}
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900 sm:col-span-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-gray-400">
              <span>{t.bricksLabel}</span>
              {gameState.combo > 1 && (
                <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-3 w-3" />
                  {gameState.combo}x
                </span>
              )}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-gray-900 dark:text-white">
              {gameState.bricksRemaining}
            </div>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          {/* Game board card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-4">
            {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map(lvl => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleSelectLevel(lvl)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      gameState.level === lvl
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    {t.levelShort(lvl)}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {wideSec > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                    <Zap className="h-3 w-3" />
                    {t.powerUpBadgeWide(wideSec)}
                  </span>
                )}
                {slowSec > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                    <Zap className="h-3 w-3" />
                    {t.powerUpBadgeSlow(slowSec)}
                  </span>
                )}
              </div>
            </div>

            {/* Canvas wrapper */}
            <div className="relative mx-auto w-full max-w-[640px] overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-inner">
              <canvas
                ref={canvasRef}
                width={BOARD_WIDTH}
                height={BOARD_HEIGHT}
                role="img"
                aria-label={t.canvasAria(gameState.score, gameState.lives, gameState.level, gameState.status)}
                onPointerMove={handlePointerMove}
                onPointerDown={handlePointerDown}
                className="block aspect-[4/3] w-full cursor-pointer select-none touch-none"
              />

              {/* Status overlays */}
              {gameState.status === 'ready' && (
                <div className="pointer-events-none absolute inset-x-0 bottom-16 flex flex-col items-center justify-center px-4 text-center">
                  <div className="rounded-xl border border-sky-400/30 bg-slate-900/80 px-4 py-2 backdrop-blur-sm">
                    <div className="text-sm font-semibold text-white">{t.readyTitle}</div>
                    <div className="mt-0.5 text-xs text-slate-300">{t.readyHint}</div>
                  </div>
                </div>
              )}

              {gameState.status === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 px-4 text-center backdrop-blur-sm">
                  <div className="text-xl font-bold text-white">{t.pausedTitle}</div>
                  <div className="mt-1 text-xs text-slate-300">{t.pausedHint}</div>
                  <button
                    type="button"
                    onClick={() => commitState(togglePause(stateRef.current))}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <Play className="h-4 w-4" />
                    {t.resumeBtn}
                  </button>
                </div>
              )}

              {gameState.status === 'level_clear' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-sm">
                  <Award className="mb-2 h-10 w-10 text-amber-400" />
                  <div className="text-xl font-bold text-white">{t.levelClearTitle(gameState.level)}</div>
                  <div className="mt-1 text-sm text-amber-300">{t.levelClearDesc(500)}</div>
                  <button
                    type="button"
                    onClick={handleNextLevel}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
                  >
                    {t.nextLevelBtn}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {gameState.status === 'won' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 px-4 text-center backdrop-blur-sm">
                  <Trophy className="mb-2 h-12 w-12 text-amber-400" />
                  <div className="text-2xl font-bold text-white">{t.wonTitle}</div>
                  <div className="mt-1.5 text-sm text-emerald-300">
                    {t.wonDesc(gameState.score, gameState.bricksDestroyedTotal)}
                  </div>
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t.playAgainBtn}
                  </button>
                </div>
              )}

              {gameState.status === 'lost' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 px-4 text-center backdrop-blur-sm">
                  <div className="text-2xl font-bold text-rose-400">{t.lostTitle}</div>
                  <div className="mt-1.5 text-sm text-slate-200">{t.lostDesc(gameState.score, gameState.level)}</div>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t.playAgainBtn}
                  </button>
                </div>
              )}
            </div>

            {/* Action buttons & mobile paddle buttons */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {gameState.status === 'playing' ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      {t.pauseBtn}
                    </>
                  ) : gameState.status === 'paused' ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      {t.resumeBtn}
                    </>
                  ) : gameState.status === 'level_clear' ? (
                    <>
                      {t.nextLevelBtn}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </>
                  ) : gameState.status === 'ready' ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      {t.launchBtn}
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.playAgainBtn}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.restartBtn}
                </button>
              </div>

              {/* Touch helper buttons for mobile */}
              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  aria-label={t.moveLeftAria}
                  onPointerDown={() => {
                    heldDirRef.current.left = true
                    pointerTargetXRef.current = null
                  }}
                  onPointerUp={() => {
                    heldDirRef.current.left = false
                  }}
                  onPointerLeave={() => {
                    heldDirRef.current.left = false
                  }}
                  className="rounded-lg border border-gray-300 bg-gray-100 px-4 py-2 text-sm font-bold text-gray-800 active:bg-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label={t.moveRightAria}
                  onPointerDown={() => {
                    heldDirRef.current.right = true
                    pointerTargetXRef.current = null
                  }}
                  onPointerUp={() => {
                    heldDirRef.current.right = false
                  }}
                  onPointerLeave={() => {
                    heldDirRef.current.right = false
                  }}
                  className="rounded-lg border border-gray-300 bg-gray-100 px-4 py-2 text-sm font-bold text-gray-800 active:bg-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  ▶
                </button>
              </div>

              <div className="hidden text-xs text-gray-500 dark:text-gray-400 sm:block">
                {t.levelNames[selectedLevel] ?? t.levelNames[gameState.level]}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <aside className="space-y-4">
            {/* Session stats */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {t.winsLabel} / {t.maxComboLabel}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setBestScore(0)
                    setWins(0)
                  }}
                  className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {t.sessionResetBtn}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.winsLabel}</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {wins}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.maxComboLabel}</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-amber-600 dark:text-amber-400">
                    {gameState.maxCombo}x
                  </div>
                </div>
              </div>
            </div>

            {/* Power-ups legend */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
                <Zap className="h-3.5 w-3.5 text-indigo-500" />
                {t.howToTitle}
              </h2>
              <div className="mb-3 flex flex-wrap gap-2">
                {(['wide', 'slow', 'life'] as PowerUpType[]).map(pt => (
                  <div
                    key={pt}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] dark:border-gray-700 dark:bg-gray-800"
                  >
                    <span
                      className="inline-flex h-4 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                      style={{ backgroundColor: POWERUP_COLORS[pt].bg }}
                    >
                      {POWERUP_COLORS[pt].label}
                    </span>
                    <span className="text-gray-700 dark:text-gray-300">{t.powerUpLabels[pt]}</span>
                  </div>
                ))}
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                {t.howToItems.map((item, idx) => (
                  <li key={idx} className="flex gap-1.5">
                    <span className="text-indigo-500">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Controls */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
                <Info className="h-3.5 w-3.5 text-indigo-500" />
                {t.controlsTitle}
              </h2>
              <dl className="space-y-2 text-xs">
                {t.controls.map((c, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5">
                    <dt className="font-mono text-[11px] font-semibold text-gray-800 dark:text-gray-200">
                      {c.key}
                    </dt>
                    <dd className="text-gray-500 dark:text-gray-400">{c.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </ToolPage>
  )
}
