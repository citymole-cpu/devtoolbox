import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Activity,
  Gauge,
  Info,
  Mouse,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  createPollingSessionState,
  formatHz,
  formatIntervalMs,
  formatPollingReport,
  getSessionStats,
  getTotalIgnoredCount,
  recordPointerTimestamp,
  resetPollingSessionState,
  type IntervalSample,
  type PointerInputType,
  type PollingSessionState,
  type PollingStats,
  type TierConfidence,
} from '../../lib/mousePollingRateTest'

interface PollingLocale {
  privacyBadge: string
  privacyNote: string
  coalesceWarningTitle: string
  coalesceWarningBody: string
  startBtn: string
  pauseBtn: string
  resetBtn: string
  copyBtn: string
  copyTitle: string
  coalescedToggleLabel: string
  coalescedSupported: string
  coalescedUnsupported: string
  coalescedOn: string
  coalescedOff: string
  testZoneReadyTitle: string
  testZonePausedTitle: string
  testZoneActiveTitle: string
  testZoneHint: string
  testZoneSubHint: string
  pointerTypeLabel: string
  pointerTypes: Record<PointerInputType, string>
  statusRunning: string
  statusPaused: string
  statusWaiting: string
  statCurrentHz: string
  statCurrentSub: (rawHz: string) => string
  statAvgHz: string
  statPeakHz: string
  statPeakNote: string
  statEstimatedTier: string
  statEstimateTag: string
  statNotEnoughData: string
  statEventCount: string
  statValidSamples: (n: number) => string
  confidenceLabels: Record<TierConfidence, string>
  deltaFromTier: (deltaHz: number, pct: number) => string
  trendTitle: string
  trendSubtitle: (count: number) => string
  trendEmpty: string
  trendModeHz: string
  trendModeMs: string
  trendMinLabel: string
  trendMaxLabel: string
  distributionTitle: string
  distributionSubtitle: string
  distributionEmpty: string
  detailsTitle: string
  detailAvgInterval: string
  detailMedianInterval: string
  detailMedianHz: string
  detailMinInterval: string
  detailMaxInterval: string
  detailP95Interval: string
  detailJitter: string
  detailStability: string
  detailIgnored: string
  detailIgnoredBreakdown: (zero: number, back: number, inv: number, idle: number) => string
  guideTitle: string
  guideItems: string[]
  historyTruncatedHint: string
  reportPointerType: string
  reportEvents: string
  reportSamples: string
  reportTier: string
  reportCurrentHz: string
  reportAvgHz: string
  reportMedianHz: string
  reportPeakHz: string
  reportAvgInterval: string
  reportMinMaxInterval: string
  reportP95Interval: string
  reportJitter: string
  reportIgnored: string
  reportCoalesced: string
  reportDistribution: string
  reportEstimateNote: string
}

