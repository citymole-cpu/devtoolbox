import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Trophy,
  Timer,
  Footprints,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_CONFIG,
  SUPPORTED_SIZES,
  applyDirectionMove,
  applyTileMove,
  canMoveTile,
  countCorrectTiles,
  createEmptyBestRecords,
  createInitialState,
  formatDuration,
  getElapsedMs,
  getManhattanDistance,
  tickElapsed,
  updateBestRecords,
  type BestRecords,
  type MoveDirection,
  type PuzzleSize,
  type PuzzleState,
  type SupportedLocale,
} from '../../lib/slidingPuzzle'

interface SlidingPuzzleCopy {
  privacyBadge: string
  privacyNote: string
  difficultyLabel: string
  sizeOption: (size: PuzzleSize, tiles: number) => string
  sizeShort: Record<PuzzleSize, string>
  movesLabel: string
  timeLabel: string
  progressLabel: string
  bestLabel: string
  bestEmpty: string
  distanceLabel: string
  statusIdle: string
  statusPlaying: string
  statusSolved: string
  newRecordBadge: string
  solvedTitle: string
  solvedSummary: (moves: number, time: string) => string
  reshuffleBtn: string
  playAgainBtn: string
  hintsOn: string
  hintsOff: string
  resetBestBtn: string
  bestRecordsTitle: string
  bestMovesText: (moves: number) => string
  controlsHint: string
  boardAria: (size: PuzzleSize) => string
  tileAria: (value: number, row: number, col: number, movable: boolean, correct: boolean) => string
  emptyAria: (row: number, col: number) => string
  arrowAria: Record<MoveDirection, string>
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, SlidingPuzzleCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '滑块洗牌、可解性校验与步数计时完全在浏览器本地完成，零网络请求，本页最佳成绩仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    difficultyLabel: '棋盘难度',
    sizeOption: (size, tiles) => `${size}×${size}（${tiles} 数）`,
    sizeShort: { 3: '3×3 入门', 4: '4×4 经典', 5: '5×5 挑战' },
    movesLabel: '步数',
    timeLabel: '用时',
    progressLabel: '已归位',
    bestLabel: '本页最佳',
    bestEmpty: '暂无',
    distanceLabel: '曼哈顿距离',
    statusIdle: '点击与空格相邻的滑块，或按方向键开始计时',
    statusPlaying: '挑战进行中：按顺序从左上角排至右下角',
    statusSolved: '恭喜！拼图已全部复原！',
    newRecordBadge: '本页新纪录',
    solvedTitle: '复原成功！',
    solvedSummary: (moves, time) => `共移动 ${moves} 步，用时 ${time}。`,
    reshuffleBtn: '重新打乱',
    playAgainBtn: '再玩一局',
    hintsOn: '隐藏提示',
    hintsOff: '显示归位提示',
    resetBestBtn: '清空最佳',
    bestRecordsTitle: '本页最佳成绩（仅内存）',
    bestMovesText: (moves) => `${moves} 步`,
    controlsHint: '支持点击相邻滑块、键盘方向键 / WASD 或在棋盘上滑动操作',
    boardAria: (size) => `${size}×${size} 数字华容道棋盘`,
    tileAria: (value, row, col, movable, correct) =>
      `数字 ${value}，第 ${row} 行第 ${col} 列${correct ? '，已在正确位置' : ''}${movable ? '，可移动' : ''}`,
    emptyAria: (row, col) => `空格，第 ${row} 行第 ${col} 列`,
    arrowAria: {
      up: '将下方滑块向上移',
      down: '将上方滑块向下移',
      left: '将右侧滑块向左移',
      right: '将左侧滑块向右移',
    },
    howToTitle: '规则与技巧',
    howToItems: [
      '目标：通过移动滑块将数字按 1 到 N²−1 从左到右、从上到下排列，右下角留空。',
      '每局均从已复原状态执行随机合法移动打乱，数学上 100% 保证有解。',
      '方向键语义：按下方向键（如 ↑）会将空格反方向的滑块朝该方向推入空格，也支持点击相邻块或触屏滑动。',
      '进阶技巧：先复原第一行（最后两格先竖排再一起旋转入位），逐行缩小范围会轻松很多。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Uploads & Zero Persistence',
    privacyNote:
      'Shuffling, solvability guarantees, move tracking, and timing all run locally in your browser with zero network requests. Best scores stay strictly in page memory (no localStorage) and reset on refresh.',
    difficultyLabel: 'Difficulty',
    sizeOption: (size, tiles) => `${size}×${size} (${tiles} puzzle)`,
    sizeShort: { 3: '3×3 Easy', 4: '4×4 Classic', 5: '5×5 Hard' },
    movesLabel: 'Moves',
    timeLabel: 'Time',
    progressLabel: 'In Place',
    bestLabel: 'Session Best',
    bestEmpty: '—',
    distanceLabel: 'Manhattan Dist.',
    statusIdle: 'Click a tile next to the gap or press an arrow key to start the timer',
    statusPlaying: 'In progress: order tiles from top-left to bottom-right',
    statusSolved: 'Puzzle solved! Well done!',
    newRecordBadge: 'New Session Best',
    solvedTitle: 'Solved!',
    solvedSummary: (moves, time) => `Completed in ${moves} moves and ${time}.`,
    reshuffleBtn: 'Shuffle',
    playAgainBtn: 'Play Again',
    hintsOn: 'Hide Hints',
    hintsOff: 'Show Hints',
    resetBestBtn: 'Clear Best',
    bestRecordsTitle: 'Session Best Records (in memory only)',
    bestMovesText: (moves) => `${moves} moves`,
    controlsHint: 'Click adjacent tiles, use Arrow keys / WASD, or swipe on the board',
    boardAria: (size) => `${size}×${size} sliding number puzzle board`,
    tileAria: (value, row, col, movable, correct) =>
      `Tile ${value}, row ${row} column ${col}${correct ? ', in correct position' : ''}${movable ? ', movable' : ''}`,
    emptyAria: (row, col) => `Empty space, row ${row} column ${col}`,
    arrowAria: {
      up: 'Slide tile below upward',
      down: 'Slide tile above downward',
      left: 'Slide tile on the right leftward',
      right: 'Slide tile on the left rightward',
    },
    howToTitle: 'Rules & Tips',
    howToItems: [
      'Goal: arrange tiles in ascending order from 1 to N²−1, left to right, top to bottom, with the empty space at the bottom-right.',
      'Every board is generated via random legal moves from the solved state, guaranteeing 100% solvability.',
      'Arrow keys slide a tile in that direction into the empty space (e.g., Up slides the tile below into the gap). Clicks, WASD, and touch swipes also work.',
      'Tip: solve row by row from the top. For the last two tiles of a row, tuck them in vertically as a pair and rotate them into place.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信・保存なし',
    privacyNote:
      'シャッフル・可解性保証・手数・タイマーはすべてブラウザ内でローカルに処理され、通信は一切発生しません。ベスト記録はこのページのメモリ内のみに保持され（localStorage 未使用）、リロードでリセットされます。',
    difficultyLabel: '難易度',
    sizeOption: (size, tiles) => `${size}×${size}（${tiles} パズル）`,
    sizeShort: { 3: '3×3 入門', 4: '4×4 定番', 5: '5×5 上級' },
    movesLabel: '手数',
    timeLabel: '時間',
    progressLabel: '定位置',
    bestLabel: 'ページ内ベスト',
    bestEmpty: '—',
    distanceLabel: 'マンハッタン距離',
    statusIdle: '空きマスに隣接するピースをクリックするか、矢印キーで開始',
    statusPlaying: 'プレイ中：左上から右下へ数字順に並べましょう',
    statusSolved: 'クリア！パズルが完成しました！',
    newRecordBadge: 'ページ内ベスト更新',
    solvedTitle: '完成！',
    solvedSummary: (moves, time) => `${moves} 手、タイム ${time} でクリアしました。`,
    reshuffleBtn: 'シャッフル',
    playAgainBtn: 'もう一度遊ぶ',
    hintsOn: 'ヒント非表示',
    hintsOff: 'ヒント表示',
    resetBestBtn: 'ベスト消去',
    bestRecordsTitle: 'ページ内ベスト記録（メモリのみ）',
    bestMovesText: (moves) => `${moves} 手`,
    controlsHint: '隣接ピースのクリック、矢印キー / WASD、スワイプ操作に対応',
    boardAria: (size) => `${size}×${size} スライドパズル盤面`,
    tileAria: (value, row, col, movable, correct) =>
      `ピース ${value}、${row}行${col}列${correct ? '、正しい位置' : ''}${movable ? '、移動可能' : ''}`,
    emptyAria: (row, col) => `空きマス、${row}行${col}列`,
    arrowAria: {
      up: '下のピースを上へスライド',
      down: '上のピースを下へスライド',
      left: '右のピースを左へスライド',
      right: '左のピースを右へスライド',
    },
    howToTitle: 'ルールとコツ',
    howToItems: [
      '目標：数字を 1 から N²−1 まで左上から右下へ昇順に並べ、右下を空きマスにします。',
      'すべての盤面は完成状態から合法手をランダムに繰り返して生成されるため、必ず解ける配置になります。',
      '矢印キーは押した方向へピースを滑らせます（例：↑で下のピースが空きマスに入ります）。クリック・WASD・スワイプにも対応。',
      'コツ：上の段から 1 行ずつ揃えましょう。各行の右端 2 つは縦に並べてからまとめて回転させるとスムーズです。',
    ],
  },
}

const KEY_TO_DIRECTION: Record<string, MoveDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
}

