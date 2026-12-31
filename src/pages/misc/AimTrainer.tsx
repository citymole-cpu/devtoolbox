import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  CheckCircle2,
  Clock,
  Crosshair,
  Gauge,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  XCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_ARENA_HEIGHT,
  DEFAULT_ARENA_WIDTH,
  DEFAULT_TARGET_COUNT,
  DEFAULT_TIMED_DURATION_SEC,
  TARGET_COUNT_PRESETS,
  TIMED_DURATION_PRESETS_SEC,
  createAimSession,
  formatAccuracyPct,
  formatAimReport,
  formatReactionMs,
  formatSeconds,
  handleArenaClick,
  resolveTargetRadius,
  startAimSession,
  tickAimSession,
  updateSessionArena,
  updateSessionConfig,
  type AimMode,
  type AimRatingKey,
  type AimSessionState,
  type AimTargetSize,
} from '../../lib/aimTrainer'

interface FeedbackMarker {
  id: number
  x: number
  y: number
  hit: boolean
}

interface AimLocale {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modeTimed: string
  modeTargets: string
  durationLabel: string
  targetCountLabel: string
  targetSizeLabel: string
  sizeLabels: Record<AimTargetSize, string>
  durationOption: (sec: number) => string
  targetCountOption: (count: number) => string
  startBtn: string
  restartBtn: string
  resetBtn: string
  copyBtn: string
  copyTitle: string
  arenaIdleTitle: string
  arenaIdleHint: string
  arenaFinishedTitle: string
  arenaFinishedHint: string
  arenaTapHint: string
  statHits: string
  statMisses: string
  statAccuracy: string
  statAvgReaction: string
  statRemainingTime: string
  statRemainingTargets: string
  statElapsed: string
  summaryTitle: string
  statTotalClicks: string
  statBestReaction: string
  statMedianReaction: string
  statSlowestReaction: string
  statHitsPerSec: string
  statRating: string
  ratingLabels: Record<AimRatingKey, string>
  chartTitle: string
  chartSubtitle: (shown: number) => string
  chartEmpty: string
  guideTitle: string
  guideItems: string[]
  disclaimer: string
  targetAriaLabel: string
  arenaAriaLabel: string
}

