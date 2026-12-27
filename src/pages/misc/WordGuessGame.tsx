import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  ShieldCheck,
  RotateCcw,
  Calendar,
  Shuffle,
  Copy,
  Check,
  BarChart3,
  Trophy,
  Frown,
  Delete,
  CornerDownLeft,
  Eye,
  Info,
  X,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  ANSWER_WORDS,
  KEYBOARD_ROWS,
  MAX_ATTEMPTS,
  VALID_GUESSES,
  WORD_LENGTH,
  buildShareText,
  createEmptyStats,
  createGameState,
  deleteLetter,
  getDateKey,
  getKeyboardStates,
  getWinRate,
  inputLetter,
  recordGameResult,
  setHardMode,
  submitGuess,
  type GameMode,
  type GameState,
  type GuessFeedback,
  type KeyState,
  type LetterState,
  type SessionStats,
} from '../../lib/wordGuessGame'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface WordGuessCopy {
  privacyBadge: string
  privacyNote: string
  dailyBtn: string
  randomBtn: string
  newWordBtn: string
  hardModeLabel: string
  hardModeLockedHint: string
  highContrastLabel: string
  statsBtn: string
  rulesBtn: string
  dictCountLabel: (answers: number, guesses: number) => string
  dayTag: (day: number, dateKey: string) => string
  randomTag: string
  attemptsLabel: (used: number, max: number) => string
  enterKey: string
  backspaceAria: string
  feedbackMessage: (feedback: GuessFeedback) => string
  winMessages: readonly string[]
  lostTitle: string
  answerWasLabel: string
  wonTitle: string
  shareBtn: string
  copiedBtn: string
  copyFailed: string
  shareTitle: string
  shareDaily: string
  shareRandom: string
  playRandomBtn: string
  playAgainBtn: string
  backToDailyBtn: string
  statsTitle: string
  statPlayed: string
  statWinRate: string
  statCurrentStreak: string
  statMaxStreak: string
  distributionTitle: string
  resetStatsBtn: string
  inMemoryNote: string
  rulesTitle: string
  rulesIntro: string
  ruleCorrectTitle: string
  ruleCorrectDesc: string
  rulePresentTitle: string
  rulePresentDesc: string
  ruleAbsentTitle: string
  ruleAbsentDesc: string
  ruleDuplicateNote: string
  keyboardHint: string
  closeBtn: string
  statusPlaying: string
}

