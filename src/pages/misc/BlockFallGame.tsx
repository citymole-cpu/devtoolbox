import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Award,
  Layers,
  Gauge,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  RotateCw,
  ChevronsDown,
  Archive,
  Info,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_COLS,
  BOARD_ROWS,
  PIECE_COLORS,
  createGame,
  getDropIntervalMs,
  getGhostPiece,
  getPieceCells,
  getPreviewBounds,
  hardDrop,
  holdPiece,
  mapKeyToAction,
  movePiece,
  restartGame,
  rotatePiece,
  setStartLevel,
  startGame,
  stepGame,
  togglePause,
  type BlockFallState,
  type PieceType,
  type SupportedLocale,
} from '../../lib/blockFall'

interface BlockFallCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestScoreLabel: string
  linesLabel: string
  levelLabel: string
  startLevelLabel: string
  holdLabel: string
  nextLabel: string
  piecesLabel: string
  speedLabel: string
  speedValue: (ms: number) => string
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  readyTitle: string
  readyDesc: string
  pausedTitle: string
  pausedDesc: string
  overTitle: string
  overDesc: (score: number, lines: number, level: number, best: number) => string
  statusReady: string
  statusPlaying: string
  statusPaused: string
  statusOver: string
  clearLabels: Record<1 | 2 | 3 | 4, string>
  comboBadge: (count: number) => string
  holdEmpty: string
  holdUsedHint: string
  controlsTitle: string
  btnLeft: string
  btnRight: string
  btnRotateCCW: string
  btnRotateCW: string
  btnSoftDrop: string
  btnHardDrop: string
  btnHold: string
  shortcutsTitle: string
  shortcuts: { key: string; desc: string }[]
  howToTitle: string
  howToItems: string[]
  canvasAria: (score: number, lines: number, level: number) => string
}

const START_LEVEL_OPTIONS = [1, 3, 5, 8, 10] as const

