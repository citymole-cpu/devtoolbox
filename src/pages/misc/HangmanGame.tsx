import { useState, useEffect, useCallback } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Trophy,
  Frown,
  Lightbulb,
  Eye,
  EyeOff,
  Trash2,
  Info,
  Sparkles,
  Keyboard,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  SUPPORTED_CATEGORY_FILTERS,
  SUPPORTED_DIFFICULTY_FILTERS,
  applyGuess,
  applyScore,
  createEmptyScores,
  createInitialState,
  getHangmanStage,
  getMaskedWord,
  getRemainingAttempts,
  getWrongLetters,
  normalizeLetter,
  type CategoryFilter,
  type Difficulty,
  type DifficultyFilter,
  type GameState,
  type ScoreBoard,
  type SupportedLocale,
  type WordCategory,
} from '../../lib/hangman'

interface HangmanCopy {
  privacyBadge: string
  privacyNote: string
  categoryLabel: string
  categories: Record<CategoryFilter, string>
  difficultyLabel: string
  difficulties: Record<DifficultyFilter, string>
  hintTitle: string
  showHint: string
  hideHint: string
  hintHiddenText: string
  remainingLabel: (remaining: number, max: number) => string
  wrongLettersLabel: string
  noWrongLetters: string
  wordLengthLabel: (n: number) => string
  statusPlaying: string
  statusWon: string
  statusLost: (word: string) => string
  newWordBtn: string
  playAgainBtn: string
  keyboardHint: string
  statsTitle: string
  resetStatsBtn: string
  winsLabel: string
  lossesLabel: string
  streakLabel: string
  bestStreakLabel: string
  howToTitle: string
  howToItems: string[]
  gallowsAria: (stage: number, max: number) => string
  keyAria: (letter: string, state: 'unused' | 'hit' | 'miss') => string
  wordMeta: (category: string, difficulty: string) => string
  enterNextTip: string
}

