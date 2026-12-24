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
  Target,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_SPECS,
  MISMATCH_FLIP_BACK_MS,
  SUPPORTED_DIFFICULTIES,
  SUPPORTED_THEMES,
  createGame,
  flipCard,
  resolveMismatch,
  formatElapsedTime,
  getAccuracyPercent,
  getElapsedSeconds,
  getMoveRating,
  getProgressPercent,
  type MemoryCard,
  type MemoryDifficultyId,
  type MemoryGameState,
  type MemoryThemeId,
  type SupportedLocale,
} from '../../lib/memoryMatch'

interface MemoryMatchCopy {
  privacyBadge: string
  privacyNote: string
  themeLabel: string
  themes: Record<MemoryThemeId, string>
  difficultyLabel: string
  difficulties: Record<MemoryDifficultyId, { label: string; hint: string }>
  movesLabel: string
  pairsLabel: string
  timerLabel: string
  accuracyLabel: string
  restartBtn: string
  playAgainBtn: string
  statusReady: string
  statusPlaying: string
  statusChecking: string
  statusWon: string
  winTitle: string
  winDesc: (time: string, moves: number, accuracy: number) => string
  ratingLabel: (stars: number) => string
  progressLabel: (matched: number, total: number, percent: number) => string
  boardAria: (rows: number, cols: number, pairs: number) => string
  cardHiddenAria: (pos: number) => string
  cardFlippedAria: (pos: number, value: string) => string
  cardMatchedAria: (pos: number, value: string) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, MemoryMatchCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '牌组洗牌、翻牌配对状态机、步数与计时全部在浏览器本地完成，零网络请求，成绩不上传不保存，刷新页面即重置。',
    themeLabel: '卡牌主题',
    themes: {
      emoji: '趣味表情',
      animals: '可爱动物',
      symbols: '经典符号',
      numbers: '清晰数字',
    },
    difficultyLabel: '难度选择',
    difficulties: {
      easy: { label: '简单', hint: '4×3 · 6 对' },
      medium: { label: '中等', hint: '4×4 · 8 对' },
      hard: { label: '困难', hint: '6×4 · 12 对' },
      expert: { label: '专家', hint: '6×6 · 18 对' },
    },
    movesLabel: '步数',
    pairsLabel: '已配对',
    timerLabel: '用时',
    accuracyLabel: '准确率',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    statusReady: '翻开任意两张卡牌开始配对',
    statusPlaying: '正在配对中，记住卡牌位置',
    statusChecking: '不匹配，即将自动翻回…',
    statusWon: '全部配对完成！',
    winTitle: '恭喜通关！记忆力太棒了',
    winDesc: (time, moves, accuracy) =>
      `用时 ${time}，共尝试 ${moves} 步，配对准确率 ${accuracy}%。`,
    ratingLabel: (stars) => `本局评价：${stars} / 3 星`,
    progressLabel: (matched, total, percent) => `配对进度 ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} 记忆配对牌局，共 ${pairs} 对卡牌`,
    cardHiddenAria: (pos) => `第 ${pos} 张卡牌，背面朝上`,
    cardFlippedAria: (pos, value) => `第 ${pos} 张卡牌，已翻开，图案为 ${value}`,
    cardMatchedAria: (pos, value) => `第 ${pos} 张卡牌，已配对，图案为 ${value}`,
    howToTitle: '玩法说明',
    howToItems: [
      '每次点击翻开两张卡牌；若图案相同则配对成功并保持翻开状态。',
      '若两张图案不同，牌面会短暂停留后自动翻回，期间暂时锁定点击以防误触。',
      '切换卡牌主题或难度将立即洗牌开启新局，所有记录仅保留在当前页面内存中。',
      '可用较少步数获得更高星级评价：≤1.5×对数为三星，≤2.2×对数为二星。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Shuffling, card flip logic, move counting, and timing run entirely in your browser with zero network requests, uploads, or persistent storage.',
    themeLabel: 'Card Theme',
    themes: {
      emoji: 'Fun Emoji',
      animals: 'Animals',
      symbols: 'Symbols',
      numbers: 'Numbers',
    },
    difficultyLabel: 'Difficulty',
    difficulties: {
      easy: { label: 'Easy', hint: '4×3 · 6 pairs' },
      medium: { label: 'Medium', hint: '4×4 · 8 pairs' },
      hard: { label: 'Hard', hint: '6×4 · 12 pairs' },
      expert: { label: 'Expert', hint: '6×6 · 18 pairs' },
    },
    movesLabel: 'Moves',
    pairsLabel: 'Matched',
    timerLabel: 'Time',
    accuracyLabel: 'Accuracy',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    statusReady: 'Flip any two cards to start matching',
    statusPlaying: 'Matching in progress — remember each position',
    statusChecking: 'Not a match — flipping back…',
    statusWon: 'All pairs matched!',
    winTitle: 'Congratulations! All Pairs Found',
    winDesc: (time, moves, accuracy) =>
      `Finished in ${time} with ${moves} moves and ${accuracy}% accuracy.`,
    ratingLabel: (stars) => `Rating: ${stars} / 3 stars`,
    progressLabel: (matched, total, percent) => `Progress ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} memory match board with ${pairs} pairs`,
    cardHiddenAria: (pos) => `Card ${pos}, face down`,
    cardFlippedAria: (pos, value) => `Card ${pos}, face up, showing ${value}`,
    cardMatchedAria: (pos, value) => `Card ${pos}, matched, showing ${value}`,
    howToTitle: 'How to Play',
    howToItems: [
      'Click two cards to reveal them. Matching pairs stay face up.',
      'Mismatched cards pause briefly before flipping back; input is locked during the animation.',
      'Switching themes or difficulty starts a freshly shuffled board. Nothing is saved or uploaded.',
      'Earn more stars with fewer moves: ≤1.5× pairs for 3 stars, ≤2.2× pairs for 2 stars.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信・保存なし',
    privacyNote:
      'シャッフル、めくり判定、手数・タイマー計測はすべてブラウザ内で完結します。外部通信やデータの保存は一切行わず、ページ更新でリセットされます。',
    themeLabel: 'カードテーマ',
    themes: {
      emoji: '絵文字',
      animals: '動物',
      symbols: 'シンボル',
      numbers: '数字',
    },
    difficultyLabel: '難易度',
    difficulties: {
      easy: { label: 'かんたん', hint: '4×3・6 ペア' },
      medium: { label: 'ふつう', hint: '4×4・8 ペア' },
      hard: { label: 'むずかしい', hint: '6×4・12 ペア' },
      expert: { label: 'エキスパート', hint: '6×6・18 ペア' },
    },
    movesLabel: '手数',
    pairsLabel: 'ペア',
    timerLabel: '時間',
    accuracyLabel: '正解率',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    statusReady: 'カードを 2 枚めくってスタート',
    statusPlaying: 'プレイ中 — カードの位置を覚えましょう',
    statusChecking: '不一致です。裏返しています…',
    statusWon: 'すべてのペアが揃いました！',
    winTitle: 'クリアおめでとうございます！',
    winDesc: (time, moves, accuracy) =>
      `クリアタイム ${time}、手数 ${moves} 回、正解率 ${accuracy}%。`,
    ratingLabel: (stars) => `評価：${stars} / 3 つ星`,
    progressLabel: (matched, total, percent) => `進捗 ${matched}/${total} (${percent}%)`,
    boardAria: (rows, cols, pairs) => `${cols}×${rows} 神経衰弱ボード（全 ${pairs} ペア）`,
    cardHiddenAria: (pos) => `${pos} 枚目のカード（裏向き）`,
    cardFlippedAria: (pos, value) => `${pos} 枚目のカード（表向き：${value}）`,
    cardMatchedAria: (pos, value) => `${pos} 枚目のカード（ペア成立：${value}）`,
    howToTitle: '遊び方',
    howToItems: [
      'カードを 2 枚選んでめくり、同じ絵柄ならペア成立で表のまま残ります。',
      '違う絵柄だった場合は少し表示してから自動で裏返ります（その間は操作ロック）。',
      'テーマや難易度を変更すると新しくシャッフルされます。記録は保存されません。',
      '少ない手数ほど高評価になります（ペア数の 1.5 倍以下で★3、2.2 倍以下で★2）。',
    ],
  },
}

const GRID_CLASS_BY_DIFFICULTY: Record<MemoryDifficultyId, string> = {
  easy: 'grid-cols-3 sm:grid-cols-4 max-w-[460px]',
  medium: 'grid-cols-4 max-w-[480px]',
  hard: 'grid-cols-4 sm:grid-cols-6 max-w-[660px]',
  expert: 'grid-cols-6 max-w-[620px]',
}

const VALUE_SIZE_BY_DIFFICULTY: Record<MemoryDifficultyId, string> = {
  easy: 'text-4xl sm:text-5xl',
  medium: 'text-3xl sm:text-4xl',
  hard: 'text-2xl sm:text-3xl',
  expert: 'text-xl sm:text-2xl',
}

function getLocale(lang: string): SupportedLocale {
  if (lang === 'en-US' || lang === 'ja-JP') return lang
  return 'zh-CN'
}

export default function MemoryMatchGame() {
  const { language } = useI18n()
  const locale = getLocale(language)
  const copy = COPY[locale]

  const [difficulty, setDifficulty] = useState<MemoryDifficultyId>('medium')
  const [theme, setTheme] = useState<MemoryThemeId>('emoji')
  const [game, setGame] = useState<MemoryGameState>(() => createGame('medium', 'emoji'))
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)