const COPY: Record<SupportedLocale, BlockFallCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '方块下落、碰撞判定、消行计分与 7-bag 随机生成全部在浏览器本地完成，零网络请求、不写入 localStorage；本页最佳分仅暂存在当前页面内存中，刷新即重置。',
    scoreLabel: '当前得分',
    bestScoreLabel: '本页最佳',
    linesLabel: '已消行数',
    levelLabel: '当前等级',
    startLevelLabel: '起始等级',
    holdLabel: '暂存 (C/Shift)',
    nextLabel: '下一块',
    piecesLabel: '已落块数',
    speedLabel: '下落间隔',
    speedValue: ms => `${ms} ms`,
    startBtn: '开始游戏',
    pauseBtn: '暂停',
    resumeBtn: '继续游戏',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    readyTitle: '准备就绪',
    readyDesc: '操控七种方块左右移动与旋转，填满整行即可消除得分。',
    pausedTitle: '已暂停',
    pausedDesc: '按 P 或点击继续按钮恢复对局。',
    overTitle: '游戏结束',
    overDesc: (score, lines, level, best) =>
      `得分 ${score} · 消行 ${lines} · 等级 ${level} · 本页最佳 ${best}`,
    statusReady: '选择起始等级后点击「开始游戏」，或按任意方向键开局',
    statusPlaying: '←/→ 移动 · ↑/X 旋转 · Z/Q 逆转 · ↓ 软降 · 空格硬降 · C 暂存',
    statusPaused: '游戏已暂停，按 P 或点击继续',
    statusOver: '顶部空间已满，游戏结束',
    clearLabels: {
      1: '单行消除',
      2: '双行消除',
      3: '三行消除',
      4: '四行消除！',
    },
    comboBadge: count => `连消 ×${count}`,
    holdEmpty: '空',
    holdUsedHint: '落块后可再次暂存',
    controlsTitle: '触屏 / 鼠标按键',
    btnLeft: '左移',
    btnRight: '右移',
    btnRotateCCW: '逆转',
    btnRotateCW: '顺转',
    btnSoftDrop: '软降',
    btnHardDrop: '硬降',
    btnHold: '暂存',
    shortcutsTitle: '键盘快捷键',
    shortcuts: [
      { key: '← / → / A / D', desc: '左右移动' },
      { key: '↑ / W / X', desc: '顺时针旋转' },
      { key: 'Z / Q', desc: '逆时针旋转' },
      { key: '↓ / S', desc: '软降 (+1/格)' },
      { key: 'Space', desc: '硬降 (+2/格)' },
      { key: 'C / Shift', desc: '暂存 / 交换方块' },
      { key: 'P / R', desc: '暂停 / 重新开始' },
    ],
    howToTitle: '玩法与计分说明',
    howToItems: [
      '采用 7-bag 随机发牌机制，每 7 个方块必定包含 I、O、T、S、Z、J、L 各一个，减少长期缺块。',
      '半透明虚线框为幽灵落点预览，方便精准对齐硬降位置；贴墙旋转支持自动踢墙偏移。',
      '单/双/三/四行消除基础分分别为 100 / 300 / 500 / 800 × 当前等级，连续消行额外奖励 50 × (连消-1) × 等级。',
      '每消除 10 行提升 1 级（最高 15 级），下落速度随之加快。每块锁定前可暂存交换一次。',
    ],
    canvasAria: (score, lines, level) =>
      `10×20 方块下落棋盘，当前得分 ${score}，已消 ${lines} 行，等级 ${level}`,
  },
  'en-US': {
    privacyBadge: 'Client-only · Zero upload, zero storage',
    privacyNote:
      'All falling block physics, collision checks, line clears, scoring, and 7-bag generation run locally in your browser with zero network requests and no localStorage writes. Your session best resets on refresh.',
    scoreLabel: 'Score',
    bestScoreLabel: 'Session Best',
    linesLabel: 'Lines',
    levelLabel: 'Level',
    startLevelLabel: 'Start Level',
    holdLabel: 'Hold (C/Shift)',
    nextLabel: 'Next',
    piecesLabel: 'Pieces',
    speedLabel: 'Drop Speed',
    speedValue: ms => `${ms} ms`,
    startBtn: 'Start Game',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    readyTitle: 'Ready to Play',
    readyDesc: 'Move and rotate the 7 falling block shapes to complete and clear horizontal lines.',
    pausedTitle: 'Paused',
    pausedDesc: 'Press P or click Resume to continue your game.',
    overTitle: 'Game Over',
    overDesc: (score, lines, level, best) =>
      `Score ${score} · Lines ${lines} · Level ${level} · Best ${best}`,
    statusReady: 'Pick a start level and click Start, or press any arrow key',
    statusPlaying: '←/→ Move · ↑/X Rotate · Z/Q CCW · ↓ Soft Drop · Space Hard Drop · C Hold',
    statusPaused: 'Paused — press P or click Resume',
    statusOver: 'Stack reached the top — game over',
    clearLabels: {
      1: 'Single',
      2: 'Double',
      3: 'Triple',
      4: 'Quad!',
    },
    comboBadge: count => `Combo ×${count}`,
    holdEmpty: 'Empty',
    holdUsedHint: 'Available after lock',
    controlsTitle: 'Touch / On-screen Controls',
    btnLeft: 'Left',
    btnRight: 'Right',
    btnRotateCCW: 'CCW',
    btnRotateCW: 'CW',
    btnSoftDrop: 'Soft',
    btnHardDrop: 'Drop',
    btnHold: 'Hold',
    shortcutsTitle: 'Keyboard Shortcuts',
    shortcuts: [
      { key: '← / → / A / D', desc: 'Move left / right' },
      { key: '↑ / W / X', desc: 'Rotate clockwise' },
      { key: 'Z / Q', desc: 'Rotate counter-clockwise' },
      { key: '↓ / S', desc: 'Soft drop (+1/row)' },
      { key: 'Space', desc: 'Hard drop (+2/row)' },
      { key: 'C / Shift', desc: 'Hold / swap piece' },
      { key: 'P / R', desc: 'Pause / Restart' },
    ],
    howToTitle: 'Rules & Scoring',
    howToItems: [
      'Uses a 7-bag randomizer so every set of 7 pieces contains one of each shape (I, O, T, S, Z, J, L).',
      'The translucent outline previews where your piece will land. Wall kicks assist rotation near edges.',
      'Line clears award 100 / 300 / 500 / 800 × level for 1–4 lines, plus 50 × (combo - 1) × level for consecutive clears.',
      'Every 10 cleared lines increases the level (up to 15) and speeds up gravity. Hold swaps once per locked piece.',
    ],
    canvasAria: (score, lines, level) =>
      `10×20 Block Fall board, score ${score}, lines ${lines}, level ${level}`,
  },
  'ja-JP': {
    privacyBadge: 'ローカル実行・送信なし・保存なし',
    privacyNote:
      'ブロックの落下・衝突判定・ライン消去・スコア計算・7-bag 抽選はすべてブラウザ内で完結します。通信・アップロード・localStorage 保存は一切行わず、ベストスコアはページをリロードするとリセットされます。',
    scoreLabel: 'スコア',
    bestScoreLabel: 'ベスト',
    linesLabel: '消去ライン',
    levelLabel: 'レベル',
    startLevelLabel: '開始レベル',
    holdLabel: 'ホールド (C/Shift)',
    nextLabel: 'ネクスト',
    piecesLabel: '設置数',
    speedLabel: '落下間隔',
    speedValue: ms => `${ms} ms`,
    startBtn: 'ゲーム開始',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直し',
    playAgainBtn: 'もう一度遊ぶ',
    readyTitle: '準備完了',
    readyDesc: '7 種類のブロックを移動・回転させて横一列をそろえて消去しましょう。',
    pausedTitle: '一時停止中',
    pausedDesc: 'P キーまたは再開ボタンでゲームに戻れます。',
    overTitle: 'ゲームオーバー',
    overDesc: (score, lines, level, best) =>
      `スコア ${score} · ライン ${lines} · Lv.${level} · ベスト ${best}`,
    statusReady: '開始レベルを選んで「ゲーム開始」、または矢印キーでスタート',
    statusPlaying: '←/→ 移動 · ↑/X 回転 · Z/Q 逆回転 · ↓ ソフト · Space ハード · C ホールド',
    statusPaused: '一時停止中（P または再開ボタンで続行）',
    statusOver: '上端まで積み上がりました',
    clearLabels: {
      1: 'シングル',
      2: 'ダブル',
      3: 'トリプル',
      4: 'クアッド！',
    },
    comboBadge: count => `コンボ ×${count}`,
    holdEmpty: 'なし',
    holdUsedHint: '設置後に再使用可',
    controlsTitle: 'タッチ / 画面ボタン',
    btnLeft: '左',
    btnRight: '右',
    btnRotateCCW: '左回転',
    btnRotateCW: '右回転',
    btnSoftDrop: 'ソフト',
    btnHardDrop: 'ハード',
    btnHold: '保持',
    shortcutsTitle: 'キーボード操作',
    shortcuts: [
      { key: '← / → / A / D', desc: '左右移動' },
      { key: '↑ / W / X', desc: '時計回り回転' },
      { key: 'Z / Q', desc: '反時計回り回転' },
      { key: '↓ / S', desc: 'ソフトドロップ (+1/段)' },
      { key: 'Space', desc: 'ハードドロップ (+2/段)' },
      { key: 'C / Shift', desc: 'ホールド / 入れ替え' },
      { key: 'P / R', desc: '一時停止 / やり直し' },
    ],
    howToTitle: 'ルールとスコア計算',
    howToItems: [
      '7-bag 方式を採用し、7 個ごとに I / O / T / S / Z / J / L の全種が 1 つずつ出現します。',
      '半透明の枠は落下予測（ゴースト）です。壁際での回転時は簡易キック補正が働きます。',
      '1〜4 ライン消去の基本点は 100 / 300 / 500 / 800 × レベル。連続消去で 50 × (コンボ-1) × レベルが加算されます。',
      '10 ライン消去ごとにレベルが上がり（最大 15）、落下速度が速くなります。ホールドは 1 設置ごとに 1 回使えます。',
    ],
    canvasAria: (score, lines, level) =>
      `10×20 ブロック落とし盤面、スコア ${score}、ライン ${lines}、レベル ${level}`,
  },
}