const COPY: Record<SupportedLocale, HangmanCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '词库选题与猜词判定完全在浏览器本地执行，零网络请求。胜负与连胜统计仅保存在当前页面内存中，不写入 localStorage，刷新即重置。',
    categoryLabel: '单词分类',
    categories: {
      all: '全部',
      programming: '编程技术',
      animals: '动物',
      food: '美食',
      science: '科学',
      travel: '旅行',
    },
    difficultyLabel: '难度等级',
    difficulties: {
      all: '全部',
      easy: '简单',
      medium: '中等',
      hard: '困难',
    },
    hintTitle: '词语提示',
    showHint: '显示提示',
    hideHint: '隐藏提示',
    hintHiddenText: '提示已隐藏，点击右上角可随时查看',
    remainingLabel: (remaining, max) => `剩余机会 ${remaining} / ${max}`,
    wrongLettersLabel: '已猜错字母',
    noWrongLetters: '暂无',
    wordLengthLabel: (n) => `共 ${n} 个字母`,
    statusPlaying: '点击下方字母或直接敲击键盘猜词',
    statusWon: '恭喜！你猜出了正确答案！',
    statusLost: (word) => `挑战失败，正确答案是：${word}`,
    newWordBtn: '换一个词',
    playAgainBtn: '再猜一局',
    keyboardHint: '支持实体键盘 A–Z',
    statsTitle: '本页战绩统计',
    resetStatsBtn: '清零统计',
    winsLabel: '胜局',
    lossesLabel: '败局',
    streakLabel: '当前连胜',
    bestStreakLabel: '最高连胜',
    howToTitle: '玩法说明',
    howToItems: [
      '根据分类与提示猜出隐藏的英文单词，每局最多允许猜错 6 个字母。',
      '可点击屏幕上的 A–Z 字母按键，也可以直接使用物理键盘输入字母（本局结束后按 Enter 可快速开启下一局）。',
      '每次猜中会一次性揭示该字母在单词中的所有位置；重复点击或输入已猜过的字母不会扣除机会。',
      '所有词库与统计均在浏览器内存中运行，无任何网络请求与本地存储。',
    ],
    gallowsAria: (stage, max) => `猜词进度图形：已错 ${stage} / ${max}`,
    keyAria: (letter, state) =>
      state === 'hit'
        ? `字母 ${letter}，已猜中`
        : state === 'miss'
        ? `字母 ${letter}，已猜错`
        : `猜测字母 ${letter}`,
    wordMeta: (category, difficulty) => `${category} · ${difficulty}`,
    enterNextTip: '按 Enter 开始下一局',
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'Word selection and game logic run locally in your browser with zero network requests. Win/loss streaks live only in page memory (no localStorage) and reset on refresh.',
    categoryLabel: 'Category',
    categories: {
      all: 'All',
      programming: 'Tech',
      animals: 'Animals',
      food: 'Food',
      science: 'Science',
      travel: 'Travel',
    },
    difficultyLabel: 'Difficulty',
    difficulties: {
      all: 'All',
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    hintTitle: 'Clue',
    showHint: 'Show Hint',
    hideHint: 'Hide Hint',
    hintHiddenText: 'Hint hidden — click Show Hint anytime',
    remainingLabel: (remaining, max) => `${remaining} / ${max} tries left`,
    wrongLettersLabel: 'Wrong Letters',
    noWrongLetters: 'None yet',
    wordLengthLabel: (n) => `${n} letters`,
    statusPlaying: 'Click a letter or type on your keyboard',
    statusWon: 'Awesome! You guessed the word!',
    statusLost: (word) => `Out of tries — the word was ${word}`,
    newWordBtn: 'New Word',
    playAgainBtn: 'Play Again',
    keyboardHint: 'Physical keyboard A–Z supported',
    statsTitle: 'Session Stats',
    resetStatsBtn: 'Reset',
    winsLabel: 'Wins',
    lossesLabel: 'Losses',
    streakLabel: 'Streak',
    bestStreakLabel: 'Best',
    howToTitle: 'How to Play',
    howToItems: [
      'Use the clue and category to guess the hidden English word before making 6 wrong guesses.',
      'Click the on-screen A–Z keys or type directly on your physical keyboard. Press Enter after a round ends to start the next word.',
      'Each correct guess reveals every occurrence of that letter; duplicate guesses are safely ignored with no penalty.',
      'Everything stays in page memory with zero network calls and zero localStorage persistence.',
    ],
    gallowsAria: (stage, max) => `Hangman progress figure: ${stage} of ${max} wrong guesses`,
    keyAria: (letter, state) =>
      state === 'hit'
        ? `Letter ${letter}, correct`
        : state === 'miss'
        ? `Letter ${letter}, wrong`
        : `Guess letter ${letter}`,
    wordMeta: (category, difficulty) => `${category} · ${difficulty}`,
    enterNextTip: 'Press Enter for next word',
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 通信・保存なし',
    privacyNote:
      '単語選択と判定はすべてブラウザ内で完結し、通信は一切発生しません。戦績は現在のページ内メモリのみで保持され、localStorage には保存されません。',
    categoryLabel: 'カテゴリ',
    categories: {
      all: 'すべて',
      programming: 'IT・開発',
      animals: '動物',
      food: '食べ物',
      science: '科学',
      travel: '旅行',
    },
    difficultyLabel: '難易度',
    difficulties: {
      all: 'すべて',
      easy: 'かんたん',
      medium: 'ふつう',
      hard: 'むずかしい',
    },
    hintTitle: 'ヒント',
    showHint: 'ヒント表示',
    hideHint: 'ヒント非表示',
    hintHiddenText: 'ヒントは非表示です。いつでも再表示できます',
    remainingLabel: (remaining, max) => `残り ${remaining} / ${max} 回`,
    wrongLettersLabel: '外れた文字',
    noWrongLetters: 'なし',
    wordLengthLabel: (n) => `全 ${n} 文字`,
    statusPlaying: '下のボタンまたはキーボードで文字を入力',
    statusWon: '正解！見事に単語を当てました！',
    statusLost: (word) => `残念！正解は ${word} でした`,
    newWordBtn: '別の単語へ',
    playAgainBtn: 'もう一問',
    keyboardHint: 'キーボード A–Z 対応',
    statsTitle: 'このページの戦績',
    resetStatsBtn: 'リセット',
    winsLabel: '勝ち',
    lossesLabel: '負け',
    streakLabel: '連勝',
    bestStreakLabel: '最高連勝',
    howToTitle: '遊び方',
    howToItems: [
      'ヒントを手がかりに、6 回間違える前に隠された英単語を当てましょう。',
      '画面の A–Z キーまたは物理キーボードで入力できます。決着後は Enter キーですぐ次の問題へ進めます。',
      '正解した文字は単語内の該当箇所すべてに表示されます。すでに入力した文字を再度選んでもミスにはなりません。',
      '通信・アップロード・localStorage 保存は一切行いません。',
    ],
    gallowsAria: (stage, max) => `ハングマン進捗図：ミス ${stage} / ${max}`,
    keyAria: (letter, state) =>
      state === 'hit'
        ? `文字 ${letter}、正解`
        : state === 'miss'
        ? `文字 ${letter}、不正解`
        : `文字 ${letter} を推測`,
    wordMeta: (category, difficulty) => `${category} · ${difficulty}`,
    enterNextTip: 'Enter で次の問題へ',
  },
}

