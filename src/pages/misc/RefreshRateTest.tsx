import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_MAX_INTERVAL_MS,
  DEFAULT_MIN_INTERVAL_MS,
  DEFAULT_SAMPLE_WINDOW_SIZE,
  SAMPLE_WINDOW_OPTIONS,
  computeFrameStats,
  computeIntervalDelta,
  formatMetric,
  fpsToInterval,
  intervalToFps,
  isFrameDrop,
  isRafSupported,
  pushSampleWindow,
} from '../../lib/refreshRateTest'
import {
  Activity,
  AlertTriangle,
  EyeOff,
  Gauge,
  Info,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'

type ChartMode = 'interval' | 'fps'

interface LocaleText {
  privacyNote: string
  rafUnsupportedTitle: string
  rafUnsupportedDesc: string
  autoPausedTitle: string
  autoPausedDesc: string
  statusRunning: string
  statusPaused: string
  statusIdle: string
  startBtn: string
  resumeBtn: string
  pauseBtn: string
  resetBtn: string
  windowLabel: string
  framesUnit: string
  outlierFilterLabel: string
  outlierFilterHint: string
  currentFpsLabel: string
  avgFpsLabel: string
  medianFpsLabel: string
  estimatedTierLabel: string
  estimateBadge: string
  tierWarmup: string
  deltaLabel: string
  confidenceHigh: string
  confidenceMedium: string
  confidenceLow: string
  intervalStatsTitle: string
  avgIntervalLabel: string
  medianIntervalLabel: string
  minIntervalLabel: string
  maxIntervalLabel: string
  p95IntervalLabel: string
  jitterLabel: string
  stabilityLabel: string
  samplesLabel: string
  filteredLabel: string
  dropsLabel: string
  fpsRangeLabel: string
  chartTitle: string
  chartModeInterval: string
  chartModeFps: string
  chartEmpty: string
  chartLegendSmooth: string
  chartLegendJitter: string
  chartLegendDrop: string
  chartLegendTarget: string
  motionTitle: string
  motionDesc: string
  motionFullLabel: string
  motionHalfLabel: string
  motionPausedHint: string
  displayInfoTitle: string
  resolutionLabel: string
  viewportLabel: string
  dprLabel: string
  colorDepthLabel: string
  refTableTitle: string
  refTableTierCol: string
  refTableBudgetCol: string
  refTableNoteCol: string
  refTableCurrent: string
  refNotes: Record<number, string>
  tipsTitle: string
  tips: { title: string; body: string }[]
}

const REFERENCE_TIERS = [30, 60, 75, 90, 120, 144, 165, 240, 360] as const

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部素材、零持久化（采样数据仅存内存，不写入 localStorage）。',
    rafUnsupportedTitle: '当前浏览器不支持 requestAnimationFrame',
    rafUnsupportedDesc: '无法进行实时帧率采样。请更新或更换现代浏览器（如 Chrome、Edge、Firefox、Safari）后重试。',
    autoPausedTitle: '页面切到后台，已自动暂停采样',
    autoPausedDesc: '浏览器会在标签页隐藏时节流或暂停 requestAnimationFrame，为避免产生失真的长帧间隔已自动暂停。切回后点击「继续」恢复测量。',
    statusRunning: '采样中',
    statusPaused: '已暂停',
    statusIdle: '未开始',
    startBtn: '开始测试',
    resumeBtn: '继续',
    pauseBtn: '暂停',
    resetBtn: '重置',
    windowLabel: '样本窗口',
    framesUnit: '帧',
    outlierFilterLabel: '异常帧过滤',
    outlierFilterHint: `自动忽略 <${DEFAULT_MIN_INTERVAL_MS}ms 或 >${DEFAULT_MAX_INTERVAL_MS}ms 的极端间隔`,
    currentFpsLabel: '当前帧率',
    avgFpsLabel: '平均帧率',
    medianFpsLabel: '中位帧率',
    estimatedTierLabel: '估算刷新率档位',
    estimateBadge: '估算值',
    tierWarmup: '采样中…',
    deltaLabel: '偏差',
    confidenceHigh: '置信度高',
    confidenceMedium: '置信度中',
    confidenceLow: '样本偏少',
    intervalStatsTitle: '帧间隔与稳定性统计',
    avgIntervalLabel: '平均间隔',
    medianIntervalLabel: '中位间隔',
    minIntervalLabel: '最小间隔',
    maxIntervalLabel: '最大间隔',
    p95IntervalLabel: 'P95 间隔',
    jitterLabel: '抖动（标准差）',
    stabilityLabel: '稳定性评分',
    samplesLabel: '有效样本',
    filteredLabel: '已过滤异常/无效',
    dropsLabel: '疑似掉帧 (>1.5×)',
    fpsRangeLabel: '帧率范围 (最低–最高)',
    chartTitle: '实时帧间隔 / 帧率曲线',
    chartModeInterval: '帧间隔 (ms)',
    chartModeFps: '帧率 (FPS)',
    chartEmpty: '等待采样数据… 点击「开始测试」即可实时监测',
    chartLegendSmooth: '平稳',
    chartLegendJitter: '轻微波动',
    chartLegendDrop: '明显卡顿 (>1.5×)',
    chartLegendTarget: '估算档位理论间隔',
    motionTitle: '平滑运动对照条',
    motionDesc: '直观对比每一帧都更新的流畅运动与减半更新频率（每隔一帧更新）的视觉差异。',
    motionFullLabel: '全帧率（每帧更新）',
    motionHalfLabel: '半帧率（隔帧更新）',
    motionPausedHint: '采样暂停时运动对照条同步停止。',
    displayInfoTitle: '当前屏幕与视口参数（只读）',
    resolutionLabel: '屏幕分辨率（CSS px）',
    viewportLabel: '当前视口尺寸',
    dprLabel: '设备像素比 (DPR)',
    colorDepthLabel: '色彩深度',
    refTableTitle: '常见刷新率档位对照表',
    refTableTierCol: '档位',
    refTableBudgetCol: '单帧预算',
    refTableNoteCol: '常见场景',
    refTableCurrent: '最接近',
    refNotes: {
      30: '电影感/省电上限',
      60: '主流办公屏与标准网页',
      75: '入门级护眼/办公显示器',
      90: '主流中端手机与平板',
      120: '高刷手机/旗舰笔记本/主机',
      144: '常见高刷电竞显示器',
      165: '进阶高刷电竞显示器',
      240: '高帧率竞技显示器',
      360: '专业级超高刷显示器',
    },
    tipsTitle: '为什么测出来可能不是显示器的标称刷新率？',
    tips: [
      {
        title: '估算原理与局限',
        body: '浏览器未直接开放硬件刷新率查询接口，本工具通过 requestAnimationFrame 回调间隔估算刷新率档位，结果仅为当前标签页的实测估算值。',
      },
      {
        title: '省电模式或电池限制',
        body: '笔记本拔电或开启省电模式、手机开启低电量模式时，系统常会把刷新率锁定在 60Hz 或更低。',
      },
      {
        title: '多显示器混用与浏览器节流',
        body: '同时连接不同刷新率的显示器时，部分浏览器会将所有窗口同步到主屏或较低刷新率；后台/遮挡窗口也可能被节流。',
      },
      {
        title: '系统显示设置与线材',
        body: '新购高刷显示器需在系统「显示设置」中手动切换高刷新率，并使用支持相应带宽的 HDMI / DP 线材与接口。',
      },
    ],
  },
  'en-US': {
    privacyNote: '100% client-side in your browser — zero uploads, zero external assets, and zero persistence (samples stay in memory only, no localStorage).',
    rafUnsupportedTitle: 'requestAnimationFrame is not supported',
    rafUnsupportedDesc: 'Live frame rate sampling is unavailable in this browser. Please try a modern browser such as Chrome, Edge, Firefox, or Safari.',
    autoPausedTitle: 'Paused automatically while tab is in the background',
    autoPausedDesc: 'Browsers throttle or suspend requestAnimationFrame when a tab is hidden. Sampling was paused automatically to avoid bogus frame spikes. Click Resume to continue.',
    statusRunning: 'Sampling',
    statusPaused: 'Paused',
    statusIdle: 'Idle',
    startBtn: 'Start Test',
    resumeBtn: 'Resume',
    pauseBtn: 'Pause',
    resetBtn: 'Reset',
    windowLabel: 'Sample Window',
    framesUnit: 'frames',
    outlierFilterLabel: 'Outlier Filter',
    outlierFilterHint: `Ignore extreme intervals <${DEFAULT_MIN_INTERVAL_MS}ms or >${DEFAULT_MAX_INTERVAL_MS}ms`,
    currentFpsLabel: 'Current FPS',
    avgFpsLabel: 'Average FPS',
    medianFpsLabel: 'Median FPS',
    estimatedTierLabel: 'Estimated Refresh Tier',
    estimateBadge: 'Estimate',
    tierWarmup: 'Measuring…',
    deltaLabel: 'Delta',
    confidenceHigh: 'High confidence',
    confidenceMedium: 'Medium confidence',
    confidenceLow: 'Collecting samples',
    intervalStatsTitle: 'Frame Interval & Stability',
    avgIntervalLabel: 'Average Interval',
    medianIntervalLabel: 'Median Interval',
    minIntervalLabel: 'Min Interval',
    maxIntervalLabel: 'Max Interval',
    p95IntervalLabel: 'P95 Interval',
    jitterLabel: 'Jitter (Std Dev)',
    stabilityLabel: 'Stability Score',
    samplesLabel: 'Valid Samples',
    filteredLabel: 'Filtered Outliers',
    dropsLabel: 'Likely Drops (>1.5×)',
    fpsRangeLabel: 'FPS Range (Min–Max)',
    chartTitle: 'Live Frame Interval / FPS Chart',
    chartModeInterval: 'Interval (ms)',
    chartModeFps: 'Frame Rate (FPS)',
    chartEmpty: 'Waiting for samples… Click Start Test to begin live measurement',
    chartLegendSmooth: 'Smooth',
    chartLegendJitter: 'Minor jitter',
    chartLegendDrop: 'Stutter (>1.5×)',
    chartLegendTarget: 'Estimated tier budget',
    motionTitle: 'Smoothness Comparison Bar',
    motionDesc: 'Compare smooth every-frame motion directly against half-rate motion (updated every other frame).',
    motionFullLabel: 'Full Rate (every frame)',
    motionHalfLabel: 'Half Rate (every 2nd frame)',
    motionPausedHint: 'Motion bars pause when sampling is paused.',
    displayInfoTitle: 'Display & Viewport Info (Read-only)',
    resolutionLabel: 'Screen Resolution (CSS px)',
    viewportLabel: 'Viewport Size',
    dprLabel: 'Device Pixel Ratio (DPR)',
    colorDepthLabel: 'Color Depth',
    refTableTitle: 'Common Refresh Rate Tiers',
    refTableTierCol: 'Tier',
    refTableBudgetCol: 'Frame Budget',
    refTableNoteCol: 'Typical Use',
    refTableCurrent: 'Closest',
    refNotes: {
      30: 'Power-saving / video cap',
      60: 'Standard office monitors & web',
      75: 'Entry-level desktop displays',
      90: 'Mid-range phones & tablets',
      120: 'High-refresh phones, laptops & consoles',
      144: 'Mainstream high-refresh monitors',
      165: 'Mid-to-high refresh desktop monitors',
      240: 'Competitive high-FPS displays',
      360: 'Ultra-high refresh esports displays',
    },
    tipsTitle: 'Why might the result differ from your monitor spec?',
    tips: [
      {
        title: 'Estimate, not hardware query',
        body: 'Browsers do not expose raw display refresh rates directly. This tool estimates the nearest standard tier from requestAnimationFrame timing in this tab.',
      },
      {
        title: 'Power-saving & battery modes',
        body: 'Laptops on battery and phones in low-power mode often throttle displays down to 60Hz or lower.',
      },
      {
        title: 'Multi-monitor sync & throttling',
        body: 'With mixed refresh-rate monitors, some browsers lock rendering to the primary or lower-Hz screen. Background or occluded windows may also be throttled.',
      },
      {
        title: 'OS display settings & cables',
        body: 'High-refresh monitors must be enabled manually in OS display settings and connected via cables/ports with enough bandwidth (HDMI / DisplayPort).',
      },
    ],
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内でローカル動作。外部送信・外部素材・localStorage 保存なし（計測データはメモリ内のみ保持）。',
    rafUnsupportedTitle: 'requestAnimationFrame に非対応のブラウザです',
    rafUnsupportedDesc: 'リアルタイムのフレームレート計測が利用できません。Chrome / Edge / Firefox / Safari などの最新ブラウザでお試しください。',
    autoPausedTitle: 'タブがバックグラウンドに切り替わったため自動一時停止しました',
    autoPausedDesc: '非表示タブでは requestAnimationFrame が制限されるため、異常な長間隔の混入を防ぐ目的で自動停止しました。「再開」を押して計測を続けられます。',
    statusRunning: '計測中',
    statusPaused: '一時停止',
    statusIdle: '待機中',
    startBtn: 'テスト開始',
    resumeBtn: '再開',
    pauseBtn: '一時停止',
    resetBtn: 'リセット',
    windowLabel: 'サンプル窓',
    framesUnit: 'フレーム',
    outlierFilterLabel: '異常フレーム除外',
    outlierFilterHint: `<${DEFAULT_MIN_INTERVAL_MS}ms または >${DEFAULT_MAX_INTERVAL_MS}ms の極端な間隔を除外`,
    currentFpsLabel: '現在 FPS',
    avgFpsLabel: '平均 FPS',
    medianFpsLabel: '中央値 FPS',
    estimatedTierLabel: '推定リフレッシュレート',
    estimateBadge: '推定値',
    tierWarmup: '計測中…',
    deltaLabel: '差分',
    confidenceHigh: '信頼度：高',
    confidenceMedium: '信頼度：中',
    confidenceLow: 'サンプル収集中',
    intervalStatsTitle: 'フレーム間隔・安定性統計',
    avgIntervalLabel: '平均間隔',
    medianIntervalLabel: '中央値間隔',
    minIntervalLabel: '最小間隔',
    maxIntervalLabel: '最大間隔',
    p95IntervalLabel: 'P95 間隔',
    jitterLabel: 'ジッター（標準偏差）',
    stabilityLabel: '安定度スコア',
    samplesLabel: '有効サンプル',
    filteredLabel: '除外された異常値',
    dropsLabel: 'フレーム落ち疑い (>1.5×)',
    fpsRangeLabel: 'FPS 範囲 (最小–最大)',
    chartTitle: 'リアルタイム フレーム間隔 / FPS グラフ',
    chartModeInterval: '間隔 (ms)',
    chartModeFps: 'フレームレート (FPS)',
    chartEmpty: 'データ待機中…「テスト開始」をクリックすると計測が始まります',
    chartLegendSmooth: '安定',
    chartLegendJitter: '軽微な揺れ',
    chartLegendDrop: 'カクつき (>1.5×)',
    chartLegendTarget: '推定レートの理論間隔',
    motionTitle: '滑らかさ比較バー',
    motionDesc: '毎フレーム描画する動きと、半分のレート（1フレームおき）で更新する動きの違いを目視で確認できます。',
    motionFullLabel: 'フルレート（毎フレーム更新）',
    motionHalfLabel: 'ハーフレート（隔フレーム更新）',
    motionPausedHint: '計測を一時停止すると比較バーも停止します。',
    displayInfoTitle: 'ディスプレイ・ビューポート情報（読み取り専用）',
    resolutionLabel: '画面解像度 (CSS px)',
    viewportLabel: 'ビューポートサイズ',
    dprLabel: 'デバイスピクセル比 (DPR)',
    colorDepthLabel: '色深度',
    refTableTitle: '一般的なリフレッシュレート一覧',
    refTableTierCol: 'レート',
    refTableBudgetCol: '1フレーム時間',
    refTableNoteCol: '主な用途',
    refTableCurrent: '近い値',
    refNotes: {
      30: '省電力・動画上限',
      60: '一般的なオフィスモニター・Web',
      75: 'エントリー向けデスクトップ',
      90: 'ミドルレンジのスマホ・タブレット',
      120: '高リフレッシュスマホ・ノートPC',
      144: '定番の高リフレッシュモニター',
      165: '中上位の高リフレッシュモニター',
      240: '競技向け高フレームレート',
      360: '超高リフレッシュレート',
    },
    tipsTitle: '公称リフレッシュレートと異なる値になる理由',
    tips: [
      {
        title: '推定値でありハードウェア直接取得ではありません',
        body: 'ブラウザはモニターの物理リフレッシュレートを直接返さないため、requestAnimationFrame の実測間隔から最寄りレートを推定しています。',
      },
      {
        title: '省電力モード・バッテリー制限',
        body: 'ノート PC のバッテリー駆動時やスマホの省電力モードでは、60Hz 以下に制限されることがよくあります。',
      },
      {
        title: 'マルチモニター同期・スロットリング',
        body: '異なるリフレッシュレートの画面を併用している場合、ブラウザが低い方のレートに合わせることがあります。',
      },
      {
        title: 'OS 設定と接続ケーブル',
        body: '高リフレッシュレートモニターは OS のディスプレイ設定で変更する必要があり、帯域が足りる HDMI / DP ケーブルも必要です。',
      },
    ],
  },
}

