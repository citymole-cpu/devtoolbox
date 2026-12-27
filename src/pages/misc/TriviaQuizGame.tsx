import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  ShieldCheck,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Flame,
  Trophy,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  SkipForward,
  Scissors,
  ArrowRight,
  BookOpen,
  Landmark,
  Globe,
  Atom,
  Coffee,
  Layers,
  Info,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BASE_SCORE,
  DEFAULT_CONFIG,
  FIXED_TICK_MS,
  MAX_SPEED_BONUS,
  MAX_STREAK_BONUS_LEVEL,
  QUESTION_BANK,
  QUESTION_COUNT_OPTIONS,
  QUIZ_CATEGORIES,
  STREAK_STEP_BONUS,
  TIME_LIMIT_OPTIONS,
  buildSummary,
  createIdleState,
  getCurrentQuestion,
  nextQuestion,
  startGame,
  stepFixedTicks,
  submitAnswer,
  useFiftyFifty,
  useSkip,
  type AnswerOutcome,
  type QuizCategory,
  type QuizCategoryFilter,
  type QuizConfig,
  type QuizDifficulty,
  type QuizGameState,
  type QuizRating,
} from '../../lib/triviaQuizGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

interface TriviaCopy {
  privacyBadge: string
  privacyNote: string
  languageNotice: string | null
  setupTitle: string
  categoryLabel: string
  categoryNames: Record<QuizCategoryFilter, string>
  questionCountLabel: string
  questionsUnit: (n: number) => string
  timeLimitLabel: string
  secondsUnit: (n: number) => string
  startBtn: string
  rulesTitle: string
  ruleBase: (base: number) => string
  ruleSpeed: (max: number) => string
  ruleStreak: (step: number, maxLevel: number) => string
  ruleLifelines: string
  bankInfo: (total: number) => string
  sessionBestLabel: string
  difficultyNames: Record<QuizDifficulty, string>
  backToSetupBtn: string
  progressLabel: (current: number, total: number) => string
  scoreLabel: string
  streakLabel: (n: number) => string
  fiftyFiftyBtn: string
  skipBtn: string
  remainingCount: (n: number) => string
  lifelineUsed: string
  outcomeLabels: Record<AnswerOutcome, string>
  scoreBreakdown: (base: number, speed: number, streak: number, total: number) => string
  explanationLabel: string
  nextBtn: string
  viewResultsBtn: string
  keyboardHint: string
  resultTitle: string
  ratingMessages: Record<QuizRating, string>
  accuracyLabel: string
  maxStreakLabel: string
  avgTimeLabel: string
  secondsShort: (sec: string) => string
  categoryBreakdownTitle: string
  playAgainBtn: string
  changeSettingsBtn: string
  reviewTitle: string
  yourAnswerLabel: string
  correctAnswerLabel: string
  noAnswerLabel: string
  pointsEarnedLabel: (pts: number) => string
  fiftyFiftyTag: string
  timeoutShort: string
  skippedShort: string
  reviewFilterAll: string
  reviewFilterWrong: string
  noReviewMatches: string
}

