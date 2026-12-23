import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import {
  Coins,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  BarChart3,
  History,
  AlertCircle,
  Zap,
  Info,
  Flame,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MIN_FLIP_COUNT,
  MAX_FLIP_COUNT,
  MAX_HISTORY_DISPLAY,
  isCryptoRngAvailable,
  flipCoinOnce,
  flipCoinBatch,
  validateFlipCountInput,
  computeCoinFlipStats,
  computeNextCoinRotation,
  formatTimestamp,
  formatSequenceText,
  formatCoinFlipSummary,
  type CoinFace,
  type CoinFlipRecord,
  type FlipCountErrorCode,
} from '../../lib/coinFlip'

interface CoinFlipLocale {
  privacyBadge: string
  privacyNote: string
  randomnessTitle: string
  randomnessCryptoNote: string
  randomnessFallbackNote: string
  heads: string
  tails: string
  headsShort: string
  tailsShort: string
  headsEmblem: string
  tailsEmblem: string
  readyTitle: string
  readyHint: string
  flippingLabel: string
  flipOnceBtn: string
  flip10Btn: string
  flip100Btn: string
  customBatchLabel: string
  customBatchPlaceholder: string
  customBatchBtn: string
  customBatchHint: string
  resetBtn: string
  shortcutHint: string
  lastBatchBadge: (count: number, heads: number, tails: number) => string
  statsTitle: string
  statTotal: string
  statHeads: string
  statTails: string
  statLongestStreak: string
  statLongestHeads: string
  statLongestTails: string
  statCurrentStreak: string
  ratioTitle: string
  ratioBalancedHint: string
  copySummary: string
  copySequence: string
  historyTitle: string
  historyCountUnit: string
  historyTruncated: (shown: number, total: number) => string
  emptyHistoryTitle: string
  emptyHistoryHint: string
  batchTag: (n: number) => string
  sequenceStripTitle: string
  summaryTitle: string
  errors: Record<FlipCountErrorCode, string>
}

