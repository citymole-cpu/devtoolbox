import { useState, useEffect, useCallback, useRef } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Clock,
  Footprints,
  CheckCircle2,
  Trophy,
  Star,
  Info,
  Sparkles,
  Lightbulb,
  Shuffle,
  Flame,
  Award,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_SPECS,
  MATCH_FLASH_MS,
  MISMATCH_FLASH_MS,
  SUPPORTED_DIFFICULTIES,
  SUPPORTED_THEMES,
  clearMatchFeedback,
  clearMismatchFeedback,
  coordsEqual,
  createGame,
  formatElapsedTime,
  getElapsedSeconds,
  getProgressPercent,
  getStarRating,
  getTileVisual,
  requestHint,
  selectTile,
  setTheme,
  shuffleBoard,
  toIndex,
  type SupportedLocale,
  type TileCoord,
  type TileDifficultyId,
  type TileMatchingGameState,
  type TileThemeId,
} from '../../lib/tileMatching'

interface TileMatchingCopy {
  privacyBadge: string
  privacyNote: string
  themeLabel: string
  themes: Record<TileThemeId, string>
  difficultyLabel: string
  difficulties: Record<TileDifficultyId, { label: string; hint: string }>
  movesLabel: string
  pairsLabel: string
  timerLabel: string
  scoreLabel: string
  comboLabel: (combo: number) => string
  hintBtn: string
  shuffleBtn: string
  restartBtn: string
  playAgainBtn: string
  statusReady: string
  statusPlaying: string
  statusAutoShuffled: string
  statusNoHint: string
  statusWon: string
  statusStuck: string
  statusMatched: (turns: number) => string
  statusMismatched: string
  bestScoreLabel: string
  winTitle: string
  winDesc: (time: string, moves: number, score: number, hints: number, shuffles: number) => string
  autoShuffleBadge: (count: number) => string
  ratingLabel: (stars: number) => string
  progressLabel: (matched: number, total: number, percent: number) => string
  boardAria: (rows: number, cols: number, pairs: number) => string
  tileAria: (row: number, col: number, label: string, selected: boolean, hinted: boolean) => string
  emptyAria: (row: number, col: number) => string
  howToTitle: string
  howToItems: string[]
  shortcutsHint: string
}