const COPY: Record<SupportedLocale, TriviaCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行',
    privacyNote: '零网络请求 · 不上传答案 · 不写入 localStorage（最佳成绩仅保留于当前页面内存）',
    languageNotice: null,
    setupTitle: '配置你的知识问答',
    categoryLabel: '题目分类',
    categoryNames: {
      all: '全部综合',
      history: '历史',
      geography: '地理',
      science: '科学',
      daily: '生活常识',
    },
    questionCountLabel: '题目数量',
    questionsUnit: (n) => `${n} 题`,
    timeLimitLabel: '每题限时',
    secondsUnit: (n) => `${n} 秒`,
    startBtn: '开始答题',
    rulesTitle: '计分与道具规则',
    ruleBase: (base) => `基础分：每答对 1 题得 ${base} 分`,
    ruleSpeed: (max) => `速度加成：按剩余时间比例最高 +${max} 分`,
    ruleStreak: (step, maxLevel) => `连对奖励：从第 2 题连对起每级 +${step} 分（最高 +${step * maxLevel} 分）`,
    ruleLifelines: '每局道具：五五开（排除 2 个错误项）×1、跳过（不计错但中断连对）×1',
    bankInfo: (total) => `内置原创常识题库共 ${total} 题（四类各 20 题），每局随机不重复抽题并打乱选项顺序。`,
    sessionBestLabel: '本页最高分',
    difficultyNames: {
      easy: '基础',
      medium: '进阶',
      hard: '挑战',
    },
    backToSetupBtn: '更换设置',
    progressLabel: (current, total) => `第 ${current} / ${total} 题`,
    scoreLabel: '当前得分',
    streakLabel: (n) => `连对 ${n}`,
    fiftyFiftyBtn: '五五开',
    skipBtn: '跳过本题',
    remainingCount: (n) => `剩 ${n}`,
    lifelineUsed: '已用',
    outcomeLabels: {
      correct: '回答正确！',
      wrong: '回答错误',
      timeout: '答题超时',
      skipped: '已跳过本题',
    },
    scoreBreakdown: (base, speed, streak, total) =>
      `+${total} 分（基础 ${base} + 速度 ${speed} + 连对 ${streak}）`,
    explanationLabel: '答案解析',
    nextBtn: '下一题',
    viewResultsBtn: '查看结算',
    keyboardHint: '快捷键：1–4 / A–D 作答 · F 五五开 · S 跳过 · Enter / Space 下一题',
    resultTitle: '本局答题结算',
    ratingMessages: {
      S: '博学多才，表现惊艳！',
      A: '知识面很扎实，继续保持！',
      B: '发挥不错，再冲一波更高分吧！',
      C: '稳步积累中，看看解析再来一局！',
      D: '权当热身，换个分类或重开试试吧！',
    },
    accuracyLabel: '正确率',
    maxStreakLabel: '最高连对',
    avgTimeLabel: '平均用时',
    secondsShort: (sec) => `${sec} 秒`,
    categoryBreakdownTitle: '分类正确率',
    playAgainBtn: '再来一局',
    changeSettingsBtn: '重新设置',
    reviewTitle: '逐题回顾',
    yourAnswerLabel: '你的选择',
    correctAnswerLabel: '正确答案',
    noAnswerLabel: '未作答',
    pointsEarnedLabel: (pts) => `+${pts} 分`,
    fiftyFiftyTag: '用了五五开',
    timeoutShort: '超时',
    skippedShort: '跳过',
    reviewFilterAll: '全部题目',
    reviewFilterWrong: '仅看错题/未答对',
    noReviewMatches: '太棒了，本局没有答错或跳过的题目！',
  },
  'en-US': {
    privacyBadge: '100% Local',
    privacyNote: 'Zero network requests · No uploads · No localStorage (session best stays in memory only)',
    languageNotice:
      'Note: The UI is fully in English, while the built-in 80-question bank and explanations are currently in Simplified Chinese.',
    setupTitle: 'Configure Your Quiz',
    categoryLabel: 'Category',
    categoryNames: {
      all: 'All Topics',
      history: 'History',
      geography: 'Geography',
      science: 'Science',
      daily: 'Daily Life',
    },
    questionCountLabel: 'Questions',
    questionsUnit: (n) => `${n} Qs`,
    timeLimitLabel: 'Time per Question',
    secondsUnit: (n) => `${n}s`,
    startBtn: 'Start Quiz',
    rulesTitle: 'Scoring & Lifelines',
    ruleBase: (base) => `Base score: +${base} pts per correct answer`,
    ruleSpeed: (max) => `Speed bonus: up to +${max} pts based on time remaining`,
    ruleStreak: (step, maxLevel) => `Streak bonus: +${step} pts per consecutive hit from #2 (max +${step * maxLevel} pts)`,
    ruleLifelines: 'Lifelines per round: 50/50 (remove 2 wrong options) ×1, Skip (0 pts, resets streak) ×1',
    bankInfo: (total) => `${total} built-in original questions (20 per category), sampled without duplicates with shuffled options.`,
    sessionBestLabel: 'Session Best',
    difficultyNames: {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    backToSetupBtn: 'Settings',
    progressLabel: (current, total) => `Q ${current} / ${total}`,
    scoreLabel: 'Score',
    streakLabel: (n) => `Streak ${n}`,
    fiftyFiftyBtn: '50/50',
    skipBtn: 'Skip',
    remainingCount: (n) => `${n} left`,
    lifelineUsed: 'Used',
    outcomeLabels: {
      correct: 'Correct!',
      wrong: 'Incorrect',
      timeout: 'Time Up',
      skipped: 'Skipped',
    },
    scoreBreakdown: (base, speed, streak, total) =>
      `+${total} pts (Base ${base} + Speed ${speed} + Streak ${streak})`,
    explanationLabel: 'Explanation',
    nextBtn: 'Next Question',
    viewResultsBtn: 'View Results',
    keyboardHint: 'Keys: 1–4 / A–D Answer · F 50/50 · S Skip · Enter / Space Next',
    resultTitle: 'Quiz Complete',
    ratingMessages: {
      S: 'Outstanding mastery across the board!',
      A: 'Sharp recall — great performance!',
      B: 'Solid run! Push for an A or S next!',
      C: 'Good progress — check the review and try again!',
      D: 'Nice warm-up — take another shot!',
    },
    accuracyLabel: 'Accuracy',
    maxStreakLabel: 'Max Streak',
    avgTimeLabel: 'Avg Time',
    secondsShort: (sec) => `${sec}s`,
    categoryBreakdownTitle: 'Category Breakdown',
    playAgainBtn: 'Play Again',
    changeSettingsBtn: 'Change Settings',
    reviewTitle: 'Question Review',
    yourAnswerLabel: 'Your answer',
    correctAnswerLabel: 'Correct answer',
    noAnswerLabel: 'No answer',
    pointsEarnedLabel: (pts) => `+${pts} pts`,
    fiftyFiftyTag: '50/50 used',
    timeoutShort: 'Timeout',
    skippedShort: 'Skipped',
    reviewFilterAll: 'All Questions',
    reviewFilterWrong: 'Missed / Skipped Only',
    noReviewMatches: 'Perfect round — no missed or skipped questions!',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作',
    privacyNote: '通信ゼロ・送信なし・localStorage 不使用（最高スコアはこのページのメモリ内のみ）',
    languageNotice:
      '補足：画面 UI は日本語に対応していますが、内蔵の 80 問の問題文と解説は現在中国語（簡体字）のみとなっています。',
    setupTitle: 'クイズ設定',
    categoryLabel: 'カテゴリ',
    categoryNames: {
      all: 'オールジャンル',
      history: '歴史',
      geography: '地理',
      science: '科学',
      daily: '生活の知恵',
    },
    questionCountLabel: '問題数',
    questionsUnit: (n) => `${n} 問`,
    timeLimitLabel: '1問の制限時間',
    secondsUnit: (n) => `${n} 秒`,
    startBtn: 'スタート',
    rulesTitle: 'スコア・ライフライン',
    ruleBase: (base) => `基本点：正解ごとに +${base} 点`,
    ruleSpeed: (max) => `スピードボーナス：残り時間に応じて最大 +${max} 点`,
    ruleStreak: (step, maxLevel) => `連続正解ボーナス：2連続以降 +${step} 点ずつ（最大 +${step * maxLevel} 点）`,
    ruleLifelines: 'ライフライン（各1回）：50/50（誤答2つ消去）、スキップ（誤答扱いなし・連続記録リセット）',
    bankInfo: (total) => `内蔵オリジナル問題 ${total} 問（各カテゴリ 20 問）。重複なしでランダム出題し、選択肢もシャッフルします。`,
    sessionBestLabel: 'ページ内最高点',
    difficultyNames: {
      easy: '基礎',
      medium: '応用',
      hard: '難問',
    },
    backToSetupBtn: '設定に戻る',
    progressLabel: (current, total) => `第 ${current} / ${total} 問`,
    scoreLabel: 'スコア',
    streakLabel: (n) => `${n} 連続`,
    fiftyFiftyBtn: '50/50',
    skipBtn: 'スキップ',
    remainingCount: (n) => `残 ${n}`,
    lifelineUsed: '使用済',
    outcomeLabels: {
      correct: '正解！',
      wrong: '不正解',
      timeout: '時間切れ',
      skipped: 'スキップ',
    },
    scoreBreakdown: (base, speed, streak, total) =>
      `+${total} 点（基本 ${base} + 速度 ${speed} + 連続 ${streak}）`,
    explanationLabel: '解説',
    nextBtn: '次の問題へ',
    viewResultsBtn: '結果を見る',
    keyboardHint: '操作キー：1–4 / A–D 回答 · F 50/50 · S スキップ · Enter / Space 次へ',
    resultTitle: '結果発表',
    ratingMessages: {
      S: '素晴らしい博識ぶりです！',
      A: '高得点！確かな知識力です。',
      B: 'ナイスプレイ！さらに上を目指しましょう。',
      C: '順調です。解説を見直して再挑戦！',
      D: 'まずはウォームアップ。もう一度挑戦してみよう！',
    },
    accuracyLabel: '正答率',
    maxStreakLabel: '最大連続正解',
    avgTimeLabel: '平均回答時間',
    secondsShort: (sec) => `${sec} 秒`,
    categoryBreakdownTitle: 'カテゴリ別正答率',
    playAgainBtn: 'もう一度遊ぶ',
    changeSettingsBtn: '設定を変更',
    reviewTitle: '問題ごとの振り返り',
    yourAnswerLabel: 'あなたの回答',
    correctAnswerLabel: '正解',
    noAnswerLabel: '未回答',
    pointsEarnedLabel: (pts) => `+${pts} 点`,
    fiftyFiftyTag: '50/50 使用',
    timeoutShort: '時間切れ',
    skippedShort: 'スキップ',
    reviewFilterAll: 'すべて表示',
    reviewFilterWrong: '不正解・スキップのみ',
    noReviewMatches: '全問正解！ミスやスキップはありません。',
  },
}

