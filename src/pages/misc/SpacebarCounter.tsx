import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Infinity as InfinityIcon,
  Info,
  Keyboard,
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
  DEFAULT_SPACEBAR_DURATION_SEC,
  SPACEBAR_DURATION_OPTIONS,
  buildSpacebarTimelineBuckets,
  calculateSpacebarStats,
  classifySpacebarKeyEvent,
  createInitialSpacebarState,
  finishSpacebarSession,
  formatCps,
  formatIntervalMs,
  formatSeconds,
  formatSpacebarSummary,
  recordIgnoredRepeat,
  recordSpacebarPress,
  resetSpacebarSession,
  selectSpacebarDuration,
  selectSpacebarMode,
  syncSpacebarClock,
  type SpacebarDurationSec,
  type SpacebarMode,
  type SpacebarRatingKey,
  type SpacebarSessionState,
} from '../../lib/spacebarCounter'

interface RatingCopy {
  label: string
  range: string
  comment: string
  badgeClass: string
  barClass: string
}

interface SpacebarLocale {
  privacyBadge: string
  privacyNote: string
  antiRepeatBadge: string
  antiRepeatNote: string
  modeLabel: string
  modeTimed: string
  modeFree: string
  durationLabel: string
  durationUnit: (sec: number) => string
  durationLockedHint: string
  statPresses: string
  statRemaining: string
  statElapsed: string
  statLiveCps: string
  statFinalCps: string
  statPeakCps: string
  statAvgInterval: string
  statFastestInterval: string
  statIgnoredRepeats: string
  secondsUnit: string
  spacebarCapLabel: string
  idleTimedTitle: string
  idleTimedSubtitle: (sec: number) => string
  idleFreeTitle: string
  idleFreeSubtitle: string
  runningTimedTitle: string
  runningTimedSubtitle: (remainingSec: string) => string
  runningFreeTitle: string
  runningFreeSubtitle: (elapsedSec: string) => string
  finishedTitle: string
  finishedSubtitle: string
  mobileHint: string
  resetBtn: string
  stopBtn: string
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
  ratings: Record<SpacebarRatingKey, RatingCopy>
}