const CHART_WIDTH = 720
const CHART_HEIGHT = 180
const CHART_PADDING_LEFT = 42
const CHART_PADDING_RIGHT = 12
const CHART_PADDING_TOP = 16
const CHART_PADDING_BOTTOM = 22

export default function RefreshRateTest() {
  const { language } = useI18n()
  const txt = TEXT[language] ?? TEXT['zh-CN']

  const rafSupported = useMemo(() => isRafSupported(), [])
  const [windowSize, setWindowSize] = useState<number>(DEFAULT_SAMPLE_WINDOW_SIZE)
  const [filterOutliers, setFilterOutliers] = useState<boolean>(true)
  const [chartMode, setChartMode] = useState<ChartMode>('interval')
  const [isRunning, setIsRunning] = useState<boolean>(() => {
    if (typeof document !== 'undefined' && document.hidden) return false
    return isRafSupported()
  })
  const [autoPausedByHidden, setAutoPausedByHidden] = useState<boolean>(false)
  const [samples, setSamples] = useState<number[]>([])
  const [totalInvalid, setTotalInvalid] = useState<number>(0)
  const [totalOutliers, setTotalOutliers] = useState<number>(0)
  const [viewportInfo, setViewportInfo] = useState({
    screenW: typeof window !== 'undefined' ? window.screen.width : 0,
    screenH: typeof window !== 'undefined' ? window.screen.height : 0,
    innerW: typeof window !== 'undefined' ? window.innerWidth : 0,
    innerH: typeof window !== 'undefined' ? window.innerHeight : 0,
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    colorDepth: typeof window !== 'undefined' ? window.screen.colorDepth || 24 : 24,
  })

  // Refs for low-overhead animation loop
  const rafIdRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)
  const rawBufferRef = useRef<number[]>([])
  const invalidRef = useRef<number>(0)
  const outlierRef = useRef<number>(0)
  const frameTickRef = useRef<number>(0)
  const lastCommitTsRef = useRef<number>(0)
  const motionPhaseRef = useRef<number>(0)
  const fullBoxRef = useRef<HTMLDivElement | null>(null)
  const halfBoxRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const windowSizeRef = useRef<number>(windowSize)
  const filterOutliersRef = useRef<boolean>(filterOutliers)

  useEffect(() => {
    windowSizeRef.current = windowSize
    if (rawBufferRef.current.length > windowSize) {
      rawBufferRef.current = rawBufferRef.current.slice(-windowSize)
      setSamples([...rawBufferRef.current])
    }
  }, [windowSize])

  useEffect(() => {
    filterOutliersRef.current = filterOutliers
  }, [filterOutliers])

  // Track viewport resize cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return
    const updateInfo = () => {
      setViewportInfo({
        screenW: window.screen.width,
        screenH: window.screen.height,
        innerW: window.innerWidth,
        innerH: window.innerHeight,
        dpr: window.devicePixelRatio || 1,
        colorDepth: window.screen.colorDepth || 24,
      })
    }
    window.addEventListener('resize', updateInfo)
    return () => window.removeEventListener('resize', updateInfo)
  }, [])

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    lastTsRef.current = null
    lastCommitTsRef.current = 0
  }, [])

  // Auto-pause when tab moves to background
  useEffect(() => {
    if (typeof document === 'undefined') return
    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop()
        setIsRunning(prev => {
          if (prev) {
            setAutoPausedByHidden(true)
          }
          return false
        })
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [stopLoop])

  // Main requestAnimationFrame sampling loop
  useEffect(() => {
    if (!isRunning || !rafSupported) {
      stopLoop()
      return
    }

    let cancelled = false

    const tick = (ts: number) => {
      if (cancelled) return

      const prevTs = lastTsRef.current
      lastTsRef.current = ts
      frameTickRef.current += 1

      // Drive smooth motion comparison bars via GPU-composited transform to avoid layout thrashing
      const deltaForMotion = prevTs !== null ? computeIntervalDelta(prevTs, ts) : null
      if (deltaForMotion !== null && deltaForMotion <= DEFAULT_MAX_INTERVAL_MS) {
        motionPhaseRef.current = (motionPhaseRef.current + deltaForMotion * 0.0018) % 2
        const pos = motionPhaseRef.current <= 1 ? motionPhaseRef.current : 2 - motionPhaseRef.current
        const travelPx = Math.max(0, (trackRef.current?.clientWidth ?? 0) - 40)
        const tx = (pos * travelPx).toFixed(2)
        if (fullBoxRef.current) {
          fullBoxRef.current.style.transform = `translateX(${tx}px)`
        }
        if (halfBoxRef.current && frameTickRef.current % 2 === 0) {
          halfBoxRef.current.style.transform = `translateX(${tx}px)`
        }
      }

      if (prevTs !== null) {
        const delta = computeIntervalDelta(prevTs, ts)
        if (delta === null) {
          invalidRef.current += 1
        } else if (
          filterOutliersRef.current &&
          (delta < DEFAULT_MIN_INTERVAL_MS || delta > DEFAULT_MAX_INTERVAL_MS)
        ) {
          outlierRef.current += 1
        } else {
          rawBufferRef.current = pushSampleWindow(
            rawBufferRef.current,
            delta,
            windowSizeRef.current,
          )
        }
      }

      // Throttle React state updates to ~10 Hz so UI rendering doesn't interfere with frame cadence
      if (lastCommitTsRef.current === 0 || ts - lastCommitTsRef.current >= 100) {
        lastCommitTsRef.current = ts
        setSamples([...rawBufferRef.current])
        setTotalInvalid(invalidRef.current)
        setTotalOutliers(outlierRef.current)
      }

      rafIdRef.current = requestAnimationFrame(tick)
    }

    rafIdRef.current = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      stopLoop()
    }
  }, [isRunning, rafSupported, stopLoop])

  const handleToggleRun = useCallback(() => {
    if (!rafSupported) return
    setAutoPausedByHidden(false)
    setIsRunning(v => !v)
  }, [rafSupported])

  const handleReset = useCallback(() => {
    rawBufferRef.current = []
    invalidRef.current = 0
    outlierRef.current = 0
    frameTickRef.current = 0
    lastTsRef.current = null
    lastCommitTsRef.current = 0
    motionPhaseRef.current = 0
    if (fullBoxRef.current) fullBoxRef.current.style.transform = 'translateX(0px)'
    if (halfBoxRef.current) halfBoxRef.current.style.transform = 'translateX(0px)'
    setSamples([])
    setTotalInvalid(0)
    setTotalOutliers(0)
    setAutoPausedByHidden(false)
  }, [])

  const stats = useMemo(
    () =>
      computeFrameStats(samples, {
        windowSize,
        filterOutliers,
      }),
    [samples, windowSize, filterOutliers],
  )

  const tier = stats.estimatedTier
  const referenceFps = tier ? tier.tierHz : stats.medianFps
  const targetIntervalMs = referenceFps > 0 ? fpsToInterval(referenceFps) : 0

  const confidenceLabel = useMemo(() => {
    if (!tier) return txt.tierWarmup
    if (tier.confidence === 'high') return txt.confidenceHigh
    if (tier.confidence === 'medium') return txt.confidenceMedium
    return txt.confidenceLow
  }, [tier, txt])

  const confidenceBadgeClass = useMemo(() => {
    if (!tier || tier.confidence === 'low') {
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
    }
    if (tier.confidence === 'medium') {
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    }
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  }, [tier])

  // Prepare SVG bar chart geometry
  const chartPlotW = CHART_WIDTH - CHART_PADDING_LEFT - CHART_PADDING_RIGHT
  const chartPlotH = CHART_HEIGHT - CHART_PADDING_TOP - CHART_PADDING_BOTTOM

  const chartData = useMemo(() => {
    const visible = samples.slice(-120)
    if (visible.length === 0) {
      return { values: [] as number[], rawIntervals: [] as number[], maxY: chartMode === 'interval' ? 35 : 150, targetY: null as number | null }
    }
    const values = chartMode === 'interval' ? visible : visible.map(intervalToFps)
    const maxVal = Math.max(...values)
    const refVal =
      chartMode === 'interval'
        ? targetIntervalMs
        : referenceFps
    const maxY =
      chartMode === 'interval'
        ? Math.max(20, Math.ceil(Math.max(maxVal, refVal * 1.6) / 5) * 5)
        : Math.max(60, Math.ceil(Math.max(maxVal, refVal * 1.25) / 30) * 30)
    const targetY =
      refVal > 0 && refVal <= maxY
        ? CHART_PADDING_TOP + chartPlotH - (refVal / maxY) * chartPlotH
        : null
    return { values, rawIntervals: visible, maxY, targetY }
  }, [samples, chartMode, targetIntervalMs, referenceFps, chartPlotH])

  const hasAnySamples = samples.length > 0
  const combinedFilteredCount = totalInvalid + totalOutliers + stats.filteredCount

  const statusText = isRunning
    ? txt.statusRunning
    : hasAnySamples
      ? txt.statusPaused
      : txt.statusIdle

  const statusDotClass = isRunning
    ? 'bg-emerald-500 animate-pulse'
    : hasAnySamples
      ? 'bg-amber-500'
      : 'bg-gray-400'

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Zero-persistence privacy banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{txt.privacyNote}</span>
        </div>

        {/* Unsupported rAF warning */}
        {!rafSupported && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">{txt.rafUnsupportedTitle}</p>
              <p className="mt-0.5 opacity-90">{txt.rafUnsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Auto-paused on background tab notice */}
        {autoPausedByHidden && !isRunning && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <EyeOff className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">{txt.autoPausedTitle}</p>
                <p className="mt-0.5 opacity-90">{txt.autoPausedDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleRun}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium flex-shrink-0 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{txt.resumeBtn}</span>
            </button>
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!rafSupported}
                onClick={handleToggleRun}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium text-sm transition-colors"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isRunning ? txt.pauseBtn : hasAnySamples ? txt.resumeBtn : txt.startBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium text-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{txt.resetBtn}</span>
              </button>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-300">
                <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                <span>{statusText}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300">
                <span>{txt.windowLabel}</span>
                <select
                  value={windowSize}
                  onChange={e => setWindowSize(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {SAMPLE_WINDOW_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>
                      {opt} {txt.framesUnit}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 cursor-pointer" title={txt.outlierFilterHint}>
                <input
                  type="checkbox"
                  checked={filterOutliers}
                  onChange={e => setFilterOutliers(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{txt.outlierFilterLabel}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Hero KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Estimated Refresh Tier */}
          <div className="rounded-2xl border border-brand-200 dark:border-brand-900/70 bg-gradient-to-br from-brand-50/80 to-white dark:from-brand-950/40 dark:to-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
                {txt.estimatedTierLabel}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200">
                {txt.estimateBadge}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <Gauge className="w-6 h-6 text-brand-600 dark:text-brand-400 self-center mr-1" />
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {tier ? `~${tier.tierHz}` : '--'}
              </span>
              <span className="text-lg font-medium text-gray-500 dark:text-gray-400">Hz</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className={`px-2 py-0.5 rounded-full border font-medium ${confidenceBadgeClass}`}>
                {confidenceLabel}
              </span>
              {tier && (
                <span className="font-mono text-gray-500 dark:text-gray-400">
                  {txt.deltaLabel}: {tier.deltaHz >= 0 ? '+' : ''}
                  {tier.deltaHz.toFixed(1)} Hz
                </span>
              )}
            </div>
          </div>

          {/* Current FPS */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {txt.currentFpsLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatMetric(stats.currentFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-3 text-xs font-mono text-gray-500 dark:text-gray-400">
              {formatMetric(stats.currentIntervalMs, 2)} ms / frame
            </div>
          </div>

          {/* Average FPS */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {txt.avgFpsLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatMetric(stats.avgFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-3 text-xs font-mono text-gray-500 dark:text-gray-400">
              {formatMetric(stats.avgIntervalMs, 2)} ms avg
            </div>
          </div>

          {/* Median FPS */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {txt.medianFpsLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatMetric(stats.medianFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-3 text-xs font-mono text-gray-500 dark:text-gray-400">
              {formatMetric(stats.medianIntervalMs, 2)} ms median
            </div>
          </div>
        </div>

        {/* Live Frame Interval / FPS Chart */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.chartTitle}</h2>
            </div>
            <div className="inline-flex rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden text-xs font-medium">
              <button
                type="button"
                onClick={() => setChartMode('interval')}
                className={`px-3 py-1.5 transition-colors ${
                  chartMode === 'interval'
                    ? 'bg-brand-600 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {txt.chartModeInterval}
              </button>
              <button
                type="button"
                onClick={() => setChartMode('fps')}
                className={`px-3 py-1.5 border-l border-gray-300 dark:border-gray-700 transition-colors ${
                  chartMode === 'fps'
                    ? 'bg-brand-600 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {txt.chartModeFps}
              </button>
            </div>
          </div>

          <div className="w-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-2 sm:p-3">
            {chartData.values.length === 0 ? (
              <div className="h-[180px] flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                {txt.chartEmpty}
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                className="w-full h-[180px] block"
                role="img"
                aria-label={txt.chartTitle}
              >
                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map(frac => {
                  const y = CHART_PADDING_TOP + chartPlotH - frac * chartPlotH
                  const labelVal = chartData.maxY * frac
                  return (
                    <g key={frac}>
                      <line
                        x1={CHART_PADDING_LEFT}
                        x2={CHART_WIDTH - CHART_PADDING_RIGHT}
                        y1={y}
                        y2={y}
                        className="stroke-gray-200 dark:stroke-gray-800"
                        strokeWidth={1}
                      />
                      <text
                        x={CHART_PADDING_LEFT - 6}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
                      >
                        {labelVal.toFixed(0)}
                      </text>
                    </g>
                  )
                })}

                {/* Bars */}
                {chartData.values.map((val, idx) => {
                  const rawMs = chartData.rawIntervals[idx]
                  const count = chartData.values.length
                  const step = chartPlotW / Math.max(count, 1)
                  const barW = Math.max(1.5, step - 1)
                  const x = CHART_PADDING_LEFT + idx * step
                  const clamped = Math.min(val, chartData.maxY)
                  const barH = Math.max(2, (clamped / chartData.maxY) * chartPlotH)
                  const y = CHART_PADDING_TOP + chartPlotH - barH

                  const isDrop = referenceFps > 0 && isFrameDrop(rawMs, referenceFps, 1.5)
                  const isMildJitter =
                    !isDrop && targetIntervalMs > 0 && Math.abs(rawMs - targetIntervalMs) / targetIntervalMs > 0.2

                  const fillClass = isDrop
                    ? 'fill-rose-500 dark:fill-rose-400'
                    : isMildJitter
                      ? 'fill-amber-400 dark:fill-amber-400'
                      : 'fill-emerald-500 dark:fill-emerald-400'

                  return (
                    <rect
                      key={`${idx}-${rawMs.toFixed(2)}`}
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={1}
                      className={fillClass}
                    >
                      <title>{`${rawMs.toFixed(2)} ms (${intervalToFps(rawMs).toFixed(1)} FPS)`}</title>
                    </rect>
                  )
                })}

                {/* Dashed reference line for estimated tier */}
                {chartData.targetY !== null && (
                  <g>
                    <line
                      x1={CHART_PADDING_LEFT}
                      x2={CHART_WIDTH - CHART_PADDING_RIGHT}
                      y1={chartData.targetY}
                      y2={chartData.targetY}
                      className="stroke-brand-600 dark:stroke-brand-400"
                      strokeWidth={1.5}
                      strokeDasharray="5 4"
                    />
                  </g>
                )}

                {/* X-axis baseline label */}
                <text
                  x={CHART_WIDTH - CHART_PADDING_RIGHT}
                  y={CHART_HEIGHT - 5}
                  textAnchor="end"
                  className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
                >
                  {chartData.values.length} {txt.framesUnit}
                </text>
              </svg>
            )}
          </div>

          {/* Chart legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-600 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              {txt.chartLegendSmooth}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
              {txt.chartLegendJitter}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              {txt.chartLegendDrop}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-brand-600 dark:border-brand-400" />
              {txt.chartLegendTarget}
              {targetIntervalMs > 0 && (
                <span className="font-mono">
                  ({chartMode === 'interval' ? `${targetIntervalMs.toFixed(2)} ms` : `${referenceFps} FPS`})
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Smoothness comparison bar */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.motionTitle}</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{txt.motionDesc}</p>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1.5">
                <span className="font-medium">{txt.motionFullLabel}</span>
                <span className="font-mono">
                  {stats.avgFps > 0 ? `${stats.avgFps.toFixed(1)} FPS` : '--'}
                </span>
              </div>
              <div
                ref={trackRef}
                className="relative h-10 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-950 overflow-hidden"
              >
                <div
                  ref={fullBoxRef}
                  className="absolute top-1.5 bottom-1.5 left-0 w-10 rounded-md bg-brand-600 shadow-sm will-change-transform"
                  style={{ transform: 'translateX(0px)' }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1.5">
                <span className="font-medium">{txt.motionHalfLabel}</span>
                <span className="font-mono">
                  {stats.avgFps > 0 ? `${(stats.avgFps / 2).toFixed(1)} FPS` : '--'}
                </span>
              </div>
              <div className="relative h-10 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-950 overflow-hidden">
                <div
                  ref={halfBoxRef}
                  className="absolute top-1.5 bottom-1.5 left-0 w-10 rounded-md bg-amber-500 shadow-sm will-change-transform"
                  style={{ transform: 'translateX(0px)' }}
                />
              </div>
            </div>
          </div>
          {!isRunning && (
            <p className="text-xs text-gray-500 dark:text-gray-400">{txt.motionPausedHint}</p>
          )}
        </div>

        {/* Detailed Metrics + Display Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.intervalStatsTitle}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: txt.avgIntervalLabel, value: `${formatMetric(stats.avgIntervalMs, 2)} ms` },
                { label: txt.medianIntervalLabel, value: `${formatMetric(stats.medianIntervalMs, 2)} ms` },
                { label: txt.p95IntervalLabel, value: `${formatMetric(stats.p95IntervalMs, 2)} ms` },
                { label: txt.minIntervalLabel, value: `${formatMetric(stats.minIntervalMs, 2)} ms` },
                { label: txt.maxIntervalLabel, value: `${formatMetric(stats.maxIntervalMs, 2)} ms` },
                { label: txt.jitterLabel, value: `${formatMetric(stats.stdDevIntervalMs, 2, hasAnySamples)} ms` },
                { label: txt.stabilityLabel, value: hasAnySamples ? `${stats.stabilityScore}%` : '--' },
                {
                  label: txt.fpsRangeLabel,
                  value: hasAnySamples
                    ? `${formatMetric(stats.minFps, 1)}–${formatMetric(stats.maxFps, 1)}`
                    : '--',
                },
                { label: txt.samplesLabel, value: `${stats.sampleCount}` },
                { label: txt.filteredLabel, value: `${combinedFilteredCount}` },
                { label: txt.dropsLabel, value: `${stats.dropCount}` },
              ].map(item => (
                <div
                  key={item.label}
                  className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 px-3.5 py-2.5"
                >
                  <div className="text-xs text-gray-500 dark:text-gray-400">{item.label}</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Monitor className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.displayInfoTitle}</h2>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-gray-800">
                <dt className="text-gray-500 dark:text-gray-400">{txt.resolutionLabel}</dt>
                <dd className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  {viewportInfo.screenW} × {viewportInfo.screenH}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-gray-800">
                <dt className="text-gray-500 dark:text-gray-400">{txt.viewportLabel}</dt>
                <dd className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  {viewportInfo.innerW} × {viewportInfo.innerH}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-gray-800">
                <dt className="text-gray-500 dark:text-gray-400">{txt.dprLabel}</dt>
                <dd className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  {viewportInfo.dpr.toFixed(2).replace(/\.00$/, '')}x
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-gray-500 dark:text-gray-400">{txt.colorDepthLabel}</dt>
                <dd className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  {viewportInfo.colorDepth}-bit
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Reference table */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.refTableTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs uppercase text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-4 font-medium">{txt.refTableTierCol}</th>
                  <th className="py-2 pr-4 font-medium">{txt.refTableBudgetCol}</th>
                  <th className="py-2 font-medium">{txt.refTableNoteCol}</th>
                </tr>
              </thead>
              <tbody>
                {REFERENCE_TIERS.map(hz => {
                  const isCurrent = tier?.tierHz === hz
                  return (
                    <tr
                      key={hz}
                      className={`border-b last:border-b-0 border-gray-100 dark:border-gray-800/80 ${
                        isCurrent ? 'bg-brand-50/70 dark:bg-brand-950/30 font-medium' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-4 font-mono whitespace-nowrap">
                        <span>{hz} Hz</span>
                        {isCurrent && (
                          <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-sans font-semibold bg-brand-600 text-white">
                            {txt.refTableCurrent}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {fpsToInterval(hz).toFixed(2)} ms
                      </td>
                      <td className="py-2.5 text-gray-600 dark:text-gray-400">{txt.refNotes[hz]}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Troubleshooting & Accuracy Notes */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.tipsTitle}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {txt.tips.map(tip => (
              <div
                key={tip.title}
                className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 p-4"
              >
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{tip.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{tip.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
