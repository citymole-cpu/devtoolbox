import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Bomb,
  Flag,
  Clock,
  RotateCcw,
  ShieldCheck,
  Smile,
  Trophy,
  Frown,
  MousePointerClick,
  X,
  Info,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_SPECS,
  SUPPORTED_DIFFICULTIES,
  cellIndex,
  createGame,
  revealCell,
  toggleFlag,
  chordReveal,
  getRemainingMines,
  getSafeCellTotal,
  formatElapsedTime,
  formatCounter,
  type SupportedLocale,
  type MinesweeperDifficulty,
  type MinesweeperState,
  type MinesweeperCell,
} from '../../lib/minesweeper'

type InputMode = 'reveal' | 'flag'

interface MinesweeperCopy {
  privacyBadge: string
  privacyNote: string
  difficultyLabel: string
  difficulties: Record<MinesweeperDifficulty, { label: string; hint: string }>
  modeLabel: string
  modeReveal: string
  modeFlag: string
  minesLeftLabel: string
  timerLabel: string
  restartBtn: string
  newGameBtn: string
  statusReady: string
  statusPlaying: string
  statusWon: string
  statusLost: string
  winTitle: string
  winDesc: (time: string, moves: number) => string
  loseTitle: string
  loseDesc: (revealed: number, total: number, time: string) => string
  safeProgress: (revealed: number, total: number) => string
  boardAria: (rows: number, cols: number, mines: number) => string
  cellHidden: (r: number, c: number) => string
  cellFlagged: (r: number, c: number) => string
  cellMine: (r: number, c: number) => string
  cellWrongFlag: (r: number, c: number) => string
  cellEmpty: (r: number, c: number) => string
  cellNumber: (r: number, c: number, n: number) => string
  howToTitle: string
  howToItems: string[]
  legendMine: string
  legendFlag: string
  legendWrongFlag: string
  scrollHint: string
}