const LOCALES: Record<Language, CoinFlipLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有抛掷均在当前浏览器内存中完成，零网络请求，不上传、不持久化，刷新页面即清空。',
    randomnessTitle: '随机性说明',
    randomnessCryptoNote: '默认使用浏览器 Web Crypto API（crypto.getRandomValues）生成 53 位均匀随机浮点数，[0, 0.5) 判定为正面，[0.5, 1) 判定为反面，每次抛掷相互独立且理论概率各为 50%。',
    randomnessFallbackNote: '当前环境不支持 Web Crypto API，已自动降级为 Math.random()，[0, 0.5) 为正面，[0.5, 1) 为反面。',
    heads: '正面 (Heads)',
    tails: '反面 (Tails)',
    headsShort: '正',
    tailsShort: '反',
    headsEmblem: '正面',
    tailsEmblem: '反面',
    readyTitle: '准备就绪',
    readyHint: '点击硬币、「抛 1 次」或按空格键开始，也可一键连抛 10 / 100 次或自定义次数。',
    flippingLabel: '翻转中…',
    flipOnceBtn: '抛 1 次',
    flip10Btn: '连抛 10 次',
    flip100Btn: '连抛 100 次',
    customBatchLabel: '自定义连抛次数',
    customBatchPlaceholder: `${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT}`,
    customBatchBtn: '连抛',
    customBatchHint: `支持 ${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT} 次整数`,
    resetBtn: '重置',
    shortcutHint: '快捷键：按 Space 抛 1 次',
    lastBatchBadge: (count, heads, tails) => `本轮连抛 ${count} 次：正面 ${heads} / 反面 ${tails}`,
    statsTitle: '抛掷统计',
    statTotal: '总抛掷次数',
    statHeads: '正面次数',
    statTails: '反面次数',
    statLongestStreak: '最长连串',
    statLongestHeads: '最长连续正面',
    statLongestTails: '最长连续反面',
    statCurrentStreak: '当前连串',
    ratioTitle: '正反面占比分布',
    ratioBalancedHint: '大数定律参考线：50%',
    copySummary: '复制结果',
    copySequence: '复制序列',
    historyTitle: '抛掷历史',
    historyCountUnit: '次',
    historyTruncated: (shown, total) => `仅展示最近 ${shown} 条（总计 ${total} 次，统计仍按全部记录计算）`,
    emptyHistoryTitle: '暂无抛掷记录',
    emptyHistoryHint: '开始抛硬币后，这里将按时间倒序显示每次结果与连抛批次。',
    batchTag: n => `连抛 ${n}`,
    sequenceStripTitle: '最近序列速览（旧 → 新）',
    summaryTitle: '抛硬币统计结果',
    errors: {
      empty: `请输入抛掷次数（${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT} 的整数）`,
      invalid_number: `请输入有效的数字（${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT} 的整数）`,
      not_integer: `抛掷次数必须为整数（${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT}）`,
      too_small: `抛掷次数不能小于 ${MIN_FLIP_COUNT}`,
      too_large: `单次连抛最多支持 ${MAX_FLIP_COUNT} 次`,
    },
  },
  'en-US': {
    privacyBadge: '100% Local · No Uploads or Storage',
    privacyNote: 'Every flip runs entirely in browser memory with zero network requests, no uploads, and no persistence. Refreshing clears all records.',
    randomnessTitle: 'Randomness Note',
    randomnessCryptoNote: 'Uses Web Crypto API (crypto.getRandomValues) to draw a uniform 53-bit float in [0, 1): [0, 0.5) yields Heads and [0.5, 1) yields Tails. Each flip is independent with an equal 50% probability.',
    randomnessFallbackNote: 'Web Crypto API is unavailable in this environment; falling back to Math.random() with [0, 0.5) = Heads and [0.5, 1) = Tails.',
    heads: 'Heads',
    tails: 'Tails',
    headsShort: 'H',
    tailsShort: 'T',
    headsEmblem: 'HEADS',
    tailsEmblem: 'TAILS',
    readyTitle: 'Ready to Flip',
    readyHint: 'Click the coin, press Flip Once, or hit Space. You can also batch flip 10, 100, or a custom count.',
    flippingLabel: 'Flipping…',
    flipOnceBtn: 'Flip Once',
    flip10Btn: 'Flip 10',
    flip100Btn: 'Flip 100',
    customBatchLabel: 'Custom Batch Flips',
    customBatchPlaceholder: `${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT}`,
    customBatchBtn: 'Flip N',
    customBatchHint: `Integer between ${MIN_FLIP_COUNT} and ${MAX_FLIP_COUNT}`,
    resetBtn: 'Reset',
    shortcutHint: 'Shortcut: Press Space to flip once',
    lastBatchBadge: (count, heads, tails) => `Last batch (${count}): ${heads} Heads / ${tails} Tails`,
    statsTitle: 'Statistics',
    statTotal: 'Total Flips',
    statHeads: 'Heads',
    statTails: 'Tails',
    statLongestStreak: 'Longest Streak',
    statLongestHeads: 'Longest Heads',
    statLongestTails: 'Longest Tails',
    statCurrentStreak: 'Current Streak',
    ratioTitle: 'Heads vs Tails Ratio',
    ratioBalancedHint: '50% theoretical midline',
    copySummary: 'Copy Results',
    copySequence: 'Copy Sequence',
    historyTitle: 'Flip History',
    historyCountUnit: 'flips',
    historyTruncated: (shown, total) => `Showing latest ${shown} of ${total} flips (stats include all records)`,
    emptyHistoryTitle: 'No flips yet',
    emptyHistoryHint: 'Flip the coin to record results and batch history here (newest first).',
    batchTag: n => `Batch ${n}`,
    sequenceStripTitle: 'Recent Sequence (Old → New)',
    summaryTitle: 'Coin Flip Summary',
    errors: {
      empty: `Please enter a flip count (integer ${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT})`,
      invalid_number: `Please enter a valid number (integer ${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT})`,
      not_integer: `Flip count must be an integer (${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT})`,
      too_small: `Flip count must be at least ${MIN_FLIP_COUNT}`,
      too_large: `Flip count cannot exceed ${MAX_FLIP_COUNT}`,
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル実行 · 送信・保存なし',
    privacyNote: 'すべてのコイントスはブラウザ内のメモリで完結し、通信・アップロード・保存は一切行いません。再読み込みで履歴は消去されます。',
    randomnessTitle: '乱数について',
    randomnessCryptoNote: 'Web Crypto API（crypto.getRandomValues）で 53 ビット一様乱数 [0, 1) を生成し、[0, 0.5) を表、[0.5, 1) を裏として独立に判定します（理論確率 各 50%）。',
    randomnessFallbackNote: 'Web Crypto API が利用できないため Math.random() にフォールバックします（[0, 0.5) = 表、[0.5, 1) = 裏）。',
    heads: '表 (Heads)',
    tails: '裏 (Tails)',
    headsShort: '表',
    tailsShort: '裏',
    headsEmblem: '表',
    tailsEmblem: '裏',
    readyTitle: '準備完了',
    readyHint: 'コインをクリック、「1回投げる」、または Space キーで開始。10回・100回・任意回数の一括コイントスにも対応。',
    flippingLabel: '回転中…',
    flipOnceBtn: '1回投げる',
    flip10Btn: '10回投げる',
    flip100Btn: '100回投げる',
    customBatchLabel: 'カスタム連続回数',
    customBatchPlaceholder: `${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT}`,
    customBatchBtn: '連続実行',
    customBatchHint: `${MIN_FLIP_COUNT}〜${MAX_FLIP_COUNT} の整数`,
    resetBtn: 'リセット',
    shortcutHint: 'ショートカット：Space キーで1回投げる',
    lastBatchBadge: (count, heads, tails) => `直近 ${count} 回：表 ${heads} / 裏 ${tails}`,
    statsTitle: '統計',
    statTotal: '総回数',
    statHeads: '表の回数',
    statTails: '裏の回数',
    statLongestStreak: '最長連続',
    statLongestHeads: '最長連続（表）',
    statLongestTails: '最長連続（裏）',
    statCurrentStreak: '現在の連続',
    ratioTitle: '表・裏の割合',
    ratioBalancedHint: '理論基準線：50%',
    copySummary: '結果をコピー',
    copySequence: '履歴をコピー',
    historyTitle: '履歴一覧',
    historyCountUnit: '回',
    historyTruncated: (shown, total) => `最新 ${shown} 件を表示（全 ${total} 回・統計は全件対象）`,
    emptyHistoryTitle: 'まだ履歴がありません',
    emptyHistoryHint: 'コイントスを行うと、最新の順で結果と連続実行バッチが表示されます。',
    batchTag: n => `${n}回連続`,
    sequenceStripTitle: '直近シーケンス（古 → 新）',
    summaryTitle: 'コイントス統計結果',
    errors: {
      empty: `回数を入力してください（${MIN_FLIP_COUNT}〜${MAX_FLIP_COUNT} の整数）`,
      invalid_number: `有効な数値を入力してください（${MIN_FLIP_COUNT}〜${MAX_FLIP_COUNT} の整数）`,
      not_integer: `回数は整数で入力してください（${MIN_FLIP_COUNT}〜${MAX_FLIP_COUNT}）`,
      too_small: `回数は ${MIN_FLIP_COUNT} 以上にしてください`,
      too_large: `1回の連続実行は最大 ${MAX_FLIP_COUNT} 回までです`,
    },
  },
}