export default function SlidingPuzzle() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [size, setSize] = useState<PuzzleSize>(4)
  const [state, setState] = useState<PuzzleState>(() => createInitialState(4))
  const [bestRecords, setBestRecords] = useState<BestRecords>(() => createEmptyBestRecords())
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [showHints, setShowHints] = useState(true)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const stateRef = useRef<PuzzleState>(state)
  stateRef.current = state

  const recordWin = useCallback((solvedState: PuzzleState) => {
    setBestRecords((prevBest) => {
      const currentBest = prevBest[solvedState.size]
      const updated = updateBestRecords(
        prevBest,
        solvedState.size,
        solvedState.moves,
        solvedState.elapsedMs
      )
      const beatRecord =
        updated !== prevBest &&
        (currentBest === null ||
          solvedState.moves < currentBest.moves ||
          (solvedState.moves === currentBest.moves &&
            solvedState.elapsedMs < currentBest.elapsedMs))
      setIsNewRecord(beatRecord)
      return updated
    })
  }, [])

  const applyMoveResult = useCallback(
    (res: ReturnType<typeof applyTileMove>, ts: number) => {
      if (!res.moved) return
      stateRef.current = res.state
      setNowMs(ts)
      setState(res.state)
      if (res.state.status === 'solved') {
        recordWin(res.state)
      }
    },
    [recordWin]
  )

  const handleTileClick = useCallback(
    (index: number) => {
      const ts = Date.now()
      const res = applyTileMove(stateRef.current, index, ts)
      applyMoveResult(res, ts)
    },
    [applyMoveResult]
  )

  const handleDirection = useCallback(
    (direction: MoveDirection) => {
      const ts = Date.now()
      const res = applyDirectionMove(stateRef.current, direction, ts)
      applyMoveResult(res, ts)
    },
    [applyMoveResult]
  )

  const handleSelectSize = useCallback((nextSize: PuzzleSize) => {
    const next = createInitialState(nextSize)
    stateRef.current = next
    setSize(nextSize)
    setState(next)
    setIsNewRecord(false)
    setNowMs(Date.now())
  }, [])

  const handleReshuffle = useCallback(() => {
    const next = createInitialState(size)
    stateRef.current = next
    setState(next)
    setIsNewRecord(false)
    setNowMs(Date.now())
  }, [size])

  const handleResetBest = useCallback(() => {
    setBestRecords(createEmptyBestRecords())
    setIsNewRecord(false)
  }, [])

  // Live timer tick only while playing
  useEffect(() => {
    if (state.status !== 'playing') return
    const timer = window.setInterval(() => {
      const ts = Date.now()
      setNowMs(ts)
      setState((prev) => tickElapsed(prev, ts))
    }, 250)
    return () => window.clearInterval(timer)
  }, [state.status])

  // Keyboard controls (Arrow keys + WASD)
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
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const dir = KEY_TO_DIRECTION[e.key]
      if (!dir) return
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
      }
      handleDirection(dir)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleDirection])

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    touchStartRef.current = null
    const minSwipe = 24
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return
    if (Math.abs(dx) > Math.abs(dy)) {
      handleDirection(dx > 0 ? 'right' : 'left')
    } else {
      handleDirection(dy > 0 ? 'down' : 'up')
    }
  }

  const displayedElapsedMs = useMemo(() => getElapsedMs(state, nowMs), [state, nowMs])
  const correctCount = useMemo(
    () => countCorrectTiles(state.board, state.size),
    [state.board, state.size]
  )
  const totalTiles = DIFFICULTY_CONFIG[state.size].tileCount
  const manhattan = useMemo(
    () => getManhattanDistance(state.board, state.size),
    [state.board, state.size]
  )
  const currentBest = bestRecords[state.size]

  const boardSizeClass =
    state.size === 3
      ? 'max-w-[340px]'
      : state.size === 4
      ? 'max-w-[400px]'
      : 'max-w-[440px]'

  const tileTextClass =
    state.size === 3
      ? 'text-3xl sm:text-4xl'
      : state.size === 4
      ? 'text-2xl sm:text-3xl'
      : 'text-lg sm:text-2xl'

  const gridTemplateStyle = useMemo(
    () => ({ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }),
    [state.size]
  )

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">
            {copy.privacyNote}
          </span>
        </div>

        {/* Controls card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {copy.difficultyLabel}
              </span>
              <div className="inline-flex flex-wrap rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                {SUPPORTED_SIZES.map((s) => {
                  const active = size === s
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSelectSize(s)}
                      aria-pressed={active}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                        active
                          ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-blue-400'
                          : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                      }`}
                    >
                      {copy.sizeOption(s, DIFFICULTY_CONFIG[s].tileCount)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHints((v) => !v)}
                aria-pressed={showHints}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 sm:text-sm"
              >
                {showHints ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showHints ? copy.hintsOn : copy.hintsOff}
              </button>
              <button
                type="button"
                onClick={handleReshuffle}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                {copy.reshuffleBtn}
              </button>
            </div>
          </div>
        </div>

        {/* Main stats row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Footprints className="h-3.5 w-3.5" />
              {copy.movesLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {state.moves}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Timer className="h-3.5 w-3.5" />
              {copy.timeLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {formatDuration(displayedElapsedMs)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {copy.progressLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {correctCount}
              <span className="text-sm font-medium text-gray-400">/{totalTiles}</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              {copy.bestLabel}
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-600 dark:text-amber-400 sm:text-xl">
              {currentBest
                ? `${copy.bestMovesText(currentBest.moves)}`
                : copy.bestEmpty}
            </div>
            {currentBest && (
              <div className="font-mono text-xs text-gray-400">
                {formatDuration(currentBest.elapsedMs)}
              </div>
            )}
          </div>
        </div>

        {/* Status / Solved Banner */}
        {state.status === 'solved' ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-emerald-900 dark:text-emerald-100">
                    {copy.solvedTitle}
                  </span>
                  {isNewRecord && (
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-400/40 dark:text-amber-300">
                      {copy.newRecordBadge}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-emerald-800 dark:text-emerald-200">
                  {copy.solvedSummary(state.moves, formatDuration(state.elapsedMs))}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReshuffle}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.playAgainBtn}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-gray-50 px-4 py-2.5 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-300 sm:text-sm">
            <span>{state.status === 'idle' ? copy.statusIdle : copy.statusPlaying}</span>
            <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
              {copy.distanceLabel}: {manhattan}
            </span>
          </div>
        )}

        {/* Board + side panel */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6 lg:col-span-8">
            <div
              role="grid"
              aria-label={copy.boardAria(state.size)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`grid w-full select-none gap-2 rounded-2xl bg-slate-200 p-2.5 shadow-inner dark:bg-slate-800 ${boardSizeClass}`}
              style={{ ...gridTemplateStyle, touchAction: 'none' }}
            >
              {state.board.map((value, index) => {
                const row = Math.floor(index / state.size) + 1
                const col = (index % state.size) + 1
                if (value === 0) {
                  return (
                    <div
                      key={`empty-${index}`}
                      role="gridcell"
                      aria-label={copy.emptyAria(row, col)}
                      className="aspect-square rounded-xl border-2 border-dashed border-slate-300/80 bg-slate-300/35 dark:border-slate-700 dark:bg-slate-900/50"
                    />
                  )
                }
                const isCorrect = value === index + 1
                const movable = state.status !== 'solved' && canMoveTile(state.board, state.size, index)
                const isLastMoved = state.lastMovedTile === value

                const tileStyleClass =
                  state.status === 'solved'
                    ? 'border-emerald-400 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md'
                    : showHints && isCorrect
                    ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-800 dark:border-emerald-700 dark:from-emerald-950/80 dark:to-teal-950/70 dark:text-emerald-200'
                    : movable && showHints
                    ? 'border-blue-300 bg-gradient-to-br from-white to-blue-50 text-slate-900 shadow-sm hover:border-blue-500 hover:shadow-md dark:border-blue-700/80 dark:from-slate-700 dark:to-blue-950/50 dark:text-white dark:hover:border-blue-400'
                    : 'border-slate-300 bg-white text-slate-900 shadow-sm dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100'

                return (
                  <button
                    key={`tile-${value}`}
                    type="button"
                    role="gridcell"
                    onClick={() => handleTileClick(index)}
                    disabled={!movable}
                    aria-label={copy.tileAria(value, row, col, movable, isCorrect)}
                    className={`relative flex aspect-square items-center justify-center rounded-xl border font-mono font-bold transition-all duration-150 ${tileTextClass} ${tileStyleClass} ${
                      movable ? 'cursor-pointer active:scale-95' : 'cursor-default'
                    } ${isLastMoved && state.status !== 'solved' ? 'ring-2 ring-blue-400/60 dark:ring-blue-500/60' : ''}`}
                  >
                    {value}
                    {showHints && isCorrect && state.status !== 'solved' && (
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <p className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
              {copy.controlsHint}
            </p>

            {/* Compact D-pad for mobile / accessibility */}
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:hidden" aria-label="direction-pad">
              <div />
              <button
                type="button"
                aria-label={copy.arrowAria.up}
                onClick={() => handleDirection('up')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                aria-label={copy.arrowAria.left}
                onClick={() => handleDirection('left')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={copy.arrowAria.down}
                onClick={() => handleDirection('down')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={copy.arrowAria.right}
                onClick={() => handleDirection('right')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Right sidebar: session bests + rules */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {copy.bestRecordsTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleResetBest}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.resetBestBtn}
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {SUPPORTED_SIZES.map((s) => {
                  const rec = bestRecords[s]
                  const active = s === size
                  return (
                    <div
                      key={s}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                        active
                          ? 'border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/30'
                          : 'border-gray-100 bg-gray-50/70 dark:border-gray-800 dark:bg-gray-800/40'
                      }`}
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {copy.sizeShort[s]}
                      </span>
                      {rec ? (
                        <span className="font-mono text-gray-900 dark:text-gray-100">
                          {copy.bestMovesText(rec.moves)} · {formatDuration(rec.elapsedMs)}
                        </span>
                      ) : (
                        <span className="text-gray-400">{copy.bestEmpty}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Info className="h-4 w-4 text-blue-500" />
                {copy.howToTitle}
              </h2>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                {copy.howToItems.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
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