const COPY: Record<SupportedLocale, TileMatchingCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '盘面生成、两折连通路径判定、提示与自动洗牌全部在浏览器本地完成，零网络请求；成绩与最佳分仅保存在当前页面内存中，不写入 localStorage，刷新即重置。',
    themeLabel: '图案主题',
    themes: {
      fruits: '鲜果物语',
      animals: '可爱动物',
      mahjong: '国风麻将',
      symbols: '经典符号',
    },
    difficultyLabel: '难度选择',
    difficulties: {
      easy: { label: '简单', hint: '6×4 · 12 对' },
      medium: { label: '中等', hint: '8×6 · 24 对' },
      hard: { label: '困难', hint: '10×6 · 30 对' },
      expert: { label: '专家', hint: '12×8 · 48 对' },
    },
    movesLabel: '步数',
    pairsLabel: '已消除',
    timerLabel: '用时',
    scoreLabel: '得分',
    comboLabel: (combo) => `${combo} 连击`,
    hintBtn: '提示',
    shuffleBtn: '洗牌',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    statusReady: '点击两张相同图案开始连线消除（最多两折）',
    statusPlaying: '连线消除中，善用棋盘外圈通道可完成更多连接',
    statusAutoShuffled: '当前无路可走，已为你自动重排剩余方块！',
    statusNoHint: '当前未找到可连线方块，可点击洗牌重排',
    statusWon: '恭喜全部消除，完美通关！',
    statusStuck: '当前无法继续消除，请点击洗牌或重新开始',
    statusMatched: (turns) =>
      turns === 0 ? '直线消除！' : turns === 1 ? '一折消除！' : '两折消除！',
    statusMismatched: '无法在两折以内连通或图案不同',
    bestScoreLabel: '本页最佳',
    winTitle: '恭喜通关！全部方块已消除',
    winDesc: (time, moves, score, hints, shuffles) =>
      `用时 ${time}，共 ${moves} 步，总分 ${score}（提示 ${hints} 次 · 洗牌 ${shuffles} 次）。`,
    autoShuffleBadge: (count) => `自动重排 ${count} 次`,
    ratingLabel: (stars) => `本局评价：${stars} / 3 星`,
    progressLabel: (matched, total, percent) => `进度 ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} 连连看棋盘，共 ${pairs} 对方块`,
    tileAria: (row, col, label, selected, hinted) =>
      `第 ${row} 行第 ${col} 列，${label}${selected ? '，已选中' : ''}${hinted ? '，提示高亮' : ''}`,
    emptyAria: (row, col) => `第 ${row} 行第 ${col} 列，已消除`,
    howToTitle: '玩法说明',
    howToItems: [
      '依次点击两张图案相同的方块，只要连接路径转弯不超过 2 次（直线、L 形一折或 Z/U 形两折）即可消除。',
      '连线可以穿过已消除的空位，也可以绕行棋盘四周最外圈的空白通道。',
      '点击“提示”高亮一对可消除方块及其连线；若出现无路可走，系统会自动重排剩余方块。',
      '切换图案主题不会丢失当前进度；切换难度或点击“重新开始”将开启新局。',
      '零辅助（0 提示、0 洗牌）通关可获得 3 星评价，连续消除可叠加连击加分。',
    ],
    shortcutsHint: '快捷键：H 提示 · S 洗牌 · R 重新开始',
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Board generation, 2-turn pathfinding, hints, and auto-shuffling run entirely in your browser with zero network requests. Scores live only in page memory (no localStorage) and reset on refresh.',
    themeLabel: 'Tile Theme',
    themes: {
      fruits: 'Fruits',
      animals: 'Animals',
      mahjong: 'Mahjong',
      symbols: 'Symbols',
    },
    difficultyLabel: 'Difficulty',
    difficulties: {
      easy: { label: 'Easy', hint: '6×4 · 12 pairs' },
      medium: { label: 'Medium', hint: '8×6 · 24 pairs' },
      hard: { label: 'Hard', hint: '10×6 · 30 pairs' },
      expert: { label: 'Expert', hint: '12×8 · 48 pairs' },
    },
    movesLabel: 'Moves',
    pairsLabel: 'Cleared',
    timerLabel: 'Time',
    scoreLabel: 'Score',
    comboLabel: (combo) => `${combo}× Combo`,
    hintBtn: 'Hint',
    shuffleBtn: 'Shuffle',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    statusReady: 'Select two matching tiles connectable in 2 turns or fewer',
    statusPlaying: 'Matching in progress — routes may pass through the outer border',
    statusAutoShuffled: 'No moves left — remaining tiles were automatically shuffled!',
    statusNoHint: 'No connectable pair found. Try shuffling the board.',
    statusWon: 'All tiles cleared — you win!',
    statusStuck: 'No valid moves remain. Shuffle or restart to continue.',
    statusMatched: (turns) =>
      turns === 0 ? 'Straight match!' : turns === 1 ? '1-turn match!' : '2-turn match!',
    statusMismatched: 'Cannot connect within 2 turns or tiles do not match',
    bestScoreLabel: 'Session Best',
    winTitle: 'Congratulations! Board Cleared',
    winDesc: (time, moves, score, hints, shuffles) =>
      `Finished in ${time} with ${moves} moves and ${score} pts (${hints} hints · ${shuffles} shuffles).`,
    autoShuffleBadge: (count) => `${count} auto-shuffle${count > 1 ? 's' : ''}`,
    ratingLabel: (stars) => `Rating: ${stars} / 3 stars`,
    progressLabel: (matched, total, percent) => `Progress ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} tile matching board with ${pairs} pairs`,
    tileAria: (row, col, label, selected, hinted) =>
      `Row ${row}, Column ${col}, ${label}${selected ? ', selected' : ''}${hinted ? ', hinted' : ''}`,
    emptyAria: (row, col) => `Row ${row}, Column ${col}, cleared`,
    howToTitle: 'How to Play',
    howToItems: [
      'Click two matching tiles connected by a path with at most 2 turns (straight line, L-shape, or Z/U-shape).',
      'Paths can pass through cleared empty cells and route around the outer 1-cell border of the board.',
      'Use Hint to highlight a valid pair and its path. When no moves remain, remaining tiles auto-shuffle.',
      'Switching themes keeps your current board progress. Switching difficulty starts a fresh game.',
      'Clear the board with 0 hints and 0 shuffles to earn 3 stars. Chain matches quickly for combo bonuses.',
    ],
    shortcutsHint: 'Shortcuts: H Hint · S Shuffle · R Restart',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信・保存なし',
    privacyNote:
      '盤面生成、2 回以内屈折パス判定、ヒント、自動シャッフルはすべてブラウザ内で完結します。外部通信や localStorage への保存は一切行わず、ページ更新でリセットされます。',
    themeLabel: 'タイルテーマ',
    themes: {
      fruits: 'フルーツ',
      animals: '動物',
      mahjong: '麻雀文字',
      symbols: 'シンボル',
    },
    difficultyLabel: '難易度',
    difficulties: {
      easy: { label: 'かんたん', hint: '6×4・12 ペア' },
      medium: { label: 'ふつう', hint: '8×6・24 ペア' },
      hard: { label: 'むずかしい', hint: '10×6・30 ペア' },
      expert: { label: 'エキスパート', hint: '12×8・48 ペア' },
    },
    movesLabel: '手数',
    pairsLabel: '消去',
    timerLabel: '時間',
    scoreLabel: 'スコア',
    comboLabel: (combo) => `${combo} コンボ`,
    hintBtn: 'ヒント',
    shuffleBtn: 'シャッフル',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    statusReady: '同じ絵柄を 2 つ選んで 2 回以内の曲がり角でつなげましょう',
    statusPlaying: 'プレイ中 — 盤面の外周ルートも利用できます',
    statusAutoShuffled: '消せる組み合わせがないため、自動で並び替えました！',
    statusNoHint: '消せるペアが見つかりません。シャッフルをお試しください。',
    statusWon: '全タイル消去！クリアおめでとうございます',
    statusStuck: '消せる手が残っていません。シャッフルかやり直しをしてください。',
    statusMatched: (turns) =>
      turns === 0 ? '直線マッチ！' : turns === 1 ? '1 回屈折マッチ！' : '2 回屈折マッチ！',
    statusMismatched: '絵柄が違うか、2 回以内でつなげられません',
    bestScoreLabel: 'セッションベスト',
    winTitle: 'クリアおめでとうございます！',
    winDesc: (time, moves, score, hints, shuffles) =>
      `クリアタイム ${time}、手数 ${moves} 回、スコア ${score} 点（ヒント ${hints} 回・シャッフル ${shuffles} 回）。`,
    autoShuffleBadge: (count) => `自動並び替え ${count} 回`,
    ratingLabel: (stars) => `評価：${stars} / 3 つ星`,
    progressLabel: (matched, total, percent) => `進捗 ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} 四川省・二角取りボード（全 ${pairs} ペア）`,
    tileAria: (row, col, label, selected, hinted) =>
      `${row} 行 ${col} 列、${label}${selected ? '、選択中' : ''}${hinted ? '、ヒント' : ''}`,
    emptyAria: (row, col) => `${row} 行 ${col} 列、消去済み`,
    howToTitle: '遊び方',
    howToItems: [
      '同じ絵柄のタイルを 2 つ選び、曲がり角が 2 回以内（直線・L 字・コの字/Z 字）で結べれば消去できます。',
      '消去済みの空きマスや盤面の外周 1 マス分の通路を通って結ぶこともできます。',
      '「ヒント」で消せるペアと経路を表示します。手詰まり時は自動で残りのタイルを並び替えます。',
      'テーマ変更では進行状況は維持されます。難易度変更で新しい盤面が開始されます。',
      'ヒント・シャッフルなしでクリアすると★3 評価。連続で消すとコンボボーナスが加算されます。',
    ],
    shortcutsHint: 'ショートカット：H ヒント・S シャッフル・R やり直し',
  },
}