const LOCALES: Record<Language, PollingLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有指针事件与时间戳仅在当前浏览器内存中计算，零网络请求，不写入 localStorage，不上传、不保存，刷新页面即清空。',
    coalesceWarningTitle: '浏览器事件合并提示（结果为估算值）',
    coalesceWarningBody:
      '现代浏览器常会将高频 pointermove 事件合并到显示器刷新率（如 60/120/144 Hz），或受操作系统调度影响产生突发短间隔。本工具测得的回报率、峰值 Hz 与匹配档位均为估算值，仅作参考。',
    startBtn: '开始测试',
    pauseBtn: '暂停',
    resetBtn: '重置',
    copyBtn: '复制报告',
    copyTitle: 'DevToolBox 鼠标回报率测试报告',
    coalescedToggleLabel: '读取合并前事件 (getCoalescedEvents)',
    coalescedSupported: '当前浏览器支持',
    coalescedUnsupported: '当前浏览器不支持，已自动使用标准事件',
    coalescedOn: '已开启',
    coalescedOff: '已关闭（仅标准 pointermove）',
    testZoneReadyTitle: '在此区域内快速画圈移动鼠标或触控笔',
    testZonePausedTitle: '测试已暂停，点击“继续/开始测试”恢复测量',
    testZoneActiveTitle: '正在实时采集回报率...',
    testZoneHint: '请保持匀速或快速持续画圈移动，避免长时间停顿；支持鼠标、触控笔与触屏拖动',
    testZoneSubHint: '测试区已禁用页面滚动与文本选中，点击右上角可暂停或重置',
    pointerTypeLabel: '输入设备',
    pointerTypes: {
      mouse: '鼠标',
      pen: '触控笔',
      touch: '触摸屏',
      unknown: '等待输入',
    },
    statusRunning: '监测中',
    statusPaused: '已暂停',
    statusWaiting: '等待移动',
    statCurrentHz: '当前回报率（平滑）',
    statCurrentSub: rawHz => `最近单次：${rawHz}`,
    statAvgHz: '平均回报率',
    statPeakHz: '峰值回报率（估算）',
    statPeakNote: '由最短有效间隔换算，可能受突发事件影响',
    statEstimatedTier: '估算档位',
    statEstimateTag: '估算',
    statNotEnoughData: '样本不足',
    statEventCount: '事件总数',
    statValidSamples: n => `有效间隔 ${n} 条`,
    confidenceLabels: {
      high: '匹配度高（估算）',
      medium: '匹配度中（估算）',
      low: '波动较大（估算）',
    },
    deltaFromTier: (deltaHz, pct) =>
      `较档位 ${deltaHz >= 0 ? '+' : ''}${deltaHz.toFixed(1)} Hz（偏差 ${pct.toFixed(1)}%）`,
    trendTitle: '实时回报率 / 间隔走势',
    trendSubtitle: count => `最近 ${count} 个有效间隔`,
    trendEmpty: '在上方测试区内移动鼠标后，这里会实时绘制最近间隔与回报率走势图。',
    trendModeHz: '回报率 (Hz)',
    trendModeMs: '间隔 (ms)',
    trendMinLabel: '最低',
    trendMaxLabel: '最高',
    distributionTitle: '间隔分布统计',
    distributionSubtitle: '按常见回报率档位中点区间统计全部有效间隔占比',
    distributionEmpty: '暂无有效间隔样本。',
    detailsTitle: '详细统计指标',
    detailAvgInterval: '平均间隔',
    detailMedianInterval: '中位间隔',
    detailMedianHz: '中位回报率',
    detailMinInterval: '最短间隔',
    detailMaxInterval: '最长间隔',
    detailP95Interval: 'P95 间隔',
    detailJitter: '间隔抖动 (标准差)',
    detailStability: '稳定性评分',
    detailIgnored: '已过滤事件',
    detailIgnoredBreakdown: (zero, back, inv, idle) =>
      `零间隔 ${zero} · 倒序 ${back} · 非法 ${inv} · 停顿 ${idle}`,
    guideTitle: '测得更接近真实回报率的建议',
    guideItems: [
      '持续快速画大圆圈移动鼠标，保持移动速度均匀，以触发鼠标主控持续上报数据。',
      '若浏览器支持 getCoalescedEvents()，开启后通常比标准 pointermove 更接近原生 USB/2.4G 回报率。',
      '高刷新率显示器或高性能模式下，浏览器事件合并更少；节能模式或后台标签页会明显拉低估算值。',
      '无线鼠标在 2.4G 接收器模式与蓝牙模式下的回报率差异很大（蓝牙常见约 90–133 Hz）。',
    ],
    historyTruncatedHint: '已累计超过 5000 个间隔；中位数、P95、抖动与走势基于最近 5000 个间隔计算，均值与分布保留全部样本。',
    reportPointerType: '输入设备',
    reportEvents: '收到事件总数',
    reportSamples: '有效间隔样本数',
    reportTier: '估算常见档位',
    reportCurrentHz: '当前回报率（平滑）',
    reportAvgHz: '平均回报率',
    reportMedianHz: '中位回报率',
    reportPeakHz: '峰值回报率（估算）',
    reportAvgInterval: '平均间隔',
    reportMinMaxInterval: '最短 / 最长间隔',
    reportP95Interval: 'P95 间隔',
    reportJitter: '抖动标准差',
    reportIgnored: '已忽略异常/停顿',
    reportCoalesced: 'getCoalescedEvents()',
    reportDistribution: '间隔分布',
    reportEstimateNote: '注：受浏览器事件合并与系统调度影响，以上数据均为估算值。',
  },
  'en-US': {
    privacyBadge: 'Local Only · Zero Uploads or Storage',
    privacyNote: 'All pointer events and timestamps are calculated strictly in browser memory. Zero network requests, no localStorage persistence, nothing uploaded or saved — refreshing clears all data.',
    coalesceWarningTitle: 'Browser Event Coalescing Notice (Estimated Results)',
    coalesceWarningBody:
      'Modern browsers frequently coalesce high-frequency pointermove events to the display refresh rate (e.g. 60/120/144 Hz), and OS scheduling can produce short bursts. All reported Hz values, peak rates, and matched tiers are estimates for reference only.',
    startBtn: 'Start Test',
    pauseBtn: 'Pause',
    resetBtn: 'Reset',
    copyBtn: 'Copy Report',
    copyTitle: 'DevToolBox Mouse Polling Rate Test Report',
    coalescedToggleLabel: 'Use getCoalescedEvents()',
    coalescedSupported: 'Supported in this browser',
    coalescedUnsupported: 'Not supported — falling back to standard pointermove',
    coalescedOn: 'Enabled',
    coalescedOff: 'Disabled (standard pointermove only)',
    testZoneReadyTitle: 'Move your mouse or stylus quickly in circles here',
    testZonePausedTitle: 'Paused — click Start Test to resume measuring',
    testZoneActiveTitle: 'Sampling polling rate in real time...',
    testZoneHint: 'Keep moving in smooth, rapid circles without long pauses. Supports mouse, stylus, and touch dragging.',
    testZoneSubHint: 'Scrolling and text selection are disabled inside this area.',
    pointerTypeLabel: 'Input Device',
    pointerTypes: {
      mouse: 'Mouse',
      pen: 'Stylus',
      touch: 'Touch',
      unknown: 'Waiting',
    },
    statusRunning: 'Sampling',
    statusPaused: 'Paused',
    statusWaiting: 'Ready',
    statCurrentHz: 'Current Rate (Smoothed)',
    statCurrentSub: rawHz => `Last interval: ${rawHz}`,
    statAvgHz: 'Average Rate',
    statPeakHz: 'Peak Rate (Est.)',
    statPeakNote: 'Derived from shortest valid interval; may reflect bursts',
    statEstimatedTier: 'Estimated Tier',
    statEstimateTag: 'Est.',
    statNotEnoughData: 'Need more samples',
    statEventCount: 'Total Events',
    statValidSamples: n => `${n} valid intervals`,
    confidenceLabels: {
      high: 'Close match (Est.)',
      medium: 'Moderate match (Est.)',
      low: 'High variance (Est.)',
    },
    deltaFromTier: (deltaHz, pct) =>
      `${deltaHz >= 0 ? '+' : ''}${deltaHz.toFixed(1)} Hz vs tier (${pct.toFixed(1)}% off)`,
    trendTitle: 'Live Rate / Interval Trend',
    trendSubtitle: count => `Last ${count} valid intervals`,
    trendEmpty: 'Move your pointer inside the test area above to plot the live interval and polling rate trend.',
    trendModeHz: 'Rate (Hz)',
    trendModeMs: 'Interval (ms)',
    trendMinLabel: 'Min',
    trendMaxLabel: 'Max',
    distributionTitle: 'Interval Distribution',
    distributionSubtitle: 'All valid intervals grouped around standard polling rate midpoints',
    distributionEmpty: 'No valid interval samples yet.',
    detailsTitle: 'Detailed Metrics',
    detailAvgInterval: 'Avg Interval',
    detailMedianInterval: 'Median Interval',
    detailMedianHz: 'Median Rate',
    detailMinInterval: 'Min Interval',
    detailMaxInterval: 'Max Interval',
    detailP95Interval: 'P95 Interval',
    detailJitter: 'Jitter (Std Dev)',
    detailStability: 'Stability Score',
    detailIgnored: 'Ignored Events',
    detailIgnoredBreakdown: (zero, back, inv, idle) =>
      `0ms: ${zero} · Backwards: ${back} · Invalid: ${inv} · Idle: ${idle}`,
    guideTitle: 'Tips for More Representative Readings',
    guideItems: [
      'Draw large, continuous circles at a steady fast speed so the sensor reports continuously.',
      'When available, enabling getCoalescedEvents() usually gets closer to raw USB/2.4GHz report rates than standard pointermove.',
      'Power-saving modes or background CPU load can introduce event batching and lower estimated Hz.',
      'Bluetooth mice commonly report around 90–133 Hz, whereas wired or 2.4GHz receivers often reach 500–1000 Hz or higher.',
    ],
    historyTruncatedHint: 'Over 5,000 intervals recorded; median, P95, jitter, and chart use the latest 5,000 intervals, while average and distribution retain all samples.',
    reportPointerType: 'Input Device',
    reportEvents: 'Total Events',
    reportSamples: 'Valid Intervals',
    reportTier: 'Estimated Tier',
    reportCurrentHz: 'Current Rate (Smoothed)',
    reportAvgHz: 'Average Rate',
    reportMedianHz: 'Median Rate',
    reportPeakHz: 'Peak Rate (Est.)',
    reportAvgInterval: 'Avg Interval',
    reportMinMaxInterval: 'Min / Max Interval',
    reportP95Interval: 'P95 Interval',
    reportJitter: 'Jitter (Std Dev)',
    reportIgnored: 'Ignored Events',
    reportCoalesced: 'getCoalescedEvents()',
    reportDistribution: 'Interval Distribution',
    reportEstimateNote: 'Note: Browser event coalescing and OS scheduling mean these values are estimates only.',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote: 'すべてのポインターイベントと時刻はブラウザメモリ内でのみ計算されます。通信なし、localStorage 保存なし、アップロードなし。再読み込みで消去されます。',
    coalesceWarningTitle: 'ブラウザのイベント統合に関する注意（推定値）',
    coalesceWarningBody:
      '多くのブラウザは高頻度の pointermove イベントを画面のリフレッシュレート（60/120/144 Hz など）に統合したり、OS のスケジュール都合で短いバーストを発生させます。表示される Hz・ピーク値・判定帯域はすべて推定値です。',
    startBtn: 'テスト開始',
    pauseBtn: '一時停止',
    resetBtn: 'リセット',
    copyBtn: 'レポートをコピー',
    copyTitle: 'DevToolBox マウスポーリングレートテストレポート',
    coalescedToggleLabel: 'getCoalescedEvents() を使用',
    coalescedSupported: 'このブラウザは対応しています',
    coalescedUnsupported: '非対応のため標準 pointermove を使用します',
    coalescedOn: '有効',
    coalescedOff: '無効（標準 pointermove のみ）',
    testZoneReadyTitle: 'このエリア内でマウスやスタイラスを素早く円で動かしてください',
    testZonePausedTitle: '一時停止中です。「テスト開始」で計測を再開できます',
    testZoneActiveTitle: 'ポーリングレートをリアルタイム計測中...',
    testZoneHint: '大きな円を描くように止まらず連続して動かしてください。マウス・スタイラス・タッチ操作に対応しています。',
    testZoneSubHint: 'エリア内ではスクロールと文字選択を無効化しています。',
    pointerTypeLabel: '入力デバイス',
    pointerTypes: {
      mouse: 'マウス',
      pen: 'スタイラス',
      touch: 'タッチ',
      unknown: '入力待ち',
    },
    statusRunning: '計測中',
    statusPaused: '一時停止',
    statusWaiting: '待機中',
    statCurrentHz: '現在のレート（平滑）',
    statCurrentSub: rawHz => `直近 1 回：${rawHz}`,
    statAvgHz: '平均レート',
    statPeakHz: 'ピークレート（推定）',
    statPeakNote: '最短の有効間隔から算出（バースト影響の可能性あり）',
    statEstimatedTier: '推定帯域',
    statEstimateTag: '推定',
    statNotEnoughData: 'サンプル不足',
    statEventCount: 'イベント総数',
    statValidSamples: n => `有効間隔 ${n} 件`,
    confidenceLabels: {
      high: '一致度：高（推定）',
      medium: '一致度：中（推定）',
      low: 'ばらつき大（推定）',
    },
    deltaFromTier: (deltaHz, pct) =>
      `基準比 ${deltaHz >= 0 ? '+' : ''}${deltaHz.toFixed(1)} Hz（誤差 ${pct.toFixed(1)}%）`,
    trendTitle: 'リアルタイム推移（レート / 間隔）',
    trendSubtitle: count => `直近 ${count} 件の有効間隔`,
    trendEmpty: '上のテストエリアでポインターを動かすと、ここにリアルタイムの推移グラフが表示されます。',
    trendModeHz: 'レート (Hz)',
    trendModeMs: '間隔 (ms)',
    trendMinLabel: '最小',
    trendMaxLabel: '最大',
    distributionTitle: '間隔の分布',
    distributionSubtitle: '一般的なポーリングレート帯域の中間値で全有効間隔を集計',
    distributionEmpty: '有効な間隔サンプルがまだありません。',
    detailsTitle: '詳細メトリクス',
    detailAvgInterval: '平均間隔',
    detailMedianInterval: '中央値間隔',
    detailMedianHz: '中央値レート',
    detailMinInterval: '最短間隔',
    detailMaxInterval: '最長間隔',
    detailP95Interval: 'P95 間隔',
    detailJitter: 'ジッター (標準偏差)',
    detailStability: '安定性スコア',
    detailIgnored: '除外イベント',
    detailIgnoredBreakdown: (zero, back, inv, idle) =>
      `0ms: ${zero} · 逆順: ${back} · 不正: ${inv} · 停止: ${idle}`,
    guideTitle: 'より安定した計測結果を得るコツ',
    guideItems: [
      '止めずに素早く大きな円を描き続けると、連続したレポート間隔を計測しやすくなります。',
      'ブラウザが対応している場合、getCoalescedEvents() を有効にすると実レートに近い推定値が得られやすくなります。',
      '省電力モードや高負荷時はイベント統合が強くなり、推定 Hz が低下することがあります。',
      'Bluetooth 接続では 90〜133 Hz 前後、有線や専用レシーバーでは 500〜1000 Hz 以上になるのが一般的です。',
    ],
    historyTruncatedHint: '有効間隔が 5,000 件を超えたため、中央値・P95・ジッター・推移は直近 5,000 件で計算しています（平均と分布は全件を保持）。',
    reportPointerType: '入力デバイス',
    reportEvents: 'イベント総数',
    reportSamples: '有効間隔サンプル数',
    reportTier: '推定帯域',
    reportCurrentHz: '現在のレート（平滑）',
    reportAvgHz: '平均レート',
    reportMedianHz: '中央値レート',
    reportPeakHz: 'ピークレート（推定）',
    reportAvgInterval: '平均間隔',
    reportMinMaxInterval: '最短 / 最長間隔',
    reportP95Interval: 'P95 間隔',
    reportJitter: 'ジッター (標準偏差)',
    reportIgnored: '除外イベント',
    reportCoalesced: 'getCoalescedEvents()',
    reportDistribution: '間隔分布',
    reportEstimateNote: '注：ブラウザのイベント統合や OS 処理の影響を受けるため、すべて推定値です。',
  },
}

