import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Award,
  Ruler,
  Apple,
  Gauge,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Info,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_GRID_COLS,
  DEFAULT_GRID_ROWS,
  DEFAULT_SPEED,
  SPEED_ORDER,
  createGame,
  getSpeedConfig,
  mapKeyToDirection,
  pauseGame,
  queueDirection,
  resolveSwipeDirection,
  restartGame,
  setSpeed,
  startGame,
  stepGame,
  type CollisionReason,
  type Direction,
  type SnakeGameState,
  type SnakeSpeedId,
  type SupportedLocale,
} from '../../lib/snakeGame'

interface SnakeCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestScoreLabel: string
  lengthLabel: string
  foodsLabel: string
  speedLabel: string
  speedOptions: Record<SnakeSpeedId, string>
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  statusReady: string
  statusPlaying: string
  statusPaused: string
  statusWon: string
  statusOverWall: string
  statusOverSelf: string
  readyTitle: string
  readyDesc: string
  pausedTitle: string
  pausedDesc: string
  wonTitle: string
  wonDesc: (score: number, length: number) => string
  overTitle: string
  overReasonWall: string
  overReasonSelf: string
  overDesc: (score: number, length: number, best: number) => string
  canvasAria: (rows: number, cols: number, score: number, length: number) => string
  controlsLabel: string
  controlsAria: Record<Direction, string>
  controlsHint: string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, SnakeCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '贪吃蛇移动、碰撞判定、食物生成与分数统计全部在浏览器本地完成，零网络请求、不写入 localStorage；本页最佳分仅暂存在当前页面内存中，刷新即重置。',
    scoreLabel: '当前得分',
    bestScoreLabel: '本页最佳',
    lengthLabel: '蛇身长度',
    foodsLabel: '已吃食物',
    speedLabel: '速度档位',
    speedOptions: {
      slow: '慢速',
      normal: '标准',
      fast: '快速',
      turbo: '极速',
    },
    startBtn: '开始游戏',
    pauseBtn: '暂停',
    resumeBtn: '继续游戏',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    statusReady: '选择速度后点击「开始游戏」，或直接按方向键 / WASD 开局',
    statusPlaying: '方向键 / WASD / 触屏滑动控制移动，空格或 P 暂停',
    statusPaused: '游戏已暂停，按空格 / P 或点击继续',
    statusWon: '恭喜填满整个棋盘，达成满分通关！',
    statusOverWall: '撞到墙壁，游戏结束',
    statusOverSelf: '撞到蛇身，游戏结束',
    readyTitle: '准备就绪',
    readyDesc: '控制小蛇吃掉苹果不断生长，避开墙壁与自己的身体。',
    pausedTitle: '已暂停',
    pausedDesc: '随时继续当前对局，或重新开始新游戏。',
    wonTitle: '满分通关！',
    wonDesc: (score, length) => `不可思议！你填满了棋盘，最终得分 ${score}，长度 ${length}。`,
    overTitle: '游戏结束',
    overReasonWall: '撞到墙壁了',
    overReasonSelf: '撞到自己的身体了',
    overDesc: (score, length, best) => `得分 ${score} · 长度 ${length} · 本页最佳 ${best}`,
    canvasAria: (rows, cols, score, length) =>
      `${cols}×${rows} 贪吃蛇游戏画布，当前得分 ${score}，蛇身长度 ${length}`,
    controlsLabel: '方向控制',
    controlsAria: {
      up: '向上移动',
      down: '向下移动',
      left: '向左移动',
      right: '向右移动',
    },
    controlsHint: '键盘：↑ ↓ ← → / W A S D 转向 · Space / P 暂停 · R 重开；触屏：画布上滑动',
    howToTitle: '玩法说明',
    howToItems: [
      '使用方向键、WASD、触屏滑动或屏幕方向按钮控制蛇头前进方向（不可直接 180° 反向掉头）。',
      '每吃掉一颗红色食物，蛇身长度 +1、得分 +10，并在未被蛇身占据的空位随机生成新食物。',
      '撞到棋盘边界或撞到自身任意一节身体时游戏结束（未吃食物时尾格同步让出，追尾不会误判）。',
      '可随时切换慢速 / 标准 / 快速 / 极速四档速度；本页最佳分仅保留在当前会话内存中。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Movement, collision detection, food spawning, and scoring all run locally in your browser with zero network requests and no localStorage writes. Session best is kept in memory only and resets on refresh.',
    scoreLabel: 'Score',
    bestScoreLabel: 'Session Best',
    lengthLabel: 'Length',
    foodsLabel: 'Foods',
    speedLabel: 'Speed',
    speedOptions: {
      slow: 'Slow',
      normal: 'Normal',
      fast: 'Fast',
      turbo: 'Turbo',
    },
    startBtn: 'Start Game',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    statusReady: 'Pick a speed and press Start, or press any Arrow / WASD key to play',
    statusPlaying: 'Arrow keys / WASD / swipe to steer · Space or P to pause',
    statusPaused: 'Paused — press Space / P or Resume to continue',
    statusWon: 'Incredible! You filled the entire board!',
    statusOverWall: 'Hit the wall — game over',
    statusOverSelf: 'Ran into your own tail — game over',
    readyTitle: 'Ready to Play',
    readyDesc: 'Steer the snake to eat apples and grow longer without hitting walls or yourself.',
    pausedTitle: 'Paused',
    pausedDesc: 'Resume your current run or start a fresh game anytime.',
    wonTitle: 'You Won!',
    wonDesc: (score, length) => `Amazing! You filled the entire board with score ${score} and length ${length}.`,
    overTitle: 'Game Over',
    overReasonWall: 'You hit the wall',
    overReasonSelf: 'You ran into yourself',
    overDesc: (score, length, best) => `Score ${score} · Length ${length} · Best ${best}`,
    canvasAria: (rows, cols, score, length) =>
      `${cols}×${rows} Snake game board, score ${score}, snake length ${length}`,
    controlsLabel: 'Directional controls',
    controlsAria: {
      up: 'Move up',
      down: 'Move down',
      left: 'Move left',
      right: 'Move right',
    },
    controlsHint: 'Keys: ↑ ↓ ← → / W A S D to steer · Space / P to pause · R to restart · Touch: swipe on board',
    howToTitle: 'How to Play',
    howToItems: [
      'Use Arrow keys, WASD, swipe gestures, or the on-screen D-pad to steer (instant 180° reversal is blocked).',
      'Each red apple grows your snake by 1 segment, awards +10 points, and spawns the next apple on an empty cell.',
      'Hitting a wall or your own body ends the game. Moving into the departing tail tip is safe when not eating.',
      'Switch between Slow, Normal, Fast, and Turbo anytime. Session best lives in memory only — no localStorage.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信／保存なし',
    privacyNote:
      '移動・当たり判定・エサ生成・スコア計算はすべてブラウザ内で完結します。通信や localStorage への保存は一切行わず、ベストスコアはこのページのメモリ内にのみ保持されます。',
    scoreLabel: 'スコア',
    bestScoreLabel: 'ベスト（本頁）',
    lengthLabel: '長さ',
    foodsLabel: '獲得数',
    speedLabel: 'スピード',
    speedOptions: {
      slow: 'おそい',
      normal: 'ふつう',
      fast: 'はやい',
      turbo: '超高速',
    },
    startBtn: 'スタート',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    statusReady: '速度を選んで「スタート」、または矢印キー / WASD で開始',
    statusPlaying: '矢印キー / WASD / スワイプで操作 · Space または P で一時停止',
    statusPaused: '一時停止中 — Space / P または「再開」で続行',
    statusWon: '盤面をすべて埋めました！パーフェクトクリア！',
    statusOverWall: '壁にぶつかりました — ゲームオーバー',
    statusOverSelf: '自分の体にぶつかりました — ゲームオーバー',
    readyTitle: 'プレイ準備完了',
    readyDesc: 'リンゴを食べてヘビを伸ばそう。壁や自分の体にぶつからないよう注意！',
    pausedTitle: '一時停止中',
    pausedDesc: 'いつでも続きから再開、または新しく始められます。',
    wonTitle: 'クリア！',
    wonDesc: (score, length) => `素晴らしい！盤面を埋め尽くしました（スコア ${score}・長さ ${length}）。`,
    overTitle: 'ゲームオーバー',
    overReasonWall: '壁に衝突しました',
    overReasonSelf: '自分の体に衝突しました',
    overDesc: (score, length, best) => `スコア ${score}・長さ ${length}・ベスト ${best}`,
    canvasAria: (rows, cols, score, length) =>
      `${cols}×${rows} スネークゲーム盤面、スコア ${score}、ヘビの長さ ${length}`,
    controlsLabel: '方向操作',
    controlsAria: {
      up: '上へ移動',
      down: '下へ移動',
      left: '左へ移動',
      right: '右へ移動',
    },
    controlsHint: 'キー：↑ ↓ ← → / W A S D で移動 · Space / P で一時停止 · R でリセット · タッチ：盤面をスワイプ',
    howToTitle: '遊び方',
    howToItems: [
      '矢印キー・WASD・スワイプ・画面上の方向ボタンで操作します（真逆への 180° 反転は防止されます）。',
      '赤いリンゴを食べるたびに長さが +1、スコアが +10 され、ヘビと重ならない空きマスに次のリンゴが出現します。',
      '壁や自分の体にぶつかるとゲーム終了です（食べない移動では尻尾マスが空くため追いかけは安全です）。',
      '速度は「おそい／ふつう／はやい／超高速」の 4 段階をいつでも切替可能。ベスト記録はページ内メモリのみ保持します。',
    ],
  },
}