const MINESWEEPER_I18N: Record<SupportedLocale, MinesweeperCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '雷区生成、首击安全保护、空白展开与胜负判定全部在浏览器本地完成，零网络请求，对局记录不上传不保存，刷新页面即重置。',
    difficultyLabel: '难度选择',
    difficulties: {
      beginner: { label: '初级', hint: '9×9 · 10 雷' },
      intermediate: { label: '中级', hint: '16×16 · 40 雷' },
      expert: { label: '高级', hint: '16×30 · 99 雷' },
    },
    modeLabel: '操作模式',
    modeReveal: '翻开',
    modeFlag: '插旗',
    minesLeftLabel: '剩余雷数',
    timerLabel: '计时',
    restartBtn: '重新开始',
    newGameBtn: '再来一局',
    statusReady: '点击任意格子开始（首击绝对安全）',
    statusPlaying: '扫雷进行中',
    statusWon: '恭喜通关！',
    statusLost: '踩到地雷了',
    winTitle: '全部地雷已排除！',
    winDesc: (time, moves) => `用时 ${time}，共点击 ${moves} 次。`,
    loseTitle: '游戏结束，触发了地雷',
    loseDesc: (revealed, total, time) => `已翻开 ${revealed} / ${total} 个安全格，用时 ${time}。`,
    safeProgress: (revealed, total) => `安全格 ${revealed}/${total}`,
    boardAria: (rows, cols, mines) => `${rows} 行 ${cols} 列扫雷棋盘，共 ${mines} 颗地雷`,
    cellHidden: (r, c) => `第 ${r} 行第 ${c} 列，未翻开`,
    cellFlagged: (r, c) => `第 ${r} 行第 ${c} 列，已插旗`,
    cellMine: (r, c) => `第 ${r} 行第 ${c} 列，地雷`,
    cellWrongFlag: (r, c) => `第 ${r} 行第 ${c} 列，错误标记`,
    cellEmpty: (r, c) => `第 ${r} 行第 ${c} 列，空白`,
    cellNumber: (r, c, n) => `第 ${r} 行第 ${c} 列，周围有 ${n} 颗雷`,
    howToTitle: '操作说明',
    howToItems: [
      '左键（或“翻开”模式点击）翻开格子；首次点击绝对安全，空间充足时自动展开空白区。',
      '右键（或切换到“插旗”模式）标记/取消地雷旗帜。',
      '手机/平板支持长按格子直接插旗；横向滑动可查看高级大棋盘。',
      '点击已翻开的数字格，若其周围旗帜数等于该数字，将快速翻开其余未标记的相邻格。',
    ],
    legendMine: '地雷',
    legendFlag: '旗帜',
    legendWrongFlag: '误标',
    scrollHint: '小屏幕可左右滑动棋盘',
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Board generation, first-click safety, flood-fill revealing, and win/loss checks run purely in your browser with zero network requests, uploads, or saved state. Refreshing resets everything.',
    difficultyLabel: 'Difficulty',
    difficulties: {
      beginner: { label: 'Beginner', hint: '9×9 · 10 mines' },
      intermediate: { label: 'Intermediate', hint: '16×16 · 40 mines' },
      expert: { label: 'Expert', hint: '16×30 · 99 mines' },
    },
    modeLabel: 'Click Mode',
    modeReveal: 'Reveal',
    modeFlag: 'Flag',
    minesLeftLabel: 'Mines Left',
    timerLabel: 'Time',
    restartBtn: 'Restart',
    newGameBtn: 'Play Again',
    statusReady: 'Click any cell to start (first click is always safe)',
    statusPlaying: 'Clearing in progress',
    statusWon: 'You cleared the board!',
    statusLost: 'Boom! Hit a mine',
    winTitle: 'All Mines Cleared!',
    winDesc: (time, moves) => `Cleared in ${time} with ${moves} reveal moves.`,
    loseTitle: 'Game Over — You Hit a Mine',
    loseDesc: (revealed, total, time) =>
      `Revealed ${revealed} / ${total} safe cells in ${time}.`,
    safeProgress: (revealed, total) => `Safe ${revealed}/${total}`,
    boardAria: (rows, cols, mines) =>
      `Minesweeper board: ${rows} rows by ${cols} columns with ${mines} mines`,
    cellHidden: (r, c) => `Row ${r}, Column ${c}, hidden`,
    cellFlagged: (r, c) => `Row ${r}, Column ${c}, flagged`,
    cellMine: (r, c) => `Row ${r}, Column ${c}, mine`,
    cellWrongFlag: (r, c) => `Row ${r}, Column ${c}, wrong flag`,
    cellEmpty: (r, c) => `Row ${r}, Column ${c}, empty`,
    cellNumber: (r, c, n) => `Row ${r}, Column ${c}, ${n} adjacent mines`,
    howToTitle: 'How to Play',
    howToItems: [
      'Left-click (or tap in Reveal mode) to uncover a cell. Your first click is guaranteed safe and opens a clear zone when space allows.',
      'Right-click (or switch to Flag mode) to place or remove a mine flag.',
      'On mobile or tablets, press and hold any hidden cell to toggle a flag. Scroll horizontally for the Expert board.',
      'Click an already revealed number whose surrounding flags match its count to chord-reveal remaining unflagged neighbors.',
    ],
    legendMine: 'Mine',
    legendFlag: 'Flag',
    legendWrongFlag: 'Wrong flag',
    scrollHint: 'Swipe horizontally on small screens',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信・保存なし',
    privacyNote:
      '盤面生成、初手セーフ保証、空白エリア展開、勝敗判定はすべてブラウザ内で完結します。ネットワーク通信・アップロード・保存は一切行わず、再読み込みでリセットされます。',
    difficultyLabel: '難易度',
    difficulties: {
      beginner: { label: '初級', hint: '9×9 · 地雷 10' },
      intermediate: { label: '中級', hint: '16×16 · 地雷 40' },
      expert: { label: '上級', hint: '16×30 · 地雷 99' },
    },
    modeLabel: '操作モード',
    modeReveal: '開く',
    modeFlag: '旗を立てる',
    minesLeftLabel: '残り地雷',
    timerLabel: 'タイマー',
    restartBtn: 'やり直す',
    newGameBtn: 'もう一度遊ぶ',
    statusReady: '任意のマスをクリックして開始（初手は必ず安全）',
    statusPlaying: 'プレイ中',
    statusWon: 'クリアおめでとう！',
    statusLost: '地雷を踏みました',
    winTitle: 'すべての地雷を解除しました！',
    winDesc: (time, moves) => `クリア時間 ${time}（${moves} 回操作）。`,
    loseTitle: 'ゲームオーバー：地雷を踏みました',
    loseDesc: (revealed, total, time) =>
      `安全なマス ${revealed} / ${total} を開放、経過時間 ${time}。`,
    safeProgress: (revealed, total) => `安全マス ${revealed}/${total}`,
    boardAria: (rows, cols, mines) =>
      `マインスイーパー盤面：${rows}行×${cols}列、地雷${mines}個`,
    cellHidden: (r, c) => `${r}行${c}列、未開封`,
    cellFlagged: (r, c) => `${r}行${c}列、旗あり`,
    cellMine: (r, c) => `${r}行${c}列、地雷`,
    cellWrongFlag: (r, c) => `${r}行${c}列、誤った旗`,
    cellEmpty: (r, c) => `${r}行${c}列、空白`,
    cellNumber: (r, c, n) => `${r}行${c}列、周囲に地雷${n}個`,
    howToTitle: '遊び方',
    howToItems: [
      '左クリック（「開く」モード）でマスを開きます。最初の 1 クリックは必ず安全で、余白があれば空白エリアが自動で広がります。',
      '右クリック（または「旗を立てる」モード）で地雷の旗を切り替えられます。',
      'スマホ・タブレットでは長押しで旗を立てられます。上級盤面は横スクロールで操作できます。',
      'すでに開いた数字マスをクリックすると、周囲の旗数が数字と一致している場合に未開・未旗の隣接マスを一括で開きます。',
    ],
    legendMine: '地雷',
    legendFlag: '旗',
    legendWrongFlag: '誤旗',
    scrollHint: '小画面では左右にスクロールできます',
  },
}

