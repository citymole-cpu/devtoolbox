import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Info,
  MousePointerClick,
  RotateCcw,
  ShieldCheck,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_DURATION_SEC,
  DURATION_OPTIONS,
  buildClickTimelineBuckets,
  calculateCpsStats,
  createInitialCpsState,
  formatCps,
  formatCpsSummary,
  formatIntervalMs,
  formatSeconds,
  recordCpsClick,
  resetCpsSession,
  selectDuration,
  syncCpsClock,
  type CpsDurationSec,
  type CpsRatingKey,
  type CpsSessionState,
} from '../../lib/clickSpeedTest'

interface RatingCopy {
  label: string
  range: string
  comment: string
  badgeClass: string
  barClass: string
}

interface ClickSpeedLocale {
  privacyBadge: string
  privacyNote: string
  durationLabel: string
  durationUnit: (sec: number) => string
  durationLockedHint: string
  statClicks: string
  statRemaining: string
  statLiveCps: string
  statFinalCps: string
  statAvgInterval: string
  statFastestInterval: string
  statPeakCps: string
  secondsUnit: string
  idleTitle: string
  idleSubtitle: string
  idleHint: string
  runningTitle: string
  runningSubtitle: (remainingSec: string) => string
  finishedTitle: string
  finishedSubtitle: string
  restartBtn: string
  copyResultBtn: string
  copySummaryTitle: string
  resultCardTitle: string
  ratingLabel: string
  ratingScaleTitle: string
  timelineTitle: string
  timelineHint: string
  noDataText: string
  disclaimerTitle: string
  disclaimerBody: string
  touchHint: string
  ratings: Record<CpsRatingKey, RatingCopy>
}

