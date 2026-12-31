import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  MousePointerClick,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_THRESHOLD_MS,
  MAX_THRESHOLD_MS,
  MIN_THRESHOLD_MS,
  THRESHOLD_PRESETS_MS,
  createDoubleClickState,
  formatDoubleClickReport,
  formatFaultRate,
  formatIntervalMs,
  getCautionUpperMs,
  recordClick,
  resetDoubleClickState,
  updateButtonFilter,
  updateThreshold,
  type DoubleClickButtonFilter,
  type DoubleClickMouseButton,
  type DoubleClickState,
  type IntervalStatus,
} from '../../lib/doubleClickTest'

interface DoubleClickLocale {
  privacyBadge: string
  privacyNote: string
  testZoneTitle: string
  testZoneHint: string
  testZoneSubHint: string
  firstClickLabel: string
  normalClickBadge: string
  fastClickBadge: string
  faultClickBadge: (threshold: number) => string
  buttonFilterLabel: string
  buttonFilterOptions: Record<DoubleClickButtonFilter, string>
  buttonNames: Record<DoubleClickMouseButton, string>
  thresholdLabel: string
  thresholdUnit: string
  thresholdDesc: (threshold: number, cautionUpper: number) => string
  resetBtn: string
  copyBtn: string
  copyTitle: string
  statTotalClicks: string
  statIntervals: string
  statSuspectedFaults: string
  statSuspectedFaultsNote: string
  statFaultRate: string
  statMinInterval: string
  statAvgInterval: string
  statMaxInterval: string
  statLastInterval: string
  recentListTitle: string
  recentListCount: (shown: number, total: number) => string
  recentListEmpty: string
  recentColSeq: string
  recentColButton: string
  recentColInterval: string
  recentColVisual: string
  recentColStatus: string
  statusLabels: Record<IntervalStatus, string>
  firstClickStatus: string
  historyTruncatedHint: string
  guideTitle: string
  guideItems: string[]
  disclaimerTitle: string
  disclaimerBody: string
}