const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

function HangmanSvg({
  stage,
  maxWrong,
  status,
  ariaLabel,
}: {
  stage: number
  maxWrong: number
  status: 'playing' | 'won' | 'lost'
  ariaLabel: string
}) {
  const figureStroke =
    status === 'lost'
      ? 'stroke-rose-600 dark:stroke-rose-400'
      : status === 'won'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : 'stroke-slate-700 dark:stroke-slate-200'

  return (
    <svg
      viewBox="0 0 220 220"
      role="img"
      aria-label={ariaLabel}
      data-stage={stage}
      data-max={maxWrong}
      className="w-full max-w-[220px] h-auto select-none"
    >
      {/* Subtle circular backdrop */}
      <circle
        cx="126"
        cy="108"
        r="76"
        className={
          status === 'won'
            ? 'fill-emerald-50/90 dark:fill-emerald-950/30'
            : status === 'lost'
            ? 'fill-rose-50/90 dark:fill-rose-950/30'
            : 'fill-gray-100/70 dark:fill-gray-800/50'
        }
      />

      {/* Gallows frame */}
      <g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-slate-500 dark:stroke-slate-400"
        strokeWidth="6"
      >
        {/* Base */}
        <line x1="26" y1="198" x2="122" y2="198" />
        {/* Vertical post */}
        <line x1="62" y1="198" x2="62" y2="28" />
        {/* Top beam */}
        <line x1="62" y1="28" x2="144" y2="28" />
        {/* Brace */}
        <line x1="62" y1="62" x2="96" y2="28" strokeWidth="4.5" />
        {/* Rope */}
        <line x1="144" y1="28" x2="144" y2="54" strokeWidth="3.5" className="stroke-amber-600 dark:stroke-amber-400" />
      </g>

      {/* Figure parts (stages 1..6) */}
      <g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5"
        className={figureStroke}
      >
        {/* 1: Head */}
        {stage >= 1 && (
          <circle
            cx="144"
            cy="72"
            r="18"
            className="transition-opacity duration-200"
          />
        )}

        {/* Facial details */}
        {stage >= 1 && status === 'lost' && (
          <g strokeWidth="2.4">
            <line x1="136" y1="66" x2="141" y2="71" />
            <line x1="141" y1="66" x2="136" y2="71" />
            <line x1="147" y1="66" x2="152" y2="71" />
            <line x1="152" y1="66" x2="147" y2="71" />
            <path d="M137 82 Q144 76 151 82" />
          </g>
        )}
        {stage >= 1 && status === 'won' && (
          <g strokeWidth="2.4">
            <circle cx="138" cy="69" r="1.6" className="fill-emerald-600 dark:fill-emerald-400 stroke-none" />
            <circle cx="150" cy="69" r="1.6" className="fill-emerald-600 dark:fill-emerald-400 stroke-none" />
            <path d="M137 77 Q144 84 151 77" />
          </g>
        )}
        {stage >= 1 && status === 'playing' && (
          <g strokeWidth="2">
            <circle cx="138" cy="69" r="1.5" className="fill-slate-700 dark:fill-slate-200 stroke-none" />
            <circle cx="150" cy="69" r="1.5" className="fill-slate-700 dark:fill-slate-200 stroke-none" />
            <line x1="139" y1="79" x2="149" y2="79" />
          </g>
        )}

        {/* 2: Body */}
        {stage >= 2 && <line x1="144" y1="90" x2="144" y2="140" />}

        {/* 3: Left arm */}
        {stage >= 3 && <line x1="144" y1="103" x2="120" y2="126" />}

        {/* 4: Right arm */}
        {stage >= 4 && <line x1="144" y1="103" x2="168" y2="126" />}

        {/* 5: Left leg */}
        {stage >= 5 && <line x1="144" y1="140" x2="123" y2="174" />}

        {/* 6: Right leg */}
        {stage >= 6 && <line x1="144" y1="140" x2="165" y2="174" />}
      </g>
    </svg>
  )
}

