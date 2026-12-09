import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  Check,
  Clock,
  Copy,
  Keyboard,
  Languages,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Type,
  AlertCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import {
  TYPING_DURATIONS,
  buildTypingSummaryText,
  countArticleWords,
  evaluateTyping,
  formatCountdown,
  getEvaluationComment,
  pickRandomArticle,
  updateTypingHistory,
  type TypingArticle,
  type TypingContentLanguage,
  type TypingDurationSeconds,
  type TypingHistoryStats,
  type TypingUiLanguage,
} from '../../lib/typingTest'

type TestStatus = 'idle' | 'running' | 'finished'
type FinishReason = 'timeout' | 'completed' | null

const EMPTY_HISTORY: TypingHistoryStats = {
  totalEntries: 0,
  historicalErrors: 0,
}

export default function TypingTest() {
  const { language } = useI18n()
  const uiLang: TypingUiLanguage =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'

  const [contentLang, setContentLang] = useState<TypingContentLanguage>(
    uiLang === 'en-US' ? 'en' : 'zh'
  )
  const [duration, setDuration] = useState<TypingDurationSeconds>(60)
  const [article, setArticle] = useState<TypingArticle>(() =>
    pickRandomArticle(uiLang === 'en-US' ? 'en' : 'zh')
  )
  const [status, setStatus] = useState<TestStatus>('idle')
  const [finishReason, setFinishReason] = useState<FinishReason>(null)
  const [typedText, setTypedText] = useState('')
  const [history, setHistory] = useState<TypingHistoryStats>(EMPTY_HISTORY)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [copiedSummary, setCopiedSummary] = useState(false)

  const startedAtRef = useRef<number | null>(null)
  const isComposingRef = useRef(false)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const cursorRef = useRef<HTMLSpanElement | null>(null)
  const typedTextRef = useRef(typedText)
  typedTextRef.current = typedText
  const historyRef = useRef(history)
  historyRef.current = history

  const ui = useMemo(() => {
    if (uiLang === 'en-US') {
      return {
        contentLangLabel: 'Passage Language',
        langZh: 'Chinese',
        langEn: 'English',
        durationLabel: 'Duration',
        durationUnit: (mins: number) => `${mins} min`,
        nextArticle: 'Next Passage',
        restart: 'Restart',
        copySummary: 'Copy Result',
        copiedSummary: 'Copied',
        statSpeedWpm: 'Speed (WPM)',
        statSpeedCpm: 'Speed (CPM)',
        speedHintEn: '5 chars = 1 word',
        speedHintZh: 'Chars per minute',
        statAccuracy: 'Accuracy',
        statTyped: 'Typed',
        statErrors: 'Errors',
        uncorrectedHint: (n: number) => `Uncorrected: ${n}`,
        statRemaining: 'Time Left',
        readyHint: 'Start typing below to begin the countdown',
        runningHint: 'Keep typing — backspace corrections are allowed',
        finishedTimeout: 'Time is up! Test automatically settled.',
        finishedCompleted: 'Passage completed! Test settled.',
        passageMeta: (words: number, isZh: boolean) =>
          isZh ? `${words} characters` : `${words} words`,
        inputLabel: 'Typing Input Area',
        inputPlaceholder: 'Click here and start typing the passage above...',
        resultTitle: 'Typing Test Results',
        resultElapsed: 'Time Used',
        resultTotalChars: 'Total Typed',
        resultEvaluation: 'Evaluation',
        secondsUnit: 's',
        featureHint:
          'Pure client-side typing speed test: built-in Chinese & English passages, 1 / 3 / 5 min countdowns, real-time green/red character comparison, backspace correction with error tracking, and WPM/CPM settlement.',
      }
    }
    if (uiLang === 'ja-JP') {
      return {
        contentLangLabel: '文章の言語',
        langZh: '中国語',
        langEn: '英語',
        durationLabel: '制限時間',
        durationUnit: (mins: number) => `${mins}分`,
        nextArticle: '別の文章へ',
        restart: 'やり直す',
        copySummary: '結果をコピー',
        copiedSummary: 'コピー済み',
        statSpeedWpm: '速度 (WPM)',
        statSpeedCpm: '速度 (CPM)',
        speedHintEn: '5文字 = 1単語換算',
        speedHintZh: '1分あたりの文字数',
        statAccuracy: '正確率',
        statTyped: '入力文字数',
        statErrors: 'ミス数',
        uncorrectedHint: (n: number) => `未修正: ${n}`,
        statRemaining: '残り時間',
        readyHint: '下の入力欄に入力するとカウントダウンが始まります',
        runningHint: '入力中 — Backspace で修正できます（ミスは記録されます）',
        finishedTimeout: '時間切れです。結果を自動集計しました。',
        finishedCompleted: '文章をすべて入力しました！集計完了です。',
        passageMeta: (words: number, isZh: boolean) =>
          isZh ? `${words} 文字` : `${words} 語`,
        inputLabel: 'タイピング入力欄',
        inputPlaceholder: 'ここをクリックして上の文章を入力してください...',
        resultTitle: 'タイピングテスト結果',
        resultElapsed: '経過時間',
        resultTotalChars: '総入力文字数',
        resultEvaluation: '評価コメント',
        secondsUnit: '秒',
        featureHint:
          '完全ローカル動作のタイピング速度テスト：中国語・英語の複数文章、1/3/5分タイマー、リアルタイム正誤ハイライト、Backspace 修正対応、WPM/CPM 自動集計を備えています。',
      }
    }
    return {
      contentLangLabel: '文章语言',
      langZh: '中文',
      langEn: '英文',
      durationLabel: '测试时长',
      durationUnit: (mins: number) => `${mins} 分钟`,
      nextArticle: '换一篇文章',
      restart: '重新开始',
      copySummary: '复制成绩摘要',
      copiedSummary: '已复制成绩',
      statSpeedWpm: '打字速度 (WPM)',
      statSpeedCpm: '打字速度 (CPM)',
      speedHintEn: '按 5 字符 = 1 词折算',
      speedHintZh: '按中文字符数 / 分钟',
      statAccuracy: '准确率',
      statTyped: '已打字数',
      statErrors: '错误数',
      uncorrectedHint: (n: number) => `当前未修正: ${n}`,
      statRemaining: '剩余时间',
      readyHint: '在下方输入框键入任意字符即可开始计时',
      runningHint: '计时进行中 — 支持退格修正，错误会计入统计但不锁死',
      finishedTimeout: '时间到，已自动结算成绩。',
      finishedCompleted: '已完成全文输入，已自动结算成绩。',
      passageMeta: (words: number, isZh: boolean) =>
        isZh ? `约 ${words} 字` : `约 ${words} 词`,
      inputLabel: '打字输入区',
      inputPlaceholder: '点击此处并照着上方文章开始输入...',
      resultTitle: '打字测试结算',
      resultElapsed: '实际用时',
      resultTotalChars: '总字数',
      resultEvaluation: '综合评价',
      secondsUnit: '秒',
      featureHint:
        '纯前端打字速度测试：内置中英文随机短文与 1/3/5 分钟倒计时，实时逐字绿/红对照与光标高亮，支持退格修正且不锁死，自动结算 WPM/CPM、准确率与评价。',
    }
  }, [uiLang])

  const resetSession = useCallback((nextArticle?: TypingArticle) => {
    if (nextArticle) {
      setArticle(nextArticle)
    }
    startedAtRef.current = null
    isComposingRef.current = false
    setStatus('idle')
    setFinishReason(null)
    setTypedText('')
    setHistory(EMPTY_HISTORY)
    setElapsedMs(0)
    setCopiedSummary(false)
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
  }, [])

  const handleSwitchContentLang = (nextLang: TypingContentLanguage) => {
    setContentLang(nextLang)
    const nextArticle = pickRandomArticle(nextLang)
    resetSession(nextArticle)
  }

  const handleSwitchDuration = (nextDuration: TypingDurationSeconds) => {
    setDuration(nextDuration)
    resetSession()
  }

  const handleNextArticle = () => {
    const nextArticle = pickRandomArticle(contentLang, article.id)
    resetSession(nextArticle)
  }

  const handleRestart = () => {
    resetSession()
  }

  const finishSession = useCallback((reason: Exclude<FinishReason, null>, finalElapsedMs: number) => {
    startedAtRef.current = null
    setElapsedMs(finalElapsedMs)
    setStatus('finished')
    setFinishReason(reason)
  }, [])

  // Countdown timer driven by wall-clock timestamp when running
  useEffect(() => {
    if (status !== 'running') return
    const totalMs = duration * 1000
    const timer = window.setInterval(() => {
      if (startedAtRef.current === null) return
      const nowElapsed = Date.now() - startedAtRef.current
      if (nowElapsed >= totalMs) {
        finishSession('timeout', totalMs)
      } else {
        setElapsedMs(nowElapsed)
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [status, duration, finishSession])

  // Keep active cursor visible inside the passage container
  useEffect(() => {
    cursorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [typedText.length, article.id])

  const processInputValue = (rawValue: string, composing: boolean) => {
    if (status === 'finished') return

    const now = Date.now()
    if (status === 'idle' && rawValue.length > 0) {
      startedAtRef.current = now
      setStatus('running')
    }

    if (composing) {
      setTypedText(rawValue)
      return
    }

    const clamped = rawValue.slice(0, article.content.length)
    const nextHistory = updateTypingHistory(
      typedTextRef.current,
      clamped,
      article.content,
      historyRef.current
    )
    setHistory(nextHistory)
    setTypedText(clamped)

    if (clamped.length >= article.content.length && article.content.length > 0) {
      const currentElapsed =
        startedAtRef.current !== null ? Math.max(1000, now - startedAtRef.current) : 1000
      finishSession('completed', Math.min(duration * 1000, currentElapsed))
    }
  }

  const totalMs = duration * 1000
  const remainingMs = Math.max(0, totalMs - elapsedMs)
  const remainingSeconds = remainingMs / 1000
  const remainingPercent = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100))

  // For live speed during the very first second, floor to 1s so speed does not spike artificially
  const effectiveElapsedSeconds =
    status === 'idle'
      ? 0
      : status === 'finished'
      ? Math.max(1, elapsedMs / 1000)
      : Math.max(1, elapsedMs / 1000)

  const metrics = useMemo(
    () =>
      evaluateTyping(
        article.content,
        typedText,
        effectiveElapsedSeconds,
        contentLang,
        history
      ),
    [article.content, typedText, effectiveElapsedSeconds, contentLang, history]
  )

  const comment = useMemo(
    () => getEvaluationComment(metrics, contentLang, uiLang),
    [metrics, contentLang, uiLang]
  )

  const articleWordCount = useMemo(
    () => countArticleWords(article.content, contentLang),
    [article.content, contentLang]
  )

  const handleCopySummary = async () => {
    const summary = buildTypingSummaryText({
      articleTitle: article.title[uiLang],
      contentLanguage: contentLang,
      durationSeconds: duration,
      elapsedSeconds: effectiveElapsedSeconds,
      metrics,
      comment,
      uiLang,
    })
    const ok = await copyToClipboard(summary)
    if (ok) {
      setCopiedSummary(true)
      window.setTimeout(() => setCopiedSummary(false), 2000)
    }
  }

  const chars = useMemo(() => Array.from(article.content), [article.content])
  const typedCharsArr = useMemo(() => Array.from(typedText), [typedText])

  const timeBarColor =
    remainingPercent <= 20
      ? 'bg-red-500'
      : remainingPercent <= 45
      ? 'bg-amber-500'
      : 'bg-brand-600'

  return (
    <ToolPage>
      <div className="card p-5 sm:p-6 flex flex-col gap-6">
        {/* Controls Toolbar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Passage Language */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Languages className="w-3.5 h-3.5" />
                {ui.contentLangLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-950 p-0.5">
                {(['zh', 'en'] as const).map(langOption => (
                  <button
                    key={langOption}
                    type="button"
                    onClick={() => handleSwitchContentLang(langOption)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      contentLang === langOption
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {langOption === 'zh' ? ui.langZh : ui.langEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {ui.durationLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-950 p-0.5">
                {TYPING_DURATIONS.map(sec => {
                  const mins = Math.round(sec / 60)
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleSwitchDuration(sec)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        duration === sec
                          ? 'bg-brand-600 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {ui.durationUnit(mins)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleNextArticle}
              className="btn-secondary btn-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{ui.nextArticle}</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.restart}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              disabled={status === 'idle' && typedText.length === 0}
              className="btn-primary btn-sm"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{ui.copiedSummary}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{ui.copySummary}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Real-time Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl border bg-white dark:bg-gray-950/60">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{contentLang === 'en' ? ui.statSpeedWpm : ui.statSpeedCpm}</span>
              <span className="p-1.5 rounded-lg text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40">
                <Keyboard className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
              {metrics.speedValue}
            </div>
            <div className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
              {contentLang === 'en' ? ui.speedHintEn : ui.speedHintZh}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border bg-white dark:bg-gray-950/60">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.statAccuracy}</span>
              <span className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40">
                <Target className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
              {metrics.accuracy}%
            </div>
            <div className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
              {metrics.correctChars} / {metrics.totalEntries || 0}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border bg-white dark:bg-gray-950/60">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.statTyped}</span>
              <span className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40">
                <Type className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
              {metrics.typedChars}
            </div>
            <div className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
              {metrics.progressPercent}% ({metrics.targetChars})
            </div>
          </div>

          <div className="p-3.5 rounded-xl border bg-white dark:bg-gray-950/60">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.statErrors}</span>
              <span className="p-1.5 rounded-lg text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40">
                <AlertCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
              {metrics.errorCount}
            </div>
            <div className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
              {ui.uncorrectedHint(metrics.uncorrectedErrors)}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl border bg-white dark:bg-gray-950/60">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.statRemaining}</span>
              <span className="p-1.5 rounded-lg text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
              {formatCountdown(remainingSeconds)}
            </div>
            <div className="mt-1.5 w-full h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${timeBarColor}`}
                style={{ width: `${remainingPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Passage Header & Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">
              {article.title[uiLang]}
            </span>
            <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {ui.passageMeta(articleWordCount, contentLang === 'zh')}
            </span>
          </div>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
            {status === 'idle' && ui.readyHint}
            {status === 'running' && ui.runningHint}
            {status === 'finished' &&
              (finishReason === 'completed' ? ui.finishedCompleted : ui.finishedTimeout)}
          </span>
        </div>

        {/* Character-by-character Comparison Passage */}
        <div
          onClick={() => inputRef.current?.focus()}
          className="p-5 rounded-xl border bg-gray-50/80 dark:bg-gray-950/70 max-h-64 overflow-y-auto cursor-text select-none leading-loose tracking-wide text-lg sm:text-xl font-mono"
        >
          {chars.map((char, index) => {
            const isTyped = index < typedCharsArr.length
            const isCursor = status !== 'finished' && index === typedCharsArr.length

            let className = 'text-gray-400 dark:text-gray-500'
            if (isTyped) {
              const isMatch = typedCharsArr[index] === char
              className = isMatch
                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/50 rounded-[2px]'
                : char === ' '
                ? 'bg-red-300/80 dark:bg-red-900/80 rounded-[2px]'
                : 'text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/70 underline decoration-red-500 rounded-[2px]'
            } else if (isCursor) {
              className =
                'bg-brand-100 dark:bg-brand-900/60 text-brand-800 dark:text-brand-200 border-b-2 border-brand-500 font-semibold rounded-[2px]'
            }

            return (
              <span
                key={index}
                ref={isCursor ? cursorRef : undefined}
                className={className}
              >
                {char}
              </span>
            )
          })}
        </div>

        {/* Typing Input Area */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor="typing-test-input"
            className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center justify-between"
          >
            <span>{ui.inputLabel}</span>
            <span className="text-xs text-gray-400 dark:text-gray-500 font-mono">
              {metrics.typedChars} / {metrics.targetChars}
            </span>
          </label>
          <textarea
            id="typing-test-input"
            ref={inputRef}
            value={typedText}
            disabled={status === 'finished'}
            onCompositionStart={() => {
              isComposingRef.current = true
            }}
            onCompositionEnd={e => {
              isComposingRef.current = false
              processInputValue(e.currentTarget.value, false)
            }}
            onChange={e => processInputValue(e.target.value, isComposingRef.current)}
            placeholder={ui.inputPlaceholder}
            rows={4}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className="editor-area min-h-[110px] text-base leading-relaxed disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>

        {/* Settlement Card */}
        {status === 'finished' && (
          <div className="p-5 rounded-xl border-2 border-brand-500/40 bg-brand-50/40 dark:bg-brand-950/20 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-brand-600 text-white">
                  <Award className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {ui.resultTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {finishReason === 'completed' ? ui.finishedCompleted : ui.finishedTimeout}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="btn-primary btn-sm"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSummary ? ui.copiedSummary : ui.copySummary}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextArticle}
                  className="btn-secondary btn-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{ui.nextArticle}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn-ghost btn-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.restart}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {metrics.speedUnit}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono text-brand-600 dark:text-brand-400">
                  {metrics.speedValue}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.statAccuracy}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {metrics.accuracy}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.resultTotalChars}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono">
                  {metrics.typedChars}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.statErrors}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono text-red-600 dark:text-red-400">
                  {metrics.errorCount}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 p-3 rounded-lg bg-white dark:bg-gray-900 border">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.resultElapsed}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono">
                  {Math.max(1, Math.round(effectiveElapsedSeconds))}
                  {ui.secondsUnit}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white dark:bg-gray-900 border text-sm text-gray-700 dark:text-gray-300">
              <span className="font-semibold text-brand-600 dark:text-brand-400 mr-2">
                {ui.resultEvaluation}:
              </span>
              {comment}
            </div>
          </div>
        )}

        {/* Feature Hint */}
        <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
          {ui.featureHint}
        </p>
      </div>
    </ToolPage>
  )
}