const CATEGORY_META: Record<
  QuizCategoryFilter,
  { icon: typeof Layers; colorClass: string; badgeClass: string }
> = {
  all: {
    icon: Layers,
    colorClass: 'text-indigo-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  },
  history: {
    icon: Landmark,
    colorClass: 'text-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  geography: {
    icon: Globe,
    colorClass: 'text-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  science: {
    icon: Atom,
    colorClass: 'text-sky-500',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  daily: {
    icon: Coffee,
    colorClass: 'text-rose-500',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  },
}

const RATING_STYLES: Record<QuizRating, string> = {
  S: 'from-amber-400 to-orange-500 text-white shadow-amber-500/30',
  A: 'from-emerald-400 to-teal-600 text-white shadow-emerald-500/30',
  B: 'from-sky-400 to-blue-600 text-white shadow-sky-500/30',
  C: 'from-indigo-400 to-purple-600 text-white shadow-indigo-500/30',
  D: 'from-slate-400 to-slate-600 text-white shadow-slate-500/30',
}

function CountdownRing({
  remainingMs,
  timeLimitMs,
}: {
  remainingMs: number
  timeLimitMs: number
}) {
  const ratio = timeLimitMs > 0 ? Math.max(0, Math.min(1, remainingMs / timeLimitMs)) : 0
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - ratio)
  const seconds = remainingMs / 1000
  const display = seconds < 5 && seconds > 0 ? seconds.toFixed(1) : Math.ceil(seconds).toString()

  let strokeColor = 'stroke-brand-500 dark:stroke-brand-400'
  let textColor = 'text-gray-900 dark:text-gray-100'
  if (ratio <= 0.3 || seconds <= 4) {
    strokeColor = 'stroke-rose-500 dark:stroke-rose-400'
    textColor = 'text-rose-600 dark:text-rose-400'
  } else if (ratio <= 0.55) {
    strokeColor = 'stroke-amber-500 dark:stroke-amber-400'
    textColor = 'text-amber-600 dark:text-amber-400'
  }

  return (
    <div className="relative flex items-center justify-center w-16 h-16 shrink-0" aria-live="off">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          className="stroke-gray-200 dark:stroke-gray-700"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`${strokeColor} transition-[stroke-dashoffset,stroke] duration-100 ease-linear`}
        />
      </svg>
      <span className={`absolute text-base font-bold tabular-nums ${textColor}`}>{display}</span>
    </div>
  )
}