const LOCALES: Record<Language, DoubleClickLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有点击时间戳仅在当前浏览器内存中计算，零网络请求，不写入 localStorage，不上传、不保存，刷新页面即清空。',
    testZoneTitle: '点击此处测试鼠标双击故障',
    testZoneHint: '请以正常节奏连续单次点击；若鼠标微动老化产生连击，系统会捕获过短的点击间隔',
    testZoneSubHint: '测试区已屏蔽右键菜单、中键自动滚屏、文本选中与双击放大干扰',
    firstClickLabel: '已记录首次点击，请继续点击以计算间隔',
    normalClickBadge: '间隔正常',
    fastClickBadge: '偏快（接近阈值）',
    faultClickBadge: threshold => `疑似双击故障（< ${threshold} ms，估算）`,
    buttonFilterLabel: '监测按键',
    buttonFilterOptions: {
      left: '仅左键',
      right: '仅右键',
      middle: '仅中键',
      all: '全部按键（同键独立计时）',
    },
    buttonNames: {
      left: '左键',
      middle: '中键',
      right: '右键',
      back: '侧键（后退）',
      forward: '侧键（前进）',
      unknown: '未知按键',
    },
    thresholdLabel: '疑似双击判定阈值',
    thresholdUnit: 'ms',
    thresholdDesc: (threshold, cautionUpper) =>
      `同键两次按下间隔 < ${threshold} ms 计为“疑似双击故障（估算）”；${threshold}–${cautionUpper - 1} ms 标为偏快提醒；调节阈值会实时重算当前记录。`,
    resetBtn: '重置记录',
    copyBtn: '复制报告',
    copyTitle: 'DevToolBox 鼠标双击测试报告',
    statTotalClicks: '总点击次数',
    statIntervals: '有效间隔数',
    statSuspectedFaults: '疑似双击故障（估算）',
    statSuspectedFaultsNote: '基于阈值的估算值',
    statFaultRate: '异常占比（估算）',
    statMinInterval: '最短间隔',
    statAvgInterval: '平均间隔',
    statMaxInterval: '最长间隔',
    statLastInterval: '最近一次间隔',
    recentListTitle: '最近点击间隔列表',
    recentListCount: (shown, total) => `显示最近 ${shown} 条（累计 ${total} 次点击）`,
    recentListEmpty: '暂无点击记录，请在上方测试区点击开始检测。',
    recentColSeq: '#',
    recentColButton: '按键',
    recentColInterval: '间隔',
    recentColVisual: '相对条形图（满格 400 ms）',
    recentColStatus: '判定状态',
    statusLabels: {
      fault: '疑似故障（估算）',
      fast: '偏快',
      normal: '正常',
      invalid: '无效',
    },
    firstClickStatus: '基准点击',
    historyTruncatedHint: '已记录超过 2000 个间隔，修改阈值时仅按最近 2000 个间隔重新统计疑似故障次数。',
    guideTitle: '如何排查鼠标双击故障',
    guideItems: [
      '用正常办公频率单击测试区 30–50 次，观察是否出现 < 80 ms（常见参考阈值）的异常短间隔。',
      '部分有意的快速连点也可能低于 80–100 ms，因此可将阈值调低至 50 ms 以减少误判。',
      '若怀疑右键或中键微动老化，可将上方“监测按键”切换至对应按键分别测试。',
      '切换 USB 接口、更换接收器位置或关闭系统双击延迟测试软件有助于排除干扰。',
    ],
    disclaimerTitle: '估算说明',
    disclaimerBody:
      '“疑似双击故障次数”仅为基于当前时间阈值的软件估算，无法直接诊断硬件微动、固件去抖或操作系统设置。刻意快速连点也会被计入异常间隔。',
  },
  'en-US': {
    privacyBadge: 'Local Only · Zero Uploads or Storage',
    privacyNote: 'All click timestamps are calculated solely in browser memory. Zero network requests, no localStorage persistence, nothing uploaded or saved — refreshing clears all data.',
    testZoneTitle: 'Click here to test for double-click faults',
    testZoneHint: 'Perform steady single clicks to check whether a worn switch emits unintended rapid double clicks',
    testZoneSubHint: 'Context menu, middle-click autoscroll, text selection, and double-tap zoom are suppressed inside this area',
    firstClickLabel: 'First click recorded — click again to measure the interval',
    normalClickBadge: 'Normal interval',
    fastClickBadge: 'Fast (near threshold)',
    faultClickBadge: threshold => `Suspected double-click (< ${threshold} ms, estimated)`,
    buttonFilterLabel: 'Monitored Button',
    buttonFilterOptions: {
      left: 'Left Only',
      right: 'Right Only',
      middle: 'Middle Only',
      all: 'All (per-button timing)',
    },
    buttonNames: {
      left: 'Left',
      middle: 'Middle',
      right: 'Right',
      back: 'Back',
      forward: 'Forward',
      unknown: 'Unknown',
    },
    thresholdLabel: 'Fault Detection Threshold',
    thresholdUnit: 'ms',
    thresholdDesc: (threshold, cautionUpper) =>
      `Intervals < ${threshold} ms between presses of the same button count as suspected double-click faults (estimated). Intervals from ${threshold} to ${cautionUpper - 1} ms are marked fast. Adjusting the threshold recalculates existing records immediately.`,
    resetBtn: 'Reset',
    copyBtn: 'Copy Report',
    copyTitle: 'DevToolBox Double Click Test Report',
    statTotalClicks: 'Total Clicks',
    statIntervals: 'Measured Intervals',
    statSuspectedFaults: 'Suspected Faults (Est.)',
    statSuspectedFaultsNote: 'Threshold-based estimate',
    statFaultRate: 'Fault Rate (Est.)',
    statMinInterval: 'Min Interval',
    statAvgInterval: 'Avg Interval',
    statMaxInterval: 'Max Interval',
    statLastInterval: 'Last Interval',
    recentListTitle: 'Recent Click Intervals',
    recentListCount: (shown, total) => `Showing latest ${shown} (${total} clicks total)`,
    recentListEmpty: 'No clicks recorded yet. Click inside the test area above to begin.',
    recentColSeq: '#',
    recentColButton: 'Button',
    recentColInterval: 'Interval',
    recentColVisual: 'Scale Bar (400 ms max)',
    recentColStatus: 'Status',
    statusLabels: {
      fault: 'Suspected Fault (Est.)',
      fast: 'Fast',
      normal: 'Normal',
      invalid: 'Invalid',
    },
    firstClickStatus: 'Baseline',
    historyTruncatedHint: 'Over 2,000 intervals recorded; threshold changes recalculate suspected faults using the latest 2,000 intervals.',
    guideTitle: 'How to Check for Double-Click Issues',
    guideItems: [
      'Click the test area 30–50 times at a relaxed single-click pace and watch for intervals below 80 ms.',
      'Intentional rapid clicking can also fall below 80–100 ms; lower the threshold to 50 ms if needed to avoid false positives.',
      'Switch the monitored button above to test right or middle mouse switches individually.',
      'Also test another USB port or remove wireless interference to rule out non-switch causes.',
    ],
    disclaimerTitle: 'Estimation Notice',
    disclaimerBody:
      'Suspected double-click fault counts are software estimates based purely on your selected time threshold. They cannot definitively diagnose switch hardware, firmware debouncing, or OS settings, and deliberate rapid clicking will also trigger short intervals.',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote: 'すべてのクリック時刻はブラウザメモリ内でのみ計算されます。通信なし、localStorage 保存なし、アップロードなし。再読み込みで消去されます。',
    testZoneTitle: 'ここをクリックしてダブルクリック故障をテスト',
    testZoneHint: '通常のペースでシングルクリックを繰り返し、チャタリングによる異常に短い間隔がないか確認できます',
    testZoneSubHint: 'テストエリア内では右クリックメニュー・中ボタン自動スクロール・文字選択を抑止しています',
    firstClickLabel: '最初のクリックを記録しました。続けてクリックすると間隔を計測します',
    normalClickBadge: '正常な間隔',
    fastClickBadge: 'やや短い（しきい値付近）',
    faultClickBadge: threshold => `ダブルクリック故障の疑い（< ${threshold} ms・推定）`,
    buttonFilterLabel: '対象ボタン',
    buttonFilterOptions: {
      left: '左ボタンのみ',
      right: '右ボタンのみ',
      middle: '中ボタンのみ',
      all: 'すべて（ボタン別計測）',
    },
    buttonNames: {
      left: '左',
      middle: '中',
      right: '右',
      back: '戻る',
      forward: '進む',
      unknown: '不明',
    },
    thresholdLabel: '故障判定しきい値',
    thresholdUnit: 'ms',
    thresholdDesc: (threshold, cautionUpper) =>
      `同じボタンの押下間隔が ${threshold} ms 未満の場合に「疑似ダブルクリック故障（推定）」としてカウントします。${threshold}〜${cautionUpper - 1} ms は注意表示です。しきい値を変更すると現在の記録を即座に再計算します。`,
    resetBtn: 'リセット',
    copyBtn: 'レポートをコピー',
    copyTitle: 'DevToolBox ダブルクリックテストレポート',
    statTotalClicks: '総クリック数',
    statIntervals: '計測間隔数',
    statSuspectedFaults: '疑似故障回数（推定）',
    statSuspectedFaultsNote: 'しきい値ベースの推定値',
    statFaultRate: '異常割合（推定）',
    statMinInterval: '最短間隔',
    statAvgInterval: '平均間隔',
    statMaxInterval: '最長間隔',
    statLastInterval: '直近の間隔',
    recentListTitle: '最近のクリック間隔一覧',
    recentListCount: (shown, total) => `直近 ${shown} 件を表示（累計 ${total} クリック）`,
    recentListEmpty: 'まだ記録がありません。上のテストエリアをクリックして開始してください。',
    recentColSeq: '#',
    recentColButton: 'ボタン',
    recentColInterval: '間隔',
    recentColVisual: '相対バー（上限 400 ms）',
    recentColStatus: '判定',
    statusLabels: {
      fault: '疑似故障（推定）',
      fast: 'やや短い',
      normal: '正常',
      invalid: '無効',
    },
    firstClickStatus: '基準点',
    historyTruncatedHint: '2,000 件を超える間隔が記録されているため、しきい値変更時は直近 2,000 件で疑似故障回数を再計算します。',
    guideTitle: 'チャタリング切り分けの目安',
    guideItems: [
      '普段の操作リズムで 30〜50 回シングルクリックし、80 ms 未満の異常な短間隔が出ないか確認してください。',
      '意図的な高速連打でも 80〜100 ms を下回る場合があります。誤検知を減らすにはしきい値を 50 ms に下げて試してください。',
      '右ボタンや中ボタンの不具合が疑われる場合は、上の「対象ボタン」を切り替えて個別に確認できます。',
      '別の USB ポートや受信機位置の変更もあわせて試すと、環境要因の切り分けに役立ちます。',
    ],
    disclaimerTitle: '推定値について',
    disclaimerBody:
      '「疑似故障回数」は設定した時間しきい値に基づくソフトウェア上の推定値であり、スイッチ故障やファームウェアのデバウンス設定を断定するものではありません。意図的な高速連打も短い間隔としてカウントされます。',
  },
}

