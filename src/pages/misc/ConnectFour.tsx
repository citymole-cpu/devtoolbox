import { useState, useEffect, useCallback, useMemo, type CSSProperties } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Users,
  Cpu,
  Trophy,
  Handshake,
  Info,
  Trash2,
  Undo2,
  ArrowDown,
  Keyboard,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  COLS,
  ROWS,
  COLUMN_LABELS,
  SUPPORTED_PLAYERS,
  applyMove,
  applyScore,
  canUndo,
  chooseAiMove,
  coordToIndex,
  createEmptyScores,
  createInitialState,
  formatCoord,
  getDropRow,
  isAiTurn,
  undoMove,
  type GameMode,
  type GameState,
  type Player,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/connectFour'

interface ConnectFourCopy {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modePvp: string
  modeAi: string
  humanSideLabel: string
  sideRed: string
  sideYellow: string
  redFirstHint: string
  keyboardHint: string
  scoreTitle: string
  scoreResetBtn: string
  drawLabel: string
  playerRed: string
  playerYellow: string
  colorRed: string
  colorYellow: string
  youLabel: string
  aiLabel: string
  statusTurn: (label: string, colorName: string) => string
  statusAiThinking: (colorName: string) => string
  statusWin: (label: string, colorName: string) => string
  statusDraw: string
  undoBtn: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  lastMoveLabel: string
  hoverColLabel: string
  noneLabel: string
  recentMovesTitle: string
  noMovesYet: string
  colAria: (col: number, rowsLeft: number) => string
  colFullAria: (col: number) => string
  boardAria: string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, ConnectFourCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局判定、重力落子与 AI 完全在浏览器本地计算，零网络请求，比分与棋步仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    humanSideLabel: '你的棋子',
    sideRed: '执红（先手）',
    sideYellow: '执黄（后手）',
    redFirstHint: '红方先行，黄方后行',
    keyboardHint: '点击列或按数字键 1–7 落子',
    scoreTitle: '本页战绩统计',
    scoreResetBtn: '清零战绩',
    drawLabel: '平局',
    playerRed: '红方',
    playerYellow: '黄方',
    colorRed: '红棋',
    colorYellow: '黄棋',
    youLabel: '你',
    aiLabel: '电脑',
    statusTurn: (label, colorName) => `轮到 ${label}（${colorName}）落子`,
    statusAiThinking: (colorName) => `电脑（${colorName}）思考中…`,
    statusWin: (label, colorName) => `终局！${label}（${colorName}）四连获胜！`,
    statusDraw: '终局！棋盘已满，双方平局！',
    undoBtn: '悔棋',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `已走 ${n} 手`,
    lastMoveLabel: '上一手',
    hoverColLabel: '预览列',
    noneLabel: '—',
    recentMovesTitle: '最近落子记录',
    noMovesYet: '尚未落子，红方先行（推荐中列 4）',
    colAria: (col, rowsLeft) => `第 ${col} 列落子（剩余 ${rowsLeft} 个空位）`,
    colFullAria: (col) => `第 ${col} 列已满`,
    boardAria: '7×6 四子棋棋盘',
    howToTitle: '玩法与规则说明',
    howToItems: [
      '标准 7 列 × 6 行棋盘：红方先手，双方轮流选择一列投入棋子，棋子受重力下落至该列最底部的空位。',
      '率先在横向、纵向或任意斜向连成 4 枚（或以上）同色棋子的一方获胜，获胜连线将高亮显示。',
      '全部 42 个格位填满仍无人四连时判为平局；已满的列无法继续落子。',
      '对阵电脑模式采用纯前端战术 AI：优先自己成四获胜，其次拦截对方三连威胁，同时避免给对方直接送胜。',
      '支持悔棋（双人模式回退 1 手，人机模式自动回退至你的上一回合）及数字键 1–7 快速落子。',
      '零网络请求、零上传、零持久化（不写入 localStorage），所有战绩仅保存在当前页面内存中。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'All board logic, gravity physics, and AI run locally in your browser with zero network requests. Scores and move history live only in page memory (no localStorage) and reset on refresh.',
    modeLabel: 'Game Mode',
    modePvp: '2 Players',
    modeAi: 'vs Computer',
    humanSideLabel: 'Your Disc',
    sideRed: 'Red (First)',
    sideYellow: 'Yellow (Second)',
    redFirstHint: 'Red always moves first',
    keyboardHint: 'Click a column or press 1–7 to drop',
    scoreTitle: 'Session Scoreboard',
    scoreResetBtn: 'Reset Scores',
    drawLabel: 'Draws',
    playerRed: 'Red',
    playerYellow: 'Yellow',
    colorRed: 'Red',
    colorYellow: 'Yellow',
    youLabel: 'You',
    aiLabel: 'AI',
    statusTurn: (label, colorName) => `${label} (${colorName}) to drop`,
    statusAiThinking: (colorName) => `AI (${colorName}) is thinking…`,
    statusWin: (label, colorName) => `${label} (${colorName}) wins with 4 in a row!`,
    statusDraw: 'Board is full — Draw!',
    undoBtn: 'Undo',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `${n} move${n === 1 ? '' : 's'}`,
    lastMoveLabel: 'Last move',
    hoverColLabel: 'Column',
    noneLabel: '—',
    recentMovesTitle: 'Recent Moves',
    noMovesYet: 'No moves yet — Red moves first (center col 4 recommended)',
    colAria: (col, rowsLeft) => `Drop disc in column ${col} (${rowsLeft} slots left)`,
    colFullAria: (col) => `Column ${col} is full`,
    boardAria: '7×6 Connect Four board',
    howToTitle: 'Rules & AI Notes',
    howToItems: [
      'Standard 7×6 vertical grid: Red moves first, and players take turns dropping discs into any non-full column. Discs fall to the lowest open slot.',
      'First player to connect 4 or more matching discs horizontally, vertically, or diagonally wins. The winning discs are highlighted.',
      'If all 42 slots are filled without a four-in-a-row, the game ends in a draw.',
      'The Computer AI runs purely locally: it prioritizes winning immediately, blocking opponent three-in-a-row threats, controlling the center column, and avoiding moves that gift an immediate win above.',
      'Supports Undo (1 move in 2-Player mode, or back to your turn in vs Computer mode) and keyboard shortcuts 1–7.',
      'Zero network requests, zero uploads, and zero persistence — scores stay strictly in React memory for this visit.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 通信・保存なし',
    privacyNote:
      '勝敗判定・落下処理・AI はすべてブラウザ内で計算されます。通信や localStorage への保存は一切なく、戦績や履歴はページ再読み込みでリセットされます。',
    modeLabel: '対戦モード',
    modePvp: '2人対戦',
    modeAi: 'CPU対戦',
    humanSideLabel: 'あなたの色',
    sideRed: '赤（先手）',
    sideYellow: '黄（後手）',
    redFirstHint: '常に赤が先手です',
    keyboardHint: '列をクリック、またはキー 1–7 で投下',
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引き分け',
    playerRed: '赤',
    playerYellow: '黄',
    colorRed: '赤コマ',
    colorYellow: '黄コマ',
    youLabel: 'あなた',
    aiLabel: 'CPU',
    statusTurn: (label, colorName) => `${label}（${colorName}）の番です`,
    statusAiThinking: (colorName) => `CPU（${colorName}）が思考中…`,
    statusWin: (label, colorName) => `${label}（${colorName}）の四目並べ勝利！`,
    statusDraw: '盤面が埋まり引き分けです',
    undoBtn: '待った',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一局',
    movesCount: (n) => `${n} 手目`,
    lastMoveLabel: '直前の手',
    hoverColLabel: '選択列',
    noneLabel: '—',
    recentMovesTitle: '直近の着手履歴',
    noMovesYet: 'まだ着手されていません（赤先手・中央列 4 がおすすめ）',
    colAria: (col, rowsLeft) => `${col} 列目に落とす（残り ${rowsLeft} マス）`,
    colFullAria: (col) => `${col} 列目は満杯です`,
    boardAria: '7×6 四目並べ盤面',
    howToTitle: 'ルール・AI の説明',
    howToItems: [
      '標準の 7 列 × 6 行盤面：赤が先手で、交互に空きのある列へコマを落とします。コマは重力で最も下の空きマスへ落ちます。',
      '縦・横・斜めのいずれかに同じ色のコマを 4 つ（以上）先に並べた方の勝利です。勝利ラインはハイライト表示されます。',
      '全 42 マスが埋まっても勝敗が決まらない場合は引き分けです。',
      'CPU はローカルの戦術 AI です：自身の四連勝利を最優先し、次に相手の三連を阻止しつつ、中央列を重視して相手に即勝の隙を与えない手を選びます。',
      '「待った」（2人対戦は 1 手、CPU 対戦はあなたの手番まで戻る）と数字キー 1–7 による操作に対応しています。',
      '通信・送信・localStorage への保存は一切なく、戦績はこのページのメモリ内にのみ保持されます。',
    ],
  },
}

const DROP_STYLES = `
@keyframes cf-drop-in {
  0% {
    transform: translateY(calc(var(--cf-drop-rows, 1) * -118%)) scale(0.96);
    opacity: 0.9;
  }
  72% {
    transform: translateY(3%) scale(1.01, 0.98);
    opacity: 1;
  }
  88% {
    transform: translateY(-2.5%) scale(0.995, 1.01);
  }
  100% {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}
.cf-disc-drop {
  animation: cf-drop-in var(--cf-drop-duration, 360ms) cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  .cf-disc-drop {
    animation: none;
  }
}
`

function getDiscClass(player: Player): string {
  if (player === 'red') {
    return 'bg-gradient-to-br from-rose-400 via-red-500 to-red-700 border-red-300/70 shadow-[inset_0_-4px_6px_rgba(127,29,29,0.55),inset_0_3px_5px_rgba(255,255,255,0.45),0_2px_4px_rgba(0,0,0,0.3)]'
  }
  return 'bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 border-yellow-100/80 shadow-[inset_0_-4px_6px_rgba(146,64,14,0.45),inset_0_3px_5px_rgba(255,255,255,0.65),0_2px_4px_rgba(0,0,0,0.3)]'
}

function getPreviewDiscClass(player: Player): string {
  if (player === 'red') {
    return 'bg-gradient-to-br from-rose-400 to-red-600 ring-2 ring-red-300/80 shadow-md'
  }
  return 'bg-gradient-to-br from-amber-200 to-yellow-500 ring-2 ring-yellow-200/80 shadow-md'
}

export default function ConnectFour() {
  const { language } = useI18n()
  const safeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[safeLocale]

  const [game, setGame] = useState<GameState>(() =>
    createInitialState({ mode: 'ai', humanPlayer: 'red' })
  )
  const [scores, setScores] = useState<ScoreBoard>(() => createEmptyScores())
  const [hoveredCol, setHoveredCol] = useState<number | null>(null)

  const aiActive = isAiTurn(game)

  const winningIndexSet = useMemo(() => {
    const set = new Set<number>()
    if (game.winningLine) {
      for (const coord of game.winningLine) {
        set.add(coordToIndex(coord.row, coord.col))
      }
    }
    return set
  }, [game.winningLine])

  const commitMove = useCallback((col: number) => {
    setGame((prev) => {
      if (prev.status !== 'playing') return prev
      const res = applyMove(prev, col)
      if (!res.valid) return prev
      if (res.state.status !== 'playing') {
        setScores((s) => applyScore(s, res.state))
      }
      return res.state
    })
  }, [])

  // Short delay for AI move so board transitions remain readable
  useEffect(() => {
    if (!aiActive) return
    const timer = window.setTimeout(() => {
      const col = chooseAiMove(game)
      if (col !== null) {
        commitMove(col)
      }
    }, 320)
    return () => window.clearTimeout(timer)
  }, [aiActive, game, commitMove])

  const handleColClick = useCallback(
    (col: number) => {
      if (game.status !== 'playing' || aiActive) return
      if (getDropRow(game.board, col) < 0) return
      commitMove(col)
    },
    [game.status, game.board, aiActive, commitMove]
  )

  // Keyboard support: press 1-7 to drop into that column
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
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
      if (e.key >= '1' && e.key <= '7') {
        const col = Number(e.key) - 1
        if (game.status === 'playing' && !aiActive && getDropRow(game.board, col) >= 0) {
          e.preventDefault()
          commitMove(col)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game.status, game.board, aiActive, commitMove])

  const handleRestart = useCallback(() => {
    setGame((prev) =>
      createInitialState({ mode: prev.mode, humanPlayer: prev.humanPlayer })
    )
    setHoveredCol(null)
  }, [])

  const handleModeChange = useCallback((mode: GameMode) => {
    setGame((prev) => {
      if (prev.mode === mode) return prev
      return createInitialState({ mode, humanPlayer: prev.humanPlayer })
    })
    setHoveredCol(null)
  }, [])

  const handleHumanPlayerChange = useCallback((player: Player) => {
    setGame((prev) => {
      if (prev.humanPlayer === player && prev.mode === 'ai') return prev
      return createInitialState({ mode: 'ai', humanPlayer: player })
    })
    setHoveredCol(null)
  }, [])

  const handleUndo = useCallback(() => {
    setGame((prev) => {
      if (!canUndo(prev)) return prev
      const res = undoMove(prev)
      return res.valid ? res.state : prev
    })
    setHoveredCol(null)
  }, [])

  const handleResetScores = useCallback(() => {
    setScores(createEmptyScores())
  }, [])

  const getPlayerLabel = useCallback(
    (player: Player): string => {
      if (game.mode === 'ai') {
        return player === game.humanPlayer ? copy.youLabel : copy.aiLabel
      }
      return player === 'red' ? copy.playerRed : copy.playerYellow
    },
    [game.mode, game.humanPlayer, copy]
  )

  const getColorName = useCallback(
    (player: Player): string => (player === 'red' ? copy.colorRed : copy.colorYellow),
    [copy]
  )

  const activePreviewCol =
    game.status === 'playing' && !aiActive && hoveredCol !== null && getDropRow(game.board, hoveredCol) >= 0
      ? hoveredCol
      : null

  const activePreviewRow =
    activePreviewCol !== null ? getDropRow(game.board, activePreviewCol) : -1

  const recentMoves = useMemo(
    () => game.history.slice(-10).reverse(),
    [game.history]
  )

  const canUndoNow = canUndo(game)

  let statusBannerClass =
    'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70 text-blue-900 dark:text-blue-100'
  let statusText = copy.statusTurn(
    getPlayerLabel(game.currentPlayer),
    getColorName(game.currentPlayer)
  )

  if (game.status === 'won' && game.winner) {
    statusBannerClass =
      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-100'
    statusText = copy.statusWin(getPlayerLabel(game.winner), getColorName(game.winner))
  } else if (game.status === 'draw') {
    statusBannerClass =
      'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-100'
    statusText = copy.statusDraw
  } else if (aiActive) {
    statusBannerClass =
      'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70 text-indigo-900 dark:text-indigo-100'
    statusText = copy.statusAiThinking(getColorName(game.currentPlayer))
  }

  return (
    <ToolPage>
      <style>{DROP_STYLES}</style>

      <div className="space-y-6">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/15 dark:bg-emerald-400/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {copy.privacyBadge}
          </span>
          <span className="text-gray-600 dark:text-gray-300">{copy.privacyNote}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Controls & Status & Board */}
          <div className="lg:col-span-8 space-y-4">
            {/* Control panel */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Mode selector */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {copy.modeLabel}
                  </span>
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleModeChange('ai')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        game.mode === 'ai'
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700/70'
                      }`}
                    >
                      <Cpu className="h-3.5 w-3.5" />
                      {copy.modeAi}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeChange('pvp')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        game.mode === 'pvp'
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700/70'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      {copy.modePvp}
                    </button>
                  </div>
                </div>

                {/* Human color selector when vs AI */}
                {game.mode === 'ai' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {copy.humanSideLabel}
                    </span>
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleHumanPlayerChange('red')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          game.humanPlayer === 'red'
                            ? 'bg-red-600 text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700/70'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-400 ring-1 ring-white/80" />
                        {copy.sideRed}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHumanPlayerChange('yellow')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          game.humanPlayer === 'yellow'
                            ? 'bg-amber-500 text-gray-950 shadow-sm'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700/70'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-yellow-300 ring-1 ring-amber-700/50" />
                        {copy.sideYellow}
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.redFirstHint}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-1 font-medium text-gray-700 dark:text-gray-300">
                    {copy.movesCount(game.moveCount)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Keyboard className="h-3.5 w-3.5" />
                    {copy.keyboardHint}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!canUndoNow}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    {copy.undoBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {game.status === 'playing' ? copy.restartBtn : copy.playAgainBtn}
                  </button>
                </div>
              </div>
            </div>

            {/* Turn / result status banner */}
            <div
              role="status"
              aria-live="polite"
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${statusBannerClass}`}
            >
              <div className="flex items-center gap-2.5 font-semibold text-sm sm:text-base">
                {game.status === 'won' ? (
                  <Trophy className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : game.status === 'draw' ? (
                  <Handshake className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
                ) : (
                  <span
                    className={`h-4 w-4 rounded-full shrink-0 border ${getDiscClass(game.currentPlayer)}`}
                  />
                )}
                <span>{statusText}</span>
              </div>

              <div className="flex items-center gap-3 text-xs font-medium opacity-85">
                <span>
                  {copy.lastMoveLabel}:{' '}
                  {game.lastMove
                    ? `${COLUMN_LABELS[game.lastMove.col]} (${formatCoord(game.lastMove.row, game.lastMove.col)})`
                    : copy.noneLabel}
                </span>
                {activePreviewCol !== null && (
                  <span>
                    {copy.hoverColLabel}: {COLUMN_LABELS[activePreviewCol]}
                  </span>
                )}
              </div>
            </div>

            {/* Interactive 7x6 Board */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-5 shadow-sm">
              <div
                className="mx-auto w-full max-w-[540px] select-none"
                onMouseLeave={() => setHoveredCol(null)}
              >
                {/* Column hover preview lane */}
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 px-2 sm:px-3 pb-2">
                  {Array.from({ length: COLS }, (_, col) => {
                    const dropRow = getDropRow(game.board, col)
                    const colFull = dropRow < 0
                    const isHovered = activePreviewCol === col
                    const disabled = game.status !== 'playing' || aiActive || colFull
                    return (
                      <button
                        key={col}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleColClick(col)}
                        onMouseEnter={() => setHoveredCol(col)}
                        onFocus={() => setHoveredCol(col)}
                        aria-label={
                          colFull
                            ? copy.colFullAria(col + 1)
                            : copy.colAria(col + 1, dropRow + 1)
                        }
                        className="group relative flex flex-col items-center justify-end h-12 sm:h-14 focus:outline-none disabled:cursor-not-allowed"
                      >
                        <div
                          className={`w-[82%] aspect-square rounded-full transition-all duration-150 flex items-center justify-center ${
                            isHovered
                              ? `${getPreviewDiscClass(game.currentPlayer)} opacity-100 translate-y-0 scale-100`
                              : colFull
                                ? 'opacity-15 scale-75'
                                : 'opacity-0 -translate-y-2 scale-90 group-hover:opacity-60'
                          }`}
                        >
                          {isHovered && (
                            <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white/95 drop-shadow" />
                          )}
                        </div>
                        <span
                          className={`mt-0.5 text-[10px] sm:text-xs font-semibold leading-none ${
                            isHovered
                              ? 'text-brand-600 dark:text-brand-400'
                              : colFull
                                ? 'text-gray-300 dark:text-gray-600'
                                : 'text-gray-400 dark:text-gray-500'
                          }`}
                        >
                          {COLUMN_LABELS[col]}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Blue Connect Four Rack */}
                <div
                  role="grid"
                  aria-label={copy.boardAria}
                  className="rounded-2xl bg-gradient-to-b from-blue-600 via-blue-700 to-blue-800 dark:from-blue-800 dark:via-blue-900 dark:to-slate-900 p-2 sm:p-3 shadow-[0_12px_28px_rgba(30,58,138,0.28),inset_0_2px_4px_rgba(255,255,255,0.2)] border-2 border-blue-800/70 dark:border-blue-700/60"
                >
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {Array.from({ length: ROWS }, (_, row) =>
                      Array.from({ length: COLS }, (_, col) => {
                        const idx = coordToIndex(row, col)
                        const cell = game.board[idx]
                        const dropRow = getDropRow(game.board, col)
                        const colFull = dropRow < 0
                        const isColHovered = activePreviewCol === col
                        const isLandingPreview =
                          activePreviewCol === col && activePreviewRow === row
                        const isLastMove =
                          game.lastMove?.row === row && game.lastMove?.col === col
                        const isWinning = winningIndexSet.has(idx)
                        const dimNonWinner = game.status === 'won' && !isWinning
                        const disabled = game.status !== 'playing' || aiActive || colFull

                        const discStyle = isLastMove
                          ? ({
                              '--cf-drop-rows': String(row + 1),
                              '--cf-drop-duration': `${Math.min(200 + row * 48, 460)}ms`,
                            } as CSSProperties)
                          : undefined

                        return (
                          <button
                            key={`${row}-${col}`}
                            type="button"
                            role="gridcell"
                            tabIndex={-1}
                            disabled={disabled}
                            onClick={() => handleColClick(col)}
                            onMouseEnter={() => setHoveredCol(col)}
                            aria-label={
                              colFull
                                ? copy.colFullAria(col + 1)
                                : copy.colAria(col + 1, dropRow + 1)
                            }
                            className={`relative aspect-square rounded-full flex items-center justify-center transition-colors focus:outline-none ${
                              disabled ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              isColHovered
                                ? 'bg-blue-950/65 ring-2 ring-sky-300/60'
                                : 'bg-white dark:bg-gray-950 shadow-[inset_0_4px_8px_rgba(15,23,42,0.45)]'
                            }`}
                          >
                            {/* Landing preview ghost disc */}
                            {cell === null && isLandingPreview && (
                              <span
                                className={`h-[88%] w-[88%] rounded-full border-2 border-dashed ${
                                  game.currentPlayer === 'red'
                                    ? 'bg-red-500/30 border-rose-300'
                                    : 'bg-yellow-400/35 border-amber-200'
                                }`}
                              />
                            )}

                            {/* Placed disc */}
                            {cell !== null && (
                              <span
                                key={`${idx}-${cell}-${isLastMove ? game.moveCount : 'static'}`}
                                style={discStyle}
                                className={`relative h-[92%] w-[92%] rounded-full border transition-all duration-200 ${getDiscClass(
                                  cell
                                )} ${isLastMove ? 'cf-disc-drop' : ''} ${
                                  isWinning
                                    ? 'ring-4 ring-emerald-300 dark:ring-emerald-400 scale-[1.04] z-10 shadow-[0_0_18px_rgba(52,211,153,0.9)]'
                                    : dimNonWinner
                                      ? 'opacity-45'
                                      : isLastMove
                                        ? 'ring-2 ring-white/90'
                                        : ''
                                }`}
                              >
                                {/* Subtle center dot for last move */}
                                {isLastMove && !isWinning && (
                                  <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-white/85 shadow-sm" />
                                )}
                                {/* Winning shimmer ring */}
                                {isWinning && (
                                  <span className="absolute inset-0 rounded-full border-2 border-white/80 animate-pulse" />
                                )}
                              </span>
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Base feet */}
                <div className="flex justify-between px-4 sm:px-6 -mt-1">
                  <div className="h-3 w-12 sm:w-16 rounded-b-lg bg-blue-900 dark:bg-slate-800 shadow-md" />
                  <div className="h-3 w-12 sm:w-16 rounded-b-lg bg-blue-900 dark:bg-slate-800 shadow-md" />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Scoreboard, Recent Moves, Rules */}
          <div className="lg:col-span-4 space-y-4">
            {/* Scoreboard */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {copy.scoreTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleResetScores}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.scoreResetBtn}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {SUPPORTED_PLAYERS.map((p) => {
                  const isActiveTurn = game.status === 'playing' && game.currentPlayer === p
                  return (
                    <div
                      key={p}
                      className={`rounded-lg border p-2.5 transition-colors ${
                        isActiveTurn
                          ? p === 'red'
                            ? 'border-red-400 bg-red-50/70 dark:bg-red-950/30 dark:border-red-700'
                            : 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-700'
                          : 'border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            p === 'red' ? 'bg-red-500' : 'bg-yellow-400 ring-1 ring-amber-600/40'
                          }`}
                        />
                        <span>{getPlayerLabel(p)}</span>
                      </div>
                      <div className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                        {scores[p]}
                      </div>
                    </div>
                  )
                })}

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-2.5">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {copy.drawLabel}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                    {scores.draws}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent moves */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.recentMovesTitle}
              </h2>
              {recentMoves.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.noMovesYet}</p>
              ) : (
                <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {recentMoves.map((move, i) => {
                    const moveNum = game.history.length - i
                    return (
                      <li
                        key={`${moveNum}-${move.row}-${move.col}`}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                          i === 0
                            ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-900 dark:text-brand-100 font-medium'
                            : 'bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-[11px] opacity-70 w-5">
                            #{moveNum}
                          </span>
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              move.player === 'red'
                                ? 'bg-red-500'
                                : 'bg-yellow-400 ring-1 ring-amber-600/40'
                            }`}
                          />
                          <span>{getPlayerLabel(move.player)}</span>
                        </span>
                        <span className="font-mono">
                          {formatCoord(move.row, move.col)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {/* Rules card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <Info className="h-4 w-4 text-brand-500" />
                {copy.howToTitle}
              </h2>
              <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300 list-disc pl-4">
                {copy.howToItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