  const startedAtRef = useRef<number | null>(null)
  const flipBackTimerRef = useRef<number | null>(null)

  const clearFlipBackTimer = useCallback(() => {
    if (flipBackTimerRef.current !== null) {
      window.clearTimeout(flipBackTimerRef.current)
      flipBackTimerRef.current = null
    }
  }, [])

  const startNewGame = useCallback(
    (nextDifficulty: MemoryDifficultyId, nextTheme: MemoryThemeId) => {
      clearFlipBackTimer()
      startedAtRef.current = null
      setElapsedSeconds(0)
      setDifficulty(nextDifficulty)
      setTheme(nextTheme)
      setGame(createGame(nextDifficulty, nextTheme))
    },
    [clearFlipBackTimer]
  )

  useEffect(() => {
    return () => {
      clearFlipBackTimer()
    }
  }, [clearFlipBackTimer])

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

  const handleCardClick = useCallback(
    (cardIndex: number) => {
      setGame((prev) => {
        const result = flipCard(prev, cardIndex)
        if (!result.changed) return prev

        if (prev.status === 'ready' && result.state.status === 'playing') {
          startedAtRef.current = Date.now()
          setElapsedSeconds(0)
        }

        if (result.outcome === 'won' && startedAtRef.current !== null) {
          setElapsedSeconds(getElapsedSeconds(startedAtRef.current, Date.now()))
        }

        if (result.outcome === 'mismatched') {
          clearFlipBackTimer()
          flipBackTimerRef.current = window.setTimeout(() => {
            flipBackTimerRef.current = null
            setGame((curr) => {
              const resolved = resolveMismatch(curr)
              return resolved.changed ? resolved.state : curr
            })
          }, MISMATCH_FLIP_BACK_MS)
        }

        return result.state
      })
    },
    [clearFlipBackTimer]
  )