const BORDER_TRACK = 0.42

const BOARD_MIN_WIDTH: Record<TileDifficultyId, string> = {
  easy: 'min-w-[280px] max-w-[560px]',
  medium: 'min-w-[340px] max-w-[680px]',
  hard: 'min-w-[420px] max-w-[780px]',
  expert: 'min-w-[540px] max-w-[900px]',
}

const GLYPH_SIZE_CLASS: Record<TileDifficultyId, string> = {
  easy: 'text-2xl sm:text-4xl',
  medium: 'text-xl sm:text-3xl',
  hard: 'text-lg sm:text-2xl',
  expert: 'text-base sm:text-xl',
}

function getLocale(lang: string): SupportedLocale {
  if (lang === 'en-US' || lang === 'ja-JP') return lang
  return 'zh-CN'
}

function toSvgX(col: number, cols: number): number {
  if (col === -1) return BORDER_TRACK / 2
  if (col === cols) return BORDER_TRACK + cols + BORDER_TRACK / 2
  return BORDER_TRACK + col + 0.5
}

function toSvgY(row: number, rows: number): number {
  if (row === -1) return BORDER_TRACK / 2
  if (row === rows) return BORDER_TRACK + rows + BORDER_TRACK / 2
  return BORDER_TRACK + row + 0.5
}