const LOCALES: Record<Language, AimLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 不保存不上传',
    privacyNote: '所有训练记录与反应时间仅保留在当前浏览器内存中，不写入 localStorage，不上传任何数据，刷新页面即清空。',
    modeLabel: '训练模式',
    modeTimed: '计时模式',
    modeTargets: '目标数模式',
    durationLabel: '训练时长',
    targetCountLabel: '目标数量',
    targetSizeLabel: '目标大小',
    sizeLabels: {
      small: '小（精准）',
      medium: '中（标准）',
      large: '大（热身）',
    },
    durationOption: sec => `${sec} 秒`,
    targetCountOption: count => `${count} 个`,
    startBtn: '开始训练',
    restartBtn: '再来一局',
    resetBtn: '重置',
    copyBtn: '复制成绩',
    copyTitle: 'DevToolBox 瞄准训练成绩',
    arenaIdleTitle: '点击圆形目标训练反应与准确度',
    arenaIdleHint: '选择模式与目标大小后，点击下方按钮或训练区开始。支持鼠标与触控屏幕。',
    arenaFinishedTitle: '本次训练完成',
    arenaFinishedHint: '查看下方统计详情，或点击再来一局继续练习。',
    arenaTapHint: '点击空白处计为失误 · 命中后目标立即换位',
    statHits: '命中数',
    statMisses: '失误数',
    statAccuracy: '命中率',
    statAvgReaction: '平均反应时间',
    statRemainingTime: '剩余时间',
    statRemainingTargets: '剩余目标',
    statElapsed: '已用时间',
    summaryTitle: '本次训练结算',
    statTotalClicks: '总点击数',
    statBestReaction: '最快反应',
    statMedianReaction: '中位反应',
    statSlowestReaction: '最慢反应',
    statHitsPerSec: '每秒命中',
    statRating: '综合评级',
    ratingLabels: {
      sharp: '精准迅捷',
      solid: '稳定出色',
      steady: '稳步提升',
      warmup: '热身状态',
    },
    chartTitle: '反应时间走势',
    chartSubtitle: shown => `最近 ${shown} 次命中（单位：ms）`,
    chartEmpty: '暂无命中数据。',
    guideTitle: '训练建议',
    guideItems: [
      '初学者可先用「大（热身）」与「30 秒」模式，优先保证 90% 以上命中率再逐步加快节奏。',
      '想提升精细定位能力，可切换到「小（精准）」并选择「目标数模式」，专注降低平均反应时间。',
      '移动端与平板用户可直接用手指点击圆形目标，训练区已优化触控响应并避免文本误选。',
    ],
    disclaimer: '以上统计仅在当前页面内存中生成，仅供参考娱乐与日常练习，不代表任何专业电竞评级。',
    targetAriaLabel: '瞄准目标',
    arenaAriaLabel: '瞄准训练区域',
  },
  'en-US': {
    privacyBadge: 'Local Only · No Storage or Uploads',
    privacyNote: 'All scores and reaction times live only in browser memory. Nothing is saved to localStorage or uploaded — refreshing clears everything.',
    modeLabel: 'Mode',
    modeTimed: 'Timed',
    modeTargets: 'Target Count',
    durationLabel: 'Duration',
    targetCountLabel: 'Targets',
    targetSizeLabel: 'Target Size',
    sizeLabels: {
      small: 'Small (Precision)',
      medium: 'Medium (Standard)',
      large: 'Large (Warm-up)',
    },
    durationOption: sec => `${sec}s`,
    targetCountOption: count => `${count} targets`,
    startBtn: 'Start',
    restartBtn: 'Play Again',
    resetBtn: 'Reset',
    copyBtn: 'Copy Results',
    copyTitle: 'DevToolBox Aim Trainer Results',
    arenaIdleTitle: 'Click circular targets to train speed & accuracy',
    arenaIdleHint: 'Pick a mode and target size, then click Start to begin. Works with both mouse and touch.',
    arenaFinishedTitle: 'Session Complete',
    arenaFinishedHint: 'Review your stats below, or hit Play Again to run another round.',
    arenaTapHint: 'Clicks outside the circle count as misses · Targets jump immediately on hit',
    statHits: 'Hits',
    statMisses: 'Misses',
    statAccuracy: 'Accuracy',
    statAvgReaction: 'Avg Reaction',
    statRemainingTime: 'Time Left',
    statRemainingTargets: 'Targets Left',
    statElapsed: 'Elapsed',
    summaryTitle: 'Session Summary',
    statTotalClicks: 'Total Clicks',
    statBestReaction: 'Fastest',
    statMedianReaction: 'Median',
    statSlowestReaction: 'Slowest',
    statHitsPerSec: 'Hits / sec',
    statRating: 'Rating',
    ratingLabels: {
      sharp: 'Sharp',
      solid: 'Solid',
      steady: 'Steady',
      warmup: 'Warm-up',
    },
    chartTitle: 'Reaction Time Trend',
    chartSubtitle: shown => `Latest ${shown} hits (ms)`,
    chartEmpty: 'No hit data recorded yet.',
    guideTitle: 'Practice Tips',
    guideItems: [
      'Start with Large targets and a 30s timer — aim for 90%+ accuracy before pushing your speed.',
      'Switch to Small targets in Target Count mode to focus on crisp flicks and lower reaction times.',
      'Works smoothly on touchscreens too; the arena prevents accidental text selection and double-tap zoom.',
    ],
    disclaimer: 'Statistics are calculated strictly in memory for practice and fun, not as a formal competitive benchmark.',
    targetAriaLabel: 'Aim target',
    arenaAriaLabel: 'Aim trainer arena',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 保存・送信なし',
    privacyNote: 'すべてのスコアと反応時間はブラウザのメモリ内のみで計算されます。localStorage への保存や外部送信は一切なく、再読み込みで消去されます。',
    modeLabel: 'モード',
    modeTimed: 'タイマーモード',
    modeTargets: 'ターゲット数モード',
    durationLabel: '制限時間',
    targetCountLabel: '目標数',
    targetSizeLabel: 'サイズ',
    sizeLabels: {
      small: '小（精密）',
      medium: '中（標準）',
      large: '大（ウォームアップ）',
    },
    durationOption: sec => `${sec} 秒`,
    targetCountOption: count => `${count} 個`,
    startBtn: 'スタート',
    restartBtn: 'もう一度',
    resetBtn: 'リセット',
    copyBtn: '結果をコピー',
    copyTitle: 'DevToolBox エイム練習結果',
    arenaIdleTitle: '丸いターゲットをクリックして反応と精度を計測',
    arenaIdleHint: 'モードとサイズを選んでスタートしてください。マウスとタッチ操作の両方に対応しています。',
    arenaFinishedTitle: 'トレーニング終了',
    arenaFinishedHint: '下の集計結果を確認して、もう一度挑戦できます。',
    arenaTapHint: 'ターゲット外のクリックはミス · 命中するとすぐに移動します',
    statHits: '命中数',
    statMisses: 'ミス数',
    statAccuracy: '命中率',
    statAvgReaction: '平均反応時間',
    statRemainingTime: '残り時間',
    statRemainingTargets: '残りターゲット',
    statElapsed: '経過時間',
    summaryTitle: 'セッション集計',
    statTotalClicks: '総クリック数',
    statBestReaction: '最速反応',
    statMedianReaction: '中央値',
    statSlowestReaction: '最遅反応',
    statHitsPerSec: '命中 / 秒',
    statRating: '評価',
    ratingLabels: {
      sharp: 'シャープ',
      solid: '安定',
      steady: '良好',
      warmup: 'ウォームアップ',
    },
    chartTitle: '反応時間の推移',
    chartSubtitle: shown => `直近 ${shown} 回の命中（ms）`,
    chartEmpty: '命中データがありません。',
    guideTitle: '練習のヒント',
    guideItems: [
      '最初は「大（ウォームアップ）」と「30 秒」で命中率 90% 以上を目安に練習するのがおすすめです。',
      '精密なエイムを鍛えたい場合は「小（精密）」とターゲット数モードで平均反応時間を縮めてみましょう。',
      'スマートフォンやタブレットのタッチ操作にも対応しており、誤選択やズームを抑止しています。',
    ],
    disclaimer: '本ツールの統計はブラウザメモリ内での練習用参考値であり、専門的な競技評価を示すものではありません。',
    targetAriaLabel: 'エイムターゲット',
    arenaAriaLabel: 'エイム練習エリア',
  },
}