const CELL_PX = 28

function drawBlockCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  type: PieceType,
) {
  const color = PIECE_COLORS[type]
  const pad = 1
  const inner = size - pad * 2

  ctx.fillStyle = color.fill
  ctx.fillRect(x + pad, y + pad, inner, inner)

  // Top & left highlight bevel
  ctx.fillStyle = color.highlight
  ctx.globalAlpha = 0.65
  ctx.fillRect(x + pad, y + pad, inner, 3)
  ctx.fillRect(x + pad, y + pad, 3, inner)

  // Bottom & right shadow bevel
  ctx.fillStyle = color.shadow
  ctx.globalAlpha = 0.7
  ctx.fillRect(x + pad, y + pad + inner - 3, inner, 3)
  ctx.fillRect(x + pad + inner - 3, y + pad, 3, inner)

  ctx.globalAlpha = 1
  // Subtle inner sheen
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(x + pad + 3, y + pad + 3, Math.max(0, inner - 6), Math.max(0, (inner - 6) * 0.45))
}

function PiecePreview({
  type,
  size = 18,
  dimmed = false,
  emptyText,
}: {
  type: PieceType | null
  size?: number
  dimmed?: boolean
  emptyText?: string
}) {
  if (!type) {
    return (
      <div className="flex h-14 items-center justify-center text-xs text-gray-400 dark:text-gray-500">
        {emptyText ?? '-'}
      </div>
    )
  }

  const { cells, width, height } = getPreviewBounds(type, 0)
  const color = PIECE_COLORS[type]
  const occupied = new Set(cells.map(c => `${c.row},${c.col}`))

  return (
    <div
      className={`inline-grid gap-[2px] transition-opacity ${dimmed ? 'opacity-40' : 'opacity-100'}`}
      style={{
        gridTemplateColumns: `repeat(${width}, ${size}px)`,
        gridTemplateRows: `repeat(${height}, ${size}px)`,
      }}
      aria-label={type}
    >
      {Array.from({ length: height }).map((_, r) =>
        Array.from({ length: width }).map((__, c) => {
          const filled = occupied.has(`${r},${c}`)
          return (
            <div
              key={`${r}-${c}`}
              className="rounded-[2px]"
              style={
                filled
                  ? {
                      backgroundColor: color.fill,
                      boxShadow: `inset 2px 2px 0 ${color.highlight}aa, inset -2px -2px 0 ${color.shadow}bb`,
                    }
                  : undefined
              }
            />
          )
        }),
      )}
    </div>
  )
}