function buildSvgPoints(path: readonly TileCoord[], rows: number, cols: number): string {
  return path.map((p) => `${toSvgX(p.col, cols)},${toSvgY(p.row, rows)}`).join(' ')
}

function isInPair(pair: readonly [TileCoord, TileCoord] | null, row: number, col: number): boolean {
  if (!pair) return false
  return coordsEqual(pair[0], { row, col }) || coordsEqual(pair[1], { row, col })
}

export default function TileMatchingGame() {
  const { language } = useI18n()
  const locale = getLocale(language)
  const copy = COPY[locale]

  const [difficulty, setDifficulty] = useState<TileDifficultyId>('medium')
  const [theme, setThemeState] = useState<TileThemeId>('fruits')
  const [game, setGame] = useState<TileMatchingGameState>(() => createGame('medium', 'fruits'))
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [bestScore, setBestScore] = useState<number>(0)
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null)

  const startedAtRef = useRef<number | null>(null)
  const matchTimerRef = useRef<number | null>(null)
  const mismatchTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (matchTimerRef.current !== null) {
      window.clearTimeout(matchTimerRef.current)
      matchTimerRef.current = null
    }
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current)
      mismatchTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [clearTimers])

  useEffect(() => {
    if (game.status !== 'playing') return
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now()
    }
    const id = window.setInterval(() => {
      setElapsedSeconds(getElapsedSeconds(startedAtRef.current, Date.now()))
    }, 250)
    return () => window.clearInterval(id)
  }, [game.status])

  const startNewGame = useCallback(
    (nextDifficulty: TileDifficultyId, nextTheme: TileThemeId = theme) => {
      clearTimers()
      startedAtRef.current = null
      setElapsedSeconds(0)
      setFeedbackBanner(null)
      setDifficulty(nextDifficulty)
      setThemeState(nextTheme)
      setGame(createGame(nextDifficulty, nextTheme))
    },
    [clearTimers, theme]
  )

  const handleThemeChange = useCallback((nextTheme: TileThemeId) => {
    setThemeState(nextTheme)
    setGame((prev) => setTheme(prev, nextTheme))
  }, [])

  const handleTileClick = useCallback(
    (row: number, col: number) => {
      setGame((prev) => {
        const result = selectTile(prev, row, col)
        if (!result.changed) return prev

        if (prev.status === 'ready' && result.state.status === 'playing') {
          startedAtRef.current = Date.now()
          setElapsedSeconds(0)
        }

        if (
          result.outcome === 'matched' ||
          result.outcome === 'matched_shuffled' ||
          result.outcome === 'won' ||
          result.outcome === 'stuck'
        ) {
          if (matchTimerRef.current !== null) {
            window.clearTimeout(matchTimerRef.current)
          }
          matchTimerRef.current = window.setTimeout(() => {
            matchTimerRef.current = null
            setGame((curr) => clearMatchFeedback(curr))
          }, MATCH_FLASH_MS)

          if (result.outcome === 'matched_shuffled') {
            setFeedbackBanner(copy.statusAutoShuffled)
          } else if (result.outcome === 'won') {
            if (startedAtRef.current !== null) {
              setElapsedSeconds(getElapsedSeconds(startedAtRef.current, Date.now()))
            }
            setBestScore((b) => Math.max(b, result.state.score))
            setFeedbackBanner(copy.statusWon)
          } else if (result.outcome === 'stuck') {
            setFeedbackBanner(copy.statusStuck)
          } else if (result.turns !== null) {
            setFeedbackBanner(copy.statusMatched(result.turns))
          }
        } else if (result.outcome === 'mismatched') {
          if (mismatchTimerRef.current !== null) {
            window.clearTimeout(mismatchTimerRef.current)
          }
          mismatchTimerRef.current = window.setTimeout(() => {
            mismatchTimerRef.current = null
            setGame((curr) => clearMismatchFeedback(curr))
          }, MISMATCH_FLASH_MS)
          setFeedbackBanner(copy.statusMismatched)
        } else if (result.outcome === 'selected' || result.outcome === 'deselected') {
          setFeedbackBanner(null)
        }

        return result.state
      })
    },
    [copy]
  )

  const handleHint = useCallback(() => {
    setGame((prev) => {
      const result = requestHint(prev)
      if (!result.found) {
        if (prev.status !== 'won') {
          setFeedbackBanner(copy.statusNoHint)
        }
        return prev
      }
      if (prev.status === 'ready' && result.state.status === 'playing') {
        startedAtRef.current = Date.now()
        setElapsedSeconds(0)
      }
      setFeedbackBanner(null)
      return result.state
    })
  }, [copy])

  const handleShuffle = useCallback(() => {
    clearTimers()
    setGame((prev) => {
      const result = shuffleBoard(prev)
      if (result.shuffled) {
        setFeedbackBanner(null)
      }
      return result.state
    })
  }, [clearTimers])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 'h') {
        e.preventDefault()
        handleHint()
      } else if (key === 's') {
        e.preventDefault()
        handleShuffle()
      } else if (key === 'r') {
        e.preventDefault()
        startNewGame(difficulty, theme)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [difficulty, theme, handleHint, handleShuffle, startNewGame])

  const progress = getProgressPercent(game)
  const formattedTime = formatElapsedTime(elapsedSeconds)
  const rating = getStarRating(game)
  const spec = DIFFICULTY_SPECS[difficulty]

  const svgWidth = spec.cols + BORDER_TRACK * 2
  const svgHeight = spec.rows + BORDER_TRACK * 2

  const statusText =
    feedbackBanner ??
    (game.status === 'won'
      ? copy.statusWon
      : game.status === 'stuck'
        ? copy.statusStuck
        : game.status === 'playing'
          ? copy.statusPlaying
          : copy.statusReady)

  const activePath = game.lastMatchPath ?? game.hintPath
  const isMatchPath = game.lastMatchPath !== null

  const gridTemplateColumns = `${BORDER_TRACK}fr repeat(${spec.cols}, 1fr) ${BORDER_TRACK}fr`
  const gridTemplateRows = `${BORDER_TRACK}fr repeat(${spec.rows}, 1fr) ${BORDER_TRACK}fr`

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy badge */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30">
          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-4 h-4" />
            <span>{copy.privacyBadge}</span>
          </div>
          <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80 leading-relaxed">
            {copy.privacyNote}
          </p>
        </div>

        {/* Controls card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Theme selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {copy.themeLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_THEMES.map((id) => {
                  const active = theme === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleThemeChange(id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        active
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {copy.themes[id]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Difficulty selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {copy.difficultyLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_DIFFICULTIES.map((id) => {
                  const active = difficulty === id
                  const info = copy.difficulties[id]
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => startNewGame(id, theme)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <span>{info.label}</span>
                      <span
                        className={`text-xs ${
                          active ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {info.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Stats & actions */}
          <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 min-w-[260px]">
              <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Footprints className="w-3.5 h-3.5" />
                  <span>{copy.movesLabel}</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {game.moves}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{copy.pairsLabel}</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {game.matchedPairs} / {game.totalPairs}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{copy.timerLabel}</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {formattedTime}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>{copy.scoreLabel}</span>
                  </span>
                  {bestScore > 0 && (
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                      {copy.bestScoreLabel} {bestScore}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-lg font-bold font-mono tabular-nums">{game.score}</span>
                  {game.combo >= 2 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                      <Flame className="w-3 h-3" />
                      {copy.comboLabel(game.combo)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleHint}
                disabled={game.status === 'won' || game.status === 'stuck'}
                className="btn-secondary disabled:opacity-50"
              >
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span>{copy.hintBtn}</span>
                {game.hintsUsed > 0 && (
                  <span className="text-xs font-mono opacity-75">({game.hintsUsed})</span>
                )}
              </button>
              <button
                type="button"
                onClick={handleShuffle}
                disabled={game.status === 'won' || game.remainingTiles < 2}
                className="btn-secondary disabled:opacity-50"
              >
                <Shuffle className="w-4 h-4 text-sky-500" />
                <span>{copy.shuffleBtn}</span>
                {game.shufflesUsed > 0 && (
                  <span className="text-xs font-mono opacity-75">({game.shufflesUsed})</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => startNewGame(difficulty, theme)}
                className="btn-primary"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.restartBtn}</span>
              </button>
            </div>
          </div>

          {/* Progress & status */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-gray-700 dark:text-gray-300">{statusText}</span>
                {game.autoShuffles > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 text-[11px] font-medium">
                    {copy.autoShuffleBadge(game.autoShuffles)}
                  </span>
                )}
              </div>
              <span className="font-mono tabular-nums">
                {copy.progressLabel(game.matchedPairs, game.totalPairs, progress)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 dark:bg-brand-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Victory celebration banner */}
        {game.status === 'won' && (
          <div
            role="status"
            aria-live="polite"
            className="card p-5 border-amber-300 dark:border-amber-700 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/40 dark:via-yellow-950/30 dark:to-orange-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-amber-900 dark:text-amber-100">
                    {copy.winTitle}
                  </h2>
                  <span
                    className="inline-flex items-center gap-0.5"
                    aria-label={copy.ratingLabel(rating)}
                  >
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    ))}
                  </span>
                </div>
                <p className="text-sm text-amber-800/90 dark:text-amber-200/90">
                  {copy.winDesc(
                    formattedTime,
                    game.moves,
                    game.score,
                    game.hintsUsed,
                    game.shufflesUsed
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => startNewGame(difficulty, theme)}
              className="btn-primary shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>{copy.playAgainBtn}</span>
            </button>
          </div>
        )}

        {/* Game board */}
        <div className="card p-3 sm:p-5 overflow-x-auto">
          <div
            className={`relative mx-auto w-full rounded-xl bg-gray-100/70 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 ${BOARD_MIN_WIDTH[difficulty]}`}
            style={{ aspectRatio: `${svgWidth} / ${svgHeight}` }}
          >
            {/* Padded (rows+2) x (cols+2) CSS grid matching exact SVG coordinates */}
            <div
              role="grid"
              aria-label={copy.boardAria(spec.rows, spec.cols, spec.totalPairs)}
              className="grid w-full h-full"
              style={{ gridTemplateColumns, gridTemplateRows }}
            >
              {Array.from({ length: spec.rows + 2 }).map((_, gridRow) =>
                Array.from({ length: spec.cols + 2 }).map((__, gridCol) => {
                  const row = gridRow - 1
                  const col = gridCol - 1
                  const isBorder = row < 0 || row >= spec.rows || col < 0 || col >= spec.cols

                  if (isBorder) {
                    return <div key={`b-${gridRow}-${gridCol}`} aria-hidden="true" />
                  }

                  const cell = game.board[toIndex(spec.cols, row, col)]
                  const isMatchedFlash = isInPair(game.lastMatchPair, row, col)
                  const isMismatched = isInPair(game.lastMismatchPair, row, col)
                  const isSelected = coordsEqual(game.selected, { row, col })
                  const isHinted = isInPair(game.hintPair, row, col)

                  if (!cell) {
                    return (
                      <div
                        key={`c-${row}-${col}`}
                        className="p-[2px] sm:p-[3px]"
                        aria-label={copy.emptyAria(row + 1, col + 1)}
                      >
                        {isMatchedFlash && (
                          <div className="w-full h-full rounded-lg border-2 border-emerald-400/80 bg-emerald-100/60 dark:bg-emerald-900/40 animate-pulse" />
                        )}
                      </div>
                    )
                  }

                  const visual = getTileVisual(theme, cell.kind)
                  const isTextTheme = theme === 'mahjong' || theme === 'symbols'

                  return (
                    <div key={`c-${row}-${col}`} className="p-[2px] sm:p-[3px]">
                      <button
                        type="button"
                        onClick={() => handleTileClick(row, col)}
                        aria-label={copy.tileAria(row + 1, col + 1, visual.label, isSelected, isHinted)}
                        aria-pressed={isSelected}
                        className={`w-full h-full rounded-lg sm:rounded-xl border-2 flex items-center justify-center select-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-brand-500/70 ${
                          isSelected
                            ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-500 dark:border-brand-400 scale-[1.04] shadow-md ring-2 ring-brand-400/40 z-10'
                            : isMismatched
                              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-500'
                              : isHinted
                                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-500 ring-2 ring-amber-300/60 animate-pulse'
                                : `${visual.badgeClass} hover:brightness-95 dark:hover:brightness-110 hover:scale-[1.02] shadow-sm`
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`leading-none ${GLYPH_SIZE_CLASS[difficulty]} ${
                            isTextTheme ? `font-bold ${visual.colorClass}` : ''
                          }`}
                        >
                          {visual.glyph}
                        </span>
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {/* Connection path SVG overlay */}
            {activePath && activePath.length >= 2 && (
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                preserveAspectRatio="xMidYMid meet"
                className="pointer-events-none absolute inset-0 w-full h-full z-20"
              >
                <polyline
                  points={buildSvgPoints(activePath, spec.rows, spec.cols)}
                  fill="none"
                  stroke={isMatchPath ? '#10b981' : '#f59e0b'}
                  strokeWidth={isMatchPath ? 0.16 : 0.12}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={isMatchPath ? undefined : '0.28 0.2'}
                  className={isMatchPath ? 'opacity-95' : 'opacity-90'}
                />
                {activePath.map((pt, idx) => {
                  const isEndpoint = idx === 0 || idx === activePath.length - 1
                  return (
                    <circle
                      key={idx}
                      cx={toSvgX(pt.col, spec.cols)}
                      cy={toSvgY(pt.row, spec.rows)}
                      r={isEndpoint ? 0.16 : 0.08}
                      fill={isMatchPath ? '#059669' : '#d97706'}
                    />
                  )
                })}
              </svg>
            )}
          </div>

          <p className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
            {copy.shortcutsHint}
          </p>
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