const LOCALES: Record<Language, SpacebarLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有按键计数与计时仅在当前浏览器内存中完成，不写入 localStorage，零网络请求，刷新即清空。',
    antiRepeatBadge: '防长按连击已开启',
    antiRepeatNote: '按住空格不松产生的系统重复事件（event.repeat）不会计入次数，只统计真实按下。',
    modeLabel: '计数模式',
    modeTimed: '计时挑战',
    modeFree: '自由计数',
    durationLabel: '计时窗口',
    durationUnit: sec => `${sec} 秒`,
    durationLockedHint: '挑战进行中，结束后可切换窗口或点击重置',
    statPresses: '空格按下次数',
    statRemaining: '剩余时间',
    statElapsed: '已用时间',
    statLiveCps: '实时 CPS',
    statFinalCps: '平均 CPS',
    statPeakCps: '峰值 1 秒 CPS',
    statAvgInterval: '平均间隔',
    statFastestInterval: '最快间隔',
    statIgnoredRepeats: '已忽略长按重复',
    secondsUnit: 's',
    spacebarCapLabel: 'SPACE',
    idleTimedTitle: '按空格键或点击下方大按钮开始',
    idleTimedSubtitle: sec => `首次按下立即开始 ${sec} 秒倒计时并计为第 1 次`,
    idleFreeTitle: '按空格键或点击下方大按钮自由计数',
    idleFreeSubtitle: '无时长限制，实时统计按下总数与每秒速率（CPS）',
    runningTimedTitle: '继续快速敲击空格！',
    runningTimedSubtitle: remainingSec => `剩余 ${remainingSec} 秒`,
    runningFreeTitle: '正在计数中…',
    runningFreeSubtitle: elapsedSec => `已进行 ${elapsedSec} 秒`,
    finishedTitle: '挑战完成',
    finishedSubtitle: '已锁定当前成绩，点击「重置」开始新一轮',
    mobileHint: '桌面端直接按物理空格键（已拦截页面滚动）；移动端或鼠标可直接点击上方空格大按钮模拟。',
    resetBtn: '重置',
    stopBtn: '结束本轮',
    copyResultBtn: '复制成绩',
    copySummaryTitle: 'DevToolBox 空格键计数器成绩',
    resultCardTitle: '成绩结算',
    ratingLabel: '手速评级',
    ratingScaleTitle: '空格 CPS 参考区间',
    timelineTitle: '敲击节奏分布',
    timelineHint: '按时间均分为多段展示各区间空格按下次数',
    noDataText: '暂无',
    disclaimerTitle: '说明与提示',
    disclaimerBody:
      '本工具仅供娱乐与键盘响应参考，实测 CPS 会受到机械轴体触发行程、键盘回报率、触控采样率及浏览器事件调度影响。请适度使用，注意手腕休息。',
    ratings: {
      calm: {
        label: '轻松热身',
        range: '< 3 CPS',
        comment: '节奏平稳轻松，试着加快频率看看极限',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      steady: {
        label: '稳健节奏',
        range: '3 – 4.99 CPS',
        comment: '日常单指连敲的常见速度，非常稳定',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      brisk: {
        label: '手速不错',
        range: '5 – 6.99 CPS',
        comment: '明显快于普通节奏，弹性与手感在线',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      rapid: {
        label: '高频达人',
        range: '7 – 8.99 CPS',
        comment: '接近竞技玩家的高频连敲爆发力',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      turbo: {
        label: '涡轮连敲',
        range: '9 – 11.99 CPS',
        comment: '速度极快！双指交替敲击的典型表现',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      legendary: {
        label: '极限手速',
        range: '≥ 12 CPS',
        comment: '惊人的空格键频率，几乎触及外设采样上限',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
  'en-US': {
    privacyBadge: 'Local Only · Zero Upload & No Storage',
    privacyNote: 'All key counts and timers run strictly in browser memory. Nothing is saved to localStorage or uploaded—refreshing clears everything.',
    antiRepeatBadge: 'Hold-Repeat Ignored',
    antiRepeatNote: 'Auto-repeat events fired while holding down the spacebar (event.repeat) are ignored so only distinct presses count.',
    modeLabel: 'Mode',
    modeTimed: 'Timed Challenge',
    modeFree: 'Free Count',
    durationLabel: 'Timer Window',
    durationUnit: sec => `${sec}s`,
    durationLockedHint: 'Challenge in progress. Finish or reset to switch timer window.',
    statPresses: 'Spacebar Presses',
    statRemaining: 'Time Left',
    statElapsed: 'Elapsed Time',
    statLiveCps: 'Live CPS',
    statFinalCps: 'Average CPS',
    statPeakCps: 'Peak 1s CPS',
    statAvgInterval: 'Avg Interval',
    statFastestInterval: 'Fastest Interval',
    statIgnoredRepeats: 'Repeats Ignored',
    secondsUnit: 's',
    spacebarCapLabel: 'SPACE',
    idleTimedTitle: 'Press Spacebar or tap the pad to start',
    idleTimedSubtitle: sec => `First press starts the ${sec}-second timer and counts as press #1`,
    idleFreeTitle: 'Press Spacebar or tap the pad to count',
    idleFreeSubtitle: 'No time limit — tracks total presses and live presses per second (CPS)',
    runningTimedTitle: 'Keep tapping Spacebar!',
    runningTimedSubtitle: remainingSec => `${remainingSec}s remaining`,
    runningFreeTitle: 'Counting…',
    runningFreeSubtitle: elapsedSec => `${elapsedSec}s elapsed`,
    finishedTitle: 'Time Up',
    finishedSubtitle: 'Score locked. Click Reset to start another round.',
    mobileHint: 'Desktop: press the physical Space key (page scroll is prevented). Mobile or mouse: tap the oversized SPACE button above.',
    resetBtn: 'Reset',
    stopBtn: 'Stop Round',
    copyResultBtn: 'Copy Result',
    copySummaryTitle: 'DevToolBox Spacebar Counter Result',
    resultCardTitle: 'Score Summary',
    ratingLabel: 'Speed Tier',
    ratingScaleTitle: 'Spacebar CPS Reference Tiers',
    timelineTitle: 'Press Rhythm Distribution',
    timelineHint: 'Evenly split time buckets showing presses per slice',
    noDataText: '—',
    disclaimerTitle: 'Notes',
    disclaimerBody:
      'For fun and quick keyboard responsiveness checks. Measured CPS depends on switch actuation travel, keyboard polling rate, touch sampling, and browser event scheduling. Take breaks to avoid wrist strain.',
    ratings: {
      calm: {
        label: 'Warm-Up',
        range: '< 3 CPS',
        comment: 'Relaxed pace — try building up a faster rhythm',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      steady: {
        label: 'Steady',
        range: '3 – 4.99 CPS',
        comment: 'Consistent everyday single-finger pace',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      brisk: {
        label: 'Brisk',
        range: '5 – 6.99 CPS',
        comment: 'Clearly faster than casual tapping with good control',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      rapid: {
        label: 'Rapid',
        range: '7 – 8.99 CPS',
        comment: 'Competitive burst speed on the spacebar',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      turbo: {
        label: 'Turbo',
        range: '9 – 11.99 CPS',
        comment: 'Blazing fast — classic alternating two-finger speed',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      legendary: {
        label: 'Extreme',
        range: '≥ 12 CPS',
        comment: 'Extraordinary pace pushing keyboard and browser input limits',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 送信・保存なし',
    privacyNote: 'カウントと計測はすべてブラウザのメモリ内のみで実行されます。localStorage への保存や外部送信はなく、再読み込みで消去されます。',
    antiRepeatBadge: '長押しリピート除外オン',
    antiRepeatNote: 'スペースキーの長押しで発生する連続イベント（event.repeat）は除外し、実際の押下のみカウントします。',
    modeLabel: '計測モード',
    modeTimed: 'タイマーチャレンジ',
    modeFree: 'フリーカウント',
    durationLabel: '計測時間',
    durationUnit: sec => `${sec} 秒`,
    durationLockedHint: '計測中は変更できません。終了後またはリセット後に切り替えできます。',
    statPresses: '押下回数',
    statRemaining: '残り時間',
    statElapsed: '経過時間',
    statLiveCps: '現在 CPS',
    statFinalCps: '平均 CPS',
    statPeakCps: '最高 1 秒 CPS',
    statAvgInterval: '平均間隔',
    statFastestInterval: '最速間隔',
    statIgnoredRepeats: '除外リピート数',
    secondsUnit: 's',
    spacebarCapLabel: 'SPACE',
    idleTimedTitle: 'スペースキーまたは下のボタンで開始',
    idleTimedSubtitle: sec => `最初の 1 回目で ${sec} 秒カウントダウンを開始し 1 回目として計測します`,
    idleFreeTitle: 'スペースキーまたは下のボタンでフリー計測',
    idleFreeSubtitle: '時間制限なしで累計回数と毎秒スピード（CPS）を表示します',
    runningTimedTitle: 'そのまま連打！',
    runningTimedSubtitle: remainingSec => `残り ${remainingSec} 秒`,
    runningFreeTitle: '計測中…',
    runningFreeSubtitle: elapsedSec => `経過 ${elapsedSec} 秒`,
    finishedTitle: '終了',
    finishedSubtitle: '結果を確定しました。「リセット」でもう一度挑戦できます。',
    mobileHint: 'PC は物理スペースキーを押下（スクロール防止済み）。スマホやマウスは上の大きな SPACE ボタンをタップできます。',
    resetBtn: 'リセット',
    stopBtn: '終了する',
    copyResultBtn: '結果をコピー',
    copySummaryTitle: 'DevToolBox スペースキーカウンター結果',
    resultCardTitle: '計測サマリー',
    ratingLabel: 'スピード評価',
    ratingScaleTitle: 'スペース CPS 評価目安',
    timelineTitle: '打鍵リズム分布',
    timelineHint: '計測時間を等分して各区間の押下回数を表示',
    noDataText: '—',
    disclaimerTitle: 'ご案内',
    disclaimerBody:
      '本ツールは参考・娯楽目的です。実測 CPS はキースイッチの作動点、ポーリングレート、タッチサンプリング、ブラウザの処理スケジュールによって変動します。手首の負担にご注意ください。',
    ratings: {
      calm: {
        label: 'ウォームアップ',
        range: '< 3 CPS',
        comment: 'ゆったりしたペースです。少しずつスピードを上げてみましょう',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        barClass: 'bg-slate-400',
      },
      steady: {
        label: '安定ペース',
        range: '3 – 4.99 CPS',
        comment: '片指で無理なく押せる標準的なスピードです',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        barClass: 'bg-blue-500',
      },
      brisk: {
        label: '好調',
        range: '5 – 6.99 CPS',
        comment: '平均より速く、リズムよく安定しています',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        barClass: 'bg-emerald-500',
      },
      rapid: {
        label: '高速連打',
        range: '7 – 8.99 CPS',
        comment: 'ゲーム用途にも十分な瞬発力です',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        barClass: 'bg-amber-500',
      },
      turbo: {
        label: 'ターボ連打',
        range: '9 – 11.99 CPS',
        comment: '非常に高速！両指交互連打クラスのスピードです',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        barClass: 'bg-orange-500',
      },
      legendary: {
        label: '限界突破',
        range: '≥ 12 CPS',
        comment: 'キーボードや入力系の限界に迫る驚異的な連打速度です',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        barClass: 'bg-rose-500',
      },
    },
  },
}

const RATING_ORDER: SpacebarRatingKey[] = [
  'calm',
  'steady',
  'brisk',
  'rapid',
  'turbo',
  'legendary',
]

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export default function SpacebarCounter() {
  const { language } = useI18n()
  const txt = LOCALES[language] ?? LOCALES['zh-CN']

  const [session, setSession] = useState<SpacebarSessionState>(() =>
    createInitialSpacebarState('timed', DEFAULT_SPACEBAR_DURATION_SEC)
  )
  const [nowMs, setNowMs] = useState<number>(() => performance.now())
  const [isPressed, setIsPressed] = useState(false)
  const [pulseKey, setPulseKey] = useState(0)

  const pressReleaseTimerRef = useRef<number | null>(null)
  const lastPointerPressRef = useRef<boolean>(false)
  const sessionRef = useRef<SpacebarSessionState>(session)
  sessionRef.current = session

  const triggerPressVisual = useCallback(() => {
    setIsPressed(true)
    setPulseKey(prev => prev + 1)
    if (pressReleaseTimerRef.current !== null) {
      window.clearTimeout(pressReleaseTimerRef.current)
    }
    pressReleaseTimerRef.current = window.setTimeout(() => {
      setIsPressed(false)
      pressReleaseTimerRef.current = null
    }, 90)
  }, [])

  useEffect(() => {
    return () => {
      if (pressReleaseTimerRef.current !== null) {
        window.clearTimeout(pressReleaseTimerRef.current)
      }
    }
  }, [])

  // Timer tick while running
  useEffect(() => {
    if (session.phase !== 'running') return

    const id = window.setInterval(() => {
      const current = performance.now()
      setNowMs(current)
      setSession(prev => syncSpacebarClock(prev, current))
    }, 40)

    return () => window.clearInterval(id)
  }, [session.phase])

  const handlePress = useCallback(() => {
    const current = performance.now()
    const prev = sessionRef.current
    const next = recordSpacebarPress(prev, current)
    setNowMs(current)
    if (next !== prev) {
      sessionRef.current = next
      setSession(next)
    }
    if (next.pressTimestamps.length > prev.pressTimestamps.length) {
      triggerPressVisual()
    }
  }, [triggerPressVisual])

  // Global physical Spacebar listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return
      const kind = classifySpacebarKeyEvent(e)
      if (kind === 'ignore') return
      e.preventDefault()

      if (kind === 'repeat') {
        const prev = sessionRef.current
        const next = recordIgnoredRepeat(prev)
        if (next !== prev) {
          sessionRef.current = next
          setSession(next)
        }
        return
      }

      handlePress()
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') {
        setIsPressed(false)
      }
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [handlePress])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      lastPointerPressRef.current = true
      handlePress()
    },
    [handlePress]
  )

  const handleButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (lastPointerPressRef.current) {
        lastPointerPressRef.current = false
        return
      }
      // Keyboard activation fallback (e.g. Enter key while focused on button)
      if (e.detail === 0) {
        handlePress()
      }
    },
    [handlePress]
  )

  const handleSelectMode = useCallback((mode: SpacebarMode) => {
    const current = performance.now()
    setNowMs(current)
    setSession(prev => selectSpacebarMode(prev, mode))
  }, [])

  const handleSelectDuration = useCallback((duration: SpacebarDurationSec) => {
    const current = performance.now()
    setNowMs(current)
    setSession(prev => selectSpacebarDuration(prev, duration))
  }, [])

  const handleStopFree = useCallback(() => {
    const current = performance.now()
    setNowMs(current)
    setSession(prev => finishSpacebarSession(prev, current))
  }, [])

  const handleReset = useCallback(() => {
    const current = performance.now()
    setNowMs(current)
    setIsPressed(false)
    setSession(prev => resetSpacebarSession(prev))
  }, [])

  const stats = useMemo(
    () => calculateSpacebarStats(session, nowMs),
    [session, nowMs]
  )

  const timelineBuckets = useMemo(() => {
    if (session.phase === 'idle' || session.startedAtMs === null) return []
    const durationForBuckets =
      session.mode === 'timed'
        ? session.durationSec
        : Math.max(1, stats.elapsedMs / 1000)
    const count =
      session.mode === 'timed'
        ? Math.min(20, Math.max(5, session.durationSec <= 10 ? session.durationSec : 12))
        : 10
    return buildSpacebarTimelineBuckets(
      session.pressTimestamps,
      session.startedAtMs,
      durationForBuckets,
      count
    )
  }, [session.phase, session.mode, session.durationSec, session.startedAtMs, session.pressTimestamps, stats.elapsedMs])

  const maxBucket = useMemo(
    () => Math.max(1, ...timelineBuckets),
    [timelineBuckets]
  )

  const activeRating = stats.rating ? txt.ratings[stats.rating] : null
  const progressPercent = Math.min(100, Math.max(0, stats.progress * 100))

  const summaryText = useMemo(() => {
    return formatSpacebarSummary(stats, {
      title: txt.copySummaryTitle,
      modeLabel: txt.modeLabel,
      modeText: stats.mode === 'timed' ? txt.modeTimed : txt.modeFree,
      durationLabel: txt.durationLabel,
      elapsedLabel: txt.statElapsed,
      totalPressesLabel: txt.statPresses,
      ignoredRepeatsLabel: txt.statIgnoredRepeats,
      cpsLabel: session.phase === 'finished' ? txt.statFinalCps : txt.statLiveCps,
      peakCpsLabel: txt.statPeakCps,
      averageIntervalLabel: txt.statAvgInterval,
      fastestIntervalLabel: txt.statFastestInterval,
      ratingLabel: txt.ratingLabel,
      ratingText: activeRating ? `${activeRating.label} (${activeRating.range})` : txt.noDataText,
      disclaimer: txt.disclaimerBody,
    })
  }, [stats, txt, session.phase, activeRating])

  const padStyle =
    session.phase === 'running'
      ? isPressed
        ? 'border-brand-600 bg-brand-600 text-white shadow-inner translate-y-1'
        : 'border-brand-500 bg-gradient-to-b from-brand-500 to-indigo-600 text-white shadow-[0_8px_0_0_rgba(67,56,202,0.75)]'
      : session.phase === 'finished'
        ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
        : isPressed
          ? 'border-brand-500 bg-brand-100 dark:bg-brand-900/40 text-brand-900 dark:text-brand-100 translate-y-1'
          : 'border-gray-300 dark:border-gray-700 bg-gradient-to-b from-white to-gray-100 dark:from-gray-800 dark:to-gray-900 text-gray-900 dark:text-gray-100 shadow-[0_8px_0_0_rgba(156,163,175,0.45)] dark:shadow-[0_8px_0_0_rgba(17,24,39,0.9)] hover:border-brand-400 dark:hover:border-brand-500'

  const statusHeadline =
    session.phase === 'idle'
      ? session.mode === 'timed'
        ? txt.idleTimedTitle
        : txt.idleFreeTitle
      : session.phase === 'running'
        ? session.mode === 'timed'
          ? txt.runningTimedTitle
          : txt.runningFreeTitle
        : txt.finishedTitle

  const statusSubtitle =
    session.phase === 'idle'
      ? session.mode === 'timed'
        ? txt.idleTimedSubtitle(session.durationSec)
        : txt.idleFreeSubtitle
      : session.phase === 'running'
        ? session.mode === 'timed'
          ? txt.runningTimedSubtitle(formatSeconds(stats.remainingMs, 1))
          : txt.runningFreeSubtitle(formatSeconds(stats.elapsedMs, 1))
        : txt.finishedSubtitle

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy & anti-repeat notices */}
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>{txt.privacyBadge}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-medium">
            <Keyboard className="w-4 h-4 flex-shrink-0" />
            <span>{txt.antiRepeatBadge}</span>
          </div>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 -mt-4 leading-relaxed">
          {txt.privacyNote} {txt.antiRepeatNote}
        </p>

        {/* Controls: Mode & Duration */}
        <div className="card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Mode Switch */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-1">
                {txt.modeLabel}:
              </span>
              <button
                type="button"
                onClick={() => handleSelectMode('timed')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  session.mode === 'timed'
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                }`}
              >
                <Timer className="w-4 h-4" />
                <span>{txt.modeTimed}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('free')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  session.mode === 'free'
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                }`}
              >
                <InfinityIcon className="w-4 h-4" />
                <span>{txt.modeFree}</span>
              </button>
            </div>

            {/* Duration Options (timed mode only) */}
            {session.mode === 'timed' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-1">
                  {txt.durationLabel}:
                </span>
                {SPACEBAR_DURATION_OPTIONS.map(sec => {
                  const active = session.durationSec === sec
                  const disabled = session.phase === 'running'
                  return (
                    <button
                      key={sec}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectDuration(sec)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-indigo-400'
                      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {txt.durationUnit(sec)}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {session.mode === 'timed' && session.phase === 'running' && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {txt.durationLockedHint}
            </p>
          )}
        </div>

        {/* Live Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {txt.statPresses}
              </div>
              <div className="mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {stats.totalPresses}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Keyboard className="w-5 h-5" />
            </div>
          </div>

          <div className="card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {session.mode === 'timed' ? txt.statRemaining : txt.statElapsed}
              </div>
              <div className="mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                {formatSeconds(
                  session.mode === 'timed' ? stats.remainingMs : stats.elapsedMs,
                  2
                )}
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
              <div className="mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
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

        {/* Oversized Spacebar Pad */}
        <div className="card p-4 sm:p-6 space-y-5">
          {session.mode === 'timed' && (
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
          )}

          <div className="flex flex-col items-center gap-4 pt-2 pb-3">
            <div className="text-center space-y-1">
              <div className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                {statusHeadline}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {statusSubtitle}
              </div>
            </div>

            <button
              type="button"
              onPointerDown={handlePointerDown}
              onClick={handleButtonClick}
              onContextMenu={e => {
                if (session.phase === 'running') e.preventDefault()
              }}
              aria-label={txt.spacebarCapLabel}
              style={{
                touchAction: 'manipulation',
                WebkitUserSelect: 'none',
                userSelect: 'none',
                WebkitTapHighlightColor: 'transparent',
              }}
              className={`relative w-full max-w-2xl min-h-[120px] sm:min-h-[140px] rounded-2xl border-2 flex flex-col items-center justify-center gap-2 px-6 py-6 transition-all duration-75 select-none touch-manipulation focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/40 ${padStyle}`}
            >
              <span
                key={pulseKey}
                className="text-2xl sm:text-3xl font-black tracking-[0.28em] font-mono"
              >
                {txt.spacebarCapLabel}
              </span>
              <span
                className={`block w-28 sm:w-40 h-1.5 rounded-full ${
                  session.phase === 'running'
                    ? 'bg-white/60'
                    : 'bg-gray-300 dark:bg-gray-600'
                }`}
              />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {session.mode === 'free' && session.phase === 'running' && (
                <button
                  type="button"
                  onClick={handleStopFree}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition-colors"
                >
                  <Award className="w-4 h-4" />
                  <span>{txt.stopBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{txt.resetBtn}</span>
              </button>
              {stats.totalPresses > 0 && (
                <CopyButton text={summaryText} label={txt.copyResultBtn} />
              )}
            </div>

            {stats.ignoredRepeats > 0 && (
              <div className="text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-full px-3 py-1">
                {txt.statIgnoredRepeats}: {stats.ignoredRepeats}
              </div>
            )}

            <p className="text-xs text-gray-500 dark:text-gray-400 text-center max-w-2xl">
              {txt.mobileHint}
            </p>
          </div>
        </div>

        {/* Summary & Detail Metrics */}
        {stats.totalPresses > 0 && (
          <div className="card p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                  {txt.resultCardTitle}
                </h2>
              </div>
              {activeRating && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${activeRating.badgeClass}`}
                >
                  <span>{activeRating.label}</span>
                  <span className="opacity-75">· {activeRating.range}</span>
                </span>
              )}
            </div>

            {activeRating && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {activeRating.comment}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>{txt.statPeakCps}</span>
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {stats.peakCps1s !== null ? `${stats.peakCps1s} CPS` : txt.noDataText}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statAvgInterval}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {formatIntervalMs(stats.averageIntervalMs)}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statFastestInterval}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {formatIntervalMs(stats.fastestIntervalMs)}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.statIgnoredRepeats}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {stats.ignoredRepeats}
                </div>
              </div>
            </div>

            {timelineBuckets.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
                    <BarChart3 className="w-4 h-4 text-brand-500" />
                    <span>{txt.timelineTitle}</span>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {txt.timelineHint}
                  </span>
                </div>
                <div className="h-28 flex items-end gap-1.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 px-3 pt-4 pb-2">
                  {timelineBuckets.map((count, idx) => {
                    const heightPct = count > 0 ? Math.max(10, (count / maxBucket) * 100) : 4
                    return (
                      <div
                        key={idx}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-1"
                        title={`#${idx + 1}: ${count}`}
                      >
                        <span className="text-[10px] font-mono tabular-nums text-gray-500 dark:text-gray-400 leading-none">
                          {count > 0 ? count : ''}
                        </span>
                        <div
                          className={`w-full rounded-t-md transition-all duration-150 ${
                            count > 0
                              ? 'bg-brand-500 dark:bg-brand-400'
                              : 'bg-gray-200 dark:bg-gray-700'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Rating Scale */}
        <div className="card p-4 sm:p-5 space-y-3">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {txt.ratingScaleTitle}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {RATING_ORDER.map(key => {
              const r = txt.ratings[key]
              const isCurrent = stats.rating === key
              return (
                <div
                  key={key}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    isCurrent
                      ? `${r.badgeClass} ring-2 ring-brand-500/40`
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40'
                  }`}
                >
                  <div className={`h-1.5 w-8 rounded-full mb-2 ${r.barClass}`} />
                  <div className="text-xs font-bold text-gray-900 dark:text-gray-100">
                    {r.label}
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                    {r.range}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="card p-4 flex items-start gap-3 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
          <div className="space-y-1">
            <div className="font-semibold text-gray-700 dark:text-gray-300">
              {txt.disclaimerTitle}
            </div>
            <p>{txt.disclaimerBody}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