export default function BlockFallGame() {
  const { language } = useI18n()
  const safeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const t = COPY[safeLocale]

  const [game, setGame] = useState<BlockFallState>(() => createGame({ startLevel: 1 }))
  const [clearBanner, setClearBanner] = useState<{
    id: number
    clearCount: 1 | 2 | 3 | 4
    combo: number
  } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const lastSeqRef = useRef(0)
  const prevPiecesLockedRef = useRef(0)

  const dropIntervalMs = getDropIntervalMs(game.level)

  const triggerStart = useCallback(() => {
    setGame(prev => (prev.phase === 'gameover' ? restartGame(prev) : startGame(prev)))
  }, [])

  const triggerPauseToggle = useCallback(() => {
    setGame(prev => togglePause(prev))
  }, [])

  const triggerRestart = useCallback(() => {
    setClearBanner(null)
    setGame(prev => restartGame(prev))
  }, [])

  const handleStartLevelChange = useCallback((lvl: number) => {
    setGame(prev => {
      if (prev.phase === 'ready') {
        return setStartLevel(prev, lvl)
      }
      return restartGame(prev, Math.random, lvl)
    })
    setClearBanner(null)
  }, [])

  const applyAction = useCallback((action: NonNullable<ReturnType<typeof mapKeyToAction>>) => {
    setGame(prev => {
      if (action === 'pause') return togglePause(prev)
      if (action === 'restart') return restartGame(prev)

      // Allow arrow keys to quick-start from ready state
      if (prev.phase === 'ready' && (action === 'left' || action === 'right' || action === 'softDrop' || action === 'rotateCW')) {
        return startGame(prev)
      }

      if (prev.phase !== 'playing') return prev

      switch (action) {
        case 'left':
          return movePiece(prev, 0, -1, false)
        case 'right':
          return movePiece(prev, 0, 1, false)
        case 'softDrop':
          return movePiece(prev, 1, 0, true)
        case 'hardDrop':
          return hardDrop(prev)
        case 'rotateCW':
          return rotatePiece(prev, 1)
        case 'rotateCCW':
          return rotatePiece(prev, -1)
        case 'hold':
          return holdPiece(prev)
        default:
          return prev
      }
    })
  }, [])

  // Show line clear / combo banner when a new piece locks with cleared lines
  useEffect(() => {
    if (game.piecesLocked !== prevPiecesLockedRef.current) {
      prevPiecesLockedRef.current = game.piecesLocked
      if (game.lastClearCount >= 1 && game.lastClearCount <= 4) {
        lastSeqRef.current += 1
        setClearBanner({
          id: lastSeqRef.current,
          clearCount: game.lastClearCount as 1 | 2 | 3 | 4,
          combo: game.combo,
        })
      }
    }
  }, [game.piecesLocked, game.lastClearCount, game.combo])

  // Auto-hide clear banner after 1.3s
  useEffect(() => {
    if (!clearBanner) return
    const timer = window.setTimeout(() => setClearBanner(null), 1300)
    return () => window.clearTimeout(timer)
  }, [clearBanner])

  // Gravity timer
  useEffect(() => {
    if (game.phase !== 'playing') return
    const timer = window.setInterval(() => {
      setGame(prev => stepGame(prev))
    }, dropIntervalMs)
    return () => window.clearInterval(timer)
  }, [game.phase, dropIntervalMs])

  // Keyboard listener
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
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const action = mapKeyToAction(e.key)
      if (!action) return

      // Avoid hijacking space/arrows for page scroll while interacting
      if (
        e.key === ' ' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp'
      ) {
        e.preventDefault()
      }

      if (action === 'restart' && e.repeat) return
      if (action === 'pause' && e.repeat) return
      if (action === 'hardDrop' && e.repeat) return
      if (action === 'hold' && e.repeat) return

      applyAction(action)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [applyAction])

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = BOARD_COLS * CELL_PX
    const height = BOARD_ROWS * CELL_PX
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr
      canvas.height = height * dpr
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const isDark = document.documentElement.classList.contains('dark')
    const bg = isDark ? '#0f172a' : '#f8fafc'
    const grid = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'
    const border = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.14)'

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    // Grid lines
    ctx.strokeStyle = grid
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let c = 1; c < BOARD_COLS; c += 1) {
      const x = c * CELL_PX + 0.5
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let r = 1; r < BOARD_ROWS; r += 1) {
      const y = r * CELL_PX + 0.5
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()

    // Locked blocks
    for (let r = 0; r < game.rows; r += 1) {
      for (let c = 0; c < game.cols; c += 1) {
        const cell = game.board[r]?.[c]
        if (cell) {
          drawBlockCell(ctx, c * CELL_PX, r * CELL_PX, CELL_PX, cell)
        }
      }
    }

    // Ghost piece
    if (game.active && (game.phase === 'playing' || game.phase === 'paused')) {
      const ghost = getGhostPiece(game)
      if (ghost && ghost.row !== game.active.row) {
        const ghostColor = PIECE_COLORS[ghost.type].fill
        ctx.save()
        ctx.strokeStyle = ghostColor
        ctx.lineWidth = 1.5
        ctx.setLineDash([4, 3])
        ctx.globalAlpha = 0.72
        for (const { row, col } of getPieceCells(ghost)) {
          if (row >= 0 && row < game.rows && col >= 0 && col < game.cols) {
            ctx.fillStyle = ghostColor
            ctx.globalAlpha = 0.14
            ctx.fillRect(col * CELL_PX + 2, row * CELL_PX + 2, CELL_PX - 4, CELL_PX - 4)
            ctx.globalAlpha = 0.75
            ctx.strokeRect(col * CELL_PX + 2, row * CELL_PX + 2, CELL_PX - 4, CELL_PX - 4)
          }
        }
        ctx.restore()
      }
    }

    // Active piece
    if (game.active) {
      for (const { row, col } of getPieceCells(game.active)) {
        if (row >= 0 && row < game.rows && col >= 0 && col < game.cols) {
          drawBlockCell(ctx, col * CELL_PX, row * CELL_PX, CELL_PX, game.active.type)
        }
      }
    }

    // Subtle board frame
    ctx.strokeStyle = border
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1)
  }, [game])

  // Redraw when dark mode toggles via class mutation
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setGame(prev => ({ ...prev }))
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const statusText =
    game.phase === 'ready'
      ? t.statusReady
      : game.phase === 'paused'
        ? t.statusPaused
        : game.phase === 'gameover'
          ? t.statusOver
          : t.statusPlaying

  const boardWidth = BOARD_COLS * CELL_PX
  const boardHeight = BOARD_ROWS * CELL_PX

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy Notice */}
        <div className="flex flex-wrap items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <span className="font-semibold">{t.privacyBadge}：</span>
            <span>{t.privacyNote}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              {t.scoreLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {game.score.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Award className="h-3.5 w-3.5 text-indigo-500" />
              {t.bestScoreLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {game.bestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Layers className="h-3.5 w-3.5 text-emerald-500" />
              {t.linesLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {game.lines}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Gauge className="h-3.5 w-3.5 text-sky-500" />
              {t.levelLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {game.level}
            </div>
          </div>
        </div>

        {/* Control Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t.startLevelLabel}:
            </span>
            {START_LEVEL_OPTIONS.map(lvl => {
              const active = game.startLevel === lvl
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleStartLevelChange(lvl)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  Lv.{lvl}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {game.phase === 'ready' || game.phase === 'gameover' ? (
              <button
                type="button"
                onClick={triggerStart}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <Play className="h-4 w-4" />
                {game.phase === 'gameover' ? t.playAgainBtn : t.startBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={triggerPauseToggle}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                {game.phase === 'paused' ? (
                  <>
                    <Play className="h-4 w-4" />
                    {t.resumeBtn}
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" />
                    {t.pauseBtn}
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={triggerRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <RotateCcw className="h-4 w-4" />
              {t.restartBtn}
            </button>
          </div>
        </div>

        {/* Status Line */}
        <p className="text-center text-xs text-gray-600 dark:text-gray-400">{statusText}</p>

        {/* Main Game Area */}
        <div className="flex flex-col items-center gap-5 lg:flex-row lg:items-start lg:justify-center">
          {/* Hold & Info (Left on desktop) */}
          <div className="order-2 flex w-full max-w-[340px] gap-3 lg:order-1 lg:w-44 lg:flex-col">
            <button
              type="button"
              onClick={() => applyAction('hold')}
              disabled={game.phase !== 'playing' || !game.canHold}
              className="flex flex-1 flex-col items-center rounded-xl border border-gray-200 bg-white p-3 text-center transition-colors hover:border-indigo-300 disabled:cursor-not-allowed disabled:opacity-75 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-700"
            >
              <span className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
                {t.holdLabel}
              </span>
              <div className="flex h-16 items-center justify-center">
                <PiecePreview
                  type={game.hold}
                  dimmed={!game.canHold}
                  emptyText={t.holdEmpty}
                />
              </div>
              {!game.canHold && game.phase === 'playing' && (
                <span className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                  {t.holdUsedHint}
                </span>
              )}
            </button>

            <div className="flex flex-1 flex-col justify-center gap-2 rounded-xl border border-gray-200 bg-white p-3 text-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">{t.piecesLabel}</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {game.piecesLocked}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">{t.speedLabel}</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {t.speedValue(dropIntervalMs)}
                </span>
              </div>
            </div>
          </div>

          {/* Center Canvas Board */}
          <div className="order-1 flex flex-col items-center lg:order-2">
            <div className="relative overflow-hidden rounded-xl border-2 border-gray-300 bg-slate-50 shadow-sm dark:border-gray-700 dark:bg-slate-900">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={t.canvasAria(game.score, game.lines, game.level)}
                className="block touch-none select-none"
                style={{ width: `${boardWidth}px`, height: `${boardHeight}px`, maxWidth: '100%' }}
              />

              {/* Line Clear / Combo Toast */}
              {clearBanner && game.phase === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center">
                  <div className="rounded-full bg-indigo-600/95 px-3.5 py-1 text-xs font-bold text-white shadow-lg backdrop-blur">
                    {t.clearLabels[clearBanner.clearCount]}
                    {clearBanner.combo >= 2 ? ` · ${t.comboBadge(clearBanner.combo)}` : ''}
                  </div>
                </div>
              )}

              {/* Ready / Paused / Game Over Overlay */}
              {game.phase !== 'playing' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-5 text-center backdrop-blur-[2px]">
                  <h2 className="text-xl font-bold text-white">
                    {game.phase === 'ready'
                      ? t.readyTitle
                      : game.phase === 'paused'
                        ? t.pausedTitle
                        : t.overTitle}
                  </h2>
                  <p className="mt-2 max-w-[230px] text-xs leading-relaxed text-slate-200">
                    {game.phase === 'ready'
                      ? t.readyDesc
                      : game.phase === 'paused'
                        ? t.pausedDesc
                        : t.overDesc(game.score, game.lines, game.level, game.bestScore)}
                  </p>
                  <button
                    type="button"
                    onClick={game.phase === 'paused' ? triggerPauseToggle : triggerStart}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow transition-colors hover:bg-indigo-400"
                  >
                    <Play className="h-4 w-4" />
                    {game.phase === 'ready'
                      ? t.startBtn
                      : game.phase === 'paused'
                        ? t.resumeBtn
                        : t.playAgainBtn}
                  </button>
                </div>
              )}
            </div>

            {/* Touch / On-screen controls */}
            <div className="mt-4 w-full max-w-[300px] space-y-2">
              <div className="text-center text-[11px] font-medium text-gray-500 dark:text-gray-400">
                {t.controlsTitle}
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => applyAction('rotateCCW')}
                  aria-label={t.btnRotateCCW}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="text-[10px]">{t.btnRotateCCW}</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyAction('rotateCW')}
                  aria-label={t.btnRotateCW}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <RotateCw className="h-4 w-4" />
                  <span className="text-[10px]">{t.btnRotateCW}</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyAction('hold')}
                  aria-label={t.btnHold}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <Archive className="h-4 w-4" />
                  <span className="text-[10px]">{t.btnHold}</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyAction('hardDrop')}
                  aria-label={t.btnHardDrop}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-indigo-300 bg-indigo-50 py-2 text-xs font-semibold text-indigo-700 active:scale-95 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  <ChevronsDown className="h-4 w-4" />
                  <span className="text-[10px]">{t.btnHardDrop}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => applyAction('left')}
                  aria-label={t.btnLeft}
                  className="flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white py-2.5 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.btnLeft}
                </button>
                <button
                  type="button"
                  onClick={() => applyAction('softDrop')}
                  aria-label={t.btnSoftDrop}
                  className="flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white py-2.5 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <ArrowDown className="h-4 w-4" />
                  {t.btnSoftDrop}
                </button>
                <button
                  type="button"
                  onClick={() => applyAction('right')}
                  aria-label={t.btnRight}
                  className="flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white py-2.5 text-xs font-medium text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  {t.btnRight}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Next Queue & Shortcuts (Right on desktop) */}
          <div className="order-3 flex w-full max-w-[340px] flex-col gap-3 lg:w-52">
            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-2 text-center text-xs font-semibold text-gray-600 dark:text-gray-300">
                {t.nextLabel}
              </div>
              <div className="flex flex-row items-center justify-around gap-3 lg:flex-col">
                {game.nextQueue.map((type, idx) => (
                  <div
                    key={`${idx}-${type}`}
                    className={`flex min-h-[52px] min-w-[76px] items-center justify-center rounded-lg border p-2 ${
                      idx === 0
                        ? 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/60 dark:bg-indigo-950/30'
                        : 'border-gray-100 bg-gray-50/60 dark:border-gray-800 dark:bg-gray-800/40'
                    }`}
                  >
                    <PiecePreview type={type} size={idx === 0 ? 18 : 14} />
                  </div>
                ))}
              </div>
            </div>

            <div className="hidden rounded-xl border border-gray-200 bg-white p-3 lg:block dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
                {t.shortcutsTitle}
              </div>
              <ul className="space-y-1.5 text-[11px]">
                {t.shortcuts.map(item => (
                  <li key={item.key} className="flex items-center justify-between gap-2">
                    <kbd className="rounded border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {item.key}
                    </kbd>
                    <span className="text-right text-gray-500 dark:text-gray-400">
                      {item.desc}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* How To Play */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100">
            <Info className="h-4 w-4 text-indigo-500" />
            {t.howToTitle}
          </div>
          <ul className="list-inside list-disc space-y-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
            {t.howToItems.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