  const progress = getProgressPercent(game)
  const accuracy = getAccuracyPercent(game.moves, game.matches)
  const rating = getMoveRating(game.moves, game.totalPairs)
  const formattedTime = formatElapsedTime(elapsedSeconds)
  const currentSpec = DIFFICULTY_SPECS[difficulty]

  const statusText =
    game.status === 'won'
      ? copy.statusWon
      : game.locked
        ? copy.statusChecking
        : game.status === 'playing'
          ? copy.statusPlaying
          : copy.statusReady

  const getCardAriaLabel = (card: MemoryCard): string => {
    const pos = card.index + 1
    if (card.isMatched) return copy.cardMatchedAria(pos, card.value)
    if (card.isFlipped) return copy.cardFlippedAria(pos, card.value)
    return copy.cardHiddenAria(pos)
  }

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
                      onClick={() => startNewGame(difficulty, id)}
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

          {/* Stats bar */}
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
                  {game.matches} / {game.totalPairs}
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
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Target className="w-3.5 h-3.5" />
                  <span>{copy.accuracyLabel}</span>
                </div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {accuracy}%
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startNewGame(difficulty, theme)}
              className="btn-primary shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{copy.restartBtn}</span>
            </button>
          </div>

          {/* Progress & status */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
              <span>{statusText}</span>
              <span className="font-mono tabular-nums">
                {copy.progressLabel(game.matches, game.totalPairs, progress)}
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
                  <span className="inline-flex items-center gap-0.5" aria-label={copy.ratingLabel(rating)}>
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
                  {copy.winDesc(formattedTime, game.moves, accuracy)}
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
        <div className="card p-4 sm:p-6">
          <div
            role="grid"
            aria-label={copy.boardAria(currentSpec.rows, currentSpec.cols, currentSpec.pairs)}
            className={`grid gap-2.5 sm:gap-3 mx-auto w-full ${GRID_CLASS_BY_DIFFICULTY[difficulty]}`}
          >
            {game.cards.map((card) => {
              const revealed = card.isFlipped || card.isMatched
              const isSymbolTheme = theme === 'symbols' || theme === 'numbers'
              return (
                <button
                  key={`${difficulty}-${theme}-${card.index}`}
                  type="button"
                  onClick={() => handleCardClick(card.index)}
                  aria-label={getCardAriaLabel(card)}
                  aria-pressed={revealed}
                  disabled={card.isMatched}
                  className="group relative aspect-square w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/60 disabled:cursor-default select-none"
                  style={{ perspective: '900px' }}
                >
                  <div
                    className="relative w-full h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    }}
                  >
                    {/* Back face */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl border-2 border-brand-200 dark:border-brand-800/80 bg-gradient-to-br from-brand-500 to-brand-700 dark:from-brand-600 dark:to-brand-900 shadow-sm flex items-center justify-center group-hover:from-brand-400 group-hover:to-brand-600 transition-colors"
                      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                    >
                      <span className="text-white/80 font-bold text-xl sm:text-2xl">?</span>
                    </div>

                    {/* Front face */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 rounded-xl border-2 shadow-sm flex items-center justify-center transition-colors ${
                        card.isMatched
                          ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-200'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                      }`}
                      style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                    >
                      <span
                        className={`leading-none ${VALUE_SIZE_BY_DIFFICULTY[difficulty]} ${
                          isSymbolTheme ? 'font-bold font-mono' : ''
                        }`}
                      >
                        {card.value}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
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