interface Palette {
  cellA: string
  cellB: string
  gridBorder: string
  headFill: string
  headStroke: string
  bodyStart: [number, number, number]
  bodyEnd: [number, number, number]
  eyeWhite: string
  eyePupil: string
  foodOuter: string
  foodHighlight: string
  leaf: string
  stem: string
}

const LIGHT_PALETTE: Palette = {
  cellA: '#f0fdf4',
  cellB: '#e6f7ec',
  gridBorder: '#bbf7d0',
  headFill: '#059669',
  headStroke: '#047857',
  bodyStart: [16, 185, 129],
  bodyEnd: [5, 122, 85],
  eyeWhite: '#ffffff',
  eyePupil: '#0f172a',
  foodOuter: '#ef4444',
  foodHighlight: '#fca5a5',
  leaf: '#22c55e',
  stem: '#78350f',
}

const DARK_PALETTE: Palette = {
  cellA: '#0f172a',
  cellB: '#162033',
  gridBorder: '#1e293b',
  headFill: '#10b981',
  headStroke: '#059669',
  bodyStart: [52, 211, 153],
  bodyEnd: [6, 95, 70],
  eyeWhite: '#f8fafc',
  eyePupil: '#020617',
  foodOuter: '#f87171',
  foodHighlight: '#fecaca',
  leaf: '#4ade80',
  stem: '#b45309',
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

function interpolateRgb(
  start: [number, number, number],
  end: [number, number, number],
  t: number,
): string {
  const clamped = Math.max(0, Math.min(1, t))
  const r = Math.round(start[0] + (end[0] - start[0]) * clamped)
  const g = Math.round(start[1] + (end[1] - start[1]) * clamped)
  const b = Math.round(start[2] + (end[2] - start[2]) * clamped)
  return `rgb(${r}, ${g}, ${b})`
}

function renderBoard(
  canvas: HTMLCanvasElement,
  game: SnakeGameState,
  isDark: boolean,
) {
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.getBoundingClientRect()
  const cssWidth = Math.max(200, Math.round(rect.width))
  const cssHeight = Math.max(200, Math.round(rect.height))
  const targetWidth = Math.round(cssWidth * dpr)
  const targetHeight = Math.round(cssHeight * dpr)

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth
    canvas.height = targetHeight
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.save()
  ctx.scale(dpr, dpr)

  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE
  const cellW = cssWidth / game.cols
  const cellH = cssHeight / game.rows

  // Checkerboard background
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? palette.cellA : palette.cellB
      ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH))
    }
  }

  // Draw food (glossy apple)
  if (game.food) {
    const fx = (game.food.col + 0.5) * cellW
    const fy = (game.food.row + 0.52) * cellH
    const radius = Math.min(cellW, cellH) * 0.37

    // Subtle soft shadow under food
    ctx.beginPath()
    ctx.ellipse(fx, fy + radius * 0.85, radius * 0.65, radius * 0.22, 0, 0, Math.PI * 2)
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(15,23,42,0.14)'
    ctx.fill()

    // Apple body
    ctx.beginPath()
    ctx.arc(fx, fy, radius, 0, Math.PI * 2)
    ctx.fillStyle = palette.foodOuter
    ctx.fill()

    // Specular highlight
    ctx.beginPath()
    ctx.arc(fx - radius * 0.32, fy - radius * 0.3, radius * 0.24, 0, Math.PI * 2)
    ctx.fillStyle = palette.foodHighlight
    ctx.fill()

    // Stem
    ctx.strokeStyle = palette.stem
    ctx.lineWidth = Math.max(1.5, radius * 0.16)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(fx, fy - radius * 0.85)
    ctx.quadraticCurveTo(fx + radius * 0.1, fy - radius * 1.25, fx + radius * 0.22, fy - radius * 1.32)
    ctx.stroke()

    // Leaf
    ctx.fillStyle = palette.leaf
    ctx.beginPath()
    ctx.ellipse(
      fx + radius * 0.36,
      fy - radius * 1.05,
      radius * 0.36,
      radius * 0.17,
      -0.45,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }

  // Draw snake from tail to head so the head renders cleanly on top
  const len = game.snake.length
  for (let i = len - 1; i >= 0; i--) {
    const seg = game.snake[i]
    const isHead = i === 0
    const progress = len > 1 ? i / (len - 1) : 0
    const padRatio = isHead ? 0.05 : 0.08 + progress * 0.1
    const padX = cellW * padRatio
    const padY = cellH * padRatio
    const x = seg.col * cellW + padX
    const y = seg.row * cellH + padY
    const w = cellW - padX * 2
    const h = cellH - padY * 2
    const radius = Math.min(w, h) * (isHead ? 0.36 : 0.32)

    drawRoundedRect(ctx, x, y, w, h, radius)
    if (isHead) {
      ctx.fillStyle = game.status === 'over' ? '#dc2626' : palette.headFill
      ctx.fill()
      ctx.strokeStyle = game.status === 'over' ? '#991b1b' : palette.headStroke
      ctx.lineWidth = 1.2
      ctx.stroke()

      // Eyes oriented along movement direction
      const cx = seg.col * cellW + cellW / 2
      const cy = seg.row * cellH + cellH / 2
      const fwd = Math.min(cellW, cellH) * 0.18
      const side = Math.min(cellW, cellH) * 0.18
      const eyeR = Math.max(1.8, Math.min(cellW, cellH) * 0.12)
      const pupilR = eyeR * 0.55

      let e1x = cx
      let e1y = cy
      let e2x = cx
      let e2y = cy
      let pdx = 0
      let pdy = 0

      if (game.direction === 'right') {
        e1x = cx + fwd; e1y = cy - side
        e2x = cx + fwd; e2y = cy + side
        pdx = eyeR * 0.28
      } else if (game.direction === 'left') {
        e1x = cx - fwd; e1y = cy - side
        e2x = cx - fwd; e2y = cy + side
        pdx = -eyeR * 0.28
      } else if (game.direction === 'up') {
        e1x = cx - side; e1y = cy - fwd
        e2x = cx + side; e2y = cy - fwd
        pdy = -eyeR * 0.28
      } else {
        e1x = cx - side; e1y = cy + fwd
        e2x = cx + side; e2y = cy + fwd
        pdy = eyeR * 0.28
      }

      for (const [ex, ey] of [[e1x, e1y], [e2x, e2y]]) {
        ctx.beginPath()
        ctx.arc(ex, ey, eyeR, 0, Math.PI * 2)
        ctx.fillStyle = palette.eyeWhite
        ctx.fill()

        if (game.status === 'over') {
          // X eyes on game over
          const xr = eyeR * 0.55
          ctx.strokeStyle = palette.eyePupil
          ctx.lineWidth = Math.max(1.2, eyeR * 0.32)
          ctx.beginPath()
          ctx.moveTo(ex - xr, ey - xr)
          ctx.lineTo(ex + xr, ey + xr)
          ctx.moveTo(ex + xr, ey - xr)
          ctx.lineTo(ex - xr, ey + xr)
          ctx.stroke()
        } else {
          ctx.beginPath()
          ctx.arc(ex + pdx, ey + pdy, pupilR, 0, Math.PI * 2)
          ctx.fillStyle = palette.eyePupil
          ctx.fill()
        }
      }
    } else {
      ctx.fillStyle =
        game.status === 'over'
          ? interpolateRgb([239, 68, 68], [153, 27, 27], progress)
          : interpolateRgb(palette.bodyStart, palette.bodyEnd, progress)
      ctx.fill()
    }
  }

  // Subtle outer frame
  ctx.strokeStyle = palette.gridBorder
  ctx.lineWidth = 1
  ctx.strokeRect(0.5, 0.5, cssWidth - 1, cssHeight - 1)

  ctx.restore()
}