export default function HangmanGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[locale]

  const [session, setSession] = useState<{ game: GameState; scores: ScoreBoard }>(() => ({
    game: createInitialState(),
    scores: createEmptyScores(),
  }))
  const { game, scores } = session

  const startNewRound = useCallback(
    (overrides?: {
      categoryFilter?: CategoryFilter
      difficultyFilter?: DifficultyFilter
      resetScores?: boolean
    }) => {
      setSession((prev) => {
        const categoryFilter = overrides?.categoryFilter ?? prev.game.categoryFilter
        const difficultyFilter = overrides?.difficultyFilter ?? prev.game.difficultyFilter
        return {
          game: createInitialState({
            categoryFilter,
            difficultyFilter,
            hintVisible: prev.game.hintVisible,
            excludeWord: prev.game.word,
          }),
          scores: overrides?.resetScores ? createEmptyScores() : prev.scores,
        }
      })
    },
    []
  )

  const handleGuess = useCallback((letter: string) => {
    setSession((prev) => {
      const result = applyGuess(prev.game, letter)
      if (!result.valid) return prev
      const nextScores =
        result.state.status !== 'playing'
          ? applyScore(prev.scores, result.state.status)
          : prev.scores
      return { game: result.state, scores: nextScores }
    })
  }, [])

  const toggleHint = () => {
    setSession((prev) => ({
      ...prev,
      game: { ...prev.game, hintVisible: !prev.game.hintVisible },
    }))
  }

  // Physical keyboard support (A-Z to guess, Enter to start next word after round ends)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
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

      if (e.key === 'Enter' && game.status !== 'playing') {
        e.preventDefault()
        startNewRound()
        return
      }

      const normalized = normalizeLetter(e.key)
      if (normalized) {
        handleGuess(normalized)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game.status, handleGuess, startNewRound])

  const masked = getMaskedWord(game.word, game.guessedLetters)
  const wrongLetters = getWrongLetters(game.word, game.guessedLetters)
  const remaining = getRemainingAttempts(game)
  const stage = getHangmanStage(game.wrongCount, game.maxWrong)

  const wordCategoryLabel = c.categories[game.category as WordCategory]
  const wordDifficultyLabel = c.difficulties[game.difficulty as Difficulty]

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full">
        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="leading-relaxed">
            <span className="font-semibold mr-2">{c.privacyBadge}</span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90">{c.privacyNote}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
          {/* Main Game Area */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
            {/* Top Status & Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  game.status === 'won'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                    : game.status === 'lost'
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                    : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                }`}
              >
                {game.status === 'won' ? (
                  <>
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>{c.statusWon}</span>
                  </>
                ) : game.status === 'lost' ? (
                  <>
                    <Frown className="w-4 h-4 shrink-0" />
                    <span>{c.statusLost(game.word)}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{c.statusPlaying}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => startNewRound()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{game.status === 'playing' ? c.newWordBtn : c.playAgainBtn}</span>
              </button>
            </div>

            {/* Gallows + Hint & Progress */}
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-5 items-center">
              <div className="flex flex-col items-center justify-center rounded-2xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-200/80 dark:border-gray-800 p-3">
                <HangmanSvg
                  stage={stage}
                  maxWrong={game.maxWrong}
                  status={game.status}
                  ariaLabel={c.gallowsAria(game.wrongCount, game.maxWrong)}
                />
                {/* Discrete attempt dots */}
                <div className="flex items-center gap-1.5 mt-1" aria-hidden="true">
                  {Array.from({ length: game.maxWrong }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-3 h-3 rounded-full transition-colors ${
                        i < game.wrongCount
                          ? 'bg-rose-500 dark:bg-rose-400'
                          : 'bg-emerald-400/80 dark:bg-emerald-500/70'
                      }`}
                    />
                  ))}
                </div>
                <span className="mt-2 text-xs font-medium text-gray-600 dark:text-gray-300 tabular-nums">
                  {c.remainingLabel(remaining, game.maxWrong)}
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {/* Word metadata badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/60">
                    {c.wordMeta(wordCategoryLabel, wordDifficultyLabel)}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                    {c.wordLengthLabel(game.word.length)}
                  </span>
                </div>

                {/* Hint Box */}
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      <Lightbulb className="w-3.5 h-3.5" />
                      {c.hintTitle}
                    </span>
                    <button
                      type="button"
                      onClick={toggleHint}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-100 transition-colors"
                    >
                      {game.hintVisible ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>{c.hideHint}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>{c.showHint}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                    {game.hintVisible ? game.hints[locale] : c.hintHiddenText}
                  </p>
                </div>

                {/* Wrong Letters Chips */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {c.wrongLettersLabel}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 min-h-[28px]">
                    {wrongLetters.length === 0 ? (
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {c.noWrongLetters}
                      </span>
                    ) : (
                      wrongLetters.map((letter) => (
                        <span
                          key={letter}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 line-through"
                        >
                          {letter}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Word Display Slots */}
            <div
              className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 py-4 px-3 rounded-2xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-200/80 dark:border-gray-800"
              aria-label="Word slots"
            >
              {game.word.split('').map((actualLetter, idx) => {
                const revealed = masked[idx] !== '_'
                const revealOnLoss = !revealed && game.status === 'lost'
                return (
                  <span
                    key={`${idx}-${actualLetter}`}
                    className={`flex items-center justify-center w-9 h-11 sm:w-11 sm:h-13 rounded-xl border-b-4 font-mono text-xl sm:text-2xl font-bold select-none transition-all duration-150 ${
                      revealed
                        ? 'bg-white dark:bg-gray-900 border-emerald-500 text-gray-900 dark:text-white shadow-sm'
                        : revealOnLoss
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-600 dark:text-rose-300'
                        : 'bg-white/60 dark:bg-gray-900/50 border-gray-300 dark:border-gray-600 text-transparent'
                    }`}
                  >
                    {revealed ? actualLetter : revealOnLoss ? actualLetter : '_'}
                  </span>
                )
              })}
            </div>

            {/* On-screen Keyboard */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
                <span className="inline-flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5" />
                  {c.keyboardHint}
                </span>
                {game.status !== 'playing' && (
                  <span className="font-medium text-brand-600 dark:text-brand-400">
                    {c.enterNextTip}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                {KEYBOARD_ROWS.map((row, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="flex items-center justify-center gap-1 sm:gap-1.5 w-full"
                  >
                    {row.map((letter) => {
                      const guessed = game.guessedLetters.includes(letter)
                      const isHit = guessed && game.word.includes(letter)
                      const isMiss = guessed && !game.word.includes(letter)
                      const keyState: 'unused' | 'hit' | 'miss' = isHit
                        ? 'hit'
                        : isMiss
                        ? 'miss'
                        : 'unused'
                      const disabled = guessed || game.status !== 'playing'

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={disabled}
                          aria-label={c.keyAria(letter, keyState)}
                          onClick={() => handleGuess(letter)}
                          className={`flex-1 max-w-[44px] h-10 sm:h-11 rounded-xl text-sm sm:text-base font-bold font-mono border transition-all duration-100 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                            isHit
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 cursor-default'
                              : isMiss
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-400 dark:text-rose-500 opacity-65 line-through cursor-default'
                              : game.status !== 'playing'
                              ? 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-800 text-gray-400 dark:text-gray-600 cursor-default'
                              : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:border-brand-400 dark:hover:border-brand-500 active:scale-95 cursor-pointer shadow-sm'
                          }`}
                        >
                          {letter}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side Panel: Stats & Filters */}
          <div className="flex flex-col gap-4">
            {/* Session Stats */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {c.statsTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => startNewRound({ resetScores: true })}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{c.resetStatsBtn}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 py-2.5 px-2">
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {c.winsLabel}
                  </span>
                  <span className="text-2xl font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-0.5">
                    {scores.wins}
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/60 py-2.5 px-2">
                  <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
                    {c.lossesLabel}
                  </span>
                  <span className="text-2xl font-bold text-rose-800 dark:text-rose-200 tabular-nums mt-0.5">
                    {scores.losses}
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 py-2.5 px-2">
                  <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                    {c.streakLabel}
                  </span>
                  <span className="text-xl font-bold text-blue-800 dark:text-blue-200 tabular-nums mt-0.5">
                    {scores.streak}
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 py-2.5 px-2">
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    {c.bestStreakLabel}
                  </span>
                  <span className="text-xl font-bold text-amber-800 dark:text-amber-200 tabular-nums mt-0.5">
                    {scores.bestStreak}
                  </span>
                </div>
              </div>
            </div>

            {/* Settings Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
              {/* Category filter */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {c.categoryLabel}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUPPORTED_CATEGORY_FILTERS.map((cat) => {
                    const active = game.categoryFilter === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          if (cat !== game.categoryFilter) {
                            startNewRound({ categoryFilter: cat })
                          }
                        }}
                        className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                        }`}
                      >
                        {c.categories[cat]}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Difficulty filter */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {c.difficultyLabel}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUPPORTED_DIFFICULTY_FILTERS.map((diff) => {
                    const active = game.difficultyFilter === diff
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          if (diff !== game.difficultyFilter) {
                            startNewRound({ difficultyFilter: diff })
                          }
                        }}
                        className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                        }`}
                      >
                        {c.difficulties[diff]}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* How to Play */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{c.howToTitle}</span>
          </h2>
          <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400 list-disc pl-5">
            {c.howToItems.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