const MAX_CHART_BARS = 30
const MARKER_LIFETIME_MS = 380

export default function AimTrainer() {
  const { language } = useI18n()
  const locale = LOCALES[language] ?? LOCALES['zh-CN']

  const [session, setSession] = useState<AimSessionState>(() =>
    createAimSession(
      {
        mode: 'timed',
        durationSec: DEFAULT_TIMED_DURATION_SEC,
        targetCount: DEFAULT_TARGET_COUNT,
        targetSize: 'medium',
      },
      { width: DEFAULT_ARENA_WIDTH, height: DEFAULT_ARENA_HEIGHT }
    )
  )
  const [markers, setMarkers] = useState<FeedbackMarker[]>([])

  const arenaRef = useRef<HTMLDivElement | null>(null)
  const markerSeqRef = useRef(0)
  const markerTimersRef = useRef<number[]>([])

  const clearMarkers = useCallback(() => {
    for (const timer of markerTimersRef.current) {
      window.clearTimeout(timer)
    }
    markerTimersRef.current = []
    setMarkers([])
  }, [])

  const pushMarker = useCallback((x: number, y: number, hit: boolean) => {
    const id = markerSeqRef.current + 1
    markerSeqRef.current = id
    setMarkers(prev => [...prev.slice(-7), { id, x, y, hit }])
    const timer = window.setTimeout(() => {
      setMarkers(prev => prev.filter(item => item.id !== id))
      markerTimersRef.current = markerTimersRef.current.filter(t => t !== timer)
    }, MARKER_LIFETIME_MS)
    markerTimersRef.current.push(timer)
  }, [])

  useEffect(() => {
    return () => {
      for (const timer of markerTimersRef.current) {
        window.clearTimeout(timer)
      }
      markerTimersRef.current = []
    }
  }, [])

  const measureArena = useCallback(() => {
    const el = arenaRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (rect.width < 120 || rect.height < 120) return null
    return { width: Math.round(rect.width), height: Math.round(rect.height) }
  }, [])

  useEffect(() => {
    const syncSize = () => {
      const bounds = measureArena()
      if (!bounds) return
      setSession(prev => updateSessionArena(prev, bounds))
    }
    syncSize()

    const el = arenaRef.current
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncSize)
      return () => window.removeEventListener('resize', syncSize)
    }

    const observer = new ResizeObserver(syncSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measureArena])

  // Drive live timer updates cleanly during active runs.
  useEffect(() => {
    if (session.phase !== 'running') return
    let rafId = 0
    const step = () => {
      const now = performance.now()
      setSession(prev => {
        if (prev.phase !== 'running') return prev
        return tickAimSession(prev, now)
      })
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [session.phase])

  const handleStart = useCallback(() => {
    clearMarkers()
    const measured = measureArena()
    const now = performance.now()
    setSession(prev => {
      const sized = measured ? updateSessionArena(prev, measured) : prev
      return startAimSession(sized, now)
    })
  }, [clearMarkers, measureArena])

  const handleReset = useCallback(() => {
    clearMarkers()
    const measured = measureArena()
    setSession(prev =>
      createAimSession(prev.config, measured ?? prev.arena)
    )
  }, [clearMarkers, measureArena])

  const handleModeChange = useCallback((mode: AimMode) => {
    clearMarkers()
    setSession(prev => updateSessionConfig(prev, { mode }))
  }, [clearMarkers])

  const handleDurationChange = useCallback((durationSec: number) => {
    clearMarkers()
    setSession(prev => updateSessionConfig(prev, { durationSec }))
  }, [clearMarkers])

  const handleTargetCountChange = useCallback((targetCount: number) => {
    clearMarkers()
    setSession(prev => updateSessionConfig(prev, { targetCount }))
  }, [clearMarkers])

  const handleSizeChange = useCallback((targetSize: AimTargetSize) => {
    clearMarkers()
    setSession(prev => updateSessionConfig(prev, { targetSize }))
  }, [clearMarkers])

  const handleArenaPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (session.phase !== 'running') return
      // Only score primary mouse button or touch/pen input.
      if (event.pointerType === 'mouse' && event.button !== 0) return
      event.preventDefault()

      const el = arenaRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const now = performance.now()

      const bounds = { width: Math.round(rect.width), height: Math.round(rect.height) }
      const sized = updateSessionArena(session, bounds)
      const result = handleArenaClick(sized, { x, y }, now)

      if (result.accepted) {
        pushMarker(x, y, result.hit)
      }
      setSession(result.state)
    },
    [pushMarker, session]
  )

  const remainingTargets = Math.max(0, session.config.targetCount - session.hits)
  const previewRadius = resolveTargetRadius(session.config.targetSize, session.arena)
  const isRunning = session.phase === 'running'
  const isFinished = session.phase === 'finished'

  const recentReactions = useMemo(
    () => session.reactionTimesMs.slice(-MAX_CHART_BARS),
    [session.reactionTimesMs]
  )
  const maxChartMs = useMemo(() => {
    if (recentReactions.length === 0) return 500
    return Math.max(250, ...recentReactions)
  }, [recentReactions])

  const modeText =
    session.config.mode === 'timed'
      ? `${locale.modeTimed} (${locale.durationOption(session.config.durationSec)})`
      : `${locale.modeTargets} (${locale.targetCountOption(session.config.targetCount)})`

  const reportText = useMemo(
    () =>
      formatAimReport(session, {
        title: locale.copyTitle,
        modeLabel: locale.modeLabel,
        modeText,
        targetSizeLabel: locale.targetSizeLabel,
        targetSizeText: locale.sizeLabels[session.config.targetSize],
        hitsLabel: locale.statHits,
        missesLabel: locale.statMisses,
        accuracyLabel: locale.statAccuracy,
        avgReactionLabel: locale.statAvgReaction,
        bestReactionLabel: locale.statBestReaction,
        medianReactionLabel: locale.statMedianReaction,
        hitsPerSecLabel: locale.statHitsPerSec,
        elapsedLabel: locale.statElapsed,
        disclaimer: locale.disclaimer,
      }),
    [locale, modeText, session]
  )

  const ratingColor =
    session.stats.rating === 'sharp'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
      : session.stats.rating === 'solid'
      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
      : session.stats.rating === 'steady'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
      : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-semibold mr-2">{locale.privacyBadge}</span>
            <span className="text-emerald-700 dark:text-emerald-300">{locale.privacyNote}</span>
          </div>
        </div>

        {/* Settings & controls card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Mode */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  {locale.modeLabel}
                </div>
                <div className="flex gap-1.5">
                  {(['timed', 'targets'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleModeChange(mode)}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                        session.config.mode === mode
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-300'
                          : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                      }`}
                    >
                      {mode === 'timed' ? locale.modeTimed : locale.modeTargets}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration or target count */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  {session.config.mode === 'timed' ? locale.durationLabel : locale.targetCountLabel}
                </div>
                {session.config.mode === 'timed' ? (
                  <div className="flex gap-1.5">
                    {TIMED_DURATION_PRESETS_SEC.map(sec => (
                      <button
                        key={sec}
                        type="button"
                        disabled={isRunning}
                        onClick={() => handleDurationChange(sec)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                          session.config.durationSec === sec
                            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-300'
                            : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                        }`}
                      >
                        {locale.durationOption(sec)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    {TARGET_COUNT_PRESETS.map(count => (
                      <button
                        key={count}
                        type="button"
                        disabled={isRunning}
                        onClick={() => handleTargetCountChange(count)}
                        className={`flex-1 rounded-lg border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                          session.config.targetCount === count
                            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-300'
                            : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                        }`}
                      >
                        {locale.targetCountOption(count)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Target size */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  {locale.targetSizeLabel}
                </div>
                <div className="flex gap-1.5">
                  {(['small', 'medium', 'large'] as const).map(size => (
                    <button
                      key={size}
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleSizeChange(size)}
                      className={`flex-1 rounded-lg border px-2 py-2 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 ${
                        session.config.targetSize === size
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-300'
                          : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                      }`}
                    >
                      {locale.sizeLabels[size].split(/[（(]/)[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                <Play className="w-4 h-4" />
                <span>{isFinished ? locale.restartBtn : locale.startBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{locale.resetBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live metrics strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{locale.statHits}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {session.stats.hits}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>{locale.statMisses}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {session.stats.misses}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Target className="w-3.5 h-3.5 text-blue-500" />
              <span>{locale.statAccuracy}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {formatAccuracyPct(session.stats.accuracyPct)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Gauge className="w-3.5 h-3.5 text-amber-500" />
              <span>{locale.statAvgReaction}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {formatReactionMs(session.stats.avgReactionMs)}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Clock className="w-3.5 h-3.5 text-purple-500" />
              <span>
                {session.config.mode === 'timed'
                  ? locale.statRemainingTime
                  : locale.statRemainingTargets}
              </span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
              {session.config.mode === 'timed'
                ? formatSeconds(session.remainingMs)
                : remainingTargets}
            </div>
          </div>
        </div>

        {/* Interactive arena */}
        <div className="flex flex-col gap-2">
          <div
            ref={arenaRef}
            role="application"
            aria-label={locale.arenaAriaLabel}
            onPointerDown={handleArenaPointerDown}
            onContextMenu={e => {
              if (isRunning) e.preventDefault()
            }}
            className="relative h-[360px] sm:h-[420px] lg:h-[460px] w-full overflow-hidden rounded-2xl border-2 border-gray-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 shadow-inner select-none touch-manipulation dark:border-gray-700"
            style={{ cursor: isRunning ? 'crosshair' : 'default' }}
          >
            {/* Subtle training grid */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />

            {/* Feedback markers */}
            {markers.map(marker => (
              <div
                key={marker.id}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${marker.x}px`, top: `${marker.y}px` }}
              >
                {marker.hit ? (
                  <div className="h-12 w-12 rounded-full border-2 border-emerald-400/90 animate-ping" />
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/80 text-xs font-bold text-white shadow">
                    ×
                  </div>
                )}
              </div>
            ))}

            {/* Active circular target */}
            {isRunning && session.currentTarget && (
              <div
                role="button"
                aria-label={locale.targetAriaLabel}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_24px_rgba(244,63,94,0.45)] transition-transform duration-75"
                style={{
                  left: `${session.currentTarget.x}px`,
                  top: `${session.currentTarget.y}px`,
                  width: `${session.currentTarget.radius * 2}px`,
                  height: `${session.currentTarget.radius * 2}px`,
                  background:
                    'radial-gradient(circle, #ffffff 0 18%, #f43f5e 19% 42%, #ffffff 43% 60%, #e11d48 61% 84%, #be123c 85% 100%)',
                }}
              />
            )}

            {/* Idle overlay */}
            {session.phase === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
                <div
                  className="flex items-center justify-center rounded-full shadow-[0_0_28px_rgba(244,63,94,0.4)]"
                  style={{
                    width: `${previewRadius * 2}px`,
                    height: `${previewRadius * 2}px`,
                    background:
                      'radial-gradient(circle, #ffffff 0 18%, #f43f5e 19% 42%, #ffffff 43% 60%, #e11d48 61% 84%, #be123c 85% 100%)',
                  }}
                />
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold sm:text-xl">{locale.arenaIdleTitle}</h2>
                  <p className="max-w-md text-sm text-slate-300">{locale.arenaIdleHint}</p>
                </div>
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-rose-600"
                >
                  <Crosshair className="w-4 h-4" />
                  <span>{locale.startBtn}</span>
                </button>
              </div>
            )}

            {/* Finished overlay */}
            {isFinished && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/75 px-6 text-center text-white backdrop-blur-[2px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1 text-xs font-medium text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{locale.ratingLabels[session.stats.rating]}</span>
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold sm:text-2xl">{locale.arenaFinishedTitle}</h2>
                  <p className="text-sm text-slate-300">{locale.arenaFinishedHint}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-6 font-mono">
                  <div>
                    <div className="text-xs text-slate-400">{locale.statAccuracy}</div>
                    <div className="text-2xl font-bold text-emerald-300">
                      {formatAccuracyPct(session.stats.accuracyPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">{locale.statAvgReaction}</div>
                    <div className="text-2xl font-bold text-amber-300">
                      {formatReactionMs(session.stats.avgReactionMs)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">{locale.statHits}</div>
                    <div className="text-2xl font-bold text-sky-300">{session.stats.hits}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-600"
                  >
                    <Play className="w-4 h-4" />
                    <span>{locale.restartBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{locale.resetBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-gray-500 dark:text-gray-400">
            <span>{locale.arenaTapHint}</span>
            <span className="font-mono">
              {locale.statElapsed}: {formatSeconds(session.stats.elapsedMs)}
            </span>
          </div>
        </div>

        {/* Summary & reaction chart */}
        {(isFinished || session.hits > 0 || session.misses > 0) && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Summary card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-500" />
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    {locale.summaryTitle}
                  </h3>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${ratingColor}`}>
                    {locale.ratingLabels[session.stats.rating]}
                  </span>
                </div>
                <CopyButton text={reportText} label={locale.copyBtn} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statTotalClicks}</div>
                  <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {session.stats.totalClicks}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statBestReaction}</div>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatReactionMs(session.stats.minReactionMs)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statMedianReaction}</div>
                  <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {formatReactionMs(session.stats.medianReactionMs)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statSlowestReaction}</div>
                  <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {formatReactionMs(session.stats.maxReactionMs)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statHitsPerSec}</div>
                  <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {session.stats.hitsPerSecond.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statElapsed}</div>
                  <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {formatSeconds(session.stats.elapsedMs)}
                  </div>
                </div>
              </div>
            </div>

            {/* Reaction time bar chart */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                  {locale.chartTitle}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {locale.chartSubtitle(recentReactions.length)}
                </span>
              </div>
              {recentReactions.length === 0 ? (
                <div className="flex h-32 items-center justify-center rounded-xl bg-gray-50 text-sm text-gray-400 dark:bg-gray-800/50">
                  {locale.chartEmpty}
                </div>
              ) : (
                <div className="flex h-32 items-end gap-1 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
                  {recentReactions.map((ms, idx) => {
                    const heightPct = Math.max(8, Math.round((ms / maxChartMs) * 100))
                    const colorClass =
                      ms <= 350
                        ? 'bg-emerald-500'
                        : ms <= 550
                        ? 'bg-blue-500'
                        : 'bg-amber-500'
                    return (
                      <div
                        key={`${idx}-${ms}`}
                        title={`#${idx + 1}: ${ms} ms`}
                        className={`flex-1 rounded-t-sm transition-all ${colorClass}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Guide & disclaimer */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-2 flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{locale.guideTitle}</span>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-gray-600 dark:text-gray-300">
            {locale.guideItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{locale.disclaimer}</p>
        </div>
      </div>
    </ToolPage>
  )
}