export default function SnakeGame() {
  const { language } = useI18n()
  const locale: SupportedLocale = language in COPY ? (language as SupportedLocale) : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<SnakeGameState>(() =>
    createGame({
      rows: DEFAULT_GRID_ROWS,
      cols: DEFAULT_GRID_COLS,
      speed: DEFAULT_SPEED,
    }),
  )
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  // Track theme changes so canvas redraws immediately in dark/light mode
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const update = () => setIsDark(root.classList.contains('dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  // Game tick loop
  useEffect(() => {
    if (game.status !== 'playing') return
    const tickMs = getSpeedConfig(game.speed).tickMs
    const timerId = window.setInterval(() => {
      setGame(prev => stepGame(prev).state)
    }, tickMs)
    return () => window.clearInterval(timerId)
  }, [game.status, game.speed])

  // Render canvas on state / theme change and resize
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderBoard(canvas, game, isDark)

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (canvasRef.current) renderBoard(canvasRef.current, game, isDark)
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [game, isDark])

  const handleStart = useCallback(() => {
    setGame(prev => (prev.status === 'ready' || prev.status === 'paused' ? startGame(prev) : restartGame(prev)))
  }, [])

  const handlePauseToggle = useCallback(() => {
    setGame(prev => {
      if (prev.status === 'playing') return pauseGame(prev)
      if (prev.status === 'paused' || prev.status === 'ready') return startGame(prev)
      return prev
    })
  }, [])

  const handleRestart = useCallback(() => {
    setGame(prev => restartGame(prev))
  }, [])

  const handleSpeedChange = useCallback((nextSpeed: SnakeSpeedId) => {
    setGame(prev => setSpeed(prev, nextSpeed))
  }, [])

  const handleSteer = useCallback((dir: Direction) => {
    setGame(prev => {
      if (prev.status === 'over' || prev.status === 'won') return prev
      const started = prev.status === 'ready' ? startGame(prev) : prev
      return queueDirection(started, dir)
    })
  }, [])

  // Keyboard controls (ignore events originating from inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      const dir = mapKeyToDirection(event.key)
      if (dir) {
        event.preventDefault()
        handleSteer(dir)
        return
      }

      if (event.key === ' ' || event.key === 'p' || event.key === 'P') {
        event.preventDefault()
        setGame(prev => {
          if (prev.status === 'playing') return pauseGame(prev)
          if (prev.status === 'paused' || prev.status === 'ready') return startGame(prev)
          return prev
        })
        return
      }

      if (event.key === 'Enter') {
        setGame(prev => {
          if (prev.status === 'ready' || prev.status === 'paused') return startGame(prev)
          if (prev.status === 'over' || prev.status === 'won') return restartGame(prev)
          return prev
        })
        return
      }

      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault()
        handleRestart()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSteer, handleRestart])

  const handleTouchStart = useCallback((event: React.TouchEvent<HTMLCanvasElement>) => {
    const touch = event.touches[0]
    if (!touch) return
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLCanvasElement>) => {
      const start = touchStartRef.current
      touchStartRef.current = null
      if (!start) return
      const touch = event.changedTouches[0]
      if (!touch) return
      const dir = resolveSwipeDirection(touch.clientX - start.x, touch.clientY - start.y, 20)
      if (dir) {
        event.preventDefault()
        handleSteer(dir)
      }
    },
    [handleSteer],
  )

  const handleTouchCancel = useCallback(() => {
    touchStartRef.current = null
  }, [])

  const getCollisionMessage = (reason: CollisionReason) =>
    reason === 'self' ? copy.overReasonSelf : copy.overReasonWall

  const statusText =
    game.status === 'ready'
      ? copy.statusReady
      : game.status === 'playing'
        ? copy.statusPlaying
        : game.status === 'paused'
          ? copy.statusPaused
          : game.status === 'won'
            ? copy.statusWon
            : game.collisionReason === 'self'
              ? copy.statusOverSelf
              : copy.statusOverWall

  const canSteer = game.status !== 'over' && game.status !== 'won'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-3xl mx-auto">
        {/* Privacy note */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold">{copy.privacyBadge}</span>
            <p className="text-emerald-700/90 dark:text-emerald-300/80">{copy.privacyNote}</p>
          </div>
        </div>

        {/* Control & Scoreboard card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Speed selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Gauge className="w-3.5 h-3.5" />
                {copy.speedLabel}
              </span>
              <div
                className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70"
                role="group"
                aria-label={copy.speedLabel}
              >
                {SPEED_ORDER.map(speedId => {
                  const active = game.speed === speedId
                  return (
                    <button
                      key={speedId}
                      type="button"
                      onClick={() => handleSpeedChange(speedId)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700/60'
                      }`}
                    >
                      {copy.speedOptions[speedId]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {game.status === 'ready' && (
                <button type="button" onClick={handleStart} className="btn-primary text-sm">
                  <Play className="w-4 h-4" />
                  <span>{copy.startBtn}</span>
                </button>
              )}
              {(game.status === 'playing' || game.status === 'paused') && (
                <button type="button" onClick={handlePauseToggle} className="btn-secondary text-sm">
                  {game.status === 'playing' ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{copy.pauseBtn}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>{copy.resumeBtn}</span>
                    </>
                  )}
                </button>
              )}
              <button type="button" onClick={handleRestart} className="btn-secondary text-sm">
                <RotateCcw className="w-4 h-4" />
                <span>{copy.restartBtn}</span>
              </button>
            </div>
          </div>

          {/* Scoreboard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60">
              <div className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                <Trophy className="w-3.5 h-3.5" />
                <span>{copy.scoreLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-emerald-800 dark:text-emerald-200">
                {game.score}
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60">
              <div className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
                <Award className="w-3.5 h-3.5" />
                <span>{copy.bestScoreLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-amber-800 dark:text-amber-200">
                {game.bestScore}
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Ruler className="w-3.5 h-3.5" />
                <span>{copy.lengthLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.snake.length}
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Apple className="w-3.5 h-3.5 text-red-500" />
                <span>{copy.foodsLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.foodsEaten}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
            {statusText}
          </p>
        </div>

        {/* Game canvas card */}
        <div className="card p-4 sm:p-6 flex flex-col items-center gap-5">
          <div className="relative w-full max-w-[440px] aspect-square rounded-xl overflow-hidden shadow-inner border border-emerald-200 dark:border-gray-700">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={copy.canvasAria(game.rows, game.cols, game.score, game.snake.length)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchCancel}
              className="w-full h-full block touch-none select-none"
            />

            {/* Ready overlay */}
            {game.status === 'ready' && (
              <div
                role="dialog"
                className="absolute inset-0 bg-gray-900/55 dark:bg-gray-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <h2 className="text-2xl font-bold">{copy.readyTitle}</h2>
                <p className="text-sm text-gray-100 max-w-xs">{copy.readyDesc}</p>
                <button type="button" onClick={handleStart} className="btn-primary mt-1">
                  <Play className="w-4 h-4" />
                  <span>{copy.startBtn}</span>
                </button>
              </div>
            )}

            {/* Paused overlay */}
            {game.status === 'paused' && (
              <div
                role="dialog"
                className="absolute inset-0 bg-gray-900/65 dark:bg-gray-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <h2 className="text-2xl font-bold">{copy.pausedTitle}</h2>
                <p className="text-sm text-gray-200 max-w-xs">{copy.pausedDesc}</p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                  <button type="button" onClick={handlePauseToggle} className="btn-primary">
                    <Play className="w-4 h-4" />
                    <span>{copy.resumeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="btn bg-white/15 hover:bg-white/25 text-white border border-white/25"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{copy.restartBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Win overlay */}
            {game.status === 'won' && (
              <div
                role="dialog"
                aria-live="assertive"
                className="absolute inset-0 bg-emerald-600/85 dark:bg-emerald-900/90 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <Trophy className="w-10 h-10 text-yellow-200" />
                <h2 className="text-2xl font-bold">{copy.wonTitle}</h2>
                <p className="text-sm text-emerald-50 max-w-xs">
                  {copy.wonDesc(game.score, game.snake.length)}
                </p>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn bg-white text-emerald-700 hover:bg-emerald-50 font-semibold mt-1"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{copy.playAgainBtn}</span>
                </button>
              </div>
            )}

            {/* Game over overlay */}
            {game.status === 'over' && (
              <div
                role="dialog"
                aria-live="assertive"
                className="absolute inset-0 bg-gray-900/80 dark:bg-gray-950/85 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <h2 className="text-2xl font-bold">{copy.overTitle}</h2>
                <p className="text-sm font-medium text-red-300">
                  {getCollisionMessage(game.collisionReason)}
                </p>
                <p className="text-sm text-gray-200 max-w-xs">
                  {copy.overDesc(game.score, game.snake.length, game.bestScore)}
                </p>
                <button type="button" onClick={handleRestart} className="btn-primary mt-1">
                  <RotateCcw className="w-4 h-4" />
                  <span>{copy.playAgainBtn}</span>
                </button>
              </div>
            )}
          </div>

          {/* Directional pad for mouse / mobile accessibility */}
          <div className="flex flex-col items-center gap-2">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label={copy.controlsLabel}>
              <div />
              <button
                type="button"
                onClick={() => handleSteer('up')}
                disabled={!canSteer}
                aria-label={copy.controlsAria.up}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => handleSteer('left')}
                disabled={!canSteer}
                aria-label={copy.controlsAria.left}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleSteer('down')}
                disabled={!canSteer}
                aria-label={copy.controlsAria.down}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleSteer('right')}
                disabled={!canSteer}
                aria-label={copy.controlsAria.right}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              {copy.controlsHint}
            </p>
          </div>
        </div>

        {/* How to play */}
        <div className="card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2.5">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{copy.howToTitle}</span>
          </div>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
            {copy.howToItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