const COPY: Record<SupportedLocale, WordGuessCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端离线运行 · 零持久化',
    privacyNote: '全部词库与判定都在浏览器内存中完成，零网络请求、零上传；战绩统计仅保留在当前页面内，不写入 localStorage，刷新后重置。',
    dailyBtn: '每日一词',
    randomBtn: '随机模式',
    newWordBtn: '换一词',
    hardModeLabel: '困难模式',
    hardModeLockedHint: '仅可在提交首次猜测前切换',
    highContrastLabel: '高对比色',
    statsBtn: '战绩',
    rulesBtn: '规则',
    dictCountLabel: (a, g) => `内置词库：${a} 答案词 / ${g} 可猜词`,
    dayTag: (day, dateKey) => `每日 #${day} · ${dateKey}`,
    randomTag: '随机挑战',
    attemptsLabel: (used, max) => `进度 ${used}/${max}`,
    enterKey: '提交',
    backspaceAria: '退格删除',
    feedbackMessage: f => {
      switch (f.code) {
        case 'invalid-length':
          return `请输入满 ${WORD_LENGTH} 个英文字母`
        case 'invalid-chars':
          return '仅支持英文字母 A–Z'
        case 'not-in-word-list':
          return '该词不在内置词库中'
        case 'hard-mode-correct':
          return `困难模式：第 ${f.position ?? 1} 位必须是 ${f.letter ?? ''}`
        case 'hard-mode-present':
          return f.count && f.count > 1
            ? `困难模式：猜测需至少包含 ${f.count} 个 ${f.letter ?? ''}`
            : `困难模式：猜测必须包含 ${f.letter ?? ''}`
        case 'game-over':
          return '本局已结束，请开启新词'
      }
    },
    winMessages: ['一发入魂！', '神来之笔！', '太精彩了！', '判断精准！', '稳中求胜！', '惊险绝杀！'],
    wonTitle: '恭喜猜中！',
    lostTitle: '本局未猜中',
    answerWasLabel: '正确答案',
    shareBtn: '复制分享结果',
    copiedBtn: '已复制网格',
    copyFailed: '复制失败，请手动复制下方文本',
    shareTitle: '猜词游戏',
    shareDaily: '每日',
    shareRandom: '随机',
    playRandomBtn: '来一局随机模式',
    playAgainBtn: '再来一局',
    backToDailyBtn: '返回每日一词',
    statsTitle: '本页战绩统计',
    statPlayed: '已玩',
    statWinRate: '胜率',
    statCurrentStreak: '连胜',
    statMaxStreak: '最高连胜',
    distributionTitle: '猜测次数分布',
    resetStatsBtn: '清空战绩',
    inMemoryNote: '仅保留在页面内存中，不会保存到本地存储',
    rulesTitle: '游戏规则说明',
    rulesIntro: `你有 ${MAX_ATTEMPTS} 次机会猜出一个 ${WORD_LENGTH} 字母英文单词。每次提交必须为词库内的合法单词，提交后格子会按颜色提示匹配结果：`,
    ruleCorrectTitle: '位置完全正确',
    ruleCorrectDesc: '该字母存在于目标词中，且所在位置完全正确。',
    rulePresentTitle: '字母存在但位置不同',
    rulePresentDesc: '该字母存在于目标词中，但出现在其他位置。',
    ruleAbsentTitle: '目标词中无此字母',
    ruleAbsentDesc: '该字母不存在于目标词中（或已超出目标词里的重复次数）。',
    ruleDuplicateNote: '重复字母规则：严格执行两遍扫描——先匹配绿色正确位，再按目标词剩余数量分配黄色存在位，其余标为灰色。',
    keyboardHint: '支持物理键盘 A–Z 输入、Enter 提交、Backspace 删除，也可直接点击屏幕虚拟键盘。',
    closeBtn: '关闭',
    statusPlaying: '进行中',
  },
  'en-US': {
    privacyBadge: '100% Client-Side · No Persistence',
    privacyNote: 'All word validation and scoring run entirely in browser memory with zero network requests or uploads. Session stats stay in memory only (no localStorage) and reset on refresh.',
    dailyBtn: 'Daily Word',
    randomBtn: 'Random Mode',
    newWordBtn: 'New Word',
    hardModeLabel: 'Hard Mode',
    hardModeLockedHint: 'Toggle only before your first guess',
    highContrastLabel: 'High Contrast',
    statsBtn: 'Stats',
    rulesBtn: 'Rules',
    dictCountLabel: (a, g) => `Built-in list: ${a} answers / ${g} valid guesses`,
    dayTag: (day, dateKey) => `Daily #${day} · ${dateKey}`,
    randomTag: 'Random Challenge',
    attemptsLabel: (used, max) => `Tries ${used}/${max}`,
    enterKey: 'Enter',
    backspaceAria: 'Backspace',
    feedbackMessage: f => {
      switch (f.code) {
        case 'invalid-length':
          return `Enter ${WORD_LENGTH} letters first`
        case 'invalid-chars':
          return 'Letters A–Z only'
        case 'not-in-word-list':
          return 'Not in built-in word list'
        case 'hard-mode-correct':
          return `Hard mode: position ${f.position ?? 1} must be ${f.letter ?? ''}`
        case 'hard-mode-present':
          return f.count && f.count > 1
            ? `Hard mode: guess must include at least ${f.count} ${f.letter ?? ''}'s`
            : `Hard mode: guess must contain ${f.letter ?? ''}`
        case 'game-over':
          return 'Round finished. Start a new word.'
      }
    },
    winMessages: ['Unbelievable!', 'Brilliant!', 'Splendid!', 'Sharp work!', 'Well done!', 'Close call!'],
    wonTitle: 'You guessed it!',
    lostTitle: 'Out of tries',
    answerWasLabel: 'The word was',
    shareBtn: 'Copy Share Grid',
    copiedBtn: 'Grid Copied',
    copyFailed: 'Copy failed — please copy the text below manually',
    shareTitle: 'Word Guess',
    shareDaily: 'Daily',
    shareRandom: 'Random',
    playRandomBtn: 'Play Random Mode',
    playAgainBtn: 'New Random Word',
    backToDailyBtn: 'Back to Daily',
    statsTitle: 'Session Statistics',
    statPlayed: 'Played',
    statWinRate: 'Win %',
    statCurrentStreak: 'Streak',
    statMaxStreak: 'Max Streak',
    distributionTitle: 'Guess Distribution',
    resetStatsBtn: 'Reset Stats',
    inMemoryNote: 'Kept in page memory only — never stored in localStorage',
    rulesTitle: 'How to Play',
    rulesIntro: `Guess the hidden ${WORD_LENGTH}-letter English word in ${MAX_ATTEMPTS} tries. Each guess must be a valid word in the built-in list. After submitting, tile colors reveal how close you are:`,
    ruleCorrectTitle: 'Exact match',
    ruleCorrectDesc: 'The letter is in the word and in the correct spot.',
    rulePresentTitle: 'Wrong spot',
    rulePresentDesc: 'The letter is in the word but in a different position.',
    ruleAbsentTitle: 'Not in word',
    ruleAbsentDesc: 'The letter is not in the word (or all its copies are already matched).',
    ruleDuplicateNote: 'Duplicate letters use strict two-pass scoring: exact matches are scored first, then misplaced matches are bounded by the remaining letter count in the target word.',
    keyboardHint: 'Use your physical keyboard (A–Z, Enter, Backspace) or tap the on-screen keys below.',
    closeBtn: 'Close',
    statusPlaying: 'Playing',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・保存なし',
    privacyNote: '辞書判定・採点はすべてブラウザのメモリ内で完結し、通信やアップロードは一切ありません。戦績は現在のページ内のみ保持し、localStorage には保存しません。',
    dailyBtn: '今日の一語',
    randomBtn: 'ランダム',
    newWordBtn: '新しい単語',
    hardModeLabel: 'ハードモード',
    hardModeLockedHint: '最初の送信前のみ切替可能',
    highContrastLabel: '高コントラスト',
    statsBtn: '戦績',
    rulesBtn: 'ルール',
    dictCountLabel: (a, g) => `内蔵辞書：正解候補 ${a} 語／入力可 ${g} 語`,
    dayTag: (day, dateKey) => `今日の一語 #${day} · ${dateKey}`,
    randomTag: 'ランダム挑戦',
    attemptsLabel: (used, max) => `試行 ${used}/${max}`,
    enterKey: '送信',
    backspaceAria: '1文字削除',
    feedbackMessage: f => {
      switch (f.code) {
        case 'invalid-length':
          return `${WORD_LENGTH} 文字の英字を入力してください`
        case 'invalid-chars':
          return '英字 A–Z のみ入力できます'
        case 'not-in-word-list':
          return '内蔵辞書にない単語です'
        case 'hard-mode-correct':
          return `ハードモード：${f.position ?? 1} 文字目は ${f.letter ?? ''} にしてください`
        case 'hard-mode-present':
          return f.count && f.count > 1
            ? `ハードモード：${f.letter ?? ''} を ${f.count} 文字以上含めてください`
            : `ハードモード：${f.letter ?? ''} を含めてください`
        case 'game-over':
          return 'このラウンドは終了しました'
      }
    },
    winMessages: ['一発正解！', 'お見事！', '素晴らしい！', 'ナイス推理！', 'よく当てました！', 'ギリギリ正解！'],
    wonTitle: '正解おめでとう！',
    lostTitle: '残念、不正解',
    answerWasLabel: '正解の単語',
    shareBtn: '結果グリッドをコピー',
    copiedBtn: 'コピーしました',
    copyFailed: 'コピーに失敗しました。下のテキストを手動でコピーしてください',
    shareTitle: '単語当てゲーム',
    shareDaily: '毎日',
    shareRandom: 'ランダム',
    playRandomBtn: 'ランダムで遊ぶ',
    playAgainBtn: 'もう一問',
    backToDailyBtn: '今日の一語へ',
    statsTitle: '本ページの戦績',
    statPlayed: 'プレイ数',
    statWinRate: '勝率',
    statCurrentStreak: '連勝',
    statMaxStreak: '最大連勝',
    distributionTitle: '手数分布',
    resetStatsBtn: '戦績リセット',
    inMemoryNote: 'ページ内メモリのみ（localStorage 非使用）',
    rulesTitle: '遊び方',
    rulesIntro: `${MAX_ATTEMPTS} 回以内に ${WORD_LENGTH} 文字の英単語を当ててください。送信した単語は内蔵辞書で検証され、タイルの色でヒントが表示されます：`,
    ruleCorrectTitle: '位置も文字も一致',
    ruleCorrectDesc: 'その文字は正解に含まれ、位置も合っています。',
    rulePresentTitle: '文字は正解・位置違い',
    rulePresentDesc: 'その文字は正解に含まれますが、別の位置にあります。',
    ruleAbsentTitle: '正解に含まれない',
    ruleAbsentDesc: 'その文字は正解に含まれない（または必要数を超えている）ことを示します。',
    ruleDuplicateNote: '重複文字は厳密な2パス判定です。先に完全一致（位置・文字とも一致）を確定し、残りの文字数分だけ「位置違い」を割り当てます。',
    keyboardHint: '物理キーボード（A–Z、Enter、Backspace）と画面キーボードの両方に対応しています。',
    closeBtn: '閉じる',
    statusPlaying: 'プレイ中',
  },
}