const NUMBER_COLOR_CLASSES: Record<number, string> = {
  1: 'text-blue-600 dark:text-blue-400',
  2: 'text-emerald-600 dark:text-emerald-400',
  3: 'text-red-600 dark:text-red-400',
  4: 'text-indigo-700 dark:text-indigo-300',
  5: 'text-amber-700 dark:text-amber-400',
  6: 'text-teal-600 dark:text-teal-400',
  7: 'text-gray-800 dark:text-gray-200',
  8: 'text-slate-600 dark:text-slate-400',
}

const LONG_PRESS_MS = 450
const LONG_PRESS_MOVE_PX = 8

export default function Minesweeper() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = MINESWEEPER_I18N[locale]

  const [difficulty, setDifficulty] = useState<MinesweeperDifficulty>('beginner')
  const [game, setGame] = useState<MinesweeperState>(() => createGame('beginner'))
  const [inputMode, setInputMode] = useState<InputMode>('reveal')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const longPressTimerRef = useRef<number | null>(null)
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null)
  const suppressNextClickRef = useRef(false)

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    longPressOriginRef.current = null
  }, [])

  useEffect(() => {
    return () => clearLongPress()
  }, [clearLongPress])

  useEffect(() => {
    if (game.status !== 'playing') return
    const id = window.setInterval(() => {
      setElapsedSeconds(prev => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [game.status])

  const startNewGame = useCallback(
    (nextDifficulty: MinesweeperDifficulty) => {
      clearLongPress()
      suppressNextClickRef.current = false
      setDifficulty(nextDifficulty)
      setGame(createGame(nextDifficulty))
      setElapsedSeconds(0)
    },
    [clearLongPress]
  )

  const handleRevealOrChord = useCallback((row: number, col: number) => {
    setGame(prev => {
      if (prev.status === 'won' || prev.status === 'lost') return prev
      const cell = prev.cells[cellIndex(prev.cols, row, col)]
      if (!cell) return prev
      if (cell.isRevealed) {
        const res = chordReveal(prev, row, col)
        return res.changed ? res.state : prev
      }
      if (cell.isFlagged) return prev
      const res = revealCell(prev, row, col)
      return res.changed ? res.state : prev
    })
  }, [])

  const handleFlagToggle = useCallback((row: number, col: number) => {
    setGame(prev => {
      if (prev.status === 'won' || prev.status === 'lost') return prev
      const res = toggleFlag(prev, row, col)
      return res.changed ? res.state : prev
    })
  }, [])

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false
        return
      }
      const cell = game.cells[cellIndex(game.cols, row, col)]
      if (!cell) return
      if (cell.isRevealed) {
        handleRevealOrChord(row, col)
        return
      }
      if (inputMode === 'flag') {
        handleFlagToggle(row, col)
      } else {
        handleRevealOrChord(row, col)
      }
    },
    [game, inputMode, handleFlagToggle, handleRevealOrChord]
  )

  const handleCellContextMenu = useCallback(
    (e: React.MouseEvent, row: number, col: number) => {
      e.preventDefault()
      handleFlagToggle(row, col)
    },
    [handleFlagToggle]
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, row: number, col: number) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (e.pointerType === 'mouse') return
      if (game.status === 'won' || game.status === 'lost') return
      const cell = game.cells[cellIndex(game.cols, row, col)]
      if (!cell || cell.isRevealed) return

      clearLongPress()
      longPressOriginRef.current = { x: e.clientX, y: e.clientY }
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null
        suppressNextClickRef.current = true
        handleFlagToggle(row, col)
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(15)
          } catch {
            // ignore vibration failures
          }
        }
      }, LONG_PRESS_MS)
    },
    [game, clearLongPress, handleFlagToggle]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!longPressOriginRef.current) return
      const dx = e.clientX - longPressOriginRef.current.x
      const dy = e.clientY - longPressOriginRef.current.y
      if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_PX) {
        clearLongPress()
      }
    },
    [clearLongPress]
  )

  const remainingMines = getRemainingMines(game)
  const safeTotal = getSafeCellTotal(game)
  const formattedTime = formatElapsedTime(elapsedSeconds)
  const formattedMines = formatCounter(remainingMines)

  const getCellAriaLabel = (cell: MinesweeperCell): string => {
    const r = cell.row + 1
    const c = cell.col + 1
    const isLost = game.status === 'lost'
    if (isLost && cell.isFlagged && !cell.isMine) return copy.cellWrongFlag(r, c)
    if (cell.isFlagged) return copy.cellFlagged(r, c)
    if (!cell.isRevealed) return copy.cellHidden(r, c)
    if (cell.isMine) return copy.cellMine(r, c)
    if (cell.adjacentMines === 0) return copy.cellEmpty(r, c)
    return copy.cellNumber(r, c, cell.adjacentMines)
  }

  const isGameOver = game.status === 'won' || game.status === 'lost'
  const cellSizeClass =
    difficulty === 'expert'
      ? 'w-7 h-7 sm:w-8 sm:h-8 text-xs sm:text-sm'
      : difficulty === 'intermediate'
        ? 'w-7 h-7 sm:w-8 sm:h-8 text-xs sm:text-sm'
        : 'w-8 h-8 sm:w-10 sm:h-10 text-sm sm:text-base'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy notice badge */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <div className="inline-flex items-center gap-1.5 font-medium shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{copy.privacyBadge}</span>
          </div>
          <span className="hidden sm:inline text-emerald-400 dark:text-emerald-700">|</span>
          <p className="text-xs sm:text-sm text-emerald-700/90 dark:text-emerald-300/90">
            {copy.privacyNote}
          </p>
        </div>

        {/* Controls card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Difficulty selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {copy.difficultyLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_DIFFICULTIES.map(level => {
                  const active = difficulty === level
                  const meta = copy.difficulties[level]
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => startNewGame(level)}
                      aria-pressed={active}
                      className={`inline-flex flex-col sm:flex-row sm:items-center sm:gap-2 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <span>{meta.label}</span>
                      <span
                        className={`text-xs font-normal ${
                          active
                            ? 'text-brand-600/80 dark:text-brand-300/80'
                            : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {meta.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Mode switch & restart */}
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {copy.modeLabel}
                </span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-0.5">
                  <button
                    type="button"
                    onClick={() => setInputMode('reveal')}
                    aria-pressed={inputMode === 'reveal'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      inputMode === 'reveal'
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    <MousePointerClick className="w-4 h-4" />
                    <span>{copy.modeReveal}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode('flag')}
                    aria-pressed={inputMode === 'flag'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      inputMode === 'flag'
                        ? 'bg-white dark:bg-gray-900 text-rose-600 dark:text-rose-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    <Flag className="w-4 h-4" />
                    <span>{copy.modeFlag}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.restartBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Game board card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm flex flex-col gap-4">
          {/* Status bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-100 dark:bg-gray-800/80 px-4 py-3 border border-gray-200/80 dark:border-gray-700/80">
            <div
              className="flex items-center gap-2 font-mono text-lg sm:text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400"
              title={copy.minesLeftLabel}
            >
              <Bomb className="w-5 h-5" />
              <span aria-label={`${copy.minesLeftLabel}: ${remainingMines}`}>{formattedMines}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                aria-label={copy.restartBtn}
                title={copy.restartBtn}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-all active:scale-95 ${
                  game.status === 'won'
                    ? 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : game.status === 'lost'
                      ? 'border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                {game.status === 'won' ? (
                  <Trophy className="w-5 h-5" />
                ) : game.status === 'lost' ? (
                  <Frown className="w-5 h-5" />
                ) : (
                  <Smile className="w-5 h-5" />
                )}
              </button>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-200">
                  {game.status === 'ready'
                    ? copy.statusReady
                    : game.status === 'playing'
                      ? copy.statusPlaying
                      : game.status === 'won'
                        ? copy.statusWon
                        : copy.statusLost}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                  {copy.safeProgress(game.revealedSafeCount, safeTotal)}
                </span>
              </div>
            </div>

            <div
              className="flex items-center gap-2 font-mono text-lg sm:text-xl font-bold tabular-nums text-sky-600 dark:text-sky-400"
              title={copy.timerLabel}
            >
              <Clock className="w-5 h-5" />
              <span aria-label={`${copy.timerLabel}: ${formattedTime}`}>{formattedTime}</span>
            </div>
          </div>

          {/* Mobile compact status line */}
          <div className="flex sm:hidden items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
            <span>
              {game.status === 'ready'
                ? copy.statusReady
                : game.status === 'playing'
                  ? copy.statusPlaying
                  : game.status === 'won'
                    ? copy.statusWon
                    : copy.statusLost}
            </span>
            <span className="tabular-nums">
              {copy.safeProgress(game.revealedSafeCount, safeTotal)}
            </span>
          </div>

          {/* Result banner */}
          {isGameOver && (
            <div
              role="status"
              className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border px-4 py-3 ${
                game.status === 'won'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {game.status === 'won' ? (
                  <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Bomb className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
                <div>
                  <div className="font-semibold text-sm sm:text-base">
                    {game.status === 'won' ? copy.winTitle : copy.loseTitle}
                  </div>
                  <div className="text-xs sm:text-sm opacity-85">
                    {game.status === 'won'
                      ? copy.winDesc(formattedTime, game.moves)
                      : copy.loseDesc(game.revealedSafeCount, safeTotal, formattedTime)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors shrink-0 ${
                  game.status === 'won'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.newGameBtn}</span>
              </button>
            </div>
          )}

          {/* Board grid wrapper */}
          <div className="w-full overflow-x-auto pb-1">
            <div className="flex flex-col items-center min-w-fit mx-auto">
              <div
                role="grid"
                aria-label={copy.boardAria(
                  game.rows,
                  game.cols,
                  DIFFICULTY_SPECS[difficulty].mines
                )}
                onContextMenu={e => e.preventDefault()}
                className="inline-grid gap-[2px] rounded-lg bg-gray-300 dark:bg-gray-700 p-2 select-none shadow-inner touch-pan-x touch-pan-y"
                style={{
                  gridTemplateColumns: `repeat(${game.cols}, minmax(0, 1fr))`,
                }}
              >
                {game.cells.map(cell => {
                  const isExploded =
                    game.explodedCell?.row === cell.row && game.explodedCell?.col === cell.col
                  const isWrongFlag = game.status === 'lost' && cell.isFlagged && !cell.isMine

                  let cellClasses = ''
                  if (!cell.isRevealed) {
                    cellClasses = isWrongFlag
                      ? 'bg-rose-100 dark:bg-rose-950/70 border border-rose-400 dark:border-rose-700'
                      : 'bg-gray-200 hover:bg-gray-100 dark:bg-gray-600 dark:hover:bg-gray-500 border-t-2 border-l-2 border-white/80 dark:border-gray-400/50 border-b-2 border-r-2 border-b-gray-400/80 border-r-gray-400/80 dark:border-b-gray-800 dark:border-r-gray-800 active:border-t-gray-400 active:border-l-gray-400'
                  } else if (cell.isMine) {
                    cellClasses = isExploded
                      ? 'bg-rose-500 text-white border border-rose-600'
                      : 'bg-gray-50 dark:bg-gray-800 border border-gray-300/70 dark:border-gray-700 text-gray-900 dark:text-gray-100'
                  } else {
                    cellClasses =
                      'bg-gray-50 dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/70'
                  }

                  return (
                    <button
                      key={`${cell.row}-${cell.col}`}
                      type="button"
                      role="gridcell"
                      aria-label={getCellAriaLabel(cell)}
                      onClick={() => handleCellClick(cell.row, cell.col)}
                      onContextMenu={e => handleCellContextMenu(e, cell.row, cell.col)}
                      onPointerDown={e => handlePointerDown(e, cell.row, cell.col)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={clearLongPress}
                      onPointerCancel={clearLongPress}
                      onPointerLeave={clearLongPress}
                      disabled={isGameOver}
                      className={`${cellSizeClass} flex items-center justify-center rounded-[3px] font-bold leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:z-10 ${cellClasses}`}
                    >
                      {isWrongFlag ? (
                        <span className="relative flex items-center justify-center text-rose-600 dark:text-rose-400">
                          <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-50" />
                          <X className="w-4 h-4 sm:w-5 sm:h-5 absolute stroke-[2.5]" />
                        </span>
                      ) : cell.isFlagged ? (
                        <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600 dark:text-rose-400 fill-rose-500" />
                      ) : cell.isRevealed && cell.isMine ? (
                        <Bomb
                          className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                            isExploded ? 'text-white fill-white/20' : 'text-gray-800 dark:text-gray-100'
                          }`}
                        />
                      ) : cell.isRevealed && cell.adjacentMines > 0 ? (
                        <span className={NUMBER_COLOR_CLASSES[cell.adjacentMines] ?? ''}>
                          {cell.adjacentMines}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              {difficulty === 'expert' && (
                <p className="mt-2 text-xs text-gray-400 dark:text-gray-500 sm:hidden">
                  {copy.scrollHint}
                </p>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <Bomb className="w-3.5 h-3.5 text-gray-700 dark:text-gray-300" />
              {copy.legendMine}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              {copy.legendFlag}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex items-center justify-center text-rose-600 dark:text-rose-400">
                <Flag className="w-3.5 h-3.5 opacity-50" />
                <X className="w-3.5 h-3.5 absolute stroke-[2.5]" />
              </span>
              {copy.legendWrongFlag}
            </span>
          </div>
        </div>

        {/* How to play card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100 mb-3">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{copy.howToTitle}</span>
          </div>
          <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400 list-disc list-inside">
            {copy.howToItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