export default function TriviaQuizGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [config, setConfig] = useState<QuizConfig>(DEFAULT_CONFIG)
  const [gameState, setGameState] = useState<QuizGameState>(() => createIdleState(DEFAULT_CONFIG))
  const [sessionBest, setSessionBest] = useState<number>(0)
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all')

  const categoryCounts = useMemo(() => {
    const counts: Record<QuizCategoryFilter, number> = {
      all: QUESTION_BANK.length,
      history: 0,
      geography: 0,
      science: 0,
      daily: 0,
    }
    for (const q of QUESTION_BANK) {
      counts[q.category] += 1
    }
    return counts
  }, [])

  // Fixed-timestep countdown timer (100ms per tick)
  useEffect(() => {
    if (gameState.phase !== 'answering') return
    const timer = window.setInterval(() => {
      setGameState((prev) => stepFixedTicks(prev, 1))
    }, FIXED_TICK_MS)
    return () => window.clearInterval(timer)
  }, [gameState.phase, gameState.currentIndex])

  // Track best score in memory only
  useEffect(() => {
    if (gameState.phase === 'finished') {
      setSessionBest((prev) => Math.max(prev, gameState.score))
    }
  }, [gameState.phase, gameState.score])

  const handleStart = useCallback(
    (nextCfg: QuizConfig = config) => {
      setReviewFilter('all')
      setGameState(startGame(nextCfg))
    },
    [config],
  )

  const handleBackToSetup = useCallback(() => {
    setGameState(createIdleState(config))
  }, [config])

  const handleAnswer = useCallback((optionIndex: number) => {
    setGameState((prev) => submitAnswer(prev, optionIndex))
  }, [])

  const handleFiftyFifty = useCallback(() => {
    setGameState((prev) => useFiftyFifty(prev))
  }, [])

  const handleSkip = useCallback(() => {
    setGameState((prev) => useSkip(prev))
  }, [])

  const handleNext = useCallback(() => {
    setGameState((prev) => nextQuestion(prev))
  }, [])

  // Keyboard shortcuts during play
  useEffect(() => {
    if (gameState.phase !== 'answering' && gameState.phase !== 'feedback') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      const key = e.key.toLowerCase()
      if (gameState.phase === 'answering') {
        if (key === '1' || key === 'a') handleAnswer(0)
        else if (key === '2' || key === 'b') handleAnswer(1)
        else if (key === '3' || key === 'c') handleAnswer(2)
        else if (key === '4' || key === 'd') handleAnswer(3)
        else if (key === 'f') handleFiftyFifty()
        else if (key === 's') handleSkip()
      } else if (gameState.phase === 'feedback') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault()
          handleNext()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [gameState.phase, handleAnswer, handleFiftyFifty, handleSkip, handleNext])

  const currentQuestion = getCurrentQuestion(gameState)
  const summary = useMemo(
    () => (gameState.phase === 'finished' ? buildSummary(gameState) : null),
    [gameState],
  )

  const filteredRecords = useMemo(() => {
    if (reviewFilter === 'wrong') {
      return gameState.records.filter((r) => r.outcome !== 'correct')
    }
    return gameState.records
  }, [gameState.records, reviewFilter])

  const categoryOptions: readonly QuizCategoryFilter[] = ['all', ...QUIZ_CATEGORIES]

  const progressPercent =
    gameState.questions.length > 0
      ? Math.round(
          ((gameState.currentIndex + (gameState.phase === 'feedback' ? 1 : 0)) /
            gameState.questions.length) *
            100,
        )
      : 0

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 w-full max-w-4xl mx-auto">
        {/* Privacy & Language notice bar */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="font-semibold shrink-0">{copy.privacyBadge}</span>
              <span className="opacity-80">{copy.privacyNote}</span>
            </div>
            {sessionBest > 0 && (
              <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                <Trophy className="w-3.5 h-3.5" />
                <span>
                  {copy.sessionBestLabel}: {sessionBest}
                </span>
              </div>
            )}
          </div>

          {copy.languageNotice && (
            <div className="flex items-start gap-2 px-3.5 py-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{copy.languageNotice}</span>
            </div>
          )}
        </div>

        {/* ==================== SETUP SCREEN ==================== */}
        {gameState.phase === 'idle' && (
          <div className="grid grid-cols-1 gap-5">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-500" />
                  {copy.setupTitle}
                </h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  {QUESTION_BANK.length} Qs
                </span>
              </div>

              {/* Category selector */}
              <div className="mb-5">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2.5">
                  {copy.categoryLabel}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {categoryOptions.map((cat) => {
                    const meta = CATEGORY_META[cat]
                    const Icon = meta.icon
                    const selected = config.category === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, category: cat }))}
                        className={`flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-xl border text-sm font-medium transition-all ${
                          selected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${selected ? 'text-brand-500' : meta.colorClass}`} />
                        <span>{copy.categoryNames[cat]}</span>
                        <span className="text-[11px] opacity-65 tabular-nums">
                          {categoryCounts[cat]}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Count & Time limit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2.5">
                    {copy.questionCountLabel}
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {QUESTION_COUNT_OPTIONS.map((count) => {
                      const selected = config.questionCount === count
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, questionCount: count }))}
                          className={`py-2.5 rounded-xl border text-sm font-semibold tabular-nums transition-all ${
                            selected
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          {copy.questionsUnit(count)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2.5">
                    {copy.timeLimitLabel}
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {TIME_LIMIT_OPTIONS.map((sec) => {
                      const selected = config.timeLimitSeconds === sec
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, timeLimitSeconds: sec }))}
                          className={`py-2.5 rounded-xl border text-sm font-semibold tabular-nums transition-all ${
                            selected
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          {copy.secondsUnit(sec)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleStart(config)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-semibold shadow-sm transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                {copy.startBtn}
              </button>
            </div>

            {/* Scoring rules card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-5 text-sm text-gray-600 dark:text-gray-300">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-brand-500" />
                {copy.rulesTitle}
              </h3>
              <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm leading-relaxed">
                <li>{copy.ruleBase(BASE_SCORE)}</li>
                <li>{copy.ruleSpeed(MAX_SPEED_BONUS)}</li>
                <li>{copy.ruleStreak(STREAK_STEP_BONUS, MAX_STREAK_BONUS_LEVEL)}</li>
                <li>{copy.ruleLifelines}</li>
              </ul>
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                {copy.bankInfo(QUESTION_BANK.length)}
              </p>
            </div>
          </div>
        )}

        {/* ==================== PLAYING / FEEDBACK SCREEN ==================== */}
        {(gameState.phase === 'answering' || gameState.phase === 'feedback') && currentQuestion && (
          <div className="flex flex-col gap-4">
            {/* Top HUD */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <button
                  type="button"
                  onClick={handleBackToSetup}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {copy.backToSetupBtn}
                </button>

                <div className="flex items-center gap-3 text-sm">
                  <span className="font-semibold text-gray-700 dark:text-gray-300 tabular-nums">
                    {copy.progressLabel(gameState.currentIndex + 1, gameState.questions.length)}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums transition-all ${
                      gameState.streak >= 2
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 ring-1 ring-orange-300/60'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    <Flame className={`w-3.5 h-3.5 ${gameState.streak >= 2 ? 'text-orange-500' : ''}`} />
                    {copy.streakLabel(gameState.streak)}
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-xs font-bold tabular-nums">
                    <Trophy className="w-3.5 h-3.5" />
                    {copy.scoreLabel}: {gameState.score}
                  </span>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full bg-brand-500 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${CATEGORY_META[currentQuestion.category].badgeClass}`}
                    >
                      {copy.categoryNames[currentQuestion.category]}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                      {copy.difficultyNames[currentQuestion.difficulty]}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 leading-snug">
                    {currentQuestion.question}
                  </h2>
                </div>

                <CountdownRing
                  remainingMs={gameState.remainingMs}
                  timeLimitMs={gameState.timeLimitMs}
                />
              </div>

              {/* Options grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                {currentQuestion.options.map((opt, idx) => {
                  const isEliminated = gameState.eliminatedOptions.includes(idx)
                  const isCorrectOpt = idx === currentQuestion.correctIndex
                  const isSelected = gameState.lastRecord?.selectedIndex === idx
                  const isFeedback = gameState.phase === 'feedback'

                  let cardClass =
                    'border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/50 text-gray-900 dark:text-gray-100 hover:border-brand-400 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 cursor-pointer'
                  let badgeClass =
                    'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600'

                  if (isEliminated && !isFeedback) {
                    cardClass =
                      'border-dashed border-gray-200 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/30 text-gray-400 dark:text-gray-600 line-through opacity-50 cursor-not-allowed'
                    badgeClass = 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600'
                  } else if (isFeedback) {
                    if (isCorrectOpt) {
                      cardClass =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/20 cursor-default'
                      badgeClass = 'bg-emerald-500 text-white'
                    } else if (isSelected && !isCorrectOpt) {
                      cardClass =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 ring-2 ring-rose-500/20 cursor-default'
                      badgeClass = 'bg-rose-500 text-white'
                    } else {
                      cardClass =
                        'border-gray-200 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/30 text-gray-500 dark:text-gray-400 opacity-70 cursor-default'
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={isFeedback || isEliminated}
                      onClick={() => handleAnswer(idx)}
                      className={`flex items-center gap-3 w-full text-left px-4 py-3.5 rounded-xl border transition-all ${cardClass}`}
                    >
                      <span
                        className={`flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold shrink-0 ${badgeClass}`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="flex-1 text-sm sm:text-base font-medium leading-snug">
                        {opt}
                      </span>
                      {isFeedback && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      {isFeedback && isSelected && !isCorrectOpt && (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Lifelines bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      gameState.phase !== 'answering' ||
                      gameState.fiftyFiftyRemaining <= 0 ||
                      gameState.usedFiftyFiftyOnCurrent
                    }
                    onClick={handleFiftyFifty}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    {copy.fiftyFiftyBtn}
                    <span className="ml-0.5 text-[11px] opacity-75">
                      ({gameState.fiftyFiftyRemaining > 0
                        ? copy.remainingCount(gameState.fiftyFiftyRemaining)
                        : copy.lifelineUsed})
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={gameState.phase !== 'answering' || gameState.skipRemaining <= 0}
                    onClick={handleSkip}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    {copy.skipBtn}
                    <span className="ml-0.5 text-[11px] opacity-75">
                      ({gameState.skipRemaining > 0
                        ? copy.remainingCount(gameState.skipRemaining)
                        : copy.lifelineUsed})
                    </span>
                  </button>
                </div>

                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {copy.keyboardHint}
                </span>
              </div>

              {/* Feedback & Explanation */}
              {gameState.phase === 'feedback' && gameState.lastRecord && (
                <div
                  className={`mt-5 p-4 rounded-xl border ${
                    gameState.lastRecord.outcome === 'correct'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                      : gameState.lastRecord.outcome === 'wrong'
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60'
                        : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {gameState.lastRecord.outcome === 'correct' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {gameState.lastRecord.outcome === 'wrong' && (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                      )}
                      {gameState.lastRecord.outcome === 'timeout' && (
                        <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      )}
                      {gameState.lastRecord.outcome === 'skipped' && (
                        <SkipForward className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      )}
                      <span>{copy.outcomeLabels[gameState.lastRecord.outcome]}</span>
                    </div>

                    {gameState.lastRecord.outcome === 'correct' && (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {copy.scoreBreakdown(
                          gameState.lastRecord.baseScore,
                          gameState.lastRecord.speedBonus,
                          gameState.lastRecord.streakBonus,
                          gameState.lastRecord.earnedScore,
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-4">
                    <span className="font-semibold mr-1.5">{copy.explanationLabel}:</span>
                    {currentQuestion.explanation}
                  </p>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
                  >
                    {gameState.currentIndex + 1 >= gameState.questions.length
                      ? copy.viewResultsBtn
                      : copy.nextBtn}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== SUMMARY SCREEN ==================== */}
        {gameState.phase === 'finished' && summary && (
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row items-center gap-5 mb-6">
                <div
                  className={`flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br shadow-lg text-4xl font-black shrink-0 ${RATING_STYLES[summary.rating]}`}
                >
                  {summary.rating}
                </div>
                <div className="text-center sm:text-left">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center justify-center sm:justify-start gap-2">
                    <Award className="w-6 h-6 text-amber-500" />
                    {copy.resultTitle}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {copy.ratingMessages[summary.rating]}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
                  <div className="mt-1 text-2xl font-bold text-brand-600 dark:text-brand-400 tabular-nums">
                    {summary.score}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.accuracyLabel}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {summary.accuracy}%
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                    {summary.correctCount}/{summary.totalQuestions}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.maxStreakLabel}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-orange-500 tabular-nums">
                    {summary.maxStreak}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.avgTimeLabel}
                  </div>
                  <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                    {copy.secondsShort((summary.averageTimeMs / 1000).toFixed(1))}
                  </div>
                </div>
              </div>

              {/* Category breakdown */}
              {summary.categoryStats.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">
                    {copy.categoryBreakdownTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {summary.categoryStats.map((stat) => (
                      <div
                        key={stat.category}
                        className="p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/30"
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            {copy.categoryNames[stat.category]}
                          </span>
                          <span className="tabular-nums font-semibold text-gray-600 dark:text-gray-400">
                            {stat.correct}/{stat.total} ({stat.accuracy}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${stat.accuracy}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleStart(config)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.playAgainBtn}
                </button>
                <button
                  type="button"
                  onClick={handleBackToSetup}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 font-semibold text-sm transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {copy.changeSettingsBtn}
                </button>
              </div>
            </div>

            {/* Question-by-question review */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                  {copy.reviewTitle}
                </h3>
                <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setReviewFilter('all')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      reviewFilter === 'all'
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {copy.reviewFilterAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFilter('wrong')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      reviewFilter === 'wrong'
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {copy.reviewFilterWrong}
                  </button>
                </div>
              </div>

              {filteredRecords.length === 0 ? (
                <p className="text-sm text-emerald-600 dark:text-emerald-400 py-6 text-center">
                  {copy.noReviewMatches}
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredRecords.map((rec, idx) => {
                    const userChoice =
                      rec.selectedIndex !== null
                        ? rec.question.options[rec.selectedIndex]
                        : rec.outcome === 'timeout'
                          ? copy.timeoutShort
                          : rec.outcome === 'skipped'
                            ? copy.skippedShort
                            : copy.noAnswerLabel
                    const rightChoice = rec.question.options[rec.question.correctIndex]
                    return (
                      <div
                        key={`${rec.question.id}-${idx}`}
                        className="p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/30"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            {rec.outcome === 'correct' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : rec.outcome === 'wrong' ? (
                              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                            ) : (
                              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${CATEGORY_META[rec.question.category].badgeClass}`}
                            >
                              {copy.categoryNames[rec.question.category]}
                            </span>
                            {rec.usedFiftyFifty && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                {copy.fiftyFiftyTag}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                            <span>{copy.secondsShort((rec.timeSpentMs / 1000).toFixed(1))}</span>
                            <span
                              className={
                                rec.earnedScore > 0
                                  ? 'font-bold text-emerald-600 dark:text-emerald-400'
                                  : ''
                              }
                            >
                              {copy.pointsEarnedLabel(rec.earnedScore)}
                            </span>
                          </div>
                        </div>

                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                          {rec.question.question}
                        </p>

                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs mb-2">
                          <span
                            className={
                              rec.outcome === 'correct'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            <span className="opacity-75">{copy.yourAnswerLabel}: </span>
                            <span className="font-semibold">{userChoice}</span>
                          </span>
                          {rec.outcome !== 'correct' && (
                            <span className="text-emerald-700 dark:text-emerald-300">
                              <span className="opacity-75">{copy.correctAnswerLabel}: </span>
                              <span className="font-semibold">{rightChoice}</span>
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                          {rec.question.explanation}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