const FLIP_ANIM_MS = 850
const REDUCED_ANIM_MS = 120

export default function CoinFlip() {
  const { language } = useI18n()
  const txt = LOCALES[language] || LOCALES['zh-CN']

  // Chronological order: oldest first, newest last
  const [records, setRecords] = useState<CoinFlipRecord[]>([])
  const [rotationDeg, setRotationDeg] = useState<number>(0)
  const [isFlipping, setIsFlipping] = useState<boolean>(false)
  const [pendingFace, setPendingFace] = useState<CoinFace | null>(null)
  const [lastBatchInfo, setLastBatchInfo] = useState<{
    count: number
    heads: number
    tails: number
  } | null>(null)
  const [customCountInput, setCustomCountInput] = useState<string>('20')
  const [batchError, setBatchError] = useState<string | null>(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false)

  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasCrypto = useMemo(() => isCryptoRngAvailable(), [])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener?.('change', handler)
    return () => {
      mq.removeEventListener?.('change', handler)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current)
    }
  }, [])

  const stats = useMemo(() => computeCoinFlipStats(records), [records])
  const latestRecord = records.length > 0 ? records[records.length - 1] : null

  const animDurationMs = prefersReducedMotion ? REDUCED_ANIM_MS : FLIP_ANIM_MS

  const startCoinAnimation = useCallback(
    (targetFace: CoinFace, onComplete: () => void) => {
      if (animTimerRef.current) {
        clearTimeout(animTimerRef.current)
        animTimerRef.current = null
      }
      setIsFlipping(true)
      setPendingFace(targetFace)
      setRotationDeg(prev => computeNextCoinRotation(prev, targetFace, prefersReducedMotion ? 1 : 5))

      animTimerRef.current = setTimeout(() => {
        setIsFlipping(false)
        setPendingFace(null)
        onComplete()
        animTimerRef.current = null
      }, animDurationMs)
    },
    [animDurationMs, prefersReducedMotion]
  )

  const handleFlipOnce = useCallback(() => {
    setBatchError(null)
    const record = flipCoinOnce()
    setLastBatchInfo(null)
    startCoinAnimation(record.face, () => {
      setRecords(prev => [...prev, record])
    })
  }, [startCoinAnimation])

  const handleFlipBatch = useCallback(
    (count: number) => {
      setBatchError(null)
      try {
        const result = flipCoinBatch(count)
        const lastFace = result.records[result.records.length - 1].face
        setLastBatchInfo({
          count: result.stats.total,
          heads: result.stats.heads,
          tails: result.stats.tails,
        })
        startCoinAnimation(lastFace, () => {
          setRecords(prev => [...prev, ...result.records])
        })
      } catch (err) {
        setBatchError(err instanceof Error ? err.message : txt.errors.invalid_number)
      }
    },
    [startCoinAnimation, txt.errors.invalid_number]
  )

  const handleCustomBatchSubmit = useCallback(() => {
    const validation = validateFlipCountInput(customCountInput)
    if ('code' in validation) {
      setBatchError(txt.errors[validation.code])
      return
    }
    handleFlipBatch(validation.count)
  }, [customCountInput, handleFlipBatch, txt.errors])

  const handleReset = useCallback(() => {
    if (animTimerRef.current) {
      clearTimeout(animTimerRef.current)
      animTimerRef.current = null
    }
    setIsFlipping(false)
    setPendingFace(null)
    setRecords([])
    setLastBatchInfo(null)
    setBatchError(null)
    setRotationDeg(0)
  }, [])

  // Keyboard shortcut: Space to flip once when not typing in inputs or focused on buttons
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          tag === 'BUTTON' ||
          target.isContentEditable
        ) {
          return
        }
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault()
        handleFlipOnce()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleFlipOnce])

  const copyLabels = useMemo(
    () => ({
      title: txt.summaryTitle,
      total: txt.statTotal,
      heads: txt.heads,
      tails: txt.tails,
      headsShort: txt.headsShort,
      tailsShort: txt.tailsShort,
      longestStreak: txt.statLongestStreak,
      longestHeadsStreak: txt.statLongestHeads,
      longestTailsStreak: txt.statLongestTails,
      currentStreak: txt.statCurrentStreak,
      sequence: txt.historyTitle,
      truncatedNote: txt.historyTruncated,
    }),
    [txt]
  )

  const summaryCopyText = useMemo(
    () => formatCoinFlipSummary(stats, records, copyLabels, MAX_HISTORY_DISPLAY),
    [stats, records, copyLabels]
  )

  const sequenceCopyText = useMemo(
    () => formatSequenceText(records, txt.headsShort, txt.tailsShort, MAX_HISTORY_DISPLAY).text,
    [records, txt.headsShort, txt.tailsShort]
  )

  const recentStripRecords = useMemo(() => records.slice(-60), [records])

  const displayedHistory = useMemo(() => {
    const startIdx = Math.max(0, records.length - MAX_HISTORY_DISPLAY)
    const rows: Array<{ record: CoinFlipRecord; seqNumber: number }> = []
    for (let i = records.length - 1; i >= startIdx; i--) {
      rows.push({ record: records[i], seqNumber: i + 1 })
    }
    return rows
  }, [records])

  const formatFaceLabel = (face: CoinFace | null) =>
    face === 'heads' ? txt.heads : face === 'tails' ? txt.tails : '—'

  const activeHeadlineFace: CoinFace | null = isFlipping
    ? null
    : (pendingFace ?? latestRecord?.face ?? null)

  return (
    <ToolPage>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Privacy & Randomness Top Bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70">
            <ShieldCheck className="w-3.5 h-3.5" />
            {txt.privacyBadge}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70">
            <Sparkles className="w-3.5 h-3.5" />
            {hasCrypto ? 'Web Crypto CSPRNG' : 'Math.random()'}
          </span>
          <span className="text-gray-500 dark:text-gray-400">{txt.privacyNote}</span>
        </div>

        {/* Main Grid: Coin Stage + Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 3D Coin Stage */}
          <div className="lg:col-span-7 card p-6 sm:p-8 flex flex-col items-center justify-between gap-6">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {txt.heads} / {txt.tails}
              </span>
              {records.length > 0 && (
                <CopyButton text={summaryCopyText} label={txt.copySummary} />
              )}
            </div>

            {/* 3D Coin Container */}
            <div className="flex flex-col items-center gap-5 py-2">
              <button
                type="button"
                onClick={handleFlipOnce}
                aria-label={txt.flipOnceBtn}
                className="group relative focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/40 rounded-full cursor-pointer select-none"
                style={{ perspective: '1000px' }}
              >
                {/* Soft shadow beneath coin */}
                <div
                  className={`w-44 h-44 sm:w-52 sm:h-52 relative transition-transform ${
                    isFlipping && !prefersReducedMotion ? '-translate-y-4 scale-105' : 'translate-y-0 scale-100 group-hover:scale-[1.03]'
                  }`}
                  style={{
                    transitionDuration: `${Math.round(animDurationMs / 2)}ms`,
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <div
                    className="w-full h-full relative"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `rotateY(${rotationDeg}deg)`,
                      transitionProperty: 'transform',
                      transitionDuration: `${animDurationMs}ms`,
                      transitionTimingFunction: 'cubic-bezier(0.18, 0.88, 0.3, 1)',
                    }}
                  >
                    {/* HEADS face (0 deg mod 360) */}
                    <div
                      className="absolute inset-0 rounded-full border-[6px] border-amber-200 dark:border-amber-300/80 shadow-xl flex items-center justify-center bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-amber-950"
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <div className="w-[82%] h-[82%] rounded-full border-2 border-dashed border-amber-900/35 flex flex-col items-center justify-center gap-1 bg-amber-300/25 shadow-inner">
                        <Sparkles className="w-8 h-8 sm:w-9 sm:h-9 text-amber-900/80" />
                        <span className="text-2xl sm:text-3xl font-black tracking-tight">
                          {txt.headsEmblem}
                        </span>
                        <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-amber-900/70">
                          H · 50%
                        </span>
                      </div>
                    </div>

                    {/* TAILS face (180 deg mod 360) */}
                    <div
                      className="absolute inset-0 rounded-full border-[6px] border-slate-100 dark:border-slate-300/80 shadow-xl flex items-center justify-center bg-gradient-to-br from-slate-200 via-slate-300 to-slate-500 text-slate-900"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                    >
                      <div className="w-[82%] h-[82%] rounded-full border-2 border-dashed border-slate-700/35 flex flex-col items-center justify-center gap-1 bg-white/25 shadow-inner">
                        <Coins className="w-8 h-8 sm:w-9 sm:h-9 text-slate-800/80" />
                        <span className="text-2xl sm:text-3xl font-black tracking-tight">
                          {txt.tailsEmblem}
                        </span>
                        <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-700/80">
                          T · 50%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </button>

              {/* Result Headline */}
              <div className="text-center space-y-1.5 min-h-[68px] flex flex-col items-center justify-center">
                {isFlipping ? (
                  <div className="text-xl sm:text-2xl font-bold text-brand-600 dark:text-brand-400 animate-pulse">
                    {txt.flippingLabel}
                  </div>
                ) : activeHeadlineFace ? (
                  <>
                    <div
                      className={`text-2xl sm:text-3xl font-black tracking-tight ${
                        activeHeadlineFace === 'heads'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {formatFaceLabel(activeHeadlineFace)}
                    </div>
                    {lastBatchInfo ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/70">
                        <Zap className="w-3.5 h-3.5" />
                        {txt.lastBatchBadge(
                          lastBatchInfo.count,
                          lastBatchInfo.heads,
                          lastBatchInfo.tails
                        )}
                      </div>
                    ) : (
                      latestRecord && (
                        <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                          #{records.length} · {formatTimestamp(latestRecord.timestamp)}
                        </div>
                      )
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-xl font-bold text-gray-800 dark:text-gray-100">
                      {txt.readyTitle}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm leading-relaxed">
                      {txt.readyHint}
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="w-full pt-3 border-t border-gray-100 dark:border-gray-800 text-center text-xs text-gray-500 dark:text-gray-400">
              {txt.shortcutHint}
            </div>
          </div>

          {/* Controls Card */}
          <div className="lg:col-span-5 card p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Primary Action */}
              <button
                type="button"
                onClick={handleFlipOnce}
                className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Coins className="w-5 h-5" />
                <span>{txt.flipOnceBtn}</span>
              </button>

              {/* Quick Batch Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleFlipBatch(10)}
                  className="py-2.5 px-3 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 active:scale-[0.98] text-amber-900 dark:text-amber-200 font-semibold text-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <Zap className="w-4 h-4" />
                  <span>{txt.flip10Btn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFlipBatch(100)}
                  className="py-2.5 px-3 rounded-xl border border-indigo-300 dark:border-indigo-700/80 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/70 active:scale-[0.98] text-indigo-900 dark:text-indigo-200 font-semibold text-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <Zap className="w-4 h-4" />
                  <span>{txt.flip100Btn}</span>
                </button>
              </div>

              {/* Custom Batch N */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="coin-custom-count" className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {txt.customBatchLabel}
                  </label>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {txt.customBatchHint}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="coin-custom-count"
                    type="number"
                    min={MIN_FLIP_COUNT}
                    max={MAX_FLIP_COUNT}
                    step={1}
                    value={customCountInput}
                    onChange={e => {
                      setCustomCountInput(e.target.value)
                      if (batchError) setBatchError(null)
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleCustomBatchSubmit()
                    }}
                    placeholder={txt.customBatchPlaceholder}
                    className="input-field font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={handleCustomBatchSubmit}
                    className="btn-secondary shrink-0 px-4"
                  >
                    {txt.customBatchBtn}
                  </button>
                </div>
                {batchError && (
                  <p className="error-text mt-1 text-xs">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{batchError}</span>
                  </p>
                )}
              </div>

              {/* Reset */}
              <button
                type="button"
                onClick={handleReset}
                disabled={records.length === 0 && !isFlipping}
                className="w-full btn-ghost border border-gray-200 dark:border-gray-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{txt.resetBtn}</span>
              </button>
            </div>

            {/* Randomness Explanation Card */}
            <div className="rounded-xl p-3.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/70 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
                <Info className="w-3.5 h-3.5 text-brand-500" />
                <span>{txt.randomnessTitle}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400">
                {hasCrypto ? txt.randomnessCryptoNote : txt.randomnessFallbackNote}
              </p>
            </div>
          </div>
        </div>

        {/* Statistics & Ratio Bar */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <BarChart3 className="w-4 h-4 text-brand-500" />
              <span>{txt.statsTitle}</span>
            </div>
            {records.length > 0 && (
              <CopyButton text={summaryCopyText} label={txt.copySummary} />
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statTotal}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {stats.total}
              </div>
            </div>

            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-3.5">
              <div className="text-xs text-amber-800 dark:text-amber-300">{txt.statHeads}</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  {stats.heads}
                </span>
                <span className="text-xs font-mono text-amber-700/80 dark:text-amber-400/80">
                  {stats.total > 0 ? `${stats.headsPercent.toFixed(1)}%` : '0.0%'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5">
              <div className="text-xs text-slate-700 dark:text-slate-300">{txt.statTails}</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-800 dark:text-slate-100">
                  {stats.tails}
                </span>
                <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                  {stats.total > 0 ? `${stats.tailsPercent.toFixed(1)}%` : '0.0%'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 p-3.5">
              <div className="text-xs text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                {txt.statLongestStreak}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {stats.longestStreak.length}
                </span>
                {stats.longestStreak.face && (
                  <span className="text-xs font-medium text-indigo-600/80 dark:text-indigo-400">
                    {stats.longestStreak.face === 'heads' ? txt.headsShort : txt.tailsShort}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statLongestHeads}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                {stats.longestHeadsStreak}
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statLongestTails}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                {stats.longestTailsStreak}
              </div>
            </div>
          </div>

          {/* Heads vs Tails Ratio Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">{txt.ratioTitle}</span>
              <span className="text-gray-500 dark:text-gray-400">
                {stats.total > 0 && stats.currentStreak.face
                  ? `${txt.statCurrentStreak}: ${stats.currentStreak.length} (${stats.currentStreak.face === 'heads' ? txt.headsShort : txt.tailsShort})`
                  : txt.ratioBalancedHint}
              </span>
            </div>

            <div className="relative h-7 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex">
              {stats.total === 0 ? (
                <>
                  <div className="w-1/2 bg-amber-200/40 dark:bg-amber-900/20 flex items-center justify-center text-[11px] font-mono text-amber-800/70 dark:text-amber-400/70">
                    {txt.headsShort} 50%
                  </div>
                  <div className="w-1/2 bg-slate-200/60 dark:bg-slate-700/30 flex items-center justify-center text-[11px] font-mono text-slate-600/80 dark:text-slate-400/80">
                    {txt.tailsShort} 50%
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 font-mono font-bold text-[11px] flex items-center justify-center overflow-hidden transition-all duration-300"
                    style={{ width: `${stats.headsPercent}%` }}
                  >
                    {stats.headsPercent >= 12 && `${txt.headsShort} ${stats.headsPercent.toFixed(1)}%`}
                  </div>
                  <div
                    className="h-full bg-gradient-to-r from-slate-400 to-slate-600 text-white font-mono font-bold text-[11px] flex items-center justify-center overflow-hidden transition-all duration-300"
                    style={{ width: `${stats.tailsPercent}%` }}
                  >
                    {stats.tailsPercent >= 12 && `${txt.tailsShort} ${stats.tailsPercent.toFixed(1)}%`}
                  </div>
                </>
              )}
              {/* 50% Reference Midline */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2 bg-gray-900/25 dark:bg-white/30"
                title={txt.ratioBalancedHint}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400">
              <span>
                {txt.headsShort}: {stats.heads} ({stats.headsPercent.toFixed(1)}%)
              </span>
              <span>50%</span>
              <span>
                {txt.tailsShort}: {stats.tails} ({stats.tailsPercent.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Recent Compact Sequence Strip */}
          {recentStripRecords.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {txt.sequenceStripTitle}
                </span>
                <CopyButton text={sequenceCopyText} label={txt.copySequence} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentStripRecords.map((item, idx) => (
                  <span
                    key={item.id}
                    title={`#${records.length - recentStripRecords.length + idx + 1}: ${formatFaceLabel(item.face)}`}
                    className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center select-none border ${
                      item.face === 'heads'
                        ? 'bg-amber-200/90 text-amber-950 border-amber-400/80 dark:bg-amber-500/30 dark:text-amber-200 dark:border-amber-500/60'
                        : 'bg-slate-200 text-slate-800 border-slate-400/70 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-500'
                    }`}
                  >
                    {item.face === 'heads' ? txt.headsShort : txt.tailsShort}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* History List */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                {txt.historyTitle}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {records.length} {txt.historyCountUnit}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {records.length > 0 && (
                <CopyButton text={sequenceCopyText} label={txt.copySequence} />
              )}
              <button
                type="button"
                onClick={handleReset}
                disabled={records.length === 0}
                className="btn-ghost btn-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{txt.resetBtn}</span>
              </button>
            </div>
          </div>

          {records.length > MAX_HISTORY_DISPLAY && (
            <div className="px-5 py-2 text-xs bg-amber-50/60 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 border-b border-amber-100 dark:border-amber-900/40">
              {txt.historyTruncated(MAX_HISTORY_DISPLAY, records.length)}
            </div>
          )}

          {records.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">
              <Coins className="w-7 h-7 mx-auto mb-2 opacity-35" />
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {txt.emptyHistoryTitle}
              </div>
              <p className="mt-1 text-xs">{txt.emptyHistoryHint}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-96 overflow-y-auto">
              {displayedHistory.map(({ record, seqNumber }) => (
                <div
                  key={record.id}
                  className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-gray-400 dark:text-gray-500 w-10 shrink-0 tabular-nums">
                      #{seqNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        record.face === 'heads'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                          : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          record.face === 'heads' ? 'bg-amber-500' : 'bg-slate-500 dark:bg-slate-300'
                        }`}
                      />
                      {formatFaceLabel(record.face)}
                    </span>
                    {record.batchSize && record.batchSize > 1 && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                        {txt.batchTag(record.batchSize)}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-gray-400 dark:text-gray-500 tabular-nums shrink-0">
                    {formatTimestamp(record.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