const FILTER_ORDER: readonly DoubleClickButtonFilter[] = ['left', 'right', 'middle', 'all']
const BAR_SCALE_MAX_MS = 400

export default function DoubleClickTest() {
  const { language } = useI18n()
  const txt = LOCALES[language]

  const [state, setState] = useState<DoubleClickState>(() =>
    createDoubleClickState({
      thresholdMs: DEFAULT_THRESHOLD_MS,
      buttonFilter: 'left',
    })
  )
  const [flashStatus, setFlashStatus] = useState<IntervalStatus | 'first' | null>(null)
  const flashTimerRef = useRef<number | null>(null)
  const zoneRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useRef<DoubleClickState>(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const triggerFlash = useCallback((status: IntervalStatus | 'first') => {
    setFlashStatus(status)
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current)
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashStatus(null)
      flashTimerRef.current = null
    }, 320)
  }, [])

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current)
      }
    }
  }, [])

  const recordInputClick = useCallback(
    (timestampMs: number, button: number) => {
      const res = recordClick(stateRef.current, { timestampMs, button })
      if (!res.accepted) return
      stateRef.current = res.state
      setState(res.state)
      if (res.record) {
        triggerFlash(res.record.intervalMs === null ? 'first' : res.record.status)
      }
    },
    [triggerFlash]
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Suppress middle-button auto-scroll and browser back/forward side actions inside the pad
      if (e.button === 1 || e.button === 2 || e.button === 3 || e.button === 4) {
        e.preventDefault()
      }
      const now = e.timeStamp >= 0 && Number.isFinite(e.timeStamp) ? e.timeStamp : performance.now()
      recordInputClick(now, e.button)
    },
    [recordInputClick]
  )

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  const handleAuxClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  const handleThresholdChange = useCallback((value: number) => {
    const next = updateThreshold(stateRef.current, value)
    stateRef.current = next
    setState(next)
  }, [])

  const handleFilterChange = useCallback((filter: DoubleClickButtonFilter) => {
    const next = updateButtonFilter(stateRef.current, filter)
    stateRef.current = next
    setState(next)
    setFlashStatus(null)
  }, [])

  const handleReset = useCallback(() => {
    const next = resetDoubleClickState(stateRef.current)
    stateRef.current = next
    setState(next)
    setFlashStatus(null)
  }, [])

  const cautionUpperMs = useMemo(() => getCautionUpperMs(state.thresholdMs), [state.thresholdMs])

  const reportText = useMemo(
    () =>
      formatDoubleClickReport(state, {
        title: txt.copyTitle,
        buttonFilterLabel: txt.buttonFilterLabel,
        buttonFilterText: txt.buttonFilterOptions[state.buttonFilter],
        thresholdLabel: txt.thresholdLabel,
        totalClicksLabel: txt.statTotalClicks,
        intervalCountLabel: txt.statIntervals,
        suspectedFaultsLabel: txt.statSuspectedFaults,
        minIntervalLabel: txt.statMinInterval,
        avgIntervalLabel: txt.statAvgInterval,
        maxIntervalLabel: txt.statMaxInterval,
        lastIntervalLabel: txt.statLastInterval,
        disclaimer: txt.disclaimerBody,
      }),
    [state, txt]
  )

  const lastEvent = state.lastEvent

  const padToneClass =
    flashStatus === 'fault'
      ? 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-100 scale-[0.995]'
      : flashStatus === 'fast'
        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 scale-[0.995]'
        : flashStatus === 'normal' || flashStatus === 'first'
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-900 dark:text-brand-100 scale-[0.995]'
          : state.stats.faultCount > 0
            ? 'border-red-300 dark:border-red-800/80 bg-gradient-to-b from-white to-red-50/40 dark:from-gray-900 dark:to-red-950/20 hover:border-red-400 dark:hover:border-red-700 text-gray-900 dark:text-gray-100'
            : 'border-gray-300 dark:border-gray-700 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-800/80 hover:border-brand-400 dark:hover:border-brand-500 text-gray-900 dark:text-gray-100'

  const statusPill = useMemo(() => {
    if (!lastEvent) return null
    if (lastEvent.intervalMs === null) {
      return {
        label: txt.firstClickLabel,
        className:
          'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 border border-blue-200 dark:border-blue-800',
        icon: <Info className="w-4 h-4 shrink-0" />,
      }
    }
    if (lastEvent.status === 'fault') {
      return {
        label: txt.faultClickBadge(state.thresholdMs),
        className:
          'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 border border-red-200 dark:border-red-800',
        icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
      }
    }
    if (lastEvent.status === 'fast') {
      return {
        label: txt.fastClickBadge,
        className:
          'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border border-amber-200 dark:border-amber-800',
        icon: <Clock className="w-4 h-4 shrink-0" />,
      }
    }
    return {
      label: txt.normalClickBadge,
      className:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800',
      icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
    }
  }, [lastEvent, state.thresholdMs, txt])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm">
          <div className="flex items-start gap-2.5 text-emerald-900 dark:text-emerald-100">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <span className="font-semibold">{txt.privacyBadge}</span>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-200/80 mt-0.5">
                {txt.privacyNote}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <CopyButton text={reportText} label={txt.copyBtn} />
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {txt.resetBtn}
            </button>
          </div>
        </div>

        {/* Controls: button filter + adjustable threshold */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
              <MousePointerClick className="w-4 h-4 text-brand-500" />
              {txt.buttonFilterLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {FILTER_ORDER.map(opt => {
                const active = state.buttonFilter === opt
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleFilterChange(opt)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400'
                    }`}
                  >
                    {txt.buttonFilterOptions[opt]}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                <SlidersHorizontal className="w-4 h-4 text-brand-500" />
                {txt.thresholdLabel}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">&lt;</span>
                <input
                  type="number"
                  min={MIN_THRESHOLD_MS}
                  max={MAX_THRESHOLD_MS}
                  step={5}
                  value={state.thresholdMs}
                  aria-label={txt.thresholdLabel}
                  onChange={e => handleThresholdChange(Number(e.target.value))}
                  className="w-20 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-right font-mono text-sm font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {txt.thresholdUnit}
                </span>
              </div>
            </div>

            <input
              type="range"
              min={MIN_THRESHOLD_MS}
              max={MAX_THRESHOLD_MS}
              step={5}
              value={state.thresholdMs}
              aria-label={txt.thresholdLabel}
              onChange={e => handleThresholdChange(Number(e.target.value))}
              className="w-full accent-brand-500 cursor-pointer"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {THRESHOLD_PRESETS_MS.map(preset => {
                const active = state.thresholdMs === preset
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleThresholdChange(preset)}
                    className={`rounded-md px-2 py-0.5 font-mono text-xs border transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {preset} ms
                  </button>
                )
              })}
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {txt.thresholdDesc(state.thresholdMs, cautionUpperMs)}
            </p>
          </div>
        </div>

        {/* Interactive click test zone */}
        <div
          ref={zoneRef}
          role="button"
          tabIndex={0}
          onMouseDown={handleMouseDown}
          onContextMenu={handleContextMenu}
          onAuxClick={handleAuxClick}
          onKeyDown={e => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              if (e.repeat) return
              const now = e.timeStamp >= 0 && Number.isFinite(e.timeStamp) ? e.timeStamp : performance.now()
              recordInputClick(now, 0)
            }
          }}
          className={`relative select-none touch-manipulation cursor-pointer rounded-2xl border-2 border-dashed px-6 py-12 sm:py-16 text-center transition-all duration-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950 ${padToneClass}`}
        >
          <div className="max-w-xl mx-auto space-y-4">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 shadow-sm">
              <MousePointerClick className="w-7 h-7 text-brand-500" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                {txt.testZoneTitle}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {txt.testZoneHint}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {txt.testZoneSubHint}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 pt-2">
              <div className="font-mono text-4xl sm:text-5xl font-bold tabular-nums">
                {lastEvent && lastEvent.intervalMs !== null
                  ? formatIntervalMs(lastEvent.intervalMs)
                  : '— ms'}
              </div>
              {statusPill && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusPill.className}`}
                >
                  {statusPill.icon}
                  {statusPill.label}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Summary stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statTotalClicks}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {state.totalClicks}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              state.stats.faultCount > 0
                ? 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/40'
                : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
            }`}
          >
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              {state.stats.faultCount > 0 && (
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
              )}
              <span className="truncate">{txt.statSuspectedFaults}</span>
            </div>
            <div
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                state.stats.faultCount > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-gray-900 dark:text-gray-100'
              }`}
            >
              {state.stats.faultCount}
            </div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              {txt.statSuspectedFaultsNote}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statFaultRate}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {formatFaultRate(state.stats.faultRate)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statMinInterval}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {formatIntervalMs(state.stats.minIntervalMs)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statAvgInterval}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {formatIntervalMs(state.stats.avgIntervalMs)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statMaxInterval}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {formatIntervalMs(state.stats.maxIntervalMs)}
            </div>
          </div>
        </div>

        {state.historyTruncated && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>{txt.historyTruncatedHint}</span>
          </div>
        )}

        {/* Recent intervals list */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
              <Activity className="w-4 h-4 text-brand-500" />
              {txt.recentListTitle}
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {txt.recentListCount(state.recentEvents.length, state.totalClicks)}
            </span>
          </div>

          {state.recentEvents.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
              {txt.recentListEmpty}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium w-16">{txt.recentColSeq}</th>
                    <th className="px-4 py-2 text-left font-medium w-28">{txt.recentColButton}</th>
                    <th className="px-4 py-2 text-right font-medium w-28">{txt.recentColInterval}</th>
                    <th className="px-4 py-2 text-left font-medium min-w-[160px]">{txt.recentColVisual}</th>
                    <th className="px-4 py-2 text-left font-medium w-40">{txt.recentColStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {state.recentEvents.map(event => {
                    const widthPct =
                      event.intervalMs === null
                        ? 0
                        : Math.min(100, Math.max(2, (event.intervalMs / BAR_SCALE_MAX_MS) * 100))
                    const thresholdPct = Math.min(100, (state.thresholdMs / BAR_SCALE_MAX_MS) * 100)
                    const barColor =
                      event.status === 'fault'
                        ? 'bg-red-500'
                        : event.status === 'fast'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    const badgeClass =
                      event.intervalMs === null
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200'
                        : event.status === 'fault'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200'
                          : event.status === 'fast'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'

                    return (
                      <tr
                        key={event.seq}
                        className={
                          event.isFault
                            ? 'bg-red-50/50 dark:bg-red-950/20'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="px-4 py-2 font-mono text-xs text-gray-500 dark:text-gray-400">
                          {event.seq}
                        </td>
                        <td className="px-4 py-2 text-xs text-gray-700 dark:text-gray-300">
                          {txt.buttonNames[event.button]}
                        </td>
                        <td
                          className={`px-4 py-2 text-right font-mono text-xs font-semibold tabular-nums ${
                            event.isFault
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-gray-900 dark:text-gray-100'
                          }`}
                        >
                          {formatIntervalMs(event.intervalMs)}
                        </td>
                        <td className="px-4 py-2">
                          <div className="relative h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                            {event.intervalMs !== null && (
                              <div
                                className={`h-full rounded-full transition-all ${barColor}`}
                                style={{ width: `${widthPct}%` }}
                              />
                            )}
                            <div
                              className="absolute inset-y-0 w-px bg-red-600/80 dark:bg-red-400/80"
                              style={{ left: `${thresholdPct}%` }}
                              aria-hidden="true"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}>
                            {event.intervalMs === null
                              ? txt.firstClickStatus
                              : txt.statusLabels[event.status]}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Guide & Disclaimer */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-500" />
              {txt.guideTitle}
            </h3>
            <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 list-disc pl-5 leading-relaxed">
              {txt.guideItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              {txt.disclaimerTitle}
            </h3>
            <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              {txt.disclaimerBody}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