const LOCALES: Record<Language, ClickSpeedLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有点击与计时仅在当前浏览器内存中完成，零网络请求，不上传、不保存，刷新即清空。',
    durationLabel: '测试时长',
    durationUnit: sec => `${sec} 秒`,
    durationLockedHint: '测试进行中，结束后可切换时长或点击重置',
    statClicks: '总点击数',
    statRemaining: '剩余时间',
    statLiveCps: '实时 CPS',
    statFinalCps: '平均 CPS',
    statAvgInterval: '平均间隔',
    statFastestInterval: '最快间隔',
    statPeakCps: '峰值 1 秒 CPS',
    secondsUnit: 's',
    idleTitle: '点击此处开始测试',
    idleSubtitle: '首次点击立即开始计时并计为第 1 次点击',
    idleHint: '支持鼠标左键、触控屏幕（已防选中与双击缩放干扰）',
    runningTitle: '继续快速点击！',
    runningSubtitle: remainingSec => `剩余 ${remainingSec} 秒`,
    finishedTitle: '测试完成',
    finishedSubtitle: '已锁定当前成绩，点击下方「重新开始」再测一次',
    restartBtn: '重新开始',
    copyResultBtn: '复制成绩',
    copySummaryTitle: 'DevToolBox 点击速度测试成绩',
    resultCardTitle: '成绩结算',
    ratingLabel: '速度评级',
    ratingScaleTitle: 'CPS 评级参考区间',
    timelineTitle: '点击节奏分布',
    timelineHint: '按时间均分为多段展示各区间点击次数',
    noDataText: '暂无',
    disclaimerTitle: '说明与提示',
    disclaimerBody:
      '本测试仅供娱乐参考，实测 CPS 会受到鼠标微动、触控采样率、显示器与浏览器事件调度延迟影响。请适度测试，避免手腕疲劳。',
    touchHint: '提示：本点击区支持鼠标与触摸操作，已禁用文本选中及双击缩放干扰；结束后不会因惯性连点误清空成绩。',
    ratings: {
      turtle: {
        label: '慢悠悠',
        range: '< 4 CPS',
        comment: '像热身散步一样轻松，试试加快节奏吧',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      average: {
        label: '普通水平',
        range: '4 – 5.99 CPS',
        comment: '日常点击的稳定发挥，处于常见区间',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      fast: {
        label: '手速不错',
        range: '6 – 7.99 CPS',
        comment: '已经明显快于普通用户，节奏感很好',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      pro: {
        label: '高频高手',
        range: '8 – 9.99 CPS',
        comment: '媲美竞技游戏玩家的爆发手速',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      cheetah: {
        label: '猎豹连点',
        range: '10 – 12.99 CPS',
        comment: '极快！可能是抖动点击（Jitter）或蝴蝶点高手',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      godlike: {
        label: '超神手速',
        range: '≥ 13 CPS',
        comment: '惊人的点击频率，几乎拉满输入设备极限',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
  'en-US': {
    privacyBadge: '100% Local · No Uploads or Storage',
    privacyNote: 'All clicks and timing stay in browser memory with zero network requests, no uploads, and no persistence. Refreshing clears everything.',
    durationLabel: 'Test Duration',
    durationUnit: sec => `${sec}s`,
    durationLockedHint: 'Test in progress — switch duration after finishing or reset',
    statClicks: 'Total Clicks',
    statRemaining: 'Time Left',
    statLiveCps: 'Live CPS',
    statFinalCps: 'Average CPS',
    statAvgInterval: 'Avg Interval',
    statFastestInterval: 'Fastest Interval',
    statPeakCps: 'Peak 1s CPS',
    secondsUnit: 's',
    idleTitle: 'Click Here to Start',
    idleSubtitle: 'Your first click starts the timer and counts as click #1',
    idleHint: 'Works with mouse and touch (text selection and double-tap zoom prevented)',
    runningTitle: 'Keep Clicking Fast!',
    runningSubtitle: remainingSec => `${remainingSec}s remaining`,
    finishedTitle: 'Time Up!',
    finishedSubtitle: 'Score locked. Press Restart below to try again.',
    restartBtn: 'Restart',
    copyResultBtn: 'Copy Result',
    copySummaryTitle: 'DevToolBox Click Speed Test Result',
    resultCardTitle: 'Score Card',
    ratingLabel: 'Rating',
    ratingScaleTitle: 'CPS Rating Scale',
    timelineTitle: 'Click Rhythm Distribution',
    timelineHint: 'Clicks grouped into equal time segments across the run',
    noDataText: 'N/A',
    disclaimerTitle: 'Notes & Tips',
    disclaimerBody:
      'For entertainment and self-reference only. Measured CPS depends on mouse switches, touch sampling rate, display latency, and browser event scheduling. Take breaks to avoid wrist fatigue.',
    touchHint: 'Tip: Mouse and touch are supported with selection and double-tap zoom suppressed. Extra clicks after finishing will not accidentally reset your score.',
    ratings: {
      turtle: {
        label: 'Relaxed',
        range: '< 4 CPS',
        comment: 'Easy warm-up pace — try picking up the rhythm',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      average: {
        label: 'Average',
        range: '4 – 5.99 CPS',
        comment: 'Steady everyday clicking speed',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      fast: {
        label: 'Fast',
        range: '6 – 7.99 CPS',
        comment: 'Well above average with solid tapping rhythm',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      pro: {
        label: 'Pro Gamer',
        range: '8 – 9.99 CPS',
        comment: 'Competitive burst speed on par with gamers',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      cheetah: {
        label: 'Cheetah',
        range: '10 – 12.99 CPS',
        comment: 'Blazing fast! Jitter or butterfly clicking territory',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      godlike: {
        label: 'Godlike',
        range: '≥ 13 CPS',
        comment: 'Extraordinary click rate pushing hardware limits',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル実行 · 送信・保存なし',
    privacyNote: 'すべてのクリック記録と計測はブラウザ内のメモリで完結し、通信・アップロード・保存は一切行いません。再読み込みで消去されます。',
    durationLabel: '計測時間',
    durationUnit: sec => `${sec} 秒`,
    durationLockedHint: '計測中です。終了後に時間変更またはリセットできます',
    statClicks: '総クリック数',
    statRemaining: '残り時間',
    statLiveCps: 'リアルタイム CPS',
    statFinalCps: '平均 CPS',
    statAvgInterval: '平均間隔',
    statFastestInterval: '最速間隔',
    statPeakCps: 'ピーク 1秒 CPS',
    secondsUnit: '秒',
    idleTitle: 'ここをクリックしてスタート',
    idleSubtitle: '最初のクリックと同時にタイマーが開始され、1回目にカウントされます',
    idleHint: 'マウス・タッチ操作対応（テキスト選択・ダブルタップ拡大を防止済み）',
    runningTitle: 'そのまま連打！',
    runningSubtitle: remainingSec => `残り ${remainingSec} 秒`,
    finishedTitle: '終了！',
    finishedSubtitle: '結果をロックしました。下の「もう一度」で再挑戦できます。',
    restartBtn: 'もう一度',
    copyResultBtn: '結果をコピー',
    copySummaryTitle: 'DevToolBox クリック速度テスト結果',
    resultCardTitle: 'スコア結果',
    ratingLabel: 'ランク評価',
    ratingScaleTitle: 'CPS ランク目安',
    timelineTitle: 'クリックペース分布',
    timelineHint: '計測時間を等間隔に分けた各区間のクリック数',
    noDataText: 'なし',
    disclaimerTitle: '注意事項',
    disclaimerBody:
      '本テストは娯楽・参考目的です。測定値はマウスのスイッチ、タッチサンプリングレート、ブラウザのイベント処理遅延の影響を受けます。手首の疲労に注意して適度にお楽しみください。',
    touchHint: 'ヒント：マウス・タッチ両対応で選択やダブルタップ拡大を無効化しています。終了直後の連打で結果が誤って消えることはありません。',
    ratings: {
      turtle: {
        label: 'のんびり',
        range: '< 4 CPS',
        comment: 'ウォーミングアップのペース。もう少しテンポを上げてみましょう',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      average: {
        label: '標準',
        range: '4 – 5.99 CPS',
        comment: '普段使いの安定したクリック速度です',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      fast: {
        label: '速い',
        range: '6 – 7.99 CPS',
        comment: '平均を上回るリズムの良い連打速度です',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      pro: {
        label: '上級者',
        range: '8 – 9.99 CPS',
        comment: '競技ゲーマー並みの鋭い連打力です',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      cheetah: {
        label: 'チーター級',
        range: '10 – 12.99 CPS',
        comment: '超高速！ジッタークリックやバタフライクリックの領域です',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      godlike: {
        label: '神速',
        range: '≥ 13 CPS',
        comment: 'デバイスの限界に迫る驚異的なクリック頻度です',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
}

const RATING_ORDER: CpsRatingKey[] = [
  'turtle',
  'average',
  'fast',
  'pro',
  'cheetah',
  'godlike',
]

interface Ripple {
  id: number
  x: number
  y: number
}

function getNow(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

export default function ClickSpeedTest() {
  const { language } = useI18n()
  const txt = LOCALES[language] ?? LOCALES['zh-CN']

  const [session, setSession] = useState<CpsSessionState>(() =>
    createInitialCpsState(DEFAULT_DURATION_SEC)
  )
  const [nowMs, setNowMs] = useState<number>(() => getNow())
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [pulseCount, setPulseCount] = useState<number>(0)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false)

  const sessionRef = useRef<CpsSessionState>(session)
  const rippleIdRef = useRef<number>(0)
  const pointerHandledAtRef = useRef<number>(-Infinity)
  const padRef = useRef<HTMLButtonElement | null>(null)
  const rafRef = useRef<number | null>(null)

  const commitSession = useCallback((next: CpsSessionState) => {
    sessionRef.current = next
    setSession(next)
  }, [])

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
    if (session.phase !== 'running') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return
    }

    const tick = () => {
      const currentNow = getNow()
      setNowMs(currentNow)
      const current = sessionRef.current
      const synced = syncCpsClock(current, currentNow)
      if (synced !== current) {
        commitSession(synced)
        rafRef.current = null
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [session.phase, commitSession])

  const spawnRipple = useCallback(
    (clientX?: number, clientY?: number) => {
      if (prefersReducedMotion || !padRef.current) return
      const rect = padRef.current.getBoundingClientRect()
      const x =
        typeof clientX === 'number' ? clientX - rect.left : rect.width / 2
      const y =
        typeof clientY === 'number' ? clientY - rect.top : rect.height / 2
      const id = ++rippleIdRef.current
      setRipples(prev => [...prev.slice(-10), { id, x, y }])
      window.setTimeout(() => {
        setRipples(prev => prev.filter(item => item.id !== id))
      }, 420)
    },
    [prefersReducedMotion]
  )

  const triggerClick = useCallback(
    (clientX?: number, clientY?: number) => {
      const currentNow = getNow()
      const current = sessionRef.current
      if (current.phase === 'finished') return
      const next = recordCpsClick(current, currentNow)
      setNowMs(currentNow)
      if (next !== current) {
        commitSession(next)
        if (next.phase === 'running') {
          setPulseCount(c => c + 1)
          spawnRipple(clientX, clientY)
        }
      }
    },
    [commitSession, spawnRipple]
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      // Only allow primary mouse button; touch & pen pass through
      if (e.pointerType === 'mouse' && e.button !== 0) return
      pointerHandledAtRef.current = getNow()
      triggerClick(e.clientX, e.clientY)
    },
    [triggerClick]
  )

  const handleButtonClick = useCallback(() => {
    // Prevent double-count when pointerdown already handled the click
    if (getNow() - pointerHandledAtRef.current < 500) {
      pointerHandledAtRef.current = -Infinity
      return
    }
    triggerClick()
  }, [triggerClick])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.repeat) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        triggerClick()
      }
    },
    [triggerClick]
  )

  const handleSelectDuration = useCallback(
    (sec: CpsDurationSec) => {
      const current = sessionRef.current
      const next = selectDuration(current, sec)
      if (next !== current) {
        setRipples([])
        setNowMs(getNow())
        commitSession(next)
      }
    },
    [commitSession]
  )

  const handleRestart = useCallback(() => {
    setRipples([])
    setNowMs(getNow())
    commitSession(resetCpsSession(sessionRef.current.durationSec))
  }, [commitSession])

  const stats = useMemo(
    () => calculateCpsStats(session, nowMs),
    [session, nowMs]
  )

  const ratingCopy = stats.rating ? txt.ratings[stats.rating] : null

  const bucketCount = session.durationSec === 1 ? 5 : 10
  const timelineBuckets = useMemo(
    () =>
      buildClickTimelineBuckets(
        session.clickTimestamps,
        session.startedAtMs,
        session.durationSec,
        bucketCount
      ),
    [session.clickTimestamps, session.startedAtMs, session.durationSec, bucketCount]
  )
  const maxBucket = useMemo(
    () => Math.max(1, ...timelineBuckets),
    [timelineBuckets]
  )

  const summaryCopyText = useMemo(() => {
    if (stats.phase !== 'finished') return ''
    return formatCpsSummary(stats, {
      title: txt.copySummaryTitle,
      durationLabel: txt.durationLabel,
      totalClicksLabel: txt.statClicks,
      cpsLabel: txt.statFinalCps,
      ratingLabel: txt.ratingLabel,
      ratingText: ratingCopy ? `${ratingCopy.label} (${ratingCopy.range})` : txt.noDataText,
      averageIntervalLabel: txt.statAvgInterval,
      fastestIntervalLabel: txt.statFastestInterval,
      peakCpsLabel: txt.statPeakCps,
      disclaimer: txt.disclaimerBody,
    })
  }, [stats, txt, ratingCopy])

  const progressPercent = Math.min(100, Math.max(0, stats.progress * 100))

  const padStyleClasses =
    session.phase === 'running'
      ? 'bg-gradient-to-br from-brand-500 to-indigo-600 text-white border-brand-400 shadow-lg shadow-brand-500/20'
      : session.phase === 'finished'
        ? 'bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 text-gray-900 dark:text-gray-100 border-emerald-300 dark:border-emerald-700 cursor-default'
        : 'bg-gradient-to-br from-gray-50 to-brand-50/70 dark:from-gray-800/80 dark:to-brand-950/30 text-gray-900 dark:text-gray-100 border-brand-300/80 dark:border-brand-700/70 hover:border-brand-500 dark:hover:border-brand-400'

  return (
    <ToolPage>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Privacy Bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70">
            <ShieldCheck className="w-3.5 h-3.5" />
            {txt.privacyBadge}
          </span>
          <span className="text-gray-500 dark:text-gray-400">{txt.privacyNote}</span>
        </div>

        {/* Duration Selector & Restart */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <Timer className="w-4 h-4 text-brand-500" />
              {txt.durationLabel}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {DURATION_OPTIONS.map(sec => {
                const active = session.durationSec === sec
                const disabled = session.phase === 'running'
                return (
                  <button
                    key={sec}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleSelectDuration(sec)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {txt.durationUnit(sec)}
                  </button>
                )
              })}
            </div>
            {session.phase === 'running' && (
              <span className="text-xs text-amber-600 dark:text-amber-400">
                {txt.durationLockedHint}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleRestart}
            className="btn-secondary shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{txt.restartBtn}</span>
          </button>
        </div>

        {/* Live Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {txt.statClicks}
              </div>
              <div className="mt-1 text-3xl font-black font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {stats.totalClicks}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <MousePointerClick className="w-5 h-5" />
            </div>
          </div>

          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {txt.statRemaining}
              </div>
              <div className="mt-1 text-3xl font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                {formatSeconds(stats.remainingMs, 2)}
                <span className="text-base font-semibold ml-1 text-gray-400 dark:text-gray-500">
                  {txt.secondsUnit}
                </span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {session.phase === 'finished' ? txt.statFinalCps : txt.statLiveCps}
              </div>
              <div className="mt-1 text-3xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCps(stats.cps, 2)}
                <span className="text-sm font-semibold ml-1 text-gray-400 dark:text-gray-500">
                  CPS
                </span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Click Pad Area */}
        <div className="card p-4 sm:p-6 space-y-4">
          {/* Progress Bar */}
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
            <div
              className={`h-full transition-[width] duration-75 ${
                session.phase === 'finished'
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-brand-500 to-indigo-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <button
            ref={padRef}
            type="button"
            onPointerDown={handlePointerDown}
            onClick={handleButtonClick}
            onKeyDown={handleKeyDown}
            onContextMenu={e => {
              if (session.phase === 'running') e.preventDefault()
            }}
            aria-label={
              session.phase === 'idle'
                ? txt.idleTitle
                : session.phase === 'running'
                  ? txt.runningTitle
                  : txt.finishedTitle
            }
            style={{
              touchAction: 'manipulation',
              WebkitUserSelect: 'none',
              userSelect: 'none',
              WebkitTapHighlightColor: 'transparent',
            }}
            className={`relative w-full min-h-[260px] sm:min-h-[300px] rounded-2xl border-2 border-dashed overflow-hidden flex flex-col items-center justify-center gap-3 px-6 py-8 text-center transition-colors select-none touch-manipulation focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/40 ${padStyleClasses}`}
          >
            {/* Visual Ripples */}
            {!prefersReducedMotion &&
              ripples.map(r => (
                <span
                  key={r.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute rounded-full bg-white/35 animate-ping"
                  style={{
                    left: r.x - 28,
                    top: r.y - 28,
                    width: 56,
                    height: 56,
                  }}
                />
              ))}

            {session.phase === 'idle' && (
              <>
                <div className="w-16 h-16 rounded-2xl bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-300 flex items-center justify-center shadow-inner">
                  <MousePointerClick className="w-8 h-8" />
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight">
                  {txt.idleTitle}
                </div>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 max-w-md">
                  {txt.idleSubtitle}
                </p>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.idleHint}
                </span>
              </>
            )}

            {session.phase === 'running' && (
              <>
                <div
                  key={pulseCount}
                  className={`text-6xl sm:text-7xl font-black font-mono tabular-nums drop-shadow-sm ${
                    prefersReducedMotion ? '' : 'transition-transform duration-75 scale-105'
                  }`}
                >
                  {stats.totalClicks}
                </div>
                <div className="text-xl sm:text-2xl font-bold">
                  {txt.runningTitle}
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/20 text-white text-sm font-mono font-semibold backdrop-blur-sm">
                  <Clock className="w-4 h-4" />
                  <span>{txt.runningSubtitle(formatSeconds(stats.remainingMs, 2))}</span>
                  <span className="opacity-70">·</span>
                  <span>{formatCps(stats.cps, 2)} CPS</span>
                </div>
              </>
            )}

            {session.phase === 'finished' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                  <Trophy className="w-7 h-7" />
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight">
                  {txt.finishedTitle}
                </div>
                <div className="flex flex-wrap items-baseline justify-center gap-2">
                  <span className="text-5xl sm:text-6xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCps(stats.cps, 2)}
                  </span>
                  <span className="text-xl font-bold text-gray-500 dark:text-gray-400">
                    CPS
                  </span>
                </div>
                {ratingCopy && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-sm font-semibold border ${ratingCopy.badgeClass}`}
                  >
                    <Award className="w-4 h-4" />
                    <span>{ratingCopy.label}</span>
                    <span className="opacity-75 font-mono text-xs">({ratingCopy.range})</span>
                  </span>
                )}
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 max-w-md">
                  {txt.finishedSubtitle}
                </p>
              </>
            )}
          </button>

          <p className="text-xs text-gray-500 dark:text-gray-400">{txt.touchHint}</p>
        </div>

        {/* Finished Result Card */}
        {session.phase === 'finished' && (
          <div className="card p-5 sm:p-6 space-y-5 border-emerald-200 dark:border-emerald-800/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
                <Trophy className="w-5 h-5 text-emerald-500" />
                <span>{txt.resultCardTitle}</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  {txt.durationUnit(stats.durationSec)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={summaryCopyText} label={txt.copyResultBtn} />
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn-secondary"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{txt.restartBtn}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statClicks}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {stats.totalClicks}
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70 p-3.5">
                <div className="text-xs text-emerald-700 dark:text-emerald-300">
                  {txt.statFinalCps}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatCps(stats.cps, 2)}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statAvgInterval}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {stats.averageIntervalMs !== null
                    ? formatIntervalMs(stats.averageIntervalMs)
                    : txt.noDataText}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statFastestInterval}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {stats.fastestIntervalMs !== null
                    ? formatIntervalMs(stats.fastestIntervalMs)
                    : txt.noDataText}
                </div>
              </div>

              <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 p-3.5 col-span-2 lg:col-span-1">
                <div className="text-xs text-indigo-700 dark:text-indigo-300">
                  {txt.statPeakCps}
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {stats.peakCps1s !== null ? stats.peakCps1s : txt.noDataText}
                </div>
              </div>
            </div>

            {ratingCopy && (
              <div className="rounded-xl p-3.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70 flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${ratingCopy.badgeClass}`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {ratingCopy.label} · {ratingCopy.range}
                </span>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {ratingCopy.comment}
                </span>
              </div>
            )}

            {/* Rhythm Timeline */}
            {stats.totalClicks > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-200">
                    <BarChart3 className="w-3.5 h-3.5 text-brand-500" />
                    {txt.timelineTitle}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {txt.timelineHint}
                  </span>
                </div>
                <div className="grid gap-1.5 items-end h-28 pt-2 px-1" style={{ gridTemplateColumns: `repeat(${timelineBuckets.length}, minmax(0, 1fr))` }}>
                  {timelineBuckets.map((count, idx) => {
                    const heightPct = Math.round((count / maxBucket) * 100)
                    return (
                      <div key={idx} className="flex flex-col items-center justify-end h-full gap-1">
                        <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400 tabular-nums">
                          {count}
                        </span>
                        <div className="w-full flex-1 flex items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-brand-600 to-indigo-400 dark:from-brand-500 dark:to-indigo-400 min-h-[3px]"
                            style={{ height: `${Math.max(count > 0 ? 12 : 4, heightPct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Rating Scale Reference */}
        <div className="card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Activity className="w-4 h-4 text-brand-500" />
            <span>{txt.ratingScaleTitle}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {RATING_ORDER.map(key => {
              const info = txt.ratings[key]
              const isCurrent = session.phase === 'finished' && stats.rating === key
              return (
                <div
                  key={key}
                  className={`rounded-xl p-3.5 border transition-all ${
                    isCurrent
                      ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                      <span className={`w-2.5 h-2.5 rounded-full ${info.barClass}`} />
                      {info.label}
                    </span>
                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {info.range}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {info.comment}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl p-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/70 flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          <Info className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {txt.disclaimerTitle}:{' '}
            </span>
            <span>{txt.disclaimerBody}</span>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