function getTileColorClasses(state: LetterState, highContrast: boolean): string {
  if (state === 'correct') {
    return highContrast
      ? 'bg-orange-500 border-orange-500 text-white'
      : 'bg-emerald-600 border-emerald-600 text-white'
  }
  if (state === 'present') {
    return highContrast
      ? 'bg-sky-500 border-sky-500 text-white'
      : 'bg-amber-500 border-amber-500 text-white'
  }
  return 'bg-gray-500 dark:bg-gray-600 border-gray-500 dark:border-gray-600 text-white'
}

function getKeyColorClasses(state: KeyState, highContrast: boolean): string {
  if (state === 'correct') {
    return highContrast
      ? 'bg-orange-500 hover:bg-orange-600 text-white border-orange-500'
      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
  }
  if (state === 'present') {
    return highContrast
      ? 'bg-sky-500 hover:bg-sky-600 text-white border-sky-500'
      : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
  }
  if (state === 'absent') {
    return 'bg-gray-500/80 dark:bg-gray-700 text-white border-gray-500/80 dark:border-gray-700'
  }
  return 'bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-700'
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export default function WordGuessGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [todayKey] = useState<string>(() => getDateKey())
  const [game, setGame] = useState<GameState>(() =>
    createGameState({ mode: 'daily', dateKey: getDateKey() }),
  )
  const [stats, setStats] = useState<SessionStats>(() => createEmptyStats())
  const [highContrast, setHighContrast] = useState(false)
  const [showRules, setShowRules] = useState(false)
  const [showStats, setShowStats] = useState(false)

  // Animation state
  const [revealingRow, setRevealingRow] = useState<number | null>(null)
  const [revealedCount, setRevealedCount] = useState(0)
  const [shakeRow, setShakeRow] = useState<number | null>(null)
  const [bounceRow, setBounceRow] = useState<number | null>(null)
  const [popTile, setPopTile] = useState<{ row: number; col: number; tick: number } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const [showSummary, setShowSummary] = useState(false)

  const toastTimerRef = useRef<number | null>(null)
  const revealTimerRef = useRef<number | null>(null)
  const shakeTimerRef = useRef<number | null>(null)
  const bounceTimerRef = useRef<number | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const recordedGameRef = useRef<string | null>(null)
  const roundCounterRef = useRef(0)
  const currentRoundIdRef = useRef('daily-0')
  const popTickRef = useRef(0)

  // Keep daily board cached in memory so switching Daily <-> Random keeps today's progress
  const dailyCacheRef = useRef<GameState | null>(null)

  const clearTimers = useCallback(() => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current)
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current)
    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current)
    toastTimerRef.current = null
    revealTimerRef.current = null
    shakeTimerRef.current = null
    bounceTimerRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      clearTimers()
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [clearTimers])

  const showToast = useCallback((msg: string, duration = 2200) => {
    setToast(msg)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, duration)
  }, [])

  const triggerShake = useCallback((rowIdx: number) => {
    setShakeRow(rowIdx)
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current)
    shakeTimerRef.current = window.setTimeout(() => {
      setShakeRow(null)
      shakeTimerRef.current = null
    }, 520)
  }, [])

  // Keyboard colors only reflect revealed rows so colors don't spoil flip animation
  const revealedGuesses = useMemo(
    () => game.guesses.slice(0, revealedCount),
    [game.guesses, revealedCount],
  )
  const keyStates = useMemo(() => getKeyboardStates(revealedGuesses), [revealedGuesses])

  const shareText = useMemo(
    () =>
      buildShareText(game, {
        title: copy.shareTitle,
        dailyLabel: copy.shareDaily,
        randomLabel: copy.shareRandom,
        highContrast,
      }),
    [game, copy.shareTitle, copy.shareDaily, copy.shareRandom, highContrast],
  )

  const handleStartMode = useCallback(
    (mode: GameMode, forceNewRandom = false) => {
      clearTimers()
      setRevealingRow(null)
      setShakeRow(null)
      setBounceRow(null)
      setPopTile(null)
      setToast(null)
      setCopied(false)
      setCopyError(false)
      setShowSummary(false)

      if (game.mode === 'daily') {
        dailyCacheRef.current = game
      }

      if (mode === 'daily') {
        const cached = dailyCacheRef.current
        if (cached && cached.dateKey === todayKey) {
          setGame(cached)
          setRevealedCount(cached.guesses.length)
          currentRoundIdRef.current = `daily-${cached.dateKey}`
          if (cached.status !== 'playing') {
            setShowSummary(true)
          }
          return
        }
        const next = createGameState({
          mode: 'daily',
          dateKey: todayKey,
          hardMode: game.hardMode,
        })
        dailyCacheRef.current = next
        setGame(next)
        setRevealedCount(0)
        currentRoundIdRef.current = `daily-${todayKey}`
        return
      }

      // Random mode
      if (!forceNewRandom && game.mode === 'random' && game.status === 'playing') {
        return
      }
      roundCounterRef.current += 1
      currentRoundIdRef.current = `random-${roundCounterRef.current}`
      const next = createGameState({
        mode: 'random',
        dateKey: todayKey,
        hardMode: game.hardMode,
      })
      setGame(next)
      setRevealedCount(0)
    },
    [clearTimers, game, todayKey],
  )

  const handleLetter = useCallback(
    (ch: string) => {
      if (revealingRow !== null || game.status !== 'playing') return
      const next = inputLetter(game, ch)
      if (next !== game) {
        popTickRef.current += 1
        setPopTile({
          row: game.guesses.length,
          col: next.currentInput.length - 1,
          tick: popTickRef.current,
        })
        setGame(next)
        if (next.mode === 'daily') dailyCacheRef.current = next
      }
    },
    [game, revealingRow],
  )

  const handleDelete = useCallback(() => {
    if (revealingRow !== null || game.status !== 'playing') return
    const next = deleteLetter(game)
    if (next !== game) {
      setGame(next)
      if (next.mode === 'daily') dailyCacheRef.current = next
    }
  }, [game, revealingRow])

  const handleSubmit = useCallback(() => {
    if (revealingRow !== null) return
    if (game.status !== 'playing') return

    const rowIdx = game.guesses.length
    const result = submitGuess(game)
    if (!result.accepted) {
      setGame(result.state)
      if (result.feedback) {
        showToast(copy.feedbackMessage(result.feedback))
      }
      triggerShake(rowIdx)
      return
    }

    const next = result.state
    setGame(next)
    if (next.mode === 'daily') dailyCacheRef.current = next
    setRevealingRow(rowIdx)

    const totalRevealMs = WORD_LENGTH * 150 + 360
    const roundIdAtSubmit = currentRoundIdRef.current

    revealTimerRef.current = window.setTimeout(() => {
      setRevealingRow(null)
      setRevealedCount(next.guesses.length)
      revealTimerRef.current = null

      if (next.status === 'won' || next.status === 'lost') {
        if (recordedGameRef.current !== roundIdAtSubmit) {
          recordedGameRef.current = roundIdAtSubmit
          setStats(prev => recordGameResult(prev, next.status, next.guesses.length))
        }
        if (next.status === 'won') {
          setBounceRow(rowIdx)
          const msg = copy.winMessages[Math.min(next.guesses.length - 1, copy.winMessages.length - 1)]
          showToast(msg, 3000)
          bounceTimerRef.current = window.setTimeout(() => {
            setBounceRow(null)
            setShowSummary(true)
            bounceTimerRef.current = null
          }, 950)
        } else {
          showToast(`${copy.answerWasLabel}: ${next.target}`, 4000)
          setShowSummary(true)
        }
      }
    }, totalRevealMs)
  }, [game, revealingRow, copy, showToast, triggerShake])

  const handleKeyPress = useCallback(
    (key: string) => {
      if (key === 'ENTER') {
        handleSubmit()
      } else if (key === 'BACKSPACE') {
        handleDelete()
      } else {
        handleLetter(key)
      }
    },
    [handleSubmit, handleDelete, handleLetter],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }
      if (e.key === 'Enter') {
        if (game.status === 'playing') {
          e.preventDefault()
          handleSubmit()
        }
      } else if (e.key === 'Backspace') {
        if (game.status === 'playing') {
          e.preventDefault()
          handleDelete()
        }
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleLetter(e.key)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game.status, handleSubmit, handleDelete, handleLetter])

  const handleToggleHardMode = () => {
    if (game.guesses.length > 0 && game.status === 'playing') {
      showToast(copy.hardModeLockedHint)
      return
    }
    const next = setHardMode(game, !game.hardMode)
    if (next !== game) {
      setGame(next)
      if (next.mode === 'daily') dailyCacheRef.current = next
    }
  }

  const handleCopyShare = async () => {
    setCopyError(false)
    let ok = false
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareText)
        ok = true
      } else {
        ok = copyTextFallback(shareText)
      }
    } catch {
      ok = copyTextFallback(shareText)
    }
    if (ok) {
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false)
        copyTimerRef.current = null
      }, 2200)
    } else {
      setCopyError(true)
    }
  }

  const handleResetStats = () => {
    setStats(createEmptyStats())
  }

  const winRate = getWinRate(stats)
  const maxDist = Math.max(1, ...stats.distribution)
  const hardToggleLocked = game.guesses.length > 0 && game.status === 'playing'

  return (
    <ToolPage>
      <style>{`
        @keyframes wg-pop {
          0% { transform: scale(1); }
          50% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        @keyframes wg-shake {
          10%, 90% { transform: translateX(-2px); }
          20%, 80% { transform: translateX(4px); }
          30%, 50%, 70% { transform: translateX(-6px); }
          40%, 60% { transform: translateX(6px); }
        }
        @keyframes wg-flip {
          0% { transform: rotateX(0deg); }
          49% { transform: rotateX(90deg); }
          50% { transform: rotateX(90deg); }
          100% { transform: rotateX(0deg); }
        }
        @keyframes wg-bounce {
          0%, 20% { transform: translateY(0); }
          40% { transform: translateY(-18px); }
          50% { transform: translateY(4px); }
          60% { transform: translateY(-10px); }
          80% { transform: translateY(2px); }
          100% { transform: translateY(0); }
        }
        .wg-pop { animation: wg-pop 110ms ease-out; }
        .wg-shake { animation: wg-shake 480ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }
        .wg-flip { animation: wg-flip 520ms ease-in-out both; }
        .wg-bounce { animation: wg-bounce 760ms ease both; }
        @media (prefers-reduced-motion: reduce) {
          .wg-pop, .wg-shake, .wg-flip, .wg-bounce { animation: none !important; }
        }
      `}</style>

      <div className="flex flex-col gap-5">
        {/* Privacy banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200 text-sm">
          <div className="flex items-start sm:items-center gap-2">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 sm:mt-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong className="font-semibold">{copy.privacyBadge}：</strong>
              {copy.privacyNote}
            </span>
          </div>
          <span className="text-xs text-emerald-700/80 dark:text-emerald-300/80 whitespace-nowrap sm:text-right">
            {copy.dictCountLabel(ANSWER_WORDS.length, VALID_GUESSES.size)}
          </span>
        </div>

        {/* Main Game Card */}
        <div className="card p-4 sm:p-6 flex flex-col gap-5">
          {/* Controls Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleStartMode('daily')}
                className={game.mode === 'daily' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
              >
                <Calendar className="w-3.5 h-3.5" />
                {copy.dailyBtn}
              </button>
              <button
                type="button"
                onClick={() => handleStartMode('random', true)}
                className={game.mode === 'random' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
              >
                <Shuffle className="w-3.5 h-3.5" />
                {game.mode === 'random' ? copy.newWordBtn : copy.randomBtn}
              </button>
              <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                {game.mode === 'daily' ? copy.dayTag(game.dayNumber, game.dateKey) : copy.randomTag}
              </span>
              <span className="badge bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300">
                {copy.attemptsLabel(game.guesses.length, MAX_ATTEMPTS)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleHardMode}
                aria-pressed={game.hardMode}
                title={hardToggleLocked ? copy.hardModeLockedHint : copy.hardModeLabel}
                className={`btn btn-sm border ${
                  game.hardMode
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                } ${hardToggleLocked ? 'opacity-70' : ''}`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {copy.hardModeLabel}
              </button>
              <button
                type="button"
                onClick={() => setHighContrast(v => !v)}
                aria-pressed={highContrast}
                className={`btn btn-sm border ${
                  highContrast
                    ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {copy.highContrastLabel}
              </button>
              <button
                type="button"
                onClick={() => setShowStats(s => !s)}
                className="btn-secondary btn-sm"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                {copy.statsBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowRules(s => !s)}
                className="btn-secondary btn-sm"
              >
                <Info className="w-3.5 h-3.5" />
                {copy.rulesBtn}
              </button>
            </div>
          </div>

          {/* Inline Toast */}
          <div className="min-h-[2rem] flex items-center justify-center" aria-live="polite">
            {toast ? (
              <div className="px-4 py-1.5 rounded-lg bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-sm font-medium shadow-md">
                {toast}
              </div>
            ) : (
              <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                {game.status === 'playing' ? copy.keyboardHint : `${copy.answerWasLabel}: ${game.target}`}
              </div>
            )}
          </div>

          {/* 5×6 Board */}
          <div className="flex flex-col items-center gap-1.5 sm:gap-2 select-none" role="grid" aria-label={copy.shareTitle}>
            {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
              const submitted = game.guesses[rowIdx]
              const isActiveRow = !submitted && rowIdx === game.guesses.length && game.status === 'playing'
              const isShaking = shakeRow === rowIdx
              const isRevealing = revealingRow === rowIdx
              const isRowRevealed = submitted && rowIdx < revealedCount
              const isBouncing = bounceRow === rowIdx

              return (
                <div
                  key={rowIdx}
                  role="row"
                  className={`grid grid-cols-5 gap-1.5 sm:gap-2 ${isShaking ? 'wg-shake' : ''}`}
                >
                  {Array.from({ length: WORD_LENGTH }).map((__, colIdx) => {
                    const letter = submitted
                      ? submitted.word[colIdx]
                      : isActiveRow
                        ? game.currentInput[colIdx] ?? ''
                        : ''
                    const state = submitted ? submitted.states[colIdx] : null
                    const shouldShowColor = Boolean(state && (isRowRevealed || isRevealing))
                    const isPopping =
                      popTile !== null && popTile.row === rowIdx && popTile.col === colIdx

                    const colorClasses = shouldShowColor && state
                      ? getTileColorClasses(state, highContrast)
                      : letter
                        ? 'bg-white dark:bg-gray-900 border-gray-500 dark:border-gray-400 text-gray-900 dark:text-gray-100'
                        : 'bg-white dark:bg-gray-900/60 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100'

                    const animStyle = isRevealing
                      ? {
                          animationDelay: `${colIdx * 150}ms`,
                          transitionDelay: `${colIdx * 150 + 260}ms`,
                        }
                      : isBouncing
                        ? { animationDelay: `${colIdx * 90}ms` }
                        : undefined

                    return (
                      <div
                        key={isPopping ? `${colIdx}-${popTile.tick}` : colIdx}
                        role="gridcell"
                        aria-label={letter ? `${letter}${shouldShowColor && state ? ` ${state}` : ''}` : undefined}
                        style={animStyle}
                        className={`w-12 h-12 sm:w-14 sm:h-14 md:w-[60px] md:h-[60px] flex items-center justify-center border-2 rounded-md text-2xl sm:text-3xl font-bold uppercase transition-colors ${colorClasses} ${
                          isRevealing ? 'wg-flip' : ''
                        } ${isBouncing ? 'wg-bounce' : ''} ${isPopping ? 'wg-pop' : ''}`}
                      >
                        {letter}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>

          {/* Result Summary Panel */}
          {showSummary && game.status !== 'playing' && (
            <div className="mx-auto w-full max-w-lg rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {game.status === 'won' ? (
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <Trophy className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400">
                      <Frown className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {game.status === 'won' ? copy.wonTitle : copy.lostTitle}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {copy.answerWasLabel}:{' '}
                      <span className="font-mono font-bold tracking-widest text-gray-900 dark:text-white">
                        {game.target}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  aria-label={copy.closeBtn}
                  className="btn-icon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Inline quick stats */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 py-2">
                  <div className="text-xl font-bold tabular-nums">{stats.played}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statPlayed}</div>
                </div>
                <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 py-2">
                  <div className="text-xl font-bold tabular-nums">{winRate}%</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statWinRate}</div>
                </div>
                <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 py-2">
                  <div className="text-xl font-bold tabular-nums">{stats.currentStreak}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statCurrentStreak}</div>
                </div>
                <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 py-2">
                  <div className="text-xl font-bold tabular-nums">{stats.maxStreak}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statMaxStreak}</div>
                </div>
              </div>

              {/* Share actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="btn-primary flex-1 min-w-[140px]"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? copy.copiedBtn : copy.shareBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleStartMode('random', true)}
                  className="btn-secondary flex-1 min-w-[140px]"
                >
                  <RotateCcw className="w-4 h-4" />
                  {game.mode === 'daily' ? copy.playRandomBtn : copy.playAgainBtn}
                </button>
                {game.mode === 'random' && (
                  <button
                    type="button"
                    onClick={() => handleStartMode('daily')}
                    className="btn-secondary"
                  >
                    <Calendar className="w-4 h-4" />
                    {copy.backToDailyBtn}
                  </button>
                )}
              </div>

              {copyError && (
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs text-rose-600 dark:text-rose-400">{copy.copyFailed}</p>
                  <textarea
                    readOnly
                    value={shareText}
                    rows={game.guesses.length + 2}
                    className="input-field font-mono text-xs"
                  />
                </div>
              )}
            </div>
          )}

          {/* On-screen Virtual Keyboard */}
          <div className="flex flex-col gap-1.5 sm:gap-2 max-w-xl w-full mx-auto pt-1 select-none">
            {KEYBOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center justify-center gap-1 sm:gap-1.5">
                {row.map(key => {
                  const isAction = key === 'ENTER' || key === 'BACKSPACE'
                  const keyState: KeyState = isAction ? 'unused' : keyStates[key] ?? 'unused'
                  const classes = getKeyColorClasses(keyState, highContrast)

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeyPress(key)}
                      disabled={revealingRow !== null}
                      aria-label={
                        key === 'BACKSPACE'
                          ? copy.backspaceAria
                          : key === 'ENTER'
                            ? copy.enterKey
                            : key
                      }
                      className={`h-11 sm:h-12 rounded-md border font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center active:scale-95 ${
                        isAction ? 'px-2.5 sm:px-4 min-w-[52px] sm:min-w-[68px]' : 'flex-1 max-w-[44px] min-w-[26px]'
                      } ${classes} disabled:opacity-60`}
                    >
                      {key === 'BACKSPACE' ? (
                        <Delete className="w-4 h-4 sm:w-5 sm:h-5" />
                      ) : key === 'ENTER' ? (
                        <span className="inline-flex items-center gap-1">
                          <CornerDownLeft className="w-3.5 h-3.5 hidden sm:inline" />
                          <span>{copy.enterKey}</span>
                        </span>
                      ) : (
                        key
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Session Stats Panel */}
        {showStats && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">{copy.statsTitle}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.inMemoryNote}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleResetStats} className="btn-secondary btn-sm">
                  <Trash2 className="w-3.5 h-3.5" />
                  {copy.resetStatsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStats(false)}
                  aria-label={copy.closeBtn}
                  className="btn-icon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 py-3">
                <div className="text-2xl font-bold tabular-nums">{stats.played}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statPlayed}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 py-3">
                <div className="text-2xl font-bold tabular-nums">{winRate}%</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statWinRate}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 py-3">
                <div className="text-2xl font-bold tabular-nums">{stats.currentStreak}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statCurrentStreak}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 py-3">
                <div className="text-2xl font-bold tabular-nums">{stats.maxStreak}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statMaxStreak}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {copy.distributionTitle}
              </h3>
              <div className="flex flex-col gap-1.5">
                {stats.distribution.map((count, idx) => {
                  const pct = count > 0 ? Math.max(8, Math.round((count / maxDist) * 100)) : 0
                  const isCurrentWinBar = game.status === 'won' && game.guesses.length === idx + 1
                  return (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <span className="w-4 text-right font-mono font-semibold text-gray-600 dark:text-gray-400">
                        {idx + 1}
                      </span>
                      <div className="flex-1 h-6 bg-gray-100 dark:bg-gray-800 rounded overflow-hidden">
                        {count > 0 ? (
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full flex items-center justify-end pr-2 font-bold text-white tabular-nums ${
                              isCurrentWinBar
                                ? highContrast
                                  ? 'bg-orange-500'
                                  : 'bg-emerald-600'
                                : 'bg-gray-500 dark:bg-gray-600'
                            }`}
                          >
                            {count}
                          </div>
                        ) : (
                          <div className="h-full flex items-center pl-2 text-gray-400 dark:text-gray-500 tabular-nums">
                            0
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Rules Panel */}
        <div className={`card p-4 sm:p-5 flex flex-col gap-3 ${showRules ? 'ring-2 ring-brand-500/40' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">{copy.rulesTitle}</h2>
            {showRules && (
              <button
                type="button"
                onClick={() => setShowRules(false)}
                aria-label={copy.closeBtn}
                className="btn-icon"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{copy.rulesIntro}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
              <div
                className={`w-8 h-8 rounded flex items-center justify-center font-bold text-white flex-shrink-0 ${
                  highContrast ? 'bg-orange-500' : 'bg-emerald-600'
                }`}
              >
                A
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">{copy.ruleCorrectTitle}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{copy.ruleCorrectDesc}</div>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
              <div
                className={`w-8 h-8 rounded flex items-center justify-center font-bold text-white flex-shrink-0 ${
                  highContrast ? 'bg-sky-500' : 'bg-amber-500'
                }`}
              >
                B
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">{copy.rulePresentTitle}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{copy.rulePresentDesc}</div>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
              <div className="w-8 h-8 rounded flex items-center justify-center font-bold text-white bg-gray-500 dark:bg-gray-600 flex-shrink-0">
                C
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">{copy.ruleAbsentTitle}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{copy.ruleAbsentDesc}</div>
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{copy.ruleDuplicateNote}</p>
        </div>
      </div>
    </ToolPage>
  )
}