interface Snapshot {
  stats: PollingStats
  recentSamples: IntervalSample[]
  rawEventCount: number
  pointerType: PointerInputType
  ignoredCount: number
  zeroIntervalCount: number
  backwardsCount: number
  invalidCount: number
  idleGapCount: number
  historyTruncated: boolean
  lastCursorPos: { x: number; y: number } | null
}

function makeSnapshot(
  state: PollingSessionState,
  lastCursorPos: { x: number; y: number } | null,
): Snapshot {
  return {
    stats: getSessionStats(state),
    recentSamples: state.recentSamples.slice(),
    rawEventCount: state.rawEventCount,
    pointerType: state.pointerType,
    ignoredCount: getTotalIgnoredCount(state),
    zeroIntervalCount: state.zeroIntervalCount,
    backwardsCount: state.backwardsCount,
    invalidCount: state.invalidCount,
    idleGapCount: state.idleGapCount,
    historyTruncated: state.historyTruncated,
    lastCursorPos,
  }
}

export default function MousePollingRateTest() {
  const { language } = useI18n()
  const t = LOCALES[language]

  const coalescedSupported = useMemo(
    () => typeof PointerEvent !== 'undefined' && typeof PointerEvent.prototype.getCoalescedEvents === 'function',
    [],
  )

  const [isRunning, setIsRunning] = useState(true)
  const [useCoalesced, setUseCoalesced] = useState(true)
  const [trendMode, setTrendMode] = useState<'hz' | 'ms'>('hz')
  const [isPointerInside, setIsPointerInside] = useState(false)

  const sessionRef = useRef<PollingSessionState>(createPollingSessionState())
  const cursorPosRef = useRef<{ x: number; y: number } | null>(null)
  const rafRef = useRef<number | null>(null)
  const dirtyRef = useRef(false)

  const [snapshot, setSnapshot] = useState<Snapshot>(() => makeSnapshot(sessionRef.current, null))

  const flushSnapshot = useCallback(() => {
    rafRef.current = null
    if (!dirtyRef.current) return
    dirtyRef.current = false
    setSnapshot(makeSnapshot(sessionRef.current, cursorPosRef.current))
  }, [])

  const scheduleFlush = useCallback(() => {
    dirtyRef.current = true
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(flushSnapshot)
    }
  }, [flushSnapshot])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        sessionRef.current.lastTimestampMs = null
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const handleToggleRunning = useCallback(() => {
    setIsRunning(prev => {
      const next = !prev
      // Always break the timing streak when pausing/resuming to avoid giant gap jumps.
      sessionRef.current.lastTimestampMs = null
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    dirtyRef.current = false
    sessionRef.current = resetPollingSessionState(sessionRef.current)
    cursorPosRef.current = null
    setSnapshot(makeSnapshot(sessionRef.current, null))
  }, [])

  const handlePointerEnter = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    setIsPointerInside(true)
    sessionRef.current.lastTimestampMs = null
    const rect = e.currentTarget.getBoundingClientRect()
    cursorPosRef.current = {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    }
  }, [])

  const handlePointerLeave = useCallback(() => {
    setIsPointerInside(false)
    sessionRef.current.lastTimestampMs = null
  }, [])

  const handlePointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isRunning) return
    const rect = e.currentTarget.getBoundingClientRect()
    cursorPosRef.current = {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    }
    // Start a fresh baseline on pointer down (especially useful for touch drags).
    sessionRef.current.lastTimestampMs = null
    recordPointerTimestamp(sessionRef.current, e.timeStamp, e.pointerType)
    scheduleFlush()
  }, [isRunning, scheduleFlush])

  const handlePointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    cursorPosRef.current = {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    }

    if (!isRunning) return

    const nativeEvt = e.nativeEvent
    if (useCoalesced && coalescedSupported && typeof nativeEvt.getCoalescedEvents === 'function') {
      const coalesced = nativeEvt.getCoalescedEvents()
      if (coalesced && coalesced.length > 0) {
        for (let i = 0; i < coalesced.length; i += 1) {
          const item = coalesced[i]
          recordPointerTimestamp(sessionRef.current, item.timeStamp, item.pointerType || nativeEvt.pointerType)
        }
        scheduleFlush()
        return
      }
    }

    recordPointerTimestamp(sessionRef.current, nativeEvt.timeStamp, nativeEvt.pointerType)
    scheduleFlush()
  }, [coalescedSupported, isRunning, scheduleFlush, useCoalesced])

  const reportText = useMemo(() => {
    if (snapshot.rawEventCount === 0) return ''
    return formatPollingReport(sessionRef.current, {
      title: t.copyTitle,
      estimateNote: t.reportEstimateNote,
      pointerTypeLabel: t.reportPointerType,
      pointerTypeValue: t.pointerTypes[snapshot.pointerType],
      eventCountLabel: t.reportEvents,
      sampleCountLabel: t.reportSamples,
      estimatedTierLabel: t.reportTier,
      currentHzLabel: t.reportCurrentHz,
      avgHzLabel: t.reportAvgHz,
      medianHzLabel: t.reportMedianHz,
      peakHzLabel: t.reportPeakHz,
      avgIntervalLabel: t.reportAvgInterval,
      minMaxIntervalLabel: t.reportMinMaxInterval,
      p95IntervalLabel: t.reportP95Interval,
      jitterLabel: t.reportJitter,
      ignoredLabel: t.reportIgnored,
      coalescedLabel: t.reportCoalesced,
      coalescedValue: useCoalesced && coalescedSupported ? t.coalescedOn : t.coalescedOff,
      distributionLabel: t.reportDistribution,
      notEnoughData: t.statNotEnoughData,
    })
  }, [coalescedSupported, snapshot, t, useCoalesced])

  const chartData = useMemo(() => {
    const samples = snapshot.recentSamples
    if (samples.length === 0) {
      return { values: [] as number[], min: 0, max: 1, path: '', areaPath: '' }
    }
    const values = samples.map(s => (trendMode === 'hz' ? s.hz : s.intervalMs))
    let min = values[0]
    let max = values[0]
    for (let i = 1; i < values.length; i += 1) {
      if (values[i] < min) min = values[i]
      if (values[i] > max) max = values[i]
    }
    const pad = Math.max((max - min) * 0.12, trendMode === 'hz' ? 20 : 0.4)
    const chartMin = Math.max(0, min - pad)
    const chartMax = max + pad
    const range = Math.max(chartMax - chartMin, 0.001)

    const width = 600
    const height = 160
    const stepX = values.length > 1 ? width / (values.length - 1) : 0

    const points = values.map((v, i) => {
      const x = values.length > 1 ? i * stepX : width / 2
      const y = height - ((v - chartMin) / range) * (height - 16) - 8
      return { x, y }
    })

    const path = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    const areaPath =
      points.length > 1
        ? `${path} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`
        : ''

    return {
      values,
      min,
      max,
      path,
      areaPath,
    }
  }, [snapshot.recentSamples, trendMode])

  const { stats } = snapshot
  const tier = stats.estimatedTier

  const statusText = !isRunning
    ? t.statusPaused
    : isPointerInside
      ? t.statusRunning
      : t.statusWaiting

  const statusBadgeClass = !isRunning
    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
    : isPointerInside
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy & Coalescing Notice Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 flex items-start gap-2.5 text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">{t.privacyBadge}</span>
              <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80 mt-0.5 leading-relaxed">
                {t.privacyNote}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-sm">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-900 dark:text-amber-300">{t.coalesceWarningTitle}</span>
              <p className="text-xs text-amber-800/90 dark:text-amber-200/80 mt-0.5 leading-relaxed">
                {t.coalesceWarningBody}
              </p>
            </div>
          </div>
        </div>

        {/* Control Bar */}
        <div className="card p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleRunning}
              className={`btn-sm inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? t.pauseBtn : t.startBtn}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              {t.resetBtn}
            </button>
            <CopyButton text={reportText} label={t.copyBtn} />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useCoalesced && coalescedSupported}
                disabled={!coalescedSupported}
                onChange={e => {
                  sessionRef.current.lastTimestampMs = null
                  setUseCoalesced(e.target.checked)
                }}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
              />
              <span className="text-gray-700 dark:text-gray-300 font-medium">{t.coalescedToggleLabel}</span>
            </label>
            <span className="text-gray-500 dark:text-gray-400">
              {coalescedSupported ? t.coalescedSupported : t.coalescedUnsupported}
            </span>
          </div>
        </div>

        {/* Large Interactive Test Arena */}
        <div
          role="region"
          aria-label={t.testZoneReadyTitle}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onContextMenu={e => e.preventDefault()}
          className={`relative overflow-hidden rounded-2xl border-2 border-dashed select-none touch-none transition-colors min-h-[260px] sm:min-h-[320px] flex flex-col items-center justify-center p-6 text-center cursor-crosshair ${
            !isRunning
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20'
              : isPointerInside
                ? 'border-brand-500 dark:border-brand-400 bg-brand-50/50 dark:bg-brand-950/25'
                : 'border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/50 hover:border-brand-400 dark:hover:border-brand-500'
          }`}
        >
          {/* Subtle grid background */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Top status pills */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${statusBadgeClass}`}>
              <span
                className={`w-2 h-2 rounded-full ${
                  !isRunning
                    ? 'bg-amber-500'
                    : isPointerInside
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-gray-400'
                }`}
              />
              {statusText}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-gray-900/80 border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-gray-600 dark:text-gray-300">
              <Mouse className="w-3.5 h-3.5" />
              {t.pointerTypeLabel}: <strong className="text-gray-900 dark:text-gray-100">{t.pointerTypes[snapshot.pointerType]}</strong>
            </span>
          </div>

          {/* Live pointer crosshair dot */}
          {isPointerInside && snapshot.lastCursorPos && (
            <div
              className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-brand-500/80 ring-4 ring-brand-500/20"
              style={{
                left: `${snapshot.lastCursorPos.x}px`,
                top: `${snapshot.lastCursorPos.y}px`,
              }}
            />
          )}

          {/* Center live readout */}
          <div className="pointer-events-none relative z-10 space-y-2 max-w-xl">
            <div className="text-5xl sm:text-6xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
              {stats.smoothedHz > 0 ? Math.round(stats.smoothedHz) : '0'}
              <span className="text-2xl sm:text-3xl font-medium text-brand-600 dark:text-brand-400 ml-1.5">Hz</span>
            </div>
            <p className="text-sm sm:text-base font-medium text-gray-800 dark:text-gray-200">
              {!isRunning
                ? t.testZonePausedTitle
                : isPointerInside && stats.sampleCount > 0
                  ? t.testZoneActiveTitle
                  : t.testZoneReadyTitle}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {t.testZoneHint}
            </p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
              {t.testZoneSubHint}
            </p>
          </div>
        </div>

        {/* Primary Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="card p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{t.statCurrentHz}</span>
              <Activity className="w-3.5 h-3.5 text-brand-500" />
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {formatHz(stats.smoothedHz, 0)}
            </div>
            <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              {t.statCurrentSub(formatHz(stats.currentHz, 1))}
            </div>
          </div>

          <div className="card p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{t.statAvgHz}</span>
              <Gauge className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {formatHz(stats.avgHz, 0)}
            </div>
            <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              {t.detailAvgInterval}: {formatIntervalMs(stats.avgIntervalMs)}
            </div>
          </div>

          <div className="card p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{t.statPeakHz}</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {formatHz(stats.peakHz, 0)}
            </div>
            <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
              {t.statPeakNote}
            </div>
          </div>

          <div className="card p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{t.statEstimatedTier}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 font-medium">
                {t.statEstimateTag}
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-brand-600 dark:text-brand-400">
              {tier ? `~${tier.tierHz} Hz` : '—'}
            </div>
            <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              {tier ? t.confidenceLabels[tier.confidence] : t.statNotEnoughData}
            </div>
            {tier && (
              <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                {t.deltaFromTier(tier.deltaHz, tier.deltaPercent)}
              </div>
            )}
          </div>

          <div className="card p-3.5 sm:p-4 col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{t.statEventCount}</span>
              <Mouse className="w-3.5 h-3.5 text-purple-500" />
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {snapshot.rawEventCount}
            </div>
            <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              {t.statValidSamples(stats.sampleCount)}
            </div>
          </div>
        </div>

        {/* Trend Chart + Interval Distribution */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Trend SVG */}
          <div className="card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.trendTitle}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {t.trendSubtitle(snapshot.recentSamples.length)}
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTrendMode('hz')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    trendMode === 'hz'
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.trendModeHz}
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('ms')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    trendMode === 'ms'
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.trendModeMs}
                </button>
              </div>
            </div>

            {chartData.values.length === 0 ? (
              <div className="h-[176px] rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center p-4 text-center text-xs text-gray-500 dark:text-gray-400">
                {t.trendEmpty}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 p-2">
                  <svg viewBox="0 0 600 160" className="w-full h-[160px]" preserveAspectRatio="none">
                    {/* Horizontal grid lines */}
                    <line x1="0" y1="40" x2="600" y2="40" className="stroke-gray-200 dark:stroke-gray-800" strokeWidth="1" />
                    <line x1="0" y1="80" x2="600" y2="80" className="stroke-gray-200 dark:stroke-gray-800" strokeWidth="1" />
                    <line x1="0" y1="120" x2="600" y2="120" className="stroke-gray-200 dark:stroke-gray-800" strokeWidth="1" />
                    {chartData.areaPath && (
                      <path
                        d={chartData.areaPath}
                        className="fill-brand-500/15 dark:fill-brand-400/15"
                      />
                    )}
                    <path
                      d={chartData.path}
                      fill="none"
                      className="stroke-brand-600 dark:stroke-brand-400"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  <span>
                    {t.trendMinLabel}: {trendMode === 'hz' ? formatHz(chartData.min, 1) : formatIntervalMs(chartData.min)}
                  </span>
                  <span>
                    {t.trendMaxLabel}: {trendMode === 'hz' ? formatHz(chartData.max, 1) : formatIntervalMs(chartData.max)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Distribution Histogram */}
          <div className="card p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.distributionTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t.distributionSubtitle}</p>
            </div>

            {stats.sampleCount === 0 ? (
              <div className="h-[176px] rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center p-4 text-center text-xs text-gray-500 dark:text-gray-400">
                {t.distributionEmpty}
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.distribution.map(bucket => (
                  <div key={bucket.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {bucket.rangeLabel}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                          {bucket.approxTierLabel}
                        </span>
                      </div>
                      <span className="font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {bucket.count} ({bucket.percent.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500 dark:bg-brand-400 transition-all duration-150"
                        style={{ width: `${Math.max(0, Math.min(100, bucket.percent))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detailed Statistics Card */}
        <div className="card p-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.detailsTitle}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailMedianHz}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatHz(stats.medianHz, 1)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailMedianInterval}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatIntervalMs(stats.medianIntervalMs)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailMinInterval}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatIntervalMs(stats.minIntervalMs)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailMaxInterval}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatIntervalMs(stats.maxIntervalMs)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailP95Interval}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatIntervalMs(stats.p95IntervalMs)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailJitter}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatIntervalMs(stats.stdDevIntervalMs)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailStability}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {stats.sampleCount > 0 ? `${stats.stabilityScore} / 100` : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
              <div className="text-gray-500 dark:text-gray-400">{t.detailIgnored}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {snapshot.ignoredCount}
              </div>
              <div className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                {t.detailIgnoredBreakdown(
                  snapshot.zeroIntervalCount,
                  snapshot.backwardsCount,
                  snapshot.invalidCount,
                  snapshot.idleGapCount,
                )}
              </div>
            </div>
          </div>

          {snapshot.historyTruncated && (
            <p className="text-xs text-amber-700 dark:text-amber-300">{t.historyTruncatedHint}</p>
          )}
        </div>

        {/* Tips Card */}
        <div className="card p-4 space-y-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.guideTitle}</h2>
          <ul className="list-disc list-inside space-y-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {t.guideItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
